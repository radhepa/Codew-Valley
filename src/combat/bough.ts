import { Carving, Joint, mix, sides, type Point } from "./sculpt.ts";

const heart = 0x4b2b25,
  wood = 0x845039,
  bark = 0x684031,
  cut = 0xe3ae6a;
const split = 0xac693b,
  hollow = 0x281b22,
  moss = 0x709832,
  fern = 0x296044;
const leaf = 0xaac444,
  pine = 0x173c32,
  resin = 0xffa61c;
const { sin, cos, PI } = Math;

// Lichen pads with a ragged fringe. Let individual leaves break the contour.
function mossCap(b: Joint, [x, y, z]: Point, w: number, lean: number) {
  b.oval(pine, [x, y - 27, z], w, 78, w * 0.83, "leaf");
  b.oval(fern, [x, y + 9, z], w * 1.02, 90, w * 0.84, "leaf", 9);
  b.oval(moss, [x - lean * 34, y + 49, z + 16], w * 0.82, 69, w * 0.65, "leaf");
  b.oval(fern, [x + lean * w * 0.56, y + 58, z - 49], w * 0.59, 62, w * 0.52, "leaf");
  for (const j of [0, 1, 2]) {
    b.tuft(
      j === 1 ? leaf : moss,
      [x, y + 88, z],
      [x + lean * (w * 0.72 - j * 67), y + 156 + j * 17, z - 113 + j * 87],
      51,
      25,
      "leaf",
    );
  }
  for (let j = 0; j < 9; j++) {
    const a = (j * 2 * PI) / 9;
    const tip = w * (1.06 + 0.15 * sin(j * 4));
    const base: Point = [x + w * 0.53 * sin(a), y + 61, z + w * 0.41 * cos(a)];
    b.tuft(
      j % 3 === 0 ? leaf : j % 2 ? fern : moss,
      base,
      [x + sin(a) * tip, y - 67 - 64 * (j % 3), z + cos(a) * tip * 0.86],
      w * 0.26,
      37,
      "leaf",
    );
    if (j % 2 === 0)
      b.tuft(
        j === 0 ? leaf : fern,
        base,
        [x + sin(a) * w * 1.23, y + 51 + 47 * (j % 4), z + cos(a) * w * 0.86],
        w * 0.17,
        24,
        "leaf",
      );
  }
}

function roots(tree: Carving, s: number) {
  const x = s * 223,
    z = 37 * s;
  const foot = new Joint("leg_" + s, [x, 556, z], tree);
  foot.rings(
    heart,
    [
      [53, 211, 219, z, x],
      [158, 201, 191, z - 16, x],
      [272, 139, 138, z - 33, x],
      [479, 189, 172, z + 35, x],
      [644, 166, 135, z, x],
    ],
    "bark",
  );
  for (const j of [-1, 0, 1, 2, 3]) {
    const a = j * 1.17 + s * 0.23;
    const knee: Point = [x + 123 * sin(a), 168, z + 139 * cos(a)];
    const mid: Point = [x + 248 * sin(a), 51, z + 279 * cos(a)];
    const tip: Point = [x + 332 * sin(a + 0.16), 9, z + 387 * cos(a + 0.16)];
    foot.sweep(
      j % 2 ? wood : bark,
      [x + 106 * sin(a), 480, z + 104 * cos(a)],
      knee,
      [
        [0, 66],
        [0.61, 48],
        [1, 81],
      ],
      "bark",
    );
    foot.rod(j % 2 ? wood : bark, knee, mid, 86, 59, "bark");
    foot.tuft(split, mid, tip, 48, 34, "bark");
  }
  return (stride: number, walk: number) => {
    foot.position.z = foot.rest.z + s * 0.166 * sin(stride) * walk;
    foot.position.y = foot.rest.y + 0.091 * Math.max(0, s * cos(stride)) * walk;
    foot.rotation.y = s * 0.11 * walk * sin(stride);
  };
}

