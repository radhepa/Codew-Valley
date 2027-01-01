// Check the sequencing independently of the grading tests in test-content.
// No student code or saves are loaded. Examples run in the game's own Python.
import assert from "node:assert/strict";
import { loadPyodide } from "pyodide";
import { codexById } from "../src/content/codex.ts";
import { TRIALS } from "../src/order/syllabus.ts";
import { PATHS } from "../src/wilds/paths.ts";
import { CATCHES } from "../src/guide/catches.ts";
import { LETTERS, stepKey } from "../src/content/mending.ts";
import { ANSWERS } from "./letter-answers.mjs";
import { FIRSTS } from "../src/life/firsts/runes.ts";
import { COOKING_RUNES } from "../src/life/cooking/runes.ts";
import { FORECAST_RUNE } from "../src/life/fishing/runes.ts";
import { BUILDINGS } from "../src/content/index.ts";
import { PROJECTS } from "../src/life/projects/runes.ts";
import { TEMPLATES, makeQuestion } from "../src/life/review/question.ts";
import { CARDS } from "../src/guide/cards.ts";
import { lessons, priorLesson, ideas, practiceIds, prerequisites, foundation, remaining } from "../src/guide/course.ts";
import { adventures, skills, register } from "../src/guide/routes.ts";
import { fresh, packVillage, readVillage } from "../src/save-format.ts";

const tasks = adventures.flatMap(r => r.tasks);
const main = tasks.filter(t=>t.home==="village");
const side = tasks.filter(t=>t.home!=="village");
assert.deepEqual(main.map(t=>t.key),lessons.map(c=>c.id));
// The later steps of each letter have lessons of their own, but share one task.
const laterSteps = LETTERS.flatMap(l => l.next.map((s,i) => ({id:stepKey(l,i+1),starter:s.starter,solution:ANSWERS[s.id][0]})));
const extraRunes = [...COOKING_RUNES,FORECAST_RUNE,...PROJECTS];
const used = new Set();
for (const t of side) assert.ok(prerequisites(t.key).length, `No introduction for ${t.key}`);
for (const key of practiceIds) {
  assert.ok(side.some(t=>t.key===key) || [...extraRunes,...laterSteps].some(r=>r.id===key),key);
  const ready = new Set();
  for (const id of prerequisites(key)) {
    assert.ok(!ready.has(id),key);
    for (const pre of CARDS[id].needs) assert.ok(ready.has(pre), `${key} needs ${pre} before ${id}`);
    assert.ok(codexById.has(CARDS[id].page),`${id} has no reading`);
    ready.add(id);
    used.add(id);
  }
  assert.deepEqual(remaining(key,ready),[]);
}
assert.deepEqual(used,new Set(ideas));
for (const [i,c] of lessons.entries()) {
  const prev = priorLesson(c);
  if (!i) assert.equal(prev,undefined);
  else assert.ok(prev && lessons.indexOf(prev)<i && lessons.includes(prev),c.id);
}
const d = fresh();
assert.equal(foundation(d).size,0);
for (const route of skills) {
  const r = register(d);
  const options = route.tasks.filter(r.ready);
  assert.equal(r.needed(r.next(route)),Math.min(...options.map(r.needed)),route.id);
}
d.life.study = {understood:["start","names"]};
assert.deepEqual(remaining("tower-first-drop",foundation(readVillage(packVillage(d,"3.3.0")))),["function"]);
for (const understood of [["names","names"],["typo"],{},42,[3]]) {
  assert.throws(()=>readVillage(packVillage({...d,life:{study:{understood}}},"3.3.0")),/study/);
}
d.done = [];
delete d.life.study;
for (const c of lessons) {
  const before = foundation(d);
  d.done.push(c.id);
  const after = foundation(d);
  for (const id of after) if (!before.has(id)) {
    assert.equal(CARDS[id].page,c.codex[0],id);
    assert.ok(!CARDS[id].extension,id);
  }
}
for (const id of ideas) assert.equal(foundation(d).has(id),!CARDS[id].extension,id);
console.log(`✓ ${lessons.length-1} backward links, ${side.length} optional challenges and ${extraRunes.length} village activities. Study records survive export.`);

