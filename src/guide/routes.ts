import { BUILDINGS } from "../content/index.ts";
import { foundation, hasLessonProgress, remaining } from "./course.ts";
import { LETTERS } from "../content/mending.ts";
import { FIRSTS } from "../life/firsts/runes.ts";
import { COUNCIL, masterOf, PER_MASTER } from "../order/council.ts";
import { TRIALS } from "../order/syllabus.ts";
import { canStudy, newLedger, recommend, trialKey, type Ledger } from "../order/progress.ts";
import { PATHS, available, isGate, PER_REGION, regionOf } from "../wilds/paths.ts";
import type { SaveData } from "../state.ts";
import { towerReady, wildsOpen } from "../acts.ts";
import { CATCHES, type CatchLog, catchKey } from "./catches.ts";

export type Home = "village" | "trails" | "tower" | "repairs" | "walks" | "catches";
export interface Task {
  home: Home;
  /** Index in the source activity, never an index in the selected practice list. */
  index: number;
  key: string;
  title: string;
  topic: string;
  page: string;
  place: string;
}
export interface Route {
  id: string;
  title: string;
  note: string;
  tasks: Task[];
}

export const parts = BUILDINGS.flatMap(b => b.challenges);
const steps: Record<Home,Task[]> = {
  catches: CATCHES.map((c,i) => ({
    home: "catches", index:i, key:catchKey(c), title:c.name,
    place:"Pip", topic:c.topic, page:c.page,
  })),
  village: BUILDINGS.flatMap(b => b.challenges.map(c => ({
    home: "village" as const, index: parts.indexOf(c), key: c.id, title: c.title,
    place: b.name, topic: c.topic, page: c.codex[0],
  }))),
  trails: PATHS.map((p,i) => ({
    home: "trails", index: i, key: "wild-" + p.id, title: p.name,
    place: regionOf(i).name, topic: p.subject, page: p.page,
  })),
  tower: TRIALS.map((t,i) => ({
    home: "tower", index: i, key: trialKey(i), title: t.name,
    place: COUNCIL[masterOf(i)].name, topic: t.topic, page: t.page,
  })),
  repairs: LETTERS.map((l,i) => ({
    home: "repairs", index: i, key: "letter-" + l.id, title: l.title,
    place: "Field Desk", topic: l.concept, page: l.page,
  })),
  walks: FIRSTS.map((r,i) => ({
    home: "walks", index: i, key: r.id, title: r.title,
    place: r.place, topic: r.topic, page: r.codex[0],
  })),
};

function chapter(id: Home, title: string, note: string): Route {
  return { id, title, note, tasks: steps[id] };
}
export const adventures = [
  chapter("village", "Rebuild Offby", "My first program was one line long. Yours will put a roof over our heads, one plank at a time."),
  chapter("trails", "The Lanternwild", "Wick can smell a path in the dark. He just needs your instructions to follow it. Try the same code on different islands."),
  chapter("tower", "Order of the Venom", "They left when Offby needed them and came back when somebody else had put the lights on. Fine. Fig gives herself away before she casts. Watch her hands, then write a function with an answer for every turn."),
  chapter("repairs", "Repair letters", "Something’s gone wrong in Offby. Read the letter, try the code, then look for an input that spoils the answer."),
  chapter("catches", "Catch Me Out", "I’ve written some Python. I’m absolutely certain it works. Almost. Can you find one example that proves me wrong?"),
  chapter("walks", "Pip’s Firsts", "Once we’ve built the Observatory, take me for a walk. I’ve seen six little lights from my stone. I wonder what they are."),
];

const byKey = new Map(adventures.flatMap(a => a.tasks.map(t => [t.key,t] as const)));
function path(id: string, title: string, note: string, ...keys: string[]): Route {
  const tasks = keys.map(key => {
    const item = byKey.get(key);
    if (!item) throw new Error(`Unknown practice task ${key}`);
    return item;
  });
  const probe = byKey.get("catch-" + id);
  if (probe) tasks.splice(1,0,probe);
  // Village work leads, then each later act in story order.
  const act = (t: Task) => ["walks","trails","tower"].indexOf(t.home);
  tasks.sort((a,b) => act(a)-act(b));
  return {id, title, note, tasks};
}