function limb(body: Joint, s: number) {
  const x = s * 751;
  const upper = body.joint("branch_" + s, [s * 445, 1202, -74]);
  const fore = upper.joint("elbow_" + s, [x, 866, -88]);
  const fist = fore.joint("fist_" + s, [x, 479, 279]);
  upper.sweep(
    bark,
    [s * 337, 1176, -118],
    [x, 867, -88],
    [
      [0, 205],
      [0.33, 227],
      [0.66, 161],
      [1, 147],
    ],
    "bark",
  );
  upper.rod(split, [s * 427, 1229, -6], [x, 882, 12], 77, 42, "bark");
  upper.tuft(wood, [s * 579, 1118, -166], [s * 896, 1351, -304], 97, 81, "bark");
  upper.tuft(bark, [s * 641, 1043, -157], [s * 956, 1142, -234], 86, 62, "bark");
  mossCap(upper, [s * 563, 1264, -87], 241, s);
  fore.oval(heart, [x, 882, -88], 188, 163, 180, "bark");
  fore.sweep(
    wood,
    [x, 884, -106],
    [x, 475, 269],
    [
      [0, 142],
      [0.24, 188],
      [0.79, 225],
      [1, 209],
    ],
    "bark",
    9,
  );
  for (const j of [-1, 0, 1]) {
    fore.rod(
      j === 0 ? split : bark,
      [x + j * 112, 878, 92 - Math.abs(j) * 31],
      [x + j * 151, 559, 398 - Math.abs(j) * 61],
      48,
      73,
      "bark",
    );
  }
  fore.rod(heart, [x, 616, 147], [x, 564, 194], 245, 243, "bark", 9);
  fore.rod(moss, [x, 602, 155], [x, 583, 174], 246, 251, "leaf", 9);
  fore.tuft(bark, [x + s * 110, 626, 164], [x + s * 321, 780, 79], 74, 59, "bark");
  fist.oval(heart, [x, 419, 323], 219, 204, 202, "bark", 8);
  for (let j = -1; j <= 1; j++) {
    const base: Point = [x + 137 * j, 491, 392 - 22 * Math.abs(j)];
    const tip: Point = [x + 127 * j, 235 + 13 * Math.abs(j), 465 - 28 * Math.abs(j)];
    fist.sweep(
      j === 0 ? wood : bark,
      base,
      tip,
      [
        [0, 87],
        [0.27, 101],
        [0.89, 93],
        [1, 77],
      ],
      "bark",
    );
    fist.rod(split, [base[0], 427, base[2] + 111], [tip[0], 271, tip[2] + 75], 19, 13, "bark");
    fist.rod(heart, tip, [tip[0], 224 + 13 * Math.abs(j), 339], 77, 62, "bark");
  }
  fist.oval(wood, [x - s * 187, 398, 355], 88, 140, 127, "bark");
  // Cut surface of an old limb visible in profile.
  for (let j = 0; j < 4; j++) {
    const a: Point = [x + s * (161 + j * 9), 647, 117],
      b: Point = [a[0] + s * 17, 647, 117];
    fore.rod([heart, cut, split, cut][j], a, b, 136 - j * 31, 136 - j * 31, "bark", 9);
  }
  return { upper, fore, fist };
}

function crown(head: Joint, s: number) {
  const a: Point = [s * 217, 1441, -123],
    b: Point = [s * 338, 1795, -168];
  const fork: Point = [s * 602, 1905, -234],
    end: Point = [s * 718, s === 1 ? 2014 : 2179, -237];
  head.sweep(
    bark,
    a,
    b,
    [
      [0, 166],
      [0.65, 118],
      [1, 96],
    ],
    "bark",
  );
  head.rod(wood, b, fork, 103, 67, "bark");
  head.rod(wood, fork, end, 71, 45, "bark");
  head.rod(cut, end, [end[0] + s * 6, end[1] + 12, end[2]], 44, 39, "bark");
  head.tuft(heart, mix(b, fork, 0.57), [s * 519, 2145, -202], 65, 57, "bark");
  head.tuft(split, fork, [s * 917, 1986, -108], 57, 46, "bark");
  head.rod(wood, [s * 251, 1618, -7], [s * 469, 1823, 142], 92, 43, "bark");
  head.tuft(bark, [s * 413, 1756, 102], [s * 594, 1809, 237], 44, 35, "bark");
  if (s === 1) mossCap(head, [s * 642, 1951, -201], 250, s);
  else {
    mossCap(head, [s * 424, 1808, 77], 175, s);
    for (let j = 0; j < 3; j++)
      head.tuft(j === 1 ? leaf : fern, [s * 687, 1917, -188], [s * (796 + j * 72), 2046 - j * 118, -151], 51, 29, "leaf");
  }
}

