import type { Mood } from "./face.ts";
import { act, ease, type Clip, type Key, type KeyPose } from "./pose.ts";

const { env, out, easeIn } = ease;
const { sin } = Math;

// A short reply rides on the idle or the speaking loop. Leaving a part
// out of every key keeps its usual movement, including a hand holding a prop.
function reply(mood: Mood, dur: number, prep: KeyPose, accent: KeyPose, follow: KeyPose,
  extra?: Clip["pose"], options?: Partial<Clip>) {
  return act(dur, [[0, {}], [.21 * dur, prep], [.43 * dur, accent], [.72 * dur, follow], [dur, {}]],
    extra, { gain: true, mood, fadeIn: .17, fadeOut: .29, ...options });
}

export const REPLIES: Record<string, Clip> = {
  nod: reply("happy", 1.06, { head: [-.12] }, { head: [.29], body: [.09] }, { head: [-.05], body: [.04] },
    (t, p) => p.add("head", .12 * env(t, .72, .99))),
  shake: reply("stern", 1.39, { head: [.1, .34] }, { head: [-.03, -.43], body: [-.05, -.12] },
    { head: [.08, .27], body: [.03, .1] }),
  shrug: reply("confused", 1.75, { head: [.11, -.16], body: [.08] },
    { head: [-.13, .11, .16], arm_l: [-.97, -.27, .86], arm_r: [-.96, .31, -.91], body: [-.08, 0, .04] },
    { head: [-.04, .16, .14], arm_l: [-.74, -.22, .72], arm_r: [-.81, .2, -.69] }),
  bow: reply("content", 2.04, { body: [-.04], head: [.1], arm_l: [.15, 0, .22], arm_r: [.18, 0, -.2] },
    { body: [.4, -.04, .03, 0, -.038], head: [.23], arm_l: [.3, 0, .29], arm_r: [.35, 0, -.28] },
    { body: [.16], head: [.09], arm_l: [.21, 0, .24], arm_r: [.23, 0, -.24] },
    undefined, { shut: [.58, 1.21] }),
  gasp: reply("surprised", 1.36, { body: [.05, 0, 0, 0, -.019], head: [.08] },
    { body: [-.2, -.14], head: [-.21, .07], arm_l: [-1.27, -.21, .4], arm_r: [-.52, .16, -.44] },
    { body: [-.11, -.08], head: [-.03, .08], arm_l: [-.83, -.1, .23], arm_r: [-.19, .12, -.23] }),
  laugh: reply("laughing", 2.36, { head: [-.22], body: [-.17, .11], arm_l: [-.44, 0, .33], arm_r: [-.47, 0, -.3] },
    { body: [.18, .17, .08], head: [.15], arm_l: [-.85, 0, .13], arm_r: [-.8, 0, -.12] },
    { body: [-.11, -.09], head: [-.21], arm_l: [-.74, 0, .22], arm_r: [-.57, 0, -.23] },
    (t, p) => {
      const k = env(t, .35, 2.08, .28);
      const chuckle = sin(17 * t + .5 * sin(t * 5)) * k;
      p.add("body", .068 * chuckle, 0, 0, 0, .014 * chuckle).add("head", .074 * k * sin(17 * t - .6));
    }),
  sigh: reply("sad", 2.11, { head: [-.1], body: [-.11], arm_l: [-.21, 0, .36], arm_r: [-.2, 0, -.31] },
    { head: [.31], body: [.21, -.06, 0, 0, -.045], arm_l: [.15, 0, .2], arm_r: [.18, 0, -.21] },
    { head: [.21, .24, -.09], body: [.15, .06, 0, 0, -.021] }, undefined, { shut: [.57, 1.22] }),
  wince: reply("wince", 1.3, { head: [.09, .14], body: [.06] },
    { head: [-.2, -.4, .15], body: [-.19, -.24, .13, 0, -.033], arm_l: [-1.06, 0, .5], arm_r: [-.8, 0, -.32] },
    { head: [.03, .05], body: [-.04, -.08], arm_l: [-.55, 0, .27] }),
  bristle: reply("angry", 1.54, { body: [-.1], head: [.16], arm_l: [.12, 0, .49], arm_r: [.11, 0, -.4] },
    { body: [.23, -.21, -.04, 0, -.036], head: [-.08, .18], arm_l: [-1.15, 0, .34], arm_r: [.26, 0, -.5] },
    { body: [.12, -.1], head: [.04, .13], arm_l: [-.59, 0, .32], arm_r: [.08, 0, -.31] }),
  beam: reply("proud", 1.96, { head: [.12, .1], body: [.08, .19] },
    { head: [-.27, -.24], body: [-.13, .26, .04], arm_l: [.15, 0, .47], arm_r: [.15, 0, -.48] },
    { head: [-.11, .2], body: [-.08, -.11], arm_l: [.06, 0, .37], arm_r: [.12, 0, -.38] }),
  aside: reply("bashful", 1.84, { head: [.07, -.09], body: [.11] },
    { head: [.24, .56, .14], body: [.12, .31, -.05], arm_l: [.46, 0, .38], arm_r: [.4, 0, -.35] },
    { head: [.12, -.18, .1], body: [.08, .22], arm_l: [.32, 0, .26], arm_r: [.3, 0, -.32] }),
  peer: reply("suspicious", 1.85, { head: [-.03, -.25], body: [-.07, -.09] },
    { head: [.09, .35, -.18], body: [.24, -.37, .1, 0, -.02] },
    { head: [-.06, .21, -.09], body: [.17, -.23, .05] }),
  cheer: reply("excited", 1.65, { body: [.18, 0, 0, 0, -.086], head: [.12], arm_l: [.46, 0, .39], arm_r: [.29, 0, -.47] },
    { body: [-.11, -.14, 0, 0, .053], head: [-.21], arm_l: [-2.24, 0, .79], arm_r: [-1.67, 0, -.89] },
    { body: [.07, .09, 0, 0, -.036], head: [.12], arm_l: [-1.11, 0, .61], arm_r: [-.76, 0, -.55] }),
};

