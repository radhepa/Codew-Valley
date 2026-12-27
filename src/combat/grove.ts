import { Vector3 } from "three";
import { oldBough } from "./bough.ts";
import { snapbud } from "./snapbud.ts";
import { fernLynx } from "./lynx.ts";
import { Joint, Sculpture, mix, sides, type Point } from "./sculpt.ts";

const { cos, sin, PI } = Math;
const ink = 0x25192c, cream = 0xffe6ad, gold = 0xffb731, amber = 0xe66c24, bark = 0x673634;
const leaf = 0x99c340, jade = 0x218368, pine = 0x124539, ruby = 0xcb292e;
type Pivot = (name: string, at: Point) => Joint;
type Design = (body: Joint, joint: Pivot) => void;
type Finish = Parameters<Joint["loft"]>[2];

// Carry one cross section around a bend. In particular, the outer edge of a
// tusk or a tine should stay continuous all the way from the root to the tip.
type Knot = [x: number, y: number, z: number, radius: number];
function curve(part: Joint, tint: number, knots: Knot[], paint: Finish = "plain", n = 6) {
  const points = knots.map(([x, y, z]) => new Vector3(x, y, z));
  let right = new Vector3(1, 0, 0);
  part.loft(tint, points.map((p, i) => {
    const axis = (points[i + 1] ?? p).clone().sub(points[i - 1] ?? p).normalize();
    if (Math.abs(right.dot(axis)) > .99) right = new Vector3(0, 0, 1);
    const face = right.clone().cross(axis).normalize();
    right = axis.clone().cross(face);
    return Array.from({ length: n }, (_, k) => {
      const a = (k + .5) * 2 * PI / n, r = knots[i][3];
      return p.clone().addScaledVector(right, r * sin(a)).addScaledVector(face, r * cos(a));
    });
  }), paint);
}

// Tilt the mushroom gills up towards the player. The ridges, paint and lip
// all follow the same slightly scalloped surface, including the back.
function brim(part: Joint, center: Point, tilt: number, n: number, depthScale: number) {
  const at = (a: number, h: number, w: number, d: number, dx = 0): Point => {
    const z = depthScale * d * cos(a), wave = w * (.044 * sin(3 * a + .5) + .019 * cos(5 * a));
    return [center[0] + dx + w * sin(a), center[1] + h + z * tilt + wave, center[2] + z - h * tilt];
  };
  const layer = (tint: number, bands: [number, number, number, number?][]) =>
    part.loft(tint, bands.map(([h, w, d, x]) => Array.from({ length: n }, (_, i) =>
      new Vector3(...at(i * 2 * PI / n, h, w, d, x)))), "husk");
  return { at, layer };
}

const cap: Design = (body, joint) => {
  const stem = 0xe7b978, chestnut = 0x8a3927;
  // A broad front plane in the stalk. The channels taper to nothing where
  // the grain disappears under the gills and again at the collar.
  body.loft(stem, [[119, 148, 149, -34], [197, 263, 209, -40], [341, 218, 195, 6],
    [445, 273, 260, 26], [568, 291, 268, 18], [712, 251, 235, 21]].map(([y, w, d, z]) =>
    [[0, -1], [-.66, -.79], [-1, -.22], [-.93, .47], [-.57, 1], [.57, 1], [.93, .47], [1, -.22], [.66, -.79]]
      .map(([u, v]) => new Vector3(u * w, y, z + v * d))), "husk");
  for (const s of sides) {
    const x = s * 97;
    body.rings(0x994923, [[443, 5, 3, 279, x], [502, 45, 14, 284, x], [572, 38, 13, 284, x],
      [625, 6, 3, 266, s * 116]], "bark", 6);
    body.rings(ink, [[458, 5, 3, 282, x], [513, 32, 9, 293, x], [568, 25, 8, 293, x],
      [602, 6, 3, 279, s * 104]], "plain", 6);
    body.oval(0xffb52e, [x, 519, 302], 11, 23, 5, "plain", 5);
    body.tuft(cream, [s * 189, 600, 236], [s * 180, 380, 196], 40, 36, "husk");
    // Bent haunches with a wide, three-toed root for pushing off.
    const leg = joint(s > 0 ? "leg_l" : "leg_r", [s * 190, 246.5, 65]);
    leg.oval(chestnut, [s * 210, 182, 5], 136, 154, 153, "bark");
    leg.rings(0xae4c2d, [[8, 125, 165, 114, s * 217], [68, 150, 188, 119, s * 217],
      [140, 106, 121, 2, s * 203]], "husk", 7);
    for (const j of [-1, 0, 1]) {
      const toe = s * (214 + j * 76);
      curve(leg, bark, [[toe, 76, 161, 51], [toe, 64, 250 - j * j * 21, 51], [toe + s * j * 20, 33, 318 - j * j * 32, 22]], "bark");
    }
    curve(body, stem, [[s * 199, 401, 7, 78], [s * 351, 355, 11, 74], [s * 416, 312, 143, 53]], "husk");
    for (const j of [-1, 1]) body.tuft(chestnut, [s * (398 + j * 28), 315, 134], [s * (417 + j * 38), 254, 222], 38, 27, "husk");
  }
  for (let i = 0; i < 11; i++) {
    const a = i * 2 * PI / 11;
    body.tuft(i % 2 ? cream : 0xf6cb83, [201 * sin(a), 404, 184 * cos(a) + 39],
      [344 * sin(a), 243 + 35 * cos(3 * a), 285 * cos(a) + 18], 104, 69, "husk");
  }
  const head = joint("head", [0, 677, 0]);
  const { at, layer } = brim(head, [0, 648, -43], .36, 16, .97);
  layer(0x9f3923, [[-48, 231, 215], [-27, 490, 402], [0, 568, 465]]);
  layer(ruby, [[-4, 578, 481], [58, 583, 490], [205, 466, 382, -13], [321, 303, 253, -53],
    [385, 147, 134, -92], [398, 36, 47, -107]]);
  layer(0xf85b29, [[4, 581, 484], [39, 583, 493]]);
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8;
    head.sweep(0xffce82, at(a, -52, 206, 189), at(a, -3, 554, 460), [[0, 19], [.6, 28], [1, 10]], "husk", 5);
  }
  // Off-centre groups of flat scales on the pileus.
  for (const [a, w] of [[0, 79], [.8, 42], [1.56, 85], [2.3, 49], [3.1, 76], [4, 64], [4.7, 46], [5.5, 89]]) {
    head.sweep(cream, at(a, 155, 457, 371, -14), at(a, 186, 502, 417, -14),
      [[0, w], [.75, w], [1, w * .69]], "husk", 8);
  }
  for (const a of [.59, 2.8, 4.7])
    head.sweep(cream, at(a, 321, 238, 197, -70), at(a, 368, 273, 228, -70), [[0, 69], [1, 49]], "husk");
  head.oval(0xffce70, [-114, 1043, -177], 93, 39, 74, "husk");
};

