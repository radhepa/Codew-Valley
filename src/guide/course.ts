import { BUILDINGS } from "../content/index.ts";
import type { Challenge } from "../content/types.ts";
import type { SaveData } from "../state.ts";
import { CARDS, type Idea } from "./cards.ts";

/** Opening the story alone doesn't start a draft. Passing its quiz does reach the task. */
export function hasLessonProgress(data: SaveData, key: string) {
  return Object.hasOwn(data.drafts, key) || data.quiz[key] === true;
}

// Content keys are also the real draft keys. Give each exercise only its last
// few ideas. The dependency tree supplies earlier concepts in teaching order.
const practice: Record<string,Idea[]> = {
  "letter-supper":["arguments"], "letter-welcome":["function","clean"],
  "letter-sails":["function","limits"], "letter-ferry":["function","run"],
  "letter-crates":["function","copy"], "letter-loaves":["function","total"],
  "letter-temper":["arguments","early"], "letter-index_cards":["function","choose","count"],
  "letter-labels":["function","clean","split","truth","each","change"],
  "letter-bell_time":["arguments","choose","remainder"], "letter-patrol":["defaults"],
  "letter-nested_lights":["best","nested"], "letter-postbag":["function","range","change","format"],
  // The second and third step of each letter.
  "letter-supper-2":["arguments","choose"], "letter-supper-3":["arguments","slices","best"],
  "letter-welcome-2":["arguments","clean","split","tests"], "letter-welcome-3":["function","clean","truth","logic","inside","change","each"],
  "letter-sails-2":["function","branch"], "letter-sails-3":["function","limits","total","best","choose"],
  "letter-ferry-2":["arguments","truth","logic","total"], "letter-ferry-3":["arguments","total","run","best"],
  "letter-crates-2":["arguments","range","change","best","total"], "letter-crates-3":["arguments","copy"],
  "letter-loaves-2":["function","total","change"], "letter-loaves-3":["arguments","range","total","early"],
  "letter-temper-2":["arguments","index","early"], "letter-temper-3":["arguments","total","run"],
  "letter-index_cards-2":["function","strings","slices","count"], "letter-index_cards-3":["function","truth","logic","range","best","inside","change"],
  "letter-labels-2":["function","clean","split","truth","convert","count"], "letter-labels-3":["arguments","choose","each","ranked"],
  "letter-bell_time-2":["arguments","pair","remainder"], "letter-bell_time-3":["arguments","range","total","remainder","choose"],
  "letter-patrol-2":["defaults","each","inside"], "letter-patrol-3":["defaults","nothing","pair","count"],
  "letter-nested_lights-2":["best","nested"], "letter-nested_lights-3":["index","nested","nothing","slices"],
  "letter-postbag-2":["arguments","range","slices","change"], "letter-postbag-3":["arguments","index","slices"],

  "catch-calls":["function","strings"], "catch-numbers":["function","numbers"],
  "catch-strings":["function","clean"], "catch-boundaries":["function","tests"],
  "catch-branches":["function","logic"], "catch-while":["function","run"],
  "catch-ranges":["function","range"], "catch-lists":["function","slices","choose"],
  "catch-totals":["function","total","choose","best"], "catch-functions":["function","choose"],
  "catch-filter":["function","filter"], "catch-dicts":["function","safe","truth"],
  "catch-parse":["function","split"], "catch-clock":["function","choose","remainder"],
  "catch-state":["function","flag"], "catch-recursion":["recur"], "catch-search":["index","logic","early"],

  // The trails open after the Observatory. Only the ideas the village never taught
  // cost a new lesson there: turning, functions as values, undoing and searching.
  "wild-paws":["start","trail"], "wild-kindle":["start"], "wild-elbow":["trail","function","range"],
  "wild-duskbuds":["trail","shorthand","action"], "wild-return":["trail","function","run"],
  "wild-bridge":["run","trail"], "wild-hops":["run","remainder","branch"],
  "wild-lanes":["range","split","convert","trail"], "wild-zigzag":["range","split","convert","trail"],
  "wild-shore":["run","backwards","action"],
  "wild-orchard":["filter","split","convert","pair"], "wild-shallows":["run","pair","branch"],
  "wild-windrose":["flag","run","branch"], "wild-lock":["run","action","logic"],
  "wild-sun":["run","sets","branch"],
  "wild-paths":["function","run","range"], "wild-thread":["digits","range","branch"],
  "wild-distances":["split","convert","early","branch"],
  "wild-verbs":["action","split","recur"], "wild-moon":["recur","digits","change","stopped"],
  "wild-nose":["list","remainder","pair","logic"], "wild-bearings":["run","dict","backwards","strings"],
  "wild-forks":["action","change","run"], "wild-maze":["queue","pair","backwards"],
  "wild-crown":["retrace","pair","logic"],

  "tower-first-drop":["function"], "tower-briar-patch":["function","dict","each","inside","remainder"],
  "tower-garland":["function","dict","index","remainder"], "tower-postmarks":["function","records"],
  "tower-three-beds":["dict","each","sets"], "tower-anneal":["function","branch","slices","best","limits"],
  "tower-ratchet":["function","each","list","branch","remainder"],
  "tower-bellows":["function","each","pair","change","logic","branch"],
  "tower-peal":["arguments","dict","remainder","filter","ranked"],
  "tower-layers":["function","dict","run","list","remainder"],
  "tower-pennant":["function","dict","clean","split","backwards"],
  "tower-carousel":["arguments","list","dict","remainder"],
  "tower-crosswind":["function","total","best","branch"],
  "tower-cipher":["arguments","each","inside","dict","remainder"],
  "tower-echo":["function","dict","change","branch"],
  "tower-undertow":["function","dict","each","inside","ranked"],
  "tower-pearls":["arguments","safe","total","branch"],
  "tower-tidebook":["function","records","backwards","filter"],
  "tower-calm":["function","records","window"], "tower-patches":["index","pair","queue"],
  "tower-nova":["arguments","dict","logic"], "tower-reserve":["arguments","dict","branch"],
  "tower-parallax":["arguments","inside","dict","branch","remainder"],
  "tower-flipside":["arguments","dict","branch","flag"],
  "tower-lullaby":["arguments","dict","cache","run","remainder"],
  "tower-accounts":["function","records","count","ranked"], "tower-footnotes":["arguments","links"],
  "tower-stacks":["function","dict","stack"], "tower-errata":["split","branch","change","ranked"],
  "tower-cabinet":["dict","nested"], "tower-crown":["dict","nested","pair"],
  "tower-tomorrow":["arguments","dict","strategy"], "tower-stairs":["dict","list","remainder","queue"],
  "tower-lanterns":["arguments","dict","list","slices","best","recur"],
  "tower-dawn":["arguments","dict","truth","strategy","choice"],

  "pip-first-pond":["function","each","slices","change","backwards","choose"],
  "pip-first-bakery":["arguments","flag","total"], "pip-first-clock":["arguments","remainder","early"],
  "pip-first-grove":["function","change","merge"], "pip-first-library":["nested","cache"],
  "pip-first-hill":["arguments","safe","queue"],
  "life-fish-diary":["run","strings","list","format"], "cook-guest-pot":["numbers","format"],
  "cook-batch-bake":["total","index","format"],
  // Things to mend and build around the town.
  "project-bench":["numbers","convert","format"], "project-birds":["branch","logic","format"],
  "project-cart":["run","list","change","index","format"], "project-draughts":["range","total","choose","remainder","format"],
  "project-swing":["arguments","defaults","best","logic"], "project-books":["arguments","early","safe","count"],
  "project-board":["records","convert","total","format"], "project-chimes":["arguments","filter","pair","remainder"],
  "project-rings":["safe","best","function"], "project-telescope":["nested","ranked","filter"],
};

