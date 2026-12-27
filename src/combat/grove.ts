import * as THREE from "three";
import { oldBough } from "./bough.ts";
import { snapbud } from "./snapbud.ts";
import { fernLynx } from "./lynx.ts";

// Grove creatures. Draw in millimetres, with +Z toward the player. One mesh per
// joint so that even the bigger creatures take only a handful of draw calls.
type Point = [number, number, number];
type Ring = [height: number, radius: number, depth?: number, forward?: number, sideways?: number];
const sides = [-1, 1];
const ink = 0x281e37, cream = 0xffefbc, gold = 0xffbd43, amber = 0xef702c, bark = 0x673634;
const leaf = 0x80c548, jade = 0x209972, pine = 0x154c48, ruby = 0xd83b4f;

// Broken, stepped bands of paint. The same tile tints all the local pigments.
function makePaint() {
  const pixels = new Uint8Array(64 * 64 * 4).fill(255);
  let seed = 41;
  const random = (n: number) => Math.floor(((seed = seed * 16807 % 2147483647) / 2147483647) * n);
  for (let i = 0; i < 220; i++) {
    const x = random(64), y = random(64), width = 2 + random(11), shade = [149, 184, 213, 255][random(4)];
    for (let u = 0; u < width; u++) {
      const h = random(3) + 1;
      for (let v = 0; v < h; v++) {
        const k = 4 * (((y + v + (u >> 2)) % 64) * 64 + (x + u) % 64);
        pixels.set([shade, shade, shade, 255], k);
      }
    }
  }
  const map = new THREE.DataTexture(pixels, 64, 64);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

class Part {
  positions: number[] = [];
  colors: number[] = [];

  // Join elliptical cross-sections on a straight axis. Vary the radii,
  // centres and number of facets to carve swept forms and sharp creases.
  shape(tint: number, from: Point, to: Point, rings: Ring[], n = 8) {
    const origin = new THREE.Vector3(...from);
    const up = new THREE.Vector3(...to).sub(origin).normalize();
    const right = new THREE.Vector3().crossVectors(up, Math.abs(up.z) > .98 ?
      new THREE.Vector3(0, -1, 0) : new THREE.Vector3(0, 0, 1)).normalize();
    const front = new THREE.Vector3().crossVectors(right, up);
    const pigment = new THREE.Color(tint);
    const rows = rings.map(([h, rx, rz = rx, z = 0, x = 0]) => {
      const centre = origin.clone().addScaledVector(up, h).addScaledVector(front, z).addScaledVector(right, x);
      return Array.from({ length: n }, (_, i) => {
        const a = (i + .5) * Math.PI * 2 / n;
        return centre.clone().addScaledVector(right, rx * Math.sin(a)).addScaledVector(front, rz * Math.cos(a));
      });
    });
    const put = (p: THREE.Vector3, light: number) => {
      this.positions.push(p.x, p.y, p.z);
      this.colors.push(pigment.r * light, pigment.g * light, pigment.b * light);
    };
    const last = rows.length - 1;
    for (let j = 1; j <= last; j++) {
      const a = rows[j - 1], b = rows[j];
      const lo = .67 + .38 * (j - 1) / last, hi = .67 + .38 * j / last;
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        put(a[i], lo); put(a[k], lo); put(b[i], hi);
        put(a[k], lo); put(b[k], hi); put(b[i], hi);
      }
    }
    for (let i = 1; i < n - 1; i++) {
      put(rows[0][0], .64); put(rows[0][i + 1], .64); put(rows[0][i], .64);
      put(rows[last][0], 1); put(rows[last][i], 1); put(rows[last][i + 1], 1);
    }
  }

  orb(c: number, [x, y, z]: Point, rx: number, ry = rx, rz = rx, n = 8) {
    this.shape(c, [x, y, z], [x, y + 1, z], [
      [-ry, .22 * rx, .22 * rz], [-.62 * ry, .8 * rx, .8 * rz], [0, rx, rz],
      [.62 * ry, .8 * rx, .8 * rz], [ry, .22 * rx, .22 * rz],
    ], n);
  }

  rod(c: number, a: Point, b: Point, r: number, tip = r, n = 6) {
    const h = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    this.shape(c, a, b, [[0, r], [h, tip]], n);
  }

  plume(c: number, a: Point, b: Point, w: number, depth = .36) {
    const h = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    this.shape(c, a, b, [[0, w * .5, w * depth], [h * .39, w, w * depth], [h, 2, 2]], 6);
  }

  // Wide dark rims, coloured irises, two glints and a slanted brow, high on
  // the face so the full expression is still there from the play camera.
  eyes(gap: number, y: number, z: number, r: number, iris: number, brow = ink) {
    for (const s of sides) {
      const x = s * gap;
      this.orb(ink, [x, y, z], r * 1.19, r * 1.17, r * .81);
      this.orb(iris, [x, y + r * .13, z + r * .35], r, r, r * .68);
      this.orb(ink, [x * .96, y + r * .31, z + r * .7], r * .63, r * .78, r * .48);
      this.orb(0xfffbe1, [x - .22 * r, y + .67 * r, z + r], .28 * r, .28 * r, .23 * r, 5);
      this.orb(cream, [x + .39 * r, y + .14 * r, z + 1.03 * r], .12 * r);
      this.rod(brow, [x - s * r, y + .73 * r, z + .62 * r], [x + s * 1.28 * r, y + r * 1.43, z], .29 * r, r * .16);
    }
  }

  finish(name: string, pivot: Point, material: THREE.Material) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(this.colors, 3));
    geo.computeVertexNormals();
    // Pick the widest projection for each facet to keep pixels square on
    // vertical faces as well as the tops of the hats, leaves and antlers.
    const normals = geo.getAttribute("normal");
    const uv = new THREE.BufferAttribute(new Float32Array(normals.count * 2), 2);
    for (let i = 0; i < normals.count; i++) {
      const x = Math.abs(normals.getX(i)), y = Math.abs(normals.getY(i)), z = Math.abs(normals.getZ(i));
      const top = y >= Math.max(x, z), j = i * 3;
      uv.setXY(i, this.positions[j + (!top && x > z ? 2 : 0)] / 640, this.positions[j + (top ? 2 : 1)] / 640);
    }
    geo.setAttribute("uv", uv);
    geo.translate(-pivot[0], -pivot[1], -pivot[2]).scale(.001, .001, .001);
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name;
    mesh.position.set(...pivot).multiplyScalar(.001);
    return mesh;
  }
}

