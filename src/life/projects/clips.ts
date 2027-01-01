import { MathUtils, Vector3 } from "three";
import { ease, registerClip, type Animator, type Clip, type HandName, type Pose } from "../../game/anim.ts";
import { EYEPIECE, SEAT, SWING } from "./sculpt.ts";

// How people use the projects. Each clip holds until they leave, and runs off one clock
// so the ring, the crumbs and the draughts piece can keep time with the hand.
export const beat = { now: 0, swing: 0, pieces: [new Vector3(), new Vector3()] };
const { env, bump } = ease;
const { sin, cos, PI } = Math, { lerp } = MathUtils;
export const cycle = (seconds: number, offset = 0) => (beat.now + offset) % seconds;

export const THROW = { every: 4.2, release: 2.02, land: 2.62 };
export const CRUMBS = { every: 3.6, release: 1.62, land: 2.05 };
export const MOVE = { every: 9, lift: 1.25, land: 1.95 };
export const TAP = { every: 5.2, touch: 1.5 };
/** Palms on the open book, in millimetres from its spine. */
export const READ = { palm: 74, every: 6.4, turn: 2.4, turned: 3.05 };

/** Palm position in millimetres on the founder's frame, elbow lift, wrist twist. */
function hand(P: Pose, p: HandName, x: number, y: number, z: number, elbow = .15, twist = 0) {
  P.v[p].set([x, y, z, elbow, 0, twist, 0, 1]);
}
/** Lower the hips onto a seat, with the knees bent over its edge and both boots down. */
function seated(P: Pose, a: Animator, seat: number, reach = .29, dy = 0, dz = 0) {
  const s = a.size;
  P.add("body", 0, 0, 0, 0, seat + .085 * s - .535 * s + dy, dz);
  P.v.leg_l.set([0, .13, 1, .012, dy, reach * s + dz]);
  P.v.leg_r.set([0, -.13, 1, -.012, dy, reach * s + dz]);
}
const at = new Vector3();
const legs = ["leg_l", "leg_r"] as const, hands = ["hand_l", "hand_r"] as const, arms = ["arm_l", "arm_r"] as const;
const sitting: Omit<Clip, "pose"> = { dur: Infinity, parts: ["body", ...arms, ...hands, ...legs], footwork: true, fadeIn: .5, fadeOut: .45 };
const standing: Omit<Clip, "pose"> = { dur: Infinity, parts: ["body", ...arms, ...hands], fadeIn: .4, fadeOut: .4 };

