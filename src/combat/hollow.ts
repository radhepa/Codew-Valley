import { Vector3 } from "three";
import { hammerstone } from "./hammerstone.ts";
import { Joint, Sculpture, mix, sides, type Point } from "./sculpt.ts";

const { sin, cos, PI } = Math;
const ink = 0x1c162c, iron = 0x39364f, slate = 0x656885, cream = 0xffe6af;
const brass = 0xd88932, sun = 0xffbf29, mint = 0x50ebc6, ice = 0xb9ffed;
type Design = (body: Joint, joint: (name: string, pivot: Point) => Joint) => void;
type Finish = Parameters<Joint["loft"]>[2];
const limb = (s: number) => s > 0 ? "leg_l" : "leg_r";
const wing = (s: number) => s > 0 ? "wing_l" : "wing_r";

// Turn the cross section along the spine, keeping the seam on the same
// side as a claw closes or a feeler curls back over itself.
type Knot = [x: number, y: number, z: number, radius: number];
function bend(part: Joint, color: number, path: Knot[], paint: Finish = "plain", n = 6) {
  const spine = path.map(([x, y, z]) => new Vector3(x, y, z));
  let u = new Vector3(1, 0, 0);
  part.loft(color, spine.map((p, i) => {
    const axis = (spine[i + 1] ?? p).clone().sub(spine[i - 1] ?? p).normalize();
    if (Math.abs(axis.dot(u)) > .98) u = Math.abs(axis.y) < .9 ? new Vector3(0, 1, 0) : new Vector3(0, 0, 1);
    const v = u.clone().cross(axis).normalize();
    u = axis.clone().cross(v);
    return Array.from({ length: n }, (_, k) => {
      const a = (k + .5) * 2 * PI / n, r = path[i][3];
      return p.clone().addScaledVector(u, r * sin(a)).addScaledVector(v, r * cos(a));
    });
  }), paint);
}

// Bevel a convex outline in its own plane. Mirror the winding as well as
// the coordinates so the front of both wings (or cheeks) catches the sun.
type Plane = (x: number, y: number, depth: number) => Point;
type Outline = [number, number][];
function relief(part: Joint, s: number, plane: Plane, color: number, shape: Outline,
  back: number, front: number, scale = .9, paint: Finish = "plain") {
  const x = shape.reduce((sum, p) => sum + p[0], 0) / shape.length;
  const y = shape.reduce((sum, p) => sum + p[1], 0) / shape.length;
  part.loft(color, [[back, 1], [front, scale]].map(([z, r]) => {
    const row = shape.map(([a, b]) => new Vector3(...plane(x + (a - x) * r, y + (b - y) * r, z)));
    return s > 0 ? row : row.reverse();
  }), paint);
}

const crab: Design = (b, joint) => {
  const rust = 0x9a3036, red = 0xe04529, coral = 0xff8241;
  b.rings(rust, [[188, 227, 214], [273, 401, 314], [450, 467, 380], [506, 396, 337]], "husk", 10);
  b.rings(0xffb865, [[196, 132, 128, 127], [276, 282, 187, 158], [370, 317, 192, 177]], "husk");
  // The rostrum drops between two recesses in the shelf of rock.
  const shelf = (w: number, y: number, d: number, drop: number) =>
    [[0, -1, 0], [-.7, -.8, 0], [-1, -.24, -1], [-.93, .43, -1], [-.65, .81, -.6], [-.36, .93, .23],
      [0, 1, -.59], [.36, .93, .23], [.65, .81, -.6], [.93, .43, -1], [1, -.24, -1], [.7, -.8, 0]]
      .map(([x, z, h]) => new Vector3(x * w, y + h * drop, z * d - 43));
  b.loft(iron, [shelf(478, 545, 435, 124), shelf(524, 603, 462, 136)], "rock");
  b.loft(slate, [shelf(531, 599, 466, 116), shelf(445, 690, 399, 91), shelf(251, 758, 231, 33)], "rock");
  b.rings(0x239997, [[685, 110, 119, -121, -60], [855, 95, 83, -162, -109], [961, 3, 3, -183, -125]], "steel", 5);
  b.tuft(mint, [-67, 719, -58], [-125, 960, -183], 64, 55);
  b.tuft(ice, [35, 694, -89], [163, 887, -154], 85, 72);
  for (const s of sides) {
    b.tuft(0x8591a0, [s * 95, 733, 75], [s * 399, 583, 225], 85, 55, "rock");
    b.tuft(iron, [s * 256, 649, -131], [s * 567, 486, -239], 122, 95, "rock");
    b.tuft(slate, [s * 251, 702, -132], [s * 565, 501, -230], 111, 89, "rock");
    const legs = joint(limb(s), [s * 280, 330, 0]);
    for (const i of [-1, 0, 1]) {
      const x = 614 - i * i * 91, z = i * 202 - 103;
      bend(legs, red, [[s * 260, 301, z * .7, 62], [s * x, 343, z, 72], [s * (x + 33), 278, z + 42 * i, 69]], "husk");
      bend(legs, iron, [[s * (x + 13), 331, z, 75], [s * (x + 71), 184, z + 94 * i, 59],
        [s * (x + 89), 1, z + 156 * i, 4]], "rock");
    }
    b.rod(coral, [s * 127, 383, 302], [s * 178, 486, 419], 51, 45, "husk");
    b.oval(ink, [s * 181, 517, 423], 54, 60, 54, "steel", 7);
    b.tuft(rust, [s * 89, 377, 349], [s * 13, 278, 416], 47, 41, "husk");
    b.tuft(coral, [s * 58, 399, 354], [s * 15, 350, 489], 29, 22);
    // One crusher and one smaller cutting claw, both open towards the bite.
    const r = s < 0 ? 1 : .79;
    bend(b, rust, [[s * 341, 337, 86, 96], [s * 551, 295, 192, 99], [s * 584, 387, 390, 112]], "husk");
    const p = (x: number, y: number, z: number, w: number): Knot => [s * (543 + x * r), 418 + y * r, 398 + z * r, w * r];
    bend(b, red, [p(5, -97, -102, 103), p(9, 0, -4, 201), p(42, 122, 29, 171),
      p(100, 227, 77, 100), p(76, 341, 121, 71)], "husk", 8);
    bend(b, coral, [p(-94, 8, 24, 99), p(-154, 86, 80, 95), p(-186, 193, 137, 65)], "husk");
    bend(b, cream, [p(84, 302, 105, 75), p(44, 380, 129, 52), p(-88, 437, 182, 2)], "husk");
    bend(b, cream, [p(-181, 161, 121, 69), p(-202, 223, 137, 47), p(-172, 316, 180, 2)], "husk");
  }
};

