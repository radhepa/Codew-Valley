import assert from "node:assert/strict";
import { loadPyodide } from "pyodide";
import { HELPER } from "../src/python/helper.ts";
import { CATCHES, tryValue, checkFix, functionName, emptyLog, validCatches } from "../src/guide/catches.ts";
import { codexById } from "../src/content/codex.ts";

const examples = {
  calls: ['"Pip"', 'word.lower()', 'word'],
  numbers: ['1', 'parcels //', '(parcels + 3) //'],
  strings: ['"Old When"', '.replace(" ", "")', '.strip()'],
  boundaries: ['3', 'oil >', 'oil >='],
  branches: ['20', ' or ', ' and '],
  while: ['7', '>= 2', '> 0'],
  ranges: ['5', ', last,', ', last + 1,'],
  lists: ['[4]', '    first =', '    if len(prices) < 2:\n        return prices[:]\n    first ='],
  totals: ['[-1, 1]', 'total += change', 'total += max(0, change)'],
  functions: ['"rain"', 'print("wet")', 'return "wet"'],
  filter: ['[0]', 'p > 0', 'p >= 0'],
  dicts: ['"Fig"', 'boxes.get(name) or -1', 'boxes.get(name, -1)'],
  parse: ['"a    b"', '.split(" ")', '.split()'],
  clock: ['48', 'if hours', 'while hours'],
  state: ['[1, 0, 1]', '            heard = True', '        heard = note == 1'],
  recursion: ['107', '<= 10', '< 10'],
  search: ['[0,0]', 'found = i', 'return i'],
};
const trial = c => {
  const [input,bad,fix] = examples[c.id];
  return {input,correct:c.broken.replace(bad,fix)};
};
if(process.argv.includes("--programs")){
  process.stdout.write(JSON.stringify(CATCHES.map(c=>({id:c.id,...trial(c)}))));
  process.exit(0);
}
const py = await loadPyodide();
py.setStderr({write:a=>a.length});
let log = "";
const decoder = new TextDecoder();
py.setStdout({write:a=>{log+=decoder.decode(a);return a.length;}});
py.runPython(HELPER);
const grade = py.globals.get("_pg_grade");
const test = (source,tests) => {
  const p = grade(source, tests);
  try { return p.toJs({dict_converter:Object.fromEntries}); }
  finally { p.destroy(); }
};
const experiment = (c,s) => {
  log = "";
  py.runPython(tryValue(c,s));
  return JSON.parse(log.trim());
};
const record = emptyLog();
assert.ok(validCatches(record));
assert.equal(CATCHES.length,Object.keys(examples).length);
let total=0;
for (const c of CATCHES) {
  const {input,correct} = trial(c);
  assert.ok(codexById.has(c.page),c.page);
  assert.equal(experiment(c,c.sample).caught,false,c.id);
  for (const value of ['True','None','{}','print("Hi!")','[1,','']) assert.ok(experiment(c,value).error,c.id);
  const answer = experiment(c,input);
  assert.equal(answer.caught,true,c.id);
  assert.notEqual(answer.expected,answer.actual,c.id);
  const checks = checkFix(c,answer.value);
  const before = test(c.broken,checks);
  assert.equal(before.passed,false,c.id);
  assert.ok(before.feedback.includes(functionName(c)),before.feedback);
  assert.equal(test(c.broken.split("\n")[0]+"\n    return "+answer.expected,checks).passed,false,c.id);
  assert.equal(test("",checks).passed,false,c.id);
  const after = test(correct,checks);
  assert.equal(after.passed,true,c.id+" "+after.feedback);
  assert.equal(test(correct,checkFix(c,'1+1')).passed,false,c.id);
  total += py.runPython("from itertools import product\nlen("+c.cases+")");
  record.inputs[c.id] = input;
  record.evidence[c.id] = answer;
  record.fixed.push(c.id);
  assert.ok(validCatches(record),c.id);
}
assert.equal(validCatches({...record,current:-1}),false);
assert.equal(validCatches({...record,fixed:[record.fixed[0],record.fixed[0]]}),false);
assert.equal(validCatches({...record,evidence:{}}),false);
assert.equal(validCatches({...record,inputs:{huh:"what"}}),false);
console.log("Catch Me Out · "+CATCHES.length+" counterexamples, "+total+" repair cases, sample inputs, invalid literals, constant fixes and save validation passed.");
