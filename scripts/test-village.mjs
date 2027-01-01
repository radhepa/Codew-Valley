import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { Group, Scene, Vector3 } from "three";
import { cast, ids, readRoom, timeAt, timeOf, village, villageSolids } from "./village-sim.mjs";
import { installRodLesson } from "../src/life/fishing/lesson.ts";
import { characterModel, realModels } from "../src/game/models.ts";
import { Animator } from "../src/game/anim.ts";
import { COUNCIL, masterModel } from "../src/order/council.ts";
import { steer } from "../src/game/rig.ts";
import { DAY_S, weatherState } from "../src/game/weather-state.ts";
import { BUILDINGS } from "../src/content/index.ts";
import { PLACES, placeById } from "../src/life/projects/places.ts";
import { PROJECTS } from "../src/life/projects/runes.ts";
import { LINES } from "../src/life/projects/lines.ts";
import { store } from "../src/state.ts";
import { schedule, guestSpots, capacity } from "../src/life/schedule.ts";
import { playerGrid, villageGrid, SITES, doors, landmarks, pathDist, scenery } from "../src/game/layout.ts";
import { distance, Pursuit, WalkGrid } from "../src/game/navigation.ts";
import { Villagers } from "../src/game/villagers.ts";
import { Room, placeholder } from "../src/game/interiors.ts";
import { natureLevels, roomFloor } from "../src/game/sound-mix.ts";

test("rain follows the roof through changing weather and repeated door crossings", () => {
  for (const rain of [.3, .55, 1, 0]) {
    const w = { ...weatherState, rain, wet: rain ? .9 : 0, wind: .7 };
    const street = natureLevels(w, false, 0, 1, 0);
    const room = natureLevels(w, true, 0, 1, 0);
    assert.equal(room.pond, 0);
    assert.equal(room.hearth, 0);
    assert.equal(street.roof, 0);
    assert.equal(room.roof > 0, rain > 0);
    if (rain) assert(room.roof > room.rain + room.leaves);
    assert(room.wind < street.wind);
    assert.equal(natureLevels(w, true, 0, 0, 1).hearth, .64);
    assert.deepEqual(natureLevels(w, false, 0, 1, 0), street);
  }
  assert(natureLevels({ ...weatherState, rain: 0, wet: .8 }, true, 0, 0, 0).roof > 0);
  assert.equal(roomFloor("tavern", 0), "wood");
  assert.equal(roomFloor("bakery", 0), "stone");
  assert.equal(roomFloor("clocktower", -2), "wood");
  assert.equal(roomFloor("clocktower", 0), "stone");
});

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

const projects = PLACES.map(p => p.id);
test("the town projects match their runes, stay off the paths and leave the Antler House its ground", () => {
  assert.deepEqual(new Set(projects), new Set(PROJECTS.map(p => p.id)));
  assert(projects.length >= 8 && new Set(PROJECTS.map(p => p.requires)).size === projects.length);
  const solids = villageSolids();
  for (const p of PLACES) {
    assert.deepEqual(new Set(p.fans), new Set(Object.keys(LINES[p.id])), p.id);
    for (const fan of p.fans) assert(cast.includes(fan), p.id);
    for (const s of p.solids) {
      assert(pathDist(s.x, s.z) > s.r + .6, p.id + " stands on a path");
      assert(distance(s, { x: -9.2, z: 12.9 }) >= 4.5, p.id);
      for (const o of solids) assert(distance(s, o) > s.r + o.r + .3, JSON.stringify({ id: p.id, s, o }));
      for (const d of Object.values(doors)) assert(distance(s, d) > 2, p.id);
      for (const l of Object.values(landmarks).flat()) assert(distance(s, l) > s.r + .7, p.id);
    }
  }
});