const wasp: Design = (body, joint) => {
  const shell = 0x37202a, honey = 0xfca51e;
  body.rings(shell, [[211, 73, 119, -41], [312, 193, 190, -30], [467, 228, 206, -37],
    [569, 151, 147, -61], [606, 73, 93, -53]], "husk");
  const tail = joint("tail", [0, 361, -138]);
  const a: Point = [0, 416, -154], b: Point = [0, 202, -762];
  tail.sweep(ink, a, b, [[0, 57], [.21, 114], [.39, 197], [.53, 206], [.77, 127], [1, 3]], "steel", 10);
  tail.sweep(honey, a, b, [[.23, 129], [.31, 180], [.4, 205]], "husk", 10);
  tail.sweep(gold, a, b, [[.53, 214], [.6, 203], [.68, 169]], "husk", 10);
  tail.sweep(amber, a, b, [[.77, 131], [.82, 108]], "husk", 10);
  const head = joint("head", [0, 402, 139]);
  head.rings(honey, [[235, 78, 80, 328], [315, 173, 143, 302], [464, 235, 201, 270],
    [585, 216, 172, 236], [639, 99, 97, 217]], "husk", 10);
  head.tuft(shell, [0, 603, 349], [0, 425, 496], 75, 46, "husk");
  head.sweep(gold, [0, 451, 423], [0, 277, 483], [[0, 47, 34], [.65, 114, 53], [1, 71, 37]], "husk");
  for (const s of sides) {
    // The facets wrap around the temples. Indigo below, petrol blue on top.
    const eye = (tint: number, pad: number, z: number) => head.rings(tint, [
      [302 - pad, 33, 41, 394 + z, s * 133], [360, 85 + pad, 89 + pad, 382 + z, s * 175],
      [481, 109 + pad, 129 + pad, 337 + z, s * 198], [563, 88 + pad, 116 + pad, 306 + z, s * 190],
      [604 + pad, 44, 49, 287 + z, s * 169]], "plain", 9);
    eye(ink, 12, -35);
    eye(0x124760, 0, 5);
    head.rings(0x238697, [[475, 104, 130, 352, s * 205], [562, 90, 116, 313, s * 191],
      [604, 44, 50, 295, s * 170]], "steel", 9);
    curve(head, ink, [[s * 106, 322, 393, 59], [s * 133, 263, 483, 52], [s * 87, 218, 534, 30], [s * 11, 225, 571, 2]], "steel");
    curve(head, ink, [[s * 68, 568, 354, 27], [s * 106, 712, 331, 21], [s * 263, 825, 200, 12]]);
    head.sweep(amber, [s * 222, 795, 234], [s * 314, 879, 155], [[0, 19], [.38, 29], [1, 3]], "husk");
    for (let j = 0; j < 4; j++) body.tuft(j === 1 ? amber : honey, [s * (50 + 31 * j), 528 - 39 * j, 69],
      [s * (142 + 36 * j), 646 - 72 * j, -159], 71, 51, "fur");
    for (const i of [-1, 0, 1]) {
      const z = i * 142 - 30, knee = 287 - i * i * 43;
      curve(body, ink, [[s * 115, 345, z, 39], [s * knee, 215, z + i * 57, 32],
        [s * (knee + 36), 67 + i * 28, z + i * 158, 18], [s * (knee + 17), 5 + i * i * 16, z + i * 133, 5]], "husk");
      body.rod(amber, [s * (knee - 22), 232, z + i * 43], [s * knee, 207, z + i * 62], 36, 34);
    }
    const wing = joint(s > 0 ? "wing_l" : "wing_r", [s * 117, 513, -33]);
    for (const j of [0, 1]) {
      const start: Point = [s * 117, 513, -33];
      const tip: Point = [s * (798 - 254 * j), 796 - 285 * j, -237 - j * 303];
      const edge = (t: number, d: number): Point => {
        const [x, y, z] = mix(start, tip, t);
        return [x + s * d * (.28 + j * .54), y - d * .64, z + d];
      };
      const width = j ? 96 : 133;
      wing.loft(j ? 0x62abc1 : 0xb0e2e3, [[0, 8], [.41, width * .66], [.77, width], [.93, width * .7], [1, 3]].map(([t, w]) => {
        const [x, y, z] = edge(t, 0);
        return [new Vector3(...edge(t, s * w)), new Vector3(x, y - 12, z), new Vector3(...edge(t, -s * w)), new Vector3(x, y + 17, z)];
      }), "steel");
      curve(wing, j ? 0x32778e : 0x4895a0, [[...start, 18], [...edge(.75, width), 12], [...tip, 3]]);
      const vein = (t: number, d: number): Point => {
        const [x, y, z] = edge(t, d);
        return [x, y + 13, z + 9];
      };
      wing.rod(0x47869e, vein(.07, 0), vein(.97, 0), 9, 3);
      for (const t of [.38, .65]) wing.rod(0x68a4ad, vein(t, 0), vein(t + .22, -width * .76), 7, 3);
    }
  }
};

