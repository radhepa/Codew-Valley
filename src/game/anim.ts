import * as THREE from "three";
import { model, preload, realModels } from "./models.ts";
import { Blinker } from "./blink.ts";
import { HumanRig, Motion, Spring } from "./rig.ts";
import { BUILDS, FOUNDER, MOVES, PLAIN, type Build } from "./cast.ts";
import { ease, keyed, Pose, PARTS, type Clip, type Gesture, type MoveSet, type PartName } from "./pose.ts";

export * from "./pose.ts";
export { MOVES, SWING } from "./cast.ts";

// Clips drive pose channels (pose.ts). HumanRig distributes these across the skeleton.
// Rigid placeholders still use those channels directly. Each pose has three layers:
//   loop     idle, talk or cast, blended with walk/run by speed (all procedural cycles)
//   action   a one-shot clip (chop, mine, wave, ...) that overrides some parts
//   blend    on every change the difference from the last pose is kept, together with how fast
//            the limbs were moving, and dies away over a short time, so any clip can start or
//            stop from any pose without popping or stopping dead
// What each character does (its clips, idle touches and gestures) is in cast.ts.

export type LoopName = "idle" | "talk" | "cast";
export type ClipName = keyof MoveSet["clips"] | "fidget";
export type AnimName = LoopName | ClipName | "walk" | "run" | "blink";
/** An animation name, including clips other modules add with registerClip ("till", "cast_rod", ...). */
export type AnyAnim = AnimName | (string & {});

/** Tools are drawn a little bigger than life so they read from the game camera. */
const TOOL_SCALE = 1.2;

const { io, env, clamp01, back } = ease;
const { clamp, lerp } = THREE.MathUtils;

// ---- clips and tools from other modules --------------------------------------------
// Village life (src/life) adds its own clips and hand props here at import time, before
// any character is built, so it never has to edit this file.

const EXTRA_CLIPS: Record<string, Clip> = {};

/** Add a one-shot clip that any character can play by name (the player mostly). */
export function registerClip(name: string, clip: Clip) {
  EXTRA_CLIPS[name] = clip;
}

/**
 * How a hand prop is held: beta tilts the handle from straight down the arm toward the front
 * (radians), and lead says which way its business end faces: "side" leads a sideways swing
 * like the axe, "down" points along a downward strike like the pick.
 */
export interface ToolGrip {
  beta: number;
  lead: "side" | "down";
  /** Defaults to TOOL_SCALE. */
  scale?: number;
}
const TOOL_GRIPS: Record<string, ToolGrip> = {
  axe: { beta: 0.61, lead: "side" },
  pickaxe: { beta: 0.35, lead: "down" },
};

/** Add a hand prop (a model in public/models). Register before the world is built. */
export function registerTool(name: string, grip: ToolGrip) {
  TOOL_GRIPS[name] = grip;
}

const NO_EYES: Pick<Clip, "shut" | "joy"> = {};

// ---- the animator ---------------------------------------------------------------

interface Joint {
  o: THREE.Object3D;
  q: THREE.Quaternion;
  p: THREE.Vector3;
}

