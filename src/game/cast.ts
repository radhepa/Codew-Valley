import type { Mood } from "./face.ts";
import { TRAVEL_BREAKS } from "./gestures.ts";
import { act, ALL, curve, ease, keyed, type ArmName, type Clip, type Gesture, type HandName, type KeyPose, type MoveSet, type Pose } from "./pose.ts";

// Who moves how. A MoveSet is everything a character does by itself (its one-shot clips, idle
// touches, greeting and talk gestures); a Build is how its body carries any of them.
// FOUNDER is the player's own set. Give it to anyone by naming it in MOVES: `smith: FOUNDER`.

const { io, easeIn, out, lin, env, clamp01 } = ease;
const { sin, abs, PI } = Math;
const tau = PI * 2;

/** When the tool lands (seconds into the swing) and how long a swing lasts; the world syncs hits to these. */
export const SWING = {
  chop: { impact: 0.215, dur: 0.5 },
  mine: { impact: 0.285, dur: 0.6 },
} as const;

// ---- bodies ----------------------------------------------------------------------

export interface Build {
  /** Walk/run stride, cadence, side-to-side waddle, bounce and arm swing, all relative to the player. */
  stride: number;
  cadence: number;
  waddle: number;
  bounce: number;
  armSwing: number;
  /** Arms held a little out from a round belly. */
  armOut: number;
  /** Head pitch at rest (a stoop is positive). */
  stoop: number;
  /** Limits for arms that hold props (1 = free). */
  gain: Record<ArmName, number>;
  /** The free arm used to gesture. */
  wave: ArmName;
}

export const PLAIN: Build = { stride: 1, cadence: 1, waddle: 1, bounce: 1, armSwing: 1, armOut: 0.1, stoop: 0, gain: { arm_l: 1, arm_r: 1 }, wave: "arm_r" };
const build = (o: Partial<Omit<Build, "gain">> & { gain?: Partial<Build["gain"]> }): Build => ({ ...PLAIN, ...o, gain: { ...PLAIN.gain, ...o.gain } });

/** Body fit by model id. */
export const BUILDS: Record<string, Build> = {
  orchard_keeper: build({ cadence: .94, armOut: .065 }),
  innkeeper: build({ waddle: 1.6, bounce: 0.7, cadence: 0.88, armSwing: 0.7, armOut: 0.15, wave: "arm_l" }),
  miller: build({ armOut: .11, wave: "arm_l" }),
  // the rod in one hand, the tackle box in the other
  fisher: build({ cadence: 0.9, armSwing: 0.7, gain: { arm_r: 0.3, arm_l: 0.5 }, wave: "arm_l" }),
  merchant: build({ armOut: .078 }),
  // the rolling pin
  baker: build({ armOut: .085, gain: { arm_r: 0.6 }, wave: "arm_l" }),
  // the mallet
  smith: build({ waddle: .96, bounce: 0.75, cadence: 0.92, armOut: .10, gain: { arm_r: 0.4 }, wave: "arm_l" }),
  librarian: build({ armSwing: 0.7, bounce: 0.8, stoop: 0.08 }),
  herbalist: build({ armOut: .064 }),
  // the cane
  mayor: build({ waddle: 1.8, bounce: 0.6, cadence: 0.85, armSwing: 0.6, armOut: 0.25, gain: { arm_r: 0.25 }, wave: "arm_l" }),
  tinker: build({ cadence: 1.25, stride: 0.85, bounce: 1.2, wave: "arm_l" }),
  captain: build({ armSwing: 0.8 }),
  // the book
  lord_vane: build({ cadence: 0.85, stride: 0.9, bounce: 0.55, armSwing: 0.55, waddle: 0.6, gain: { arm_l: 0.4 } }),
};

// Supported hip, forward lean, shoulder turn, head cant and preferred step.
// The stance belongs to the body even if its move set is swapped.
export const STANCE: Record<string, [number, number, number, number, number]> = {
  player:         [-.32,  .041, -.19,  .068,  1],
  innkeeper:      [ .39, -.046,  .23, -.084, -1],
  miller:         [-.33,  .036,  .17, -.126,  1],
  fisher:         [ .41,  .054, -.14,  .112, -1],
  merchant:       [-.46, -.043, -.26,  .121,  1],
  baker:          [ .34,  .028,  .19, -.088, -1],
  smith:          [-.4,  -.025, -.16,  .034,  1],
  librarian:      [ .31,  .133,  .16, -.137, -1],
  herbalist:      [-.23,  .046, -.18, -.11,   1],
  mayor:          [-.5,   .063,  .12,  .048,  1],
  tinker:         [ .34,  .094, -.21,  .146, -1],
  captain:        [ .29, -.04,   .24, -.023, -1],
  lord_vane:      [-.38, -.079, -.25,  .088,  1],
  orchard_keeper: [ .43,  .062,  .19, -.125, -1],
};

// ---- the founder's clips -----------------------------------------------------------
// The body is keyed apart from the arms: hips lead, the arms follow, the wrist and head come last.

/** A blow picks up speed all the way and stops dead. */
const strike = (x: number) => x * x;

// One swing runs from the end of the last one to the start of the next, so blows link up.
const chopBody = keyed([
  [0, { body: [0.1, 0.34, -0.03, 0, -0.045], leg_l: [-0.2, 0.1], leg_r: [0.2, -0.3] }],
  // wind-up: the hips turn away first
  [0.12, { body: [-0.07, -0.6, 0.06, 0, -0.012], leg_l: [-0.2, 0.1], leg_r: [0.2, -0.3] }],
  // and lead the way down into the trunk
  [0.2, { body: [0.12, 0.06, -0.03, 0, -0.055], leg_l: [-0.2, 0.1], leg_r: [0.2, -0.3] }, strike],
  [0.27, { body: [0.14, 0.08, -0.03, 0, -0.06], leg_l: [-0.2, 0.1], leg_r: [0.2, -0.3] }],
  [0.5, { body: [0.1, 0.34, -0.03, 0, -0.045], leg_l: [-0.2, 0.1], leg_r: [0.2, -0.3] }],
]);
const chopArms = keyed([
  [0, { hand_r: [-30, 670, 370, 0.2], arm_l: [-0.7, -0.4, 0.1], head: [0.1, -0.2, 0.02] }],
  // the axe comes up over the right shoulder, eyes stay on the trunk
  [0.145, { hand_r: [-265, 1025, 250, 0.5], arm_l: [-1.2, -0.7, 0.1], head: [0.04, 0.5, -0.05] }],
  // down and across, accelerating into the trunk
  [0.215, { hand_r: [-110, 830, 420, 0.3], arm_l: [-1.1, -0.5, 0.1], head: [0.12, 0, 0.03] }, strike],
  // a beat on the hit, bouncing back a little
  [0.26, { hand_r: [-125, 850, 412, 0.3], arm_l: [-1.1, -0.5, 0.1], head: [0.2, -0.04, 0.04] }, out],
  // follow through and settle
  [0.4, { hand_r: [-40, 690, 380, 0.2], arm_l: [-0.75, -0.4, 0.1], head: [0.08, -0.2, 0.02] }],
  [0.5, { hand_r: [-30, 670, 370, 0.2], arm_l: [-0.7, -0.4, 0.1], head: [0.1, -0.2, 0.02] }],
]);
/** Wrist: + cocks the tool back along the arm, - snaps the head forward. */
const chopWrist = curve([[0, -0.1], [0.18, 0.5], [0.22, -0.14, easeIn], [0.27, -0.03, lin], [0.4, -0.18], [0.5, -0.1]]);

const mineBody = keyed([
  [0, { body: [0.2, -0.2, 0, 0, -0.05], leg_l: [-0.2, 0.1], leg_r: [0.18, -0.3] }],
  // lean back onto the heels under the lifted pick
  [0.175, { body: [-0.17, -0.37, 0, 0, 0.004], leg_l: [-0.2, 0.1], leg_r: [0.18, -0.3] }],
  // drop the whole weight behind it
  [0.27, { body: [0.32, -0.38, 0, 0, -0.085], leg_l: [-0.2, 0.1], leg_r: [0.18, -0.3] }, strike],
  [0.36, { body: [0.27, -0.32, 0, 0, -0.07], leg_l: [-0.2, 0.1], leg_r: [0.18, -0.3] }],
  [0.6, { body: [0.2, -0.2, 0, 0, -0.05], leg_l: [-0.2, 0.1], leg_r: [0.18, -0.3] }],
]);
const mineArms = keyed([
  [0, { hand_r: [-90, 690, 360, 0.2], arm_l: [-0.9, -0.7, 0], head: [0.12, 0.16] }],
  // both hands lift the pick high and it hangs there for a moment
  [0.19, { hand_r: [-235, 1190, 225, 0.5], arm_l: [-2.5, -0.5, 0.2], head: [-0.2, 0.3] }],
  [0.215, { hand_r: [-235, 1195, 215, 0.5], arm_l: [-2.5, -0.5, 0.2], head: [-0.2, 0.31] }],
  // down into the rock
  [0.285, { hand_r: [-90, 730, 400, 0.2], arm_l: [-0.95, -0.8, 0], head: [0.2, 0.3] }, strike],
  // the rock is hard: the pick bounces back up
  [0.36, { hand_r: [-105, 810, 400, 0.25], arm_l: [-1.2, -0.8, 0], head: [0.26, 0.26] }, out],
  [0.6, { hand_r: [-90, 690, 360, 0.2], arm_l: [-0.9, -0.7, 0], head: [0.12, 0.16] }],
]);
const mineWrist = curve([[0, -0.05], [0.2, 0.38], [0.235, 0.42, lin], [0.29, -0.12, easeIn], [0.36, 0.08, out], [0.6, -0.05]]);

/** The right hand is sent where it has to be, the left takes hold of the end of the handle. */
const SWUNG = ["body", "head", "arm_l", "hand_r", "leg_l", "leg_r"] as const;

/** Buzz in the arms just after a hit. */
const buzz = (P: Pose, t: number, at: number, amp: number) => {
  const k = t - at;
  if (k < 0 || k > 0.16) return;
  const v = sin(k * 75) * amp * (1 - k / 0.16) ** 2;
  P.nudge("hand_r", 0, v * 260).add("arm_l", v * 0.6).add("head", v * 0.4);
};

/**
 * A wave: the hand goes up to a spot beside the head and swings from the elbow. arm and spot as in Pose
 * (x outward), hz and wide set its temper.
 */
const waving = (arm: ArmName, [x, y, z]: number[], hz = 2.9, wide = 1, dur = 1.6): Clip => {
  const o = arm === "arm_l" ? 1 : -1;
  const hand: HandName = arm === "arm_l" ? "hand_l" : "hand_r";
  const up = [o * x, y, z, 0.35, 0, o * -1.2, o * -0.1];
  return act(dur, [
    [0, {}],
    // a small dip, then the arm swings up and out
    [0.1, { body: [0.03, 0, 0, 0, -0.008], head: [0.05] }],
    [0.32, { [hand]: up, head: [-0.08, -o * 0.08, -o * 0.13], body: [-0.03, o * 0.06, -o * 0.05] }],
    [dur - 0.42, { [hand]: up, head: [-0.05, -o * 0.08, -o * 0.1], body: [-0.02, o * 0.05, -o * 0.04] }],
    [dur, {}],
  ], (t, P) => {
    const w = env(t, 0.18, dur - 0.3, 0.2) * wide;
    const s = sin((t - 0.32) * tau * hz);
    P.nudge(hand, o * 62 * s * w, -20 * s * s * w, 0, 0, 0, -o * 0.34 * sin((t - 0.32) * tau * hz - 0.7) * w);
    P.add("head", 0, 0, -o * s * 0.03 * w);
  }, { cancelOnMove: false, fadeIn: 0.2, fadeOut: 0.3 });
};

