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
  "briar-patch": `for sign in bed:
    if bed.count(sign) % 2:
        return reply[sign]`,
  "garland": `for i, sign in enumerate(ring):
    if ring[i - 1] == ring[(i + 1) % len(ring)]:
        return reply[sign]`,
  "anneal": `rest = sorted(heats)[1:-1]
heat = sum(rest) / len(rest)
if heat >= 60:
    return "rain"
return "leaf" if heat <= 0 else "fire"`,
  "ratchet": `tooth = 0
for click in clicks:
    tooth = tooth + click if click else 0
return ["fire", "rain", "leaf"][tooth % 3]`,
  "bellows": `blowing = [left != right for left, right in valves]
if all(blowing):
    return "rain"
return "fire" if any(blowing) else "leaf"`,
  "pennant": `for word in reversed(message.split("/")):
    word = word.strip().lower()
    if word in reply:
        return reply[word]`,
  "carousel": `return reply[flags[(turn - 1) * stride % len(flags)]]`,
  "crosswind": `wind = high = low = 0
for gust in gusts:
    wind += gust
    high, low = max(high, wind), min(low, wind)
return "rain" if high > -low else "leaf" if high < -low else "fire"`,
  "undertow": `return reply[max(reply, key=votes.count)]`,
  "pearls": `tide = sum(worth.get(k, 0) * n for k, n in pearls.items())
return "fire" if not tide else "leaf" if tide > 0 else "rain"`,
  "tidebook": `clear = [n for n in notes if n["clear"]]
return reply[min(reversed(clear), key=lambda n: n["tide"])["mark"]]`,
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
  "postmarks": `letters.sort(key=lambda m: (m["day"], m["hour"]))
return reply[letters[len(letters) // 2]["sign"]]`,
  "three-beds": `for sign in reply:
    if all(sign in bed for bed in beds):
        return reply[sign]`,
  "peal": `ringing = [b for b in bells if minute % bells[b] == 0]
return reply[max(ringing, key=bells.get)]`,
  "layers": `low, high = 0, 3_000_000
while low < high:
    mid = (low + high + 1) // 2
    if mid * (mid + 1) // 2 <= ingots:
        low = mid
    else:
        high = mid - 1
return ["fire", "rain", "leaf"][low % 3]`,
  "cipher": `abc = "abcdefghijklmnopqrstuvwxyz"
return reply["".join(abc[(abc.index(c) - shift) % 26] for c in word)]`,
  "echo": `spell = {"same": past[-1], "back": past[-2]}.get(flag, flag) if len(past) > 1 else past[-1] if flag == "same" else flag
past.append(spell)
return reply[spell]`,
  "calm": `def height(i):
    return sum(h for sign, h in waves[i:i + 3])
return reply[waves[min(range(len(waves) - 2), key=height) + 1][0]]`,
  "patches": `seen, best = set(), (0, "")
for y, row in enumerate(pond):
    for x, pad in enumerate(row):
        todo, size = [(y, x)], 0
        while todo:
            r, c = todo.pop()
            inside = 0 <= r < len(pond) and 0 <= c < len(row)
            if not inside or (r, c) in seen or pond[r][c] != pad:
                continue
            seen.add((r, c))
            size += 1
            todo += [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]
        if pad != ".":
            best = max(best, (size, pad))
return reply[{"L": "leaf", "F": "fire", "R": "rain"}[best[1]]]`,
  "flipside": `if sign == "veil":
    past.append(sign)
    return "nova"
return reply[reply[sign]] if len(past) % 2 else reply[sign]`,
  "lullaby": `if night == 0:
    return "nova"
a, b = 1, 2
for _ in range(night - 1):
    a, b = b, a + b
return ["fire", "rain", "leaf"][a % 3]`,
  "errata": `ledger = {}
for line in page.split("\\n"):
    entry = line.split(",")
    if entry[0] == "write":
        ledger[entry[1]] = entry[2]
    elif entry[0] == "void":
        del ledger[entry[1]]
return reply[max(reply, key=list(ledger.values()).count)]`,
  "cabinet": `def find(drawer):
    if "page" in drawer:
        return drawer["page"]
    for value in drawer.values():
        found = find(value) if isinstance(value, dict) else None
        if found:
            return found
return reply[find(cabinet)]`,
  "stairs": `now, seen, steps = ["door"], {"door"}, 0
while "roof" not in now:
    now = list({to for here in now for to in stairs[here]} - seen)
    seen.update(now)
    steps += 1
return ["fire", "rain", "leaf"][steps % 3]`,
  "lanterns": `def best(oil, left):
    if not oil:
        return 0
    skip = best(oil[1:], left)
    return max(skip, oil[0] + best(oil[1:], left - oil[0])) if oil[0] <= left else skip
return ["fire", "rain", "leaf"][best(oil, night) % 3]`,
};