test("projects join the day only once built, and nobody shares a seat", () => {
  const all = new Set(ids), people = new Set(cast), visits = new Map();
  const some = new Set(projects.filter((_, i) => i % 3 === 0));
  for (const rain of [false, true]) for (let day = 1; day <= 14; day++) for (let minute = 0; minute < 1440; minute += 10) {
    const at = [minute / 1440, day, rain, all, people];
    assert.deepEqual(schedule(...at, new Set()), schedule(...at));
    for (const built of [some, new Set(projects)]) {
      const plan = schedule(...at, built), used = new Set();
      assert.deepEqual(new Set(plan.keys()), people);
      for (const [id, { place, spot, inside }] of plan) {
        const key = place + "/" + spot;
        assert(!used.has(key), key);
        used.add(key);
        if (!placeById.has(place)) continue;
        const p = placeById.get(place);
        assert(built.has(place) && !rain && !inside && p.fans.includes(id) && p.uses[spot], key);
        if (p.evening) assert(minute >= 1020, key);
        if (built.size === projects.length) visits.set(key, (visits.get(key) ?? 0) + 1);
      }
    }
  }
  for (const p of PLACES) for (const i of p.uses.keys()) assert(visits.get(p.id + "/" + i) >= 3, p.id + "/" + i + " is hardly used");
  // Two people do meet over the board, and side by side on the bench.
  for (const id of ["project-draughts", "project-bench"]) {
    let together = 0;
    for (let day = 1; day <= 14; day++) for (let minute = 0; minute < 1440; minute += 10) {
      const stops = [...schedule(minute / 1440, day, false, all, people, new Set(projects)).values()];
      if (stops.filter(s => s.place === id).length === 2) together++;
    }
    assert(together, id);
  }
});

test("villagers walk to every project, settle in place, leave when the day moves on and get home", t => {
  const old = store.data.life.runes;
  t.after(() => { store.data.life.runes = old; });
  store.data.life.runes = { solved: projects };
  const solids = [...villageSolids(), ...PLACES.flatMap(p => p.solids)], used = new Set();
  let settled = 0;
  for (const day of [1, 2, 3, 4, 5, 6]) {
    store.data.life.clock = { day };
    weatherState.timeOfDay = 7 / 24;
    const sim = new Villagers(new Scene(), solids);
    sim.sync(new Set(ids), new Set(cast));
    for (const id of cast) {
      const obj = new Group();
      obj.userData.heading = {};
      sim.add(id, obj);
    }
    for (let i = 0; ; i++) {
      const hour = 24 * (weatherState.timeOfDay = timeAt(i / 10 + timeOf(7)));
      if (hour >= 23.25 || hour < 6.9) break;
      sim.update(.1, { x: 0, z: 9 }, null);
      const seats = [];
      for (const id of cast) {
        const place = sim.at(id);
        if (!place) continue;
        const w = sim.walkers.get(id), at = place + "/" + w.goal.spot;
        assert(!seats.includes(at), at);
        seats.push(at);
        used.add(at);
        assert.equal(sim.clip(id), w.use.clip);
        if (w.settled === 1) {
          settled++;
          assert(distance(w.obj.position, w.use.seat) < 1e-6 && w.obj.userData.rot === w.use.rot && !w.speed, at);
        }
      }
    }
    for (const w of sim.walkers.values()) assert.equal(w.room, w.id, day + " " + w.id + " never got home");
  }
  assert(settled > 1000);
  for (const p of PLACES) assert([...used].some(u => u.startsWith(p.id + "/")), p.id + " had no visitors in six days");
});