// A skill crosses story boundaries. The same solution counts wherever it was written.
export const skills = [
  path("calls", "First instructions", "Read the lines out loud, from top to bottom. After each one, tell me what changed.",
    "t01-first-words", "wild-paws", "wild-kindle", "wild-elbow"),
  path("numbers", "Variables & arithmetic", "Write down what each number measures. A dozen bowls and a dozen tables are very different things at supper.",
    "t03-counting-planks", "t04-raising-posts", "letter-supper", "t05-framing"),
  path("strings", "Working with text", "A name can look right to us and still be wrong to Python. Look closely at spaces, capitals and quotation marks.",
    "t02-laying-stones", "t07-door", "t09-roof", "letter-welcome", "tower-first-drop", "tower-cipher"),
  path("boundaries", "Comparisons", "I like to test the number on the sign, then one smaller and one bigger. A fence has two sides.",
    "m01-reading-the-wind", "letter-sails", "m11-field", "tower-layers"),
  path("branches", "Decisions & logic", "Draw a fork in the road for each if. Which inputs take each branch? Can you find one that slips through?",
    "m03-wall-or-wait", "tower-briar-patch", "wild-windrose", "m06-shutters"),
  path("while", "While loops", "Before you start a loop, tell me how it ends. Which line brings you closer to that moment?",
    "d01-float-line", "wild-bridge", "letter-ferry", "d05-frame", "wild-shore"),
  path("ranges", "Counting with range", "Count the steps on your fingers before you run the code. Python stops just short of the last number you give it.",
    "b03-oven-courses", "wild-lanes", "letter-postbag", "wild-zigzag"),
  path("lists", "Lists & slices", "If I change the first list, will the other change too? Try drawing each list as a cart with a name tied to its handle.",
    "mk02-unloading", "mk09-fish-stall", "letter-crates", "tower-carousel", "pip-first-pond"),
  path("totals", "Running totals", "Keep one finger on the item you’re reading and another on your total. Which one should reset each time round?",
    "b05-plaster", "letter-loaves", "tower-anneal", "tower-crosswind", "tower-pearls", "pip-first-bakery"),
  path("functions", "Functions & returns", "Imagine passing a little parcel between two functions. Can the caller use what you sent back?",
    "tower-first-drop", "f04-hand-it-back", "wild-paths", "letter-temper", "f11-quench"),
  path("filter", "Selecting items", "Tell me what makes one item worth keeping. Then try your rule on an empty basket and a basket where every item qualifies.",
    "b07-envoy-dough", "wild-orchard", "tower-tidebook", "tower-peal", "tower-bellows", "c10-only-on-the-hour", "pip-first-pond"),
  path("dicts", "Dictionaries", "What will you look up, and what do you want to get back? Try a key you’ve never seen before.",
    "l03-runes-in-the-dig", "letter-index_cards", "tower-undertow", "wild-verbs", "tower-accounts", "tower-errata"),
  path("parse", "Parsing messages", "Split a message into pieces first. Look at each piece before you turn it into a number or a command.",
    "a01-seed-packet", "letter-labels", "tower-pennant", "wild-distances", "th10-the-census"),
  path("clock", "Clocks & remainders", "I’m good at circles. Count one full turn, then keep only the distance past the starting point.",
    "tower-ratchet", "letter-bell_time", "c08-quarter-past-four", "tower-carousel", "pip-first-clock"),
  path("state", "Remembering state", "Try the same call twice. What should be remembered from the first time? What deserves a clean start?",
    "letter-patrol", "tower-nova", "g04-drill-day", "tower-stacks", "tower-echo", "tower-flipside", "wild-forks"),
  path("recursion", "Recursion", "Show me the smallest problem you can answer straight away. Now make every other problem a little more like that one.",
    "o08-railing", "letter-nested_lights", "tower-crown", "tower-cabinet", "tower-lanterns", "pip-first-library", "wild-crown"),
  path("search", "Search & planning", "Mark the places you’ve tried. If two paths meet, how will you know which one was cheaper?",
    "o01-survey-ring", "tower-layers", "tower-footnotes", "tower-patches", "tower-stairs", "wild-maze", "pip-first-hill", "tower-dawn"),
];
export const routes = [...adventures, ...skills];
export const findRoute = (id?: string) => routes.find(r => r.id === id);
export function pinned(data: SaveData) {
  return findRoute((data.life.logbook as {pin:string}|undefined)?.pin);
}

