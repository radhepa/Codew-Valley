import test from "node:test";
import assert from "node:assert/strict";
import { Store } from "../src/state.ts";
import { fresh, readVillage, packVillage } from "../src/save-format.ts";
import { newFolio, validFolio, revise, resizeBoard, receiveBoard, shareBoard } from "../src/wilds/blueprint.ts";
import { canStudy, drops, newLedger, recommend, restoredDrop, validLedger } from "../src/order/progress.ts";
import { COUNCIL, PER_MASTER } from "../src/order/council.ts";
import { heartsFilled } from "../src/heart-curve.ts";
import { TRIALS } from "../src/order/syllabus.ts";
import { adventures, register } from "../src/guide/routes.ts";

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
test("a save from before slow friendships boots with the same hearts, and the open tower survives a reload", () => {
  const { curve, ...old } = original;
  const friends = { miller: { points: 450, met: true, asked: [], talkedOn: "", heard: 3, milestones: 2 } };
  const data = browser(JSON.stringify({ ...old, friends, opened: ["tavern"] }));
  const store = new Store();
  assert.equal(heartsFilled(store.data.friends.miller.points), 4);
  const points = store.data.friends.miller.points;
  store.data.opened.push("order");
  assert.ok(store.save());
  const again = new Store();
  assert.deepEqual(again.data.opened, ["tavern", "order"]);
  assert.equal(again.data.friends.miller.points, points);
  assert.equal(JSON.parse(data.get(key)).data?.curve ?? JSON.parse(data.get(key)).curve, 2);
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
test("the Order opens four more duels after the first and the next floor after three wins",()=>{
  const order=newLedger();
  assert.equal(canStudy(order,0),true);
  assert.equal(canStudy(order,1),false);
  for(let n=0;n<7;n++){
    const i=n*PER_MASTER;
    assert.equal(recommend(order),i);
    order.wins.push(TRIALS[i].id);
    assert.equal(canStudy(order,i+PER_MASTER-1),true);
    assert.equal(canStudy(order,i+PER_MASTER),false);
    order.wins.push(TRIALS[i+1].id);
    assert.equal(restoredDrop(order,n),false);
    order.wins.push(TRIALS[i+2].id);
    if(n===6){
      assert.equal(restoredDrop(order,n),false);
      order.wins.push("dawn");
    }
    assert.equal(restoredDrop(order,n),true);
    assert.equal(validLedger(order),true);
  }
  assert.equal(drops(order),7);
  assert.equal(recommend(order),3);
  order.current=TRIALS.length-1;
  order.finale=true;
  const v={...fresh(),life:{order},drafts:{"tower-dawn":"def cast(sign): pass"}};
  assert.deepEqual(readVillage(packVillage(v,"3.0.0")),v);
  for(const corrupt of [{current:-1},{current:35},{current:2.5},{perfect:["missing"]},{wins:["garland"]},
    {wins:["first-drop","first-drop"]},{tales:["unseen"]},{finale:true},{kept:["nobody"]},{kept:"briar"},{kept:null}]){
    assert.throws(()=>readVillage(packVillage({...fresh(),life:{order:{...newLedger(),...corrupt}}},"3.0.0")));
  }
});
test("ledgers from the 21 duels keep every win, drop, tale and place",()=>{
  // The shape and order saved up to version 3.3.2.
  const early="first-drop briar-patch garland anneal ratchet bellows pennant carousel crosswind undertow pearls tidebook nova reserve parallax accounts footnotes stacks crown tomorrow dawn".split(" ");
  const old=(wins,current,more={})=>({arrived:true,current,wins,perfect:[],tales:[],finale:false,...more});
  const load=order=>readVillage(packVillage({...fresh(),life:{order}},"3.3.2")).life.order;
  const floors=COUNCIL.map(m=>m.id);
  // Two wins on every floor, as the old rule asked, with the last duel fought.
  const done=early.filter((id,i)=>i%3<2||id==="dawn");
  const finished=load(old(done,20,{perfect:["nova"],tales:floors,finale:true}));
  assert.equal(drops(finished),7);
  assert.equal(finished.finale,true);
  assert.deepEqual([finished.wins,finished.tales,finished.perfect],[done,floors,["nova"]]);
  assert.equal(TRIALS[finished.current].id,"dawn");
  assert.deepEqual(load(finished),finished);
  for(const [i,id] of early.entries())
    assert.equal(TRIALS[load(old(early,i,{tales:floors,finale:true})).current].id,id);
  // Halfway: Fig and Tonko are done, Kite has one win and is still being visited.
  const half=load(old(["first-drop","garland","anneal","bellows","pennant"],8,{tales:["briar"]}));
  assert.deepEqual(half.kept,["briar","flint"]);
  assert.deepEqual([drops(half),TRIALS[half.current].id],[2,"crosswind"]);
  assert.equal(TRIALS[recommend(half)].id,"crosswind");
  // The last floor never counted without the dawn.
  assert.equal(drops(load(old(early.slice(0,-1),20))),6);
  assert.deepEqual(load(old([],0)),{...newLedger(),arrived:true});
  for(const bad of [old([],21),old([],-1),old(["garland"],0),old(["first-drop"],0,{tales:["briar"]}),old(["first-drop"],0,{finale:true})])
    assert.throws(()=>load(bad));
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
test("closing one practice question keeps the drafts and hints of the others until the day ends", async () => {
  globalThis.window = { setTimeout: () => 0 };
  const { store } = await import("../src/state.ts");
  const { clock } = await import("../src/life/clock.ts");
  const { TEMPLATES } = await import("../src/life/review/templates/index.ts");
  const { openQuestion, questionById } = await import("../src/life/review/pool.ts");
  const d = clock.day;
  const [daily,ripple,card] = ["day","ripple","card"].map(k => `review-${k}-${d}`);
  store.data.drafts = { [daily]:"a", [ripple]:"b", [card]:"c", "review-day-0":"old", plan:"mine" };
  store.data.hints = { [daily]:1, [ripple]:2, [card]:3, "review-day-0":1 };
  let rune, solve, result;
  const app = { openRune: (r,done) => { rune = r; solve = done; } };
  const open = id => openQuestion(app,questionById(TEMPLATES[0].id,3),r => { result = r; },{id});
  open(ripple);
  rune.practice.onClose();
  await new Promise(r => setTimeout(r,5));
  assert.deepEqual(result,{id:ripple,solved:false,hints:2,fails:0});
  assert.deepEqual(store.data.drafts,{[daily]:"a",[ripple]:"b",[card]:"c",plan:"mine"});
  open(card);
  solve();
  assert.equal(result.solved,true);
  assert.equal(result.hints,3);
  assert.deepEqual(store.data.drafts,{[daily]:"a",[ripple]:"b",plan:"mine"});
  assert.deepEqual(store.data.hints,{[daily]:1,[ripple]:2});
});
test("Python starts again on the next run after a failed download", async () => {
  const workers = [];
  let blocked = false;
  globalThis.window = { setTimeout: () => 0 };
  globalThis.location = { href:"http://localhost/" };
  globalThis.Worker = class {
    constructor() {
      if (blocked) throw new Error("worker blocked");
      workers.push(this);
    }
    postMessage(m) { this.last = m; }
    terminate() { this.stopped = true; }
  };
  const { PythonRunner } = await import("../src/python/runner.ts");
  const runner = new PythonRunner();
  const first = runner.run("print(1)",[]);
  workers[0].onmessage({data:{type:"load-error",message:"offline"}});
  await assert.rejects(first,/retry/);
  assert.equal(runner.status.detail,"offline");
  assert.equal(runner.isRunning,false);
  blocked = true;
  await assert.rejects(runner.run("print(1)",[]),/retry/);
  assert.equal(runner.status.detail,"worker blocked");
  assert.equal(runner.isRunning,false);
  assert.equal(runner.status.state,"error");
  blocked = false;
  const second = runner.run("print(1)",[]);
  assert.equal(workers.length,2);
  assert.ok(workers[0].stopped);
  workers[0].onmessage({data:{type:"load-error",message:"stale message"}});
  assert.equal(runner.status.state,"loading");
  workers[1].onmessage({data:{type:"ready",version:"",pythonVersion:"3.14"}});
  await Promise.resolve();
  assert.equal(runner.status.detail,undefined);
  assert.equal(workers[1].last.type,"run");
  workers[1].onmessage({data:{type:"done",id:workers[1].last.id,result:{status:"ok"}}});
  assert.equal((await second).status,"ok");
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