const moth: Design = (b, joint) => {
  const dusk = 0x41285f, violet = 0x8756bd, lilac = 0xc48aea;
  b.sweep(dusk, [0, 65, -287], [0, 630, 60], [[0, 31], [.23, 129], [.65, 154], [1, 109]], "fur", 9);
  b.sweep(mint, [0, 22, -288], [0, 221, -201], [[0, 14], [.47, 91], [.81, 127]], "steel");
  b.oval(cream, [0, 562, 74], 253, 205, 247, "fur", 9);
  const h = joint("head", [0, 610, 80]);
  h.rings(dusk, [[526, 68, 74, 245], [613, 169, 119, 247], [775, 186, 177, 194],
    [855, 96, 112, 174]], "fur");
  h.tuft(lilac, [0, 834, 262], [0, 624, 387], 85, 49, "fur");
  for (const s of sides) {
    h.rings(0x18152f, [[569, 42, 55, 307, s * 122], [619, 91, 94, 290, s * 152],
      [727, 108, 127, 267, s * 164], [789, 83, 108, 238, s * 152], [826, 21, 39, 228, s * 141]], "steel", 9);
    h.rings(0x295167, [[732, 106, 126, 270, s * 166], [793, 82, 103, 242, s * 152],
      [824, 22, 39, 230, s * 143]], "steel", 9);
    h.tuft(lilac, [s * 47, 817, 155], [s * 145, 895, 31], 81, 47, "fur");
    h.tuft(cream, [s * 82, 615, 331], [s * 29, 490, 408], 39, 34, "fur");
    bend(h, dusk, [[s * 74, 789, 228, 22], [s * 144, 953, 197, 17], [s * 340, 1133, 92, 6]]);
    for (let i = 0; i < 6; i++) {
      const x = 131 + i * 34, y = 935 + i * 32, z = 205 - i * 18;
      h.tuft(i < 4 ? sun : cream, [s * x, y, z], [s * (x - 24 + i * 10), y + 122 - i * 10, z - 52], 22, 13);
      h.tuft(brass, [s * x, y, z], [s * (x + 102 - i * 7), y + 11, z + 9], 19, 14);
    }
    for (let i = 0; i < 4; i++) b.tuft(cream, [s * (65 + i * 40), 572, 213 - i * 48],
      [s * (98 + i * 65), 384 + i * 31, 275 - i * 74], 77, 62, "fur");
    for (const i of [-1, 0, 1]) bend(b, dusk, [[s * 107, 497, 85 + i * 63, 25],
      [s * (214 + i * 41), 366, 167 + i * 117, 16], [s * (153 + i * 32), 264, 217 + i * 143, 4]]);
    const w = joint(wing(s), [s * 100, 510, -70]);
    const vane: Plane = (x, y, depth) => [s * x, y, -43 - .21 * (x - 100) - .226 * (y - 510) + depth];
    const fore: Outline = [[92, 504], [385, 476], [683, 555], [861, 727], [914, 935], [882, 1067], [640, 1036], [383, 898], [178, 681]];
    relief(w, s, vane, dusk, fore, -31, 12, .96, "husk");
    relief(w, s, vane, violet, fore, 8, 21, .78, "husk");
    // A darker echo of the markings on the underside as the wing lifts.
    relief(w, s, vane, 0x654286, [[173, 549], [525, 541], [761, 725], [846, 1006], [618, 955], [364, 826]], -39, -30, 1.02, "husk");
    relief(w, s, vane, lilac, [[184, 549], [448, 536], [727, 681], [854, 996], [617, 945], [366, 833]], 21, 26);
    for (const [x, y] of [[740, 606], [828, 708], [566, 972], [414, 902]])
      w.rod(violet, vane(181, 557, 28), vane(x, y, 28), 10, 3, "husk", 4);
    w.rod(cream, vane(410, 883, 28), vane(618, 994, 28), 12, 4, "husk", 4);
    // Crescent windows and a short row of pale scales on the leading edge.
    for (const [x, y, r, c, z] of [[596, 789, 140, dusk, 28], [596, 789, 120, ice, 36], [630, 821, 94, dusk, 44],
      [596, 789, 117, 0x72bfc3, -39], [630, 821, 94, dusk, -45]]) {
      relief(w, s, vane, c, Array.from({ length: 12 }, (_, i) =>
        [x + r * cos(i * PI / 6), y + r * sin(i * PI / 6)]), z - 5, z, .98);
    }
    for (const [x, y, r] of [[364, 665, 49], [737, 935, 28], [797, 961, 19]]) {
      relief(w, s, vane, sun, [[x - r * .61, y], [x, y - r], [x + r * .61, y], [x, y + r]], 27, 42);
    }
    const hind: Plane = (x, y, d) => [s * x, y, -78 - .36 * (x - 126) + .17 * (y - 480) + d];
    const fan: Outline = [[106, 514], [229, 322], [485, 186], [689, 219], [753, 376], [544, 529]];
    relief(w, s, hind, dusk, fan, -31, 24, .93, "husk");
    relief(w, s, hind, violet, fan, 22, 39, .74, "husk");
    const scale: Outline = [[315, 408], [486, 280], [602, 332], [511, 389]];
    relief(w, s, hind, 0x72bfc3, scale, -39, -28);
    relief(w, s, hind, mint, scale, 39, 45);
    bend(w, violet, [[s * 458, 276, -228, 78], [s * 554, 163, -273, 52],
      [s * 541, 66, -307, 29], [s * 653, 5, -328, 2]], "husk");
  }
};

