import { Carving, Joint, sides, type Point } from "./sculpt.ts";

const fur = 0xb55f2d,
  gold = 0xeaac58,
  shadow = 0x623329,
  ink = 0x2a1c2a;
const bib = 0xffdfab,
  cream = 0xe4bd87,
  pine = 0x1a4638,
  sage = 0x6d933d;
const { sin, cos, acos, atan2, hypot, min, max } = Math;

// The elbow folds back, the stifle forward. Solve each pair in the sagittal
// plane from the shoulder to a planted wrist. Feet counter-rotate at the wrist.
function leg(cat: Carving, side: number, front: boolean) {
  const x = side * (front ? 134 : 148),
    z = front ? 211 : -371;
  const hip = front ? 567 : 586,
    a = front ? 248 : 257,
    b = front ? 263 : 309;
  const name = (front ? "fore" : "hind") + side;
  const upper = new Joint("leg_" + name, [x, hip, z], cat);
  const shin = upper.joint("shin_" + name, [x, hip - a, z]);
  const paw = shin.joint("paw_" + name, [x, hip - a - b, z]);
  const w = front ? 91 : 109;
  upper.rings(
    fur,
    [
      [hip - a - 38, 60, 72, z, x],
      [hip - a + 41, 72, 84, z, x],
      [hip - 45, w, front ? 105 : 161, z, x],
      [hip + 75, w * 0.92, front ? 127 : 165, z, x],
      [hip + 150, 48, 90, z, x - side * 24],
    ],
    "fur",
  );
  for (let i = 0; i < 2; i++)
    upper.tuft(shadow, [x + side * w * 0.73, hip + 66 - i * 87, z - 71], [x + side * (w + 4), hip - i * 87, z + 60], 29, 19, "fur");
  shin.sweep(
    front ? gold : fur,
    [x, hip - a + 38, z],
    [x, hip - a - b + 3, z],
    [
      [0, 56, 66],
      [0.2, 69, 80],
      [0.7, 48, 49],
      [1, 46, 53],
    ],
    "fur",
  );
  const t = hip - a - b;
  shin.rod(shadow, [x, t + 112, z], [x, t - 27, z], 56, 52, "fur", 7);
  shin.rod(ink, [x, t + 62, z], [x, t - 34, z], 52, 54, "fur", 7);
  paw.oval(ink, [x, t - 33, z + 30], 73, 55, 101, "fur");
  for (const k of [-1, 0, 1]) {
    const toe: Point = [x + k * 41, t - 54, z + 90 - Math.abs(k) * 19];
    paw.oval(0x684537, toe, 28, 33, 59, "fur", 6);
    paw.rod(cream, [toe[0], t - 50, toe[2] + 42], [toe[0] + k * 5, t - 72, toe[2] + 72], 10, 1);
  }
  return (phase: number, walk: number, tuck: number, reach: number, air: number) => {
    const gait = side * (front ? 1 : -1);
    const step = sin(phase) * walk * gait;
    const lift = max(0, cos(phase) * gait) * walk;
    const y = hip - (front ? 144 : 94) * tuck + (front ? 35 : -12) * air - 14 * walk * Math.abs(cos(phase));
    const endY = 88 + lift * 88 + (front ? 201 : 130) * air;
    const dz = (front ? 42 : -43) + 153 * step + (front ? 345 : -285) * reach;
    const dy = y - endY;
    const dist = min(a + b, hypot(dy, dz));
    const angle = atan2(-dz, dy);
    const dir = front ? 1 : -1;
    upper.position.y = y * 0.001;
    upper.rotation.x = angle + dir * acos(min(1, (dist * dist + a * a - b * b) / (2 * a * dist)));
    shin.rotation.x = -dir * acos(min(1, (dist * dist - a * a - b * b) / (2 * a * b)));
    paw.rotation.x = -upper.rotation.x - shin.rotation.x + lift * 0.35 + (front ? -0.25 : 0.87) * air;
  };
}

