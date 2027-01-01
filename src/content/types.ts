// Content shapes. Everything here is plain data so the Node content tests
// (scripts/test-content.mjs) can import it and verify every example, quiz and
// challenge against real Python.

/**
 * One block of a Codex page. Text supports `inline code` and **bold**.
 * A `code` block with `out` must print exactly that; with `err` it must raise
 * that exception type. Both are checked by the content tests.
 */
export type CodexBlock =
  | { h: string }
  | { p: string }
  | { tip: string }
  | { code: string; out?: string; err?: string };

export interface CodexPage {
  id: string;
  title: string;
  /** One-line summary shown in the Codex index and search. */
  summary: string;
  blocks: CodexBlock[];
}

export interface Quiz {
  /** Program whose behaviour the learner predicts. */
  code: string;
  question: string;
  options: string[];
  /** Index of the right option. Its text must equal the program's output, "(nothing)" for none, or the error type when it raises. */
  answer: number;
  why: string;
}

export interface Cost {
  wood: number;
  stone: number;
}

export interface Challenge {
  id: string;
  /** The building part this challenge adds, e.g. "Foundation stones". */
  part: string;
  title: string;
  /** The Python idea this challenge practises, shown on the rune stone and workbench (e.g. "while loops"). */
  topic: string;
  cost: Cost;
  /** Story lines before the challenge (Pip, or "Name: …" for a villager). */
  intro: string[];
  /** Codex pages; the first is the lesson shown in the Lesson tab. */
  codex: string[];
  quiz: Quiz;
  /** The task as a short checklist. */
  task: string[];
  starter: string;
  /**
   * Files waiting in the program's folder before it runs (name → contents),
   * for challenges that read files. Shown read-only in the workbench, and put
   * back fresh for every run and every rerun the checks make.
   */
  files?: Record<string, string>;
  /** Python checks run after the learner's program (see python/helper.ts _pg_grade). */
  tests: string;
  /**
   * Printed output is compared without minding capitals unless this is true
   * ("hello" passes for "Hello"). Left unset, it turns on by itself when the
   * challenge is about capitals: its reference solution uses upper, title,
   * capitalize or swapcase. See checksFor.
   */
  strictCase?: boolean;
  hints: [string, string, string];
  /** A reference answer; must pass the checks. */
  solution: string;
  /** Plausible mistakes; each must fail the checks. */
  wrong: string[];
  /** Line once the part is built (Pip, or "Name: …"). */
  done: string;
}

/**
 * A villager. Story lines anywhere in the content are spoken by Pip unless
 * they start with the villager's name and a colon, e.g. "Daria: Morning!".
 */
export interface Villager {
  name: string;
  /** Model file in public/models (ART.md), also used for the portrait. */
  model: string;
  /** "start": arrives when the chapter begins; "end": when the building is finished. */
  arrives: "start" | "end";
}

/** A one-time question a villager asks; how you answer moves your friendship. */
export interface Question {
  id: string;
  /** Asked only once you have at least this many hearts with them. */
  minHearts: number;
  ask: string;
  choices: { label: string; reply: string; points: number }[];
}

/**
 * Who a villager is: personality, how they talk at each friendship tier, and
 * the questions they ask. Lines are in their own voice (no "Name:" prefix).
 */
export interface Person {
  /** Model id, also the key in the save (e.g. "innkeeper"). */
  id: string;
  name: string;
  /** "Innkeeper of the Sleepy Serpent" */
  title: string;
  /** Building they move in with; none for Pip. */
  home?: string;
  /** Three or four short traits for the Friends journal. */
  traits: string[];
  /** How they talk, for writers. Not shown in the game. */
  voice: string;
  /** Revealed in the journal at 2 hearts (and the base for gifts later). */
  likes: string[];
  /** Revealed at 4 hearts. */
  dislikes: string[];
  /** Their personal want, revealed at 6 hearts. */
  want: string;
  /** Everyday lines by friendship tier: 0–1 hearts, 2–4, 5–7, 8–10. */
  talk: [string[], string[], string[], string[]];
  /** Lines for rainy weather and for evening, mixed in when they fit. */
  rain: string[];
  evening: string[];
  questions: Question[];
  /** Said once on reaching 2, 4, 6, 8 and 10 hearts. */
  milestones: [string, string, string, string, string];
  /**
   * Moments that wait for the story, by their heart. The value is a building id,
   * "order" (the wizards are back), "drop" (this teacher's own drop) or "dawn" (the end of Act V).
   */
  milestoneAfter?: Partial<Record<2 | 4 | 6 | 8 | 10, string>>;
  /** The big pool of everyday lines, each with the moments it fits (see Saying). */
  sayings?: Saying[];
}

/**
 * One thing a villager might say. Unheard sayings come first, and ones that
 * fit the moment (weather, time, a building just finished) are preferred.
 */
export interface Saying {
  /** One line, or a few said in a row (a little story). */
  say: string | string[];
  /** Fewest hearts it needs (default 0) and the most it still fits (default 10). */
  min?: number;
  max?: number;
  /** Only in this weather or time of day (morning, day, evening, night). */
  when?: "rain" | "clear" | "morning" | "day" | "evening" | "night";
  /** Only once this building (id) is finished, or only while it isn't yet. "order": the wizards are back. "dawn": Act V is over. */
  after?: string;
  before?: string;
}

export interface Building {
  id: string;
  name: string;
  blurb: string;
  /** Who moves in with this building (none yet for some). */
  villager?: Villager;
  /** Lines when the chapter begins (after the previous building is finished). */
  opening: string[];
  /** Lines when the last part is built. */
  finale: string[];
  /** What the villager says when you talk to them during the chapter. */
  chatDuring: string[];
  /** What the villager says once their building is finished. */
  chatAfter: string[];
  /** Dot Quine's Chronicle page, shown once the building is finished (STORY.md). */
  chronicle?: Chronicle;
  challenges: Challenge[];
}

/** A page of Dot Quine's Chronicle: one per building, numbered by building order. */
export interface Chronicle {
  title: string;
  /** Paragraphs in Dot Quine's own voice. Supports **bold** and *italics*. */
  text: string[];
  /** Who signs it, when it isn't Dot. */
  sign?: string;
  /** Print the player's own program for this challenge under the text, and sign with the name on their tavern door. */
  program?: string;
}

// methods that set the capitals a program prints; lower and casefold usually just
// match what someone typed ("Rose" == "rose"), so they don't count
const CASE_METHODS = /\.(upper|title|capitalize|swapcase)\s*\(/;

/**
 * The checks to send to the grader for a challenge (or a practice question):
 * its tests, marked "# case: strict" when capitals matter (see Challenge.strictCase).
 */
export function checksFor(c: { tests: string; solution: string; strictCase?: boolean }): string {
  const strict = c.strictCase ?? CASE_METHODS.test(c.solution);
  return strict ? "# case: strict\n" + c.tests : c.tests;
}