// Use the free arm for one-handed gestures. The other finishes a word
// or keeps the book, rod, rolling pin or cane steady.
function signal(kind: "point" | "beckon" | "farewell" | "ponder", mood: Mood): Clip {
  const dur = kind === "ponder" ? 2.2 : 1.86;
  const clip = reply(mood, dur, { head: [.11, -.16], body: [.04, -.12] },
    { head: [kind === "ponder" ? .12 : -.12, .28, -.1], body: [-.04, .22, .07] },
    { head: [.04, .12, .06], body: [.08, .1] });
  const pose = clip.pose;
  clip.parts = ["body", "head", "arm_l", "arm_r", "hand_l", "hand_r"];
  clip.pose = (t, p, a) => {
    pose(t, p, a);
    const arm = a.build.wave, sign = arm === "arm_l" ? 1 : -1;
    const k = env(t, .03, dur, .51);
    p.v.body[1] *= sign;
    p.v.head[1] *= sign;
    if (kind === "ponder") {
      const hand = p.v[arm === "arm_l" ? "hand_l" : "hand_r"];
      hand[0] = 69 * sign * k;
      hand[1] = (1025 + 15 * sin(11 * t)) * k;
      hand[2] = 337 * k;
      hand[3] = .46 * k;
      hand[7] = k;
    } else {
      const wave = sin((t - .42) * 12) * env(t, .39, 1.55, .22);
      const pitch = kind === "point" ? -1.49 : kind === "beckon" ? -1.26 - .46 * wave : -2.09;
      const spread = kind === "point" ? .8 : kind === "beckon" ? .28 : .84 + .36 * wave;
      p.add(arm, k * pitch, -.15 * sign * k, spread * sign * k);
    }
  };
  return clip;
}

REPLIES.point = signal("point", "thinking");
REPLIES.beckon = signal("beckon", "wink");
REPLIES.farewell = signal("farewell", "happy");
REPLIES.ponder = signal("ponder", "thinking");

export const DELIVERY: Record<Mood, string> = {
  neutral: "nod", happy: "nod", laughing: "laugh", sad: "sigh", worried: "shake",
  surprised: "gasp", stern: "shake", thinking: "ponder", sleepy: "sigh", smug: "beam",
  angry: "bristle", excited: "cheer", proud: "beam", bashful: "aside", confused: "shrug",
  suspicious: "peer", content: "bow", wink: "beckon", tearful: "sigh", wince: "wince",
};

