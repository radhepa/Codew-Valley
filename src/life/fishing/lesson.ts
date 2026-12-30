import type { LifeCtx } from "../context.ts";

// Marlo offers the lesson at the dock, or wherever the founder finds him.
export function installRodLesson({ world, app }: LifeCtx, hasRod: () => boolean, give: () => void) {
  function offer(talking: boolean) {
    if (hasRod() || !app.finished("dock") || world.paused || world.hold) return false;
    const marlo = world.villagerPos("dock");
    if (!marlo) return false;
    const p = world.playerPos;
    if (!talking && (world.indoors || world.enRoute || Math.hypot(p.x - 14, p.z - 4.4) > 5)) return false;
    if (marlo.distanceTo(p) >= 5) return false;
    give();
    return true;
  }
  app.onTalk("dock", () => offer(true));
  world.onFrame(() => offer(false));
}
