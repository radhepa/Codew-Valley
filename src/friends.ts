import type { Person, Question, Saying } from "./content/types.ts";
import { personById } from "./content/people/index.ts";
import { BUILDINGS } from "./content/index.ts";
import { weatherState } from "./game/weather-state.ts";
import { store, type Bond } from "./state.ts";
import { SHOULDER, shoulderLines } from "./content/people/shoulder.ts";
import { founderName } from "./founder.ts";
import { heartsFilled, heartTotal, MAX_HEARTS } from "./heart-curve.ts";
import { COUNCIL, masterModel } from "./order/council.ts";
import { ledger } from "./order/journal.ts";
import { restoredDrop } from "./order/progress.ts";

// Friendship grows slowly: each heart costs more than the last (heart-curve.ts),
// ten at most. Points come from talking once a day, answering villagers'
// questions in a way that suits them, gifts, and building their homes. Every
// second heart is a moment: it waits, full, until you go and talk to them.
// Points earned meanwhile still count, and nothing ever decays.
export const GAIN = {
  /** First chat of the day. */
  talk: 15,
  /** Each part of their building you add. */
  part: 8,
  /** Finishing their building. */
  finished: 60,
  /** Each challenge solved, for Pip. */
  pipPart: 6,
  /** The first win in each of a teacher's duels, and earning their drop. */
  duel: 25,
  drop: 25,
  /** The last step of one of their repair letters. */
  letter: 25,
};
/** Moments per friendship: at 2, 4, 6, 8 and 10 hearts. */
export const MOMENTS = 5;

export const today = () => new Date().toLocaleDateString("en-CA");

export function bond(id: string): Bond {
  return (store.data.friends[id] ??= { points: 0, met: false, talkedOn: "", asked: [], milestones: 0, heard: 0 });
}

/** Hearts shown. The next moment's heart stays out of reach until it has been shared. */
export function hearts(id: string) {
  const b = bond(id);
  return Math.min(heartsFilled(b.points), b.milestones * 2 + 1, MAX_HEARTS);
}

const heartFull = (b: Bond) => b.milestones < MOMENTS && heartsFilled(b.points) >= (b.milestones + 1) * 2;

/** Whether the story has reached the next thing they have to tell. */
function reached(id: string) {
  const after = personById.get(id)?.milestoneAfter?.[(bond(id).milestones + 1) * 2 as 2];
  if (!after) return true;
  if (after === "drop") return restoredDrop(ledger(), COUNCIL.findIndex((_, i) => masterModel(i) === id));
  return isFinished(after);
}

/** Their next heart is full, and they have something to tell you in person. */
export const waiting = (id: string) => heartFull(bond(id)) && reached(id);
/** Their next heart is full, but what they have to tell belongs later in the story. */
export const early = (id: string) => heartFull(bond(id)) && !reached(id);

/** Share the moment that is waiting: what they say, and which one it is (1 to 5). */
export function shareMoment(p: Person): { line: string; n: number; gain: Gain } | null {
  if (!waiting(p.id)) return null;
  const b = bond(p.id);
  const before = hearts(p.id);
  const line = p.milestones[b.milestones++];
  store.changed();
  return { line, n: b.milestones, gain: { person: p, before, after: hearts(p.id), ready: false } };
}

/** 0 stranger (0–1 hearts), 1 friendly (2–4), 2 close (5–7), 3 dear (8–10). */
export const tier = (h: number) => (h >= 8 ? 3 : h >= 5 ? 2 : h >= 2 ? 1 : 0);

export const talkedToday = (id: string) => bond(id).talkedOn === today();

export function meet(id: string) {
  const b = bond(id);
  if (b.met) return;
  b.met = true;
  store.changed();
}

export interface Gain {
  person: Person;
  before: number;
  after: number;
  /** This gain filled the heart before a moment: go and talk to them. */
  ready: boolean;
}

/** Add (or take) friendship points. */
export function befriend(id: string, points: number): Gain | null {
  const person = personById.get(id);
  if (!person || !points) return null;
  const b = bond(id);
  const before = hearts(id);
  const waited = waiting(id);
  b.points = Math.max(0, Math.min(heartTotal(MAX_HEARTS), b.points + points));
  store.changed();
  return { person, before, after: hearts(id), ready: !waited && waiting(id) };
}

export interface Chat {
  /** What they say, in their voice. */
  lines: string[];
  /** A question to ask after the lines, if one is due. */
  question?: Question;
  firstToday: boolean;
}

