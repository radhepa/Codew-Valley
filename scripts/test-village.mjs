import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { Group, Scene, Vector3 } from "three";
import { store } from "../src/state.ts";
import { characterModel } from "../src/game/models.ts";
import { steer } from "../src/game/rig.ts";
import { DAY_SEGMENTS, DAY_S, weatherState } from "../src/game/weather-state.ts";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { BUILDINGS } from "../src/content/index.ts";
import { schedule, guestSpots, capacity } from "../src/life/schedule.ts";
import { SITES, doors, landmarks, scenery, siteCircles, trees, rocks, posts, BLOSSOMS, POND } from "../src/game/layout.ts";
import { distance, Pursuit, WalkGrid } from "../src/game/navigation.ts";
import { Villagers, villageGrid } from "../src/game/villagers.ts";
import { Room, placeholder } from "../src/game/interiors.ts";

const ids = BUILDINGS.map(b => b.id);
test("chapter starts and completions, three days of fair weather and rain", () => {
  for (let n = 0; n <= ids.length; n++) for (const start of [false,true]) {
    const finished = new Set(ids.slice(0,n));
    const arrived = new Set(BUILDINGS.filter((b,i) => b.villager &&
      (i < n || (start && i === n && b.villager.arrives === "start"))).map(b => b.id));
    for (const rain of [false,true]) for (const day of [1,2,3]) {
      const trips = new Map();
      for (let minute = 0; minute < 1440; minute += 10) {
        const plan = schedule(minute/1440, day, rain, finished, arrived);
        assert.deepEqual(new Set(plan.keys()), arrived);
        if (!rain && arrived.size >= 2 && minute >= 420 && minute < 1080)
          assert([...plan.values()].some(stop => !stop.inside));
        const used = new Set();
        const guests = new Map();
        for (const [id,{ place, spot, inside }] of plan) {
          const key = place + "/" + spot;
          assert(!used.has(key), key);
          used.add(key);
          if (rain) assert(inside);
          if (inside) {
            assert(finished.has(place), key);
            if (guestSpots.includes(spot)) {
              guests.set(place, (guests.get(place) ?? 0) + 1);
              assert(guests.get(place) <= capacity(place));
            } else {
              assert.equal(place, id);
              assert(["spot_bed","spot_host"].includes(spot));
            }
          } else if (spot === "yard") assert.equal(place,id);
          else {
            assert(landmarks[place]?.[spot]);
            if (place === "square") assert(finished.has("market"));
          }
          if (minute < 300 || minute >= 1320) {
            assert(inside);
            assert.equal(place, finished.has(id) ? id : "tavern");
          }
          if (!trips.has(id)) trips.set(id, []);
          const stops = trips.get(id);
          if (stops.at(-1) !== key) stops.push(key);
        }
      }
      for (const [id,stops] of trips) {
        assert(stops.length >= 4, JSON.stringify({ n, start, day, rain, id, stops }));
        if (!rain && n === ids.length) assert(new Set(stops).size >= 4, id);
      }
    }
  }
});

test("midday completion and arrival, deterministic even if models finish loading out of order", () => {
  const inn = new Set(["tavern"]), both = new Set(["mill","tavern"]);
  assert.equal(schedule(.34,1,false,inn,both).get("mill").spot,"yard");
  assert.equal(schedule(0,1,false,inn,both).get("mill").place,"tavern");
  assert.equal(schedule(0,1,false,both,both).get("mill").place,"mill");
  const all = new Set(ids);
  const plans = day => Array.from({ length: 24 }, (_,h) => schedule(h/24,day,false,all,all));
  assert.notDeepEqual(plans(1),plans(2));
  assert.deepEqual(plans(1),plans(1).map((_,h) => schedule(h/24,1,false,all,new Set([...all].reverse()))));
});

