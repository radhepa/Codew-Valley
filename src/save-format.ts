import { LETTERS } from "./content/mending.ts";
import { PATHS, REGIONS, available } from "./wilds/paths.ts";
import { validFolio } from "./wilds/blueprint.ts";
import { upgradeLedger, validLedger } from "./order/progress.ts";
import { validCatches } from "./guide/catches.ts";
import { validStudy } from "./guide/course.ts";
import { CURVE, rescale } from "./heart-curve.ts";
import type { SaveData } from "./state.ts";

export const MAX_SAVE_BYTES = 8 * 1024 * 1024;
const FORMAT = "codew-valley";
const SCHEMA = 1;

export function fresh(): SaveData {
  return {
    wood: 0, stone: 0, done: [], drafts: {}, hints: {}, quiz: {}, introSeen: false,
    opened: [], friends: {}, curve: CURVE, items: {}, life: {},
  };
}

export function packVillage(data: SaveData, gameVersion: string) {
  return JSON.stringify({ format: FORMAT, schema: SCHEMA, gameVersion, saved: new Date().toISOString(), village: data });
}

type Test = (x: unknown) => boolean;
type Values = Record<string, unknown>;
const object = (v: unknown): v is Values => !!v && typeof v === "object" && !Array.isArray(v);
const string = (v: unknown): v is string => typeof v === "string";
const bool: Test = x => typeof x === "boolean";
const count = (x: unknown): x is number => typeof x === "number" && Number.isSafeInteger(x) && x >= 0;
const list = (check: Test): Test => x => Array.isArray(x) && x.every(check);
const record = (check: Test): Test => x => object(x) && Object.values(x).every(check);
const fields = (keys: Record<string, Test>): Test => x => object(x) && Object.entries(keys).every(([k,test]) => test(x[k]));
const maybe = (test: Test): Test => x => x === undefined || test(x);
const strings = list(string);
const counts = record(count);
const bond = fields({
  points: count, met: bool, talkedOn: string, asked: strings, milestones: count, heard: count,
  seen: maybe(strings), giftedOn: maybe(string), gifts: maybe(strings),
});
const question = { day: count, template: string, seed: Number.isSafeInteger, done: bool };
const desk: Test = x => object(x) && (x.mode === "notes" || x.mode === "letters")
  && Array.isArray(x.pages) && x.pages.length > 0 && x.pages.length <= 18
  && list(fields({ title: string, source: string, input: string }))(x.pages)
  && count(x.active) && x.active < x.pages.length && count(x.letter) && x.letter < LETTERS.length
  && list(id => LETTERS.some(l => l.id === id))(x.mended)
  // Letters under way: how many of their three steps are done.
  && (x.steps === undefined || (object(x.steps) && Object.entries(x.steps).every(([id, n]) =>
    LETTERS.some(l => l.id === id) && !(x.mended as unknown[]).includes(id) && (n === 1 || n === 2))));
const life: Record<string, Test> = {
  logbook: fields({ pin: string }),
  catches: validCatches,
  study: validStudy,
  desk,
  workshop:validFolio,
  order:validLedger,
  lanternwild: x => object(x) && count(x.current) && x.current < PATHS.length
    && Array.isArray(x.solved) && new Set(x.solved).size === x.solved.length
    && x.solved.every(id => PATHS.some(p => p.id === id))
    && available(x.current, x.solved)
    && record(count)(x.best) && list(id => REGIONS.some(r => r.id === id))(x.witnessed),
  clock: fields({ day: count }),
  runes: fields({ solved: strings }),
  sword: fields({ marks: list(n => n === null || count(n)) }),
  cooking: fields({ known: strings, cooked: counts, from: record(string), seen: strings, fresh: strings }),
  cooking_pantry: fields({ gave: counts, asks: record(fields({ dish: string, day: count })), done: count }),
  fishing: fields({ rod: bool, caught: record(fields({ n: count, best: Number.isFinite, day: count })), casts: count }),
  "cooking-card": fields({ ...question, extra: count, seen: strings }),
  "fishing-ripple": fields({ ...question, luck: bool, seen: bool }),
  review: fields({
    salt: count, topics: record(fields({ box: count, last: count, seen: count, solved: count })),
    daily: d => d === null || fields({ ...question, basket: strings })(d),
    recent: strings, extra: fields({ day: count, n: count }), answered: count,
  }),
};
const core = fields({
  wood: count, stone: count, introSeen: bool, done: strings, drafts: record(string),
  quiz: record(bool), hints: record(n => count(n) && n <= 3), opened: strings,
  friends: record(bond), items: counts, life: object, checked: maybe(string), curve: count,
});

/** Read both the original local record and versioned export files. No code is run. */
export function readVillage(raw: string): SaveData {
  if (raw.length > MAX_SAVE_BYTES) throw new Error("That file is larger than a village save.");
  let source: unknown;
  try {
    source = JSON.parse(raw, (key, value: unknown) => {
      if (key === "__proto__" || key === "constructor" || key === "prototype") throw new Error();
      return value;
    });
  } catch {
    throw new Error("This file doesn’t contain readable village data.");
  }
  if (object(source) && "format" in source) {
    if (source.format !== FORMAT) throw new Error("Choose a Codew Valley save.");
    if (source.schema !== SCHEMA) throw new Error("This save needs a different version of Codew Valley.");
    source = source.village;
  }
  if (!object(source) || !("introSeen" in source) || !("done" in source) || !("wood" in source) || !("stone" in source))
    throw new Error("Choose a Codew Valley save with a chapter record.");
  const data = { ...fresh(), ...source };
  if (!core(data)) throw new Error("Part of the village record is damaged. Your current village is unchanged.");
  upgradeLedger(data.life.order);
  for (const [key, value] of Object.entries(data.life)) {
    if (!object(value) || (Object.hasOwn(life, key) && !life[key](value)))
      throw new Error(`The ${key} record is damaged. Your current village is unchanged.`);
  }
  // Older saves keep their hearts: the points move to the new curve once.
  if (source.curve === undefined) for (const b of Object.values(data.friends)) b.points = rescale(b.points);
  if (data.checked && typeof data.drafts[data.checked] !== "string") delete data.checked;
  return data;
}