export const practiceIds = Object.keys(practice);
export const ideas = Object.keys(CARDS) as Idea[];
export const lessons = BUILDINGS.flatMap(b => b.challenges);
export function level(c:Challenge) {
  const chapter = BUILDINGS.findIndex(b => b.challenges.includes(c));
  return chapter < 2 ? "Foundations" : chapter < 5 ? "Loops & data" :
    chapter < 10 ? "Intermediate" : "Advanced practice";
}
const byPage = new Map<string,Challenge>();
for (const c of lessons) if (!byPage.has(c.codex[0])) byPage.set(c.codex[0],c);
const sequence = new Map<string,Idea[]>();
for (const [key,last] of Object.entries(practice)) {
  const chain = new Set<Idea>();
  const adding = new Set<Idea>();
  function add(id:Idea) {
    if (chain.has(id)) return;
    if (!Object.hasOwn(CARDS,id) || adding.has(id)) throw Error(`Invalid lesson dependency ${id} for ${key}`);
    adding.add(id);
    (CARDS[id].needs as Idea[]).forEach(add);
    adding.delete(id);
    chain.add(id);
  }
  last.forEach(add);
  sequence.set(key,[...chain]);
}
export const prerequisites = (key:string): readonly Idea[] => sequence.get(key) ?? [];
export interface StudyLog { understood: Idea[] }
export function validStudy(data:unknown):data is StudyLog {
  const a = (data as StudyLog|null)?.understood;
  return Array.isArray(a) && new Set(a).size === a.length && a.every(k => typeof k==="string" && Object.hasOwn(CARDS,k));
}
/** The building whose lessons cover everything a task leans on. Practising it sooner means more warm-up cards. */
export function bestAfter(...keys:string[]) {
  const homes = keys.flatMap(prerequisites).map(id => byPage.get(CARDS[id].page)).filter(c => !!c)
    .map(c => BUILDINGS.findIndex(b => b.challenges.includes(c)));
  return BUILDINGS[Math.max(0,...homes)];
}
export function foundation(data: SaveData) {
  const learned = new Set((data.life.study as StudyLog | undefined)?.understood);
  const done = new Set(data.done);
  for (const id of ideas) {
    const c = CARDS[id];
    const teacher = byPage.get(c.page);
    if (!c.extension && teacher && done.has(teacher.id)) learned.add(id);
  }
  return learned;
}
export const remaining = (key:string, learned:ReadonlySet<Idea>) =>
  prerequisites(key).filter(id=>!learned.has(id));

