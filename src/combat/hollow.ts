import * as THREE from "three";
import { hammerstone } from "./hammerstone.ts";

// The hollow's animals share a mineral palette. Amber marks the foundry
// creatures, sea glass the deep caves, and moonstone the nocturnal flyers.
const ink = 0x201a31, iron = 0x43405c, slate = 0x696886, cream = 0xffedc3;
const brass = 0xe29a42, sun = 0xffcf5d, mint = 0x72e9ce, ice = 0xc5fff0;
const sides = [-1, 1];
type XYZ = [number, number, number];

/** Short strokes on a repeating 32px tile, multiplied by each facet's pigment. */
function paint() {
  const texels = new Uint8Array(32 * 32 * 4).fill(255);
  let seed = 149;
  const roll = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 100; i++) {
    const x = Math.floor(roll() * 32), y = Math.floor(roll() * 32);
    const n = 1 + Math.floor(roll() * 5), tone = 163 + Math.floor(roll() * 74);
    for (let j = 0; j < n; j++) {
      const k = ((x + j) % 32 + 32 * ((y + (j > 2 ? 1 : 0)) % 32)) * 4;
      texels.set([tone, tone + 5, tone + 13], k);
    }
  }
  const map = new THREE.DataTexture(texels, 32, 32);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .84 });
}

const orb = new THREE.SphereGeometry(1, 10, 6);
const knuckle = new THREE.IcosahedronGeometry(1);
const block = new THREE.BoxGeometry(2, 2, 2);
const jewel = new THREE.OctahedronGeometry(1);
const up = new THREE.Vector3(0, 1, 0);

/** Bake directly into one triangle list per pivot. All dimensions are radii
 * in metres. Planar mapping per face keeps the grain square on long shapes. */
class Part {
  private points: number[] = [];
  private shades: number[] = [];
  private uv: number[] = [];
  private children: Part[] = [];
  private name: string;
  private at: XYZ;

  constructor(name: string, at: XYZ = [0, 0, 0]) {
    this.name = name;
    this.at = at;
  }

  joint(name: string, at: XYZ) {
    const child = new Part(name, at);
    this.children.push(child);
    return child;
  }

  finish(root: THREE.Group, material: THREE.Material) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.points, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(this.shades, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = this.name;
    mesh.position.set(...this.at);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    for (const child of this.children) child.finish(root, material);
  }

