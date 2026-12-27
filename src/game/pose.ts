import type { Mood } from "./face.ts";
import type { Animator } from "./anim.ts";

// Poses and keyframes, shared by the animator (anim.ts), the move sets (cast.ts) and village life.
// Offsets are in radians (rx: lean/nod forward, or a limb swinging back; ry: turn to the
// character's left; rz: tilt toward their right, or a limb out to their left) and metres.

export const PARTS = ["body", "head", "arm_l", "arm_r", "leg_l", "leg_r", "hand_l", "hand_r"] as const;
export type PartName = (typeof PARTS)[number];
export type ArmName = "arm_l" | "arm_r";
export type HandName = "hand_l" | "hand_r";
const isHand = (p: PartName): p is HandName => p === "hand_l" || p === "hand_r";

/**
 * One value list per part. Limbs, body and head use [rx, ry, rz, px, py, pz].
 * A hand can be sent to a spot instead of swinging its arm: [x, y, z, elbow, pitch, twist, roll, weight].
 * elbow lifts the elbow away from the ribs. pitch, twist and roll turn the hand on the end of the forearm;
 * a twist of about 1.4 turns the left palm up, -1.4 the right.
 * The spot is where the palm goes, in millimetres on the founder's frame (hips at 557), and it moves
 * with the chest. Everything but the weight is stored multiplied by it, so fades never pass through (0, 0, 0).
 */
export class Pose {
  readonly v = {} as Record<PartName, Float32Array>;
  constructor() {
    for (const p of PARTS) this.v[p] = new Float32Array(isHand(p) ? 8 : 6);
  }
  clear() {
    for (const p of PARTS) this.v[p].fill(0);
    return this;
  }
  copy(o: Pose) {
    for (const p of PARTS) this.v[p].set(o.v[p]);
    return this;
  }
  add(p: PartName, rx = 0, ry = 0, rz = 0, px = 0, py = 0, pz = 0) {
    const a = this.v[p];
    a[0] += rx;
    a[1] += ry;
    a[2] += rz;
    a[3] += px;
    a[4] += py;
    a[5] += pz;
    return this;
  }
  /** Shift a hand that is on its way to a spot, by as much as it is under way. */
  nudge(p: HandName, x = 0, y = 0, z = 0, pitch = 0, twist = 0, roll = 0) {
    const w = this.v[p][7];
    return this.add(p, x * w, y * w, z * w, 0, pitch * w, twist * w).tip(p, roll * w);
  }
  private tip(p: HandName, roll: number) {
    this.v[p][6] += roll;
    return this;
  }
  /** this += (o - this) * w over the given parts. */
  mix(o: Pose, w: number, parts: readonly PartName[] = PARTS) {
    for (const p of parts) {
      const a = this.v[p];
      const b = o.v[p];
      for (let c = 0; c < a.length; c++) a[c] += (b[c] - a[c]) * w;
    }
    return this;
  }
}

// ---- easing and keyframes -------------------------------------------------------

export type Ease = (x: number) => number;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const io: Ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
const easeIn: Ease = (x) => x * x * x;
const out: Ease = (x) => 1 - (1 - x) ** 3;
/** Away at once without a jolt, then a long settle. */
const launch: Ease = (x) => 1 - (1 - x) ** 3 * (1 + 3 * x);
const lin: Ease = (x) => x;
const back: Ease = (x) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
/** 0 → 1 → 0 bump between a and b. */
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)));
/** 0 outside [a, b], 1 inside, with soft edges of width f. */
const env = (t: number, a: number, b: number, f = 0.12) => io(clamp01((t - a) / f)) * io(clamp01((b - t) / f));

/** Easing and envelope helpers for writing clips. */
export const ease = { io, easeIn, out, lin, back, bump, env, clamp01 };

/** A keyed scalar: [time, value, easing into this key]. */
export function curve(keys: [number, number, Ease?][]) {
  return (t: number) => {
    let i = 0;
    while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
    const [t0, a] = keys[i];
    const [t1, b, ease = io] = keys[i + 1];
    return a + (b - a) * ease(clamp01((t - t0) / (t1 - t0)));
  };
}

/** Partial pose, laid out as in Pose; missing parts and channels are 0. A hand listed here goes all the way (weight 1). */
export type KeyPose = Partial<Record<PartName, number[]>>;
/** [time, pose, easing into this key]. Without an easing the motion flows through the key on a smooth curve. */
export type Key = [number, KeyPose, Ease?];

const channel = (p: PartName, pose: KeyPose, c: number) => (isHand(p) && c === 7 ? Number(!!pose[p]) : (pose[p]?.[c] ?? 0));

// Nobody moves in one piece: the look goes first, the chest follows, then the nod and the arms.
// Seconds behind the keys. Both arms share one delay, because they may be holding something between them.
const delay = (p: PartName, c: number) => (p === "head" ? (c === 1 ? -0.06 : c < 3 ? 0.07 : 0) : p === "body" ? (c === 2 ? 0.035 : 0) : p.startsWith("leg") ? 0 : 0.055);

/**
 * A keyframed clip body: adds the interpolated pose at t to P; s scales positions to the character.
 * A loose body staggers its joints, sets off a little faster than it settles and swings slightly past where it stops.
 */
