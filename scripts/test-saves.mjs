import test from "node:test";
import assert from "node:assert/strict";
import { Store } from "../src/state.ts";
import { fresh, readVillage, packVillage } from "../src/save-format.ts";
import { newFolio, validFolio, revise, resizeBoard, receiveBoard, shareBoard } from "../src/wilds/blueprint.ts";
import { canStudy, drops, newLedger, recommend, restoredDrop, validLedger } from "../src/order/progress.ts";
import { TRIALS } from "../src/order/syllabus.ts";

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
test("the Island Workshop survives save migration and rejects corrupt workbenches",()=>{
  const workshop=newFolio();
  workshop.slots[0].tested=true;
  const v={...fresh(),life:{workshop},drafts:{"island-0":"step(2)\nlight()\nstep(2)"}};
  assert.deepEqual(readVillage(packVillage(v,"2.1.0")),v);
  assert.equal(validFolio({...workshop,active:6}),false);
  assert.equal(validFolio({...workshop,slots:workshop.slots.slice(1)}),false);
  for(const bad of [{name:"hi\nthere"},{season:5},{board:{rows:["^H","H."]}},
      {board:{rows:[">H"],ribbon:"a".repeat(73)}},{tested:2}]){
    const corrupt=structuredClone(v);
    Object.assign(corrupt.life.workshop.slots[0],bad);
    assert.throws(()=>readVillage(packVillage(corrupt,"2.1.0")));
  }
});
test("island exchange shares only readable maps and normalizes line endings",()=>{
  for(const slot of newFolio().slots){
    const text=shareBoard({...slot,tested:true,source:"import time"});
    assert.equal(text.includes("import time"),false);
    const decoded=receiveBoard(text.replaceAll("\n","\r\n"));
    assert.equal(shareBoard(decoded),text);
    assert.equal(decoded.tested,false);
  }
  const head="Lanternwild 1\ngrove\nRiver\n\n";
  for(const text of ["",head+"+>H",head+"#.\n>H..",head+"exec()\n>H....",head+"H",head+">H"+".".repeat(10),
                     head+"a".repeat(512),head.replace("grove","bad")+">H"])assert.throws(()=>receiveBoard(text));
});
test("brushes keep unique endpoints and resize protects both of them",()=>{
  const a=newFolio().slots[0].board;
  const b=revise(a,4,0,"<");
  assert.equal(a.rows[0],">.*.H");
  assert.equal(b.rows[0],"H.*.<");
  assert.deepEqual(revise(b,4,0,"H").rows[0],"<.*.H");
  assert.equal(revise(a,0,0,"^").rows[0],"^.*.H");
  assert.equal(revise(a,3,2,"v").rows[0],"..*.H");
  assert.throws(()=>revise(a,4,0,"k"));
  assert.throws(()=>revise(a,0,0,"~"));
  assert.throws(()=>resizeBoard(a,4,3));
  assert.throws(()=>resizeBoard(a,12,1));
  assert.throws(()=>resizeBoard(a,5,11));
  assert.deepEqual(resizeBoard(resizeBoard(a,11,10),5,3),a);
});
test("the Order opens two more lessons after the first and the next floor after two wins",()=>{
  const order=newLedger();
  assert.equal(canStudy(order,0),true);
  assert.equal(canStudy(order,1),false);
  for(let n=0;n<7;n++){
    const i=n*3;
    assert.equal(recommend(order),i);
    order.wins.push(TRIALS[i].id);
    assert.equal(canStudy(order,i+2),true);
    assert.equal(canStudy(order,i+3),false);
    order.wins.push(TRIALS[i+1].id);
    if(n===6){
      assert.equal(restoredDrop(order,n),false);
      order.wins.push(TRIALS[i+2].id);
    }
    assert.equal(restoredDrop(order,n),true);
    assert.equal(validLedger(order),true);
  }
  assert.equal(drops(order),7);
  assert.equal(recommend(order),2);
  order.current=20;
  order.finale=true;
  const v={...fresh(),life:{order},drafts:{"tower-dawn":"def cast(sign): pass"}};
  assert.deepEqual(readVillage(packVillage(v,"3.0.0")),v);
  for(const corrupt of [{current:-1},{current:21},{perfect:["missing"]},{wins:["garland"]},
    {wins:["first-drop","first-drop"]},{tales:["unseen"]},{finale:true}]){
    assert.throws(()=>readVillage(packVillage({...fresh(),life:{order:{...newLedger(),...corrupt}}},"3.0.0")));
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
