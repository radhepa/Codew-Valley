import test from "node:test";
import assert from "node:assert/strict";
import { adventures, skills, routes, findRoute, pinned, register } from "../src/guide/routes.ts";
import { codexById } from "../src/content/codex.ts";
import { fresh, packVillage, readVillage } from "../src/save-format.ts";
import { newLedger, validLedger } from "../src/order/progress.ts";
import { TRIALS } from "../src/order/syllabus.ts";
import { PATHS } from "../src/wilds/paths.ts";
import { LETTERS } from "../src/content/mending.ts";
import { CATCHES, emptyLog } from "../src/guide/catches.ts";
import { orchardLit } from "../src/acts.ts";

const tasks = adventures.flatMap(a => a.tasks);
test("The acts open in order: Offby, the Lanternwild, then the Order",()=>{
  const d = all(), at = home => register(d).open(tasks.find(t=>t.home===home));
  assert.deepEqual([at("trails"),at("tower")],[false,false]);
  assert.equal(orchardLit(d),false);
  d.done=tasks.filter(t=>t.home==="village").map(t=>t.key);
  assert.deepEqual([at("trails"),at("tower")],[true,false]);
  assert.match(register(d).gate(tasks.find(t=>t.home==="tower")).reason,/orchard/);
  d.life.lanternwild.solved=PATHS.slice(0,-1).map(p=>p.id);
  assert.equal(at("tower"),false);
  d.life.lanternwild.solved.push(PATHS.at(-1).id);
  assert.deepEqual([orchardLit(d),at("tower")],[true,true]);
  // An older save that had already followed Wick keeps its seals, and waits for the town.
  d.done=[];
  assert.deepEqual([at("trails"),at("tower"),orchardLit(d)],[false,false,false]);
  assert.equal(register(d).count(adventures[1]),PATHS.length);
  assert.equal(register(d).gate(tasks.find(t=>t.home==="tower")).lead.key,"t01-first-words");
});
const all = () => {
  const d = fresh();
  d.life = {
    desk:{pages:[{title:"x",source:"",input:""}],active:0,letter:0,mode:"notes",mended:[]},
    order:newLedger(),runes:{solved:[]},
    catches:emptyLog(),
    lanternwild:{current:0,solved:[],best:{},witnessed:[]},
  };
  return d;
};
function finish(d,t) {
  assert.ok(register(d).ready(t), t.key);
  switch(t.home) {
    case "village": d.done.push(t.key); break;
    case "trails": d.life.lanternwild.solved.push(PATHS[t.index].id); break;
    case "tower": d.life.order.wins.push(TRIALS[t.index].id); break;
    case "walks": d.life.runes.solved.push(t.key); break;
    case "repairs": d.life.desk.mended.push(LETTERS[t.index].id); break;
    case "catches": {
      const id = CATCHES[t.index].id;
      d.life.catches.evidence[id]={value:"0",expected:"1",actual:"0",printed:"",caught:true};
      d.life.catches.fixed.push(id);
      break;
    }
  }
}

test("A quick check resumes at the task but never earns a building part",()=>{
  const d = fresh();
  const first = register(d).next(adventures[0]);
  assert.equal(register(d).draft(first), false);
  d.quiz[first.key] = true;
  const reg = register(d);
  assert.equal(reg.draft(first), true);
  assert.equal(reg.done(first), false);
  assert.equal(reg.next(adventures[0]), first);
  assert.deepEqual(d.drafts, {});
});

test("A new founder can open every page without acquiring any progress",()=>{
  const d = fresh(), before = JSON.stringify(d);
  const reg = register(d);
  assert.equal(reg.next(adventures[0]).key,"t01-first-words");
  assert.equal(new Set(routes.map(r=>r.id)).size,routes.length);
  assert.equal(new Set(tasks.map(t=>t.key)).size,tasks.length);
  for (const t of tasks) {
    assert.ok(codexById.has(t.page),t.key);
    assert.ok(t.topic && t.title && t.place,t.key);
    if (!reg.open(t)) assert.ok(reg.ready(reg.gate(t).lead),t.key);
  }
  for (const r of routes) {
    assert.equal(reg.count(r),0);
    assert.ok(reg.ready(reg.focus(r).play),r.id);
    assert.equal(new Set(r.tasks).size,r.tasks.length);
    if (skills.includes(r)) {
      assert.ok(new Set(r.tasks.map(t=>t.home)).size>=2,r.id);
      assert.ok(reg.next(r),r.id);
      assert.equal(r.tasks.filter(t=>t.home==="catches").length,1);
    }
  }
  assert.equal(JSON.stringify(d),before);
});