type Joint = (name: string, pivot: Point) => Part;
type Design = (body: Part, joint: Joint) => void;

function feet(joint: Joint, c: number, x: number, z: number, w: number) {
  for (const s of sides) {
    const foot = joint(s > 0 ? "leg_l" : "leg_r", [x * s, w * 1.7, z]);
    foot.orb(c, [s * x, w * .76, z], w, w * .76, w * 1.33);
    for (const i of sides) foot.orb(cream, [x * s + i * w * .32, w * .57, z + w], w * .25, w * .23, w * .39);
  }
}

const cap: Design = (body, joint) => {
  feet(joint, 0x964144, 190, 65, 145);
  body.orb(cream, [0, 444, 26], 320, 352, 292);
  body.orb(0xe39a5c, [0, 284, 20], 335, 94, 276);
  for (const s of sides) {
    body.plume(cream, [s * 196, 406, -16], [s * 466, 326, 123], 97, .66);
    body.orb(ruby, [s * 221, 446, 231], 44, 28, 36);
  }
  body.eyes(115, 517, 274, 71, 0x52c5c9, bark);
  body.orb(bark, [0, 399, 311], 42, 25, 16);
  const head = joint("head", [0, 677, 0]);
  // The brim sweeps up at the front, keeping the eyes visible from above.
  const base: Point = [0, 684, -68], axis: Point = [0, 1050, -182];
  head.shape(0xffcb85, base, axis, [[-84, 257], [-45, 535, 452], [5, 590, 493]], 12);
  head.shape(ruby, base, axis, [[-3, 603, 502], [76, 592, 491], [281, 371, 310], [379, 161], [386, 32]], 12);
  for (let i = 0; i < 7; i++) {
    const a = i * 2 * Math.PI / 7;
    const x = 437 * Math.sin(a), z = 363 * Math.cos(a);
    const p: Point = [x, 844 + z * .32, -130 + z];
    head.rod(cream, p, [x * 1.13, p[1] + 66 + z * .041, p[2] + z * .12 - 16], i % 2 ? 67 : 94, i % 2 ? 54 : 83, 8);
  }
  head.orb(gold, [49, 1054, -138], 106, 32, 112);
};