const _e = new THREE.Euler(0, 0, 0, "YXZ");
const _q = new THREE.Quaternion();
const _lean = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _w = new THREE.Vector3();
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Animator {
  /** What the character does, and how its body carries it. */
  readonly moves: MoveSet;
  readonly build: Build;
  /** Character size relative to the player (scales bobs and hops). */
  readonly size: number;
  /** The current action is the big version (celebrate: a building is finished). */
  big = false;
  /** How far up (m) the current swing has to land: a tall boulder is struck high, a pebble low. */
  aim = 0;
  /** Wrist angle of the held tool, set by the swing clips. */
  wrist = 0;
  /** Set by a clip every frame it needs them: the left hand helps to hold the tool (0..1), a spin about the feet (rad). */
  grab = 0;
  spin = 0;
  private joints: Partial<Record<PartName, Joint>> = {};
  private hipY: number;
  private time = Math.random() * 100;
  private phase = 0;
  private moveW = new Spring(17);
  private runW = new Spring(9);
  private loop: LoopName = "idle";
  private loopT = 0;
  private action: { name: ClipName; clip: Clip; t: number } | null = null;
  private outP = new Pose();
  private tmpP = new Pose();
  // the blend: what is left of the last pose (offset and speed when the change came)
  private offP = new Pose();
  private velP = new Pose();
  private lastP = new Pose();
  private speedP = new Pose();
  private blendT = 1;
  private blendDur = 0;
  private motion = new Motion();
  private lastX: number;
  private lastZ: number;
  private lastYaw: number;
  /** Walk or run in place (dev hook). */
  forceMove: "walk" | "run" | null = null;
  // head look: a target yaw from the game, or the character's own glances when idle
  private lookGoal: number | null = null;
  private look = new Spring(8);
  private headFree = new Spring(9);
  private glanceGoal = 0;
  private nextGlance = 3 + Math.random() * 4;
  private idleT = 0;
  private nextIdle: number;
  private lastIdle = -1;
  private talkCur = new Pose();
  private talkMid = new Pose();
  private talkGoal = new Pose();
  private talkNext = 0;
  private talkSaid = -1;
  private talkBeat = new Spring(9);
  private talkNod = new Spring(9);
  private gesture: Gesture | null = null;
  /** 1 for a full talker, less for someone mostly listening (the player). */
  talkIntensity = 1;
  private tools = new Map<string, THREE.Object3D>();
  private toolsAsked = false;
  private tool: { name: string; t: number; idle: number } | null = null;
  private queued: { name: AnyAnim; at: number; big: boolean } | null = null;
  /** The character's eyes (blink.ts); null for a model without house eyes. */
  readonly eyes: Blinker | null;
  private readonly rig?: HumanRig;

  constructor(readonly root: THREE.Object3D, readonly id: string) {
    this.moves = MOVES[id] ?? FOUNDER;
    this.build = BUILDS[id] ?? PLAIN;
    for (const p of PARTS) {
      const o = root.getObjectByName(p);
      if (o) this.joints[p] = { o, q: o.quaternion.clone(), p: o.position.clone() };
    }
    if (root.getObjectByName("hips") instanceof THREE.Bone) this.rig = new HumanRig(root, id);
    this.hipY = this.rig?.hipY ?? this.joints.leg_l?.p.y ?? 0.36;
    this.size = this.hipY / (this.rig ? 0.535 : 0.36);
    this.eyes = Blinker.on(this.joints.head?.o);
    this.lastX = root.position.x;
    this.lastZ = root.position.z;
    this.lastYaw = root.rotation.y;
    this.headFree.x = 1;
    this.nextIdle = this.wait();
  }

  private wait() {
    const [least, most] = this.moves.every;
    return least + Math.random() * (most - least);
  }

  /** What the character is doing right now. */
  get current(): AnimName {
    return this.action?.name ?? (this.moveW.x > 0.5 ? (this.runW.x > 0.5 ? "run" : "walk") : this.loop);
  }

  get busy() {
    return this.action !== null;
  }

  /** Play an animation: a loop (idle, talk, cast; walk/run in place) or a one-shot clip. */
  play(name: AnyAnim, opts: { big?: boolean; aim?: number } = {}) {
    if (name === "blink") {
      this.eyes?.blink(true);
      return;
    }
    if (name === "walk" || name === "run") {
      this.forceMove = name as "walk" | "run";
      return;
    }
    if (name === "idle" || name === "talk" || name === "cast") {
      this.forceMove = null;
      this.setLoop(name as LoopName);
      return;
    }
    const clip = name === "fidget" ? this.pickIdle() : (this.moves.clips[name as keyof MoveSet["clips"]] ?? EXTRA_CLIPS[name]);
    if (!clip) return;
    this.big = !!opts.big;
    this.aim = opts.aim ?? 0;
    this.blend(clip.fadeIn ?? 0.15);
    this.action = { name: name as ClipName, clip, t: 0 };
    this.idleT = 0;
    if (clip.tool) this.showTool(clip.tool);
  }

  /** One of the character's personal touches, never the same twice in a row. */
  private pickIdle(): Clip | undefined {
    const { idles } = this.moves;
    const n = idles.length;
    if (n > 1) this.lastIdle = (this.lastIdle + (this.lastIdle < 0 ? Math.floor(Math.random() * n) + 1 : 1 + Math.floor(Math.random() * (n - 1)))) % n;
    return idles[Math.max(0, this.lastIdle)];
  }

  /** Play an animation after a delay (replaces anything already queued). */
  queue(name: AnyAnim, delay: number, opts: { big?: boolean } = {}) {
    this.queued = { name, at: this.time + delay, big: !!opts.big };
  }

  setLoop(name: LoopName) {
    if (this.loop === name) return;
    this.blend(0.4);
    this.loop = name;
    this.loopT = 0;
    this.talkNext = 0;
  }

  /** Turn the head toward a yaw (radians, relative to where the character faces), or null to look around freely. */
  lookAt(yaw: number | null) {
    this.lookGoal = yaw === null ? null : clamp(wrap(yaw), -0.85, 0.85);
  }

  stop() {
    if (!this.action) return;
    this.blend(this.action.clip.fadeOut ?? 0.25);
    this.action = null;
  }

  /** The pose is about to jump: carry the difference over and let it die away in dur seconds. */
  private blend(dur: number) {
    this.blendT = 0;
    this.blendDur = dur;
  }

  private applyBlend(O: Pose, dt: number) {
    const T = this.blendDur;
    if (this.blendT === 0) {
      for (const p of PARTS) {
        const off = this.offP.v[p], vel = this.velP.v[p], last = this.lastP.v[p], speed = this.speedP.v[p], o = O.v[p];
        const most = off.length === 8 ? Infinity : 1.2 / T;
        for (let c = 0; c < o.length; c++) {
          vel[c] = clamp(speed[c], -most, most);
          off[c] = last[c] + vel[c] * dt - o[c];
        }
        // a turn is a turn, whichever way round
        if (p === "body") off[1] = wrap(off[1]);
      }
    }
    if (this.blendT < T) {
      const u = this.blendT / T, u3 = u * u * u;
      const k0 = 1 - u3 * (10 - 15 * u + 6 * u * u);
      const k1 = T * (u - u3 * (6 - 8 * u + 3 * u * u));
      for (const p of PARTS) {
        const off = this.offP.v[p], vel = this.velP.v[p], o = O.v[p];
        for (let c = 0; c < o.length; c++) o[c] += off[c] * k0 + vel[c] * k1;
      }
      this.blendT += dt;
    }
    if (dt <= 0) return;
    for (const p of PARTS) {
      const last = this.lastP.v[p], speed = this.speedP.v[p], o = O.v[p];
      for (let c = 0; c < o.length; c++) {
        speed[c] = (o[c] - last[c]) / dt;
        last[c] = o[c];
      }
    }
  }

  /** Rigged characters blend by speed in m/s. Rigid stand-ins use the run flag. */
  update(dt: number, speed = 0, running = false) {
    const s = this.build;
    const m = this.motion;
    this.time += dt;
    this.loopT += dt;
    if (this.queued && this.time >= this.queued.at) {
      const q = this.queued;
      this.queued = null;
      this.play(q.name, { big: q.big });
    }
    if (this.forceMove) speed = this.forceMove === "run" ? 7.4 : 1.3;
    const moving = speed > 0.1;
    this.follow(dt, speed);
    // One continuous clock drives the entire stride, including transitions.
    // The valley's normal travel speed is a jog for these short legs.
    const gait = this.rig ? clamp01((speed - 1) / 6.2) : Number((running || this.forceMove === "run") && moving);
    if (moving && this.moveW.x === 0) this.runW.x = gait * 0.5;
    const moveW = clamp01(this.moveW.to(Number(moving), dt));
    if (!moving && moveW < 0.004) this.moveW.x = this.moveW.v = 0;
    const run = clamp01(this.runW.to(moving ? gait : this.runW.x, dt));
    const cadence = lerp(1.52, 2.12, run) * s.cadence;
    // Coming to a halt the legs wind down instead of marching on the spot.
    if (this.moveW.x > 0) this.phase = (this.phase + dt * Math.PI * 2 * cadence * (moving ? 1 : moveW)) % (Math.PI * 2);
    else this.phase = 0;

    // loop layer
    const O = this.outP.clear();
    if (this.loop === "talk") this.talkPose(O, dt);
    else if (this.loop === "cast") this.castPose(O);
    else this.idlePose(O, dt);
    if (moveW > 0) {
      const M = this.tmpP.clear();
      this.walkPose(M, this.phase, 1 - run);
      this.runPose(M, this.phase, run);
      O.mix(M, moveW);
    }

    // action layer
    this.grab = this.spin = 0;
    if (this.action) {
      this.action.t += dt;
      if ((moving && this.action.clip.cancelOnMove) || this.action.t >= this.action.clip.dur) this.stop();
    }
    const a = this.action;
    if (a) {
      for (const p of a.clip.parts) {
        O.v[p].fill(0);
        // a clip that swings the arm itself takes the hand off its spot
        if (p === "arm_l") O.v.hand_l.fill(0);
        else if (p === "arm_r") O.v.hand_r.fill(0);
      }
      a.clip.pose(a.t, O, this);
      if (a.clip.gain) this.limitArms(O);
      this.idleT = 0;
    }
    this.applyBlend(O, dt);

    // head look (less while a clip drives the head)
    const goal = this.lookGoal ?? this.glanceGoal;
    const look = this.look.to(goal, dt, this.lookGoal === null ? 5 : 8);
    const free = this.headFree.to(a?.clip.parts.includes("head") ? 0.25 : 1, dt);
    O.add("head", Math.abs(look) * -0.05 * free, look * 0.85 * free).add("body", 0, look * 0.12 * free);

    this.updateTool(dt);
    if (this.rig) {
      m.time = this.time;
      m.phase = this.phase;
      m.moving = moveW;
      m.run = run;
      m.cadence = cadence;
      m.speed = speed;
      m.spin = this.spin;
      m.shift = this.moves.shift;
      m.breath = this.moves.breath;
      const parts = a?.clip.parts;
      m.restL = this.loop === "idle" && !parts?.includes("arm_l");
      m.restR = this.loop === "idle" && !parts?.includes("arm_r");
      m.armed = !!a?.clip.tool;
      m.tool = this.tool ? (this.tools.get(this.tool.name) ?? null) : null;
      m.grab = this.grab;
      this.rig.apply(O, dt, m);
    } else this.apply(O);

    // eyes: people blink as the head starts a big turn
    if (this.eyes) {
      if (Math.abs(goal - look) > 0.4) this.eyes.blink();
      const { shut, joy } = a?.clip ?? NO_EYES;
      this.eyes.update(dt, shut ? env(a!.t, shut[0], shut[1], 0.12) : 0, joy ? env(a!.t, joy[0], joy[1], 0.1) : 0);
    }
  }

  /** How the character moved over the ground since the last frame, in its own axes; the feet need to know. */
  private follow(dt: number, speed: number) {
    const { position, rotation } = this.root;
    const m = this.motion;
    let x = position.x - this.lastX, z = position.z - this.lastZ, turn = wrap(rotation.y - this.lastYaw);
    this.lastX = position.x;
    this.lastZ = position.z;
    this.lastYaw = rotation.y;
    // put somewhere else rather than walked there
    if (x * x + z * z > 1) x = z = turn = 0;
    const c = Math.cos(rotation.y), s = Math.sin(rotation.y);
    m.dx = x * c - z * s;
    m.dz = x * s + z * c;
    m.turn = turn;
    // walking in place, as on a treadmill
    if (x === 0 && z === 0) m.dz = speed * dt;
  }

  private limitArms(P: Pose) {
    const { arm_l, arm_r } = this.build.gain;
    for (let c = 0; c < 3; c++) {
      P.v.arm_l[c] *= arm_l;
      P.v.arm_r[c] *= arm_r;
    }
  }

  // ---- loops ----

  private idlePose(P: Pose, dt: number) {
    const t = this.time;
    const s = this.build;
    const k = this.size;
    const w = this.moves.breath;
    // breathing: chest rises, arms drift out a touch, head follows a beat later
    const b = Math.sin(t * w);
    P.add("body", -0.012 * b, 0, 0, 0, 0.005 * k * b);
    P.add("arm_l", 0.02 * Math.sin(t * w - 0.5), 0, s.armOut + 0.025 * (b + 1)).add("arm_r", 0.02 * Math.sin(t * w - 0.8), 0, -s.armOut - 0.025 * (b + 1));
    P.add("head", s.stoop + 0.018 * Math.sin(t * w - 0.7), 0.03 * Math.sin(t * 0.31), Math.sin(t * 0.53) * 0.03);
    this.moves.idle?.(t, P);
    this.limitArms(P);

    // glance around now and then
    if (this.lookGoal === null && !this.action) {
      this.nextGlance -= dt;
      if (this.nextGlance <= 0) {
        if (this.glanceGoal === 0) {
          this.glanceGoal = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.4);
          this.nextGlance = 0.9 + Math.random() * 1.1;
        } else {
          this.glanceGoal = 0;
          this.nextGlance = 4 + Math.random() * 5;
        }
      }
    } else this.glanceGoal = 0;

    // a personal touch after standing about for a while
    if (this.moveW.x === 0 && !this.action && !this.queued) {
      this.idleT += dt;
      if (this.idleT > this.nextIdle) {
        this.play("fidget");
        this.nextIdle = this.wait();
      }
    }
  }

  private walkPose(P: Pose, ph: number, w: number) {
    const s = this.build;
    const k = this.size;
    const sn = Math.sin(ph);
    const A = this.rig ? 0 : .55 * s.stride;
    const arm = (this.rig ? .40 : .5) * s.armSwing;
    const twist = 0.08 * sn;
    const sway = 0.045 * s.waddle * Math.cos(ph);
    // Only rigid placeholders swing from the hips. The rig solves its own foot path.
    P.add("leg_l", -A * sn * w).add("leg_r", A * sn * w);
    P.add("body", (0.07 + 0.014 * Math.cos(2 * ph)) * w, twist * w, sway * w, 0, this.rig ? 0 : (0.016 - .05 * sn * sn) * s.bounce * k * w);
    // arms counter-swing, dragging a little behind
    const as = Math.sin(ph - 0.35);
    P.add("arm_l", (arm * as - 0.05) * w * s.gain.arm_l, 0, (s.armOut + 0.06) * w);
    P.add("arm_r", (-arm * as - 0.05) * w * s.gain.arm_r, 0, -(s.armOut + 0.06) * w);
    // head keeps steady: counters the twist and sway, nods a beat after each step
    P.add("head", (s.stoop - 0.05 + 0.03 * Math.cos(2 * ph - 0.9)) * w, -twist * 0.6 * w, -sway * 0.4 * w);
  }

  private runPose(P: Pose, ph: number, w: number) {
    const s = this.build;
    const k = this.size;
    const sn = Math.sin(ph);
    const A = this.rig ? 0 : .9 * s.stride;
    const twist = .16 * Math.sin(ph + .18);
    P.add("leg_l", -A * sn * w).add("leg_r", A * sn * w);
    // lean into it; the body is highest in the flight between steps
    P.add("body", (.33 + .025 * Math.cos(2 * ph - .65)) * w, twist * w, .035 * s.waddle * Math.cos(ph) * w, 0, this.rig ? 0 : (.055 * sn * sn - .005) * s.bounce * k * w);
    // long loose arms, swinging low and wide of the body
    const as = Math.sin(ph + .12) * (this.rig ? .84 : 1) * lerp(1, s.armSwing, .5);
    P.add("arm_l", (as - .10) * w * s.gain.arm_l, 0, (s.armOut + .24) * w);
    P.add("arm_r", (-as - .10) * w * s.gain.arm_r, 0, -(s.armOut + .24) * w);
    P.add("head", (s.stoop - .27 - .02 * Math.cos(2 * ph - 1.05)) * w, -twist * .78 * w, 0);
  }

  private talkPose(P: Pose, dt: number) {
    const { says, hears, tempo } = this.moves;
    const T = this.build.wave;
    const n = this.talkIntensity;
    if (this.loopT >= this.talkNext) {
      const set = n >= 1 ? says : hears;
      // start with the first gesture, then any but the one just made
      const first = this.loopT < 0.1 && n >= 1;
      this.talkSaid = first ? 0 : (Math.max(0, this.talkSaid) + 1 + Math.floor(Math.random() * (set.length - 1))) % set.length;
      this.gesture = set[this.talkSaid];
      const key = this.gesture.pose(T);
      this.talkGoal.clear();
      for (const p of PARTS) {
        const from = key[p];
        if (!from) continue;
        this.talkGoal.v[p].set(from);
        if (p === "hand_l" || p === "hand_r") this.talkGoal.v[p][7] = 1;
      }
      this.limitArms(this.talkGoal);
      this.talkNext = this.loopT + (1.0 + Math.random() * 1.1) / tempo / (0.6 + 0.4 * n);
    }
    // the hands set off gently and settle gently
    const k = 1 - Math.exp(-dt * 11 * Math.sqrt(tempo));
    this.talkMid.mix(this.talkGoal, k);
    this.talkCur.mix(this.talkMid, k);
    P.copy(this.talkCur);
    const beat = this.talkBeat.to(this.gesture?.beat ?? 0, dt) * n;
    const nod = this.talkNod.to(this.gesture?.nod ?? 0, dt);
    const t = this.time;
    // speech rhythm: uneven little nods and bobs
    const r = Math.sin(t * 7.1 * tempo) * 0.6 + Math.sin(t * 3.3 * tempo + 1) * 0.4;
    P.add("head", 0.035 * n * r + this.build.stoop, Math.sin(t * 0.9) * 0.06, Math.sin(t * 0.7) * 0.05);
    P.add("body", 0.012 * n * r, Math.sin(t * 0.55) * 0.05, Math.sin(t * 0.8) * 0.02, 0, 0.004 * r * n * this.size);
    const hand = beat * Math.sin(t * 7.1 * tempo - 0.6);
    P.add(T, hand * 0.1 * this.build.gain[T]).nudge(T === "arm_l" ? "hand_l" : "hand_r", 0, -26 * hand, 10 * hand, 0.12 * hand);
    P.add("head", nod * (0.5 - 0.5 * Math.cos(t * 6.5)) * 0.13);
    P.add("arm_l", 0, 0, this.build.armOut).add("arm_r", 0, 0, -this.build.armOut);
  }

  private castPose(P: Pose) {
    castIn(this.loopT, P, this.size);
    // hold it there, hands circling slowly
    const w = io(clamp01((this.loopT - 0.45) / 0.5));
    const c = this.time;
    const tremble = Math.sin(c * 37) * 0.012;
    P.add("arm_l", (tremble + Math.cos(c * 2.1) * 0.06) * w, Math.sin(c * 2.1) * 0.12 * w, Math.cos(c * 2.1) * 0.05 * w);
    P.add("arm_r", (tremble + Math.cos(c * 2.1 + 0.5) * 0.06) * w, -Math.sin(c * 2.1 + 0.5) * 0.12 * w, -Math.cos(c * 2.1 + 0.5) * 0.05 * w);
    P.add("body", 0, 0, 0, 0, (0.02 * Math.sin(c * 2.4) + 0.012) * this.size * w).add("head", 0, 0, Math.sin(c * 1.3) * 0.04 * w);
  }

  // ---- tools ----

  /** Load the hand props (axe, pickaxe and any registered ones) into the right hand, hidden until needed. */
  async attachTools() {
    const arm = this.rig?.grip ?? this.joints.arm_r?.o;
    if (!arm || this.toolsAsked) return;
    this.toolsAsked = true;
    await preload(Object.keys(TOOL_GRIPS));
    // the mitten: the bottom of the arm's meshes (glTF splits a part per material), in the
    // arm's own space with the pivot at the shoulder
    const pts: THREE.Vector3[] = [];
    arm.updateMatrixWorld(true);
    const toArm = arm.matrixWorld.clone().invert();
    if (!this.rig) arm.traverse((o) => {
      const g = (o as THREE.Mesh).geometry;
      if (!(o as THREE.Mesh).isMesh || !g) return;
      const m = toArm.clone().multiply(o.matrixWorld);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m));
    });
    if (!pts.length && !this.rig) return;
    const minY = pts.reduce((m, q) => Math.min(m, q.y), Infinity);
    const low = pts.filter((q) => q.y < minY + 0.03);
    const hand = this.rig ? new THREE.Vector3() : new THREE.Vector3(low.reduce((a, q) => a + q.x, 0) / low.length, minY + 0.064, low.reduce((a, q) => a + q.z, 0) / low.length);
    const along = this.rig ? new THREE.Vector3(-.17, -1, .18).normalize() : hand.clone().normalize();
    // the axe swings sideways (edge leading to the left); the pick strikes down (point leading)
    for (const [name, grip] of Object.entries(TOOL_GRIPS)) {
      if (!realModels.has(name)) continue;
      const tool = await model(name);
      const beta = grip.beta;
      const H = along.clone().multiplyScalar(Math.cos(beta)).add(new THREE.Vector3(0, 0, Math.sin(beta))).normalize();
      // the edge leads the swing: across into the side of the trunk for the axe, down for the pick
      const E = grip.lead === "side" ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3().crossVectors(new THREE.Vector3(1, 0, 0), H).normalize();
      E.sub(H.clone().multiplyScalar(E.dot(H))).normalize();
      const X = new THREE.Vector3().crossVectors(H, E);
      const holder = new THREE.Object3D();
      holder.name = `tool_${name}`;
      holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, H, E));
      holder.userData.grip = holder.quaternion.clone();
      if (this.rig) holder.quaternion.premultiply(this.rig.gripBasis);
      holder.position.copy(hand);
      // Enlarge the tools slightly for the game camera.
      tool.scale.setScalar(grip.scale ?? TOOL_SCALE);
      holder.add(tool);
      holder.visible = false;
      arm.add(holder);
      this.tools.set(name, holder);
    }
  }

  private showTool(name: string) {
    void this.attachTools();
    if (this.tool?.name !== name) {
      for (const [n, h] of this.tools) h.visible = n === name;
      this.tool = { name, t: 0, idle: 0 };
    } else this.tool.idle = 0;
  }

  private updateTool(dt: number) {
    const tl = this.tool;
    if (!tl) return;
    const h = this.tools.get(tl.name);
    if (h) {
      h.visible = true;
      h.quaternion.setFromAxisAngle(_v.set(1, 0, 0), -this.wrist).multiply(h.userData.grip);
      if (this.rig) h.quaternion.premultiply(this.rig.gripBasis);
    }
    tl.t += dt;
    if (!this.action?.clip.tool) tl.idle += dt;
    // pops into the hand, and away again once the swinging stops
    const pop = back(clamp01(tl.t / 0.16));
    const away = clamp01((tl.idle - 0.6) / 0.15);
    if (h) h.scale.setScalar(Math.max(0.001, pop * (1 - io(away))));
    if (away >= 1) {
      if (h) h.visible = false;
      this.tool = null;
    }
  }

  // ---- output ----

  private apply(P: Pose) {
    const j = this.joints;
    const b = j.body;
    _lean.identity();
    if (b) {
      const v = P.v.body;
      _q.setFromEuler(_e.set(v[0], v[1], v[2]));
      b.o.quaternion.copy(b.q).multiply(_q);
      // pivot at the hips rather than the feet
      _v.set(0, this.hipY, 0);
      _w.copy(_v).applyQuaternion(_q);
      _v.sub(_w).applyQuaternion(b.q);
      b.o.position.set(b.p.x + v[3] + _v.x, b.p.y + v[4] + _v.y, b.p.z + v[5] + _v.z);
      _lean.setFromEuler(_e.set(v[0], 0, v[2])).invert();
    }
    for (const p of ["head", "arm_l", "arm_r", "leg_l", "leg_r"] as const) {
      const jt = j[p];
      if (!jt) continue;
      const v = P.v[p];
      _q.setFromEuler(_e.set(v[0], v[1], v[2]));
      // legs stay upright under a leaning body, so the feet stay planted
      if (p === "leg_l" || p === "leg_r") jt.o.quaternion.copy(_lean).multiply(jt.q).multiply(_q);
      else jt.o.quaternion.copy(jt.q).multiply(_q);
      jt.o.position.set(jt.p.x + v[3], jt.p.y + v[4], jt.p.z + v[5]);
    }
  }
}