const ram: Design = (b, joint) => {
  const wool = 0xffdc99, honey = 0xd59956, umber = 0x683735;
  b.sweep(honey, [0, 581, -580], [0, 622, 293], [[0, 175, 205], [.24, 335, 328],
    [.56, 303, 342], [.82, 366, 389], [1, 264, 285]], "fur", 10);
  b.tuft(cream, [0, 749, -467], [0, 573, -715], 127, 105, "fur");
  for (let i = 0; i < 3; i++) {
    const z = 85 - i * 231;
    b.oval(wool, [0, 791, z], 351 - i * 19, 281 - i * 30, 248, "fur", 9);
    for (const s of sides) {
      b.oval(i === 1 ? honey : wool, [s * (257 - i * 20), 665, z], 174, 222, 197, "fur");
      b.tuft(wool, [s * 269, 735, z], [s * 301, 423, z - 116], 133, 111, "fur");
    }
  }
  const h = joint("head", [0, 720, 190]);
  h.rings(umber, [[514, 88, 99, 437], [644, 189, 177, 396], [835, 265, 213, 342],
    [978, 246, 186, 294], [1063, 134, 123, 239]], "fur", 10);
  h.sweep(0xac5f38, [0, 868, 436], [0, 566, 614], [[0, 127, 112], [.6, 144, 94], [1, 126, 75]], "fur");
  h.rings(ink, [[495, 46, 32, 639], [558, 121, 68, 623], [612, 105, 47, 630]], "husk");
  h.tuft(wool, [0, 963, 499], [0, 641, 647], 49, 32, "fur");
  h.oval(cream, [0, 1051, 315], 237, 176, 208, "fur", 9);
  for (const s of sides) {
    const leg = joint(limb(s), [s * 196, 400, 0]);
    for (const i of sides) {
      const z = i * 254 - 70, x = s * 203, knee = z - (i < 0 ? 98 : 12);
      leg.rings(umber, [[71, 65, 69, z, x], [219, 77, 77, knee, x], [318, 92, 97, knee + 19, x],
        [489, 148, 147, z + 43, x], [638, 122, 116, z, x]], "fur", 7);
      for (const t of sides) leg.rings(iron, [[1, 53, 122, z + 34, x + t * 49], [38, 59, 120, z + 34, x + t * 49],
        [112, 46, 85, z, x + t * 33]], "rock", 6);
    }
    h.tuft(honey, [s * 112, 559, 566], [s * 66, 358, 459], 74, 61, "fur");
    const cheek: Plane = (x, y, d) => [s * (177 + x + d * .75), 805 + y, 491 - x * .86 + d];
    relief(h, s, cheek, ink, [[-74, -19], [-29, -52], [33, -36], [88, 49], [8, 51], [-45, 30]], -39, 17, .85);
    relief(h, s, cheek, sun, [[-38, -4], [-16, -26], [16, -21], [39, 14], [15, 28], [-25, 20]], 17, 23);
    relief(h, s, cheek, ink, [[-27, -6], [22, -6], [30, 6], [-22, 8]], 23, 26);
    h.tuft(umber, [s * 106, 889, 472], [s * 256, 934, 348], 79, 72, "fur");
    h.tuft(cream, [s * 84, 1092, 419], [s * 93, 892, 529], 94, 74, "fur");
    h.tuft(umber, [s * 205, 786, 278], [s * 495, 667, 114], 95, 52, "fur");
    // Curled striated horns. A common centreline keeps the brass collars
    // square to each turn, including the tight inward hook at the end.
    const section = (i: number, pad = 0) => {
      const a = .77 + i * .389, r = 298 - i * i * 1.12, width = Math.max(2, 149 - 5 * i - Math.max(0, i - 11) ** 2 * 4.6) + pad;
      return Array.from({ length: 8 }, (_, k) => {
        const angle = (k + .5) * PI / 4, rho = r + width * cos(angle);
        return new Vector3(s * (249.25 + i * 14) + width * sin(angle), 866 + rho * sin(a), 301 + rho * cos(a));
      });
    };
    const root = section(0).map(p => new Vector3(p.x * .67, 944, 367 + (p.z - 515) * .84));
    h.loft(iron, [root, section(0)], "rock");
    for (let i = 0; i < 15; i++) {
      const band = i === 4 || i === 5;
      h.loft(band ? brass : i % 2 ? slate : iron, [section(i), section(i + .23, i > 11 ? 3 : 9),
        section(i + 1)], band ? "steel" : "rock");
    }
  }
};

