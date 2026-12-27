// The living valley: nature beds (birds by day, crickets at dusk, the pond,
// rain and wind from weatherState), distant thunder, footsteps, and the
// music scene, all updated every frame from the world.
import type * as THREE from "three";
import { audioCtx, bus, localSounds, logSound, sample, sfx, whenUnlocked } from "./audio.ts";
import { music, type Scene } from "./music.ts";
import { daylight, natureLevels, roomFloor, smoothstep } from "./sound-mix.ts";
import { weatherState } from "./weather-state.ts";
import { FIRES, POND, type World } from "./world.ts";

// Independent field recordings need equal-power overlaps to avoid a dip
// in the middle of a steady shower every time a loop starts over.
const rise = Float32Array.from({ length: 64 }, (_, i) => Math.sin(i / 63 * Math.PI / 2));
const fall = rise.slice().reverse();
/** Seconds between footfalls at walking speed (the walk cycle's half period). */
const STEP_S = Math.PI / 11;

/**
 * One looping bed. Recordings rarely loop cleanly, so each pass overlaps
 * the next with a crossfade instead of relying on a seamless file.
 */
class Bed {
  private gain: GainNode;
  private buf: AudioBuffer | null = null;
  private pan?: StereoPannerNode;
  private lastPan = 0;
  private nextStart = 0;
  level = 0;

  constructor(
    output: AudioNode,
    file: string,
    private fade = 2.5,
    private wobble = 0.03,
    directional = false,
  ) {
    const c = audioCtx()!;
    this.gain = c.createGain();
    this.gain.gain.value = 0;
    if (directional) {
      this.pan = c.createStereoPanner();
      this.gain.connect(this.pan).connect(output);
    } else this.gain.connect(output);
    void sample(file).then((b) => (this.buf = b));
  }

  /** Project onto the camera's right axis, with a gentle stereo spread. */
  position(dx: number, dz: number, camera: THREE.Camera) {
    if (!this.pan) return;
    const right = camera.matrixWorld.elements;
    const side = (dx * right[0] + dz * right[2]) / Math.max(3, Math.hypot(dx, dz));
    if (Math.abs(side - this.lastPan) < .015) return;
    this.lastPan = side;
    this.pan.pan.setTargetAtTime(.55 * side, this.pan.context.currentTime, .12);
  }

  /** Call every frame with the wanted level (0..1, already scaled). */
  update(target: number, smooth = 0.8) {
    const c = audioCtx();
    if (!c) return;
    if (Math.abs(target - this.level) > .002 || (target === 0 && this.level !== 0)) {
      this.level = target;
      this.gain.gain.setTargetAtTime(target, c.currentTime, smooth);
    }
    // keep passes scheduled a little ahead, only while audible (saves voices)
    if (this.buf && this.level > 0.001 && c.currentTime > this.nextStart - 1) {
      const t = Math.max(c.currentTime + 0.05, this.nextStart);
      const src = c.createBufferSource();
      src.buffer = this.buf;
      const rate = 1 + (Math.random() * 2 - 1) * this.wobble;
      src.playbackRate.value = rate;
      const dur = this.buf.duration / rate;
      const offset = this.nextStart === 0 ? Math.random() * dur * 0.3 : 0;
      const g = c.createGain();
      const f = Math.min(this.fade, (dur - offset) / 3);
      g.gain.setValueCurveAtTime(rise, t, this.nextStart < c.currentTime ? Math.min(f, .35) : f);
      g.gain.setValueCurveAtTime(fall, t + dur - offset - f, f);
      src.connect(g).connect(this.gain);
      src.start(t, offset * rate);
      src.stop(t + dur - offset + 0.05);
      this.nextStart = t + dur - offset - f;
    }
  }
}