const celebrateKeys = keyed([
  [0, {}],
  // crouch, arms back
  [0.2, { body: [0.26, 0, 0, 0, -0.11], head: [0.02], arm_l: [0.75, 0, 0.2], arm_r: [0.75, 0, -0.2] }],
  // jump, arms thrown up; the legs trail, then reach for the ground
  [0.42, { body: [-0.1, 0, 0, 0, 0.24], head: [-0.24], arm_l: [-0.4, 0, 2.3], arm_r: [-0.4, 0, -2.3], leg_l: [-0.45], leg_r: [0.42, 0, 0, 0, 0.05] }],
  [0.61, { body: [0.02, 0, 0, 0, 0.02], head: [-0.12], arm_l: [-0.3, 0, 2.4], arm_r: [-0.3, 0, -2.4], leg_l: [-0.1], leg_r: [0.08] }, easeIn],
  // land and give, the arms still coming down
  [0.71, { body: [0.2, 0, 0, 0, -0.1], head: [0.12], arm_l: [-0.1, 0, 1.3], arm_r: [-0.2, 0, -1.1] }, out],
  // fist pump, other hand on the hip
  [1.0, { body: [-0.07, 0, 0.05, 0, 0.004], head: [-0.14, 0, 0.1], arm_r: [-2.8, 0, -0.25], arm_l: [0.1, 0, 0.4] }],
  [1.55, { body: [-0.05, 0, 0.05, 0, 0], head: [-0.1, 0, 0.1], arm_r: [-2.75, 0, -0.25], arm_l: [0.1, 0, 0.4] }],
  [1.9, {}],
]);

/** The player's own moves. Leave these as they are: other characters may borrow the whole set. */
const CLIPS: MoveSet["clips"] = {
  chop: {
    dur: SWING.chop.dur, parts: SWUNG, tool: "axe", fadeIn: 0.13, fadeOut: 0.4,
    pose(t, P, a) {
      chopBody(t, P, a.size);
      chopArms(t, P, a.size);
      a.wrist = chopWrist(t);
      a.grab = 1;
      buzz(P, t, SWING.chop.impact, 0.045);
    },
  },
  mine: {
    dur: SWING.mine.dur, parts: SWUNG, tool: "pickaxe", fadeIn: 0.15, fadeOut: 0.4,
    pose(t, P, a) {
      mineBody(t, P, a.size);
      mineArms(t, P, a.size);
      a.wrist = mineWrist(t);
      a.grab = 1;
      // a slightly higher target: stop the swing higher and lean in less
      const k = env(t, 0.21, 0.5, 0.07) * a.aim;
      P.nudge("hand_r", 0, 300 * k).add("arm_l", -0.9 * k).add("body", -0.42 * k).add("head", -0.3 * k);
      buzz(P, t, SWING.mine.impact, 0.07);
    },
  },
  pickup: act(1.15, [
    [0, {}],
    // a breath in, then down: the knees give and the hands reach for it
    [0.12, { body: [-0.05, 0, 0, 0, 0.008], head: [0.12], arm_l: [0.15, 0, 0.08], arm_r: [0.15, 0, -0.08], leg_l: [-0.16, 0.12], leg_r: [0.12, -0.2] }],
    [0.44, { body: [0.5, 0.05, 0, 0, -0.17], head: [0.02], arm_l: [-0.62, -0.3, 0.05], arm_r: [-0.66, 0.3, -0.05], leg_l: [-0.24, 0.12], leg_r: [0.2, -0.2] }],
    [0.54, { body: [0.52, 0.03, 0, 0, -0.175], head: [0.06], arm_l: [-0.7, -0.38, 0.04], arm_r: [-0.7, 0.38, -0.04], leg_l: [-0.24, 0.12], leg_r: [0.2, -0.2] }],
    // straighten up hugging it to the chest, and look at it
    [0.8, { body: [-0.09, 0, 0, 0, 0.004], head: [0.12, 0, 0.12], hand_l: [58, 790, 255, 0.3], hand_r: [-58, 770, 255, 0.3], leg_l: [-0.12, 0.1], leg_r: [0.1, -0.15] }],
    [0.95, { body: [-0.02, 0, 0, 0, -0.012], head: [0.1, 0, 0.1], hand_l: [58, 765, 250, 0.3], hand_r: [-58, 745, 250, 0.3] }],
    [1.15, {}],
  ], undefined, { parts: ALL, fadeIn: 0.15 }),
  wave: waving("arm_r", [385, 1170, 130]),
  celebrate: {
    dur: 1.9, parts: ALL, mood: "laughing", fadeIn: 0.15, fadeOut: 0.35, joy: [0.32, 1.6],
    pose(t, P, a) {
      celebrateKeys(t, P, a.size);
      // pumping fist with little bounces
      const pump = sin((t - 0.95) * tau * 2.6) * env(t, 0.9, 1.6, 0.2);
      P.add("arm_r", pump * 0.32).add("body", 0.03 * pump, 0, 0, 0, -0.014 * (1 - pump) * env(t, 0.9, 1.6, 0.2) * a.size).add("head", pump * 0.06);
      // a full spin in the air when a whole building is finished
      if (a.big && t < 0.66) a.spin = tau * io(clamp01((t - 0.2) / 0.46));
    },
  },
  stretch: act(2.8, [
    [0, {}],
    [0.18, { body: [0.06, 0, 0, 0, -0.03], head: [0.1], arm_l: [-0.3, -0.2, 0.1], arm_r: [-0.3, 0.2, -0.1] }],
    // arms up, rising onto the toes, leaning back
    [0.75, { body: [-0.17, 0, 0, 0, 0.038], head: [-0.25], arm_l: [-2.95, 0, 0.3], arm_r: [-2.95, 0, -0.3] }],
    [1.15, { body: [-0.19, 0, 0, 0, 0.042], head: [-0.3], arm_l: [-3.02, 0, 0.32], arm_r: [-3.02, 0, -0.32] }],
    // lean to one side, then the other
    [1.52, { body: [-0.08, 0, 0.22, 0, 0], head: [-0.12, 0, 0.13], arm_l: [-2.9, 0, 0.45], arm_r: [-2.9, 0, -0.15] }],
    [1.95, { body: [-0.08, 0, -0.22, 0, 0], head: [-0.12, 0, -0.13], arm_l: [-2.9, 0, 0.15], arm_r: [-2.9, 0, -0.45] }],
    // arms drop and swing out, the body sags after them
    [2.32, { body: [0.09, 0, 0, 0, -0.03], head: [0.06], arm_l: [0.12, 0, 0.3], arm_r: [0.12, 0, -0.3] }],
    [2.5, { body: [0.04, 0, 0, 0, -0.012], head: [0.12], arm_l: [-0.1, 0, 0.18], arm_r: [-0.1, 0, -0.18] }],
    [2.8, {}],
  ], (t, P) => {
    const tremble = sin(t * 38) * 0.02 * env(t, 0.7, 1.3, 0.2);
    const shake = sin(t * 28) * 0.07 * env(t, 2.25, 2.75, 0.15);
    P.add("arm_l", tremble, 0, shake).add("arm_r", tremble, 0, -shake).add("head", 0, sin(t * 9) * 0.06 * env(t, 2.3, 2.75, 0.2));
  }, { parts: ALL, mood: "sleepy", shut: [0.45, 2.1], yawn: true }),
  happy: act(1.7, [
    [0, {}],
    [0.13, { body: [0.1, 0, 0, 0, -0.06], arm_l: [0.4, 0, 0.25], arm_r: [0.4, 0, -0.25], head: [0.06] }],
    [0.32, { body: [-0.06, 0, 0, 0, 0.11], arm_l: [-0.4, 0, 1.8], arm_r: [-0.4, 0, -1.8], head: [-0.12], leg_l: [-0.25], leg_r: [0.2] }],
    [0.5, { body: [0.1, 0, 0, 0, -0.06], arm_l: [-0.2, 0, 1.3], arm_r: [-0.2, 0, -1.3], head: [0.08] }, easeIn],
    [0.75, { body: [-0.05, 0, 0, 0, 0.085], arm_l: [-0.4, 0, 1.95], arm_r: [-0.4, 0, -1.95], head: [-0.1], leg_l: [0.2], leg_r: [-0.25] }],
    [0.94, { body: [0.09, 0, 0, 0, -0.05], arm_l: [-0.3, 0, 1.4], arm_r: [-0.3, 0, -1.4], head: [0.06] }, easeIn],
    [1.3, { body: [-0.02], arm_l: [-0.15, 0, 0.55], arm_r: [-0.15, 0, -0.55], head: [-0.04, 0, 0.12] }],
    [1.7, {}],
  ], (t, P) => {
    const w = env(t, 0.1, 1.55, 0.3);
    P.add("head", 0, 0, sin(t * tau * 1.7) * 0.1 * w).add("body", 0, sin(t * tau * 1.3) * 0.16 * w);
  }, { parts: ALL, mood: "happy", gain: true, cancelOnMove: false, fadeIn: 0.15, joy: [0.12, 1.35] }),
};

/** Taps a toe on the ground behind, hands on the hips. */
const toeTap = act(2.6, [
  [0, {}],
  [0.4, { body: [0.02, -0.1, 0.05, 0.012], head: [0.1, -0.12, 0.05], leg_r: [0.3, -0.12, 0.02, 0, 0.05], arm_l: [0.05, 0, 0.35], arm_r: [0.02, 0, -0.3] }],
  [1.75, { body: [0.03, -0.12, 0.05, 0.012], head: [0.16, -0.22, 0.06], leg_r: [0.3, -0.12, 0.02, 0, 0.05], arm_l: [0.05, 0, 0.35], arm_r: [0.02, 0, -0.3] }],
  [2.15, { body: [-0.02], head: [-0.04, 0, 0.03] }],
  [2.6, {}],
], (t, P) => {
  // three taps, each set down harder than it is lifted
  const w = env(t, 0.55, 1.75, 0.15);
  P.add("leg_r", 0, 0, 0, 0, 0.034 * w * abs(sin((t - 0.55) * PI * 2.6)) ** 0.7);
});

