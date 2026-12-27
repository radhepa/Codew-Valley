import assert from "node:assert/strict";
import { test } from "node:test";
import { Room } from "../src/game/interiors.ts";
import { cast, evening, readRoom } from "./village-sim.mjs";
import { doors } from "../src/game/layout.ts";

test("the player cannot block arrivals or departures on either side of the door", async t => {
  const room = new Room("tavern",await readRoom("public/models/interior_tavern.glb"));
  let longest = 0;
  for (const day of [1,2,3]) for (const fps of [20,60]) for (const inside of [true,false]) {
    const mat = inside ? room.exit.pos : doors.tavern;
    const pts = [[0,1],[0,0],[-1,.15],[1,.15],[.68,.19],[-.68,.19],[0,1.45],[-.4,.6],[.4,.6]];
    for (const [i,[dx,dz]] of pts.entries()) {
      const player = { x:mat.x+dx,z:mat.z+(inside ? -dz : dz) };
      const order = i%2 ? [...cast].reverse() : cast;
      longest = Math.max(longest,evening(inside ? room : null,day,fps,order,player));
    }
  }
  t.diagnostic("108 evenings, longest pause " + longest.toFixed(3) + "s");
  assert(longest <= 3.1);
});
