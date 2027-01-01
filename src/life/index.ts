import type { LifeCtx, LifeSystem } from "./context.ts";
import { clock } from "./clock.ts";
// Farming was dropped (2026-10-24); its crops stay as ingredients for cooking.
import "./farming/items.ts";
import { FISHING } from "./fishing/index.ts";
import { COOKING } from "./cooking/index.ts";
import { REVIEW } from "./review/index.ts";
import { SWORD } from "../combat/index.ts";
import { TOWN_PROJECTS } from "./projects/index.ts";
import "./life.css";

// Village life (LIFE.md): fishing, cooking and Daria's daily practice, each a system in its own folder.
// The game imports this module before the world is built (so systems can reserve ground
// and register animation clips and hand tools at import time), then calls installLife once
// the world and the HUD exist.

export const SYSTEMS: LifeSystem[] = [FISHING, COOKING, REVIEW, SWORD, TOWN_PROJECTS];

export function installLife(ctx: LifeCtx) {
  ctx.world.onFrame(() => clock.tick());
  // The HUD keeps one greeting per person. Let several systems offer theirs, first come first served.
  const greetings = new Map<string, (() => boolean)[]>();
  const app: LifeCtx["app"] = Object.create(ctx.app, { onTalk: { value: (id: string, greet: () => boolean) => {
    const all = greetings.get(id) ?? [];
    if (!all.length) ctx.app.onTalk(id, () => all.some(g => g()));
    all.push(greet);
    greetings.set(id, all);
  } } });
  for (const s of SYSTEMS) {
    try {
      s.install({ ...ctx, app });
    } catch (e) {
      // one broken system must not take the whole village down
      console.error(`Village life: ${s.id} failed to start`, e);
    }
  }
}