// Retain the diagonal stride pairs and pivots. The rear hock kicks back,
// while the foreleg has a straighter cannon bone above the split hoof.
function ungulate(joint: Pivot, coat: number, stocking: number, stag: boolean) {
  const half = stag ? 172 : 225, hip = stag ? 557 : 327;
  for (const s of sides) {
    const leg = joint(s > 0 ? "leg_l" : "leg_r", [s * half, hip, -40]);
    for (const d of sides) {
      const x = s * d * half, z = d * 239 - 48, r = stag ? 57 : 88;
      const ankle = z + (d > 0 ? 23 : -18);
      const knee = z + (d > 0 ? -11 : -91);
      leg.rings(coat, [[hip * .55, r, r, knee, x], [hip * .74, r * 1.33, r * 1.42, z + 21, x],
        [hip + 37, r * 1.74, r * 2.06, z, x], [hip + 148, r * 1.33, r * 1.59, z - 14, x * .87],
        [hip + 216, r * .63, r * .81, z, x * .73]], "fur", 7);
      leg.rings(stocking, [[58, r * .84, r, ankle, x], [102, r * .72, r * .76, ankle - 13, x],
        [hip * .51, r * .89, r * .94, knee, x], [hip * .66, r * 1.21, r * 1.28, knee + 29, x]], "fur", 7);
      leg.tuft(stocking, [x, 110, ankle - r * .5], [x, 62, ankle - r * 1.25], r * .41, r * .37, "fur");
      for (const t of sides) {
        const toe = x + t * r * .45;
        leg.rings(ink, [[1, r * .47, r * 1.17, ankle + 28, toe], [32, r * .55, r * 1.27, ankle + 32, toe],
          [93, r * .42, r * .79, ankle - 6, x + t * r * .32]], "rock", 6);
      }
    }
  }
}