/** Pulls the scarf straight and brushes a sleeve. */
const tidy = act(2.7, [
  [0, {}],
  [0.42, { hand_l: [72, 880, 247, 0.45, 0.2], hand_r: [-72, 885, 247, 0.45, 0.2], head: [0.14, 0, 0.04], body: [0.03] }],
  // two short tugs
  [0.62, { hand_l: [78, 850, 258, 0.5, 0.2], hand_r: [-78, 872, 258, 0.45, 0.2], head: [0.02, 0.1, 0.1], body: [-0.03, 0, -0.03] }],
  [0.82, { hand_l: [70, 875, 258, 0.5, 0.2], hand_r: [-78, 845, 258, 0.45, 0.2], head: [0.02, -0.1, -0.1], body: [-0.03, 0, 0.03] }],
  [1.05, { hand_l: [72, 855, 258, 0.45, 0.2], hand_r: [-72, 855, 258, 0.45, 0.2], head: [-0.08], body: [-0.05, 0, 0, 0, 0.006] }],
  // then the left sleeve
  [1.4, { arm_l: [-0.5, -0.1, 0.35], hand_r: [88, 779, 283, 0.3], head: [0.2, 0.32, 0.08], body: [0.03, 0.1] }],
  [1.6, { arm_l: [-0.5, -0.1, 0.35], hand_r: [147, 739, 290, 0.3], head: [0.22, 0.34, 0.08], body: [0.03, 0.12] }],
  [1.8, { arm_l: [-0.5, -0.1, 0.35], hand_r: [100, 765, 258, 0.3], head: [0.2, 0.32, 0.08], body: [0.03, 0.1] }],
  [2.0, { arm_l: [-0.5, -0.1, 0.35], hand_r: [154, 737, 292, 0.3], head: [0.22, 0.34, 0.08], body: [0.03, 0.12] }],
  [2.34, { hand_r: [-162, 716, 289, .4], head: [.09, -.12] }],
  [2.7, {}],
]);

/** Rolls the shoulders and swings the arms, ready to get going again. */
const limber = act(2.4, [
  [0, {}],
  [0.35, { body: [0.05, 0.2, 0, 0, -0.02], arm_l: [-0.7, -0.4, 0.1], arm_r: [0.6, 0, -0.25], head: [0, -0.15] }],
  [0.8, { body: [0.05, -0.25, 0, 0, -0.025], arm_l: [0.65, 0, 0.25], arm_r: [-0.8, 0.4, -0.1], head: [0, 0.2] }],
  [1.25, { body: [0.05, 0.25, 0, 0, -0.02], arm_l: [-0.8, -0.4, 0.1], arm_r: [0.6, 0, -0.25], head: [0, -0.2] }],
  [1.7, { body: [-0.07, 0, 0, 0, 0.01], arm_l: [0.3, 0, 0.35], arm_r: [0.3, 0, -0.35], head: [-0.12] }],
  [2.4, {}],
]);

// ---- talk gestures --------------------------------------------------------------

const side = (T: ArmName) => (T === "arm_l" ? 1 : -1);
const other = (T: ArmName): ArmName => (T === "arm_l" ? "arm_r" : "arm_l");
const say = (pose: KeyPose | ((T: ArmName) => KeyPose), beat = 0, nod = 0): Gesture => ({ pose: typeof pose === "function" ? pose : () => pose, beat, nod });
const rest = say({});
const nod = say({ head: [0.02] }, 0, 1);
const explain = say((T) => ({ [T]: [-0.85, -side(T) * 0.25, side(T) * 0.2], head: [0, 0, -side(T) * 0.08], body: [0.03] }), 1);
const open = say({ arm_l: [-0.5, 0, 0.5], arm_r: [-0.5, 0, -0.5], head: [-0.06], body: [-0.03] }, 0.5);
const self = say((T) => ({ [T]: [-1.2, -side(T) * 0.75, -side(T) * 0.1], head: [0.08], body: [-0.03] }));
const shrug = say((T) => ({ arm_l: [-0.25, 0, 0.6], arm_r: [-0.25, 0, -0.6], head: [0, 0, side(T) * 0.14], body: [0, 0, 0, 0, 0.004] }));
const point = say((T) => ({ [T]: [-1.45, side(T) * 0.25, side(T) * 0.15], head: [-0.03, side(T) * 0.2], body: [0.02, side(T) * 0.12], [other(T)]: [0.05] }), 0.4);
const mark = say((T) => ({ [T]: [-0.6, -side(T) * 0.2, side(T) * 0.1] }), 1);
const SAYS = [explain, open, self, shrug, point, mark, mark, rest];
const HEARS = [rest, nod, explain, nod, rest, mark];

// Short pieces of business between the longer pantomimes. A preparation,
// an accent and a slower recovery. Poses are compiled just once by act().
function touch(dur: number, mood: Mood, prepare: KeyPose, accent: KeyPose, recover: KeyPose,
  face?: Pick<Clip, "shut" | "reaction" | "yawn">) {
  return act(dur, [[0, {}], [dur * .24, prepare], [dur * .45, accent], [dur * .74, recover], [dur, {}]],
    undefined, { mood, ...face, gain: true });
}

/** The player's set. */
export const FOUNDER: MoveSet = {
  breath: 2.4, shift: 1, clips: CLIPS, idles: [
    toeTap, tidy, limber, CLIPS.stretch,
    // Check the path, dip to see the runes underfoot, straighten the bracer.
    touch(2.3, "thinking", { head: [-.12, .4], body: [-.04, .11] },
      { head: [-.17, .47], hand_l: [254, 1100, 226, .6] }, { head: [.02, -.39], body: [.04, -.16] }),
    touch(1.85, "surprised", { head: [.28, -.3], body: [.06] },
      { head: [.34, -.16], body: [.17, -.18, -.07, 0, -.04], arm_l: [.36, 0, .33] }, { head: [.24, .16], body: [.09] }),
    touch(2.1, "stern", { hand_r: [-148, 780, 276], head: [.2, -.2] },
      { hand_r: [-107, 822, 283], hand_l: [20, 804, 286, .6], head: [.22] },
      { hand_r: [-183, 795, 259], hand_l: [45, 763, 259], head: [.09, -.17] }),
    ...TRAVEL_BREAKS,
  ], every: [3.8, 7.6], says: SAYS, hears: HEARS, tempo: 1,
};

// ---- the villagers' own sets ---------------------------------------------------------
// Hand spots are measured on each model: they clear the belly, beard, hat and apron it has.

const villager = ({ wave = CLIPS.wave, ...o }: Partial<Omit<MoveSet, "clips">> & { wave?: Clip }): MoveSet =>
  ({ ...FOUNDER, breath: 1.7, every: [3.7, 8.1], ...o, clips: { ...CLIPS, wave } });

// Outside the tower the teachers also greet passers-by and fidget. Their
// right hands must keep hold of their props, even between conversations.
export const TEACHER = villager({
  wave: waving("arm_l", [390, 1110, 170], 2.6, .8, 1.8),
  idles: [
    // Check the clock overhead, then the way back to town.
    touch(2.75, "thinking", { head: [.06, -.18] },
      { head: [-.34, -.39, .06], body: [-.055, -.14] },
      { head: [-.05, .38], body: [.02, .13] }),
    // Trace a small arc over the sundial.
    touch(2.25, "content", { head: [.14, .22], hand_l: [158, 765, 245, .2] },
      { head: [.23, .37], hand_l: [360, 810, 328, .33], body: [.06, .1] },
      { head: [.11, .05], hand_l: [125, 741, 305, .26] }),
  ],
});

/** Swings back and forth hz times a second between a and b. */
const beat = (t: number, hz: number, a: number, b: number, f = 0.2) => sin((t - a) * tau * hz) * env(t, a, b, f);

// Bram, the innkeeper: big, slow and warm
const bram = villager({
  breath: 1.4, tempo: 0.85, shift: 1.3,
  wave: act(2.0, [
    [0, {}],
    // both arms thrown wide, then one of them waves you in
    [0.45, { arm_l: [-0.75, 0, 1.25], arm_r: [-0.75, 0, -1.25], head: [-0.16], body: [-0.1, 0, 0, 0, 0.004] }],
    [0.8, { arm_l: [-0.8, 0, 1.3], arm_r: [-0.75, 0, -1.2], head: [-0.14, 0, 0.06], body: [-0.09] }],
    [1.2, { arm_l: [-1.35, 0, 0.7], arm_r: [-0.3, 0, -0.5], head: [0.04, 0, -0.06], body: [0.04] }],
    [2.0, {}],
  ], undefined, { cancelOnMove: false, joy: [0.3, 1.2] }),
  idles: [
    // wipes his hands on the towel
    act(3.2, [
      [0, {}],
      [0.5, { hand_l: [165, 696, 324, 0.5], hand_r: [-24, 679, 330, 0.5], head: [0.2, 0.12, 0.05], body: [0.03, 0.06] }],
      [2.1, { hand_l: [165, 696, 324, 0.5], hand_r: [-24, 679, 330, 0.5], head: [0.2, 0.12, 0.05], body: [0.03, 0.06] }],
      [2.5, { hand_l: [190, 665, 312, 0.5], hand_r: [-190, 665, 312, 0.5], head: [-0.05], body: [-0.04, 0, 0, 0, 0.004] }],
      [3.2, {}],
    ], (t, P) => {
      const r = beat(t, 1.7, 0.5, 2.1, 0.3);
      P.nudge("hand_l", -22 * r, 26 * r).nudge("hand_r", 22 * r, -30 * r, 8 * r).add("body", 0, 0.03 * r).add("head", 0.02 * r);
    }),
    // a belly laugh
    act(2.6, [
      [0, {}],
      [0.3, { hand_l: [130, 670, 285, 0.6], hand_r: [-130, 670, 285, 0.6], head: [0.12], body: [0.08] }],
      [0.6, { hand_l: [120, 690, 285, 0.6], hand_r: [-120, 690, 285, 0.6], head: [-0.28, 0, 0.05], body: [-0.16, 0, 0, 0, 0.004] }],
      [1.75, { hand_l: [120, 690, 285, 0.6], hand_r: [-120, 690, 285, 0.6], head: [-0.2, 0, -0.06], body: [-0.12] }],
      [2.6, {}],
    ], (t, P) => {
      const c = beat(t, 4.6, 0.45, 2.0, 0.35), rock = beat(t, 1.9, 0.45, 2.0, 0.35);
      P.add("body", 0.03 * c + 0.03 * rock, 0, 0, 0, 0.007 * c).add("head", -0.06 * c, 0, 0.03 * rock);
      P.nudge("hand_l", 0, 10 * c, 8 * c).nudge("hand_r", 0, 10 * c, 8 * c);
    }, { mood: "laughing", joy: [0.35, 2.0] }),
    // a contented look over the square, thumbs at the belt
    act(3.6, [
      [0, {}],
      [0.55, { hand_l: [165, 641, 292, 0.7], hand_r: [-165, 641, 292, 0.7], body: [-0.08, 0, 0, 0, 0.004], head: [-0.06] }],
      [1.3, { hand_l: [165, 641, 292, 0.7], hand_r: [-165, 641, 292, 0.7], body: [-0.08, 0.12, 0.03], head: [-0.04, 0.4] }],
      [2.4, { hand_l: [165, 641, 292, 0.7], hand_r: [-165, 641, 292, 0.7], body: [-0.08, -0.12, -0.03], head: [-0.04, -0.4] }],
      [3.0, { hand_l: [165, 644, 292, 0.7], hand_r: [-165, 644, 292, 0.7], body: [-0.05], head: [0.08] }],
      [3.6, {}],
    ], undefined, { mood: "happy" }),
    // Check a cup for spots
    touch(2.4, "thinking", { head: [.12, -.2], hand_r: [-185, 809, 311] },
      { head: [-.04, -.13, -.13], hand_r: [-170, 1030, 293, .4, 0, -1.3] },
      { head: [.16, -.22], hand_r: [-204, 882, 278, .3, .5, -.32] }),
    // Call across the square
    touch(1.8, "happy", { body: [-.05, .22], head: [-.09, .31] },
      { hand_r: [-212, 1080, 298, .6], head: [-.17, .49], body: [-.12, .23] },
      { hand_r: [-302, 945, 252], head: [-.1, .23] }),
    // Shake drops from a cloth
    touch(1.55, "smug", { hand_l: [226, 762, 297], head: [.19, .22] },
      { hand_l: [319, 621, 233, .6, -.54], head: [.28, .32], body: [.09, .15] },
      { hand_l: [231, 767, 288], head: [.09, .22] }),
  ],
  says: [
    say({ arm_l: [-0.7, 0, 0.75], arm_r: [-0.7, 0, -0.75], head: [-0.08], body: [-0.06] }, 0.6),
    say({ hand_l: [120, 690, 285, 0.6], hand_r: [-120, 690, 285, 0.6], head: [-0.1], body: [-0.08] }),
    explain, open, shrug, mark, rest,
  ],
});

