import { Vector3 } from "three";
import { Carving, Joint, mix, sides, type Point } from "./sculpt.ts";

const root = 0x503228,
  pine = 0x164637,
  green = 0x528631,
  lime = 0xb0c845;
const red = 0xb32924,
  coral = 0xed5528,
  gum = 0x410e28,
  ivory = 0xffe2a2;

export function snapbud() {
  const plant = new Carving();
  plant.name = "bud";
  const trunk = plant.body;
  trunk.rings(
    pine,
    [
      [26, 183, 148, -67],
      [106, 230, 198, -49],
      [221, 131, 112, -31],
      [342, 95, 110, -137],
      [489, 144, 132, -183],
      [560, 121, 115, -117],
    ],
    "bark",
  );
  // A spread of hooked, woody runners drags the bulb along the ground.
  const runners = sides.map((s) => {
    const base = new Joint("leg_" + s, [s * 87, 117, -59], plant);
    for (const z of [-1, 1]) {
      const knee: Point = [s * 258, z > 0 ? 162 : 121, z * 154 - 42];
      const toe: Point = [s * 318, 25, z * 263 - 40];
      base.rod(root, [s * 56, 98, -58], knee, 78, 56, "bark");
      base.rod(0x784332, knee, toe, 60, 34, "bark");
      base.tuft(0xd39a59, toe, [s * 360, 6, z * 336 - 40], 34, 26);
    }
    return base;
  });
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9;
    const p = (r: number, y: number): Point => [Math.sin(a) * r, y, Math.cos(a) * r - 57];
    const tip = p(i % 2 ? 476 : 536, i % 2 ? 104 : 47);
    const start = p(47, 143),
      rib = p(264, i % 2 ? 326 : 256);
    // Folded leaves with a raised spine, dark undersides and a cut tip.
    const wing = (r: number, y: number, w: number) => {
      const [x, , z] = p(r, y),
        dx = Math.cos(a) * w,
        dz = -Math.sin(a) * w;
      return [new Vector3(x, y - 26, z), new Vector3(x + dx, y, z + dz), new Vector3(x, y + 47, z), new Vector3(x - dx, y, z - dz)];
    };
    trunk.loft(
      i % 2 ? 0x29754a : green,
      [
        wing(55, 143, 44),
        wing(232, rib[1] - 40, 133),
        wing(360, rib[1] - 94, 86),
        wing(Math.hypot(tip[0], tip[2] + 57), tip[1], 2),
      ],
      "leaf",
    );
    trunk.rod(lime, start, rib, 12, 10, "leaf", 4);
    trunk.rod(lime, rib, tip, 10, 1, "leaf", 4);
  }

  const neck: Point = [0, 413, -175],
    hinge: Point = [0, 563, -146];
  const head = new Joint("head", neck, plant);
  head.oval(pine, [0, 566, -180], 213, 202, 190, "husk");
  for (const s of sides) {
    head.tuft(green, [s * 115, 537, -114], [s * 334, 861, -395], 111, 68, "leaf");
    head.tuft(0x85ad36, [s * 126, 591, -190], [s * 144, 1000, -350], 103, 61, "leaf");
    head.tuft(pine, [s * 120, 489, -112], [s * 385, 378, -291], 121, 60, "leaf");
  }

  // Each half is a domed shell with a flat palate. A thin gold seam follows
  // its actual rim. Both the teeth and the ridges rotate with the jaw.
  const jaws = sides.map((s) => {
    const jaw = head.joint(s === 1 ? "upper" : "lower", hinge);
    const line = (z: number) => 563 + (z + 146) * (s === 1 ? 0.275 : -0.114);
    const profile = [
      [-227, 88, 87],
      [-122, 216, 205],
      [53, 311, 263],
      [223, 289, 225],
      [366, 204, 143],
      [454, 68, 51],
      [470, 9, 8],
    ];
    const row = (z: number, w: number, h: number) => {
      const y = line(z);
      const pts = [
        [0, -0.04],
        [0.76, -0.03],
        [1, 0.06],
        [0.94, 0.43],
        [0.62, 0.84],
        [0, 1],
        [-0.62, 0.84],
        [-0.94, 0.43],
        [-1, 0.06],
        [-0.76, -0.03],
      ];
      if (s < 0) pts.reverse();
      return pts.map(([x, v]) => new Vector3(x * w, y + s * v * h, z));
    };
    jaw.loft(
      s > 0 ? red : 0x902036,
      profile.map(([z, w, h]) => row(z, w, h)),
      "husk",
    );
    jaw.loft(
      gum,
      profile.slice(1).map(([z, w]) =>
        row(z, w * 0.96, 29).map((p) => {
          p.y -= s * 22;
          return p;
        }),
      ),
    );
    for (const side of sides) {
      for (let j = 1; j < profile.length; j++) {
        const [z, w, h] = profile[j],
          [a, b, k] = profile[j - 1];
        const seam: Point = [side * w, line(z) + s * 5, z];
        jaw.rod(0xf29b39, [side * b, line(a) + s * 5, a], seam, 20, 18, "husk");
        jaw.rod(
          coral,
          [side * b * 0.645, line(a) + s * k * 0.82, a],
          [side * w * 0.645, line(z) + s * h * 0.82, z],
          21,
          14,
          "husk",
        );
      }
      const teeth =
        s > 0
          ? [
              [107, 280, 82],
              [224, 261, 102],
              [326, 206, 73],
              [404, 122, 113],
              [446, 38, 56],
            ]
          : [
              [157, 269, 56],
              [274, 229, 67],
              [354, 161, 88],
              [417, 72, 50],
            ];
      for (const [z, x, len] of teeth) {
        const a: Point = [side * x, line(z) + s * 6, z],
          b: Point = [side * (x - 23), line(z) - s * len, z - 18];
        jaw.rod(ivory, a, b, len * 0.29, 2, "plain", 5);
      }
      for (const [z, x, h] of [
        [32, 248, 174],
        [106, 165, 213],
        [191, 218, 154],
        [243, 129, 197],
      ]) {
        const from: Point = [side * x, line(z) + s * (h - 26), z];
        jaw.oval(0xfabe60, mix(from, [side * x, line(z) + s * h, z], 0.84), 32, 29, 41, "husk", 6);
      }
    }
    if (s === 1) jaw.tuft(coral, [0, 799, -17], [0, 957, 211], 67, 36, "husk");
    else {
      jaw.sweep(
        0x981a42,
        [0, 563, -74],
        [0, 517, 342],
        [
          [0, 94, 52],
          [0.56, 89, 40],
          [1, 28, 20],
        ],
        "husk",
      );
      jaw.rod(0xdf4057, [0, 604, -31], [0, 546, 321], 15, 4);
    }
    return jaw;
  });
  return plant.rig(({ t, load, strike, stride, walk }) => {
    const sway = Math.sin(t * 2.8);
    head.rotation.x = -0.14 - 0.24 * load + 0.46 * strike + 0.038 * sway;
    head.position.z = head.rest.z - 0.076 * load + 0.195 * strike;
    head.position.y = head.rest.y + 0.018 * sway - 0.05 * strike;
    jaws[1].rotation.x = -0.58 * load + 0.163 * strike - 0.028 * sway;
    jaws[0].rotation.x = 0.34 * load - 0.092 * strike;
    runners.forEach((part, i) => {
      const step = Math.sin(stride) * sides[i] * walk;
      part.position.z = part.rest.z + 0.106 * step;
      part.position.y = part.rest.y + 0.074 * Math.max(0, Math.cos(stride) * sides[i]) * walk;
    });
  });
}