registerClip("project_sit", {
  ...sitting,
  pose(t, P, a) {
    seated(P, a, SEAT);
    P.add("body", .03 + .018 * sin(t * 1.6), .05 * sin(t * .43));
    hand(P, "hand_l", 96, 588 + 4 * sin(t * 1.6), 232);
    hand(P, "hand_r", -96, 588 + 4 * sin(t * 1.6), 232);
  },
});
registerClip("project_play", {
  ...sitting,
  pose(t, P, a) {
    const i = a.root.position.x < 6.2 ? 0 : 1, k = env(cycle(MOVE.every, i * MOVE.every / 2), .5, 2.7, .7);
    seated(P, a, SEAT, .2);
    P.add("body", .13 + .52 * k + .012 * sin(t * 1.5), .12 * k).add("head", .16 - .2 * k);
    hand(P, "hand_l", 100, 690, 215);
    // chin in hand while thinking, then the fingers close on the piece and carry it
    const to = a.handKey(at.copy(beat.pieces[i]).setY(beat.pieces[i].y + .025));
    hand(P, "hand_r", lerp(-60, to.x, k), lerp(905, to.y, k), lerp(250, to.z, k), .35 - .1 * k, 1.3 * k);
    P.v.hand_r[4] = .35 * k;
  },
});
registerClip("project_swing", {
  ...sitting,
  pose(_t, P, a) {
    // The seat hangs from the beam, so ride its arc and lean back into the push.
    const q = beat.swing, l = SWING.beam - SWING.seat;
    seated(P, a, SWING.seat, .3 - .2 * q, l * (1 - cos(q)), -l * sin(q));
    P.v.leg_l[4] += .07; P.v.leg_r[4] += .07;
    P.v.leg_l[0] = P.v.leg_r[0] = -.25 + q;
    P.add("body", .02 + q * .85).add("head", -q * .4);
    // the ropes hang the same distance apart whoever is sitting between them
    const rope = 252 / (.96 * a.size);
    hand(P, "hand_l", rope, 900, 40, .45);
    hand(P, "hand_r", -rope, 900, 40, .45);
  },
});
registerClip("project_crumbs", {
  ...standing,
  pose(t, P, a) {
    const u = cycle(CRUMBS.every, a.id.length), k = env(u, 1.1, 2.2, .3), out = bump(u, 1.25, 1.95);
    P.add("body", .06 + .1 * k + .012 * sin(t * 1.5), .1 * k).add("head", .1);
    hand(P, "hand_l", 75, 770, 235, .2, 1.1);
    hand(P, "hand_r", -95 - 45 * k, 790 + 60 * k + 40 * out, 235 + 150 * k, .2, -.8 * k);
  },
});
registerClip("project_sniff", {
  ...standing,
  pose(t, P, a) {
    const k = env(cycle(7, a.id.length * 2), .6, 3.6, .8);
    P.add("body", .06 + .36 * k + .02 * sin(t * 2.6) * k).add("head", .1 - .22 * k);
    hand(P, "hand_l", 105, 720, 180 - 20 * k, .1);
    hand(P, "hand_r", -115 + 20 * k, 735 + 60 * k, 200 + 130 * k, .25);
  },
});
registerClip("project_read", {
  ...standing,
  pose(t, P) {
    // Both palms carry the book from below. To turn the page, the right one comes out round
    // the edge, crosses above the paper and goes back the same way.
    const u = cycle(READ.every), out = bump(u, 1.9, 2.5) + bump(u, 3.1, 3.7), over = env(u, 2.1, 3.5, .35), across = bump(u, 2.4, 3.2);
    P.add("body", .05 + .014 * sin(t * 1.4)).add("head", .24, .1 * sin(t * .5));
    hand(P, "hand_l", READ.palm, 800, 300, .2, 1.1);
    hand(P, "hand_r", -READ.palm - 80 * out + 95 * across, 800 + 125 * over, 300 - 5 * over, .2 + .2 * over, -1.1 + 1.1 * over);
  },
});
registerClip("project_notice", {
  ...standing,
  pose(t, P, a) {
    const k = env(cycle(8, a.id.length), 1, 3.4, .5);
    P.add("body", .04 * k + .014 * sin(t * 1.4), .06 * sin(t * .6)).add("head", -.06, .16 * sin(t * .6));
    hand(P, "hand_l", 60, 735, 215, .25);
    // follow a line with one finger, then back to a thoughtful chin
    hand(P, "hand_r", -55 - 60 * k * cos(t * 1.3), 930 + 55 * k, 235 + 165 * k, .45);
  },
});
registerClip("project_chime", {
  ...standing,
  pose(t, P) {
    const u = cycle(TAP.every), k = env(u, .8, 2, .4);
    P.add("body", -.03 * k + .014 * sin(t * 1.4), .1 * k).add("head", -.16 - .1 * k, 0, .12 * env(u, 2.1, 4.6, .4));
    hand(P, "hand_l", 100, 715, 165, .1);
    hand(P, "hand_r", -70, 740 + 370 * k, 190 + 170 * k, .2);
  },
});
registerClip("project_throw", {
  ...standing,
  pose(t, P) {
    const u = cycle(THROW.every), wind = bump(u, 1, 2.05), out = bump(u, 1.75, 2.7);
    P.add("body", .1 - .12 * wind + .2 * out + .01 * sin(t * 1.5), -.25 * wind + .16 * out, 0, 0, -.03 * wind).add("head", .06);
    hand(P, "hand_l", 135, 725, 130, .2);
    hand(P, "hand_r", -120 - 55 * wind, 760 - 25 * wind + 160 * out, 240 - 210 * wind + 190 * out, .15, -1.1);
  },
});
registerClip("project_gaze", {
  ...standing,
  pose(t, P, a) {
    // bend at the knees and push the hips back until the eye is level with it
    const stoop = Math.max(0, (a.face?.height ?? EYEPIECE) - EYEPIECE);
    P.add("body", .2 + stoop + .01 * sin(t * 1.3), .03 * sin(t * .4), 0, 0, -.8 * stoop, -.5 * stoop).add("head", -.16 - stoop);
    hand(P, "hand_l", 20, 1270 + 700 * stoop, 350, .4);
    hand(P, "hand_r", -95, 770 + 14 * sin(t * 1.9), 260, .3);
  },
});
registerClip("project_stars", {
  ...standing,
  pose(t, P) {
    const k = env(cycle(8), 1, 4, .6);
    P.add("body", -.1 + .012 * sin(t * 1.3), .16 * sin(t * .3)).add("head", -.34, .14 * sin(t * .3));
    hand(P, "hand_l", 40, 720, 190, .25);
    hand(P, "hand_r", -75 - 60 * k, 740 + 400 * k, 195 + 170 * k, .2);
  },
});
/** Seconds for one full swing. */
export const PERIOD = 2.8;
export const swingAt = (t: number) => sin(t * 2 * PI / PERIOD);