const wasp: Design = (body, joint) => {
  body.orb(ink, [0, 361, -45], 253, 239, 287);
  const tail = joint("tail", [0, 361, -138]);
  const a: Point = [0, 411, -90], b: Point = [0, 217, -725];
  tail.shape(gold, a, b, [[0, 114], [181, 273], [316, 255], [521, 100]]);
  tail.shape(ink, a, b, [[213, 278], [299, 273]]);
  tail.shape(ink, a, b, [[409, 198], [510, 132], [689, 3]]);
  const head = joint("head", [0, 402, 139]);
  head.orb(gold, [0, 439, 245], 336, 261, 241);
  head.eyes(158, 484, 386, 120, 0x59dbdd);
  for (const s of sides) {
    head.plume(ink, [s * 92, 319, 414], [s * 49, 217, 586], 54, .86);
    head.rod(ink, [s * 107, 610, 220], [s * 235, 841, 181], 25, 14);
    head.orb(amber, [s * 235, 841, 181], 48);
    for (const z of [-108, 39]) {
      body.rod(ink, [s * 125, 282, z], [s * 270, 192, z + 41], 30, 23);
      body.rod(ink, [s * 270, 192, z + 41], [s * 320, 3, z + 110], 31, 7);
    }
    const wing = joint(s > 0 ? "wing_l" : "wing_r", [s * 117, 513, -33]);
    for (const i of [0, 1]) {
      const root: Point = [s * 117, 513, -33];
      const tip: Point = [s * (803 - i * 215), 820 - i * 198, -162 - i * 323];
      wing.plume(i ? 0x66b2ce : 0xc1ede6, root, tip, 174 - i * 43, .2);
      wing.rod(cream, [s * 117, 512, 0], tip, 19, 3);
    }
  }
};

// The two diagonal pairs stride together. The shoulder and hip stay nested
// inside the torso through the gait, even on the long-legged stag.
function beast(joint: Joint, coat: number, boot: number, halfWidth: number, hip: number, girth: number) {
  for (const s of sides) {
    const leg = joint(s > 0 ? "leg_l" : "leg_r", [s * halfWidth, hip, -40]);
    for (const d of sides) {
      const x = s * d * halfWidth, z = d * 239 - 48;
      leg.orb(coat, [x, hip, z], girth * 1.28, girth * 1.5, girth * 1.36);
      leg.rod(coat, [x, hip, z], [x, 70, z - 20], girth, girth * .63);
      leg.rod(boot, [x, 148, z], [x, 19, z + 5], girth * .79, girth * .95);
      leg.orb(boot, [x, 57, z + 30], girth, 57, girth * 1.25);
    }
  }
}

const tusk: Design = (body, joint) => {
  const bristle = 0x533042, coat = 0xab4b38;
  beast(joint, coat, bristle, 225, 327, 126);
  body.orb(coat, [0, 503, -100], 404, 401, 497, 10);
  const tail = joint("tail", [0, 536, -515]);
  tail.rod(bristle, [0, 539, -496], [0, 655, -682], 31, 23);
  tail.plume(amber, [0, 628, -644], [32, 813, -708], 60, .9);
  for (let i = 0; i < 5; i++) {
    const y = 1056 - i * i * 9;
    body.plume(i % 2 ? bristle : 0x713946, [0, 726 - i * 18, 212 - i * 112], [0, y, 74 - i * 129], 156 - i * 17, .74);
  }
  const head = joint("head", [0, 516, 139]);
  head.orb(bristle, [0, 552, 262], 428, 368, 316);
  head.orb(coat, [0, 501, 337], 374, 274, 285);
  head.eyes(177, 646, 521, 74, gold, 0xe27536);
  head.orb(0xe48669, [0, 501, 601], 194, 126, 111);
  for (const s of sides) {
    head.plume(bristle, [s * 206, 738, 238], [s * 464, 947, 43], 103, .7);
    head.plume(amber, [s * 222, 779, 297], [s * 444, 931, 78], 65);
    head.orb(ink, [s * 71, 533, 697], 36, 55, 20);
    head.rod(cream, [s * 184, 367, 478], [s * 364, 459, 600], 73, 53);
    head.rod(cream, [s * 364, 448, 600], [s * 440, 659, 612], 60, 3);
    head.plume(bristle, [s * 231, 441, 317], [s * 538, 563, -8], 116, .63);
  }
};

