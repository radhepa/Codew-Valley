// The music director fades between scenes and leaves quiet gaps after
// complete pieces so the valley's own sounds get a turn.
import { audioCtx, bus, logSound, pluck, chime, sample, whenUnlocked } from "./audio.ts";

export type Scene = "title" | "day" | "evening" | "night" | "rain" | "focus" | "trials";

interface Track {
  file: string;
  title: string;
  scenes: Scene[];
  /** Open the first visit to this mood with its own village theme. */
  theme?: boolean;
  /** Extra gain for this track (files are loudness matched already). */
  vol?: number;
}

/** Every piece and where it plays. Credits are in public/audio/CREDITS.md. */
export const TRACKS: Track[] = [
  { file: "music/mill-lane.mp3", title: "Mill Lane", scenes: ["day"], theme: true },
  { file: "music/last-lantern.mp3", title: "The Last Lantern", scenes: ["evening", "night"], theme: true },
  { file: "music/under-the-eaves.mp3", title: "Under the Eaves", scenes: ["rain"], theme: true },
  { file: "music/title-windswept.mp3", title: "Windswept", scenes: ["title"] },
  { file: "music/day-morning.mp3", title: "Morning", scenes: ["day"] },
  { file: "music/day-exploration.mp3", title: "Medieval: Exploration", scenes: ["trials"] },
  { file: "music/day-bards-tale.mp3", title: "Medieval: The Bard's Tale", scenes: ["day"] },
  { file: "music/day-clear-air.mp3", title: "Clear Air", scenes: ["day"] },
  { file: "music/evening.mp3", title: "Evening", scenes: ["evening"] },
  { file: "music/night-midnight-tale.mp3", title: "Midnight Tale", scenes: ["night"] },
  { file: "music/rain-on-the-shore.mp3", title: "On the Shore", scenes: ["rain"] },
  { file: "music/rain-healing.mp3", title: "Healing", scenes: ["rain"] },
  { file: "music/focus-enchanted-journey.mp3", title: "Enchanted Journey", scenes: ["focus"], vol: 0.7 },
];

const KM = "Kevin MacLeod (incompetech.com)";
const CC_BY = "Licensed under Creative Commons: By Attribution 4.0 (creativecommons.org/licenses/by/4.0/)";
const CC0 = "CC0 (public domain), via OpenGameArt.org";

/** Credits shown in the sound panel (CC-BY pieces must be credited in the game). */
export const CREDITS = [
  ...TRACKS.filter(t => t.theme).map(t => ({
    title: t.title, by: "Codew Valley", licence: "Original themes created with OpenAI Sound",
  })),
  { title: "Windswept", by: KM, licence: CC_BY },
  { title: "Morning", by: KM, licence: CC_BY },
  { title: "Clear Air", by: KM, licence: CC_BY },
  { title: "Evening", by: KM, licence: CC_BY },
  { title: "Midnight Tale", by: KM, licence: CC_BY },
  { title: "On the Shore", by: KM, licence: CC_BY },
  { title: "Healing", by: KM, licence: CC_BY },
  { title: "Enchanted Journey", by: KM, licence: CC_BY },
  { title: "Light Sting", by: KM, licence: CC_BY },
  { title: "Medieval: Exploration", by: "RandomMind", licence: CC0 },
  { title: "Medieval: The Bard's Tale", by: "RandomMind", licence: CC0 },
];

/** Seconds of silence after a piece ends, per scene. */
const GAP: Record<Scene, [number, number]> = {
  title: [6, 10],
  day: [35, 80],
  evening: [40, 90],
  night: [40, 90],
  rain: [30, 70],
  focus: [20, 40],
  trials: [1, 3],
};
const FADE = 3.5;

/** Anchor the new ramp here, even halfway through an old fade. */
function holdGain(gain: AudioParam, t: number) {
  const value = gain.value;
  gain.cancelScheduledValues(t);
  gain.setValueAtTime(value, t);
}

interface Playing {
  track: Track;
  el: HTMLAudioElement;
  gain: GainNode;
}

class Music {
  scene: Scene = "title";
  private current: Playing | null = null;
  private fading: Playing | null = null;
  private fadeUntil = 0;
  /** When (performance.now ms) the next piece may start. */
  private nextAt = 0;
  private last = new Map<Scene, string>();
  private unavailable = new Set<string>();
  private duck: GainNode | null = null;
  private roomGain: GainNode | null = null;

  constructor() {
    whenUnlocked(() => {
      const c = audioCtx()!;
      this.duck = c.createGain();
      this.roomGain = c.createGain();
      this.duck.connect(this.roomGain).connect(bus("music"));
      // the title theme starts on the first click; the game's first piece after a short breath
      this.nextAt = performance.now() + (this.scene === "title" ? 300 : 2500);
      void sample("music/sting-finish.mp3");
      setInterval(() => this.tick(), 500);
    });
  }

  /** Keep the time/weather piece across a doorway, leaving room for the fire and roof. */
  indoors(inside: boolean) {
    const g = this.roomGain;
    if (g) g.gain.setTargetAtTime(inside ? .68 : 1, g.context.currentTime, .25);
  }

