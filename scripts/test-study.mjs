// Real Python, using the same entry points as the Web Worker.
import { strict as assert } from "node:assert";
import { loadPyodide } from "pyodide";
import { HELPER } from "../src/python/helper.ts";
import { TRACE } from "../src/python/trace.ts";
import { LETTERS, letterChecks, stepsOf } from "../src/content/mending.ts";
import { ANSWERS } from "./letter-answers.mjs";
import { codexById } from "../src/content/codex.ts";

const py = await loadPyodide();
py.setStdout({ write: a => a.length });
py.setStderr({ write: a => a.length });
py.runPython(HELPER);
py.runPython(TRACE);
const trace = py.globals.get("_pg_trace");
const js = proxy => {
  try { return proxy.toJs({ dict_converter: Object.fromEntries }); }
  finally { proxy.destroy(); }
};
const run = source => js(trace(source));
const loop = run("total = 0\nfor n in [2,4,6]:\n    total += n\nprint(total)");
assert.equal(loop.status, "ok");
assert.equal(loop.steps.at(-1).variables.total, "12");
assert.equal(loop.steps.at(-1).printed, 3);
assert.deepEqual(loop.steps.filter(s => s.line === 3).map(s => s.variables.total), ["0", "2", "6"]);
const nested = run("def f(x):\n    return x+3\na=f(7)");
assert.ok(nested.steps.some(s => s.scope === "f" && s.event === "return" && s.detail === "10"));
assert.equal(nested.steps.at(-1).variables.a, "10");
const mutation = run("l = []\nl.append('twig')\nl.append(l)");
assert.equal(mutation.steps[1].variables.l, "[]");
assert.equal(mutation.steps[2].variables.l, "['twig']");
assert.ok(mutation.steps.at(-1).variables.l.includes("…"));
assert.equal(run("def broken:").type, "SyntaxError");
assert.equal(run("x = 1/0").type, "ZeroDivisionError");
assert.equal(run("class Bug:\n    def __repr__(self): raise Exception('do not call')\nb = Bug()").status, "ok");
const limit = run("while True:\n    pass");
assert.equal(limit.limited, true);
assert.equal(limit.steps.length, 320);
assert.equal(py.runPython("sys.gettrace() is None and sys.stdout == _pg_saved_streams[1]"), true);
const files = py.toPy({ "note.txt": "Thyme" });
assert.equal(js(trace("herb = open('note.txt').read()", files)).steps.at(-1).variables.herb, "'Thyme'");
files.destroy();
console.log("Python trace passed • loops, calls, errors, snapshots, limits, files and cleanup.");
const repairs = {
  supper: ["tables + seats", "tables * seats"],
  welcome: ["name.strip()", "name = name.strip()"],
  postbag: ["len(names))", "len(names) + 1)"],
  sails: ["4 <", "4 <="],
  ferry: [">= 0", "> 0"],
  crates: ["= order", "= order[:]"],
  loaves: ["total = count", "total += count"],
  temper: ["        return True\n", ""],
  index_cards: ["[title] = 0", "[title] = 1"],
  labels: ["if field:", "if field.strip():"],
  bell_time: ["return now", "return now % 24"],
  patrol: ["earlier.append(report)", "earlier = earlier + [report]"],
  nested_lights: ["sum(piece)", "nested_lights(piece)"],
};
const grade = py.globals.get("_pg_grade");
assert.equal(LETTERS.length, Object.keys(repairs).length);
for (const l of LETTERS) {
  assert.ok(codexById.has(l.page), l.page);
  const tests = letterChecks(l);
  const starter = js(grade(l.starter, tests));
  assert.equal(starter.passed, false, l.title);
  assert.ok(starter.feedback?.includes(l.id), starter.feedback);
  const repaired = l.starter.replace(...repairs[l.id]);
  const res = js(grade(repaired, tests));
  assert.ok(res.passed, l.title + " " + res.feedback);
  assert.equal(js(grade(`def ${l.id}(*args): return None`, tests)).passed, false);
}
const steps = LETTERS.flatMap(l => l.next);
assert.equal(new Set(LETTERS.flatMap(stepsOf).map(s => s.id)).size, LETTERS.length * 3);
assert.deepEqual(Object.keys(ANSWERS).sort(), steps.map(s => s.id).sort());
for (const s of steps) {
  assert.ok(codexById.has(s.page), s.page);
  const tests = letterChecks(s);
  const [right, ...wrong] = ANSWERS[s.id];
  const starter = js(grade(s.starter, tests));
  assert.equal(starter.passed, false, s.id);
  assert.ok(starter.feedback?.includes(s.id), starter.feedback);
  const res = js(grade(right, tests));
  assert.ok(res.passed, s.id + " " + res.feedback);
  assert.ok(wrong.length >= 2, s.id);
  for (const w of wrong) assert.equal(js(grade(w, tests)).passed, false, w);
}
console.log("Verified " + LETTERS.length + " letters of three steps: every faulty or empty start, every repair, and " +
  steps.reduce((n, s) => n + ANSWERS[s.id].length - 1, 0) + " mistakes in the later steps.");