const briar: Design = (body, joint) => {
  body.orb(pine, [0, 204, -50], 324, 196, 300);
  body.rod(jade, [0, 148, -10], [0, 688, -19], 171, 106);
  for (let i = 0; i < 7; i++) {
    const a = i * 2 * Math.PI / 7, x = Math.sin(a), z = Math.cos(a);
    body.plume(i % 2 ? pine : jade, [0, 215, 0], [x * 567, 3, z * 514], 138, .58);
    body.rod(leaf, [x * 235, 165, z * 238], [x * 398, 415, z * 377], 68, 4);
  }
  const head = joint("head", [0, 518, -34]);
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9, x = Math.sin(a), y = Math.cos(a);
    head.plume(i % 2 ? ruby : 0xf66b4c, [x * 176, 797 + y * 195, -110],
      [x * 606, 797 + y * 564, -236 - y * 54], 169, .67);
    head.rod(gold, [x * 337, 797 + y * 352, -46], [x * 452, 797 + y * 427, -122], 33, 5);
  }
  head.orb(0x5b2542, [0, 769, 0], 366, 343, 326, 10);
  head.eyes(139, 922, 238, 82, gold, ruby);
  const base: Point = [0, 674, 209], axis: Point = [0, 728, 557];
  head.shape(jade, base, axis, [[0, 181], [197, 124], [271, 187]]);
  head.shape(leaf, base, axis, [[256, 188], [317, 165], [332, 129]]);
  head.shape(ink, base, axis, [[332, 115], [335, 107]]);
  head.orb(gold, [0, 726, 530], 67, 63, 48);
};

const buckler: Design = (body, joint) => {
  for (const s of sides) {
    const foot = joint(s > 0 ? "leg_l" : "leg_r", [s * 223, 281, 0]);
    for (let i = -1; i <= 1; i++) {
      const knee: Point = [s * (507 - Math.abs(i) * 44), 223, 264 * i];
      foot.rod(ink, [s * 193, 264, i * 169], knee, 61, 42);
      foot.rod(0x477293, knee, [s * 543, 2, i * 328], 63, 4);
      foot.orb(gold, knee, 50);
    }
  }
  body.orb(ink, [0, 351, -62], 433, 265, 488);
  body.orb(0x204c76, [0, 532, -155], 462, 363, 408, 10);
  body.rod(gold, [0, 894, -113], [0, 769, -461], 36, 27);
  body.rod(gold, [0, 769, -461], [0, 448, -555], 29, 11);
  for (const s of sides) {
    body.orb(0x389eab, [s * 179, 797, -289], 64, 48, 72);
    body.orb(0x389eab, [s * 241, 663, -439], 42, 45, 48);
  }
  const head = joint("head", [0, 481, 61]);
  const a: Point = [0, 487, 65], b: Point = [0, 603, 404];
  head.shape(0xbf772d, a, b, [[-22, 285, 305], [79, 541, 504], [145, 526, 484]], 8);
  head.shape(0x246496, a, b, [[142, 462, 430], [261, 344, 333], [323, 113, 135]], 8);
  for (const s of sides) {
    head.rod(gold, [s * 113, 900, 80], [s * 423, 598, 280], 49, 26);
    head.rod(cream, [s * 286, 353, 348], [s * 420, 456, 533], 71, 5);
    head.orb(gold, [s * 380, 405, 371], 47);
  }
  head.eyes(144, 556, 354, 81, gold);
  head.plume(amber, [0, 682, 352], [0, 1164, 353], 99, .86);
  head.plume(gold, [0, 689, 413], [0, 1164, 353], 44, .68);
};