// The work loop has an opening reach, repeated effort and a separate
// inspection or recovery. Use the carried items already on the rigs.
function job(duration: number, mood: Mood, reaction: [number, Mood], keys: Key[], extra?: Clip["pose"]) {
  return act(duration, [[0, {}], ...keys, [duration, {}]], extra,
    { fadeIn: .31, fadeOut: .39, mood, reaction });
}

export const WORK: Record<string, Clip> = {
  // Brace the pot, stir from the shoulder, taste the broth and approve.
  innkeeper: job(6.7, "thinking", [5.1, "content"], [
    [.69, { body: [.16, -.18], head: [.29], hand_l: [235, 751, 358], hand_r: [-146, 911, 388] }],
    [3.61, { body: [.22, .15], head: [.31], hand_l: [238, 752, 369], hand_r: [-122, 884, 379] }],
    [4.08, { body: [.24], head: [.22, -.19], hand_l: [212, 771, 375], hand_r: [-78, 786, 414, .45] }],
    [4.88, { body: [-.04], head: [.09], hand_r: [-61, 1070, 391, .26, 0, -1.27] }],
    [5.5, { body: [-.11, -.07], head: [-.17], hand_r: [-169, 935, 343, .44] }],
    [6.05, { head: [.19], arm_l: [-.11, 0, .46] }],
  ], (t,p) => {
    const k = env(t, .57, 3.88, .39), w = 5.7 * t;
    p.nudge("hand_r", k * 135 * sin(w), k * 29 * sin(w + .3), k * 61 * Math.cos(w), .26 * k * sin(w))
      .add("body", k * .061 * Math.cos(w - .2), .13 * k * sin(w - .51));
  }),

  // Scoop low, hoist to one shoulder, heave the load off and brush away flour.
  miller: job(6.25, "stern", [4.19, "proud"], [
    [.77, { body: [.48, -.38, -.1, 0, -.13], head: [.28], arm_l: [-.51, 0, .29], arm_r: [-.63, 0, -.24] }],
    [1.52, { body: [.13, -.11, 0, 0, -.047], head: [.2], hand_l: [219, 746, 375], hand_r: [-187, 750, 369] }],
    [2.09, { body: [-.19, .45, -.16], head: [-.12, -.26], arm_l: [-2.18, 0, .63], hand_r: [15, 978, 357, .62] }, out],
    [3.27, { body: [-.11, .21, -.19, 0, -.05], head: [.01, .26], arm_l: [-1.98, 0, .72], hand_r: [-22, 1003, 361] }],
    [3.8, { body: [.24, .52, .1, 0, -.085], head: [.16], arm_l: [-1.38, 0, .55], arm_r: [-1.22, 0, -.21] }, easeIn],
    [4.49, { body: [.1, .25], head: [.19], arm_l: [-.35, 0, .61], arm_r: [-.25, 0, -.43] }],
    [5.16, { body: [-.03, -.27], hand_r: [83, 927, 320, .53], head: [.13, .25] }],
    [5.58, { body: [.08, -.08], hand_r: [-166, 831, 351, .6] }],
  ]),

  // Swing the rod forward, watch the float, two quick pulls and a long check.
  fisher: job(7.1, "content", [3.52, "excited"], [
    [.74, { body: [-.09, -.47, .09], head: [-.09, .4], arm_r: [.25, .04, -.32] }],
    [1.18, { body: [.28, .5, -.09, 0, -.07], head: [-.21, -.36], arm_r: [-.58, -.05, -.27] }, easeIn],
    [1.79, { body: [.17, .26], head: [.13, -.27], arm_r: [-.32, 0, -.31] }],
    [3.34, { body: [.06, .15], head: [.27, -.33], arm_r: [-.24, 0, -.22] }],
    [3.78, { body: [-.23, -.31], head: [-.16, .18], arm_r: [.16, 0, -.32] }, out],
    [4.4, { body: [.13, .19], head: [.15], arm_r: [-.5, 0, -.29] }],
    [4.8, { body: [-.17, -.25], head: [-.1, .08], arm_r: [.08, 0, -.36] }, out],
    [5.69, { body: [.08, -.21], head: [.11, -.43], arm_r: [-.32, 0, -.35] }],
    [6.47, { head: [.2, .21, .13], arm_r: [-.12, 0, -.24] }],
  ]),

  // Stretch a length of fabric between both hands, turn it to the light and offer it.
  merchant: job(5.76, "thinking", [3.65, "wink"], [
    [.77, { head: [.21, -.41], body: [.15, -.47], hand_l: [96, 776, 327], hand_r: [-57, 754, 336] }],
    [1.69, { head: [.13, .32], body: [-.07, -.11], arm_l: [-1.51, 0, 1.04], arm_r: [-1.39, 0, -1.18] }],
    [2.47, { head: [-.12, .49], body: [-.06, .32], arm_l: [-1.94, 0, .9], arm_r: [-.83, 0, -.81] }],
    [3.21, { head: [.21, -.37], body: [.09, -.14], arm_l: [-.87, 0, .72], arm_r: [-.93, 0, -.83] }],
    [3.97, { head: [.13, .16], hand_l: [79, 805, 323, .5], hand_r: [-63, 845, 329, .4] }],
    [4.57, { head: [-.08, .08, .17], body: [.17, .31], hand_l: [87, 815, 406, .2, 0, 1.34], hand_r: [-127, 809, 412, .28, 0, -1.39] }],
    [5.13, { head: [.14], body: [.12, .31], hand_l: [97, 812, 379], hand_r: [-122, 813, 378] }],
  ]),

  // Three passes with the pin. Dust off a sleeve and check the result.
  baker: job(6.45, "thinking", [4.38, "proud"], [
    [.76, { body: [.24], head: [.22], arm_r: [-.6, 0, -.24], hand_l: [222, 745, 386] }],
    [3.85, { body: [.28, -.15], head: [.23], arm_r: [-.61, 0, -.26], hand_l: [133, 740, 341] }],
    [4.36, { body: [-.07, -.22], head: [.18, -.2], arm_r: [-.31, 0, -.53], hand_l: [-38, 899, 310] }],
    [4.86, { body: [.08, .06], head: [.13, -.17], arm_r: [-.17, 0, -.56], hand_l: [211, 845, 309] }],
    [5.39, { body: [-.08, .27], head: [-.16, .26], arm_l: [-.96, 0, .74], arm_r: [-.24, 0, -.44] }],
  ], (t,p) => {
    const k = env(t, .54, 4.07, .32) * sin(5.9 * t);
    p.add("body", .155 * k, -.12 * k, 0, 0, -.04 * k).add("arm_r", -.49 * k).nudge("hand_l", 0, -78 * k, 65 * k);
  }),

  // Heavy first blow, two lighter taps, turn the work and strike again.
  smith: job(6.21, "stern", [4.95, "proud"], [
    [.59, { body: [-.12, -.37], head: [.21, .23], arm_r: [-1.38, 0, -.46], hand_l: [132, 721, 357] }],
    [1.01, { body: [.34, .19, -.13, 0, -.09], head: [.31], arm_r: [-.39, 0, -.27], hand_l: [141, 709, 354] }, easeIn],
    [1.41, { body: [-.06, -.16], head: [.23], arm_r: [-1.22, 0, -.39], hand_l: [118, 707, 349] }],
    [1.75, { body: [.27, .23, 0, 0, -.058], head: [.22], arm_r: [-.45, 0, -.32], hand_l: [125, 724, 357] }, easeIn],
    [2.11, { body: [-.03, -.17], head: [.18], arm_r: [-1.12, 0, -.37], hand_l: [156, 714, 351] }],
    [2.44, { body: [.24, .18, 0, 0, -.06], head: [.26], arm_r: [-.41, 0, -.3], hand_l: [132, 725, 353] }, easeIn],
    [3.26, { body: [.12, -.25], head: [.18, .31], arm_r: [-.56, 0, -.64], hand_l: [83, 930, 324, .5, 0, 1.45] }],
    [4.08, { body: [-.17, -.42], head: [.19, .24], arm_r: [-1.41, 0, -.52], hand_l: [141, 730, 346] }],
    [4.51, { body: [.35, .21, -.1, 0, -.093], head: [.31], arm_r: [-.4, 0, -.29], hand_l: [149, 715, 355] }, easeIn],
    [5.23, { body: [-.08, .18], head: [.11, .19], arm_r: [-.32, 0, -.42], hand_l: [163, 1010, 353] }],
  ]),

  // Follow two columns with a finger. Turn a page, then read the fine print.
  librarian: job(6.88, "thinking", [5.13, "confused"], [
    [.75, { head: [.23, -.22], body: [.1], hand_l: [143, 883, 365, .32, 0, 1.45], hand_r: [-107, 937, 338] }],
    [1.85, { head: [.32, .21], body: [.17], hand_l: [153, 888, 353], hand_r: [19, 920, 333, .5] }],
    [2.35, { head: [.36, -.23], body: [.11], hand_l: [148, 851, 359], hand_r: [-139, 849, 348] }],
    [3.24, { head: [.28, .32], hand_l: [151, 851, 359], hand_r: [18, 862, 361, .5] }],
    [3.93, { body: [-.05, .26], head: [.17, .12], hand_l: [151, 859, 345], hand_r: [50, 1040, 375, .47] }],
    [4.59, { body: [.11, -.32], head: [.31], hand_l: [101, 876, 368], hand_r: [-237, 879, 329, .49] }],
    [5.48, { body: [.23, .08], head: [.1, -.16, .18], hand_l: [142, 1041, 369], hand_r: [-133, 1030, 368] }],
    [6.13, { body: [-.1, -.2], head: [-.12, .2], hand_l: [145, 834, 348], hand_r: [-165, 859, 365] }],
  ]),

  // Grind leaves, tap the pestle and bring the scent up to the nose.
  herbalist: job(5.81, "thinking", [4.48, "content"], [
    [.67, { head: [.3], body: [.22], hand_l: [83, 768, 326, .4, 0, 1.4], hand_r: [-51, 973, 348] }],
    [3.02, { head: [.19, .12], body: [.11, -.22], hand_l: [91, 765, 339], hand_r: [-69, 935, 334, .5] }],
    [3.41, { head: [.32], body: [.22], hand_l: [93, 744, 334], hand_r: [-28, 841, 355] }],
    [4.22, { head: [.11, .23], body: [.07], hand_l: [59, 1056, 342, .4, 0, 1.39], hand_r: [-223, 712, 329] }],
    [4.93, { head: [-.23, .27], body: [-.13, .14], hand_l: [148, 923, 335, .4], arm_r: [.16, 0, -.35] }],
  ], (t,p) => {
    const k = env(t, .52, 3.24, .38);
    p.nudge("hand_r", 87 * sin(7 * t) * k, 47 * sin(14 * t) * k, 53 * Math.cos(t * 7) * k)
      .add("body", 0, .16 * k * sin(t * 7 - .47));
  }),

  // Call the meeting to order, count the votes on each side and announce the result.
  mayor: job(6.17, "stern", [4.57, "proud"], [
    [.69, { arm_l: [-1.98, 0, .79], body: [-.12], head: [-.11, .31] }],
    [1.19, { arm_l: [-.83, 0, .42], body: [.16, 0, 0, 0, -.04], head: [.21] }, easeIn],
    [1.94, { arm_l: [-1.33, 0, .95], body: [.07, .51], head: [.06, .61] }],
    [2.81, { arm_l: [-1.02, 0, .68], body: [.1, .12], head: [.17, -.18] }],
    [3.68, { arm_l: [-1.37, -.4, .12], body: [.06, -.49], head: [.04, -.53] }],
    [4.36, { hand_l: [125, 832, 344], body: [.07], head: [.21] }],
    [5.13, { arm_l: [-2.21, 0, .98], body: [-.15, .31], head: [-.17, -.24] }],
  ], (t,p) => p.add("head", .11 * sin(11 * t) * env(t, 1.87, 3.96))),

  // Wind the key, hold it to an ear, startle at the chime.
  tinker: job(5.92, "thinking", [4.3, "surprised"], [
    [.68, { body: [.16], head: [.17, .18], hand_l: [121, 874, 316], hand_r: [-43, 868, 347, .6] }],
    [2.89, { body: [.22, .24], head: [.12, -.12], hand_l: [104, 944, 325], hand_r: [-46, 936, 352, .67] }],
    [3.65, { body: [-.06, .26], head: [.05, -.26, .21], hand_l: [298, 1130, 166, .61], arm_r: [.17, 0, -.3] }],
    [4.21, { head: [-.06, -.11, .31], hand_l: [288, 1114, 172, .57], arm_r: [.11, 0, -.28] }],
    [4.55, { body: [-.19, -.29, -.13, 0, .04], head: [-.17], arm_l: [-1.5, 0, .97], arm_r: [-.72, 0, -.78] }, out],
    [5.2, { body: [.2, .08, 0, 0, -.05], head: [.17, .24], hand_l: [148, 868, 331], hand_r: [-115, 846, 344] }],
  ], (t,p) => {
    const k = env(t, .48, 3.16, .37);
    p.nudge("hand_r", 46 * sin(t * 11) * k, 65 * Math.cos(t * 11) * k, 0, .27 * k, .92 * sin(t * 11) * k)
      .add("body", 0, .12 * sin(t * 11 - .39) * k);
  }),

  // Drill a low guard, high block and thrust. Check the other flank and salute.
  captain: job(6.55, "stern", [5.09, "proud"], [
    [.66, { body: [.12, .48, 0, 0, -.089], head: [-.04, -.4], arm_l: [-1.04, 0, .44], hand_r: [-119, 775, 345] }],
    [1.35, { body: [-.04, -.31], head: [-.24, .22], arm_l: [-2.28, 0, .43], hand_r: [-65, 906, 324] }, out],
    [2.11, { body: [.08, .53, 0, 0, -.071], head: [-.07, -.54], arm_l: [-.69, 0, .32], arm_r: [.68, 0, -.38] }],
    [2.46, { body: [.31, -.46, 0, 0, -.113], head: [-.14, .36], arm_r: [-1.57, 0, -.24], arm_l: [.74, 0, .43] }, easeIn],
    [3.09, { body: [.11, -.31, 0, 0, -.04], head: [.05, .22], hand_r: [-164, 772, 352], arm_l: [-.79, 0, .46] }],
    [3.85, { body: [.07, .61], head: [-.11, .61], arm_r: [-.89, 0, -.29], arm_l: [-1.32, 0, .74] }],
    [4.47, { body: [.01, -.25], head: [-.09, -.45], arm_r: [-1.24, 0, -.52], arm_l: [-.34, 0, .43] }],
    [5.04, { body: [-.07], head: [-.06], hand_r: [37, 912, 339, .56] }],
    [5.82, { body: [-.09], head: [.14], hand_r: [39, 914, 342, .56] }],
  ]),

  // Consult the ledger, tally entries, flourish an imaginary pen and sign.
  lord_vane: job(6.32, "suspicious", [4.12, "smug"], [
    [.72, { body: [.15, .25], head: [.31, .42], arm_l: [-.75, 0, .22], hand_r: [-63, 823, 332] }],
    [2.64, { body: [.16, .36], head: [.29, .26], arm_l: [-.85, 0, .19], hand_r: [54, 835, 336, .65] }],
    [3.37, { body: [-.13, -.43], head: [-.05, -.21], arm_l: [-.51, 0, .23], arm_r: [-1.97, 0, -.94] }],
    [4.08, { body: [.26, .37], head: [.26, .18], arm_l: [-.78, 0, .24], hand_r: [-24, 867, 367, .51] }, easeIn],
    [4.53, { body: [.19, .16], head: [.17, .12], arm_l: [-.63, 0, .19], hand_r: [-174, 779, 356, .52] }],
    [5.37, { body: [-.13, -.27], head: [-.21, .23], arm_r: [-1.56, 0, -1.16] }],
  ], (t,p) => p.nudge("hand_r", 48 * sin(11 * t) * env(t, .8, 2.57), 47 * sin(15 * t) * env(t, .81, 2.55), 0)),

  // Pick high, twist the fruit loose, lower it to a basket, reach across for another.
  orchard_keeper: job(6.63, "happy", [4.97, "excited"], [
    [.61, { body: [.08, -.23, 0, 0, -.05], head: [-.47, -.36], arm_r: [-.81, 0, -.58] }],
    [1.33, { body: [-.13, -.28, .17, 0, .047], head: [-.41, .12], arm_r: [-2.77, 0, -.47], arm_l: [.39, 0, .77] }],
    [1.88, { body: [-.09, -.11, .08], head: [-.3], arm_r: [-2.51, .42, -.62], arm_l: [.17, 0, .52] }],
    [2.51, { body: [.03, .16], head: [.12, -.14], hand_r: [-86, 1005, 351, .52, 0, -1.21] }],
    [3.36, { body: [.49, .41, .09, 0, -.108], head: [.31], arm_r: [-.54, 0, -.23], arm_l: [.38, 0, .56] }],
    [4.01, { body: [.06, .21], head: [-.32, .45], arm_l: [-1.04, 0, .67], arm_r: [.09, 0, -.39] }],
    [4.71, { body: [-.13, .51, -.19, 0, .057], head: [-.43, .05], arm_l: [-2.71, 0, .56], arm_r: [.36, 0, -.68] }],
    [5.24, { body: [-.11, .33, -.11], head: [-.29], arm_l: [-2.23, -.43, .77] }],
    [5.91, { body: [.02, .04], head: [.09, .22], hand_l: [138, 985, 349, .32, 0, 1.44] }],
  ]),
};

