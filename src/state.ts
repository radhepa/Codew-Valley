import type { Cost } from "./content/types.ts";
import { fresh, readVillage } from "./save-format.ts";

export const GAME_TITLE = "Codew Valley";
const SAVE_KEY = "pyvillage.save.v1";
const BACKUP_KEY = "pyvillage.backup.v1";
/** `?showcase`: a finished village with every character out. It never reads or writes the real save. */
export const SHOWCASE = typeof location !== "undefined" && new URLSearchParams(location.search).has("showcase");

export interface SaveData {
  /** Only the current construction plan can be sealed. Editing it breaks the seal. */
  checked?: string;
  wood: number;
  stone: number;
  /** Ids of solved challenges, in the order they were solved. */
  done: string[];
  /** The learner's latest code for each challenge. */
  drafts: Record<string, string>;
  /** How many hints have been revealed per challenge. */
  hints: Record<string, number>;
  /** Quiz answered correctly, per challenge. */
  quiz: Record<string, boolean>;
  introSeen: boolean;
  /** Buildings whose chapter opening has been shown, and "order" once Pip has told you about the tower. */
  opened: string[];
  /** Friendship with each villager, by person id (see friends.ts). */
  friends: Record<string, Bond>;
  /** Which heart curve the points in friends use (heart-curve.ts). */
  curve: number;
  /** The bag: how many of each item (src/life/items.ts) the founder carries. */
  items: Record<string, number>;
  /** Each village-life system's own save, by system id (src/life/save.ts). */
  life: Record<string, unknown>;
}

export interface Bond {
  points: number;
  met: boolean;
  /** Local date (yyyy-mm-dd) of the last chat; the first chat each day earns points. */
  talkedOn: string;
  /** Question ids already asked. */
  asked: string[];
  /** Moments already shared (one each at 2, 4, 6, 8 and 10 hearts). */
  milestones: number;
  /** How many lines they've said, to cycle through them. */
  heard: number;
  /** Lines said since their pool last ran dry, so nothing repeats too soon (friends.ts). */
  seen?: string[];
  /** Local date of the last gift (one gift a day). */
  giftedOn?: string;
  /** Item ids given so far, for the journal. */
  gifts?: string[];
}

type Listener = () => void;

/** The whole save, plus a change signal the HUD and world listen to. */
export class Store {
  data: SaveData = fresh();
  private listeners = new Set<Listener>();
  private storageListeners = new Set<Listener>();
  private protectedRecord = false;
  private replaced = false;
  warning = "";
  private timer = 0;

  constructor() {
    if (SHOWCASE || typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        try { this.data = readVillage(raw); }
        catch {
          this.protectedRecord = true;
          this.warning = "Couldn’t read your save. The original is untouched. Open Saves to recover or export.";
        }
      }
    } catch {
      this.warning = "Browser storage is unavailable. Open Saves to export your village before leaving.";
    }
  }

  onStorage(fn: Listener) {
    this.storageListeners.add(fn);
    fn();
    return () => this.storageListeners.delete(fn);
  }

  private warn(value: string) {
    if (this.warning === value) return;
    this.warning = value;
    for (const fn of this.storageListeners) fn();
  }

  get backup() {
    if (!SHOWCASE) try {
      const raw = localStorage.getItem(BACKUP_KEY);
      if (raw) return readVillage(raw);
    } catch { /* no readable backup */ }
    return null;
  }

  get original() {
    if (this.protectedRecord && !SHOWCASE) try { return localStorage.getItem(SAVE_KEY); } catch { /* blocked */ }
    return null;
  }

  get hasSave() {
    return this.data.introSeen;
  }

  on(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  changed() {
    for (const fn of this.listeners) fn();
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.save(), 250);
  }

  save() {
    if (SHOWCASE || this.replaced) return true;
    if (this.protectedRecord) return false;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      this.warn("");
      return true;
    } catch {
      this.warn("Autosave paused. Open Saves to download your village before leaving.");
      return false;
    }
  }

  /** Back up first. Both writes must succeed before a reload or any change to the live game. */
  replace(next: SaveData) {
    if (SHOWCASE || this.replaced) return false;
    try {
      const raw = JSON.stringify(next);
      readVillage(raw);
      if (this.hasSave || this.data.done.length || Object.keys(this.data.drafts).length)
        localStorage.setItem(BACKUP_KEY, JSON.stringify(this.data));
      localStorage.setItem(SAVE_KEY, raw);
      // A delayed change, pagehide or visibility event must not write the old state back.
      clearTimeout(this.timer);
      this.replaced = true;
      this.data = next;
      return true;
    } catch {
      return false;
    }
  }

  reset() {
    return this.replace(fresh());
  }

  add(kind: "wood" | "stone", n: number) {
    this.data[kind] += n;
    this.changed();
  }

  canAfford(cost: Cost) {
    return this.data.wood >= cost.wood && this.data.stone >= cost.stone;
  }

  isDone(id: string) {
    return this.data.done.includes(id);
  }

  complete(id: string, cost: Cost) {
    if (this.isDone(id) || !this.canAfford(cost)) return false;
    this.data.wood -= cost.wood;
    this.data.stone -= cost.stone;
    this.data.done.push(id);
    delete this.data.checked;
    this.changed();
    return true;
  }
}

export const store = new Store();
