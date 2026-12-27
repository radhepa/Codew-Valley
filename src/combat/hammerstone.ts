import { Object3D, Vector3 } from "three";
import { smooth, unit } from "./duel.ts";
import { Carving, Joint, sides } from "./sculpt.ts";

const iron = 0x414458,
  blue = 0x56617a,
  edge = 0x8990a0,
  coal = 0x1e1c2b;
const brass = 0xd88c3c,
  gold = 0xffc265,
  copper = 0x8e4a29,
  hide = 0x653629;
const enamel = 0x196662,
  light = 0xff9a19;

// The plates have a broad flat, two chamfers and a ridged centre. The ridge
// hangs lower than the corners so a top light describes each overlapping lip.
type Section = [y: number, w: number, d: number, z?: number, x?: number];
function plate(part: Joint, c: number, rows: Section[], ridge = 0) {
  part.loft(
    c,
    rows.map(([y, w, d, z = 0, x = 0]) => [
      new Vector3(x - w * 0.68, y, z - d * 0.91),
      new Vector3(x - w, y, z - d * 0.6),
      new Vector3(x - w, y, z + d * 0.52),
      new Vector3(x - w * 0.63, y, z + d * 0.83),
      new Vector3(x, y - ridge, z + d),
      new Vector3(x + w * 0.63, y, z + d * 0.83),
      new Vector3(x + w, y, z + d * 0.52),
      new Vector3(x + w, y, z - d * 0.6),
      new Vector3(x + w * 0.68, y, z - d * 0.91),
    ]),
    "steel",
  );
}

function greave(giant: Carving, s: number) {
  const x = s * 251,
    z = s * 151;
  const leg = new Joint("leg_" + s, [x, 735, z], giant);
  const shin = leg.joint("knee_" + s, [x, 412, z + 43]);
  leg.rod(coal, [x, 772, z - 60], [x, 384, z + 43], 134, 103, "wrap", 8);
  leg.rings(
    iron,
    [
      [487, 125, 130, z + 21, x],
      [641, 162, 156, z, x],
      [735, 137, 133, z - 30, x],
    ],
    "steel",
  );
  leg.rings(
    brass,
    [
      [504, 137, 145, z + 20, x],
      [532, 141, 147, z + 19, x],
    ],
    "steel",
  );
  shin.rings(
    coal,
    [
      [101, 113, 113, z + 12, x],
      [165, 140, 139, z, x],
      [378, 106, 117, z + 26, x],
    ],
    "wrap",
  );
  shin.rings(
    blue,
    [
      [137, 133, 138, z, x],
      [283, 150, 139, z, x],
      [366, 160, 160, z + 24, x],
      [391, 138, 141, z + 30, x],
    ],
    "steel",
  );
  shin.rings(
    copper,
    [
      [291, 154, 150, z + 4, x],
      [325, 160, 157, z + 11, x],
    ],
    "steel",
  );
  shin.tuft(edge, [x, 341, z + 157], [x, 133, z + 131], 36, 26, "steel");
  plate(
    shin,
    iron,
    [
      [348, 67, 73, z + 103, x],
      [422, 136, 119, z + 109, x],
      [526, 98, 79, z + 86, x],
    ],
    34,
  );
  plate(
    shin,
    edge,
    [
      [433, 141, 126, z + 109, x],
      [457, 131, 117, z + 104, x],
    ],
    34,
  );
  shin.rod(brass, [x, 384, z + 208], [x, 384, z + 238], 35, 31, "steel", 4);
  const boot = shin.joint("boot_" + s, [x, 112, z]);
  boot.rings(
    coal,
    [
      [0, 165, 237, z + 67, x],
      [46, 171, 246, z + 67, x],
    ],
    "rock",
  );
  plate(boot, iron, [
    [39, 158, 238, z + 67, x],
    [102, 158, 233, z + 76, x],
    [177, 121, 147, z + 14, x],
  ]);
  for (let j = 0; j < 3; j++) {
    const y = 47 + j * 36;
    plate(
      boot,
      j === 0 ? edge : blue,
      [
        [y, 156 - 9 * j, 122, z + 199 - 43 * j, x],
        [y + 34, 143 - 9 * j, 101, z + 195 - 44 * j, x],
      ],
      6,
    );
  }
  // Solve the knee in the sagittal plane. The boot stays level at its
  // own target as the pelvis settles, independent of the torso's pitch.
  const thighLength = shin.rest.length(),
    shinLength = boot.rest.length();
  const restThigh = Math.atan2(-shin.rest.z, -shin.rest.y);
  const restShin = Math.atan2(-boot.rest.z, -boot.rest.y);
  return (stride: number, walk: number, drop: number, shift: number) => {
    const step = s * Math.sin(stride) * walk;
    const lift = Math.max(0, s * Math.cos(stride)) * walk;
    leg.position.y = leg.rest.y - drop;
    leg.position.z = leg.rest.z + shift;
    const reach = 0.193 * step - shift;
    const h = Math.min(leg.position.y - 0.112 - 0.124 * lift, Math.sqrt(0.623 ** 2 - reach ** 2));
    leg.position.y = h + 0.112 + 0.124 * lift;
    const d = Math.hypot(h, reach);
    const knee = Math.acos((d * d - thighLength ** 2 - shinLength ** 2) / (2 * thighLength * shinLength));
    const hip = Math.atan2(-reach, h) - Math.atan2(shinLength * Math.sin(knee), thighLength + shinLength * Math.cos(knee));
    leg.rotation.x = hip - restThigh;
    shin.rotation.x = knee + restThigh - restShin;
    boot.rotation.x = -leg.rotation.x - shin.rotation.x + 0.18 * lift;
  };
}