const kiln: Design = (b, joint) => {
  const clay = 0xc64b29, glaze = 0x138381, coal = 0x442338;
  b.rings(clay, [[143, 239, 239], [198, 264, 264], [363, 394, 394], [454, 431, 431]], "rock", 12);
  b.rings(glaze, [[226, 305, 305], [257, 347, 347], [344, 399, 399]], "steel", 12);
  b.rings(brass, [[337, 397, 397], [365, 413, 413]], "steel", 12);
  // A recessed firebox behind a row of terracotta ribs. The gaps are
  // open all the way around the furnace, visible from the back as well.
  b.rings(coal, [[422, 416, 416], [647, 411, 411], [718, 359, 359]], "rock", 16);
  b.rings(0xff5a11, [[451, 419, 419], [559, 421, 421], [683, 390, 390]], "plain", 16);
  b.rings(sun, [[470, 425, 425], [601, 418, 418]], "plain", 16);
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8;
    const p = (r: number, y: number): Point => [r * sin(a), y, r * cos(a)];
    const rib = (y: number, r: number, width: number) =>
      [[-1, -83], [-1, 0], [-.72, 11], [.72, 11], [1, 0], [1, -83]].map(([u, v]) =>
        new Vector3((r + v) * sin(a) + u * width * cos(a), y, (r + v) * cos(a) - u * width * sin(a)));
    b.loft(clay, [rib(426, 448, 77), rib(493, 460, 55), rib(616, 441, 41), rib(700, 422, 77)], "rock");
    if (i % 2) b.rod(cream, p(363, 296), p(388, 282), 41, 36, "steel", 4);
  }
  b.rings(clay, [[371, 411, 411], [435, 478, 478], [464, 472, 472]], "rock", 16);
  b.rings(0xe56331, [[664, 457, 457], [735, 464, 464], [848, 292, 292]], "rock", 16);
  b.rings(brass, [[664, 466, 466], [692, 473, 473]], "steel", 16);
  for (const s of sides) {
    const leg = joint(limb(s), [s * 176, 230, 0]);
    leg.rings(iron, [[1, 135, 171, 36, s * 182], [57, 147, 176, 35, s * 182],
      [117, 111, 111, -12, s * 176], [237, 89, 93, 0, s * 176]], "rock");
    bend(b, glaze, [[s * 302, 719, 0, 80], [s * 457, 849, 0, 81], [s * 557, 762, 0, 70],
      [s * 545, 611, 0, 63], [s * 397, 484, 0, 58]], "steel", 8);
  }
  // Brass-lined flue on the firing axis.
  b.rod(coal, [0, 564, 342], [0, 563, 584], 161, 146, "rock", 10);
  b.rod(brass, [0, 563, 501], [0, 563, 593], 164, 154, "steel", 10);
  b.rod(ink, [0, 563, 591], [0, 563, 598], 121, 114, "plain", 10);
  b.rod(0xfb4915, [0, 563, 596], [0, 563, 603], 81, 72, "plain", 10);
  b.rod(sun, [0, 563, 604], [0, 563, 609], 47, 40, "plain", 9);
  const h = joint("head", [0, 840, 0]);
  h.rings(clay, [[780, 296, 296], [929, 239, 239], [986, 256, 256]], "rock", 12);
  h.rings(glaze, [[915, 276, 276], [957, 326, 326], [1038, 337, 337], [1052, 308, 308]], "steel", 12);
  h.rod(coal, [0, 1049, 0], [0, 1056, 0], 263, 258, "plain", 12);
  h.rod(0xff6211, [0, 1054, 0], [0, 1062, 0], 202, 198, "plain", 12);
  h.rings(0xff7a0d, [[1059, 142, 148], [1148, 119, 113, -29, -41], [1242, 71, 61, -65, 8],
    [1320, 2, 2, -115, -36]], "plain", 7);
  h.tuft(sun, [0, 1060, 84], [89, 1241, -22], 86, 57);
  h.tuft(cream, [-18, 1057, 131], [-91, 1190, 73], 47, 44);
};

const shell: Design = (b, joint) => {
  const jade = 0x219a83, deep = 0x145267, blue = 0x296aa2;
  // Ripple the edge of the foot, tapering behind the shell.
  const foot = (y: number, w: number, d: number, wave: number) => Array.from({ length: 24 }, (_, i) => {
    const a = i * PI / 12, r = w * (1 + .23 * cos(a));
    return new Vector3(sin(a) * r, y + sin(7 * a) * wave, d * cos(a) - 30);
  });
  b.loft(deep, [foot(3, 317, 571, 2), foot(71, 353, 598, 24), foot(159, 325, 556, 14)], "husk");
  b.loft(mint, [foot(83, 362, 610, 25), foot(125, 356, 595, 24), foot(221, 297, 542, 11)], "husk");
  b.rings(jade, [[134, 334, 513, -56], [244, 303, 480, -22], [377, 218, 367, -60]], "husk", 10);
  b.sweep(iron, [-398, 615, -136], [398, 615, -136], [[0, 267], [.15, 417],
    [.34, 469], [.66, 469], [.85, 417], [1, 267]], "rock", 14);
  const h = joint("head", [0, 237, 341]);
  h.rings(jade, [[104, 132, 131, 392], [205, 201, 178, 430], [344, 185, 165, 455],
    [449, 225, 155, 438], [502, 134, 126, 425]], "husk", 10);
  h.rings(0x62dfac, [[152, 74, 42, 561], [242, 137, 68, 571], [335, 103, 62, 584],
    [412, 66, 41, 573], [491, 29, 33, 529]], "husk", 8);
  h.tuft(ice, [0, 446, 589], [0, 276, 653], 38, 24);
  for (const s of sides) {
    bend(h, jade, [[s * 101, 391, 443, 76], [s * 173, 508, 480, 43], [s * 221, 678, 494, 26],
      [s * 296, 765, 530, 36]], "husk");
    h.oval(ink, [s * 299, 779, 535], 49, 61, 52, "steel");
    bend(h, mint, [[s * 84, 325, 551, 36], [s * 174, 314, 621, 23], [s * 256, 378, 647, 7]]);
    h.oval(0x97ffd2, [s * 99, 446, 563], 39, 26, 23, "husk", 5);
    h.oval(mint, [s * 145, 416, 542], 19, 21, 20, "husk", 5);
    bend(b, slate, [[s * 71, 302, 167, 37], [s * 116, 508, 310, 42], [s * 117, 714, 317, 57],
      [s * 111, 885, 257, 49], [s * 46, 1064, 59, 36]], "rock", 7);
    b.tuft(0x2ebaaa, [s * 112, 671, 344], [s * 157, 926, 211], 42, 35, "steel");
    b.rod(blue, [s * 335, 615, -136], [s * 414, 615, -136], 360, 310, "rock", 14);
    const spiral: Knot[] = [];
    for (let i = 0; i <= 25; i++) {
      const a = i * .426, r = 15 + i * 15;
      spiral.push([s * (434 - Math.max(0, i - 18) ** 2 * 3), 615 + r * cos(a), -136 + r * sin(a), 16 + i * 1.22]);
    }
    bend(b, mint, spiral, "steel");
    bend(b, ice, spiral.slice(0, 9).map(([x, y, z, r]) => [x + s * 8, y, z, r]), "steel");
  }
  // A seam of sea glass breaks through the rough stone along the keel.
  for (const [x, y, z, dx, dy, dz, w] of [[-61, 938, -167, -157, 1356, -224, 148], [67, 898, -307, 186, 1186, -518, 128],
    [49, 901, 41, 143, 1174, 236, 127], [114, 959, -91, 247, 1249, -109, 89], [-129, 892, -356, -216, 1116, -501, 74]]) {
    b.sweep(0x24b5b0, [x, y, z], [dx, dy, dz], [[0, w * .63], [.27, w], [.54, w * .86], [1, 3]], "steel", 6);
    b.sweep(mint, [x, y, z], [dx, dy, dz], [[.51, w * .9], [.6, w * .81], [1, 4]], "plain", 6);
    b.tuft(ice, [x, y + 76, z + w * .69], [dx, dy, dz], w * .3, w * .26);
  }
};