  /** Move to a scene. The current piece fades out if it doesn't belong. */
  setScene(s: Scene) {
    if (s === this.scene) return;
    const from = this.scene;
    this.scene = s;
    logSound("music-scene", s);
    if (this.current?.track.scenes.includes(s)) {
      this.last.set(s, this.current.track.file);
      return;
    }
    if (this.current) {
      const dur = s === "trials" || from === "trials" ? 1 : s === "focus" || from === "focus" ? 2 : FADE;
      this.fadeOut(this.current, dur);
      this.current = null;
    }
    // Changing scene supersedes even a long between-song break.
    this.nextAt = performance.now() + (s === "trials" || from === "trials" ? 0 : from === "title" ? 2500 : 1500);
  }

  get playing(): string | null {
    return (this.current ?? this.fading)?.track.title ?? null;
  }

  private tick() {
    const c = audioCtx();
    if (!c || c.state !== "running" || document.hidden) return;
    // A suspended audio clock also freezes a ramp. Wait for that ramp, not
    // a wall-clock timeout, before retiring the old element or starting another.
    if (this.fading) {
      if (c.currentTime < this.fadeUntil) return;
      this.release(this.fading);
      this.fading = null;
    }
    const now = performance.now();
    if (this.current?.el.ended) {
      this.release(this.current);
      this.current = null;
      const [a, b] = GAP[this.scene];
      this.nextAt = now + (a + Math.random() * (b - a)) * 1000;
      logSound("music", "gap");
    } else if (this.current?.el.paused) {
      // A mobile interruption may pause the element independently of Web Audio.
      void this.current.el.play().catch(() => {});
    }
    if (!this.current && now >= this.nextAt) this.start();
  }

  private start() {
    const c = audioCtx();
    if (!c || !this.duck) return;
    const options = TRACKS.filter((t) => t.scenes.includes(this.scene) && !this.unavailable.has(t.file));
    if (!options.length) return;
    const last = this.last.get(this.scene);
    const fresh = options.filter(t => t.file !== last);
    const pool = fresh.length ? fresh : options;
    const theme = options.find(t => t.theme);
    const track = theme && !last ? theme : pool[Math.floor(Math.random() * pool.length)];
    const el = new Audio(`${import.meta.env.BASE_URL}audio/${track.file}`);
    el.preload = "auto";
    const src = c.createMediaElementSource(el);
    const gain = c.createGain();
    gain.gain.value = 0;
    src.connect(gain).connect(this.duck);
    const p: Playing = { track, el, gain };
    this.current = p;
    const failed = () => {
      // A released media element can reject an old play promise after
      // the next scene has started. Never delay that scene's music.
      if (this.current !== p) return;
      this.current = null;
      if (el.error) this.unavailable.add(track.file);
      this.release(p);
      this.last.set(this.scene, track.file);
      this.nextAt = performance.now() + 1500;
    };
    el.addEventListener("error", failed, { once: true });
    void el.play().then(() => {
      if (this.current !== p) return;
      gain.gain.setValueAtTime(0, c.currentTime);
      gain.gain.linearRampToValueAtTime(track.vol ?? 1, c.currentTime + 2.5);
      this.last.set(this.scene, track.file);
      logSound("music", track.title);
    }, failed);
  }

  private fadeOut(p: Playing, dur: number) {
    const c = audioCtx();
    if (!c) return;
    holdGain(p.gain.gain, c.currentTime);
    this.fadeUntil = c.currentTime + dur;
    p.gain.gain.linearRampToValueAtTime(0, this.fadeUntil);
    this.fading = p;
    logSound("music-fade", p.track.title);
  }

  private release(p: Playing) {
    p.el.pause();
    p.el.removeAttribute("src");
    p.el.load();
    p.gain.disconnect();
  }

  /** Lower the music for a moment (stings, big events). */
  private dip(to: number, hold: number) {
    const c = audioCtx();
    if (!c || !this.duck) return;
    const g = this.duck.gain;
    const t = c.currentTime;
    holdGain(g, t);
    g.linearRampToValueAtTime(to, t + 0.4);
    g.setValueAtTime(to, t + hold);
    g.linearRampToValueAtTime(1, t + hold + 2.5);
  }

  /**
   * A stage was built ("stage"), or a whole building ("finish").
   * Plays about a second after the build sound so the hammer and the music don't collide.
   */
  sting(kind: "stage" | "finish") {
    const c = audioCtx();
    if (!c) return;
    logSound("sting", kind);
    if (kind === "stage") {
      this.dip(0.3, 3.5);
      // a warm rising harp phrase over a soft open fifth
      const notes = [293.66, 369.99, 440, 587.33, 739.99, 880];
      notes.forEach((f, i) => pluck(f, 1.9 + i * 0.11, 0.2, "music"));
      pluck(146.83, 1.9, 0.18, "music");
      pluck(220, 1.95, 0.14, "music");
      chime(1174.66, 2.55, 2.6, 0.035, "music");
      return;
    }
    this.dip(0.12, 15);
    void sample("music/sting-finish.mp3").then((b) => {
      if (!b) return;
      const src = c.createBufferSource();
      src.buffer = b;
      const g = c.createGain();
      g.gain.value = 0.9;
      src.connect(g).connect(bus("music"));
      src.start(c.currentTime + 1.6);
    });
    [146.83, 220, 293.66, 369.99, 440, 587.33].forEach((f, i) => pluck(f, 1.2 + i * 0.06, 0.16, "music"));
  }
}

export const music = new Music();