function arm(chest: Joint, s: number) {
  const x = s * 509,
    z = s === 1 ? 222 : 279;
  const shoulder = chest.joint("shoulder_" + s, [s * 384, 1231, -7]);
  const elbow = shoulder.joint("elbow_" + s, [x, 930, -48]);
  const hand = elbow.joint("fist_" + s, [x, 741, z]);
  shoulder.rod(coal, [s * 361, 1247, 0], [x, 918, -41], 123, 109, "wrap", 8);
  shoulder.rod(iron, [s * 437, 1161, -18], [x, 954, -46], 151, 128, "steel", 8);
  shoulder.rod(copper, [s * 468, 1056, -31], [s * 488, 1007, -37], 149, 144, "steel", 8);
  elbow.oval(iron, [x, 933, -48], 143, 137, 141, "steel");
  elbow.rod(brass, [x, 930, -49], [x + s * 144, 930, -49], 75, 71, "steel", 8);
  elbow.rod(coal, [x, 918, -41], [x, 741, z], 107, 114, "wrap", 8);
  elbow.sweep(
    blue,
    [x, 917, -21],
    [x, 768, z - 36],
    [
      [0, 144],
      [0.13, 169],
      [0.72, 157],
      [1, 124],
    ],
    "steel",
    8,
  );
  elbow.rod(brass, [x, 813, z - 107], [x, 786, z - 65], 167, 154, "steel", 8);
  hand.oval(coal, [x, 741, z], 129, 130, 135, "wrap", 8);
  for (let j = -1; j <= 1; j++) {
    hand.oval(iron, [x + s * 27, 731 + j * 62, z + 35 + j * 28], 123, 48, 87, "steel", 6);
    hand.rod(edge, [x - s * 51, 725 + j * 62, z + 96 + j * 28], [x + s * 63, 725 + j * 62, z + 96 + j * 28], 24, 22, "steel");
  }
  hand.oval(blue, [x - s * 89, 780, z + 13], 59, 86, 74, "steel", 6);
  // The left pauldron stands proud of the helm. The maul side is cut low
  // so the plate can clear the collar on an overhead backswing.
  const u = s * 421,
    high = s > 0 ? 94 : 0;
  for (let i = 0; i < 2; i++) {
    const y = 1107 + i * 131,
      w = 184 + i * 41 + high * 0.3;
    plate(
      shoulder,
      iron,
      [
        [y, w, 222, -24, u],
        [y + 86, w - 12, 219, -24, u],
        [y + 164, w - 57, 153, -24, u],
      ],
      49,
    );
    plate(
      shoulder,
      i === 1 ? brass : edge,
      [
        [y, w + 2, 229, -24, u],
        [y + 22, w + 5, 234, -24, u],
      ],
      49,
    );
  }
  plate(
    shoulder,
    blue,
    [
      [1262, 222 + high * 0.3, 230, -19, u],
      [1360 + high * 0.35, 193, 193, -25, u],
      [1428 + high * 0.54, 106, 88, -32, u + 48 * s],
    ],
    46,
  );
  if (s > 0) {
    shoulder.tuft(brass, [u, 1398, -42], [u + 128, 1624, -114], 93, 84, "steel");
    shoulder.tuft(iron, [u + 25, 1437, -59], [u + 128, 1624, -114], 61, 55, "steel");
  }
  for (let i = -1; i <= 1; i++)
    shoulder.rod(
      gold,
      [u + i * 91, 1260 + Math.abs(i) * 22, 123],
      [u + i * 91, 1260 + Math.abs(i) * 22, 201 - Math.abs(i) * 18],
      17,
      15,
      "steel",
      5,
    );
  return { shoulder, elbow, hand };
}

