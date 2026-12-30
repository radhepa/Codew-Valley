// Real CPython/WASM, the same callback boundary, clues and scoring as the tower.
// Reference strategies live only in this test. Nothing here ships with the game.
import { strict as assert } from "node:assert";
import { loadPyodide } from "pyodide";
import { codexById } from "../src/content/codex.ts";
import { HELPER } from "../src/python/helper.ts";
import { TRACE } from "../src/python/trace.ts";
import { DUELS, runDuels } from "../src/python/duels.ts";
import { COUNCIL, PER_MASTER } from "../src/order/council.ts";
import { TRIALS } from "../src/order/syllabus.ts";
import { boutsFor } from "../src/order/moves.ts";
import { victory } from "../src/order/rules.ts";

const answers = {
  "first-drop": 'return "fire"',
  "briar-patch": 'return "rain" if sign == "fire" else "fire"',
  "garland": "return reply[sign]",
  "anneal": `if heat >= 60:
    return "rain"
if heat <= 0:
    return "leaf"
return "fire"`,
  "ratchet": 'return ["fire","rain","leaf"][teeth % 3]',
  "bellows": `if left and right:
    return "rain"
if not left and not right:
    return "leaf"
return "fire"`,
  "pennant": 'return reply[message.split("/")[-1].lower()]',
  "carousel": 'return reply[flags[(turn - 1) % len(flags)]]',
  "crosswind": `wind = sum(gusts)
return "rain" if wind > 0 else "leaf" if wind < 0 else "fire"`,
  "undertow": 'return reply[max(votes, key=votes.count)]',
  "pearls": `t = sum({"red":-2,"blue":3}.get(p,0) for p in pearls)
return "fire" if not t else "leaf" if t>0 else "rain"`,
  "tidebook": `for note in reversed(notes):
    if note["clear"]:
        return reply[note["mark"]]`,
  "nova": `return "nova" if sign=="veil" else reply[sign]`,
  "reserve": `if sign == "veil":
    return "nova" if charge==3 else "focus"
return reply[sign]`,
  "parallax": `if mark == "veil": return "nova"
ring=["leaf","fire","rain"]
return reply[ring[(ring.index(mark)+shift)%3]]`,
  "accounts": `totals = {}
for row in rows:
    ink = row["ink"]
    totals[ink] = totals.get(ink,0) + row["n"]
return reply[max(totals,key=totals.get)]`,
  "footnotes": `here = start
while here in rooms:
    here = rooms[here]
return reply[here]`,
  "stacks": `stack = []
for token in tokens:
    if token == "duel":
        b,a = stack.pop(),stack.pop()
        stack.append(b if reply[a] == b else a)
    else: stack.append(token)
return reply[stack.pop()]`,
  "crown": `def winner(node):
    if isinstance(node,str):
        return node
    a,b = [winner(child) for child in node]
    return b if reply[a] == b else a
return reply[winner(tree)]`,
  "tomorrow": `if forecast[0] == "veil": return "nova"
if charge == 3 and "veil" not in forecast: return "nova"
return reply[forecast[0]]`,
  "dawn": `def plan(seq,h,c):
    if not seq: return (0, "")
    s,tail = seq[0],seq[1:]
    choices = []
    if s != "veil":
        choices.append((1+plan(tail,h,min(3,c+1))[0],reply[s]))
    if c == 3:
        choices.append(((3 if s == "veil" else 2)+plan(tail,h,0)[0],"nova"))
    if h>1:
        choices.append((plan(tail,h-1,min(3,c+2))[0],"focus"))
    return max(choices,default=(0,""))
return plan(road,hearts,charge)[1]`,
};

