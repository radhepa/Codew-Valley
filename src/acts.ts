import { BUILDINGS } from "./content/index.ts";
import { PATHS, isGate } from "./wilds/paths.ts";
import type { SaveData } from "./state.ts";

// The order of the story: rebuild Offby, then light the Lanternwild for Asha
// and Wick, then the wizards see that light and move back into the old tower.
const seals = PATHS.filter((_, i) => isGate(i)).map(p => p.id);
const solved = (d: SaveData) => (d.life.lanternwild as { solved: string[] } | undefined)?.solved ?? [];

export const townBuilt = (d: SaveData) => BUILDINGS.every(b => b.challenges.every(c => d.done.includes(c.id)));
/** Older saves could start the trails early. Their seals are kept for when the town is done. */
export const wildsOpen = townBuilt;
export const orchardLit = (d: SaveData) => townBuilt(d) && seals.every(id => solved(d).includes(id));
export const towerReady = (d: SaveData) => d.opened.includes("order") || (townBuilt(d) && orchardLit(d));