class Soundscape {
  private world: World | null = null;
  private beds: Record<keyof ReturnType<typeof natureLevels>, Bed> | null = null;
  private outside!: BiquadFilterNode;
  private thunder!: GainNode;
  private rumbleFilter!: BiquadFilterNode;
  private room?: string;
  private last = 0;
  private prevPos: { x: number; z: number } | null = null;
  private stepTimer = 0;
  private prevThunder = 0;
  private lastRumble = -Infinity;
  private ground: THREE.Mesh | null = null;
  private sceneAt = 0;
  private pendingScene: Scene | null = null;
  /** For testing: the levels and surface last frame. */
  readonly state = { day: 1, surface: "grass" as Parameters<typeof sfx.step>[0], moving: false, beds: {} as Record<string, number>, scene: "title" as Scene };

  attach(world: World) {
    this.world = world;
    whenUnlocked(() => {
      const c = audioCtx()!;
      const outside = this.outside = c.createBiquadFilter();
      outside.frequency.value = c.sampleRate / 2;
      outside.Q.value = -3;
      outside.connect(bus("amb"));
      this.thunder = c.createGain();
      this.rumbleFilter = c.createBiquadFilter();
      this.rumbleFilter.frequency.value = c.sampleRate / 2;
      this.rumbleFilter.Q.value = -3;
      this.thunder.connect(this.rumbleFilter).connect(bus("amb"));
      this.beds = {
        birds: new Bed(outside, "amb/birds.mp3", 3),
        crickets: new Bed(outside, "amb/crickets.mp3", 1.5, 0.05),
        pond: new Bed(outside, "amb/pond.mp3", 3, .03, true),
        hearth: new Bed(bus("amb"), "amb/hearth.mp3", 1.8, .045, true),
        rain: new Bed(outside, "amb/rain.mp3", 3, 0.01),
        leaves: new Bed(outside, "amb/rain-leaves.mp3", 2.8, .035),
        roof: new Bed(outside, "amb/rain-shingles.mp3", 1.5, .065),
        wind: new Bed(outside, "amb/wind.mp3", 4, 0.06),
      };
      void sample("amb/thunder.mp3");
    });
    const loop = (t: number) => {
      const dt = Math.min(0.1, (t - (this.last || t)) / 1000);
      this.last = t;
      this.update(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /** "path" when the ground under (x, z) is painted as dirt path. */
  private surfaceAt(x: number, z: number): "grass" | "path" {
    this.ground ??= (this.world?.scene.getObjectByName("ground") as THREE.Mesh) ?? null;
    const wear = this.ground?.geometry.getAttribute("wear");
    if (!wear) return "grass";
    // the ground is a square plane: find the nearest vertex
    const { width: size, widthSegments: seg } = (this.ground!.geometry as THREE.PlaneGeometry).parameters;
    const ix = Math.round(((x + size / 2) / size) * seg);
    const iz = Math.round(((z + size / 2) / size) * seg);
    const i = iz * (seg + 1) + ix;
    return i >= 0 && i < wear.count && wear.getX(i) > .41 ? "path" : "grass";
  }

  private pickScene(): Scene {
    const ui = document.getElementById("ui");
    if (ui?.classList.contains("titling")) return "title";
    if (ui?.querySelector(".sword-trials")) return "trials";
    if (document.querySelector(".bench")) return "focus";
    if (weatherState.rain > 0.45) return "rain";
    if (weatherState.timeOfDay >= .84 || weatherState.timeOfDay < .2) return "night";
    if (daylight(weatherState.timeOfDay) < 0.5) return "evening";
    return "day";
  }

  private update(dt: number) {
    // music scene, held steady for a moment so brief changes don't thrash it
    const s = this.pickScene();
    const now = performance.now();
    if (s !== this.pendingScene) {
      this.pendingScene = s;
      this.sceneAt = now;
    }
    const hold = this.state.scene === "title" || s === "trials" || this.state.scene === "trials" ? 0 :
      s === "focus" ? 300 : this.state.scene === "focus" ? 1500 : 4000;
    if (s !== this.state.scene && now - this.sceneAt >= hold) {
      this.state.scene = s;
      music.setScene(s);
    }

    const c = audioCtx();
    const world = this.world;
    if (!c || !world || !this.beds) return;
    const w = weatherState;
    const inside = !!world.indoors;
    if (this.room !== world.indoors) {
      this.room = world.indoors;
      localSounds.stop();
      music.indoors(inside);
      this.prevPos = null; // crossing the threshold teleports the player
      // Filter the sum, including both sides of a loop overlap and any delayed
      // thunder. Retarget from the current value if the player turns around.
      this.outside.frequency.setTargetAtTime(inside ? 1550 : c.sampleRate / 2, c.currentTime, .11);
      this.rumbleFilter.frequency.setTargetAtTime(inside ? 320 : c.sampleRate / 2, c.currentTime, .11);
      this.thunder.gain.setTargetAtTime(inside ? .28 : 1, c.currentTime, .16);
    }
    // inside a sheet (workbench, Codex) the valley steps back a little
    const away = s === "title" ? .55 : world.paused ? .5 : 1;
    const p = world.playerObject;
    let pondNear = 0, warmth = 0;
    if (p && inside && world.indoorFire) {
      const dx = world.indoorFire.x - p.position.x, dz = world.indoorFire.z - p.position.z;
      warmth = 1 - .85 * smoothstep(1, 10, Math.hypot(dx, dz));
      this.beds.hearth.position(dx, dz, world.camera);
    } else if (p && !inside) {
      const { x, z } = p.position;
      const d = Math.hypot(x - POND.x, z - POND.z) - POND.r;
      pondNear = 1 - smoothstep(0.5, 16, d);
      this.beds.pond.position(POND.x - x, POND.z - z, world.camera);
      for (const { id, stage, pos } of FIRES) {
        if (world.stagesShown(id) < stage) continue;
        const near = 1 - smoothstep(1, 8, Math.hypot(x - pos.x, z - pos.z));
        if (near <= warmth) continue;
        warmth = near;
        this.beds.hearth.position(pos.x - x, pos.z - z, world.camera);
      }
    }
    const eaves = !inside && p && (w.rain > 0 || w.wet > 0) ? 1 - smoothstep(.7, 6.8, world.distanceToEaves(p.position.x, p.position.z)) : 0;
    const levels = natureLevels(w, inside, eaves, pondNear, warmth);
    for (const [k, v] of Object.entries(levels)) {
      this.beds[k as keyof typeof levels].update(v * away, inside ? .18 : k === "roof" || k === "hearth" ? .33 : .8);
      this.state.beds[k] = Math.round(v * away * 100) / 100;
    }
    this.state.day = Math.round(daylight(w.timeOfDay) * 100) / 100;

    // thunder: a distant rumble a moment after each flash
    // (one strike flickers several times: one rumble per strike)
    if (w.thunder > 0 && this.prevThunder <= 0 && now - this.lastRumble > 4000) {
      this.lastRumble = now;
      this.rumble(w.thunder);
    }
    this.prevThunder = w.thunder;

    // footsteps from how far the player moved this frame
    if (p) {
      const moved = this.prevPos ? Math.hypot(p.position.x - this.prevPos.x, p.position.z - this.prevPos.z) : 0;
      if (!this.prevPos || moved) {
        this.state.surface = world.indoors ? roomFloor(world.indoors, p.position.x) : this.surfaceAt(p.position.x, p.position.z);
      }
      this.prevPos = { x: p.position.x, z: p.position.z };
      const moving = !world.paused && dt > 0 && moved / dt > 1.5;
      this.state.moving = moving;
      if (moving) {
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          this.stepTimer += STEP_S;
          sfx.step(this.state.surface, world.indoors ? 0 : w.wet);
        }
      } else this.stepTimer = 0.05;
    }
  }

  private rumble(strength: number) {
    const c = audioCtx();
    if (!c) return;
    void sample("amb/thunder.mp3").then((b) => {
      if (!b) return;
      const src = c.createBufferSource();
      src.buffer = b;
      src.playbackRate.value = 0.8 + Math.random() * 0.25;
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 500 + Math.min(1, strength) * 900;
      const g = c.createGain();
      g.gain.value = .22 + Math.min(1, strength) * .26;
      src.connect(f).connect(g).connect(this.thunder);
      // sound travels slower than light: a far storm rumbles a few seconds later
      src.start(c.currentTime + 0.8 + Math.random() * 2.2);
      logSound("amb", "thunder");
    });
  }
}

export const soundscape = new Soundscape();
