import "@fontsource/alegreya/800.css";
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/500-italic.css";
import "@fontsource/alegreya-sans/800.css";
import "@fontsource/jetbrains-mono/400.css";
import "./style.css";
import "./ui/touch.ts";
import { PythonRunner } from "./python/runner.ts";
import { World } from "./game/world.ts";
import { App } from "./ui/app.ts";
import { storageNotice } from "./ui/saves.ts";
import { SHOWCASE, store } from "./state.ts";
import { BUILDINGS } from "./content/index.ts";
import { settings as soundSettings, soundLog } from "./game/audio.ts";
import { music } from "./game/music.ts";
import { soundscape } from "./game/soundscape.ts";
import { allItems, bag } from "./life/items.ts";
import { clock } from "./life/clock.ts";
import { bond, hearts } from "./friends.ts";
import { heartTotal } from "./heart-curve.ts";
import { opening } from "./ui/opening.ts";
import { PATHS } from "./wilds/paths.ts";
import { logbook } from "./wilds/journal.ts";

if (SHOWCASE) {
  store.data.introSeen = true;
  store.data.opened = [...BUILDINGS.map((b) => b.id), "wilds", "asha-home", "order"];
  store.data.done = BUILDINGS.flatMap((b) => b.challenges.map((c) => c.id));
  logbook().solved = PATHS.map(p => p.id);
}

// Python starts loading straight away (in its worker) while the world builds.
const runner = new PythonRunner();
opening(.1);
const app = new App(runner);
storageNotice();
window.addEventListener("pagehide", () => store.save());
document.addEventListener("visibilitychange", () => { if (document.hidden) store.save(); });

const world = new World(document.getElementById("scene") as HTMLCanvasElement, {
  gain: (k, x, y) => app.gain(k, x, y),
  prompt: (l, x, y) => app.prompt(l, x, y),
  rune: () => app.openRune(),
  map: () => app.openMap(),
  pip: () => app.talkPip(),
  villager: (id) => app.talkVillager(id),
});

await world.build(app.progress(), opening);
app.attach(world);
opening(.94);
if (SHOWCASE) {
  app.resume();
} else
  app.titleScreen(() => {
    if (!store.data.introSeen) void app.intro();
    else app.resume();
  });

// Dev hook for testing from the console or the preview browser.
declare global {
  interface Window {
    __pv: unknown;
  }
}
window.__pv = {
  world,
  app,
  store,
  give(wood = 20, stone = 20) {
    store.add("wood", wood);
    store.add("stone", stone);
  },
  /** Mark the first n parts of a building solved (and every earlier building) and show them. */
  async stage(n: number, id = app.building.id) {
    const i = BUILDINGS.findIndex((b) => b.id === id);
    await Promise.all(BUILDINGS.slice(0, i + 1).map(b => world.prepareSite(b.id)));
    store.data.done = [...BUILDINGS.slice(0, i).flatMap((b) => b.challenges.map((c) => c.id)), ...BUILDINGS[i].challenges.slice(0, n).map((c) => c.id)];
    store.changed();
    BUILDINGS.forEach((b, j) => world.showStages(b.id, j < i ? b.challenges.length : j === i ? Math.min(n, b.challenges.length) : 0));
    return app.syncVillagers();
  },
  enter: (id: string) => world.enter(id),
  leave: () => world.leave(),
  where: () => world.residents.where(),
  async build(n: number, id = app.building.id) {
    await world.prepareSite(id);
    world.buildStage(id, n);
  },
  /** Animations (game/anim.ts): anim("chop"), anim("wave", "tavern"), anim("happy", "all"); "big" celebrates a finished building. */
  anim: (name: Parameters<World["playAnim"]>[0], who = "player", big = false) => world.playAnim(name, who, big),
  /** Every character in a row in front of the player, to try the animations on: then anim("talk", "smith"). */
  lineup: () => world.animLineup(),
  /** What the sound is doing: music scene and piece, nature levels, the recent sound log. */
  audio: () => ({ ...soundscape.state, musicScene: music.scene, playing: music.playing, settings: soundSettings, log: soundLog.slice(-25) }),
  /** Force the weather ("clear", "drizzle", "rain", "storm", "rainbow"); time(0.5) is noon, hold = stop the clock. */
  weather: (kind: Parameters<World["weather"]["force"]>[0], now = false) => world.weather.force(kind, now),
  time: (tod: number, hold = false) => (world.weather.setTime(tod), (world.weather.hold = hold)),
  /** Village life (src/life): item("trout", 3) puts it in the bag; items() lists every item id; day() starts the next day. */
  item: (id: string, n = 1) => bag.add(id, n),
  items: () => allItems().map((d) => d.id),
  day: () => clock.advance(),
  /** Friendship: hearts("innkeeper", 6) sets hearts with a villager (moments up to there count as shared). */
  hearts(id: string, n: number) {
    const b = bond(id);
    b.points = heartTotal(Math.max(0, Math.min(10, n)));
    b.milestones = Math.min(5, Math.floor(n / 2));
    b.met = true;
    store.changed();
    return hearts(id);
  },
};

// The cover lifts when this is done (boot.ts).
await world.start();
