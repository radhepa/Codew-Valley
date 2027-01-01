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
  paws: "step(2)\nright()\nstep(2)\nleft()\nstep()",
  kindle: "step(2)\nlight()\nhop()\nstep()\nlight()\nstep()",
  elbow: `def elbow():
    step(2)
    light()
    right()
    step()
    left()
for _ in range(4):
    elbow()
step()`,
  duskbuds: `step(4)
light()
turn, back = (left, right) if can_step("left") else (right, left)
turn()
step(3)
light()
back()
step(3)`,
  return: `def root():
    left()
    count = 0
    while can_step():
        step()
        count += 1
    light()
    for _ in range(2):
        left()
    step(count)
    left()
while here() != "arch":
    if can_step("left"):
        root()
    step()`,
  bridge: `while here() != "arch":
    while can_step():
        step()
    if here() == "bud":
        light()
        right()`,
  hops: `song = ribbon()
n = 0
acts = {"F": step, "J": hop, "L": left, "R": right, "*": light}
while here() != "arch":
    acts[song[n % len(song)]]()
    n += 1`,
  lanes: `rows, cols = [int(n) for n in ribbon().split()]
def look():
    if here() == "bud":
        light()
for row in range(rows):
    for _ in range(cols - 1):
        step()
        look()
    if row < rows - 1:
        turn = left if row % 2 else right
        turn()
        step()
        look()
        turn()`,
  zigzag: `a, b, c = [int(n) for n in ribbon().split()]
for tread in range(a, b, c):
    step(tread)
    light()
    left()
    step()
    right()`,
  shore: `trail = []
while can_step() or ahead() == "water":
    move = hop if ahead() == "water" else step
    move()
    trail.append(move)
for _ in range(2):
    right()
for move in reversed(trail):
    move()
turn = left if ahead("left") == "gate" else right
turn()
while can_step():
    step()
light()
left()
while can_step():
    step()`,
  orchard: `def go(x, z):
    a, b = position()
    for name, n in [("east", x-a), ("west", a-x), ("south", z-b), ("north", b-z)]:
        if n > 0:
            while heading() != name:
                right()
            step(n)
spots = [[int(n) for n in s.split(",")] for s in ribbon().split()]
for x, z in [s for s in spots if peek(s[0], s[1]) == "bud"]:
    go(x, z)
    light()
go(spots[-1][0], spots[-1][1])`,
  shallows: `while here() != "arch":
    x, z = position()
    if can_step():
        step()
    elif peek(x + 2, z) in ("path", "arch"):
        hop()
    else:
        turn, back = (left, right) if can_step("left") else (right, left)
        turn()
        step()
        back()`,
  windrose: `swapped = False
while here() != "arch":
    if ahead() == "water":
        hop()
    else:
        step()
    mark = here()
    if mark == "bud":
        light()
        swapped = not swapped
    elif mark in ("left", "right"):
        if (mark == "left") != swapped:
            left()
        else:
            right()`,
  lock: `def fetch(turn):
    turn()
    step()
    if here() == "bud":
        light()
    right()
    right()
    step()
    turn()
while here() != "arch":
    if here() == "bud":
        light()
    for side, turn in [("left", left), ("right", right)]:
        if ahead(side) in ("key", "bud"):
            fetch(turn)
    step()`,
  sun: `swung = set()
while here() != "arch":
    if ahead() == "water":
        hop()
    else:
        step()
    mark = here()
    if mark == "bud":
        light()
    elif mark in ("left", "right"):
        if (mark == "left") != (position() in swung):
            left()
        else:
            right()
        swung ^= {position()}`,
  paths: `def visit():
    steps = 0
    while can_step():
        step()
        steps += 1
    found = here()
    if found == "bud":
        light()
    for _ in range(2):
        right()
    step(steps)
    for _ in range(2):
        right()
    return found
for side in range(4):
    if visit() == "arch":
        home = side
    right()
for _ in range(home):
    right()
while can_step():
    step()`,
  thread: `acts = {"F": step, "L": left, "R": right, "*": light}
digits = ""
for c in ribbon():
    if c.isdigit():
        digits += c
    else:
        for _ in range(int(digits or 1)):
            acts[c]()
        digits = ""`,
  distances: `for entry in ribbon().split(","):
    entry = entry.strip()
    try:
        n = int(entry[1:])
    except ValueError:
        continue
    if entry[0] == "L":
        left()
    elif entry[0] == "R":
        right()
    step(n)
    if here() == "bud":
        light()`,
  verbs: `acts = {"paw": step, "fish": hop, "fern": left, "sun": right, "star": light}
knots = {}
parts = ribbon().split(";")
def do(word):
    if word in acts:
        acts[word]()
    else:
        for w in knots[word]:
            do(w)
for part in parts[:-1]:
    name, words = part.strip().split(":")
    knots[name] = words.split()
for word in parts[-1].split():
    do(word)`,
  moon: `text = ribbon()
def read(i):
    letters, n = "", 1
    while i < len(text) and text[i] != ")":
        if text[i].isdigit():
            n = int(text[i])
        else:
            part = text[i]
            if part == "(":
                part, i = read(i + 1)
            letters += part * n
            n = 1
        i += 1
    return letters, i
acts = {"F": step, "J": hop, "L": left, "R": right}
for c in read(0)[0]:
    acts[c]()
    if here() == "bud":
        light()`,
  nose: `compass = [(0, -1), (1, 0), (0, 1), (-1, 0)]
names = ["north", "east", "south", "west"]
dry = ("path", "bud", "arch")
while here() != "arch":
    x, z = position()
    for turns in (0, 1, 3):
        dx, dz = compass[(names.index(heading()) + turns) % 4]
        near, far = peek(x + dx, z + dz), peek(x + 2*dx, z + 2*dz)
        if near in dry or near == "water" and far in dry:
            for _ in range(turns):
                right()
            if near in dry:
                step()
            else:
                hop()
            break
    if here() == "bud":
        light()`,
  bearings: `opposite = {"N": "S", "S": "N", "E": "W", "W": "E"}
for c in reversed(ribbon()):
    while heading()[0].upper() != opposite[c]:
        right()
    step()
    if here() == "bud":
        light()`,
  forks: `undo = {step: step, left: right, right: left}
def explore(turn):
    turn()
    stones = []
    while here() != "bud":
        if can_step():
            move = step
        elif can_step("left"):
            move = left
        else:
            move = right
        move()
        stones.append(move)
    light()
    right()
    right()
    while stones:
        undo[stones.pop()]()
    turn()
while can_step():
    step()
    for side, turn in [("left", left), ("right", right)]:
        if can_step(side):
            explore(turn)`,
  maze: `start = position()
came_from = {start: None}
waiting = [start]
for x, z in waiting:
    for spot in [(x + 1, z), (x - 1, z), (x, z + 1), (x, z - 1)]:
        if spot not in came_from and peek(spot[0], spot[1]) in ("path", "arch"):
            came_from[spot] = (x, z)
            waiting.append(spot)
            if peek(spot[0], spot[1]) == "arch":
                goal = spot
route = []
while goal != start:
    route.append(goal)
    goal = came_from[goal]
names = {(0, -1): "north", (1, 0): "east", (0, 1): "south", (-1, 0): "west"}
for x, z in reversed(route):
    a, b = position()
    while heading() != names[(x - a, z - b)]:
        right()
    step()`,
  crown: `keys = 0
def way(x, z, wanted, seen):
    tile = peek(x, z)
    if tile in wanted:
        return [(x, z)]
    if (x, z) in seen or tile in ("edge", "rock", "water") or (tile == "gate" and not keys):
        return None
    seen.add((x, z))
    for spot in [(x + 1, z), (x, z + 1), (x - 1, z), (x, z - 1)]:
        route = way(spot[0], spot[1], wanted, seen)
        if route:
            return [(x, z)] + route
names = {(0, -1): "north", (1, 0): "east", (0, 1): "south", (-1, 0): "west"}
def go(wanted):
    global keys
    x, z = position()
    for x, z in way(x, z, wanted, set())[1:]:
        a, b = position()
        while heading() != names[(x - a, z - b)]:
            right()
        tile = ahead()
        step()
        keys += (tile == "key") - (tile == "gate")
while remaining():
    go(["key", "bud"])
    if here() == "bud":
        light()
go(["arch"])`,
};
// The answer someone is likely to try first. Each has to fail on at least one island.
const swap = (id, from, to) => {
  assert.ok(solutions[id].includes(from), id + " has no " + from);
  return solutions[id].replace(from, to);
};
const mistakes = {
  paws: ["step(2)\nstep(2)\nstep()"],
  kindle: ["step(2)\nlight()\nstep(2)\nlight()\nstep()", "step(2)\nhop()\nlight()"],
  elbow: [swap("elbow", "    left()\n", ""), swap("elbow", "\nstep()", "")],
  duskbuds: ["step(4)\nlight()\nleft()\nstep(3)\nlight()\nright()\nstep(3)"],
  return: [swap("return", "step(count)", "while can_step():\n        step()"), swap("return", "\n    step(count)\n    left()", "\n    step(count)")],
  bridge: ["while can_step():\n    step()\nlight()\nright()"],
  hops: [swap("hops", 'while here() != "arch":', "for _ in song:"), "for c in ribbon():\n    while can_step(): step()"],
  lanes: [swap("lanes", "left if row % 2 else right", "right"), swap("lanes", "range(cols - 1)", "range(cols)"), "while can_step():\n    step()\n    if here() == 'bud': light()"],
  zigzag: [swap("zigzag", "range(a, b, c)", "range(a, b)"), swap("zigzag", "step(tread)", "step()")],
  shore: [swap("shore", "reversed(trail)", "trail"), swap("shore", 'left if ahead("left") == "gate" else right', "left")],
  orchard: [swap("orchard", '[s for s in spots if peek(s[0], s[1]) == "bud"]', "spots"), swap("orchard", "go(spots[-1][0], spots[-1][1])", "")],
  shallows: [`while here() != "arch":\n    if ahead() == "water":\n        hop()\n    else:\n        step()`, swap("shallows", '(left, right) if can_step("left") else (right, left)', "(left, right)")],
  windrose: [swap("windrose", "        swapped = not swapped\n", ""), swap("windrose", "swapped = not swapped", "swapped = True")],
  lock: [swap("lock", "    step()\n    turn()\nwhile", "    step()\nwhile"), swap("lock", '("key", "bud")', '("key",)'), "while can_step():\n    step()"],
  sun: [swap("sun", " != (position() in swung)", ""), swap("sun", '(mark == "left") != (position() in swung)', '(mark == "left") != bool(swung)')],
  paths: [swap("paths", 'for _ in range(home):\n    right()\n', ""), "while can_step():\n    step()"],
  thread: [swap("thread", "digits += c", "digits = c"), swap("thread", '\n        digits = ""', "")],
  distances: [swap("distances", "        continue", "        n = 0"), 'for e in ribbon().split(","):\n    step(int(e.strip()[1:]))'],
  verbs: [swap("verbs", "            do(w)", "            acts[w]()"), "for word in ribbon().split():\n    {'paw':step,'fish':hop,'fern':left,'sun':right,'star':light}[word]()"],
  moon: [swap("moon", "            n = 1\n", ""), swap("moon", "    if here() == \"bud\":\n        light()", "    pass")],
  nose: [`while here() != "arch":\n    if not can_step():\n        if can_step("left"):\n            left()\n        else:\n            right()\n    step()\n    if here() == "bud":\n        light()`, swap("nose", "(0, 1, 3)", "(0, 1)")],
  bearings: [swap("bearings", "reversed(ribbon())", "ribbon()"), swap("bearings", "opposite[c]", "c")],
  forks: [swap("forks", "left: right, right: left", "left: left, right: right"), swap("forks", "stones.pop()", "stones.pop(0)")],
  maze: [`while here() != "arch":\n    if can_step("right"):\n        right()\n    while not can_step():\n        left()\n    step()`, `while here() != "arch":\n    if can_step("left"):\n        left()\n    while not can_step():\n        right()\n    step()`],
  crown: [swap("crown", "(x, z) in seen or ", ""), swap("crown", 'go(["key", "bud"])', 'go(["bud"])'), swap("crown", ' or (tile == "gate" and not keys)', "")],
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
assert.deepEqual(Object.keys(mistakes),PATHS.map(p=>p.id));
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
    assert.equal(preview.status,"ok","Starter: "+preview.message);
    assert.ok(preview.trips.every(t=>!/256 actions|2,400/.test(t.reason)),"The starter runs away");
    for (const [n,s] of mistakes[path.id].entries()) {
      const miss = cast(s,path.fields);
      assert.notEqual(miss.type,"SyntaxError","mistake "+n);
      assert.ok(miss.trips.length<path.fields.length || miss.trips.some(t=>!t.passed),"mistake "+n+" passed");
    }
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
    // Replaying the moves from any one island must not solve the rest.
    if (path.fields.length > 1) for (const t of sol.trips) {
      const walk = t.frames.slice(1).map(m=>m.action+"()").join("\n");
      assert.ok(cast(walk,path.fields).trips.some(t=>!t.passed),"A fixed walk passed");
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