// Daria, the miller: neat, quick, always dusting flour off
const daria = villager({
  tempo: 1.1,
  // tips the cap
  wave: act(1.7, [
    [0, {}],
    [0.42, { hand_l: [175, 1235, 175, 0.55, 0, 0.5], head: [0.02, -0.06, 0.05], body: [-0.02] }],
    [0.72, { hand_l: [178, 1215, 200, 0.55, 0, 0.5], head: [0.24, -0.06, 0.03], body: [0.12] }],
    [1.0, { hand_l: [195, 1250, 190, 0.55, 0, 0.5], head: [-0.05, -0.04, 0.05], body: [-0.03] }],
    [1.7, {}],
  ], undefined, { cancelOnMove: false }),
  idles: [
    // claps the flour off, then brushes the apron
    act(3.0, [
      [0, {}],
      [0.4, { hand_l: [45, 760, 275, 0.45], hand_r: [-45, 760, 275, 0.45], head: [0.16], body: [0.02] }],
      [1.35, { hand_l: [45, 760, 275, 0.45], hand_r: [-45, 760, 275, 0.45], head: [0.16], body: [0.02] }],
      [1.65, { hand_l: [60, 690, 215, 0.4], hand_r: [-60, 690, 215, 0.4], head: [0.26], body: [0.06] }],
      [1.95, { hand_l: [86, 606, 264, 0.3], hand_r: [-86, 606, 264, 0.3], head: [0.3], body: [0.1] }],
      [2.2, { hand_l: [60, 670, 225, 0.4], hand_r: [-60, 670, 225, 0.4], head: [0.26], body: [0.06] }],
      [2.45, { hand_l: [86, 606, 264, 0.3], hand_r: [-86, 606, 264, 0.3], head: [0.28], body: [0.09] }],
      [3.0, {}],
    ], (t, P) => {
      // the palms slide past each other, up and down in turn
      const c = beat(t, 2.6, 0.4, 1.4, 0.15), apart = abs(c);
      P.nudge("hand_l", 26 * (1 - apart) * env(t, 0.4, 1.4, 0.15), 34 * c).nudge("hand_r", -26 * (1 - apart) * env(t, 0.4, 1.4, 0.15), -34 * c);
    }, { mood: "thinking", reaction: [1.7, "happy"] }),
    // holds up a finger to feel for the wind that turns the sails
    act(3.4, [
      [0, {}],
      [0.5, { hand_r: [-85, 960, 265, 0.5], head: [0.1, 0, -0.04] }],
      [0.75, { hand_r: [-85, 965, 260, 0.5], head: [0.12, 0, -0.04] }],
      [1.2, { hand_r: [-265, 1220, 170, 0.3], head: [-0.26, -0.3, -0.08], body: [-0.06, -0.08] }],
      [1.9, { hand_r: [-265, 1230, 170, 0.3], head: [-0.24, 0.25, 0.05], body: [-0.06, 0.05] }],
      [2.5, { hand_r: [-265, 1220, 170, 0.3], head: [-0.2, -0.1, -0.04], body: [-0.04] }],
      [3.4, {}],
    ]),
    // Gauge the flour in a palm
    touch(2.15, "thinking", { hand_l: [142, 754, 244, .2, 0, 1.2], head: [.17, .13] },
      { hand_l: [113, 920, 273, .3, 0, 1.55], head: [.16, .19, -.13] },
      { hand_l: [195, 806, 253, .2, 0, .8], head: [.25, .29] }),
    // Cough into a sleeve
    touch(1.65, "worried", { body: [-.085], head: [-.12], hand_r: [-94, 893, 265] },
      { body: [.17, 0, 0, 0, -.034], head: [.21], hand_r: [-95, 1036, 262, .6] },
      { body: [.07], head: [.05], hand_r: [-177, 870, 236] }, { shut: [.53, 1] }),
    // Follow a passing sail
    touch(2.7, "surprised", { head: [-.1, -.41], body: [-.02, -.11] },
      { head: [-.36, .07], body: [-.1, .05] },
      { head: [-.04, .55], body: [.04, .14] }),
  ],
  says: [explain, say({ hand_l: [45, 760, 275, 0.45], hand_r: [-45, 760, 275, 0.45], head: [0.04] }, 0.6), open, self, point, mark, rest],
});

// Marlo, the fisher: rod in one hand, tackle box in the other, so the body does the talking
const marlo = villager({
  breath: 1.2, tempo: 0.75, shift: 1.4, every: [3.1, 6.8],
  // the rod bobs as if the line were in the water
  idle: (t, P) => P.add("arm_r", sin(t * 1.3) * 0.035 + sin(t * 3.1) * 0.01),
  // lifts the rod in greeting, with a slow nod
  wave: act(1.9, [
    [0, {}],
    [0.45, { arm_r: [-0.55, 0, 0], head: [-0.14, 0, 0.06], body: [-0.06] }],
    [0.8, { arm_r: [-0.5, 0, 0], head: [0.2, 0, 0.04], body: [0.05] }],
    [1.15, { arm_r: [-0.5, 0, 0], head: [-0.05, 0, 0.05], body: [-0.02] }],
    [1.9, {}],
  ], undefined, { cancelOnMove: false }),
  idles: [
    // a flick of the rod, and a look along the line
    act(2.4, [
      [0, {}],
      [0.45, { arm_r: [0.2, 0, 0], head: [-0.08, -0.1], body: [-0.07, -0.12] }],
      [0.64, { arm_r: [-0.42, 0, 0], head: [0.06, -0.05], body: [0.08, 0.06] }, easeIn],
      [0.95, { arm_r: [-0.3, 0, 0], head: [0.1, -0.1], body: [0.05, 0.02] }, out],
      [1.6, { arm_r: [-0.3, 0, 0], head: [0.08, -0.12, 0.05], body: [0.03] }],
      [2.4, {}],
    ], undefined, { mood: "thinking", reaction: [1.55, "sleepy"] }),
    // reads the sky, then rolls a stiff neck
    act(3.8, [
      [0, {}],
      [0.7, { head: [-0.36, 0.3], body: [-0.1, 0.08] }],
      [1.5, { head: [-0.36, -0.25], body: [-0.1, -0.06] }],
      [2.1, { head: [0.05, -0.1, -0.24], body: [0, 0, -0.03] }],
      [2.6, { head: [0.24, 0, 0], body: [0.03] }],
      [3.1, { head: [0.04, 0.1, 0.24], body: [0, 0, 0.03] }],
      [3.8, {}],
    ], undefined, { mood: "worried" }),
    // rocks from heel to toe
    act(2.6, [
      [0, {}],
      [0.5, { body: [0.06, 0, 0, 0, 0.03], head: [-0.05] }],
      [1.0, { body: [-0.05, 0, 0, 0, -0.012], head: [0.05] }],
      [1.5, { body: [0.06, 0, 0, 0, 0.03], head: [-0.05] }],
      [2.6, {}],
    ], undefined, { mood: "sleepy" }),
    // Test the weight of the box
    touch(2.05, "thinking", { head: [.26, .41], body: [.06, .12] },
      { arm_l: [-.74, 0, .3], head: [.19, .34], body: [-.04, 0, -.08] },
      { arm_l: [-.41, 0, .21], head: [.26, .25] }),
    // A bite on the line
    touch(1.35, "surprised", { arm_r: [-.38, 0, -.03], head: [.26, -.2], body: [.09] },
      { arm_r: [-1.29, 0, -.1], head: [-.12, -.21], body: [-.13, -.12] },
      { arm_r: [-.7, 0, -.07], head: [.12, -.28], body: [.07] }),
    // Drift off and jerk awake
    touch(3.65, "sleepy", { head: [.09, 0, .12] },
      { head: [.31, .11, .18], body: [.13, 0, 0, 0, -.031] },
      { head: [-.19, -.23], body: [-.07] }, { shut: [.87, 2.39], reaction: [2.41, "surprised"] }),
  ],
  says: [
    say({ arm_r: [-0.8, 0, 0], head: [0, -0.12, 0.06], body: [0.03] }, 0.3), say({ head: [0.06, 0, 0.14], body: [0, 0, 0.03] }, 0, 1),
    say({ arm_l: [-0.6, 0, 0.2], head: [-0.08], body: [-0.04] }, 0.6), rest,
  ],
});