test("Every route can be followed to completion from a fresh village, through legal prerequisites only",()=>{
  for(const r of routes) {
    const d = all();
    let n = 0;
    for(;;) {
      const reg = register(d);
      const {play,target} = reg.focus(r);
      if (!play) break;
      assert.ok(target && !reg.done(target),r.id);
      finish(d,play);
      assert.ok(++n<=tasks.length,r.id);
    }
    assert.equal(register(d).count(r),r.tasks.length,r.id);
    assert.ok(validLedger(d.life.order));
    const imported = readVillage(packVillage(d,"3.1.0"));
    assert.equal(register(imported).count(r),r.tasks.length,r.id);
  }
});

test("Every locked row offers a playable lead, including after skipped optional duels and trails",()=>{
  const d = all();
  for (let i=0; i<tasks.length; i++) {
    const reg = register(d);
    for(const t of tasks) {
      if(!reg.open(t)) assert.ok(reg.ready(reg.gate(t).lead),t.key);
      else assert.equal(reg.gate(t),undefined);
    }
    const r = adventures.find(r => reg.next(r));
    finish(d,reg.next(r));
  }
  for (const r of routes) {
    assert.equal(register(d).focus(r).play,undefined);
    assert.equal(register(d).count(r),r.tasks.length);
  }
});

test("A saved draft takes precedence, respects unlocks, and keeps its credits across skills",()=>{
  const d = all();
  d.life.logbook={pin:"clock"};
  d.life.desk.letter=9;
  d.drafts["letter-bell_time"]="print(24)";
  d.drafts["tower-ratchet"]="pass";
  assert.equal(pinned(readVillage(packVillage(d,"3.1.0"))).id,"clock");
  const task = register(d).next(pinned(d));
  assert.equal(task.key,"letter-bell_time");
  finish(d,task);
  assert.equal(register(d).count(findRoute("clock")),1);
  assert.equal(register(d).count(findRoute("repairs")),1);
  assert.equal(register(d).focus(pinned(d)).play.key,"catch-clock");
  finish(d,register(d).focus(pinned(d)).play);
  // The tower is boarded up until the town stands and the orchard is lit, whatever was won there before.
  assert.equal(register(d).focus(pinned(d)).play.key,"t01-first-words");
  assert.equal(register(d).open(tasks.find(t=>t.key==="tower-first-drop")),false);
  const before=d.done;
  d.done=tasks.filter(t=>t.home==="village").map(t=>t.key);
  assert.equal(register(d).focus(pinned(d)).play.key,"pip-first-clock");
  finish(d,register(d).focus(pinned(d)).play);
  assert.equal(register(d).focus(pinned(d)).play.key,"wild-paws");
  d.life.lanternwild.solved=PATHS.map(p=>p.id);
  assert.equal(register(d).focus(pinned(d)).play.key,"tower-first-drop");
  d.life.lanternwild.solved=[];
  d.done=before;
  // A typed input opens the card without its short lessons, so the page must say Resume.
  const typed = adventures.flatMap(a=>a.tasks).find(t=>t.home==="catches" && register(d).needed(t));
  d.life.catches.inputs[CATCHES[typed.index].id]="1";
  assert.equal(register(d).draft(typed),true);
  assert.equal(register(d).needed(typed),0);
  d.life.logbook.pin="retired";
  assert.equal(pinned(d),undefined);
  d.life.logbook.pin=42;
  assert.throws(()=>readVillage(packVillage(d,"3.1.0")));
});