const tusk: Design = (body, joint) => {
  const bristle = 0x452433, coat = 0x95422b, sienna = 0xbf572b, tawny = 0xe78640;
  ungulate(joint, coat, bristle, false);
  body.sweep(coat, [0, 491, -612], [0, 561, 302], [[0, 107, 136], [.13, 285, 246],
    [.37, 351, 302], [.72, 406, 372], [.91, 389, 351], [1, 292, 241]], "fur", 10);
  const tail = joint("tail", [0, 536, -515]);
  curve(tail, bristle, [[0, 539, -496, 33], [0, 626, -658, 22], [0, 701, -661, 19]], "fur");
  tail.tuft(sienna, [0, 671, -658], [23, 795, -688], 57, 50, "fur");
  for (let i = 0; i < 6; i++) {
    const z = 179 - i * 112, h = 1053 - i * i * 9;
    body.tuft(i % 2 ? 0x683037 : bristle, [0, h - 286, z], [0, h, z - 174], 149 - 12 * i, 106, "fur");
    for (const s of sides) body.tuft(bristle, [s * 88, h - 248, z], [s * 210, h - 55, z - 218], 85, 72, "fur");
  }
  for (const s of sides) for (let j = 0; j < 3; j++) {
    body.tuft(0x713032, [s * (284 - 24 * j), 719, -78 - 138 * j],
      [s * (383 - 35 * j), 423, -189 - 126 * j], 69, 58, "fur");
  }
  const head = joint("head", [0, 516, 139]);
  head.rings(bristle, [[228, 119, 109, 289], [309, 259, 217, 314], [492, 397, 275, 249],
    [647, 381, 246, 226], [826, 304, 189, 149], [924, 125, 147, 65]], "fur", 10);
  // The bridge slopes into a flattened leather pad. Keep the nostrils on
  // its upper face so the sandward tilt of a charge still shows the muzzle.
  head.sweep(coat, [0, 604, 333], [0, 384, 644], [[0, 239, 192], [.48, 208, 152], [1, 152, 99]], "fur", 9);
  head.sweep(sienna, [0, 733, 375], [0, 449, 669], [[0, 72, 57], [.4, 99, 68], [1, 115, 49]], "fur");
  head.rings(0x5d2d2a, [[294, 99, 58, 616], [341, 151, 89, 631], [447, 171, 92, 626],
    [485, 124, 57, 616]], "husk");
  head.rings(0xad583d, [[345, 134, 39, 665], [421, 158, 52, 661], [467, 128, 47, 650]], "husk");
  head.tuft(tawny, [0, 775, 342], [0, 480, 614], 51, 39, "fur");
  for (const s of sides) {
    head.sweep(ink, [s * 56, 366, 708], [s * 79, 443, 703], [[0, 13, 9], [.52, 35, 16], [1, 23, 12]]);
    head.rings(bristle, [[665, 97, 98, 207, s * 229], [788, 129, 85, 172, s * 304],
      [925, 16, 14, 42, s * 467]], "fur", 6);
    head.tuft(sienna, [s * 274, 750, 254], [s * 441, 911, 86], 78, 27, "fur");
    head.sweep(ink, [s * 88, 555, 528], [s * 319, 642, 366], [[0, 12], [.48, 67, 58], [1, 20]]);
    head.oval(0xffaa24, [s * 202, 597, 505], 31, 18, 19, "plain", 7);
    head.oval(ink, [s * 202, 599, 523], 10, 13, 5, "plain", 5);
    head.rings(coat, [[597, 89, 47, 434, s * 132], [660, 139, 110, 392, s * 164],
      [748, 148, 112, 318, s * 166], [841, 66, 84, 199, s * 117]], "fur");
    for (const j of [0, 1, 2]) {
      head.tuft(j === 1 ? 0xa44726 : 0x823524, [s * (89 + j * 78), 648 + j * 23, 457 - 36 * j],
        [s * (130 + j * 97), 878 - j * 38, 175 - j * 36], 63, 58, "fur");
    }
    for (let i = 0; i < 4; i++) {
      const y = 383 + i * 72;
      head.tuft(i === 2 ? sienna : coat, [s * 159, y + 28, 436], [s * (427 + 36 * i), y - 119 + i * 56, 139 - i * 31], 113, 98, "fur");
      head.tuft(bristle, [s * 286, y, 267], [s * (471 + 19 * i), y - 46 + i * 37, -63], 122, 85, "fur");
    }
    head.tuft(tawny, [s * 177, 522, 489], [s * 398, 571, 275], 43, 38, "fur");
    curve(head, 0xb07740, [[s * 139, 313, 439, 92], [s * 248, 327, 528, 93], [s * 307, 360, 565, 77]], "husk", 8);
    curve(head, cream, [[s * 242, 327, 526, 87], [s * 352, 393, 586, 76], [s * 412, 485, 617, 57],
      [s * 445, 590, 616, 33], [s * 441, 702, 564, 2]], "husk", 8);
  }
};