// Myriam, the merchant: coins, wares and an eye for a customer
const myriam = villager({
  tempo: 1.15,
  // beckons you over, palm up
  wave: act(2.0, [
    [0, {}],
    [0.4, { hand_r: [-215, 850, 330, 0.5, 0, -1.4], head: [0.05, 0, -0.12], body: [0.06, 0.08] }],
    [1.5, { hand_r: [-205, 860, 325, 0.5, 0, -1.4], head: [-0.02, 0, -0.14], body: [0.02, 0.06] }],
    [2.0, {}],
  ], (t, P) => {
    const c = 0.5 - 0.5 * Math.cos((t - 0.45) * tau * 1.7), w = env(t, 0.45, 1.5, 0.25);
    P.nudge("hand_r", 28 * c * w, 85 * c * w, -115 * c * w, -0.7 * c * w).add("head", -0.05 * c * w);
  }, { cancelOnMove: false }),
  idles: [
    // flips a coin, follows it up with the eyes and claps it onto the other hand
    act(3.0, [
      [0, {}],
      [0.45, { hand_r: [-120, 750, 290, 0.35, 0, -1.4], head: [0.22, -0.12] }],
      // weighs it
      [0.65, { hand_r: [-120, 725, 292, 0.35, 0, -1.4], head: [0.24, -0.12] }],
      [0.85, { hand_r: [-120, 755, 290, 0.35, 0, -1.4], head: [0.2, -0.12, 0.05] }],
      [1.0, { hand_r: [-120, 715, 290, 0.35, 0, -1.4], head: [0.24, -0.1, 0.05], body: [0.03] }],
      [1.12, { hand_r: [-115, 830, 290, 0.35, 0, -1.4], head: [-0.05, -0.08], body: [-0.03] }, out],
      [1.4, { hand_r: [-100, 800, 290, 0.35, 0, -1.4], hand_l: [40, 720, 285, 0.3], head: [-0.3, -0.05], body: [-0.05] }],
      [1.68, { hand_r: [-50, 830, 285, 0.45], hand_l: [40, 715, 285, 0.3], head: [0.02], body: [0] }],
      [1.78, { hand_r: [-7, 754, 285, 0.45], hand_l: [40, 705, 285, 0.3], head: [0.26], body: [0.04] }, easeIn],
      [2.2, { hand_r: [-7, 756, 290, 0.45], hand_l: [40, 710, 290, 0.3], head: [0.28, 0.04, 0.08], body: [0.04] }],
      [2.4, { hand_r: [-60, 800, 290, 0.45], hand_l: [40, 715, 290, 0.3], head: [0.2, 0.04, 0.1], body: [0.02] }],
      [3.0, {}],
    ], undefined, { mood: "thinking", reaction: [1.78, "smug"] }),
    // presents the wares with a sweep of the hand
    act(2.6, [
      [0, {}],
      [0.5, { hand_l: [-12, 795, 313, 0.4], head: [0.1, -0.1, 0.05], body: [0.02, -0.14] }],
      [1.15, { arm_l: [-0.85, 0.1, 0.85], head: [-0.06, 0.38, -0.12], body: [0.05, 0.22] }],
      [1.8, { arm_l: [-0.75, 0.1, 0.8], head: [-0.08, 0.05, -0.12], body: [0.05, 0.18] }],
      [2.6, {}],
    ], undefined, { mood: "happy" }),
    // smooths the waistcoat and squares the shoulders
    act(2.2, [
      [0, {}],
      [0.4, { hand_l: [70, 817, 302, 0.5], hand_r: [-70, 817, 302, 0.5], head: [0.24], body: [0.04] }],
      [0.9, { hand_l: [80, 640, 215, 0.5], hand_r: [-80, 640, 215, 0.5], head: [0.2], body: [0] }],
      [1.3, { arm_l: [0.05, 0, 0.3], arm_r: [0.05, 0, -0.3], head: [-0.12, 0.1], body: [-0.07, 0, 0, 0, 0.004] }],
      [2.2, {}],
    ], undefined, { mood: "smug" }),
    // Size up a customer
    touch(2.75, "thinking", { head: [.19, .32], body: [.09, .14] },
      { head: [-.11, .47, -.14], body: [-.07, .14] },
      { head: [.04, .24, .13], body: [.04] }),
    // Quote a price
    touch(1.9, "smug", { hand_l: [114, 784, 281], head: [.14] },
      { hand_l: [250, 952, 285, .42, 0, 1.42], head: [-.07, .31] },
      { hand_l: [253, 856, 268, .44, 0, 1.2], head: [.05, .24] }),
    // Show a matching pair
    touch(2.45, "happy", { hand_r: [-172, 840, 280, .5, 0, -1.4], head: [.09, -.19] },
      { hand_l: [189, 908, 277, .5, 0, 1.4], hand_r: [-172, 837, 280, .5, 0, -1.4], head: [.05, .31] },
      { hand_l: [245, 868, 274, .45, 0, 1.32], hand_r: [-232, 869, 276, .46, 0, -1.4], head: [-.08] }),
  ],
  says: [
    say({ hand_r: [-150, 800, 310, 0.45, 0, -1.4], head: [0, 0, -0.1], body: [0.04] }, 1),
    say({ hand_l: [170, 790, 300, 0.5, 0, 1.4], hand_r: [-170, 790, 300, 0.5, 0, -1.4], head: [-0.06, 0, 0.08], body: [-0.02] }, 0.6),
    self, explain, point, mark, rest,
  ],
});

// Hazel, the baker: rolling pin in the right hand, flour on everything
const hazel = villager({
  tempo: 1.15, shift: 0.9,
  wave: waving("arm_l", [385, 1110, 140], 3.4, 1),
  idles: [
    // rolls out a sheet of dough
    act(3.0, [
      [0, {}],
      [0.45, { arm_r: [-1.05, 0.2, 0], hand_l: [130, 700, 300, 0.4], body: [0.14], head: [0.2] }],
      [2.2, { arm_r: [-1.05, 0.2, 0], hand_l: [130, 700, 300, 0.4], body: [0.14], head: [0.2] }],
      [2.5, { hand_l: [130, 740, 270, 0.4], body: [-0.04], head: [-0.04] }],
      [3.0, {}],
    ], (t, P) => {
      const r = beat(t, 1.3, 0.45, 2.2, 0.25);
      P.add("arm_r", -r * 0.22).nudge("hand_l", 0, 6 * r, 55 * r).add("body", r * 0.06).add("head", -r * 0.03);
    }, { mood: "thinking", reaction: [2.15, "happy"] }),
    // pats a cloud of flour off the apron
    act(2.4, [
      [0, {}],
      [0.4, { hand_l: [70, 720, 270, 0.4], head: [0.28, 0.06], body: [0.05] }],
      [1.3, { hand_l: [90, 600, 270, 0.35], head: [0.32, 0.08], body: [0.08] }],
      [1.6, { hand_l: [150, 660, 300, 0.4], head: [0.05, 0.1, 0.06], body: [-0.02] }],
      [2.4, {}],
    ], (t, P) => P.nudge("hand_l", 0, 0, 40 * abs(beat(t, 1.8, 0.4, 1.4, 0.15)))),
    // a smell from the oven: is it done?
    act(3.0, [
      [0, {}],
      [0.5, { head: [-0.12, 0.4, 0.05], body: [-0.03, 0.12] }],
      [1.0, { head: [-0.24, 0.42, 0.1], body: [0.04, 0.14, 0, 0, 0.012] }],
      [1.7, { head: [-0.28, 0.4, 0.12], body: [0.02, 0.13, 0, 0, 0.016] }],
      [2.1, { head: [0.1, 0.1, -0.05], body: [0.02] }],
      [3.0, {}],
    ], undefined, { mood: "worried", reaction: [1.65, "happy"], shut: [0.9, 1.8] }),
    // Blow flour off one hand
    touch(1.95, "happy", { hand_l: [105, 818, 268, .5, 0, 1.1], head: [.22, .14] },
      { hand_l: [81, 971, 266, .4, 0, 1.5], head: [.15], body: [.09] },
      { hand_l: [227, 900, 286, .4, 0, 1.3], head: [.01, .35] }),
    // Check the browning crust
    touch(2.45, "worried", { head: [.14, -.36], body: [.08, -.13] },
      { head: [.24, -.15, -.14], body: [.18, -.19, 0, 0, -.052] },
      { head: [.21, .29], body: [.09, .18] }),
    // Wave the heat away
    touch(1.85, "sleepy", { hand_l: [240, 1006, 213, .45], head: [-.06] },
      { hand_l: [107, 973, 280, .55], head: [-.14, -.18] },
      { hand_l: [264, 950, 233, .5], head: [.03, -.18] }, { shut: [.66, 1.05] }),
  ],
  says: [explain, say({ hand_l: [70, 720, 270, 0.4], head: [0.12] }), open, self, mark, mark, rest],
});

// Ingrid, the smith: mallet in the right hand, few words
const ingrid = villager({
  breath: 1.3, tempo: 0.8, shift: 1.2,
  // a short, firm salute with the fist
  wave: act(1.6, [
    [0, {}],
    [0.38, { arm_l: [-1.5, 0, 0.75], head: [-0.1], body: [-0.05] }],
    [0.95, { arm_l: [-1.45, 0, 0.75], head: [0.06], body: [-0.03] }],
    [1.6, {}],
  ], (t, P) => P.add("head", 0.1 * (0.5 - 0.5 * Math.cos((t - 0.5) * tau * 1.8)) * env(t, 0.5, 1.05, 0.1)), { cancelOnMove: false }),
  idles: [
    // hefts the mallet over the open palm, weighing the next job
    act(2.8, [
      [0, {}],
      [0.4, { arm_r: [-0.85, 0.2, 0], hand_l: [-58, 737, 364, 0.39], head: [0.18, -0.12], body: [0.03] }],
      [2.0, { arm_r: [-0.85, 0.2, 0], hand_l: [-58, 737, 364, 0.39], head: [0.18, -0.12], body: [0.03] }],
      [2.8, {}],
    ], (t, P) => {
      const lift = abs(beat(t, 1.0, 0.45, 2.0, 0.12)) ** 0.8;
      P.add("arm_r", -0.33 * lift).add("head", -0.05 * lift).nudge("hand_l", 0, -8 * (1 - lift));
    }),
    // wipes the brow with the back of the hand and flicks it off
    act(2.8, [
      [0, {}],
      [0.55, { hand_l: [150, 1130, 235, 0.75, 0, 0.6], head: [0.12, 0.05, 0.05], body: [0.02] }],
      [1.1, { hand_l: [235, 1140, 170, 0.75, 0, 0.6], head: [0.04, -0.16, -0.08], body: [-0.02] }],
      [1.4, { arm_l: [-0.2, 0, 0.75], head: [-0.1], body: [-0.06, 0, 0, 0, 0.004] }],
      [1.62, { arm_l: [0.05, 0, 0.35], head: [-0.05], body: [-0.03] }],
      [2.8, {}],
    ], undefined, { mood: "sleepy", reaction: [1.26, "stern"], shut: [0.45, 1.05] }),
    // works a stiff shoulder
    act(2.6, [
      [0, {}],
      [0.5, { arm_l: [0.35, 0, 0.45], body: [0, 0.14, 0.05], head: [0.05, -0.1, 0.12] }],
      [0.95, { arm_l: [-0.6, 0, 0.7], body: [-0.04, -0.12, 0.03], head: [-0.05, 0.05, 0.1] }],
      [1.4, { arm_l: [0.35, 0, 0.5], body: [0, 0.14, 0.05], head: [0.05, -0.1, 0.12] }],
      [2.0, { arm_l: [0.05, 0, 0.12], body: [-0.05], head: [-0.05] }],
      [2.6, {}],
    ], undefined, { mood: "worried" }),
    // Feel for heat above the coals
    touch(2.35, "stern", { hand_l: [210, 791, 245], head: [.18, .18] },
      { hand_l: [273, 784, 339, .3, .25], head: [.24, .3], body: [.09, .16] },
      { hand_l: [182, 895, 262], head: [.07, .17] }),
    // Flinch from sparks
    touch(1.4, "surprised", { head: [.13, -.34], body: [.065, -.1] },
      { head: [-.14, .23], body: [-.12, .19], hand_l: [143, 1035, 272, .7] },
      { head: [.07, -.11], hand_l: [205, 851, 269] }, { shut: [.48, .8], reaction: [.9, "stern"] }),
    // Inspect a callus
    touch(2.55, "thinking", { hand_l: [135, 769, 267], head: [.21, .2] },
      { hand_l: [106, 941, 273, .3, 0, 1.4], head: [.14, .16, .15] },
      { hand_l: [183, 894, 260, .36, .1, .27], head: [.12, .24] }),
  ],
  says: [mark, say({ arm_l: [-1.1, -0.2, 0.25], head: [0.05], body: [0.03] }, 1), say({ head: [0.06, 0, 0.05] }, 0, 1), shrug, rest],
});