export function keyed(keys: Key[], loose = false) {
  const n = keys.length;
  // Tangents of a monotone cubic: a joint keeps moving through a key that is on its way and only
  // stops at a turning point, a hold, or beside a segment with its own easing.
  const tracks = PARTS.filter((p) => keys.some((k) => k[1][p])).map((p) => {
    const size = isHand(p) ? 8 : 6;
    const value = new Float32Array(n * size);
    const slope = new Float32Array(n * size);
    for (let c = 0; c < size; c++) {
      for (let k = 0; k < n; k++) value[k * size + c] = channel(p, keys[k][1], c);
      for (let k = 1; k < n - 1; k++) {
        const h0 = keys[k][0] - keys[k - 1][0];
        const h1 = keys[k + 1][0] - keys[k][0];
        const d0 = (value[k * size + c] - value[(k - 1) * size + c]) / h0;
        const d1 = (value[(k + 1) * size + c] - value[k * size + c]) / h1;
        if (d0 * d1 > 0 && !keys[k][2] && !keys[k + 1][2]) slope[k * size + c] = (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
      }
    }
    return { p, size, value, slope };
  });
  let i = 0, e = 0, m0 = 0, m1 = 0, past = 0;
  const seek = (t: number) => {
    i = 0;
    while (i < n - 2 && t >= keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0];
    const ease = keys[i + 1][2];
    let u = clamp01((t - keys[i][0]) / h);
    past = loose && !ease ? 4 * u ** 4 * (1 - u) ** 2 : 0;
    // the same speed at both ends as without it, so a joint still flows through its keys
    if (loose && !ease) u += 2 * (u * (1 - u)) ** 2;
    e = ease ? ease(u) : u * u * (3 - 2 * u);
    m0 = ease ? 0 : u * (1 - u) * (1 - u) * h;
    m1 = ease ? 0 : -u * u * (1 - u) * h;
  };
  return (t: number, P: Pose, s = 1) => {
    if (!loose) seek(t);
    for (const { p, size, value, slope } of tracks) {
      const d = P.v[p];
      let at = NaN;
      for (let c = 0; c < size; c++) {
        if (loose && at !== (at = delay(p, c))) seek(t - at);
        const a = i * size + c;
        const b = a + size;
        d[c] += (value[a] + (value[b] - value[a]) * e + slope[a] * m0 + slope[b] * m1 + (size === 6 && c < 3 && !slope[b] ? (value[b] - value[a]) * past : 0)) * (c >= 3 && size === 6 ? s : 1);
      }
    }
  };
}

// ---- clips and move sets --------------------------------------------------------

export interface Clip {
  dur: number;
  /** Leg tracks supply pitch, yaw, plant weight and XYZ ankle offsets in metres. */
  footwork?: boolean;
  /** Begin easing toward this expression on the beat. */
  mood?: Mood;
  /** A second drawing on a particular beat, e.g. waking with a start. */
  reaction?: [seconds: number, mood: Mood];
  /** Form a round mouth during the eyes-shut part of a yawn. */
  yawn?: boolean;
  /** Parts the clip drives; the loop keeps the rest (so a wave works while walking). */
  parts: readonly PartName[];
  pose(t: number, P: Pose, a: Animator): void;
  /** A prop shown in the right hand while the clip plays (see TOOL_GRIPS / registerTool). */
  tool?: string;
  /** Scale arm swings by the character's prop-arm limits. */
  gain?: boolean;
  /** From when on (s) the character sinks back into its own way of standing. */
  settle?: number;
  /** Stops when the character starts moving. */
  cancelOnMove?: boolean;
  fadeIn?: number;
  fadeOut?: number;
  /** When the eyes squeeze shut, and when they smile ^ ^: [from, to] seconds. */
  shut?: [number, number];
  joy?: [number, number];
}

/** Limbs, body and head, for clips that take over the whole character. */
export const ALL = PARTS;

/** A clip written as keys, with an optional extra layer on top. */
export const act = (dur: number, keys: Key[], extra?: (t: number, P: Pose, a: Animator) => void, o: Partial<Clip> = {}): Clip => {
  const k = keyed(keys.map(([t, pose, e]): Key => [t, pose, e === out ? launch : e]), true);
  const [last, rest] = [keys[keys.length - 2][0], keys[keys.length - 1][1]];
  return {
    dur, settle: Object.keys(rest).length ? undefined : last + .3 * (dur - last), cancelOnMove: true, fadeIn: 0.25, fadeOut: 0.35, parts: PARTS.filter((p) => keys.some((key) => key[1][p])),
    pose: (t, P, a) => (k(t, P, a.size), extra?.(t, P, a)), ...o,
  };
};

/** Everything a character does by itself. cast.ts names the sets and says who uses which. */
export interface MoveSet {
  /** Breaths per second and how far the weight wanders from foot to foot (1 = the founder). */
  breath: number;
  shift: number;
  /** The one-shot clips every character can be asked for. */
  clips: Record<"chop" | "mine" | "pickup" | "wave" | "celebrate" | "stretch" | "happy", Clip>;
  /** Personal touches played now and then while standing about, and the seconds between them [least, most]. */
  idles: Clip[];
  every: [number, number];
  /** Hand gestures while talking, picked at random, and while mostly listening. T is the free arm. */
  says: Gesture[];
  hears: Gesture[];
  /** Speech rhythm (1 = the founder). */
  tempo: number;
  /** Continuous personal motion added to the idle loop. */
  idle?(t: number, P: Pose): void;
}
/** beat: the hand marks the words; nod: the head answers. */
export type Gesture = { pose: (T: ArmName) => KeyPose; beat?: number; nod?: number };
