// Run against the actual worker's Python entry point, then replay every move
// with the independent game rules. Solutions stay out of the browser bundle.
import { strict as assert } from "node:assert";
import { loadPyodide } from "pyodide";
import { HELPER } from "../src/python/helper.ts";
import { TRACE } from "../src/python/trace.ts";
import { TRAILS } from "../src/python/trails.ts";
import { codexById } from "../src/content/codex.ts";
import { PATHS, REGIONS, available, gateAt } from "../src/wilds/paths.ts";
import { checkJourney, field, firstFrame, readTiles } from "../src/wilds/model.ts";

const solutions = {
  paws: "step(2)",
  kindle: "step(2)\nlight()\nstep(3)",
  elbow: "step()\nlight()\nright()\nstep(2)",
  duskbuds: "step(2)\nlight()\nleft()\nstep(2)\nlight()\nright()\nstep()",
  return: `def turn_back():
    for i in range(2):
        left()
turn_back()
step(2)
light()
turn_back()
step(4)`,
  bridge: "while can_step():\n    step()",
  hops: "for dot in ribbon():\n    hop()\n    light()\n    step()",
  lanes: "for i in range(int(ribbon())):\n    step(2)\n    light()\nstep()",
  zigzag: "for i in range(int(ribbon())):\n    step()\n    light()\n    left()\n    step()\n    right()",
  shore: "while can_step():\n    step()\nlight()\nright()\nwhile can_step():\n    step()",
  orchard: `while can_step():
    step()
    if here() == "bud":
        light()`,
  shallows: `while here() != "arch":
    if ahead() == "water":
        hop()
    else:
        step()`,
  windrose: `while can_step():
    step()
    if here() == "bud":
        light()
    elif here() == "left":
        left()
    elif here() == "right":
        right()`,
  lock: `step()
turn = left if ahead("left") == "key" else right
turn()
step()
for _ in range(2):
    right()
step()
turn()
step(2)
light()
step()`,
  sun: `while here() != "arch":
    if ahead() == "water":
        hop()
    else:
        step()
    if here() == "bud":
        light()
    elif here() == "left":
        left()
    elif here() == "right":
        right()`,
  paths: `def walk():
    while can_step():
        step()
    if here() == "bud":
        light()
for _ in range(4):
    walk()
    right()`,
  thread: `for c in ribbon():
    {"F":step,"L":left,"R":right,"*":light}[c]()`,
  distances: `def walk(n):
    step(n)
    if here() == "bud":
        light()
for s in ribbon().split():
    walk(int(s))
    right()`,
  verbs: `actions = {"fish":hop,"paw":step,"star":light,"sun":right,"fern":left}
for word in ribbon().split():
    actions[word]()`,
  moon: `def check():
    if here() == "bud":
        light()
for char in ribbon():
    if char.isdigit():
        for _ in range(int(char)):
            step()
            check()
    elif char == "J":
        hop()
        check()
    elif char == "L":
        left()
    else:
        right()`,
  nose: `while here() != "arch":
    if not can_step():
        if can_step("left"):
            left()
        else:
            right()
    step()
    if here() == "bud":
        light()`,
  bearings: `for c in ribbon():
    while heading()[0].upper() != c:
        right()
    step()
    if here() == "bud":
        light()`,
  forks: `while can_step():
    for side, turn in [("left",left),("right",right)]:
        if ahead(side) == "bud":
            turn()
            step()
            light()
            for _ in range(2):
                right()
            step()
            turn()
    step()`,
  maze: `while here() != "arch":
    if can_step("right"):
        right()
    while not can_step():
        left()
    step()`,
  crown: `visited = set()
def around():
    for _ in range(2):
        right()
def explore():
    if position() in visited:
        return
    visited.add(position())
    if here() == "bud":
        light()
    for _ in range(4):
        if can_step():
            step()
            explore()
            around()
            step()
            around()
        right()
step()
explore()`,
};
const py = await loadPyodide();
py.setStdout({ write: a => a.length });
py.setStderr({ write: a => a.length });
for (const src of [HELPER,TRACE,TRAILS]) py.runPython(src);
const run = py.globals.get("_pg_trails");
function cast(source,fields = [field(">.H")]) {
  const payload = py.toPy(fields);
  let result;
  try {
    result = run(source,payload);
    return result.toJs({dict_converter:Object.fromEntries});
  } finally { payload.destroy(); result?.destroy(); }
}
const completed = [];
assert.equal(PATHS.length,Object.keys(solutions).length);
assert.deepEqual(PATHS.filter((_,i)=>available(i,[])).map(p=>p.id),["paws"]);
let count = 0;
let fails = 0;
for (const [i,path] of PATHS.entries()) {
  try {
    assert.ok(!completed.includes(path.id) && available(i,completed));
    assert.ok(codexById.has(path.page), "Unknown page " + path.page);
    assert.equal(path.hints.length,3);
    const preview = cast(path.starter,path.fields);
    assert.equal(preview.trips.every(t=>t.passed),false, "Starter passed");
    const sol = cast(solutions[path.id],path.fields);
    assert.equal(sol.status,"ok",JSON.stringify(sol).slice(0,450));
    assert.equal(sol.trips.length,path.fields.length);
    const lines = new Set(sol.trips.flatMap(t=>t.frames.slice(1).map(f=>f.line)));
    assert.ok(lines.size<=path.par, "All islands together use "+lines.size+" action lines vs par "+path.par);
    for (const [j,t] of sol.trips.entries()) {
      const f = path.fields[j];
      assert.ok(checkJourney(f,t),f.rows.join("/") + " " + t.reason + " " + JSON.stringify(t.frames.at(-1)));
      assert.ok(t.frames.slice(1).every(m=>m.line>0));
      assert.ok(t.lines <= path.par,"Reference uses " + t.lines + " vs par " + path.par);
      assert.deepEqual(firstFrame(f),t.frames[0]);
      assert.ok(!readTiles(f,t.frames,256).includes("*"));
      count++;
    }
  } catch(e) { console.log(path.id + " " + e.message); fails++; }
  completed.push(path.id);
}
for (let r=0;r<REGIONS.length;r++){
  const idx = gateAt(r);
  assert.equal(available(idx,completed.slice(0,idx-2)),false);
  assert.equal(available(idx,completed.slice(0,idx-1)),true);
  assert.equal(available(idx+1,completed.slice(0,idx)),false);
}
const trip = (s,f=">.H")=>cast(s,[field(f)]).trips[0];
const path=field(">kD*H");
const game=cast("step(3)\nlight()\nstep()",[path]).trips[0];
assert.ok(checkJourney(path,game));
assert.deepEqual(readTiles(path,game.frames,0),[...">kD*H"]);
assert.deepEqual(readTiles(path,game.frames,1),[...">.D*H"]);
assert.deepEqual(readTiles(path,game.frames,2),[...">..*H"]);
assert.deepEqual(readTiles(path,game.frames,4),[...">..+H"]);
for(const key of ["change","x","z","dir","keys","left","action"]) {
  const changed=structuredClone(game);
  changed.frames[1][key]=key==="change"?"k":-2;
  assert.equal(checkJourney(path,changed),false,key);
}
const error=cast("step()\nmissing()",[field(">.H")]);
assert.equal(error.status,"error");
assert.equal(error.trips[0].passed,false);
assert.equal(error.trips[0].frames.at(-1).x,1);
const two = trip("for i in range(2):\n    print(i)\n    step()");
assert.equal(two.passed,true);
assert.equal(two.frames[1].values.i,"0");
assert.equal(two.frames[2].values.i,"1");
assert.equal(two.output,"0\n1\n");
two.frames[1].x++;
assert.ok(!checkJourney(field(">.H"),two));
assert.equal(trip("step(2)",">DH").passed,false);
assert.equal(trip("step(3)",">kDH").passed,true);
assert.equal(trip("hop()",">~H").passed,true);
assert.equal(trip("step(2)",">*H").passed,false);
assert.equal(trip("assert peek(1, 0) == 'path'\nassert position()==(0,0)\nstep(2)").passed,true);
for (const s of ["step(True)","step(-1)","step(1.5)","step(3)","light()","hop()","ahead('up')",
                 "while True: left()","while can_step(): pass","step(2)\nleft()\nstep()","step(2)\nraise ValueError()"]) {
  const t = trip(s);
  assert.ok(!t.passed && t.reason && t.frames.length <= 257,s);
}
assert.equal(cast("print('oops'").type,"SyntaxError");
assert.equal(trip("step(2)").passed,true);
assert.equal(py.runPython("sys.stdout == _pg_saved_streams[1]"),true);
assert.throws(()=>field(">.."));
assert.throws(()=>field(">./H"));
assert.throws(()=>field(">>.H"));
assert.equal(fails,0);
console.log("Verified " + PATHS.length + " programs on " + count + " islands, starters, unlocking, replay validation and action limits.");