const briar: Design = (body, joint) => {
  const plum = 0x571635, coral = 0xf35a36;
  body.rings(pine, [[12, 163, 163], [152, 264, 233, -15], [272, 139, 121, -64],
    [408, 92, 97, -140], [615, 164, 141, -87]], "bark");
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * PI / 9, x = sin(a), z = cos(a);
    const p = (r: number, y: number): Point => [r * x, y, .94 * r * z - 18];
    const tip = p(i % 2 ? 478 : 554, i % 2 ? 5 : 26);
    curve(body, pine, [[...p(107, 191), 81], [...p(305, 122), 83], [...tip, 4]], "bark");
    body.tuft(i % 2 ? 0x488533 : jade, p(78, 148), p(480, 223 + 76 * cos(a * 3)), 144, 78, "leaf");
    curve(body, leaf, [[...p(157, 169), 42], [...p(319, 238), 54], [...p(369, 417), 2]], "leaf");
  }
  const head = joint("head", [0, 518, -34]);
  head.oval(plum, [0, 772, -79], 348, 336, 330, "husk", 10);
  for (const s of sides) {
    head.tuft(pine, [s * 98, 674, -213], [s * 261, 1059, -392], 127, 72, "leaf");
    head.tuft(jade, [s * 86, 753, -167], [s * 391, 605, -337], 152, 84, "leaf");
  }
  head.tuft(pine, [0, 576, -249], [0, 1052, -416], 176, 90, "leaf");
  head.tuft(jade, [0, 605, -253], [0, 992, -431], 87, 76, "leaf");
  // The entire flower faces along the shot axis. Fold both sides of each
  // petal around a keel and roll the tip back away from the seed chamber.
  const radial = (a: number, r: number, z: number, offset = 0): Point =>
    [sin(a) * r + cos(a) * offset, 747 + cos(a) * r + z * .16 - sin(a) * offset, z - cos(a) * r * .16];
  for (let i = 0; i < 11; i++) {
    const a = i * 2 * PI / 11, r = 588 + 51 * cos(5 * a) + 24 * sin(a) ** 2;
    const row = (h: number, w: number, z: number, depth: number) =>
      [[0, -depth], [-w, depth * .4], [0, depth], [w, depth * .4]].map(([u, v]) => new Vector3(...radial(a, h, z + v, u)));
    head.loft(i % 2 ? ruby : coral, [row(183, 49, -51, 47), row(335, 147, -10, 99),
      row(r * .83, 106, -44, 76), row(r, 6, -163, 6)], "leaf");
    head.tuft(0xff9134, radial(a, 274, 52), radial(a, r * .83, 4), 43, 29, "husk");
    head.tuft(0x942035, radial(a + .28, 173, -119), radial(a + .28, 484, -269), 117, 67, "leaf");
  }
  const base: Point = [0, 747, 0], axis: Point = [0, 827, 500];
  head.sweep(0x381328, base, axis, [[0, 364], [.42, 308], [.64, 249], [.7, 167]], "husk", 12);
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6;
    curve(head, i % 2 ? 0x9d2532 : ruby, [[...radial(a, 271, 103), 89], [...radial(a, 256, 249), 75],
      [...radial(a, 178, 367), 49], [...radial(a, 103, 413), 5]], "husk", 7);
    head.tuft(gold, radial(a + .26, 247, 262), radial(a + .26, 183, 476), 41, 36);
  }
  head.sweep(amber, base, axis, [[.66, 69], [.8, 104], [.93, 72], [1, 28]], "husk", 8);
  head.sweep(0xffdd55, base, axis, [[.87, 95], [.97, 67], [1.04, 24]], "plain", 8);
};

const buckler: Design = (body, joint) => {
  const cobalt = 0x195385, blue = 0x247fa0, brass = 0xd48b31, navy = 0x122840;
  body.rings(ink, [[104, 179, 204, -72], [222, 376, 403, -65], [367, 417, 465, -81],
    [593, 297, 336, -118]], "husk", 10);
  body.rings(cobalt, [[301, 427, 413, -113], [402, 462, 428, -125], [654, 391, 371, -102],
    [814, 250, 250, -84], [866, 104, 142, -32]], "steel", 12);
  body.rings(blue, [[349, 456, 429, -125], [398, 472, 434, -123]], "steel", 12);
  curve(body, brass, [[0, 345, -539, 16], [0, 625, -467, 28], [0, 789, -324, 33], [0, 863, -17, 42]], "steel");
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const z = -156 - 113 * i;
      body.tuft(0x42beae, [s * (194 - 21 * i), 807 - i * 70, z], [s * (434 - 64 * i), 467, z - 94], 71, 42, "steel");
    }
    const foot = joint(s > 0 ? "leg_l" : "leg_r", [s * 223, 281, 0]);
    for (const i of [-1, 0, 1]) {
      const x = s * (457 - i * i * 23), z = 268 * i - 61;
      const knee: Point = [x, 297 - i * i * 44, z];
      const end: Point = [x + s * 66, 53, z + i * 95];
      foot.rod(navy, [s * 168, 213, i * 157 - 42], knee, 56, 48, "husk");
      foot.sweep(blue, knee, end, [[0, 53], [.29, 72], [1, 29]], "steel");
      foot.oval(brass, knee, 56, 53, 58, "steel", 6);
      foot.tuft(navy, [end[0], 77, end[2]], [end[0] + s * 18, 3, end[2] + 54], 42, 34, "husk");
    }
  }
  const head = joint("head", [0, 481, 61]);
  // A vaulted pronotum overhangs the head like the top of a kite shield.
  // Break the lower edge into two recesses either side of the central keel.
  const arch = (y: number, w: number, d: number, notch: number) =>
    [[0, -1, 0], [-.64, -.83, 0], [-1, -.36, -1], [-.96, .26, -1], [-.75, .76, -.6], [-.36, .93, .24],
      [0, 1, -.46], [.36, .93, .24], [.75, .76, -.6], [.96, .26, -1], [1, -.36, -1], [.64, -.83, 0]]
      .map(([x, z, h]) => new Vector3(x * w, y + notch * h, 141 + z * d));
  head.loft(cobalt, [arch(549, 493, 344, 204), arch(645, 485, 332, 163),
    arch(842, 347, 243, 64), arch(927, 157, 141, 34), arch(937, 48, 53, 3)], "steel");
  head.loft(brass, [arch(529, 492, 347, 206), arch(564, 507, 354, 204), arch(592, 503, 349, 187)], "steel");
  head.rings(navy, [[202, 104, 117, 265], [317, 243, 198, 284], [467, 343, 231, 244],
    [583, 311, 190, 241]], "husk", 10);
  head.rings(ink, [[378, 172, 92, 358], [476, 302, 172, 308], [588, 261, 121, 339]], "plain", 10);
  head.rings(blue, [[272, 62, 51, 416], [393, 152, 104, 389], [538, 78, 89, 391]], "steel");
  for (const s of sides) {
    head.sweep(0xffc648, [s * 111, 461, 462], [s * 262, 494, 389], [[0, 4], [.44, 19, 26], [1, 4]]);
    curve(head, 0x3e9cac, [[s * 88, 908, 162, 31], [s * 252, 832, 287, 43], [s * 394, 669, 304, 38],
      [s * 454, 422, 254, 4]], "steel");
    curve(head, 0xe8bc64, [[s * 217, 317, 284, 76], [s * 311, 257, 386, 57],
      [s * 294, 233, 481, 41], [s * 150, 306, 506, 2]], "husk");
    head.tuft(brass, [s * 316, 533, 344], [s * 354, 202, 249], 95, 61, "steel");
    head.tuft(blue, [s * 363, 583, 291], [s * 373, 274, 246], 91, 41, "steel");
  }
  head.rings(amber, [[385, 21, 23, 465], [558, 89, 106, 436], [754, 105, 155, 357],
    [917, 76, 116, 281], [1004, 44, 53, 302]], "steel");
  for (const s of sides) curve(head, amber, [[0, 869, 286, 73], [s * 50, 1021, 321, 54], [s * 137, 1161, 421, 3]], "steel");
  curve(head, gold, [[0, 454, 499, 15], [0, 613, 519, 34], [0, 793, 484, 33], [0, 993, 346, 4]], "steel");
};