/** A snapshot for a single paint. Never creates an activity save or copies its scores. */
export function register(data: SaveData) {
  const wild = data.life.lanternwild as {current:number; solved:string[]} | undefined;
  const trails = wild?.solved ?? [];
  const order = (data.life.order as Ledger | undefined) ?? newLedger();
  const desk = data.life.desk as {letter:number; mended:string[]} | undefined;
  const catches = data.life.catches as CatchLog | undefined;
  const runes = (data.life.runes as {solved:string[]} | undefined)?.solved ?? [];
  const built = new Set(data.done);
  const learned = foundation(data);
  const needed = (t: Task) => draft(t) || done(t) ? 0 : remaining(t.key,learned).length;
  const building = steps.village.find(t => !built.has(t.key));
  const wilds = wildsOpen(data), tower = towerReady(data);
  function done(t: Task) {
    switch(t.home) {
      case "village": return built.has(t.key);
      case "trails": return trails.includes(PATHS[t.index].id);
      case "tower": return order.wins.includes(TRIALS[t.index].id);
      case "repairs": return desk?.mended.includes(LETTERS[t.index].id) ?? false;
      case "walks": return runes.includes(t.key);
      case "catches": return catches?.fixed.includes(CATCHES[t.index].id) ?? false;
    }
  }
  function open(t: Task) {
    switch(t.home) {
      case "village": return t === building || built.has(t.key);
      case "trails": return wilds && available(t.index,trails);
      case "tower": return tower && canStudy(order,t.index);
      case "walks": return !building;
      case "catches":
      case "repairs": return true;
    }
  }
  const count = (r: Route) => r.tasks.filter(done).length;
  const draft = (t: Task) => !done(t) && (hasLessonProgress(data,t.key) ||
    (t.home === "catches" && !!catches && [catches.evidence,catches.inputs].some(r => Object.hasOwn(r,CATCHES[t.index].id))));
  const ready = (t: Task) => !done(t) && open(t);
  const resume = [steps.trails[wild?.current ?? 0],steps.tower[order.current],steps.repairs[desk?.letter ?? 0],steps.catches[catches?.current ?? 0]]
    .filter(t => t && ready(t) && draft(t));

  function next(r: Route): Task | undefined {
    const started = resume.find(t => r.tasks.includes(t));
    if (started) return started;
    if (r.id === "tower") return tower ? steps.tower[recommend(order)] : undefined;
    // When practising a skill, prefer an application of a known idea. Keep
    // author order for ties and the narrative order for the six adventures.
    if (skills.includes(r)) return r.tasks.filter(ready).sort((a,b) => needed(a)-needed(b))[0];
    return r.tasks.find(ready);
  }

  /** The next step towards a lit orchard. */
  const trailLead = () => {
    const last = steps.trails[steps.trails.length-1];
    return gate(last)?.lead ?? last;
  };

  /** A locked lesson always points at something playable, even several chapters away. */
  function gate(t: Task): {reason:string; lead:Task} | undefined {
    if (open(t)) return;
    switch(t.home) {
      case "village": return building && {
        reason: t.place === building.place ? "Build the earlier parts first." : `Reach the ${t.place.replace(/^The /,"")} chapter first.`,
        lead:building,
      };
      case "walks": return building && {reason:"Finish the Observatory to travel with Pip.", lead:building};
      case "tower": {
        if (!tower) {
          return {lead:building ?? trailLead(), reason:building ? "The tower is boarded up. Finish rebuilding Offby first." : "The tower is boarded up. Light the orchard first."};
        }
        const m = masterOf(t.index);
        const first = steps.tower[m*PER_MASTER];
        const lead = steps.tower[recommend(order)];
        if (lead) return {
          reason:open(first) ? `Win “${first.title}” first.` : `Win three duels with ${COUNCIL[m-1].name}.`, lead,
        };
        return;
      }
      case "trails": {
        if (!wilds) return building && {reason:"The old arch is dark. Finish rebuilding Offby first.", lead:building};
        const region = Math.floor(t.index/PER_REGION);
        for (let k=0; k<=region; k++) {
          const group = steps.trails.slice(k*PER_REGION,(k+1)*PER_REGION);
          const arch = group[group.length-1];
          if (done(arch)) continue;
          const lead = ready(arch) ? arch : group.find(ready);
          if (lead) return {
            reason: !trails.includes("paws") ? "Start with A pair of pawprints."
              : k < region ? `Open the arch in ${arch.place}.`
              : isGate(t.index) ? `Finish three trails in ${t.place}.` : `Follow Wick to ${t.place}.`,
            lead,
          };
        }
      }
    }
  }
  function focus(r: Route) {
    const target = next(r) ?? r.tasks.find(t => !done(t));
    const lock = target && gate(target);
    return {target,lock,play:lock?.lead ?? target};
  }
  return {done,open,ready,draft,count,next,gate,focus,needed};
}