const spells='reply = {"leaf":"fire","fire":"rain","rain":"leaf"}\n\n';
const solutions=TRIALS.map(t=>spells+t.starter.match(/^def cast\(.*\):/m)[0]+"\n    "+answers[t.id].replaceAll("\n","\n    "));
if(process.argv.includes("--programs")){
  process.stdout.write(JSON.stringify(solutions));process.exit(0);
}
const py=await loadPyodide();
py.setStderr({batched:()=>{}}); // the deliberately broken starters have errors
py.runPython(HELPER);
py.runPython(TRACE);
py.runPython(DUELS);
const fn=py.globals.get("_pg_duel");
const run=(source,bouts)=>runDuels(fn,source,bouts);
const passes=(result,bouts)=>result.status==="ok" && result.fights.length===bouts.length
  && bouts.every((b,i)=>victory(b,result.fights[i]));
assert.equal(COUNCIL.length*PER_MASTER,TRIALS.length);
assert.equal(new Set(TRIALS.map(t=>t.id)).size,TRIALS.length);
let played=0;
for (const [i,t] of TRIALS.entries()){
  assert.ok(codexById.has(t.page),t.page);
  assert.equal(t.hints.length,3);
  // The starter must fit beside the arena at 1280×720 with line numbers.
  // Learners can still scroll horizontally in their own longer programs.
  assert.ok(t.starter.split("\n").every(line=>line.length<=40),"wide starter in "+t.id);
  const bouts=boutsFor(i);
  assert.deepEqual(bouts,boutsFor(i));
  const first=run(t.starter,bouts);
  assert.equal(passes(first,bouts),false,"starter passed "+t.id);
  assert.notEqual(first.type,"SyntaxError","starter syntax "+t.id);
  for(const seed of [0,1,173,4683]){
    const group=boutsFor(i,seed);
    assert.deepEqual(group,boutsFor(i,seed),"repeatable deals for "+t.id);
    if(seed&&i)assert.notDeepEqual(group,bouts,"remix changed at least one call in "+t.id);
    const got=run(solutions[i],group);
    assert.ok(passes(got,group),t.id+" "+JSON.stringify({status:got.status,message:got.message,
      fails:got.fights.filter(f=>!f.won).map(f=>f.turns.map(e=>[e.args,e.reply.returned,e.note]))}));
    for(const f of got.fights)for(const turn of f.turns){
      assert.ok(turn.reply.line>0);
      assert.ok(Object.keys(turn.reply.locals).length>0);
    }
    played+=group.length;
  }
  for(const spam of ["leaf","fire","rain","nova","focus"]) {
    const pass=passes(run(`def cast(*args):\n    return "${spam}"`,bouts),bouts);
    assert.equal(pass,i===0&&spam==="fire",t.id+" spam "+spam);
  }
}
const samples=boutsFor(2);
assert.equal(run("pass",samples).type,"TypeError");
assert.equal(run("def cast(): return 0",samples).type,"TypeError");
const failure=run("def cast(sign):\n    return 4 / 0",samples);
assert.equal(failure.line,2);
assert.equal(failure.type,"ZeroDivisionError");
const wrong=run("def cast(sign):\n    print(sign)",samples).fights[0];
assert.equal(wrong.turns[0].reply.returned,"None");
assert.equal(wrong.turns[0].reply.output,samples[0].moves[0].attack+"\n");
assert.equal(wrong.turns[0].reply.line,2);
assert.equal(wrong.turns.length,3);
const fresh=run('calls=[]\ndef cast(a):\n    calls.append(a)\n    print(len(calls))\n    return "fire"',samples);
for(const f of fresh.fights)assert.equal(f.turns[0].reply.output,"1\n");
const forged=run(solutions[2],samples).fights[0];
forged.turns[0].reply.spell="focus";
assert.equal(victory(samples[0],forged),false);
assert.equal(victory(samples[0],{won:true,turns:[]}),false);
assert.equal(run("raise SystemExit()",samples).fights[0].won,false);
const noLeak=run("def cast(sign):\n    import sys\n    return sys.version[:10]",samples);
assert.equal(noLeak.fights[0].turns[0].impact,"fizzle");
fn.destroy();
console.log(`Verified ${TRIALS.length} strategies in ${played} bouts, every starter, moves, return lines, per-turn locals, errors, isolation and replay integrity.`);
