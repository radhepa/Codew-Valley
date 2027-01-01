import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Group, Scene } from "three";
import { store } from "../src/state.ts";
import { DAY_SEGMENTS, DAY_S, weatherState } from "../src/game/weather-state.ts";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { BUILDINGS } from "../src/content/index.ts";
import { doors, siteCircles, trees, rocks, posts, BLOSSOMS, POND } from "../src/game/layout.ts";
import { Villagers } from "../src/game/villagers.ts";
import { distance, remaining } from "../src/game/navigation.ts";

export const ids = BUILDINGS.map(b => b.id);
export function villageSolids() {
  const circle = ([x,z,r]) => ({ x,z,r });
  return [
    ...ids.flatMap(siteCircles), { ...POND, r: POND.r-.3 },
    ...trees.map(([x,z]) => ({ x,z,r:.55 })),
    ...rocks.map(([x,z,big]) => ({ x,z,r:big ? 1 : .6 })),
    ...posts.map(([x,z]) => ({ x,z,r:.25 })),
    ...BLOSSOMS.map(([x,z,size]) => ({ x,z,r:.46*size })),
    // Seeded bushes in the finished village, and the six pieces of the hearth.
    ...[[13.066,-14.895],[12.514,-34.27],[-23.563,26.224],[-12.426,6.745],[-34.416,-5.809],
      [-5.266,43.097],[-10.682,-25.947],[38.994,-10.664],[25.882,18.893],[33.614,22.157],
      [-.199,16.854],[-35.664,-23.081],[-2.196,5.952],[41.02,-8.109],[7.39,-32.42],
      [-7.753,-40.633],[-28.782,-30.708],[27.557,-18.858],[-13.046,-11.952],[10.373,-12.106],
      [37.246,-18.067],[12.985,-6.983],[-20.499,-23.897],[9.3,42.614]].map(([x,z]) => ({ x,z,r:.5 })),
    ...[[6,-5.4,.55],[6.9,-5.4,.55],[5.29,-5.54,.18],[4.75,-5.4,.42],[8.23,-5.58,.5],[8.83,-5.36,.2],
      [6.2,-1.6,.75],[7.4,-.9,.45],[-2.65,4.17,.3],[-8,.5,.8],[9.5,-3,.6],
      [-8.7,-13.9,.45],[-9.48,-13.78,.3],[-3,10.5,.4]].map(circle),
  ];
}

// Read geometry and transforms without decoding textures or requiring a browser.
export async function readRoom(path) {
  const glb = readFileSync(path);
  const end = 20 + glb.readUInt32LE(12);
  const doc = JSON.parse(glb.subarray(20,end));
  delete doc.images;
  delete doc.textures;
  delete doc.materials;
  for (const mesh of doc.meshes) for (const p of mesh.primitives) delete p.material;
  const json = Buffer.from(JSON.stringify(doc));
  assert(json.length <= end-20);
  glb.fill(32,20,end);
  json.copy(glb,20);
  return (await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),"")).scene;
}

export const cast = BUILDINGS.filter(b => b.villager).map(b => b.id);
let grid;
export function village(day, hour, finished = ids.length, order = cast, offset) {
  store.data.life.clock = { day };
  weatherState.timeOfDay = hour / 24;
  const sim = new Villagers(new Scene(), villageSolids());
  // Every run uses the same static village. Share the grid within this worker.
  sim.grid = grid ??= sim.streets;
  sim.sync(new Set(ids.slice(0,finished)), new Set(order));
  const models = order.map(id => {
    let obj = new Group();
    if (id === "tavern" && offset !== undefined) while (obj.id % 7 !== offset) obj = new Group();
    obj.userData.heading = {};
    sim.add(id, obj);
    return obj;
  });
  return { sim, models };
}

export function timeAt(seconds) {
  const cycle = seconds / DAY_S;
  const [a,b,c,d] = DAY_SEGMENTS.find(([a,b]) => cycle >= a && cycle < b);
  return (c + (cycle-a)*(d-c)/(b-a)) % 1;
}

/** Seconds into the cycle at a given hour. */
export function timeOf(hour) {
  for (let s = 0; s < DAY_S; s++) if (Math.abs(timeAt(s) * 24 - hour) < .06) return s;
  throw Error("no such hour " + hour);
}

// Follow actual positions and route lengths through the fast sunset. Measure the
// longest interval without beating the previous best, including attempted detours.
export function evening(room, day, fps, order, player, offset) {
  const supper = offset !== undefined;
  const { sim } = village(day,supper ? 19.5 : 17,ids.length,order,offset);
  if (room) sim.switchRoom(room);
  const start = supper ? 1108 : 920.5;
  const walkers = [...sim.walkers.values()];
  let longest = 0, checked = false;
  const dt = 1/fps;
  for (let i = 0; ; i++) {
    const hour = 24*(weatherState.timeOfDay = timeAt(start+i*dt));
    // The last guest out can have a 40 m walk home after 21:00.
    if (hour >= 23.25) break;
    sim.update(dt,player,null);
    if (!checked && hour >= 19.5) {
      for (const w of walkers) assert.equal(w.room,"tavern",JSON.stringify({ day,fps,player,offset,id:w.id,hour }));
      checked = true;
    }
    for (const w of walkers) {
      // Brushing past is brief. Nobody walks a whole trip through others.
      w.pushing = w.blocked >= 3 && w.route?.length ? (w.pushing ?? 0) + dt : 0;
      assert(w.pushing < 5, w.id+" kept walking through people");
      if (w.lastRoom !== w.room || w.lastGoal !== w.goal || !w.route?.length) {
        if (w.lastRoom === null && w.room)
          assert(distance(w.previous,doors[w.room]) < .5, w.id+" vanished before the door");
        if (w.lastRoom && !w.room && w.lastRoom === room?.id)
          assert(distance(w.previous,room.exit.pos) < .3, w.id+" vanished before the mat");
        w.lastRoom = w.room;
        w.lastGoal = w.goal;
        w.low = Infinity;
        w.since = i;
      }
      w.previous ??= {};
      w.previous.x = w.obj.position.x;
      w.previous.z = w.obj.position.z;
      if (!w.route?.length || w.ambling) continue;
      const left = remaining(w.obj.position,w.route);
      if (left < w.low - .001) { w.low = left; w.since = i; }
      longest = Math.max(longest, (i-w.since)*dt);
    }
  }
  for (const w of walkers) {
    assert.equal(w.room,w.id,JSON.stringify({ day,fps,player,offset,id:w.id,room:w.room }));
    w.obj.removeFromParent();
  }
  return longest;
}