/** Explicit bridges for the village course. Prefer a second page named by the
 * author, but only once it has been the main lesson of an earlier challenge. */
const buildOn: Record<string,string> = {
  variables:"strings", math:"variables", concat:"strings", fstrings:"variables",
  types:"variables","string-methods":"strings",indexing:"strings",booleans:"variables",
  comparisons:"booleans",if:"comparisons","else-elif":"if",logic:"booleans",in:"strings","nested-if":"else-elif",
  truthiness:"booleans",chained:"comparisons","min-max":"math",
  while:"if","loop-counters":"while","endless-loops":"loop-counters","break-continue":"while",
  random:"math","walking-strings":"indexing", lists:"indexing","list-index":"lists","list-methods":"list-index",
  "list-search":"in",sorting:"list-methods","list-maths":"min-max","list-slicing":"indexing","lists-while":"loop-counters","parallel-lists":"list-index",
  "for-loops":"lists-while",range:"loop-counters",accumulators:"for-loops","loop-search":"break-continue",
  "building-lists":"list-methods",enumerate:"list-index",zip:"parallel-lists","string-building":"concat","nested-loops":"for-loops",flags:"booleans",
  functions:"print",parameters:"variables","return-vs-print":"parameters",return:"return-vs-print","bool-functions":"booleans",
  "choosing-returns":"else-elif","defaults-keywords":"parameters","list-functions":"list-slicing","calling-functions":"return",scope:"variables",
  "none-guards":"truthiness","function-patterns":"calling-functions",
  dictionaries:"parallel-lists","dict-changes":"dictionaries","dict-safe":"none-guards","dict-loops":"for-loops",
  counting:"accumulators","nested-data":"dict-loops","sorting-dicts":"sorting",
  "split-join":"string-methods",parsing:"types",tuples:"lists",unpacking:"tuples",sets:"in","set-ops":"sets","try-except":"parsing",raise:"try-except",
  "files-reading":"string-methods","files-lines":"split-join","files-writing":"fstrings",with:"files-reading",
  records:"dictionaries","csv-reading":"records","csv-dicts":"dict-loops","csv-writing":"files-writing","file-errors":"try-except",
  modules:"random","from-import":"modules","math-module":"math","random-lists":"random",dates:"modules",timedelta:"dates",
  "date-formatting":"fstrings","clock-arithmetic":"math",comprehensions:"building-lists","comprehension-filters":"if",
  "comprehension-range":"range","conditional-expressions":"else-elif","dict-comprehensions":"dict-loops",
  classes:"records",methods:"functions","str-method":"fstrings",init:"parameters","object-lists":"for-loops","objects-together":"methods",
  "class-attributes":"scope",inheritance:"classes",super:"inheritance",overriding:"methods",isinstance:"types",composition:"objects-together",
  searching:"loop-search","binary-search":"sorting","sorting-algorithms":"nested-loops","sort-keys":"sorting-dicts",
  recursion:"calling-functions","recursion-data":"nested-data",generators:"for-loops","generator-expressions":"comprehensions","big-programs":"function-patterns",
};
export function priorLesson(c:Challenge) {
  const i = lessons.indexOf(c);
  if (i<=0) return;
  const references = [buildOn[c.codex[0]], ...c.codex.slice(1), c.codex[0]];
  for (const page of references) {
    const earlier = byPage.get(page);
    if (earlier && lessons.indexOf(earlier)<i) return earlier;
  }
  return lessons[i-1];
}