// Otto, the librarian: stooped, spectacled, his mind on the page
const otto = villager({
  breath: 1.5, tempo: 0.9, shift: 0.7,
  // looks up, hand on the chest, a small bow
  wave: act(2.0, [
    [0, {}],
    [0.45, { hand_r: [40, 860, 200, 0.4], head: [-0.16, 0, 0.05], body: [-0.05] }],
    [0.95, { hand_r: [40, 860, 200, 0.4], head: [0.16], body: [0.2] }],
    [1.35, { hand_r: [35, 860, 205, 0.4], head: [-0.1], body: [0] }],
    [2.0, {}],
  ], undefined, { cancelOnMove: false }),
  idles: [
    // pushes the spectacles up
    act(2.0, [
      [0, {}],
      [0.45, { hand_r: [-87, 1128, 352, 0.45], head: [0.14] }],
      [0.68, { hand_r: [-89, 1170, 319, 0.45], head: [-0.06] }, out],
      [1.0, { hand_r: [-89, 1170, 323, 0.45], head: [-0.05, 0.05] }],
      [2.0, {}],
    ]),
    // reads down a page held in the left hand, turns it, loses the place
    act(4.4, [
      [0, {}],
      [0.55, { hand_l: [75, 790, 300, 0.3, 0, 1.4], hand_r: [-30, 830, 290, 0.35], head: [0.24, 0.05], body: [0.03] }],
      [1.4, { hand_l: [75, 790, 300, 0.3, 0, 1.4], hand_r: [-20, 760, 300, 0.35], head: [0.32, 0.08], body: [0.04] }],
      [1.75, { hand_l: [75, 790, 300, 0.3, 0, 1.4], hand_r: [-90, 800, 310, 0.35], head: [0.28, -0.06], body: [0.04] }],
      [2.05, { hand_l: [75, 785, 300, 0.3, 0, 1.4], hand_r: [85, 835, 295, 0.35], head: [0.26, 0.1], body: [0.03] }],
      [2.5, { hand_l: [75, 790, 300, 0.3, 0, 1.4], hand_r: [-25, 830, 290, 0.35], head: [0.26, 0.04], body: [0.03] }],
      [3.2, { hand_l: [75, 790, 300, 0.3, 0, 1.4], hand_r: [-20, 780, 300, 0.35], head: [0.3, 0.02, 0.1], body: [0.04] }],
      [3.6, { hand_l: [80, 770, 290, 0.3, 0, 1.2], hand_r: [-60, 780, 280, 0.35], head: [-0.12, 0.05, 0.12], body: [-0.02] }],
      [4.4, {}],
    ], undefined, { mood: "thinking", reaction: [2.8, "worried"] }),
    // strokes the chin over a hard thought
    act(3.4, [
      [0, {}],
      [0.55, { hand_r: [-20, 1040, 265, 0.35], hand_l: [15, 773, 289, 0.3], head: [0.1, 0.12, 0.08] }],
      [2.6, { hand_r: [-20, 1040, 265, 0.35], hand_l: [15, 773, 289, 0.3], head: [-0.06, -0.2, -0.05] }],
      [3.4, {}],
    ], (t, P) => P.nudge("hand_r", 0, -18 * beat(t, 0.9, 0.6, 2.6, 0.3))),
    // Trace a line in the air
    touch(2.15, "thinking", { hand_r: [-203, 905, 283], head: [.1, -.24] },
      { hand_r: [-87, 924, 309], head: [.06, -.05] },
      { hand_r: [80, 905, 292, .6], head: [.08, .28], body: [.03, .19] }),
    // Suppress a yawn
    touch(3.2, "sleepy", { head: [-.07], hand_r: [-148, 919, 249] },
      { head: [-.22], body: [-.092], hand_r: [-68, 1035, 271, .4] },
      { head: [.14], body: [.13], hand_r: [-98, 937, 271] }, { shut: [.89, 2.25], yawn: true }),
    // Remember the missing word
    touch(1.8, "surprised", { head: [.22, .28], body: [.1] },
      { head: [-.15, -.17], body: [-.07], hand_l: [267, 1135, 210, .44] },
      { head: [.07], hand_l: [212, 964, 249] }),
  ],
  says: [
    // one finger up: a footnote
    say({ hand_r: [-215, 1050, 260, 0.3], head: [-0.04, 0, -0.06], body: [0.03] }, 1),
    say({ hand_r: [-20, 1040, 265, 0.35], head: [0.08, 0.1, 0.06] }), explain, self, shrug, mark, rest,
  ],
});

// Luciana, the herbalist: soft and unhurried
const luciana = villager({
  breath: 1.3, tempo: 0.8, shift: 1.2,
  idle: (t, P) => P.add("body", 0, 0, sin(t * 0.6) * 0.025).add("head", 0, 0, sin(t * 0.6 - 0.7) * 0.03),
  // palms together, a slow bow
  wave: act(2.2, [
    [0, {}],
    [0.55, { hand_l: [58, 800, 329, 0.7, 0, 0, -1.15], hand_r: [-58, 800, 329, 0.7, 0, 0, 1.15], head: [-0.04] }],
    [1.05, { hand_l: [58, 805, 329, 0.7, 0, 0, -1.15], hand_r: [-58, 805, 329, 0.7, 0, 0, 1.15], head: [0.2], body: [0.16] }],
    [1.5, { hand_l: [58, 800, 329, 0.7, 0, 0, -1.15], hand_r: [-58, 800, 329, 0.7, 0, 0, 1.15], head: [-0.06, 0, 0.08], body: [0] }],
    [2.2, {}],
  ], undefined, { cancelOnMove: false, shut: [0.75, 1.35] }),
  idles: [
    // smells a sprig and lets the breath out
    act(3.6, [
      [0, {}],
      [0.6, { hand_r: [-55, 800, 280, 0.4], head: [0.22, -0.05] }],
      [1.2, { hand_r: [-30, 885, 275, 0.45], head: [0.2, 0, 0.06], body: [0.05] }],
      [1.95, { hand_r: [-30, 885, 275, 0.45], head: [-0.06, 0, 0.1], body: [-0.05, 0, 0, 0, 0.008] }],
      [2.6, { hand_r: [-90, 780, 285, 0.4], head: [0.04, 0, 0.04], body: [0.03, 0, 0, 0, -0.008] }],
      [3.6, {}],
    ], undefined, { mood: "happy", shut: [1.1, 2.3] }),
    // counts the vials on the belt
    act(3.0, [
      [0, {}],
      [0.45, { hand_l: [150, 600, 215, 0.4], head: [0.3, 0.24, -0.06], body: [0.05, 0.1] }],
      [2.1, { hand_l: [60, 590, 235, 0.4], head: [0.32, 0.08, -0.03], body: [0.05, 0.04] }],
      [2.4, { hand_l: [75, 620, 240, 0.4], head: [0, 0.02, 0.05], body: [0] }],
      [3.0, {}],
    ], (t, P) => P.nudge("hand_l", 0, 16 * abs(beat(t, 1.1, 0.5, 2.1, 0.2)), 10 * abs(beat(t, 1.1, 0.5, 2.1, 0.2)))),
    // scatters a pinch of seed
    act(3.0, [
      [0, {}],
      [0.45, { hand_r: [-60, 700, 255, 0.4], hand_l: [40, 690, 260, 0.3], head: [0.24], body: [0.03] }],
      [0.95, { hand_r: [-330, 760, 220, 0.3], hand_l: [40, 690, 260, 0.3], head: [0.12, -0.35], body: [0.02, -0.16] }],
      [1.45, { hand_r: [-60, 700, 255, 0.4], hand_l: [40, 690, 260, 0.3], head: [0.22, -0.02], body: [0.03] }],
      [1.95, { hand_r: [-250, 780, 320, 0.3], hand_l: [40, 690, 260, 0.3], head: [0.12, -0.12], body: [0.02, 0.05] }],
      [3.0, {}],
    ], undefined, { mood: "thinking", reaction: [1.3, "happy"] }),
    // Release a drifting seed
    touch(2.8, "happy", { hand_l: [128, 837, 244, .4, 0, 1.3], head: [.2, .18] },
      { hand_l: [105, 996, 255, .45, 0, 1.5], head: [.105, .12] },
      { hand_l: [270, 984, 267, .36, 0, 1.2], head: [-.21, .51], body: [-.04, .16] }),
    // Listen for birds
    touch(2.45, "thinking", { head: [-.07, -.38, .13] },
      { head: [-.24, -.51, .2], body: [-.06, -.12] },
      { head: [-.06, .28], body: [.025, .12] }),
    // Cradle a tender shoot
    touch(2.15, "worried", { hand_l: [135, 775, 254], hand_r: [-135, 776, 261], head: [.19] },
      { hand_l: [67, 849, 281], hand_r: [-66, 851, 278], head: [.12], body: [.06] },
      { hand_l: [77, 787, 268], hand_r: [-81, 789, 273], head: [.23, 0, -.12] }),
  ],
  says: [
    say({ hand_l: [130, 760, 300, 0.4, 0, 1.4], hand_r: [-130, 760, 300, 0.4, 0, -1.4], head: [0, 0, 0.08] }, 0.4),
    say({ hand_l: [40, 800, 291, 0.7, 0, 0, -1.15], hand_r: [-40, 800, 291, 0.7, 0, 0, 1.15], head: [0.06, 0, -0.08] }), self, explain, rest,
  ],
});