const morel: Design = (body, joint) => {
  const cloth = 0x623977, veil = 0x35294e;
  feet(joint, veil, 167, 0, 144);
  body.shape(cloth, [0, 0, 0], [0, 1, 0], [[96, 391, 332], [371, 271, 247], [788, 129]]);
  body.shape(gold, [0, 0, 0], [0, 1, 0], [[163, 378, 330], [205, 351, 312]]);
  body.orb(0xb566ba, [0, 548, 0], 325, 137, 285);
  body.orb(gold, [0, 532, 287], 83, 95, 40, 5);
  body.orb(0x52dace, [0, 550, 307], 44, 69, 34, 5);
  for (const s of sides) {
    body.plume(cloth, [s * 176, 535, 0], [s * 474, 424, 138], 151, .66);
    body.orb(cream, [s * 361, 501, 162], 87, 104, 91);
  }
  body.rod(bark, [320, 9, 192], [539, 957, 240], 32, 41);
  body.rod(gold, [518, 884, 237], [546, 987, 246], 42, 83);
  body.orb(0x57eed1, [551, 1042, 247], 107, 135, 99, 5);
  const head = joint("head", [0, 642, 0]);
  head.orb(veil, [0, 789, 19], 279, 246, 233);
  head.eyes(110, 808, 210, 72, 0x55ffcc, 0x9771b0);
  const a: Point = [0, 930, -62], b: Point = [0, 1240, -172];
  head.shape(cream, a, b, [[-43, 306, 275], [20, 489, 401], [63, 470, 391]], 10);
  head.shape(0x8041a4, a, b, [[55, 495, 415], [213, 328, 290], [444, 218, 157, 0, -60], [584, 95, 105, 0, -169], [608, 7, 7, 0, -341]], 10);
  head.shape(0xd77895, a, b, [[121, 441, 384], [178, 389, 333]], 10);
  for (let i = 0; i < 7; i++) {
    const t = i * Math.PI * 2 / 7, y = (i % 2 ? 1289 : 1172);
    head.orb(0xd69ad6, [(y > 1200 ? 225 : 275) * Math.sin(t) - 50, y + Math.cos(t) * 68,
      (y > 1200 ? 184 : 244) * Math.cos(t) - 171], 59, 79, 48, 6);
  }
  head.orb(gold, [-319, 1467, -259], 60);
};

const antler: Design = (body, joint) => {
  const coat = 0x49775b, moss = 0xa7c444;
  beast(joint, coat, pine, 172, 557, 79);
  body.orb(coat, [0, 631, -76], 291, 256, 472, 10);
  body.rod(pine, [0, 533, 169], [0, 968, 307], 253, 166);
  body.plume(cream, [0, 543, -402], [0, 851, -689], 113, .56);
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      body.plume(i % 2 ? jade : moss, [0, 791, 250 - i * 149], [s * 313, 625, -23 - i * 134], 114, .64);
      body.orb(cream, [s * (263 - Math.max(0, i - 1) * 16), 677, 19 - i * 95], 27);
    }
    body.plume(moss, [s * 137, 861, 225], [s * 121, 466, 423], 124);
  }
  const head = joint("head", [0, 880, 232]);
  head.orb(coat, [0, 1011, 343], 284, 251, 249);
  head.orb(cream, [0, 933, 486], 165, 144, 172);
  head.orb(ink, [0, 977, 633], 83, 48, 50);
  head.eyes(142, 1057, 508, 72, gold, pine);
  head.plume(gold, [0, 1058, 537], [0, 1284, 407], 62, .68);
  for (const s of sides) {
    head.plume(jade, [s * 194, 1017, 270], [s * 537, 1146, 209], 105, .64);
    head.plume(moss, [s * 204, 1017, 309], [s * 514, 1136, 216], 52, .78);
    const fork: Point = [s * 364, 1387, 97];
    head.rod(gold, [s * 113, 1129, 287], fork, 73, 46);
    head.rod(cream, fork, [s * 393, 1635, -50], 49, 5);
    head.rod(cream, [s * 320, 1338, 134], [s * 656, 1497, 162], 52, 5);
    head.rod(gold, [s * 493, 1415, 141], [s * 532, 1607, 27], 33, 3);
    head.rod(cream, [s * 193, 1214, 243], [s * 101, 1467, 207], 44, 4);
  }
};

const designs: Record<string, Design> = { cap, wasp, tusk, briar, buckler, morel, antler };

export const isGrove = (id: string) => id === "bud" || id === "lynx" || id === "timber" || Object.hasOwn(designs, id);

export function grove(id: string): THREE.Group {
  if (id === "timber") return oldBough();
  if (id === "bud") return snapbud();
  if (id === "lynx") return fernLynx();
  if (!Object.hasOwn(designs, id)) throw new Error(`Unknown grove creature: ${id}`);
  const root = new THREE.Group();
  root.name = id;
  const parts: [Part, string, Point][] = [];
  const joint: Joint = (name, pivot) => {
    const part = new Part();
    parts.push([part, name, pivot]);
    return part;
  };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, map: makePaint(), roughness: .88 });
  designs[id](joint("body", [0, 0, 0]), joint);
  for (const [part, name, pivot] of parts) root.add(part.finish(name, pivot, material));
  return root;
}