const morel: Design = (body, joint) => {
  const cloth = 0x552b69, fold = 0x331e49, mauve = 0x9e4e96, mint = 0x6bffcf;
  for (const s of sides) {
    const boot = joint(s > 0 ? "leg_l" : "leg_r", [s * 167, 244.8, 0]);
    boot.rings(ink, [[1, 91, 137, 78, s * 153], [52, 107, 164, 77, s * 153],
      [173, 86, 101, -14, s * 153]], "wrap");
  }
  body.rings(fold, [[69, 316, 272, -19], [206, 271, 238, -10], [533, 158, 145, 13],
    [764, 117, 124, 14]], "wrap");
  // Open the travelling cloak at the front with a turned gold hem.
  const skirt = (y: number, w: number, d: number, drop: number) => Array.from({ length: 18 }, (_, i) => {
    const a = i * PI / 9, pleat = i % 2 ? .9 : 1;
    return new Vector3(sin(a) * w * pleat, y + drop * (i === 0 ? 1 : .13 * cos(4 * a)), d * cos(a) * pleat - 29);
  });
  body.loft(cloth, [skirt(106, 402, 336, 282), skirt(231, 339, 290, 211), skirt(503, 238, 226, 62),
    skirt(645, 191, 165, 0)], "husk");
  body.loft(0xe19845, [skirt(137, 399, 333, 265), skirt(161, 387, 325, 251)], "steel");
  for (const s of sides) {
    const wrist: Point = s > 0 ? [390, 518, 142] : [-373, 491, 148];
    body.sweep(cloth, [s * 152, 519, 8], wrist, [[0, 99], [.49, 130], [.94, 151], [1, 144]], "wrap");
    body.rod(mauve, mix([s * 152, 519, 8], wrist, .77), wrist, 154, 147, "husk", 8);
    body.oval(fold, wrist, 132, 137, 70, "husk");
    body.oval(0xbe7549, [wrist[0], wrist[1], wrist[2] + 78], 73, 72, 53, "bark");
    for (let i = -1; i <= 1; i++) {
      const [x, y, z] = wrist;
      if (s > 0) curve(body, 0xe7b57d, [[x - 34, y + 38 * i, z + 76, 25], [x - 4, y + 38 * i, z + 150, 24],
        [x + 54, y + 37 * i, z + 141, 17]], "bark");
      else curve(body, cream, [[x + i * 39, y, z + 61, 28], [x + i * 41, y + 4, z + 137, 24],
        [x + i * 52, y + 89 - i * i * 24, z + 157, 7]], "bark");
    }
    body.tuft(mauve, [s * 159, 548, 182], [s * 114, 274, 241], 92, 38, "husk");
  }
  body.rings(mauve, [[436, 185, 224, 15], [532, 323, 278, 8], [654, 341, 261, -11],
    [685, 232, 191, -17]], "wrap", 10);
  body.tuft(0xdc8193, [233, 649, 123], [-86, 476, 269], 81, 58, "husk");
  body.rod(gold, [0, 514, 248], [0, 514, 323], 94, 78, "steel", 4);
  body.rod(mint, [0, 514, 319], [0, 514, 349], 51, 19, "plain", 4);
  curve(body, bark, [[319, 11, 167, 27], [410, 494, 250, 39], [491, 852, 211, 33], [518, 925, 245, 55]], "bark", 8);
  body.rod(gold, [505, 885, 225], [518, 934, 246], 54, 64, "steel");
  for (const s of sides) curve(body, 0xa35932, [[516, 911, 241, 45], [522 + s * 98, 1002, 241, 29],
    [524 + s * 119, 1080, 222, 16], [524 + s * 74, 1156, 217, 2]], "bark");
  body.rings(0x25c8b0, [[937, 19, 19, 247, 521], [1034, 86, 81, 245, 534],
    [1174, 5, 5, 231, 556]], "plain", 6);
  body.tuft(mint, [532, 1021, 311], [553, 1166, 237], 41, 20);
  const head = joint("head", [0, 642, 0]);
  head.rings(fold, [[574, 169, 157, 22], [722, 259, 219, 19], [924, 301, 231, 10],
    [1025, 193, 184, -5]], "husk", 10);
  head.rings(0x130e27, [[597, 49, 43, 187], [741, 211, 114, 153], [919, 234, 123, 126],
    [973, 172, 81, 113]], "plain", 10);
  for (const s of sides) {
    head.tuft(0x743580, [s * 209, 913, 138], [s * 163, 580, 195], 80, 52, "husk");
    head.rings(0x39d9b0, [[708, 2, 3, 267, s * 83], [782, 33, 22, 261, s * 92],
      [866, 3, 4, 248, s * 111]], "plain", 6);
    head.tuft(0xbeffdb, [s * 92, 800, 278], [s * 84, 730, 269], 17, 9);
  }
  const { layer, at } = brim(head, [0, 917, -58], .36, 14, .95);
  layer(0xf2be80, [[-59, 215, 195], [-32, 396, 315], [4, 495, 404]]);
  layer(0x723589, [[0, 507, 413], [66, 481, 388], [198, 339, 283, -7], [383, 244, 211, -17],
    [520, 165, 148, -92], [572, 89, 79, -199], [556, 14, 13, -341]]);
  layer(0xd66b79, [[66, 488, 394], [117, 441, 362], [135, 408, 335]]);
  for (let i = 0; i < 14; i++) {
    const a = i * PI / 7;
    head.rod(cream, at(a, -54, 219, 196), at(a, 0, 491, 394), 18, 7, "husk");
  }
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4;
    for (const j of [0, 1]) {
      const h = 247 + 150 * j;
      const p = at(a + j * .38, h, 290 - 83 * j, 248 - 62 * j, -8 - 26 * j);
      const end = at(a + j * .38, h + 19, 310 - 84 * j, 265 - 64 * j, -8 - 26 * j);
      head.sweep(0x994a8f, p, end, [[0, 84], [1, 64]], "husk", 6);
      head.rod(fold, mix(p, end, .75), mix(p, end, 1.05), 38, 41, "husk");
    }
  }
  head.rod(gold, [-331, 1470, -257], [-344, 1383, -238], 13, 17);
  head.oval(gold, [-344, 1367, -239], 49, 61, 51, "steel");
};