const newt: Design = (b, joint) => {
  const red = 0xb62d2d, coral = 0xf65423, wine = 0x602036;
  b.sweep(red, [0, 286, -473], [0, 361, 298], [[0, 108, 123], [.24, 233, 191],
    [.59, 204, 167], [.87, 256, 189], [1, 178, 112]], "husk", 9);
  for (let i = 0; i < 5; i++) {
    const z = 103 - i * 104;
    b.tuft(i % 2 ? coral : sun, [0, 434, z], [0, 677 - i * 29, z - 151], 72, 71, "husk");
    for (const s of sides) b.oval(i % 2 ? wine : sun, [s * 146, 460 - i * 12, z], 41, 26, 50, "husk", 6);
  }
  const tail = joint("tail", [0, 327, -337]);
  bend(tail, red, [[0, 333, -307, 165], [-96, 282, -514, 142], [-173, 357, -679, 97],
    [-166, 532, -768, 64], [-59, 688, -816, 21]], "husk", 8);
  tail.rings(coral, [[482, 48, 66, -751, -149], [637, 128, 78, -790, -98],
    [801, 86, 68, -829, -2], [976, 3, 3, -939, -64]], "husk", 6);
  tail.tuft(sun, [-121, 572, -741], [56, 872, -817], 72, 47);
  tail.tuft(cream, [-84, 615, -698], [-18, 781, -786], 39, 31);
  const h = joint("head", [0, 446, 169]);
  h.rings(sun, [[238, 133, 124, 314], [305, 283, 245, 351], [379, 339, 310, 351]], "husk", 12);
  h.rings(wine, [[346, 313, 277, 366], [375, 351, 312, 357], [411, 312, 305, 358]], "plain", 12);
  h.rings(coral, [[368, 346, 312, 364], [427, 367, 327, 348], [536, 339, 264, 301],
    [598, 187, 137, 239]], "husk", 12);
  for (const s of sides) {
    const leg = joint(limb(s), [s * 173, 278, 0]);
    for (const i of sides) {
      const z = 223 * i - 51, foot = i > 0 ? 377 : 431;
      bend(leg, red, [[s * 136, 283, z, 106], [s * 329, 226, z - 77 * i, 94], [s * foot, 85, z + 10 * i, 62]], "husk");
      leg.oval(coral, [s * foot, 72, z + 17 * i], 93, 54, 79, "husk", 6);
      for (const j of [-1, 0, 1]) {
        const x = s * (foot + 36 + 76 * j), end = z + i * (182 - 39 * j * j);
        bend(leg, brass, [[s * (foot + j * 31), 73, z + 30 * i, 32], [x, 28, end, 21], [x + 14 * s, 12, end + 35 * i, 11]], "plain", 5);
      }
    }
    for (const [x, y, z, w] of [[54, 589, 342, 29], [102, 570, 400, 24], [126, 542, 469, 15]])
      h.oval(0xffa329, [s * x, y, z], w, 12, w, "plain", 5);
    h.oval(wine, [s * 94, 468, 628], 19, 14, 25, "plain", 5);
    h.rings(red, [[440, 106, 122, 419, s * 226], [539, 133, 134, 387, s * 231],
      [612, 103, 110, 347, s * 224], [638, 46, 61, 305, s * 197]], "husk");
    const temple: Plane = (x, y, d) => [s * (239 + x + .63 * d), 551 + y + .41 * d, 471 - .74 * x - .51 * y + d];
    relief(h, s, temple, wine, [[-91, -18], [-41, -69], [39, -52], [91, 33], [36, 72], [-44, 49]], -31, 18);
    relief(h, s, temple, ink, [[-71, -13], [-35, -51], [31, -39], [74, 24], [25, 52], [-37, 36]], 17, 29);
    relief(h, s, temple, sun, [[-44, -8], [-18, -25], [24, -19], [47, 16], [12, 27], [-25, 17]], 29, 34);
    relief(h, s, temple, ink, [[-13, -26], [6, -7], [6, 26], [-9, 9]], 34, 39);
    // Flame-shaped external gills, laid back away from the snout.
    for (let i = 0; i < 3; i++) {
      const base: Point = [s * 227, 392 + i * 63, 224], tip: Point = [s * (572.5 - 92 * i), 469 + i * 176, -50 - i * 58];
      h.sweep(i === 1 ? red : coral, base, tip, [[0, 64, 47], [.45, 96, 68], [.81, 53, 33], [1, 3]], "husk");
      const p = mix(base, tip, .42);
      h.tuft(sun, [p[0], p[1] + 19, p[2] + 59], tip, 44, 41);
    }
  }
};