const castIn = keyed([
  [0, {}],
  // gather: hands drop back, a little crouch
  [0.22, { body: [0.08, 0, 0, 0, -0.03], head: [0.12], arm_l: [0.35, 0, 0.1], arm_r: [0.35, 0, -0.1] }],
  // and sweep up toward the building, rising
  [0.52, { body: [-0.1, 0, 0, 0, 0.04], head: [-0.2], arm_l: [-2.62, 0, 0.7], arm_r: [-2.62, 0, -0.7] }],
  [0.8, { body: [-0.08, 0, 0, 0, 0.03], head: [-0.18], arm_l: [-2.5, 0, 0.7], arm_r: [-2.5, 0, -0.7] }],
]);

/** Every character model the animations are tuned for (the dev lineup). */
export const CHARACTERS = ["player", "innkeeper", "miller", "fisher", "merchant", "baker", "smith", "librarian", "herbalist", "mayor", "tinker", "captain", "lord_vane", "orchard_keeper"];

/** Dev: every character in a row facing the camera, each with an animator. */
export async function lineup(scene: THREE.Scene, at: THREE.Vector3, gap = 1.25) {
  const out = new Map<string, Animator>();
  for (const [i, id] of CHARACTERS.entries()) {
    const m = await model(id);
    m.position.set(at.x + (i - (CHARACTERS.length - 1) / 2) * gap, 0, at.z);
    scene.add(m);
    const a = new Animator(m, id);
    if (id === "player") await a.attachTools();
    out.set(id, a);
  }
  return out;
}