export function oldBough() {
  const tree = new Carving([0, 614, -67]);
  tree.name = "timber";
  const trunk = tree.body;
  const feet = sides.map((s) => roots(tree, s));
  trunk.rings(
    heart,
    [
      [339, 299, 211, -42],
      [593, 398, 292, -71],
      [834, 358, 264, -124],
      [1076, 521, 344, -95],
      [1267, 496, 302, -112],
      [1478, 274, 227, -136],
    ],
    "bark",
    11,
  );
  for (let j = 0; j < 11; j++) {
    const a = (j * 2 * PI) / 11;
    const top: Point = [435 * sin(a), 1244, 289 * cos(a) - 92];
    const center: Point = [307 * sin(a + 0.18), 821, 207 * cos(a + 0.18) - 90];
    const base: Point = [412 * sin(a + 0.34), 372 + 61 * cos(5 * a), 283 * cos(a + 0.34) - 55];
    trunk.sweep(
      j % 2 ? bark : wood,
      top,
      center,
      [
        [0, 119],
        [0.37, 99],
        [1, 76],
      ],
      "bark",
    );
    trunk.tuft(j % 2 ? wood : bark, center, base, 90, 66, "bark");
  }
  // A split in the trunk exposes a narrow seam of luminous heartwood.
  trunk.oval(hollow, [0, 925, 201], 181, 299, 69, "bark", 6);
  trunk.tuft(split, [0, 1097, 251], [-31, 655, 257], 123, 48, "bark");
  trunk.tuft(resin, [0, 1026, 289], [-32, 742, 282], 57, 39, "husk");
  trunk.tuft(0xffeb83, [1, 981, 323], [-19, 812, 316], 19, 11);
  const head = trunk.joint("head", [0, 1143, -39]);
  head.rings(
    bark,
    [
      [1098, 209, 172, 89],
      [1292, 359, 289, 51],
      [1553, 346, 301, 26],
      [1722, 257, 229, -91],
      [1820, 182, 189, -163],
    ],
    "bark",
    10,
  );
  for (let i = 0; i < 7; i++) {
    const a = (i * PI * 2) / 7;
    const tip: Point = [272 * sin(a + 0.17), 1928 + 143 * sin(i * 4), 258 * cos(a + 0.17) - 169];
    const start: Point = [168 * sin(a), 1543, 184 * cos(a) - 81];
    head.rod(i % 2 ? wood : heart, start, tip, 120, 43 + 16 * cos(i), "bark");
    head.rod(cut, tip, [tip[0], tip[1] + 12, tip[2]], 43 + 16 * cos(i), 38 + 16 * cos(i), "bark");
  }
  head.oval(hollow, [0, 1378, 259], 333, 114, 115, "bark", 8);
  for (const s of sides) {
    crown(head, s);
    // Flames behind a deep, broken rim of bark, with no separate eyeball.
    head.sweep(
      resin,
      [s * 57, 1354, 382],
      [s * 253, 1439, 310],
      [
        [0, 3],
        [0.4, 42, 39],
        [1, 5],
      ],
      "plain",
      6,
    );
    head.rod(0xffec97, [s * 96, 1373, 410], [s * 196, 1410, 375], 14, 7);
    head.sweep(
      wood,
      [s * 19, 1415, 336],
      [s * 321, 1584, 161],
      [
        [0, 81],
        [0.6, 98],
        [1, 71],
      ],
      "bark",
    );
    head.tuft(split, [s * 241, 1522, 252], [s * 24, 1401, 422], 48, 35, "bark");
    head.tuft(wood, [s * 227, 1345, 212], [s * 107, 1053, 421], 112, 81, "bark");
    head.tuft(heart, [s * 287, 1409, 119], [s * 262, 972, 244], 99, 61, "bark");
    for (let j = 0; j < 3; j++) {
      const x = s * (239 + j * 57);
      head.tuft(j === 1 ? moss : fern, [x, 1572 - j * 32, 160 - j * 38], [x + s * 86, 1116 + j * 43, 241 - j * 68], 71, 41, "leaf");
    }
  }
  head.tuft(bark, [0, 1556, 289], [0, 1142, 463], 79, 74, "bark");
  head.tuft(split, [0, 1493, 362], [0, 1150, 472], 30, 23, "bark");
  mossCap(head, [118, 1662, 51], 249, 1);
  // Bracket fungi grow on the wet side only.
  for (let j = 0; j < 4; j++) {
    const p: Point = [-303 - j * 19, 1540 - j * 87, 56 + j * 21];
    head.oval(cut, p, 98 - j * 8, 27, 84, "husk");
    head.oval(0xd76926, [p[0], p[1] + 23, p[2]], 97 - j * 8, 25, 84, "husk");
  }
  const arms = sides.map((s) => limb(trunk, s));
  return tree.rig(({ t, stride, walk, load, strike, move }) => {
    const slam = move === "slam",
      cast = move === "fan";
    const gait = stride * 0.68;
    for (const step of feet) step(gait, walk);
    trunk.rotation.x = -0.12 * load + (slam ? 0.29 : 0.18) * strike + 0.013 * sin(t * 1.7);
    trunk.rotation.y = 0.08 * walk * sin(gait);
    head.rotation.x = 0.12 * load - 0.08 * strike + 0.023 * sin(t * 2.1);
    arms.forEach(({ upper, fore, fist }, i) => {
      const s = sides[i];
      upper.rotation.x =
        s * 0.16 * walk * sin(gait) - (slam ? 1.96 : cast ? 0.98 : 0.53) * load - (slam ? 0.13 : cast ? 0.84 : 0.67) * strike;
      upper.rotation.z = s * (cast ? 0.65 : 0.19) * load + s * (cast ? 0.74 : 0) * strike;
      fore.rotation.x = -(slam ? 0.29 : 0.52) * load + (slam ? 0.17 : 0.09) * strike;
      fist.rotation.x = 0.35 * load - 0.09 * strike;
    });
  });
}