  private stamp(geo: THREE.BufferGeometry, pigment: number, at: XYZ, size: XYZ, rotation: XYZ | THREE.Quaternion) {
    const q = rotation instanceof THREE.Quaternion ? rotation : new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), q, new THREE.Vector3(...size));
    const tint = new THREE.Color(pigment);
    // Keep glints, hot coals and moonstone visible through the valley's tone mapper.
    if (pigment === ice || pigment === mint || pigment === sun || pigment === 0xfffbea) tint.multiplyScalar(1.75);
    const pos = geo.getAttribute("position");
    const tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const normal = new THREE.Vector3();
    for (let i = 0; i < (geo.index?.count ?? pos.count); i += 3) {
      for (let j = 0; j < 3; j++) tri[j].fromBufferAttribute(pos, geo.index?.getX(i + j) ?? i + j).applyMatrix4(m);
      THREE.Triangle.getNormal(tri[0], tri[1], tri[2], normal);
      const floor = Math.abs(normal.y) >= Math.max(Math.abs(normal.x), Math.abs(normal.z));
      for (const p of tri) {
        const light = .89 + normal.y * .11 + THREE.MathUtils.clamp((p.y - at[1]) * .55, -.18, .15);
        this.points.push(p.x, p.y, p.z);
        this.shades.push(tint.r * light, tint.g * light, tint.b * light);
        this.uv.push((floor || Math.abs(normal.z) > Math.abs(normal.x) ? p.x : p.z) * 1.55, (floor ? p.z : p.y) * 1.55);
      }
    }
  }

  oval(color: number, at: XYZ, r: XYZ, turn: XYZ = [0, 0, 0]) {
    this.stamp(orb, color, at, r, turn);
  }
  box(color: number, at: XYZ, r: XYZ, turn: XYZ = [0, 0, 0]) {
    this.stamp(block, color, at, r, turn);
  }
  gem(color: number, at: XYZ, r: XYZ, turn: XYZ = [0, 0, 0]) {
    this.stamp(jewel, color, at, r, turn);
  }
  bend(color: number, at: XYZ, r: number) {
    this.stamp(knuckle, color, at, [r, r, r], [0, 0, 0]);
  }
  // A taper can be a horn, a leg, a feather shaft or a wheel-thrown pot.
  rod(color: number, from: XYZ, to: XYZ, base: number, tip = base, facets = 7) {
    const axis = new THREE.Vector3(...to).sub(new THREE.Vector3(...from));
    const middle: XYZ = [(to[0] + from[0]) / 2, (to[1] + from[1]) / 2, (to[2] + from[2]) / 2];
    const shape = new THREE.CylinderGeometry(tip, base, axis.length(), facets);
    this.stamp(shape, color, middle, [1, 1, 1], new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()));
  }
  eye([x, y, z]: XYZ, r: number, iris: number, slant = 0) {
    const tilt: XYZ = [-.32, .15 * Math.sign(x), slant * Math.sign(x)];
    this.oval(ink, [x, y, z], [r, 1.08 * r, .58 * r], tilt);
    this.oval(iris, [x, y + .08 * r, z + .26 * r], [.82 * r, .88 * r, .46 * r], tilt);
    this.oval(ink, [x * .97, y + .17 * r, z + .57 * r], [.44 * r, .61 * r, .23 * r], tilt);
    this.box(0xfffbea, [x - .16 * r, y + .5 * r, z + .76 * r], [.21 * r, .21 * r, .07 * r], tilt);
    this.box(cream, [x + .25 * r, y + .07 * r, z + .78 * r], [.08 * r, .08 * r, .04 * r], tilt);
    if (slant) {
      const half = Math.sign(x) * r;
      this.rod(ink, [x - half, y + (.94 - slant) * r, z + .66 * r], [x + half, y + (.94 + slant) * r, z + .28 * r], .204 * r, .121 * r);
    }
  }
}

const limb = (side: number) => side > 0 ? "leg_l" : "leg_r";
const wing = (side: number) => side > 0 ? "wing_l" : "wing_r";

function crab(b: Part) {
  const rust = 0xb74438, vermilion = 0xe97041;
  b.oval(rust, [0, .39, 0], [.46, .29, .37]);
  b.oval(0xefab6a, [0, .33, .18], [.34, .18, .22]);
  b.rod(iron, [0, .49, 0], [0, .62, 0], .48, .41, 8);
  b.rod(slate, [0, .61, 0], [0, .76, 0], .42, .23, 8);
  b.gem(mint, [-.1, .76, -.07], [.14, .21, .14], [0, 0, .3]);
  b.gem(ice, [.07, .72, -.05], [.1, .14, .1], [0, 0, -.25]);
  b.box(ink, [0, .39, .397], [.072, .018, .012]);
  for (const s of sides) {
    const legs = b.joint(limb(s), [s * .28, .33, 0]);
    for (const j of [-1, 0, 1]) {
      const end: XYZ = [s * (.31 - .06 * Math.abs(j)), .005, j * .24];
      legs.rod(rust, [0, 0, j * .12], end, .064, .081);
      legs.rod(iron, end, [s * .36, -.33, j * .33], .09, 0);
    }
    b.rod(vermilion, [s * .125, .5, .24], [s * .17, .77, .34], .058, .073);
    b.eye([s * .17, .77, .34], .111, sun, .35);
    const r = s < 0 ? .225 : .16;
    b.rod(rust, [s * .3, .33, .12], [s * .54, .47, .33], .095, .11);
    b.oval(vermilion, [s * .55, .52, .4], [r, r, r * .94]);
    b.rod(rust, [s * .59, .58, .49], [s * .59, .65 + r, .6], r * .61, 0);
    b.rod(cream, [s * .46, .55, .48], [s * .38, .58 + r, .59], r * .44, 0);
  }
}