function checkRoutes(grid, positions, solids) {
  const points = positions.map(p => {
    const result = grid.near(p);
    assert(result && distance(p,result) < .8, JSON.stringify({ p,result }));
    return result;
  });
  // Check the swept centre line, including long straight runs between corners.
  for (const from of points) for (const to of points) {
    const route = grid.route(from,to);
    assert(route, JSON.stringify({ from,to }));
    assert.deepEqual(route.at(-1),to);
    let a = from;
    for (const b of route) {
      const dx = b.x-a.x, dz = b.z-a.z;
      for (const s of solids) {
        if ("r" in s) {
          const t = Math.min(1,Math.max(0,((s.x-a.x)*dx+(s.z-a.z)*dz)/(dx*dx+dz*dz || 1)));
          const d2 = (a.x+t*dx-s.x)**2 + (a.z+t*dz-s.z)**2;
          assert(d2 >= (s.r+.33)**2);
        } else {
          const count = Math.max(1, Math.ceil(distance(a,b)/.1));
          for (let j = 0; j <= count; j++) {
            const x = a.x+dx*j/count, z = a.z+dz*j/count;
            const gap = Math.max(s.min.x-x, x-s.max.x,0)**2 + Math.max(s.min.z-z, z-s.max.z,0)**2;
            assert(gap >= .33**2);
          }
        }
      }
      a = b;
    }
  }
}

function villageSolids() {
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

test("all doorsteps, worksites and landmarks connect with every plot solid", () => {
  const solids = villageSolids();
  checkRoutes(villageGrid(solids), [...Object.values(doors), ...ids.map(id => SITES[id].villager),
    ...Object.values(landmarks).flat()], [...solids,...scenery]);
});

test("a blocked trip waits safely, a detour leaves the grid reusable", () => {
  const bounds = { min: { x:-4,z:-4 }, max: { x:4,z:4 } };
  const a = { x:-2,z:0 }, b = { x:2,z:0 };
  const grid = new WalkGrid(bounds,.2,[]);
  const straight = grid.route(a,b);
  assert(grid.route(a,b,[{ x:0,z:0 }]).length > straight.length);
  assert.deepEqual(grid.route(a,b),straight);
  const wall = { min: { x:-.25,z:-4 }, max: { x:.25,z:4 } };
  assert.equal(new WalkGrid(bounds,.2,[wall]).route(a,b),null);
});

// Read geometry and transforms without decoding textures or requiring a browser.
async function readRoom(path) {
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

for (const id of ["placeholder", ...ids]) {
  const path = "public/models/interior_" + id + ".glb";
  if (id !== "placeholder" && !existsSync(path)) continue;
  test("every indoor marker is reachable in " + id, async () => {
    const room = new Room(id, id === "placeholder" ? placeholder() : await readRoom(path));
    for (const key of ["door","spot_bed","spot_host", ...guestSpots.slice(0,capacity(id))]) assert(room.spots.has(key), key);
    checkRoutes(room.grid,[...room.spots.values()],room.obstacles);
  });
}


const cast = BUILDINGS.filter(b => b.villager).map(b => b.id);
function village(day, hour, finished = ids.length, order = cast) {
  store.data.life.clock = { day };
  weatherState.timeOfDay = hour / 24;
  const sim = new Villagers(new Scene(), villageSolids());
  sim.sync(new Set(ids.slice(0,finished)), new Set(order));
  const models = order.map(id => {
    const obj = new Group();
    obj.userData.heading = {};
    sim.add(id, obj);
    return obj;
  });
  return { sim, models };
}

test("a rejected character download still supplies an animated stand-in on resume", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw Error("offline"); });
  t.mock.method(console, "warn", () => {});
  const first = await characterModel("fisher");
  const second = await characterModel("fisher");
  assert.equal(fetch.mock.callCount(), 1);
  assert.notEqual(first, second);
  for (const obj of [first,second]) assert(obj.getObjectByName("head") && obj.getObjectByName("leg_l"));
});