test("somebody waits beside a seat the player has taken, then sits down", t => {
  const old = store.data.life.runes;
  t.after(() => { store.data.life.runes = old; });
  store.data.life.runes = { solved: projects };
  const { sim, models } = village(1, 12, ids.length, ["tavern"]), [w] = sim.walkers.values();
  const use = placeById.get("project-swing").uses[0];
  w.goal = { place: "project-swing", spot: "0", inside: false };
  w.room = null;
  w.route = [];
  w.use = use;
  for (let i = 0; i < 30; i++) sim.update(.05, use.seat, null);
  assert(distance(models[0].position, use.at) < 1e-6 && !sim.clip("tavern"));
  for (let i = 0; i < 30; i++) sim.update(.05, { x: 0, z: 9 }, null);
  assert(distance(models[0].position, use.seat) < 1e-6);
  assert.equal(sim.clip("tavern"), use.clip);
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

test("all doorsteps, worksites and landmarks connect with every plot solid", () => {
  const solids = villageSolids();
  checkRoutes(villageGrid(solids), [...Object.values(doors), ...ids.map(id => SITES[id].villager),
    ...Object.values(landmarks).flat()], [...solids,...scenery]);
});

test("finished projects leave every path open and can all be reached", () => {
  const solids = [...villageSolids(), ...PLACES.flatMap(p => p.solids)];
  checkRoutes(villageGrid(solids), [...Object.values(doors), ...ids.map(id => SITES[id].villager),
    ...Object.values(landmarks).flat(), ...PLACES.flatMap(p => p.uses.map(u => u.at))], [...solids, ...scenery]);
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

for (const id of ["placeholder", ...ids]) {
  const path = "public/models/interior_" + id + ".glb";
  if (id !== "placeholder" && !existsSync(path)) continue;
  test("every indoor marker is reachable in " + id, async () => {
    const room = new Room(id, id === "placeholder" ? placeholder() : await readRoom(path));
    assert.equal(!!room.fire, ["tavern", "bakery", "forge", "guildhall", "dock", "clocktower"].includes(id), id);
    for (const key of ["door","spot_bed","spot_host", ...guestSpots.slice(0,capacity(id))]) assert(room.spots.has(key), key);
    checkRoutes(room.grid,[...room.spots.values()],room.obstacles);
  });
}

test("the Order gestures with the free hand while holding a staff or book", () => {
  for (const [i, teacher] of COUNCIL.entries()) {
    const actor = new Group();
    const left = new Group(), right = new Group();
    left.name = "arm_l";
    right.name = "arm_r";
    actor.add(left, right);
    const anim = new Animator(actor, masterModel(i));
    assert(anim.moves.clips.wave.parts.includes("hand_l"), teacher.name);
    for (const clip of [anim.moves.clips.wave, ...anim.moves.idles]) {
      assert(!clip.parts.includes("hand_r") && !clip.parts.includes("arm_r"), teacher.name);
    }
    // Still portraits settle on a conversational gesture. Check each possible
    // pose as well as the first line of speech, so a random one cannot regress.
    for (const gesture of [...anim.moves.says, ...anim.moves.hears]) {
      const pose = gesture.pose(anim.build.wave);
      assert(!pose.hand_r, teacher.name);
      assert(Math.abs(pose.arm_r?.[0] ?? 0) * anim.build.gain.arm_r < .25, teacher.name);
    }
    anim.speak("happy", 0, false);
    for (let n = 0; n < 18; n++) anim.update(.033);
    assert(Math.abs(left.rotation.x) > .55, teacher.name);
    assert(Math.abs(right.rotation.x) < .25, teacher.name);
  }
});

test("a rejected character download still supplies an animated stand-in on resume", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => { throw Error("offline"); });
  t.mock.method(console, "warn", () => {});
  const first = await characterModel("fisher");
  const second = await characterModel("fisher");
  assert.equal(fetch.mock.callCount(), 1);
  assert.notEqual(first, second);
  for (const obj of [first,second]) assert(obj.getObjectByName("head") && obj.getObjectByName("leg_l"));
});

test("a later visit retries an offline model once and keeps the recovered scene", async t => {
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  t.mock.method(console, "warn", () => {});
  // A minimal, textureless GLB can be decoded without a browser or GPU.
  const json = JSON.stringify({asset:{version:"2.0"},scene:0,scenes:[{nodes:[0]}],nodes:[{name:"restored"}]});
  const chunk = Buffer.from(json.padEnd(Math.ceil(json.length/4)*4));
  const header = Buffer.alloc(20);
  [0x46546c67,2,20+chunk.length,chunk.length,0x4e4f534a].forEach((n,i)=>header.writeUInt32LE(n,4*i));
  let count = 0;
  t.mock.method(globalThis, "fetch", async () => {
    if (++count === 1) throw Error("offline");
    return new Response(Buffer.concat([header,chunk]));
  });
  const id = "test_recovery";
  assert.ok((await characterModel(id)).getObjectByName("head"));
  assert.ok(!realModels.has(id));
  now += 20_000;
  const pair = await Promise.all([characterModel(id),characterModel(id)]);
  assert.notEqual(...pair);
  for (const scene of pair) assert.ok(scene.getObjectByName("restored"));
  assert.ok(realModels.has(id));
  now += 20_000;
  assert.ok((await characterModel(id)).getObjectByName("restored"));
  assert.equal(count,2);
});

test("a click on Daria from the empty mill plot works until construction begins", () => {
  const solids = villageSolids(), from = SITES.mill.pos;
  const early = playerGrid(solids, id => Number(id === "tavern"));
  const built = playerGrid(solids, () => 1);
  const target = SITES.mill.villager;
  assert(new Pursuit().next(early, from, target, .05));
  assert.equal(built.near(from), null);
  assert.equal(villageGrid(solids).near(from), null);
});

test("pursue a moving villager round the dock and tavern", () => {
  const solids = villageSolids(), grid = playerGrid(solids, () => 1);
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

test("a newcomer stands by the plot through the opening in heavy rain", () => {
  const sim = new Villagers(new Scene(),villageSolids());
  const obj = new Group();
  obj.userData.heading = {};
  weatherState.timeOfDay = .6;
  weatherState.rain = 1;
  sim.introduce("dock");
  sim.sync(new Set(["tavern","mill"]),new Set(["tavern","mill","dock"]));
  sim.add("dock",obj);
  const player = { x:0,z:9 };
  for (let i=0; i<900; i++) sim.update(.05,player,null);
  sim.introduce("dock",8);
  for (let i=0; i<140; i++) sim.update(.05,player,null);
  assert(obj.visible && distance(obj.position,SITES.dock.villager)<.4);
  for (let i=0; i<900; i++) sim.update(.05,player,null);
  assert.equal(sim.where().dock.room,"tavern");
  weatherState.rain = 0;
});

test("Marlo teaches nearby at the dock or in person elsewhere, never across scenes", () => {
  let tick, talk, lessons = 0, marlo = null;
  const world = { onFrame: fn => tick = fn, playerPos:new Vector3(14,0,4), villagerPos:() => marlo };
  const app = { finished:() => true, onTalk:(_,fn) => talk = fn };
  installRodLesson({world,app},()=>lessons>0,()=>lessons++);
  tick();
  marlo = new Vector3(0,0,-2);
  tick();
  assert.equal(lessons,0);
  marlo = new Vector3(16,0,4);
  tick();
  tick();
  assert.equal(lessons,1);
  lessons = 0;
  world.indoors = "tavern";
  world.playerPos.set(0,0,1);
  marlo.set(0,0,0);
  tick();
  assert.equal(lessons,0);
  assert(talk());
  assert.equal(lessons,1);
});

test("entering as the rain clears gives departing guests separate floor space", async () => {
  const room = new Room("tavern",await readRoom("public/models/interior_tavern.glb"));
  const { sim, models } = village(3,15.95);
  const player = doors.tavern;
  weatherState.rain = 1;
  for (let i=0; i<1504; i++) {
    weatherState.timeOfDay = timeAt(828.625+i*.05);
    if (i === 1500) weatherState.rain = 0;
    sim.update(.05,player,null);
  }
  sim.switchRoom(room);
  const visible = models.filter(m => m.visible);
  assert(visible.length >= 2);
  for (const a of visible) for (const b of visible)
    if (a !== b) assert(distance(a.position,b.position) >= .75);
});