function moth(b: Part) {
  const grape = 0x55366d, lilac = 0xaa87e4;
  b.oval(grape, [0, .36, -.05], [.16, .35, .16], [.36, 0, 0]);
  b.oval(mint, [0, .115, -.15], [.13, .115, .13]);
  b.oval(cream, [0, .55, .02], [.29, .19, .26]);
  const h = b.joint("head", [0, .61, .08]);
  h.oval(0x74509e, [0, .1, .04], [.272, .235, .23]);
  h.gem(ice, [0, .24, .225], [.042, .076, .03]);
  for (const s of sides) {
    h.eye([s * .135, .105, .212], .106, mint);
    h.rod(grape, [s * .09, .25, .02], [s * .24, .49, 0], .025, .018);
    h.gem(sun, [s * .24, .49, 0], [.045, .071, .046], [0, 0, -s * .45]);
    const w = b.joint(wing(s), [s * .1, .51, -.07]);
    // Folded forewings with crescent markings, forked trailing streamers.
    const tilt: XYZ = [-.34, s * .26, s * .66];
    w.oval(grape, [s * .38, .24, -.1], [.54, .26, .066], tilt);
    w.oval(lilac, [s * .39, .24, -.05], [.48, .21, .062], tilt);
    w.oval(ice, [s * .51, .33, -.003], [.127, .145, .031], tilt);
    w.oval(grape, [s * .557, .355, .016], [.099, .111, .03], tilt);
    w.gem(sun, [s * .283, .174, .046], [.041, .06, .035]);
    w.oval(0x74509e, [s * .29, -.093, -.08], [.327, .19, .075], [-.43, 0, -s * .44]);
    w.gem(mint, [s * .39, -.125, -.005], [.12, .06, .025], [0, 0, -s * .46]);
    w.rod(lilac, [s * .34, -.17, -.12], [s * .5, -.51, -.27], .097, 0);
  }
}

function ram(b: Part) {
  const wool = 0xffdfab, umber = 0x734439;
  b.oval(0xbd8657, [0, .51, -.1], [.34, .37, .48]);
  b.oval(wool, [0, .67, -.16], [.37, .34, .45]);
  b.oval(cream, [0, .68, -.54], [.139, .142, .14]);
  const h = b.joint("head", [0, .72, .19]);
  h.oval(umber, [0, .085, .14], [.317, .337, .295]);
  h.oval(0xbe825e, [0, -.034, .371], [.207, .16, .15]);
  h.oval(ink, [0, .001, .494], [.099, .059, .046]);
  h.oval(cream, [0, .335, .142], [.277, .157, .22]);
  h.gem(brass, [0, .293, .348], [.073, .125, .046]);
  for (const s of sides) {
    const l = b.joint(limb(s), [s * .196, .4, 0]);
    for (const z of [-.33, .19]) {
      l.rod(umber, [0, 0, z], [0, -.32, z], .113, .072);
      l.rod(iron, [0, -.4, z], [0, -.27, z], .11, .083);
    }
    b.oval(wool, [s * .23, .65, .097], [.22, .245, .259]);
    h.eye([s * .144, .142, .387], .091, sun, .22);
    // Successive blocks of horn spiral from the forehead past the ears.
    let last: XYZ = [s * .195, .292, .095];
    for (let j = 0; j < 11; j++) {
      const a = j * .492 + .76, r = .315 - .014 * j;
      const end: XYZ = [s * (.327 + j * .013), .158 + r * Math.sin(a), .15 + r * Math.cos(a)];
      const thickness = .134 - .009 * j;
      const tone = j === 3 || j === 4 ? brass : j % 2 ? iron : slate;
      h.rod(tone, last, end, thickness + .013, j===10 ? 0 : thickness, 8);
      if (j < 10) h.bend(tone, end, thickness * 1.08);
      last = end;
    }
  }
}