// Thistle, the mayor: round, proud, a cane in the right hand
const thistle = villager({
  breath: 1.4, tempo: 0.85, shift: 0.8,
  // a grand sweep of the arm and a bow as deep as the belly allows
  wave: act(2.2, [
    [0, {}],
    [0.45, { hand_l: [70, 830, 265, 0.5], head: [-0.12], body: [-0.08] }],
    [0.95, { arm_l: [-0.7, 0, 1.15], head: [0.08], body: [0.18, 0.06] }],
    [1.35, { arm_l: [-0.6, 0, 1.1], head: [0.1], body: [0.2, 0.06] }],
    [2.2, {}],
  ], undefined, { cancelOnMove: false }),
  idles: [
    // puffs the chest out and raps the cane twice
    act(2.6, [
      [0, {}],
      [0.45, { body: [-0.1, 0, 0, 0, 0.006], head: [-0.12] }],
      [0.8, { body: [-0.1, 0, 0, 0, 0.006], head: [-0.12], arm_r: [-0.32] }],
      [0.92, { body: [-0.09, 0, 0, 0, 0.002], head: [-0.09], arm_r: [0.02] }, easeIn],
      [1.2, { body: [-0.09, 0, 0, 0, 0.004], head: [-0.12], arm_r: [-0.3] }],
      [1.32, { body: [-0.08], head: [-0.08], arm_r: [0.02] }, easeIn],
      [1.8, { body: [-0.07], head: [-0.1, 0.12] }],
      [2.6, {}],
    ], undefined, { mood: "stern" }),
    // consults the pocket watch
    act(3.2, [
      [0, {}],
      [0.45, { hand_l: [140, 650, 270, 0.5], head: [0.2, 0.1] }],
      [0.95, { hand_l: [130, 790, 320, 0.45, 0, 1.2], head: [0.24, 0.16], body: [-0.02] }],
      [1.9, { hand_l: [130, 795, 320, 0.45, 0, 1.2], head: [0.26, 0.16, 0.05], body: [-0.02] }],
      [2.2, { hand_l: [130, 780, 315, 0.45, 0, 1.2], head: [-0.1, 0, 0.05], body: [-0.05] }],
      [2.55, { hand_l: [150, 650, 270, 0.5], head: [-0.02], body: [-0.03] }],
      [3.2, {}],
    ], undefined, { mood: "thinking", reaction: [1.46, "worried"] }),
    // surveys the village, a hand on the belly
    act(3.6, [
      [0, {}],
      [0.55, { hand_l: [90, 700, 265, 0.5], body: [-0.08], head: [-0.06] }],
      [1.3, { hand_l: [90, 700, 265, 0.5], body: [-0.08, 0.12], head: [-0.08, 0.45] }],
      [2.4, { hand_l: [90, 700, 265, 0.5], body: [-0.08, -0.12], head: [-0.08, -0.45] }],
      [3.6, {}],
    ], (t, P) => P.nudge("hand_l", 0, 12 * beat(t, 1.4, 0.6, 2.6, 0.3)), { mood: "happy" }),
    // Acknowledge a procession
    touch(2.3, "happy", { head: [-.06, .4], body: [-.07, .15] },
      { head: [.24, .35], body: [.14, .12] },
      { head: [-.08, -.16], body: [-.02, -.13] }),
    // Give the floor to a neighbour
    touch(2.65, "smug", { hand_l: [160, 759, 320], head: [.12] },
      { hand_l: [323, 896, 328, .43, 0, 1.32], head: [-.09, .45], body: [-.06, .15] },
      { arm_l: [-.64, 0, .72], head: [.1, .35] }),
    // Check a noisy corner
    touch(1.95, "stern", { head: [.07, -.5] },
      { head: [.12, -.58, -.13], body: [.09, -.24] },
      { head: [-.05, -.36], body: [-.055, -.11] }),
  ],
  says: [
    say({ arm_l: [-0.9, 0, 0.95], head: [-0.1, 0.1], body: [-0.07, 0.06] }, 0.6),
    say({ hand_l: [70, 830, 265, 0.5], head: [-0.08], body: [-0.07] }), explain, point, mark, rest,
  ],
});

// Emil, the tinker: never still
const emil = villager({
  breath: 2.4, tempo: 1.4, shift: 0.6, every: [2.5, 5.6],
  idle: (t, P) => P.add("body", 0, 0, 0, 0, -0.008 * (0.5 - 0.5 * Math.cos(t * 5.2))).add("head", 0, 0, 0.025 * sin(t * 2.6)),
  // both hands at once, with a bounce
  wave: act(1.6, [
    [0, {}],
    [0.3, { hand_l: [325, 1130, 170, 0.3], hand_r: [-325, 1130, 170, 0.3], head: [-0.12], body: [-0.05, 0, 0, 0, 0.004] }],
    [1.2, { hand_l: [325, 1130, 170, 0.3], hand_r: [-325, 1130, 170, 0.3], head: [-0.1], body: [-0.04] }],
    [1.6, {}],
  ], (t, P) => {
    const s = beat(t, 3.6, 0.28, 1.25, 0.15);
    P.nudge("hand_l", 50 * s, 0, 0, 0, 0, -0.3 * s).nudge("hand_r", 50 * s, 0, 0, 0, 0, -0.3 * s);
    P.add("body", 0, 0, 0.05 * s, 0, -0.02 * abs(s)).add("head", 0, 0, -0.06 * s);
  }, { cancelOnMove: false }),
  idles: [
    // fiddles with a gadget, holds it up to the light, back to work
    act(4.0, [
      [0, {}],
      [0.35, { hand_l: [48, 790, 285, 0.45], hand_r: [-48, 790, 285, 0.45], head: [0.26], body: [0.05] }],
      [1.7, { hand_l: [48, 790, 285, 0.45], hand_r: [-48, 790, 285, 0.45], head: [0.26, 0, 0.12], body: [0.05] }],
      [2.05, { hand_l: [120, 730, 260, 0.45], hand_r: [-130, 1060, 330, 0.4], head: [-0.16, -0.12, -0.1], body: [-0.05] }],
      [2.6, { hand_l: [120, 730, 260, 0.45], hand_r: [-130, 1070, 330, 0.4], head: [-0.18, -0.12, 0.12], body: [-0.05] }],
      [2.9, { hand_l: [48, 790, 285, 0.45], hand_r: [-48, 790, 285, 0.45], head: [0.26], body: [0.05] }],
      [3.5, { hand_l: [48, 790, 285, 0.45], hand_r: [-48, 790, 285, 0.45], head: [0.26, 0, -0.1], body: [0.05] }],
      [4.0, {}],
    ], (t, P) => {
      const w = env(t, 0.35, 1.8, 0.2) + env(t, 2.85, 3.6, 0.15);
      const a = sin(t * 15) * w, b = sin(t * 11 + 1) * w;
      P.nudge("hand_l", 5 * a, 12 * b, 6 * a, 0, 0.3 * a).nudge("hand_r", -5 * b, 12 * a, 6 * b, 0, 0.35 * b).add("head", 0.02 * a, 0, 0.02 * b);
    }),
    // an idea! a finger shoots up
    act(2.0, [
      [0, {}],
      [0.4, { hand_r: [-40, 1010, 265, 0.4], head: [0.16, 0.1, 0.1], body: [0.04] }],
      [0.85, { hand_r: [-40, 1010, 265, 0.4], head: [0.16, -0.05, -0.05], body: [0.04, 0, 0, 0, -0.015] }],
      [1.05, { hand_r: [-250, 1200, 190, 0.25], head: [-0.2], body: [-0.06, 0, 0, 0, 0.03] }],
      [1.5, { hand_r: [-250, 1185, 190, 0.25], head: [-0.14, 0, 0.06], body: [-0.04] }],
      [2.0, {}],
    ], undefined, { mood: "surprised", reaction: [.94, "happy"], joy: [1.0, 1.6] }),
    // drums on both thighs
    act(1.8, [
      [0, {}],
      [0.3, { arm_l: [-0.35, 0, 0.1], arm_r: [-0.35, 0, -0.1], head: [0.05, 0.12] }],
      [1.3, { arm_l: [-0.35, 0, 0.1], arm_r: [-0.35, 0, -0.1], head: [0.05, -0.12] }],
      [1.8, {}],
    ], (t, P) => {
      const s = beat(t, 3.2, 0.3, 1.35, 0.15);
      P.add("arm_l", -0.2 * s).add("arm_r", 0.2 * s).add("head", 0.05 * abs(s)).add("body", 0, 0.03 * s);
    }, { mood: "happy" }),
    // Sight along a tiny screw
    touch(1.95, "thinking", { hand_r: [-183, 798, 246], head: [.19, -.17] },
      { hand_r: [-96, 1032, 273, .46], head: [-.09, -.11, .18] },
      { hand_r: [-165, 935, 263, .4, 0, -.75], head: [.1, -.21] }),
    // Startled by the ticking
    touch(1.4, "surprised", { head: [.16, .27] },
      { head: [-.18, -.4], body: [-.12, -.23], arm_l: [-.34, 0, .71] },
      { head: [.1, -.26], body: [.12, -.18, 0, 0, -.032] }),
    // Wind a key
    touch(2.2, "smug", { hand_l: [138, 835, 277], hand_r: [-78, 856, 260], head: [.15] },
      { hand_l: [85, 842, 298, .4, 0, 1.18], hand_r: [-69, 853, 264], head: [.12, .12] },
      { hand_l: [162, 835, 261, .4, 0, -.69], hand_r: [-82, 857, 265], head: [.17, -.05] }),
  ],
  says: [
    say({ hand_l: [130, 830, 310, 0.45], hand_r: [-130, 830, 310, 0.45], head: [0.04], body: [0.04] }, 1),
    say({ hand_r: [-240, 1120, 220, 0.25], head: [-0.08], body: [-0.03] }, 1), explain, open, point, mark, shrug,
  ],
});

// Rook, the captain: always on watch
const rook = villager({
  breath: 1.4, tempo: 0.9, shift: 0.35, every: [3.7, 7.4],
  // the salute: up sharply, held, down smartly
  wave: act(1.9, [
    [0, {}],
    [0.12, { body: [-0.02], head: [0.02] }],
    [0.5, { hand_r: [-185, 1160, 215, 0.85, 0, 0.5], arm_l: [0.06, 0, 0.02], head: [-0.05], body: [-0.05, 0, 0, 0, 0.003] }],
    [1.3, { hand_r: [-185, 1160, 215, 0.85, 0, 0.5], arm_l: [0.06, 0, 0.02], head: [-0.04], body: [-0.05, 0, 0, 0, 0.003] }],
    [1.9, {}],
  ], undefined, { cancelOnMove: false, fadeOut: 0.25 }),
  idles: [
    // scans the horizon from under a hand
    act(4.2, [
      [0, {}],
      [0.5, { hand_l: [130, 1222, 250, 0.85, 0, -0.5], head: [-0.02, 0.1], body: [0.03] }],
      [1.3, { hand_l: [130, 1222, 250, 0.85, 0, -0.5], head: [-0.03, 0.35], body: [0.03, 0.25] }],
      [1.7, { hand_l: [130, 1222, 250, 0.85, 0, -0.5], head: [-0.03, 0.35], body: [0.03, 0.27] }],
      [2.9, { hand_l: [130, 1222, 250, 0.85, 0, -0.5], head: [-0.03, -0.35], body: [0.03, -0.27] }],
      [3.4, { hand_l: [130, 1222, 250, 0.85, 0, -0.5], head: [0, -0.3], body: [0.02, -0.2] }],
      [4.2, {}],
    ], undefined, { mood: "stern" }),
    // stands at ease: hands behind the back, up on the toes and down
    act(4.0, [
      [0, {}],
      [0.55, { hand_l: [141, 647, -244, 0.7], hand_r: [-141, 632, -248, 0.7], head: [-0.06], body: [-0.05], leg_l: [0, 0.15, 0.06], leg_r: [0, -0.15, -0.06] }],
      [1.5, { hand_l: [141, 647, -244, 0.7], hand_r: [-141, 632, -248, 0.7], head: [-0.06, 0.25], body: [-0.05], leg_l: [0, 0.15, 0.06], leg_r: [0, -0.15, -0.06] }],
      [1.9, { hand_l: [141, 647, -244, 0.7], hand_r: [-141, 632, -248, 0.7], head: [-0.06, 0.1], body: [-0.04, 0, 0, 0, 0.034], leg_l: [0, 0.15, 0.06], leg_r: [0, -0.15, -0.06] }],
      [2.3, { hand_l: [141, 647, -244, 0.7], hand_r: [-141, 632, -248, 0.7], head: [-0.04, -0.1], body: [-0.05], leg_l: [0, 0.15, 0.06], leg_r: [0, -0.15, -0.06] }],
      [3.2, { hand_l: [141, 647, -244, 0.7], hand_r: [-141, 632, -248, 0.7], head: [-0.06, -0.25], body: [-0.05], leg_l: [0, 0.15, 0.06], leg_r: [0, -0.15, -0.06] }],
      [4.0, {}],
    ], undefined, { mood: "neutral" }),
    // tugs the coat straight and squares up
    act(2.0, [
      [0, {}],
      [0.4, { hand_l: [88, 712, 280, 0.6], hand_r: [-88, 712, 280, 0.6], head: [0.16], body: [0.02] }],
      [0.65, { hand_l: [92, 670, 275, 0.6], hand_r: [-92, 670, 275, 0.6], head: [0.02], body: [-0.06, 0, 0, 0, 0.003] }, out],
      [1.0, { hand_l: [92, 670, 275, 0.6], hand_r: [-92, 670, 275, 0.6], head: [-0.06, 0.1], body: [-0.06, 0, 0, 0, 0.003] }],
      [2.0, {}],
    ], undefined, { mood: "stern" }),
    // Listen over one shoulder
    touch(2.35, "stern", { head: [-.05, .44], body: [0, .12] },
      { head: [.04, .57, -.08], body: [.05, .33] },
      { head: [.02, .32], body: [0, .18] }),
    // Signal a halt
    touch(1.8, "worried", { head: [.06, -.25], hand_r: [-252, 838, 284] },
      { hand_r: [-255, 1028, 360, .4, -.8], head: [-.04, -.37], body: [0, -.19] },
      { hand_r: [-240, 1003, 335, .4, -.72], head: [.08, -.17] }),
    // Test the shoulder plate
    touch(2.05, "thinking", { hand_r: [-205, 806, 289], head: [.19, -.22] },
      { hand_r: [-211, 943, 249, .9], head: [.15, -.25, .12] },
      { hand_r: [-239, 912, 272, .4], head: [.06, -.09], body: [-.05, .13] }),
  ],
  says: [
    // one flat hand chops out the orders
    say({ hand_r: [-120, 790, 330, 0.3], head: [0.02], body: [0.03] }, 1),
    say({ hand_l: [141, 647, -244, 0.7], hand_r: [-141, 632, -248, 0.7], head: [-0.05], body: [-0.05] }), point, mark, nod, rest,
  ],
});

