import test from "node:test";
import assert from "node:assert/strict";
import { Store } from "../src/state.ts";
import { fresh, readVillage, packVillage } from "../src/save-format.ts";

const key = "pyvillage.save.v1";
const original = {
  ...fresh(), introSeen: true, done: ["t01-first-words"], stone: 4,
  drafts: { plan: "print('café')", "letter-welcome": "# data only" },
  checked: "plan", friends: { pip: { points: 25, met: true, asked: [], talkedOn: "", heard: 1, milestones: 0 } },
  life: {
    desk: { pages: [{title:"test",source:"raise RuntimeError()",input:"stew"}], active:0, mode:"notes", letter:0, mended:["supper"] },
    runes:{ solved:["cook-guest-pot"] }, fishing:{ rod:true, casts:1, caught:{ minnow:{n:1,best:1.4,day:1} } },
    sword:{marks:[null,1]}, cooking:{known:["bread_loaf"],cooked:{bread_loaf:1},from:{},seen:[],fresh:[]},
  },
};
function browser(raw = JSON.stringify(original)) {
  const data = new Map([[key,raw]]);
  globalThis.window = { setTimeout };
  globalThis.localStorage = {
    getItem:k => data.get(k) ?? null, setItem:(k,v) => data.set(k,v),
  };
  return data;
}
test("raw 1.0 save and exported records preserve Python, friendship and activities", () => {
  const v1 = { wood:2,stone:3,done:[],introSeen:true,drafts:{story:"print(1)"} };
  assert.deepEqual(readVillage(JSON.stringify(v1)),{...fresh(), ...v1});
  assert.deepEqual(readVillage(packVillage(original,"1.3.0")),original);
});
test("Lanternwild progress, notebook hints and drafts survive export together", () => {
  const lanternwild = { current:1, solved:["paws"], best:{paws:1}, witnessed:[] };
  const v = { ...fresh(), drafts:{"wild-paws":"step(2)"}, hints:{"wild-paws":2}, life:{lanternwild} };
  assert.deepEqual(readVillage(packVillage(v,"2.0.0")),v);
  for (const change of [{current:-1},{current:500},{current:24},{best:{paws:-1}},{solved:["bogus"]},
                        {solved:["paws","paws"]},{witnessed:[7]}]) {
    const bad={ ...v, life:{lanternwild:{...lanternwild,...change}} };
    assert.throws(()=>readVillage(packVillage(bad,"2.0.0")));
  }
});
test("reject broken records and future formats before replacing anything", () => {
  for (const data of [[], null, { ...original, wood:-1 }, { ...original, done: "all" },
    { ...original, life:{desk:{pages:[]}} }, { ...original, hints:{huge:4000} },
    { format:"codew-valley", schema:2, village:original }, { ...original, friends:{pip: {}} },
    { ...original, life:{runes:{solved:null}} },
  ]) assert.throws(()=>readVillage(JSON.stringify(data)));
  assert.throws(()=>readVillage('{"__proto__":{"x":2}}'));
});
test("backup, restore, pagehide and a pending write", () => {
  const data = browser();
  const s = new Store();
  assert.deepEqual(s.data,original);
  s.changed();
  assert.equal(s.reset(),true);
  s.save();
  assert.deepEqual(JSON.parse(data.get(key)), fresh());
  const reset = new Store();
  assert.deepEqual(reset.backup, original);
  assert.ok(reset.replace(reset.backup));
  assert.deepEqual(new Store().data, original);
});
test("a damaged local record is never silently overwritten", () => {
  const data = browser("not JSON");
  const s = new Store();
  assert.ok(s.warning && s.original);
  assert.equal(s.save(),false);
  assert.equal(data.get(key),"not JSON");
});
test("no reset or replacement on storage failure", () => {
  const data = browser();
  const s = new Store();
  localStorage.setItem = () => { throw new Error("quota"); };
  assert.equal(s.reset(),false);
  assert.deepEqual(s.data,original);
  assert.equal(s.save(),false);
  assert.ok(s.warning);
  assert.deepEqual(JSON.parse(data.get(key)),original);
});
test("construction is atomic and unrepeatable", () => {
  browser();
  window.setTimeout = () => 0;
  const s = new Store();
  assert.equal(s.complete("plan",{wood:1,stone:4}),false);
  assert.equal(s.complete("plan",{wood:0,stone:4}),true);
  assert.equal(s.complete("plan",{wood:0,stone:4}),false);
  assert.equal(s.data.stone,0);
  assert.equal(s.data.checked,undefined);
});
test("showcase never reads, saves or restores a village", async () => {
  globalThis.location = {search:"?showcase"};
  let touches = 0;
  globalThis.localStorage = { getItem: () => touches++, setItem: () => touches++ };
  const { store } = await import("../src/state.ts?showcase");
  assert.deepEqual(store.data,fresh());
  assert.equal(store.reset(),false);
  assert.equal(store.backup,null);
  assert.ok(store.save());
  assert.equal(touches,0);
});