test("pursue a moving villager round the dock and tavern", () => {
  const solids = villageSolids(), grid = villageGrid(solids);
  for (const [x,z,to] of [[6,0,SITES.dock.villager],[-6,-7,{ x:5,z:-7 }]]) {
    const path = new Pursuit(), p = new Vector3(x,0,z), v = new Vector3();
    const goal = new Vector3(to.x,0,to.z);
    for (let i = 0; i < 180 && distance(p,goal) >= 2; i++) {
      goal.z += .05;
      const q = path.next(grid,p,goal,.05);
      assert(q);
      const dir = new Vector3(q.x-p.x,0,q.z-p.z);
      dir.setLength(Math.min(5.2,10*dir.length()));
      steer(v,dir.x,dir.z,.05);
      p.addScaledVector(v,.05);
      for (const s of solids) assert(distance(p,s) > s.r+.29, JSON.stringify({ p,s }));
    }
    assert(distance(p,goal) < 2);
  }
});

function timeAt(seconds) {
  const cycle = seconds / DAY_S;
  const [a,b,c,d] = DAY_SEGMENTS.find(([a,b]) => cycle >= a && cycle < b);
  return (c + (cycle-a)*(d-c)/(b-a)) % 1;
}

test("daylight street traffic and individual walking time on the game clock", () => {
  for (const n of [1,6,12]) for (const day of [1,2,3]) {
    const order = cast.slice(0,n+1);
    const { sim,models } = village(day, timeAt(0)*24, n, order);
    let light = 0, outdoors = 0, active = 0;
    const steps = order.map(() => 0);
    for (let i = 0; i < DAY_S*20; i++) {
      const hour = (weatherState.timeOfDay = timeAt(i/20)) * 24;
      sim.update(.05,{ x:0,z:9 },null);
      let count = 0, moving = false;
      for (const [j,id] of order.entries()) {
        if (models[j].visible) count++;
        if (sim.speed(id)) { steps[j]++; moving = true; }
      }
      if (hour < 7 || hour >= 18) continue;
      assert(count, JSON.stringify({ n,day,hour }));
      light++;
      outdoors += count;
      if (moving) active++;
    }
    assert(outdoors / light >= order.length/3);
    if (n === 12) assert(active / light > .75);
    steps.forEach((s,j) => assert(s/20 >= 295, JSON.stringify({ n,day,id:order[j],seconds:s/20 })));
  }
});

test("supper traffic with the player parked on either landing, in both directions", async () => {
  const room = new Room("tavern", await readRoom("public/models/interior_tavern.glb"));
  for (const day of [1,2,3]) for (const fps of [20,60]) for (const inside of [true,false]) {
    const order = fps === 20 ? cast : [...cast].reverse();
    const { sim, models } = village(day,17,ids.length,order);
    const mat = inside ? room.exit.pos : doors.tavern;
    const player = day === 1 ? mat : day === 2
      ? { x:mat.x+(fps === 20 ? .68 : 1), z:mat.z-.14 } : { x:-4,z:1 };
    if (inside) sim.switchRoom(room);
    const spawn = sim.landing(mat, inside ? "tavern" : null);
    assert(spawn && distance(spawn,mat) >= .78);
    let supper = false;
    // 17:00 to after midnight, including the faster hours after dusk.
    for (let i = 0; i < 340*fps; i++) {
      const hour = (weatherState.timeOfDay = timeAt(920.5+i/fps))*24;
      sim.update(1/fps,player,null);
      if (!supper && hour >= 19.5) {
        supper = true;
        for (const [id,w] of Object.entries(sim.where())) assert.equal(w.room,"tavern",JSON.stringify({ id,w,day,fps,inside }));
      }
      if (i%4) continue;
      for (let a = 0; a < models.length; a++) {
        const p = models[a];
        if (!p.parent) continue;
        if (p.visible) assert(distance(p.position,player) >= .75);
        for (let b = 0; b < a; b++) {
          const q = models[b];
          if (p.parent === q.parent) assert(distance(p.position,q.position) >= .75, order[a]+" and "+order[b]);
        }
      }
    }
    assert(supper);
    for (const [id,w] of Object.entries(sim.where())) assert.equal(w.room,id,JSON.stringify({ id,w,day,fps,inside }));
  }
});