const bell: Design = (b, joint) => {
  const patina = 0x197b78, teal = 0x154551, bronze = 0x9c5030;
  const tail = joint("tail", [0, 413, 0]);
  tail.rod(ink, [0, 464, 0], [0, 111, 66], 48, 39);
  tail.rings(brass, [[1, 32, 32, 66], [102, 137, 137, 65], [179, 114, 114, 53],
    [231, 44, 44, 41]], "steel");
  tail.rod(sun, [0, 96, 65], [0, 122, 62], 139, 134, "steel", 8);
  // Two raised arches in the casting leave a dark space over the clapper.
  const rim = (r: number, y: number, rise: number) => Array.from({ length: 24 }, (_, i) => {
    const a = i * PI / 12, arch = Math.max(0, 1 - 1.56 * Math.abs(sin(a)));
    return new Vector3(r * sin(a), y + rise * arch, r * cos(a));
  });
  b.rings(ink, [[363, 399, 399], [490, 379, 379], [815, 324, 324]], "rock", 16);
  b.loft(teal, [rim(465, 345, 355), rim(386, 548, 214), rim(346, 817, 53), rim(311, 954, 0)], "steel");
  b.loft(brass, [rim(487, 312, 357), rim(500, 352, 363), rim(458, 418, 327)], "steel");
  b.loft(bronze, [rim(449, 405, 331), rim(443, 446, 318)], "steel");
  b.loft(mint, [rim(442, 443, 316), rim(430, 474, 303)]);
  b.rings(patina, [[821, 355, 355], [958, 341, 341], [1098, 207, 207], [1133, 91, 91]], "steel", 12);
  b.rings(brass, [[835, 371, 371], [879, 377, 377], [916, 358, 358]], "steel", 12);
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6;
    const p = (r: number, y: number): Point => [r * sin(a), y, r * cos(a)];
    b.rod(bronze, p(340, 881), p(392, 880), 67, 54, "steel", 4);
    b.rod(i % 3 ? sun : mint, p(388, 880), p(412, 880), 39, 9, "plain", 4);
    b.rod(teal, p(148, 1108), p(344, 916), 18, 33, "steel");
  }
  bend(b, brass, [[-77, 1088, 0, 51], [-124, 1223, 0, 43], [-91, 1310, 0, 43],
    [0, 1344, 0, 43], [91, 1310, 0, 43], [124, 1223, 0, 43], [77, 1088, 0, 51]], "steel", 8);
  b.rings(0x20bfa8, [[411, 4, 4, 402], [535, 72, 45, 398], [662, 9, 4, 376]], "plain", 6);
  b.tuft(ice, [0, 573, 429], [0, 423, 412], 35, 23);
  for (const s of sides) {
    // Keep the ribbons anchored to the casting as the clapper swings.
    b.rod(brass, [s * 297, 746, 0], [s * 419, 746, 0], 99, 64, "steel", 8);
    b.rings(patina, [[135, 6, 8, -356, s * 448], [318, 71, 35, -271, s * 609],
      [491, 100, 59, -101, s * 587.5], [662, 83, 49, -20, s * 503], [772, 41, 45, 0, s * 361]], "wrap", 6);
    b.tuft(mint, [s * 582, 511, -58], [s * 447, 134, -354], 62, 41);
    b.tuft(ice, [s * 586, 411, -122], [s * 674, 197, -291], 45, 29);
  }
};