function maul(hand: Joint) {
  const weapon = hand.joint("maul", [-509, 741, 279]);
  // +Y follows the shaft through the fist. +Z is the striking face.
  // The head is perpendicular to the shaft in the plane of the downswing.
  const x = -509,
    z = 279,
    y = 741 + 696;
  const pole = (c: number, low: number, high: number, a: number, b: number) =>
    weapon.rod(c, [x, 741 + low, z], [x, 741 + high, z], a, b, c === hide ? "wrap" : "steel", 8);
  pole(hide, -222, 700, 46, 38);
  pole(brass, -235, -194, 62, 64);
  pole(copper, 147, 227, 51, 51);
  pole(brass, 147, 181, 60, 60);
  pole(iron, 397, 684, 58, 95);
  pole(brass, 393, 423, 74, 74);
  const bar = (c: number, a: number, b: number, r: number, q: number) => {
    const corners = [
      [-0.71, -1],
      [0.71, -1],
      [1, -0.71],
      [1, 0.71],
      [0.71, 1],
      [-0.71, 1],
      [-1, 0.71],
      [-1, -0.71],
    ];
    weapon.loft(
      c,
      [
        [a, r],
        [b, q],
      ].map(([dz, w]) => corners.map(([u, v]) => new Vector3(x + u * w * 0.91, y + v * w, z + dz))),
      "rock",
    );
  };
  bar(iron, -267, 302, 167, 183);
  bar(blue, -292, -115, 134, 180);
  bar(edge, -313, -293, 117, 134);
  bar(brass, -229, -195, 174, 181);
  bar(blue, 105, 234, 172, 193);
  bar(brass, 206, 238, 202, 202);
  bar(iron, 238, 332, 211, 218);
  bar(edge, 332, 368, 218, 188);
  bar(copper, -101, 101, 196, 196);
  bar(brass, -67, 67, 205, 205);
  weapon.rod(coal, [x - 175, y, z], [x - 202, y, z], 91, 88, "steel", 8);
  weapon.rod(light, [x - 202, y, z], [x - 213, y, z], 53, 48, "plain", 4);
  const face = new Object3D();
  face.name = "strikingFace";
  face.position.set(0, 0.696, 0.368);
  weapon.add(face);
  weapon.rotation.x = 0.51;
  return weapon;
}