/** Two believable slips for every duel. Each must lose at least one bout. */
const slips = {
  "first-drop": ['return "leaf"', 'return "Fire"'],
  "briar-patch": ["return reply[max(bed, key=bed.count)]", "return reply[bed[-1]]"],
  "garland": [`for i in range(1, len(ring) - 1):
    if ring[i - 1] == ring[i + 1]:
        return reply[ring[i]]
return reply[ring[0]]`, "return reply[max(ring, key=ring.count)]"],
  "postmarks": [`letters.sort(key=lambda m: m["day"])
return reply[letters[len(letters) // 2]["sign"]]`, `letters.sort(key=lambda m: (m["day"], m["hour"]))
return reply[letters[0]["sign"]]`],
  "three-beds": ["return reply[min(set(beds[0]) & set(beds[1]) & set(reply))]", `for sign in reply:
    if any(sign in bed for bed in beds):
        return reply[sign]`],
  "anneal": [`heat = sum(heats) / len(heats)
return "leaf" if heat <= 0 else "rain" if heat >= 60 else "fire"`, `rest = sorted(heats)[1:-1]
heat = sum(rest) / len(rest)
return "leaf" if heat < 0 else "rain" if heat > 60 else "fire"`],
  "ratchet": ['return ["fire", "rain", "leaf"][sum(clicks) % 3]', 'return ["fire", "rain", "leaf"][abs(sum(clicks)) % 3]'],
  "bellows": [`blowing = [left or right for left, right in valves]
return "rain" if all(blowing) else "fire" if any(blowing) else "leaf"`, `blowing = [left != right for left, right in valves]
return "rain" if any(blowing) else "leaf"`],
  "peal": ["return reply[max(bells, key=bells.get)]", `return reply[[b for b in bells if minute % bells[b] == 0][0]]`],
  "layers": ['return ["fire", "rain", "leaf"][ingots % 3]', `low, high = 0, 1000
while low < high:
    mid = (low + high + 1) // 2
    if mid * (mid + 1) // 2 <= ingots:
        low = mid
    else:
        high = mid - 1
return ["fire", "rain", "leaf"][low % 3]`],
  "pennant": ['return reply[message.split("/")[-1].strip().lower()]', `for word in message.split("/"):
    if word.strip().lower() in reply:
        return reply[word.strip().lower()]`],
  "carousel": ["return reply[flags[(turn - 1) % len(flags)]]", "return reply[flags[turn * stride % len(flags)]]"],
  "crosswind": [`wind = sum(gusts)
return "rain" if wind > 0 else "leaf" if wind < 0 else "fire"`, `high, low = max(gusts), min(gusts)
return "rain" if high > -low else "leaf" if high < -low else "fire"`],
  "cipher": ['return reply.get("".join(chr(ord(c) - shift) for c in word), "leaf")', 'return reply.get("".join(chr((ord(c) - 97 + shift) % 26 + 97) for c in word), "leaf")'],
  "echo": [`spell = past[-1] if flag in ("same", "back") else flag
past.append(spell)
return reply[spell]`, `spell = flag
if flag == "same":
    spell = past[-1]
if flag == "back":
    spell = past[-2]
past.append(flag)
return reply.get(spell, "leaf")`],
  "undertow": ['return reply.get(max(votes, key=votes.count), "leaf")', "return reply[max(reply, key=votes.index)]"],
  "pearls": [`tide = sum(worth.get(k, 0) for k in pearls)
return "fire" if not tide else "leaf" if tide > 0 else "rain"`, `tide = sum(worth.get(k, 1) * n for k, n in pearls.items())
return "fire" if not tide else "leaf" if tide > 0 else "rain"`],
  "tidebook": ['return reply[min(notes, key=lambda n: n["tide"])["mark"]]', `clear = [n for n in notes if n["clear"]]
return reply[min(clear, key=lambda n: n["tide"])["mark"]]`],
  "calm": [`return reply[min(waves, key=lambda w: w[1])[0]]`, `i = min(range(len(waves)), key=lambda i: sum(h for s, h in waves[i:i + 3]))
return reply[waves[min(i + 1, len(waves) - 1)][0]]`],
  "patches": [`pads = "".join(pond)
return reply[{"L": "leaf", "F": "fire", "R": "rain"}[max("LFR", key=pads.count)]]`, `runs = [(len(r), c) for row in pond for c in "LFR" for r in "".join(p if p == c else " " for p in row).split()]
return reply[{"L": "leaf", "F": "fire", "R": "rain"}[max(runs)[1]]]`],
  "nova": ['return reply.get(sign, "leaf")', 'return "nova" if charge > 3 else reply.get(sign, "leaf")'],
  "reserve": ['return "nova" if sign == "veil" else reply[sign]', 'return "focus" if charge < 3 else "nova" if sign == "veil" else reply[sign]'],
  "parallax": ['return "nova" if mark == "veil" else reply[mark]', `if mark == "veil": return "nova"
ring = ["leaf", "fire", "rain"]
return reply[ring[(ring.index(mark) - shift) % 3]]`],
  "flipside": ['return "nova" if sign == "veil" else reply[sign]', `if sign == "veil":
    past.append(sign)
    return "nova"
return reply[reply[sign]] if past else reply[sign]`],
  "lullaby": ['return "nova" if night == 0 else ["fire", "rain", "leaf"][night % 3]', `if night == 0:
    return "nova"
a, b = 1, 1
for _ in range(night - 1):
    a, b = b, a + b
return ["fire", "rain", "leaf"][a % 3]`],
  "accounts": ['return reply[max(rows, key=lambda r: r["n"])["ink"]]', `inks = [r["ink"] for r in rows]
return reply[min(inks, key=inks.count)]`],
  "footnotes": ['return reply.get(rooms[start], "leaf")', 'return reply[[v for v in rooms.values() if v in reply][0]]'],
  "stacks": ['return reply[[t for t in tokens if t in reply][-1]]', `stack = []
for token in tokens:
    if token == "duel":
        b, a = stack.pop(), stack.pop()
        stack.append(a if reply[a] == b else b)
    else: stack.append(token)
return reply[stack[0]]`],
  "errata": [`entries = [line.split(",") for line in page.split("\\n")]
inks = [e[2] for e in entries if e[0] == "write"]
return reply[max(reply, key=inks.count)]`, `entries = [line.split(",") for line in page.split("\\n")]
gone = {e[1] for e in entries if e[0] == "void"}
inks = [e[2] for e in entries if e[0] == "write" and e[1] not in gone]
return reply[max(reply, key=inks.count)]`],
  "cabinet": [`text = str(cabinet)
return reply[min(reply, key=lambda s: text.index(s) if s in text else 9999)]`, `for value in cabinet.values():
    if isinstance(value, dict) and "page" in value:
        return reply[value["page"]]
return "leaf"`],
  "crown": [`while not isinstance(tree, str):
    tree = tree[0]
return reply[tree]`, `while not isinstance(tree, str):
    tree = tree[-1]
return reply[tree]`],
  "tomorrow": ['return "nova" if forecast[0] == "veil" else reply[forecast[0]]', 'return "nova" if charge == 3 else reply.get(forecast[0], "leaf")'],
  "stairs": [`here, steps = "door", 0
while here != "roof" and steps < 20:
    here = stairs[here][0]
    steps += 1
return ["fire", "rain", "leaf"][steps % 3]`, 'return ["fire", "rain", "leaf"][len(stairs) % 3]'],
  "lanterns": [`total = 0
for hours in sorted(oil, reverse=True):
    if total + hours <= night:
        total += hours
return ["fire", "rain", "leaf"][total % 3]`, 'return ["fire", "rain", "leaf"][min(sum(oil), night) % 3]'],
  "dawn": ['return "nova" if road[0] == "veil" else reply[road[0]]', `if road[0] == "veil":
    return "nova" if charge == 3 else "focus"
return reply[road[0]]`],
};