const antler: Design = (body, joint) => {
  const coat = 0x476d46, moss = 0x89af38, dark = 0x193e32, fawn = 0xdac287;
  ungulate(joint, coat, dark, true);
  body.sweep(coat, [0, 642, -532], [0, 647, 343], [[0, 94, 109], [.19, 232, 210],
    [.44, 181, 162], [.75, 242, 238], [.91, 234, 236], [1, 133, 163]], "fur", 10);
  body.sweep(dark, [0, 566, 142], [0, 1024, 301], [[0, 198, 174], [.42, 193, 194],
    [.78, 124, 136], [1, 148, 134]], "fur", 9);
  body.tuft(cream, [0, 656, -427], [0, 883, -699], 91, 69, "fur");
  body.tuft(dark, [0, 715, -418], [0, 889, -684], 71, 54, "fur");
  body.tuft(fawn, [0, 863, 329], [0, 463, 366], 137, 60, "fur");
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const y = 878 - 76 * i;
      const tip: Point = [s * (241 + 27 * i), y - 122, -106 - 28 * i];
      body.tuft(i % 2 ? jade : moss, [s * 86, y, 253], tip, 118, 74, "leaf");
      body.tuft(leaf, [s * 134, y + 33, 201], tip, 24, 19, "leaf");
      body.tuft(i % 2 ? pine : 0x5c912b, [s * 132, y, 261], [s * (202 - i * 13), y - 229, 355 - 24 * i], 78, 50, "leaf");
    }
    for (const [z, y, x] of [[-104, 714, 181], [-181, 692, 185], [-263, 747, 197], [-358, 701, 221], [-407, 760, 177]])
      body.rod(cream, [s * (x - 43), y - 21, z], [s * (x + 6), y, z], 26, 19, "fur", 6);
  }
  const head = joint("head", [0, 880, 232]);
  // Long wedge of skull from poll to nose. Pale markings frame the eyes as
  // they turn around the narrow cheeks, leaving the centre of the face clear.
  head.rings(coat, [[843, 64, 76, 503], [944, 146, 164, 394], [1034, 203, 202, 324],
    [1136, 187, 178, 297], [1202, 106, 112, 267]], "fur", 10);
  head.sweep(fawn, [0, 993, 424], [0, 877, 613], [[0, 124, 94], [.64, 96, 77], [1, 83, 53]], "fur", 8);
  head.sweep(0x748d4b, [0, 1111, 418], [0, 934, 608], [[0, 80, 78], [.55, 63, 59], [1, 66, 32]], "fur");
  head.rings(ink, [[861, 24, 19, 635], [903, 77, 48, 623], [934, 61, 42, 615]], "husk", 8);
  head.tuft(cream, [0, 1143, 464], [0, 963, 588], 28, 19, "fur");
  head.tuft(gold, [0, 1103, 476], [0, 1246, 340], 41, 32, "leaf");
  for (const s of sides) {
    head.sweep(fawn, [s * 68, 966, 524], [s * 199, 1046, 337], [[0, 12], [.48, 58, 47], [1, 23]], "fur");
    const lid = (w: number, h: number, depth: number, slope: number) => {
      const rim = [[-1, 0], [-.41, -.86], [.28, -1], [1, 0], [.32, .86], [-.4, 1]].map(([u, v]) =>
        new Vector3(s * (136 + u * w + depth), 1035 + u * slope + v * h, 454 - u * w + depth));
      // Flip the winding on the other cheek so both eyes face outwards.
      return s > 0 ? rim : rim.reverse();
    };
    head.loft(ink, [lid(76, 47, -17, 36), lid(65, 36, 11, 36)]);
    head.loft(0xffb832, [lid(45, 25, 10, 22), lid(37, 20, 15, 18)]);
    head.loft(ink, [lid(22, 9, 14, 3), lid(18, 7, 18, 3)]);
    head.tuft(dark, [s * 99, 1073, 458], [s * 224, 1123, 264], 55, 54, "fur");
    head.tuft(pine, [s * 109, 1045, 259], [s * 530, 1190, 154], 118, 80, "fur");
    head.tuft(fawn, [s * 185, 1065, 327], [s * 487, 1186, 176], 84, 41, "fur");
    head.tuft(moss, [s * 174, 996, 267], [s * 361, 865, 121], 56, 49, "leaf");
    // Sweep the beams outwards, then back in. The brow tines point forward
    // and the upper tines rake back to keep the crown open in profile.
    curve(head, 0xbd7027, [[s * 94, 1129, 271, 72], [s * 189, 1244, 204, 58],
      [s * 341, 1313, 108, 42], [s * 466, 1402, 31, 33]], "bark", 7);
    curve(head, 0xffce65, [[s * 307, 1298, 123, 47], [s * 459, 1388, 36, 38],
      [s * 507, 1525, -31, 25], [s * 478, 1634, -93, 2]], "bark", 7);
    curve(head, cream, [[s * 178, 1221, 212, 47], [s * 223, 1348, 259, 31],
      [s * 198, 1456, 342, 4]], "husk");
    curve(head, gold, [[s * 313, 1296, 116, 41], [s * 365, 1423, 51, 33],
      [s * 341, 1575, 42, 2]], "bark");
    curve(head, cream, [[s * 440, 1377, 61, 38], [s * 569, 1441, 91, 29],
      [s * 655, 1540, 166, 3]], "husk");
    head.tuft(jade, [s * 331, 1313, 122], [s * 227, 1477, 118], 42, 24, "leaf");
    head.tuft(moss, [s * 445, 1387, 73], [s * 585, 1332, 144], 39, 24, "leaf");
  }
};

const designs: Record<string, Design> = { cap, wasp, tusk, briar, buckler, morel, antler };

export const isGrove = (id: string) => id === "bud" || id === "lynx" || id === "timber" || Object.hasOwn(designs, id);

export function grove(id: string) {
  if (id === "timber") return oldBough();
  if (id === "bud") return snapbud();
  if (id === "lynx") return fernLynx();
  if (!Object.hasOwn(designs, id)) throw new Error(`Unknown grove creature: ${id}`);
  const root = new Sculpture();
  root.name = id;
  designs[id](root.body, (name, pivot) => new Joint(name, pivot, root));
  return root.finish();
}