/**
 * What a villager says when you talk to them. `extra` are their building's
 * chapter lines, mixed in while they fit. The first chat each day earns
 * points and may bring one of their questions.
 */
export function chat(p: Person, extra: string[] = []): Chat {
  const b = bond(p.id);
  const firstToday = !talkedToday(p.id);
  const h = hearts(p.id);
  const pool = candidates(p, extra, h);
  // unheard lines first; when they run out, the pool starts over
  const seen = (b.seen ??= []);
  let fresh = pool.filter((c) => !seen.includes(c.key));
  if (!fresh.length) {
    b.seen = seen.filter((k) => !pool.some((c) => c.key === k));
    fresh = pool;
  }
  // lines that fit the moment win more often than plain ones
  const fitting = fresh.filter((c) => c.fits);
  const from = fitting.length && Math.random() < 0.6 ? fitting : fresh;
  const pick = from[Math.floor(Math.random() * from.length)];
  b.seen!.push(pick.key);
  b.heard++;
  let question: Question | undefined;
  if (firstToday) {
    b.talkedOn = today();
    question = p.questions.find((q) => q.minHearts <= h && !b.asked.includes(q.id));
  }
  store.changed();
  return { lines: pick.lines, question, firstToday };
}

type Moment = NonNullable<Saying["when"]>;

/** The weather and time of day right now, as the moments a Saying can ask for. */
function moments(): Set<Moment> {
  const t = weatherState.timeOfDay;
  const now = new Set<Moment>([weatherState.rain > 0.4 ? "rain" : "clear"]);
  now.add(t >= 0.2 && t < 0.42 ? "morning" : t < 0.72 && t >= 0.42 ? "day" : t >= 0.72 && t < 0.88 ? "evening" : "night");
  return now;
}

const isFinished = (id: string) => {
  if (id === "order") return store.data.opened.includes(id);
  if (id === "dawn") return !!ledger().finale;
  const b = BUILDINGS.find((x) => x.id === id);
  return !!b && b.challenges.length > 0 && b.challenges.every((c) => store.isDone(c.id));
};

interface Candidate {
  key: string;
  lines: string[];
  /** Tied to this moment (weather, time, story), so it's preferred while it fits. */
  fits: boolean;
}

/** Everything they could say right now. */
function candidates(p: Person, extra: string[], h: number): Candidate[] {
  const now = moments();
  const out: Candidate[] = p.talk[tier(h)].map((text) => ({ key: text.slice(0, 48), lines: [text], fits: false }));
  if (now.has("rain")) out.push(...p.rain.map((text) => ({ key: text.slice(0, 48), lines: [text], fits: true })));
  if (now.has("evening") || now.has("night")) out.push(...p.evening.map((text) => ({ key: text.slice(0, 48), lines: [text], fits: true })));
  out.push(...extra.map((text) => ({ key: text.slice(0, 48), lines: [text], fits: true })));
  for (const s of p.sayings ?? []) {
    if (h < (s.min ?? 0) || h > (s.max ?? MAX_HEARTS)) continue;
    if (s.when && !now.has(s.when)) continue;
    if (s.after && !isFinished(s.after)) continue;
    if (s.before && isFinished(s.before)) continue;
    const lines = typeof s.say === "string" ? [s.say] : s.say;
    out.push({ key: lines[0].slice(0, 48), lines, fits: !!(s.when || s.after) });
  }
  return out;
}

/** Now and then, a word about the two of you while Pip rides along. Unheard ones first. */
export function shoulderTalk(id: string, chance = Math.random()): string[] | null {
  const all = SHOULDER[id];
  if (!all || chance >= 0.3) return null;
  const b = bond(id), key = (n: number) => `shoulder:${n}`;
  let fresh = [...all.keys()].filter((n) => !b.seen?.includes(key(n)));
  if (!fresh.length) {
    b.seen = b.seen!.filter((k) => !k.startsWith("shoulder:"));
    fresh = [...all.keys()];
  }
  const n = fresh[Math.floor(Math.random() * fresh.length)];
  (b.seen ??= []).push(key(n));
  store.changed();
  return shoulderLines(id, n, founderName());
}

/** Record an answer (each question is asked once) and return the points it earns. */
export function answer(p: Person, q: Question, choice: number): Gain | null {
  const b = bond(p.id);
  if (!b.asked.includes(q.id)) b.asked.push(q.id);
  return befriend(p.id, q.choices[choice].points);
}