export function fernLynx() {
  const cat = new Carving();
  cat.name = "lynx";
  const back = cat.body;
  back.sweep(
    fur,
    [0, 563, -546],
    [0, 554, 380],
    [
      [0, 72, 116],
      [0.13, 196, 199],
      [0.3, 177, 175],
      [0.47, 137, 148],
      [0.71, 192, 224],
      [0.86, 212, 232],
      [1, 102, 141],
    ],
    "fur",
    10,
  );
  back.sweep(
    cream,
    [0, 450, -311],
    [0, 438, 368],
    [
      [0, 68, 42],
      [0.52, 136, 86],
      [0.78, 154, 121],
      [1, 73, 98],
    ],
    "fur",
  );
  back.sweep(
    fur,
    [0, 541, 168],
    [0, 705, 466],
    [
      [0, 204, 213],
      [0.55, 207, 224],
      [1, 139, 132],
    ],
    "fur",
    9,
  );
  back.tuft(bib, [0, 643, 401], [0, 289, 366], 171, 85, "fur");
  const legs = sides.flatMap((s) => [leg(cat, s, true), leg(cat, s, false)]);
  const tail = back.joint("tail", [0, 569, -453]);
  tail.sweep(
    fur,
    [0, 569, -433],
    [27, 622, -693],
    [
      [0, 81],
      [0.65, 67],
      [1, 46],
    ],
    "fur",
  );
  tail.sweep(
    ink,
    [17, 612, -614],
    [81, 707, -782],
    [
      [0, 52],
      [0.55, 76],
      [1, 20],
    ],
    "fur",
  );
  back.sweep(
    ink,
    [0, 723, -480],
    [0, 736, 103],
    [
      [0, 12, 8],
      [0.23, 38, 23],
      [0.62, 27, 16],
      [1, 61, 30],
    ],
    "fur",
  );
  for (const s of sides) {
    for (let i = 0; i < 6; i++) {
      const z = 228 - i * 124,
        w = [205, 188, 155, 140, 167, 195][i];
      const y = [790, 751, 715, 711, 732, 751][i];
      back.tuft(i % 2 ? shadow : ink, [s * 19, y - 6, z], [s * (w + 15), 573, z - 67], 58, 44, "fur");
      back.tuft(ink, [s * 44, y - 2, z], [s * (w - 24), y - 84, z - 34], 32, 24, "fur");
      back.oval(shadow, [s * (w - 10), 556, z + 15], 26, 25, 31, "fur", 5);
    }
    // A collar of overlapping fern pinnae swept back along the shoulders.
    for (let j = 0; j < 4; j++) {
      const x = 62 + j * 46;
      const start: Point = [s * x, 805 - j * 58, 329];
      const end: Point = [s * (x + 86), 871 - j * 97, 9 + j * 26];
      back.tuft(j % 2 ? 0x297450 : pine, start, end, 79 - j * 6, 52, "leaf");
      back.tuft(sage, [s * (x + 19), start[1] + 29, 311], end, 21, 22, "leaf");
    }
  }
  const skull = back.joint("head", [0, 658, 362]);
  skull.rings(
    fur,
    [
      [535, 80, 86, 514],
      [599, 173, 159, 506],
      [722, 209, 181, 480],
      [815, 177, 140, 459],
      [867, 103, 83, 451],
    ],
    "fur",
    10,
  );
  const jaw = skull.joint("jaw", [0, 588, 531]);
  jaw.oval(ink, [0, 564, 631], 110, 50, 119);
  jaw.oval(cream, [0, 539, 644], 91, 44, 102, "fur");
  skull.sweep(
    gold,
    [0, 737, 569],
    [0, 633, 759],
    [
      [0, 100, 95],
      [0.5, 56, 66],
      [1, 59, 41],
    ],
    "fur",
  );
  for (const s of sides) {
    // Dark ear backs, a recessed inner plane and a broken brush at the tip.
    skull.rings(
      ink,
      [
        [751, 93, 74, 411, s * 132],
        [864, 86, 55, 388, s * 150],
        [989, 23, 21, 352, s * 183],
      ],
      "fur",
      6,
    );
    skull.tuft(0xc48667, [s * 131, 798, 463], [s * 180, 957, 383], 63, 20, "fur");
    skull.tuft(ink, [s * 178, 934, 353], [s * 211, 1078, 309], 29, 21, "fur");
    skull.tuft(ink, [s * 184, 961, 354], [s * 238, 1057, 325], 15, 10);
    for (const j of [0, 1, 2]) {
      const z = 508 - j * 39;
      skull.tuft(
        j === 1 ? cream : bib,
        [s * (121 + j * 19), 682 - j * 23, z],
        [s * (246 + j * 13), 509 - j * 21, z - 112],
        80 - j * 10,
        61,
        "fur",
      );
      skull.tuft(ink, [s * 128, 739 - j * 34, 561 - j * 9], [s * (238 + j * 14), 620 - j * 51, 421 - j * 14], 31, 27, "fur");
    }
    skull.oval(bib, [s * 54, 608, 680], 72, 52, 84, "fur");
    skull.rod(bib, [s * 78, 585, 725], [s * 68, 526, 731], 16, 3);
    // Eye set into an angled dark socket under the brow.
    skull.sweep(
      ink,
      [s * 33, 678, 661],
      [s * 145, 737, 602],
      [
        [0, 4, 4],
        [0.45, 37, 28],
        [1, 7, 7],
      ],
    );
    skull.oval(0xcfe24a, [s * 86, 706, 650], 27, 18, 13, "plain", 6);
    skull.oval(ink, [s * 86, 708, 661], 6, 16, 4, "plain", 5);
    skull.tuft(gold, [s * 48, 742, 611], [s * 177, 783, 521], 45, 49, "fur");
    skull.tuft(shadow, [s * 59, 715, 632], [s * 116, 833, 508], 21, 16, "fur");
  }
  skull.rings(
    ink,
    [
      [603, 12, 10, 759],
      [633, 52, 24, 754],
      [649, 43, 19, 747],
    ],
    "plain",
    6,
  );
  skull.tuft(shadow, [0, 829, 566], [0, 731, 665], 29, 21, "fur");

  return cat.rig(({ t, stride, walk, load, strike, air, move }) => {
    const leap = move === "pounce",
      tuck = load * (leap ? 1 : 0.52),
      reach = leap ? air * strike : 0;
    const breath = sin(t * 3.5);
    back.position.y = -0.111 * tuck + 0.016 * air - 0.014 * walk * Math.abs(cos(stride)) + 0.006 * breath;
    back.rotation.x = 0.072 * tuck - 0.063 * air;
    skull.rotation.x = -0.13 * tuck + 0.16 * strike + 0.026 * breath;
    skull.position.z = skull.rest.z + 0.064 * strike;
    jaw.rotation.x = 0.025 + load * (leap ? 0.17 : 0.52) + 0.17 * air;
    tail.rotation.y = 0.23 * sin(t * 3.3) + 0.2 * walk * sin(stride);
    tail.rotation.x = 0.4 * tuck - 0.44 * air;
    for (const step of legs) step(stride, walk, tuck, reach, air);
  });
}