function kiln(b: Part) {
  const clay = 0xc25538, glaze = 0x2c8e93;
  b.rod(clay, [0, .14, 0], [0, .6, 0], .269, .46, 12);
  b.rod(0xe27646, [0, .6, 0], [0, .87, 0], .46, .295, 12);
  b.rod(glaze, [0, .266, 0], [0, .469, 0], .333, .42, 12);
  for (let j = 0; j < 12; j++) {
    const a = j * Math.PI / 6;
    b.gem(j % 2 ? cream : sun, [.39 * Math.sin(a), .37, .39 * Math.cos(a)], [.077, .082, .032], [0, a, 0]);
  }
  const h = b.joint("head", [0, .84, 0]);
  h.rod(clay, [0, -.03, 0], [0, .162, 0], .274, .264, 12);
  h.rod(brass, [0, .064, 0], [0, .12, 0], .285, .29, 12);
  h.rod(glaze, [0, .115, 0], [0, .219, 0], .33, .344, 12);
  h.rod(ink, [0, .213, 0], [0, .226, 0], .279, .281, 12);
  h.rod(0xff8830, [0, .224, 0], [0, .23, 0], .225, .225, 12);
  h.gem(sun, [-.034, .257, -.05], [.141, .23, .144], [.11, 0, .24]);
  h.gem(cream, [.06, .248, .066], [.109, .144, .08]);
  for (const s of sides) {
    const l = b.joint(limb(s), [s * .176, .23, 0]);
    l.rod(iron, [0, 0, 0], [0, -.23, 0], .095, .134);
    b.rod(glaze, [s * .32, .53, 0], [s * .565, .654, 0], .076, .075);
    b.rod(glaze, [s * .565, .654, 0], [s * .398, .825, 0], .075, .065);
    b.rod(glaze, [s * .398, .825, 0], [s * .245, .772, 0], .065, .063);
    b.eye([s * .158, .716, .352], .099, sun, .32);
  }
  // Forward-facing ceramic nozzle.
  b.rod(brass, [0, .598, .366], [0, .563, .6], .101, .132, 10);
  b.rod(ink, [0, .563, .588], [0, .561, .606], .092, .095, 10);
  b.rod(0xff8039, [0, .56, .604], [0, .559, .612], .051, .051, 10);
}

function shell(b: Part) {
  const jade = 0x28a993, blue = 0x417ab2;
  b.oval(0x38787d, [0, .155, 0], [.343, .155, .608]);
  b.oval(mint, [0, .237, 0], [.36, .15, .589]);
  b.oval(iron, [0, .589, -.127], [.413, .441, .474]);
  b.oval(blue, [0, .613, -.127], [.422, .396, .42]);
  const h = b.joint("head", [0, .237, .341]);
  h.oval(jade, [0, .132, .09], [.24, .239, .209]);
  h.oval(ice, [0, .093, .21], [.152, .1, .107]);
  h.box(ink, [0, .129, .311], [.052, .012, .012]);
  h.gem(iron, [0, .235, .254], [.165, .171, .082]);
  h.gem(brass, [0, .247, .286], [.117, .134, .072]);
  h.gem(mint, [0, .253, .342], [.061, .082, .033]);
  for (const s of sides) {
    h.rod(jade, [s * .104, .21, .12], [s * .18, .398, .169], .063, .043);
    h.eye([s * .18, .433, .181], .099, sun, .14);
    // Raised ammonite spiral inlaid into both faces of the shell.
    let last: XYZ = [s * .435, .606, -.13];
    for (let j = 0; j < 15; j++) {
      const a = j * .574, r = .062 + j * .018;
      const next: XYZ = [s * (.438 - .124 * (j / 14) ** 2), .606 + r * Math.cos(a), -.13 + r * Math.sin(a)];
      b.rod(j<4 ? ice : mint, last, next, .031, .036, 5);
      last = next;
    }
  }
  for (let j = -1; j <= 1; j++) {
    const z = -.13 + j * .258, x = j === 0 ? -.124 : .085;
    b.gem(j === 0 ? mint : 0x66cbc9, [x, .99 - Math.abs(j) * .086, z], [.187, j === 0 ? .378 : .261, .178], [j * .58, .3, -x * 2]);
    b.gem(ice, [x + .115, 1.01 - Math.abs(j) * .082, z + .027], [.035, .123, .063], [j * .58, .24, -x * 2]);
  }
}

