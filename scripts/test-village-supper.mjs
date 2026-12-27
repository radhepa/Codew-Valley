import assert from "node:assert/strict";
import { test } from "node:test";
import { Room } from "../src/game/interiors.ts";
import { cast, evening, readRoom } from "./village-sim.mjs";

test("departures from 19:30 for every former object-id retry offset", async t => {
  const room = new Room("tavern",await readRoom("public/models/interior_tavern.glb"));
  let longest = 0;
  for (let day=1; day<=10; day++) for (const fps of [20,60]) for (let offset=0; offset<7; offset++)
    longest = Math.max(longest,evening(room,day,fps,cast,{ x:-4,z:1 },offset));
  t.diagnostic("140 departures, longest pause " + longest.toFixed(3) + "s");
  assert(longest <= 3.1);
});