const drake: Design = (b, joint) => {
  const basalt = 0x37294f, purple = 0x663b95, orchid = 0xb462c7, fruit = 0xd63872;
  b.rings(basalt, [[142, 179, 205, -87], [278, 286, 343, -83], [504, 337, 383, -98],
    [728, 295, 302, -31], [929, 211, 201, 59]], "rock", 10);
  for (let i = 0; i < 4; i++) {
    const y = 293 + 122 * i, z = 147 + i * 32;
    b.rings(i % 2 ? 0xd87548 : brass, [[y - 89, 109, 96, z + 26], [y + 24, 229, 128, z],
      [y + 95, 188, 96, z - 4]], "husk", 7);
    b.tuft(purple, [0, 502 + i * 122, -329 + i * 65], [0, 714 + i * 123, -612 + i * 107], 126, 93, "rock");
  }
  const tail = joint("tail", [0, 377, -312]);
  bend(tail, purple, [[0, 366, -258, 184], [134, 216, -514, 139], [342, 182, -697, 96],
    [494, 283, -778, 57], [547, 456, -884, 13]], "rock", 8);
  tail.tuft(fruit, [436, 231, -731], [611, 553, -886], 109, 71, "steel");
  const h = joint("head", [0, 789, 122]);
  h.rings(purple, [[678, 147, 177, 213], [764, 316, 279, 183], [958, 372, 297, 143],
    [1096, 295, 209, 79], [1161, 134, 118, 8]], "rock", 10);
  // Carry the snout forward from the bridge with a separate, inset jaw.
  h.rings(0x874376, [[592, 99, 129, 413], [645, 184, 225, 426], [709, 217, 249, 423]], "husk", 10);
  h.rings(ink, [[688, 214, 234, 433], [755, 243, 245, 438]], "plain", 10);
  h.rings(purple, [[737, 258, 243, 452], [833, 251, 246, 448], [903, 165, 249, 397],
    [974, 91, 146, 334]], "rock", 10);
  h.tuft(orchid, [0, 1098, 278], [0, 874, 636], 81, 49, "rock");
  for (const s of sides) {
    const leg = joint(limb(s), [s * 223, 393, 0]);
    leg.rings(purple, [[109, 92, 143, -87, s * 274], [211, 137, 136, -165, s * 311],
      [401, 176, 223, -61, s * 301], [569, 121, 159, -128, s * 241]], "rock");
    leg.rings(basalt, [[3, 149, 183, 33, s * 287], [78, 169, 215, 42, s * 282],
      [191, 123, 138, -98, s * 299]], "rock");
    for (const j of [-1, 0, 1]) {
      const x = s * (281 + j * 86);
      leg.tuft(cream, [x, 91, 144], [x + j * s * 25, 12, 332 - j * j * 45], 49, 47);
    }
    bend(b, purple, [[s * 254, 681, 94, 116], [s * 381, 509, 103, 79], [s * 319, 471, 301, 66]], "rock");
    for (const i of sides) b.tuft(cream, [s * (321 + i * 30), 491, 292], [s * (297 + i * 46), 384, 379], 31, 28);
    const lid: Plane = (x, y, d) => [s * (235 + x + d * .84), 921 + y + d * .28, 398 - x * .94 - y * .24 + d];
    relief(h, s, lid, ink, [[-102, -47], [-29, -74], [52, -34], [109, 71], [13, 68], [-71, 31]], -56, 39);
    relief(h, s, lid, sun, [[-64, -26], [-18, -47], [23, -26], [61, 32], [9, 24], [-50, 4]], 39, 49);
    relief(h, s, lid, ink, [[-16, -46], [2, -20], [7, 23], [-11, 2]], 49, 52);
    h.rings(basalt, [[921, 62, 78, 392, s * 162], [977, 143, 130, 339, s * 216],
      [1033, 163, 141, 247, s * 235], [1086, 123, 104, 115, s * 265]], "rock", 7);
    h.tuft(orchid, [s * 154, 976, 416], [s * 406, 1127, 22], 57, 57, "rock");
    h.oval(ink, [s * 111, 854, 635], 34, 24, 29, "plain", 6);
    h.tuft(cream, [s * 161, 779, 587], [s * 139, 614, 599], 46, 39);
    bend(h, brass, [[s * 221, 1039, 107, 112], [s * 301, 1211, -49, 81], [s * 367, 1384, -341, 3]], "rock", 7);
    h.tuft(cream, [s * 277, 1154, 3], [s * 367, 1393, -343], 77, 68, "husk");
    for (let i = 0; i < 3; i++) {
      h.tuft(i === 1 ? orchid : purple, [s * 239, 813 + i * 62, 211],
        [s * (449 + i * 34), 716 + i * 174, -118 - i * 57], 122, 87, "rock");
    }
    const w = joint(wing(s), [s * 220, 721, -163]);
    const sail: Plane = (x, y, d) => [s * x, y, -172 - .61 * (x - 218) + .27 * (y - 717) + d];
    const wrist = sail(594, 1021, 0);
    bend(w, basalt, [[s * 213, 710, -157, 66], [s * 406, 815, -328, 51], [...wrist, 49]], "rock");
    const tips = [[251, 615], [449, 491], [666, 553], [784, 803]];
    for (const [i, [x, y]] of tips.entries()) {
      if (i) {
        const [u, v] = tips[i - 1];
        relief(w, s, sail, i === 2 ? fruit : 0xec5682, [[u, v], [x, y], [594, 1021]], -17, 16, .97, "husk");
      }
      w.rod(basalt, wrist, sail(x, y, 27), 36, 8, "rock");
    }
    w.tuft(cream, wrist, sail(668, 1152, 9), 42, 43);
  }
};