export const TRAVEL_BREAKS: Clip[] = [
  // Find the buckle, fish around in the pouch and check both palms.
  job(3.85, "confused", [2.31, "wink"], [
    [.55, { head: [.32, -.32], body: [.16, -.16], hand_r: [-242, 663, 252] }],
    [1.74, { head: [.28, -.27], body: [.23, -.27], hand_r: [-192, 706, 281], hand_l: [142, 727, 302] }],
    [2.56, { head: [.11, .22], body: [-.09, .14], hand_r: [-165, 875, 364, .3, 0, -1.4], hand_l: [141, 918, 341, .3, 0, 1.42] }],
    [3.06, { head: [.13, -.31], hand_r: [-142, 954, 365, .3, 0, -1.4], hand_l: [148, 831, 301] }],
  ], (t,p) => p.nudge("hand_r", 24 * sin(t * 15) * env(t, .66, 1.82), 30 * sin(t * 12) * env(t, .66, 1.96), 0)),
  // Draw two short breaths, sneeze into the elbow and straighten up.
  act(2.83, [[0, {}], [.54, { head: [-.26], body: [-.12], arm_l: [-.51, 0, .42] }],
    [.8, { head: [-.11], body: [-.04], arm_l: [-.71, 0, .53] }],
    [1.17, { head: [-.39], body: [-.16], arm_l: [-1.29, 0, .69] }],
    [1.42, { head: [.32, .29], body: [.45, .31, 0, 0, -.083], hand_l: [-69, 998, 397, .81], arm_r: [.75, 0, -.41] }, easeIn],
    [1.92, { head: [.21, .25], body: [.17, .19], hand_l: [81, 987, 375, .6] }],
    [2.83, {}]], undefined, { mood: "worried", reaction: [1.12, "wince"], shut: [1.26, 1.95] }),
  // Warm up the ankles, two bouncy little hops of different heights.
  job(2.45, "happy", [1.12, "excited"], [
    [.41, { head: [.16], body: [.12, 0, 0, 0, -.078], arm_l: [.41, 0, .4], arm_r: [.44, 0, -.37] }],
    [.69, { head: [-.13], body: [-.08, 0, 0, 0, .084], arm_l: [-.94, 0, .62], arm_r: [-.76, 0, -.61] }],
    [1.02, { head: [.22], body: [.21, 0, 0, 0, -.096], arm_l: [.63, 0, .37], arm_r: [.59, 0, -.4] }],
    [1.39, { head: [-.16], body: [-.11, -.15, 0, 0, .13], arm_l: [-1.32, 0, .74], arm_r: [-1.12, 0, -.62] }],
    [1.79, { head: [.19], body: [.24, 0, 0, 0, -.09], arm_l: [.22, 0, .69], arm_r: [.18, 0, -.67] }],
  ]),
  // Stretch the back, yawn and rub a sleepy eye.
  act(4.31, [[0, {}], [.68, { head: [.16], body: [.13], arm_l: [-.88, 0, .73], arm_r: [-.84, 0, -.75] }],
    [1.57, { head: [-.31], body: [-.18, .12, .13], arm_l: [-2.59, 0, .79], arm_r: [-2.61, 0, -.81] }],
    [2.37, { head: [-.18], body: [-.09, -.15, -.09], arm_l: [-2.32, 0, .69], arm_r: [-2.45, 0, -.62] }],
    [3.2, { head: [.11, -.14], hand_r: [-136, 1158, 358, .55], arm_l: [.12, 0, .44] }], [4.31, {}]],
  (t,p) => p.nudge("hand_r", sin(t * 17) * 23, 0, 0), { mood: "sleepy", shut: [.98, 2.71], yawn: true, reaction: [2.91, "content"] }),
];