const spells='reply = {"leaf":"fire","fire":"rain","rain":"leaf"}\npast = []\n\n';
const program=(t,body)=>spells+t.starter.match(/^def cast\(.*\):/m)[0]+"\n    "+body.replaceAll("\n","\n    ");
const solutions=TRIALS.map(t=>program(t,answers[t.id]));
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
  assert.ok(!["SyntaxError","NameError"].includes(first.type),`${t.id} starter: ${first.message}`);
  assert.equal(slips[t.id].length,2,t.id);
  for(const body of slips[t.id])assert.equal(passes(run(program(t,body),bouts),bouts),false,"slip passed "+t.id+"\n"+body);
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
// One element per clue, sent as it is. The runner checks below need no riddle.
const samples=[0,1,2].map(n=>({target:5,moves:["leaf","fire","rain","leaf","fire"].map((_,k,all)=>({attack:all[(k+n)%5],clues:[all[(k+n)%5]]}))}));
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
const forged=run(spells+"def cast(sign):\n    return reply[sign]",samples).fights[0];
forged.turns[0].reply.spell="focus";
assert.equal(victory(samples[0],forged),false);
assert.equal(victory(samples[0],{won:true,turns:[]}),false);
assert.equal(run("raise SystemExit()",samples).fights[0].won,false);
const noLeak=run("def cast(sign):\n    import sys\n    return sys.version[:10]",samples);
assert.equal(noLeak.fights[0].turns[0].impact,"fizzle");
fn.destroy();
console.log(`Verified ${TRIALS.length} strategies in ${played} bouts, ${2*TRIALS.length} wrong answers, every starter, moves, return lines, per-turn locals, errors, isolation and replay integrity.`);