const crown: Design = (b, joint) => {
  const night = 0x262042, indigo = 0x44347e, blue = 0x386fa7, gold = 0xf7ad32, buff = 0xe4914a;
  b.rings(night, [[188, 176, 167, -77], [369, 364, 338, -64], [689, 481, 464, -93],
    [955, 518, 393, -34], [1216, 326, 289, -24]], "fur", 12);
  b.rings(cream, [[234, 105, 93, 146], [516, 323, 228, 154], [897, 411, 267, 144],
    [1051, 276, 226, 107]], "fur", 10);
  const tail = joint("tail", [0, 465, -249]);
  for (let i = -3; i <= 3; i++) {
    const start: Point = [i * 47, 489, -239], end: Point = [i * 146, 192 + i * i * 9, -896.5 + i * i * 18];
    tail.sweep(i % 2 ? indigo : night, start, end, [[0, 86, 63], [.76, 126, 54], [1, 42, 13]], "fur");
    tail.sweep(blue, start, end, [[.71, 134, 61], [.84, 114, 53]], "fur");
  }
  for (let i = -2; i <= 2; i++) {
    b.tuft(i % 2 ? indigo : 0x37326a, [i * 132, 1033, -324], [i * 159, 374 + 42 * Math.abs(i), -541 + 38 * i * i], 154, 122, "fur");
    b.tuft(blue, [i * 143, 699, -519 + 34 * i * i], [i * 159, 382 + 42 * Math.abs(i), -549 + 38 * i * i], 61, 48, "fur");
  }
  const h = joint("head", [0, 1082, 18]);
  h.rings(night, [[913, 215, 171, 153], [1041, 444, 363, 57], [1278, 593, 447, 7],
    [1467, 554, 412, -57], [1611, 334, 321, -51], [1662, 191, 171, -44]], "fur", 12);
  for (const s of sides) {
    const leg = joint(limb(s), [s * 209, 265, 53]);
    leg.rings(buff, [[71, 109, 114, 131, s * 191], [173, 106, 114, 68, s * 191],
      [336, 82, 82, 55, s * 203]], "husk");
    leg.tuft(cream, [s * 203, 424, 16], [s * 226, 121, 134], 149, 144, "fur");
    for (const i of [-1, 0, 1]) {
      const x = s * (189 + i * 89), z = 327 - i * i * 46;
      leg.rod(gold, [s * (184 + i * 47), 138, 82], [x, 94, z], 56, 41, "husk");
      bend(leg, ink, [[x, 97, z - 24, 48], [x, 76, z + 45, 34], [x - s * 14, 2, z + 56, 3]]);
    }
    for (let i = 0; i < 3; i++) {
      const y = 384 + i * 136;
      b.tuft(buff, [s * 189, y + 109, 299 + i * 18], [s * 54, y - 17, 367 + i * 24], 66, 42, "fur");
      b.tuft(night, [s * 178, y + 86, 318 + i * 17], [s * 63, y + 6, 381 + i * 22], 39, 26, "fur");
      b.tuft(indigo, [s * (274 + i * 43), 965, 175], [s * (111 + i * 101), 664 - i * 76, 421 - i * 66], 137, 88, "fur");
    }
    // The disc turns away at the temple, then fans out into the ruff.
    const face: Plane = (x, y, d) => [s * x, y + d * .21, 526 - .32 * x - .23 * (y - 1240) + d];
    for (let i = 0; i < 5; i++) {
      const x = 137 + i * 73, y = 1073 + i * 63;
      h.tuft(i % 2 ? indigo : night, face(x, y, -74), [s * (199 + i * 112), 846 + i * 91, 246 - i * 84], 169, 111, "fur");
      h.tuft(i % 2 ? blue : buff, face(x, y, 0), [s * (183 + i * 99), 902 + i * 83, 347 - i * 59], 86, 61, "fur");
    }
    const disc: Outline = [[23, 1181], [99, 1039], [228, 988], [376, 1028], [513, 1154],
      [554, 1323], [489, 1431], [297, 1479], [86, 1403]];
    relief(h, s, face, buff, disc, -192, 2, .97, "fur");
    relief(h, s, face, cream, disc, 1, 29, .77, "fur");
    relief(h, s, face, night, [[52, 1253], [127, 1136], [240, 1092], [367, 1133],
      [454, 1275], [447, 1407], [239, 1396], [101, 1340]], 24, 57, .82, "fur");
    // A flattened upper arc disappears into the overhanging forehead.
    relief(h, s, face, 0xe06b16, [[108, 1257], [133, 1185], [211, 1142], [302, 1157], [362, 1221],
      [374, 1325], [288, 1357], [119, 1315]], 56, 72);
    relief(h, s, face, sun, [[118, 1255], [152, 1189], [221, 1160], [294, 1175], [348, 1230],
      [353, 1316], [241, 1325], [126, 1297]], 72, 78);
    relief(h, s, face, 0x100e25, [[157, 1256], [181, 1209], [227, 1192], [274, 1216],
      [289, 1261], [273, 1329], [168, 1312]], 78, 84);
    const hood: Outline = [[2, 1230], [94, 1219], [283, 1279], [514, 1413], [582, 1541], [368, 1519], [147, 1459]];
    relief(h, s, face, night, hood, -98, 94, .86, "fur");
    h.tuft(indigo, face(148, 1396, -59), [s * 689, 1723, -169], 181, 164, "fur");
    h.tuft(blue, face(275, 1443, 7), [s * 686, 1729, -165], 98, 84, "fur");
    h.tuft(mint, face(383, 1483, 29), [s * 661, 1701, -127], 39, 42);
    relief(h, s, face, cream, [[51, 1327], [158, 1323], [339, 1394], [484, 1488], [283, 1431]], 77, 108, .87, "fur");
    const w = joint(wing(s), [s * 365, 944, -65]);
    w.sweep(indigo, [s * 311, 921, -77], [s * 922, 756, -268],
      [[0, 143, 157], [.35, 265, 263], [.74, 209, 235], [1, 93, 99]], "fur", 9);
    // Separate the flight feathers towards their tips. Each section folds
    // about a raised shaft so a wingbeat lights one vane, then the other.
    for (let i = 0; i < 6; i++) {
      const a: Point = [s * (657 - 43 * i), 884 - i * 17, -152 + i * 62];
      const tip: Point = [s * (1221 - 74 * i), 848 - 123 * i, -563 + i * 148];
      const vane = (t: number, width: number) => {
        const [x, y, z] = mix(a, tip, t);
        const row = [[0, -.36], [-1, 0], [0, .55], [1, 0]].map(([u, v]) =>
          new Vector3(x - s * width * u * .41, y + width * (v * .66 - u * .76) + 108 * t * (1 - t), z + width * (v + u * .76)));
        return s > 0 ? row : row.reverse();
      };
      w.loft(i % 2 ? indigo : night, [vane(0, 109), vane(.36, 151), vane(.64, 106), vane(.88, 58), vane(1, 2)], "fur");
      w.loft(i % 2 ? blue : mint, [vane(.63, 115), vane(.76, 87), vane(.85, 67)], "steel");
      w.tuft(i % 2 ? blue : indigo, [s * (395 + i * 53), 984 - i * 8, 136 - i * 67],
        [s * (555 + i * 101), 463 + i * 94, 294 - i * 140], 113, 95, "fur");
    }
  }
  b.rod(brass, [0, 849, 367], [0, 826, 476], 164, 138, "steel", 5);
  b.rings(mint, [[692, 3, 3, 466], [827, 87, 91, 471], [927, 8, 8, 458]], "plain", 5);
  h.rings(brass, [[977, 4, 4, 563], [1084, 75, 61, 641], [1157, 96, 76, 615],
    [1268, 41, 63, 526]], "husk", 6);
  h.tuft(sun, [0, 1192, 639], [0, 987, 575], 62, 57);
  h.rings(brass, [[1547, 301, 295, -51], [1631, 337, 328, -51], [1699, 323, 312, -51]], "steel", 10);
  h.rod(night, [0, 1693, -51], [0, 1701, -51], 253, 254, "fur", 10);
  for (let i = 0; i < 5; i++) {
    const a = i * PI * .4;
    const p = (r: number, y: number): Point => [sin(a) * r, y, cos(a) * r - 51];
    h.sweep(gold, p(256, 1621), p(394, i === 0 ? 1935 : 1851), [[0, 137], [.35, 116], [1, 3]], "steel", 4);
    h.rod(mint, p(313, 1699), p(409, 1699), 83, 44, "plain", 4);
  }
};

const designs: Record<string, Design> = { crab, moth, ram, kiln, shell, newt, bell, drake, crown };

export function hollow(id: string) {
  if (id === "anvil") return hammerstone();
  if (!Object.hasOwn(designs, id)) throw new Error(`Unknown hollow creature: ${id}`);
  const root = new Sculpture();
  root.name = id;
  designs[id](root.body, (name, pivot) => new Joint(name, pivot, root));
  return root.finish();
}