// Exercises with building gates may also draw on the required chapters.
const source = {trails:PATHS,tower:TRIALS,catches:CATCHES,repairs:LETTERS,walks:FIRSTS};
const optional = [
  ...side.map(t => [t.key,source[t.home][t.index]]),
  ...[...extraRunes,...laterSteps].map(c => [c.id,c]),
].map(([key,c])=>{
  // The trails and the tower wait for a finished town.
  const stage = /^(wild|tower)-/.test(key) ? BUILDINGS.length-1 : c.requires ? BUILDINGS.findIndex(b=>b.id===c.requires) : -1;
  assert.ok(!c.requires || stage >= 0,key);
  const taught = BUILDINGS.slice(0,stage+1).reduce((n,b)=>n+b.challenges.length,0);
  const programs = [c.starter ?? c.broken,c.quiz?.code,c.solution].filter(Boolean);
  assert.ok(programs.length && prerequisites(key).length,key);
  return {key,taught,programs,ideas:prerequisites(key)};
});
// Daria, fishing and cooking draw from the same pool. Check 20 rolls per
// template against exactly the chapters available on its first possible day.
const reviews = TEMPLATES.map(t=>{
  const latest = Math.max(...t.topics.map(topic=>BUILDINGS.findIndex(b=>b.id===topic)));
  assert.ok(latest>=0,t.id);
  const taught = BUILDINGS.slice(0,latest+1).reduce((n,b)=>n+b.challenges.length,0);
  const programs = new Set();
  for (let seed=1;seed<=20;seed++) {
    const {made} = makeQuestion(t,seed);
    programs.add(made.starter);
    programs.add(made.solution);
  }
  return {key:t.id,programs:[...programs],taught,ideas:[]};
});
const py = await loadPyodide();
py.globals.set("optional",JSON.stringify([...optional,...reviews]));
py.globals.set("examples",JSON.stringify(CARDS));
py.globals.set("campaign",JSON.stringify(lessons.map(c=>({
  id:c.id,
  lesson:codexById.get(c.codex[0]).blocks.flatMap(b=>b.code&&!b.err?[b.code]:[]),
  quiz:c.quiz.code,starter:c.starter,solution:c.solution,
}))));
try {
  py.runPython(String.raw`
import ast, builtins, contextlib, io, json, re

cards = json.loads(examples)
for key, c in cards.items():
    assert len(set([c["answer"], *c["alternatives"]])) == 3, key
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        exec(c["program"], {})
    actual = out.getvalue().rstrip("\n")
    assert actual == c["answer"], (key, actual, c["answer"])

# A campaign problem can use the current page and any previous primary page.
# Ignore identifiers students define for themselves. Count e.g. .reverse()
# separately from reversed(), and require examples of recursion and defaults.
def features(program):
    tree = ast.parse(program)
    methods = {n.name for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)}
    found = set()
    for n in ast.walk(tree):
        if isinstance(n,(ast.stmt, ast.expr, ast.operator, ast.cmpop, ast.unaryop, ast.boolop)):
            if not isinstance(n,(ast.Name, ast.Expr, ast.Pass, ast.Constant, ast.Attribute)):
                found.add(type(n).__name__)
        if isinstance(n, ast.FunctionDef):
            if n.args.defaults: found.add("defaults")
            if any(isinstance(k, ast.Call) and isinstance(k.func, ast.Name) and k.func.id == n.name
                   for k in ast.walk(n)): found.add("recursion")
        if isinstance(n, ast.Call):
            if isinstance(n.func, ast.Name) and hasattr(builtins, n.func.id) and n.func.id not in methods:
                found.add(n.func.id + "()")
            if isinstance(n.func, ast.Attribute) and n.func.attr not in methods:
                found.add("." + n.func.attr + "()")
        if isinstance(n, ast.Constant): found.add(type(n.value).__name__)
        if isinstance(n, ast.Assign) and isinstance(n.targets[0], (ast.List, ast.Tuple)):
            found.add("unpacking")
    return found

covered, gaps = set(), []
milestones = [set()]
for part in json.loads(campaign):
    for code in part["lesson"]:
        covered.update(features(code))
    milestones.append(covered.copy())
    for field in ["quiz", "starter", "solution"]:
        try:
            used = features(part[field])
        except SyntaxError:
            if field == "solution": raise
            continue  # Some starters and error-identification questions are intentionally incomplete.
        missed = used - covered
        if missed:
            gaps.append((part["id"],field,sorted(missed)))

# Introductory cards name simple literals and comparison signs in the text as
# well as showing them in their predictions. Include those explicit mentions.
def pocket(c):
    taught = features(c["program"])
    for text in [c["teach"], c["why"]]:
        for code in re.findall(chr(96) + "([^" + chr(96) + "]+)" + chr(96), text):
            if code in ("==","!=","<","<=",">",">="):
                taught.update(features("a "+code+" b"))
            elif code in ("True","False","None") or code.isnumeric():
                taught.update(features(code))
    return taught

for task in json.loads(optional):
    available = milestones[task["taught"]].copy()
    for id in task["ideas"]: available.update(pocket(cards[id]))
    for program in task["programs"]:
        missed = features(program) - available
        if missed: gaps.append((task["key"], sorted(missed)))
        if missed: break
assert not gaps, gaps
`);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(`✓ ${ideas.length} prediction lessons run in Python. ${lessons.length} campaign problems checked against preceding examples and their own lesson. ${optional.length} optional activities and ${reviews.length*20} generated reviews checked against their prerequisites.`);