function newt(b: Part) {
  const red = 0xb33b39, coral = 0xed6136;
  b.oval(0x672f46, [0, .302, -.07], [.238, .231, .401]);
  b.oval(coral, [0, .357, -.083], [.213, .208, .386]);
  for (let j = 0; j < 4; j++)
    b.rod(j % 2 ? brass : sun, [0, .512, -.246 + j * .118], [0, .69 + j * .032, -.35 + j * .125], .076, 0);
  const tail = b.joint("tail", [0, .327, -.337]);
  tail.rod(red, [0, 0, 0], [-.16, .074, -.312], .165, .095);
  tail.rod(coral, [-.154, .072, -.304], [-.144, .271, -.477], .105, .051);
  tail.gem(brass, [-.135, .345, -.486], [.12, .245, .127], [-.34, 0, -.19]);
  tail.gem(cream, [-.124, .329, -.398], [.067, .132, .052], [-.34, 0, -.19]);
  const h = b.joint("head", [0, .446, .169]);
  h.oval(sun, [0, -.017, .181], [.304, .156, .282]);
  h.oval(ink, [0, .001, .193], [.344, .092, .293]);
  h.oval(coral, [0, .114, .165], [.36, .235, .328]);
  for (const s of sides) {
    const l = b.joint(limb(s), [s * .173, .278, 0]);
    for (const z of [-.277, .159]) {
      l.rod(red, [0, 0, z], [s * .173, -.071, z - .055], .105, .086);
      l.rod(coral, [s * .173, -.071, z - .055], [s * .197, -.205, z + .016], .079, .069);
      for (const j of [-1, 0, 1])
        l.rod(brass, [s * .199, -.197, z + .016], [s * (.238 + .065 * j), -.255, z + .134], .043, .026, 5);
    }
    h.oval(red, [s * .191, .222, .243], [.145, .169, .139]);
    h.eye([s * .187, .252, .351], .122, sun, .26);
    h.oval(ink, [s * .073, .126, .478], [.021, .017, .018]);
    for (let j = 0; j < 3; j++) {
      const end: XYZ = [s * (.497 - j * .071), .153 + j * .144, -.083];
      h.rod(red, [s * .228, .05 + j * .07, .108], end, .091, .049);
      h.gem(sun, end, [.069, .092, .079], [.06, 0, -s * (1 - j * .34)]);
    }
  }
}

function bell(b: Part) {
  const bronze = 0x975144, patina = 0x318c84;
  // The clapper and ribbon swing underneath a flared, verdigris bell.
  const tail = b.joint("tail", [0, .413, 0]);
  tail.rod(ink, [0, 0, 0], [0, -.234, .06], .047);
  tail.oval(sun, [0, -.28, .063], [.132, .133, .125]);
  for (const s of sides) {
    tail.gem(s===1 ? mint : ice, [s * .2, -.148, -.22], [.091, .267, .057], [.34, 0, s * .31]);
    b.rod(patina, [s * .346, .629, 0], [s * .587, .461, -.107], .092, .05);
    b.gem(mint, [s * .605, .401, -.117], [.092, .152, .096], [.14, 0, s * .46]);
  }
  b.rod(bronze, [0, .368, 0], [0, .654, 0], .467, .346, 12);
  b.rod(brass, [0, .32, 0], [0, .41, 0], .5, .471, 12);
  b.rod(mint, [0, .411, 0], [0, .448, 0], .463, .449, 12);
  b.rod(iron, [0, .525, 0], [0, .875, 0], .418, .313, 12);
  b.oval(patina, [0, .789, 0], [.35, .345, .35]);
  b.rod(brass, [0, .835, 0], [0, .91, 0], .36, .344, 12);
  for (let j = 0; j < 12; j++) {
    const a = j * Math.PI / 6;
    b.gem(brass, [.365 * Math.sin(a), .831, .365 * Math.cos(a)], [.062, .102, .042], [0, a, 0]);
  }
  for (const s of sides) {
    b.eye([s * .157, .672, .32], .115, mint, -.18);
    b.rod(brass, [s * .088, 1.08, 0], [s * .128, 1.24, 0], .052, .036);
    b.rod(sun, [s * .131, 1.24, 0], [0, 1.352, 0], .036, .042);
  }
  b.gem(ice, [0, .63, .387], [.049, .091, .04]);
  b.gem(mint, [0, 1.207, .012], [.049, .082, .06]);
}