// Chuck, the lord: stiff, a book under the left arm, nothing impresses him
const chuck = villager({
  breath: 1.2, tempo: 0.75, shift: 0.3,
  // barely a wave: two flicks of the fingers and the chin goes up
  wave: act(1.9, [
    [0, {}],
    [0.5, { hand_r: [-255, 1000, 250, 0.35], head: [-0.14, 0.12, 0.05], body: [-0.05, 0.05] }],
    [1.3, { hand_r: [-255, 1005, 250, 0.35], head: [-0.16, 0.14, 0.05], body: [-0.05, 0.05] }],
    [1.9, {}],
  ], (t, P) => {
    const s = beat(t, 2.6, 0.5, 1.3, 0.2);
    P.nudge("hand_r", -14 * s, 0, 0, 0.35 * s, 0, 0.25 * s);
  }, { cancelOnMove: false }),
  idles: [
    // twirls the moustache
    act(2.8, [
      [0, {}],
      [0.55, { hand_r: [-85, 1090, 245, 0.5], head: [-0.1, -0.08, 0.06], body: [-0.03] }],
      [1.9, { hand_r: [-95, 1100, 240, 0.5], head: [-0.14, -0.12, 0.08], body: [-0.04] }],
      [2.8, {}],
    ], (t, P) => {
      const w = env(t, 0.55, 1.9, 0.25);
      P.nudge("hand_r", -9 * sin(t * 13) * w, 9 * Math.cos(t * 13) * w, 0, 0, 0.3 * sin(t * 13) * w);
    }, { mood: "smug" }),
    // flicks lint off the lapel, then judges the result
    act(3.0, [
      [0, {}],
      [0.45, { hand_r: [70, 840, 215, 0.45], head: [0.24, 0.16, 0.04] }],
      [0.85, { hand_r: [70, 835, 215, 0.45], head: [0.26, 0.16, 0.04] }],
      [1.0, { hand_r: [-60, 850, 290, 0.45], head: [0.18, 0.1, 0.04] }, out],
      [1.4, { hand_r: [60, 800, 220, 0.45], head: [0.26, 0.16, 0.04] }],
      [1.55, { hand_r: [-70, 820, 290, 0.45], head: [0.16, 0.08, 0.04] }, out],
      [2.1, { head: [-0.14, -0.1, 0.05], body: [-0.05] }],
      [3.0, {}],
    ], undefined, { mood: "stern", reaction: [2, "smug"] }),
    // looks down the nose at the village, sighs
    act(3.4, [
      [0, {}],
      [0.8, { head: [-0.18, 0.4, 0.04], body: [-0.05, 0.06] }],
      [1.7, { head: [-0.18, -0.35, 0.04], body: [-0.06, -0.06, 0, 0, 0.008] }],
      [2.2, { head: [0.12, -0.12, 0.08], body: [0.05, 0, 0, 0, -0.012] }],
      [3.4, {}],
    ], undefined, { mood: "smug", reaction: [1.85, "sad"], shut: [1.9, 2.5] }),
    // Dismiss an objection
    touch(1.85, "smug", { hand_r: [-181, 951, 249, .6], head: [-.11, .16] },
      { hand_r: [-336, 967, 220, .56, .1, -1], head: [-.14, .33], body: [-.05, .17] },
      { arm_r: [-.25, 0, -.58], head: [.02, .27] }),
    // Size up an unpaid debt
    touch(2.5, "stern", { head: [.22, .37], body: [.06, .14] },
      { head: [.26, .44, -.08], body: [.12, .14] },
      { head: [-.13, -.17], body: [-.08, -.11] }),
    // Turn up the nose
    touch(2.15, "smug", { head: [.04, -.3] },
      { head: [-.24, -.29, .075], body: [-.1, -.21] },
      { head: [-.16, .05], body: [-.06] }, { shut: [.81, 1.22] }),
  ],
  says: [
    say({ hand_r: [-230, 960, 290, 0.35, 0, -1], head: [-0.12, 0.08], body: [-0.04] }, 0.4),
    say({ hand_r: [-85, 1090, 245, 0.5], head: [-0.1, -0.08, 0.05] }), mark, say({ head: [-0.12, 0.2, 0.08], body: [-0.04] }), rest,
  ],
});

// Asha, the orchard keeper: easy-going, always reaching for the next branch
const asha = villager({
  breath: 1.6, shift: 1.4,
  wave: waving("arm_r", [387, 1150, 168], 2.2, 1.35, 1.9),
  idles: [
    // picks an apple, polishes it on the shirt and looks it over
    act(4.4, [
      [0, {}],
      [0.6, { hand_r: [-235, 1235, 215, 0.3], head: [-0.3, -0.12, 0.05], body: [-0.05, 0, 0, 0, 0.03] }],
      [0.95, { hand_r: [-235, 1245, 215, 0.3, 0, -0.8], head: [-0.32, -0.12, 0.05], body: [-0.05, 0, 0.03, 0, 0.034] }],
      [1.15, { hand_r: [-225, 1140, 250, 0.35], head: [-0.15, -0.1], body: [0.02, 0, 0, 0, -0.006] }],
      [1.6, { hand_r: [-44, 826, 248, 0.5], head: [0.24, 0.05], body: [0.02] }],
      [2.5, { hand_r: [-44, 826, 248, 0.5], head: [0.24, 0.05], body: [0.02] }],
      [2.95, { hand_r: [-110, 900, 320, 0.35, 0, -0.8], head: [0.08, -0.1, 0.1], body: [-0.03] }],
      [3.5, { hand_r: [-110, 905, 320, 0.35, 0, -1.3], head: [0.08, -0.1, -0.08], body: [-0.03] }],
      [4.4, {}],
    ], (t, P) => {
      const r = beat(t, 2.4, 1.6, 2.5, 0.2);
      P.nudge("hand_r", 24 * r, 20 * r);
    }, { mood: "thinking", reaction: [3.12, "happy"] }),
    // wipes the brow with a forearm and looks up at the sun
    act(3.0, [
      [0, {}],
      [0.55, { hand_l: [80, 1190, 230, 0.75], head: [0.1, 0.06, 0.05], body: [0.02] }],
      [1.05, { hand_l: [215, 1195, 160, 0.75], head: [-0.02, -0.18, -0.06] }],
      [1.45, { arm_l: [-0.2, 0, 0.5], head: [-0.3, 0.1], body: [-0.06, 0, 0, 0, 0.004] }],
      [2.1, { head: [-0.24, 0.14], body: [-0.04] }],
      [3.0, {}],
    ], undefined, { mood: "sleepy", reaction: [1.2, "happy"], shut: [0.5, 1.0] }),
    // hitches the bedroll up on the back
    act(2.2, [
      [0, {}],
      [0.45, { hand_l: [105, 850, 185, 0.5], hand_r: [-105, 850, 185, 0.5], head: [0.08], body: [0.08, 0, 0, 0, -0.03] }],
      [0.7, { hand_l: [105, 880, 185, 0.5], hand_r: [-105, 880, 185, 0.5], head: [-0.08], body: [-0.04, 0, 0, 0, 0.012] }, out],
      [1.1, { hand_l: [105, 855, 185, 0.5], hand_r: [-105, 855, 185, 0.5], head: [0, 0, 0.06], body: [0] }],
      [2.2, {}],
    ]),
    // Measure a sapling
    touch(2.5, "thinking", { hand_l: [271, 703, 225], head: [.23, .35], body: [.09, .17] },
      { hand_l: [281, 993, 243], head: [-.03, .35] },
      { hand_l: [195, 1192, 223], head: [-.26, .22], body: [-.04] }),
    // Shake off a beetle
    touch(1.55, "surprised", { hand_r: [-191, 855, 239], head: [.18, -.29] },
      { hand_r: [-356, 737, 214, .65, .64], head: [.14, -.44], body: [-.065, .09] },
      { hand_r: [-236, 841, 221, .4, -.44], head: [.24, -.24] }),
    // Catch the scent of blossom
    touch(2.85, "happy", { head: [-.14, .33], body: [-.045, .09] },
      { head: [-.27, .21, -.12], body: [-.093], hand_l: [113, 827, 243] },
      { head: [.05, -.14], body: [.06], hand_l: [192, 743, 251] }, { shut: [.86, 1.94] }),
  ],
  says: [explain, say({ hand_r: [-150, 880, 310, 0.35, 0, -1.2], head: [0.03, -0.1], body: [0.02] }, 0.6), open, point, self, shrug, mark, rest],
});

/** Which set a character uses, by model id. Anyone not listed moves like the founder. */
export const MOVES: Record<string, MoveSet> = {
  player: FOUNDER,
  innkeeper: bram,
  miller: daria,
  fisher: marlo,
  merchant: myriam,
  baker: hazel,
  smith: ingrid,
  librarian: otto,
  herbalist: luciana,
  mayor: thistle,
  tinker: emil,
  captain: rook,
  lord_vane: chuck,
  orchard_keeper: asha,
};
