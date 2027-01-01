import type { Person } from "../types.ts";
import { PIP } from "./pip.ts";
import { BRAM } from "./innkeeper.ts";
import { DARIA } from "./miller.ts";
import { MARLO } from "./fisher.ts";
import { MYRIAM } from "./merchant.ts";
import { CRISPIN } from "./lord_vane.ts";
import { HAZEL } from "./baker.ts";
import { INGRID } from "./smith.ts";
import { OTTO } from "./librarian.ts";
import { LUCIANA } from "./herbalist.ts";
import { THISTLE } from "./mayor.ts";
import { EMIL } from "./tinker.ts";
import { ROOK } from "./captain.ts";
import { ASHA } from "./orchard_keeper.ts";
import { WIZARDS } from "./order.ts";

/** Everyone you can befriend, in the order they arrive (STORY.md). */
export const PEOPLE: Person[] = [PIP, ASHA, BRAM, DARIA, MARLO, MYRIAM, CRISPIN, HAZEL, INGRID, OTTO, LUCIANA, THISTLE, EMIL, ROOK, ...WIZARDS];

export const personById = new Map(PEOPLE.map((p) => [p.id, p]));