function drake(b: Part) {
  const purple = 0x684592, orchid = 0xa466c4, fruit = 0xe45e8a;
  b.oval(purple, [0, .482, -.065], [.37, .43, .415]);
  b.oval(0xe09975, [0, .467, .129], [.273, .336, .235]);
  for (let j = 0; j < 3; j++) {
    b.oval(brass, [0, .358 + j * .116, .238], [.231, .08, .127]);
    b.gem(orchid, [0, .67 + j * .134, -.373 + j * .12], [.126, .234, .195], [-.65, 0, 0]);
  }
  const tail = b.joint("tail", [0, .377, -.312]);
  tail.rod(purple, [0, 0, 0], [.23, -.188, -.32], .176, .101);
  tail.rod(orchid, [.23, -.188, -.32], [.413, -.041, -.445], .109, .064);
  tail.gem(fruit, [.437, .019, -.482], [.124, .169, .111], [-.6, 0, -.42]);
  const h = b.joint("head", [0, .789, .122]);
  h.oval(purple, [0, .112, .091], [.389, .321, .346]);
  h.oval(0x99558e, [0, -.022, .35], [.282, .14, .218]);
  h.oval(ink, [0, .028, .35], [.283, .079, .229]);
  h.oval(orchid, [0, .103, .339], [.296, .137, .243]);
  for (const s of sides) {
    const l = b.joint(limb(s), [s * .223, .393, 0]);
    l.oval(purple, [s * .042, -.089, -.099], [.174, .23, .198]);
    l.oval(orchid, [s * .059, -.3, .039], [.142, .093, .203]);
    for (const j of [-1, 0, 1]) l.rod(cream, [s * .059 + j * .067, -.302, .16], [s * .059 + j * .074, -.34, .288], .038, 0);
    b.oval(orchid, [s * .315, .598, .19], [.088, .154, .108], [.75, 0, s * .39]);
    h.eye([s * .177, .193, .362], .114, sun, .21);
    h.oval(ink, [s * .102, .167, .535], [.033, .026, .025]);
    h.rod(cream, [s * .169, .084, .52], [s * .159, -.048, .543], .039, 0);
    h.rod(brass, [s * .216, .284, .01], [s * .272, .46, -.07], .106, .068);
    h.rod(cream, [s * .272, .46, -.07], [s * .315, .602, -.239], .071, 0);
    h.gem(orchid, [s * .34, .149, -.021], [.239, .129, .073], [0, s * .4, s * .459]);
    const w = b.joint(wing(s), [s * .22, .721, -.163]);
    const elbow: XYZ = [s * .307, .296, -.198];
    w.gem(fruit, [s * .294, .087, -.174], [.307, .241, .062], [-.092, s * .37, s * .26]);
    w.rod(purple, [0, 0, 0], elbow, .052, .069);
    for (const j of [-1, 0, 1])
      w.rod(purple, elbow, [s * (.336 + j * .212), -.172 + Math.abs(j) * .118, -.176 - j * .08], .044, 0);
    w.rod(cream, elbow, [s * .389, .421, -.201], .038, 0);
  }
}