export function hammerstone() {
  const giant = new Carving([0, 745, 0]);
  giant.name = "anvil";
  const chest = giant.body;
  const steps = sides.map((s) => greave(giant, s));
  chest.rings(
    coal,
    [
      [606, 294, 183],
      [758, 279, 183],
      [891, 267, 210],
      [1228, 407, 252],
      [1360, 278, 152],
    ],
    "wrap",
  );
  for (let i = 0; i < 3; i++) {
    const y = 816 + i * 95,
      w = 301 + i * 33;
    chest.rings(
      iron,
      [
        [y, w, 224],
        [y + 81, w + 24, 239],
        [y + 116, w + 6, 223],
      ],
      "steel",
    );
    chest.rings(
      blue,
      [
        [y, w + 6, 230],
        [y + 21, w + 12, 236],
      ],
      "steel",
    );
  }
  plate(
    chest,
    blue,
    [
      [1034, 199, 252, 28],
      [1139, 365, 287],
      [1299, 382, 274, -18],
      [1374, 213, 181, -21],
    ],
    69,
  );
  chest.rings(
    hide,
    [
      [713, 311, 228],
      [814, 306, 232],
    ],
    "wrap",
  );
  chest.rings(
    brass,
    [
      [727, 317, 239],
      [751, 320, 238],
    ],
    "steel",
  );
  chest.rings(
    enamel,
    [
      [389, 124, 28, 277],
      [504, 142, 32, 258],
      [760, 117, 28, 221],
    ],
    "wrap",
    6,
  );
  for (const s of sides) {
    chest.rod(brass, [s * 101, 751, 236], [s * 116, 416, 289], 14, 12, "steel");
    chest.rod(brass, [0, 998, 267], [s * 358, 1239, 136], 39, 22, "steel");
    chest.rod(iron, [0, 1033, 270], [s * 323, 1257, 161], 31, 32, "steel");
    chest.rod(edge, [s * 22, 1163, 274], [s * 281, 1285, 208], 18, 9, "steel");
    for (let j = 0; j < 3; j++) chest.oval(gold, [s * (156 + j * 33), 903 + j * 98, 202], 16, 16, 18);
  }
  chest.oval(brass, [0, 771, 237], 108, 80, 33, "steel", 6);
  chest.oval(coal, [0, 777, 257], 75, 50, 28, "steel", 6);
  chest.rod(gold, [0, 609, 273], [0, 443, 295], 23, 2, "steel", 4);
  chest.rod(gold, [-64, 587, 279], [64, 587, 279], 14, 14, "steel", 4);
  chest.tuft(brass, [0, 1234, 260], [0, 948, 278], 85, 53, "steel");
  chest.tuft(enamel, [0, 1203, 298], [0, 1026, 314], 49, 21, "steel");
  chest.rings(
    coal,
    [
      [1282, 225, 185],
      [1400, 186, 155],
    ],
    "wrap",
  );
  const helm = chest.joint("head", [0, 1346, 2]);
  helm.rings(
    iron,
    [
      [1338, 163, 158, 31],
      [1422, 221, 219, 62],
      [1609, 209, 207, 53],
      [1690, 144, 151, 31],
    ],
    "steel",
  );
  helm.rings(
    coal,
    [
      [1455, 224, 223, 64],
      [1553, 233, 227, 62],
    ],
    "steel",
  );
  for (const s of sides) {
    helm.sweep(
      light,
      [s * 19, 1480, 294],
      [s * 186, 1515, 227],
      [
        [0, 16],
        [0.57, 19],
        [1, 10],
      ],
      "plain",
      6,
    );
    helm.rod(0xffe587, [s * 29, 1486, 307], [s * 144, 1506, 261], 9, 6);
  }
  plate(
    helm,
    blue,
    [
      [1556, 232, 248, 65],
      [1611, 225, 235, 53],
      [1708, 146, 166, 21],
      [1742, 59, 123, -12],
    ],
    24,
  );
  plate(
    helm,
    brass,
    [
      [1547, 238, 251, 65],
      [1577, 233, 253, 65],
    ],
    24,
  );
  plate(
    helm,
    iron,
    [
      [1348, 127, 164, 85],
      [1418, 207, 241, 60],
      [1461, 211, 238, 60],
    ],
    28,
  );
  helm.tuft(brass, [0, 1633, 249], [0, 1373, 319], 38, 40, "steel");
  helm.sweep(
    brass,
    [0, 1576, 281],
    [0, 1764, -79],
    [
      [0, 31, 34],
      [0.55, 30, 69],
      [1, 26, 29],
    ],
    "steel",
  );
  for (const s of sides) {
    helm.rod(copper, [s * 176, 1480, 34], [s * 255, 1480, 34], 84, 71, "steel", 8);
    for (let i = 0; i < 3; i++) {
      const x = s * (46 + 39 * i);
      helm.rod(coal, [x, 1402, 282 - 24 * i], [x, 1451, 295 - 22 * i], 11, 12);
    }
  }
  const right = arm(chest, -1),
    left = arm(chest, 1);
  maul(right.hand);
  return giant.rig(({ t, age, stride, walk, load, strike, move }) => {
    const slam = move === "slam",
      charge = move === "lance",
      wind = Math.sin(stride) * walk;
    // Start the descent with the legs and trunk. The fist leads the head.
    // Age is relative to contact, so the impact does not depend on frame rate.
    const raised = smooth((age + 0.81) / 0.5);
    const recover = 1 - smooth((age - 0.17) / 0.52);
    const fall = smooth((age + 0.31) / 0.31);
    const reach = smooth((age + 0.26) / 0.26);
    const extend = unit((age + 0.226) / 0.226) ** 1.65;
    const coil = slam ? raised * (1 - fall) : load;
    const drive = slam ? fall * recover : strike;
    const draw = slam ? raised * (1 - reach) : load;
    const swing = slam ? reach * recover : strike;
    const bend = slam ? raised * (1 - extend) : load;
    const snap = slam ? extend * recover : strike;
    const lag = slam ? Math.sin(Math.PI * unit((age + 0.235) / 0.235)) : 0;
    const rebound = slam ? Math.sin(Math.PI * unit(age / 0.156)) : 0;
    const drop = (slam ? 0.121 : 0.043) * drive + 0.024 * coil;
    const shift = 0.052 * drive - 0.044 * coil;
    for (const step of steps) step(stride, walk, drop, shift);
    chest.position.y = chest.rest.y - drop;
    chest.position.z = chest.rest.z + shift;
    chest.rotation.order = "YXZ";
    chest.rotation.y = -0.064 * wind - 0.27 * coil + (slam ? 0.36 : 0.26) * drive;
    chest.rotation.x = -0.14 * coil + (slam ? 0.51 : 0.22) * drive + 0.012 * Math.sin(t * 2.3) * (1 - drive);
    helm.rotation.y = -chest.rotation.y * 0.76;
    helm.rotation.x = 0.09 * coil - (slam ? 0.29 : 0.08) * drive;
    right.shoulder.rotation.x = 0.13 * wind - (slam ? 1.48 : charge ? 0.1 : 0.82) * draw - (slam ? 0.55 : 0.81) * swing;
    right.elbow.rotation.x = -0.11 * bend + (slam ? 1.08 : charge ? 0.46 : 0.62) * snap - 0.064 * rebound;
    // With the shaft horizontal, the striking face is parallel to the floor.
    const wrist = slam ? Math.PI / 2 - 0.51 - 0.51 + 0.55 - 1.08 : charge ? -0.31 : 0.71;
    right.hand.rotation.x = -0.095 * bend + wrist * snap - 0.23 * lag - 0.11 * rebound;
    left.shoulder.rotation.x = -0.23 * wind - 0.67 * coil + 0.47 * drive;
    left.elbow.rotation.x = -0.28 * draw;
  });
}
