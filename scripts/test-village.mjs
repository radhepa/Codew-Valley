import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { Group, Scene } from "three";
import { weatherState } from "../src/game/weather-state.ts";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { BUILDINGS } from "../src/content/index.ts";
import { schedule, guestSpots, capacity } from "../src/life/schedule.ts";
import { SITES, doors, landmarks, scenery, siteCircles, trees, rocks, posts, BLOSSOMS, POND } from "../src/game/layout.ts";
import { distance, WalkGrid } from "../src/game/navigation.ts";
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
    ...[[6.2,-1.6,.75],[7.4,-.9,.45],[-2.65,4.17,.3],[-8,.5,.8],[9.5,-3,.6],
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


test("ten guests share the tavern doorway and make it home without overlapping", async () => {
  const room = new Room("tavern", await readRoom("public/models/interior_tavern.glb"));
  const sim = new Villagers(new Scene(), villageSolids());
  const cast = BUILDINGS.filter(b => b.villager).map(b => b.id);
  const models = [];
  weatherState.timeOfDay = .796;
  sim.sync(new Set(ids), new Set(cast));
  for (const id of cast) {
    const obj = new Group();
    obj.userData.heading = {};
    models.push(obj);
    sim.add(id, obj);
  }
  sim.switchRoom(room);
  assert.equal(models.filter(m => m.parent === room.scene).length, 11);
  weatherState.timeOfDay = 0;
  for (let i = 0; i < 1800; i++) {
    sim.update(.05, { x: -4, z: 1 }, null);
    for (let a = 0; a < models.length; a++) for (let b = 0; b < a; b++) {
      const p = models[a], q = models[b];
      if (p.parent && p.parent === q.parent) assert(distance(p.position, q.position) >= .7, cast[a] + " and " + cast[b]);
    }
  }
  for (const [id,w] of Object.entries(sim.where())) assert.equal(w.room,id);
});