function crown(b: Part) {
  const night = 0x342858, indigo = 0x51428e, sky = 0x579ed1;
  b.oval(night, [0, .676, -.096], [.512, .614, .449]);
  b.oval(cream, [0, .687, .093], [.425, .528, .343]);
  const tail = b.joint("tail", [0, .465, -.249]);
  for (let j = -2; j <= 2; j++)
    tail.gem(j % 2 ? indigo : sky, [j * .114, -.064, -.291], [.123, .117, .431], [.285, -j * .13, 0]);
  const h = b.joint("head", [0, 1.082, .018]);
  h.oval(night, [0, .156, 0], [.603, .464, .47]);
  for (const s of sides) {
    const l = b.joint(limb(s), [s * .209, .265, .053]);
    l.oval(brass, [0, -.151, .075], [.163, .114, .161]);
    for (const j of [-1, 0, 1]) l.rod(0xd18736, [j * .083, -.16, .158], [j * .097, -.246, .329], .058, 0);
    for (let j = 0; j < 3; j++)
      b.gem(j % 2 ? brass : indigo, [s * .15, .427 + j * .16, .407], [.115, .074, .047], [0, 0, s * .3]);
    h.gem(indigo, [s * .434, .372, -.031], [.185, .36, .236], [0, 0, -s * .6]);
    h.gem(sky, [s * .509, .455, .068], [.084, .227, .081], [0, 0, -s * .6]);
    h.oval(0xf9cb88, [s * .221, .142, .274], [.31, .309, .179], [0, s * .235, 0]);
    h.oval(cream, [s * .225, .161, .3], [.263, .267, .19], [0, s * .235, 0]);
    h.eye([s * .222, .179, .436], .204, sun);
    h.oval(night, [s * .239, .354, .45], [.269, .057, .09], [0, s * .24, s * .307]);
    h.gem(mint, [s * .427, .043, .341], [.053, .092, .049], [0, 0, -s * .36]);
    const w = b.joint(wing(s), [s * .365, .944, -.065]);
    w.oval(indigo, [s * .217, -.083, -.062], [.336, .235, .267], [0, 0, -s * .45]);
    // Overlapping primary feathers, each with a moonstone tip.
    for (let j = 0; j < 5; j++) {
      const x = s * (.441 - j * .077), y = -.136 - j * .062, z = -.263 + j * .112;
      const a = s * (1.24 - j * .177);
      w.gem(j % 2 ? night : indigo, [x, y, z], [.148, .44 - j * .018, .113], [.17, 0, a]);
      w.gem(j % 2 ? sky : mint, [x + s * (.224 - j * .04), y - .086 - j * .014, z + .052], [.077, .146, .077], [.17, 0, a]);
    }
  }
  b.gem(brass, [0, .897, .452], [.196, .203, .095]);
  b.gem(mint, [0, .905, .509], [.105, .135, .061]);
  h.rod(brass, [0, .139, .486], [0, -.106, .589], .108, 0);
  h.rod(brass, [0, .485, 0], [0, .615, 0], .27, .319, 10);
  for (let j = 0; j < 5; j++) {
    const a = j * Math.PI * .4, x = .258 * Math.sin(a), z = .258 * Math.cos(a);
    h.rod(sun, [x, .604, z], [1.32 * x, j===0 ? .852 : .796, 1.32 * z], .112, 0, 4);
    h.gem(mint, [1.13 * x, .632, 1.13 * z], [.065, .09, .067]);
  }
}

const builders: Record<string, (body: Part) => void> = {
  crab, moth, ram, kiln, shell, newt, bell, drake, crown,
};

export function hollow(id: string): THREE.Group {
  if (id === "anvil") return hammerstone();
  if (!Object.hasOwn(builders, id)) throw new Error(`Unknown hollow creature: ${id}`);
  const root = new THREE.Group();
  root.name = id;
  const body = new Part("body");
  builders[id](body);
  body.finish(root, paint());
  return root;
}
