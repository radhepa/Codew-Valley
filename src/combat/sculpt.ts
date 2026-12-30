import * as T from "three";
import { smooth, unit, type Fighter } from "./duel.ts";

// Absolute coordinates in millimetres, +Z forward. A mesh owns all the facets
// that move together. Child pivots are authored in the same rest pose.
export type Point = [number, number, number];
type Ring = [y: number, halfWidth: number, halfDepth: number, z?: number, x?: number];
type Sweep = [fraction: number, halfWidth: number, halfDepth?: number];
export const sides = [-1, 1];
const paints = ["plain", "fur", "bark", "steel", "leaf", "rock", "husk", "wrap"] as const;
type Paint = (typeof paints)[number];
const tile = 96;
const sheet = new Uint8Array(tile * 4 * tile * 2 * 4).fill(255);
const { sin, cos, PI, min, max } = Math;

// Cut deliberate clusters into eight small paint swatches. V follows the limb,
// blade or trunk, so fur falls in locks and grain follows even a bent branch.
function brush(kind: Paint, x: number, y: number, w: number, h: number, tone: number) {
  const i = paints.indexOf(kind);
  for (let v = max(0, y); v < min(tile, y + h); v++) {
    for (let u = max(0, x); u < min(tile, x + w); u++) {
      const p = ((v + (i >> 2) * tile) * 4 * tile + u + (i % 4) * tile) * 4;
      sheet[p] = tone;
      sheet[p + 1] = tone;
      sheet[p + 2] = min(tone + (255 - tone) * 0.14, 255);
    }
  }
}
for (const paint of paints.slice(1)) brush(paint, 0, 0, 96, 96, 226);
for (let x = -8; x < 100; x += 8) {
  for (let y = 0; y < tile; y++) {
    const bend = Math.round(1.6 * sin(y / 8 + x) + 1.4 * sin(y / 17 + x / 3));
    const u = x + bend;
    const gap = (y + 5 * x + 100) % 27;
    brush("bark", u, y, 2, 1, 175);
    if (gap < 17) brush("bark", u, y, 1, 1, 128);
    if (gap < 14) brush("bark", u + 2, y, 2, 1, 255);
    if (gap > 20) brush("bark", u + 5, y, 1, 1, 194);
    if (gap < 16) brush("husk", x + (bend >> 1), y, 1, 1, 191);
    if (gap < 9) brush("husk", x + 1 + (bend >> 1), y, 1, 1, 247);
  }
}
for (let i = 0; i < 12; i++) {
  for (let j = 0; j < 13; j++) {
    const x = j * 8 + (i % 2) * 4 - 4,
      y = i * 9 + ((j * 13 + i * 7) % 5) - 4;
    const s = (j + i * 3) % 4;
    for (let k = 0; k < 5 + s; k++) {
      brush("fur", x + (k >> 1), y + k, 1 + (k >> 1), 1, s ? 196 : 170);
      brush("fur", x + 2 + k, y + k, 2, 1, s === 1 ? 238 : 255);
    }
    if (s === 2) brush("husk", x, y, 3, 2, 255);
    if (s === 3) brush("husk", x, y, 2, 2, 157);
  }
}
for (let i = 0; i < 96; i++) {
  const x = (i * 37) % 96,
    y = (i * i * 7 + i * 13) % 97;
  brush("rock", x, y, 4 + (i % 6), 3, i % 2 ? 181 : 243);
  brush("rock", x + 3, y + 3, 4, 1, i % 2 ? 240 : 204);
  brush("steel", x, y, 2 + (i % 7), 1, i % 3 ? 243 : 173);
  brush("steel", x + 2, y + 1, 2, 1, 255);
  for (let j = 0; j < 96; j++) {
    if ((j + Math.abs(i - 48)) % 13 < 2) brush("leaf", i, j, 1, 1, 190);
    if ((j + (i >> 2)) % 9 < 2) brush("wrap", i, j, 1, 1, 157);
    if ((j + (i >> 2)) % 9 === 2) brush("wrap", i, j, 1, 1, 255);
  }
}
brush("leaf", 46, 0, 5, 96, 253);

function paint() {
  const map = new T.DataTexture(sheet, tile * 4, tile * 2);
  map.magFilter = T.NearestFilter;
  map.minFilter = T.NearestMipmapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return new T.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.86 });
}

const vec = (p: Point) => new T.Vector3(...p);
export const mix = (a: Point, b: Point, u: number): Point => vec(a).lerp(vec(b), u).toArray();

export class Joint extends T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> {
  private points: number[] = [];
  private colors: number[] = [];
  private uv: number[] = [];
  readonly rest: T.Vector3;
  readonly originMM: T.Vector3;

  constructor(name: string, pivot: Point, parent: Sculpture | Joint) {
    super(new T.BufferGeometry(), parent.material);
    this.name = name;
    this.originMM = vec(pivot);
    this.rest = this.originMM.clone();
    if (parent instanceof Joint) this.rest.sub(parent.originMM);
    this.position.copy(this.rest.multiplyScalar(0.001));
    this.castShadow = this.receiveShadow = true;
    parent.add(this);
  }

  joint(name: string, pivot: Point) {
    return new Joint(name, pivot, this);
  }

  // Ring vertices run clockwise seen from above. Break the UV seam at the
  // back, shade the lower edges and cap both ends with flat facets.
  loft(color: number, rings: T.Vector3[][], finish: Paint = "plain") {
    const n = rings[0].length,
      last = rings.length - 1;
    const tint = new T.Color(color),
      cell = paints.indexOf(finish);
    const u0 = (cell % 4) * tile + 3,
      v0 = (cell >> 2) * tile + 3;
    const spans = [0];
    let width = 0;
    for (const [i, row] of rings.entries()) {
      if (i) spans.push(spans[i - 1] + row[0].distanceTo(rings[i - 1][0]));
      width = max(width, row[0].distanceTo(row[1]) * n);
    }
    const du = min(90, width / 12) / n,
      dv = min(1 / 12, 90 / max(1, spans[last]));
    const put = (i: number, k: number) => {
      const p = rings[i][k % n];
      this.points.push(p.x - this.originMM.x, p.y - this.originMM.y, p.z - this.originMM.z);
      const value = 0.73 + (0.35 * i) / last;
      this.colors.push(tint.r * value, tint.g * value, tint.b * value);
      this.uv.push((u0 + k * du) / (tile * 4), (v0 + spans[i] * dv) / (tile * 2));
    };
    for (let i = 1; i <= last; i++)
      for (let k = 0; k < n; k++) {
        put(i - 1, k);
        put(i - 1, k + 1);
        put(i, k);
        put(i, k);
        put(i - 1, k + 1);
        put(i, k + 1);
      }
    for (let k = 1; k < n - 1; k++) {
      put(0, 0);
      put(0, k + 1);
      put(0, k);
      put(last, 0);
      put(last, k);
      put(last, k + 1);
    }
  }

  // A narrow bevel on even the broadest plate catches the light from above.
  rings(c: number, rows: Ring[], finish: Paint = "plain", n = 8) {
    this.loft(
      c,
      rows.map(([y, w, d, z = 0, x = 0]) =>
        Array.from({ length: n }, (_, i) => {
          const a = ((i + 0.5) * 2 * PI) / n + PI;
          return new T.Vector3(x + sin(a) * w, y, z + cos(a) * d);
        }),
      ),
      finish,
    );
  }

  sweep(c: number, from: Point, to: Point, rows: Sweep[], finish: Paint = "plain", n = 7) {
    const start = vec(from),
      end = vec(to),
      axis = end.clone().sub(start).normalize();
    const across = Math.abs(axis.x) > 0.9 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0);
    const face = across.clone().cross(axis).normalize();
    across.crossVectors(axis, face);
    this.loft(
      c,
      rows.map(([t, w, d = w]) => {
        const p = start.clone().lerp(end, t);
        return Array.from({ length: n }, (_, i) => {
          const a = ((i + 0.5) * 2 * PI) / n + PI;
          return p
            .clone()
            .addScaledVector(across, sin(a) * w)
            .addScaledVector(face, cos(a) * d);
        });
      }),
      finish,
    );
  }

  rod(c: number, a: Point, b: Point, base: number, tip = base, finish: Paint = "plain", n = 6) {
    this.sweep(
      c,
      a,
      b,
      [
        [0, base],
        [1, tip],
      ],
      finish,
      n,
    );
  }

  tuft(c: number, a: Point, b: Point, w: number, d = w * 0.46, finish: Paint = "plain") {
    this.sweep(
      c,
      a,
      b,
      [
        [0, w * 0.68, d * 0.75],
        [0.33, w, d],
        [1, 1, 1],
      ],
      finish,
      5,
    );
  }

  oval(c: number, [x, y, z]: Point, w: number, h: number, d: number, finish: Paint = "plain", n = 7) {
    this.rings(
      c,
      [
        [y - h, w * 0.32, d * 0.32, z, x],
        [y - h * 0.42, w * 0.93, d * 0.93, z, x],
        [y + h * 0.22, w, d, z, x],
        [y + h * 0.78, w * 0.71, d * 0.71, z, x],
        [y + h, w * 0.26, d * 0.26, z, x],
      ],
      finish,
      n,
    );
  }

  finish() {
    const g = this.geometry;
    g.setAttribute("position", new T.Float32BufferAttribute(this.points, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.scale(0.001, 0.001, 0.001);
    g.computeVertexNormals();
    this.points = [];
    this.colors = [];
    this.uv = [];
  }
}

export interface Pose {
  t: number;
  age: number;
  stride: number;
  walk: number;
  load: number;
  strike: number;
  air: number;
  move: Fighter["move"];
}

// A flat sculpture leaves all its sibling joints to the standard bout motion
// in view.ts. Carvings with their own pose solver can also nest joints.
export class Sculpture extends T.Group {
  readonly material = paint();
  readonly body: Joint;

  constructor(hip: Point = [0, 0, 0]) {
    super();
    this.body = new Joint("body", hip, this);
  }

  /** Match the sRGB paint used by the village GLBs. Shared facets still
   * carry their original lighting and unpainted eyes stay white. */
  villageDyes() {
    const map = this.material.map!;
    map.colorSpace = T.SRGBColorSpace;
    map.needsUpdate = true;
    this.material.color.setScalar(1.13);
    return this;
  }

  finish() {
    this.traverse((o) => {
      if (o instanceof Joint) o.finish();
    });
    return this;
  }
}

export class Carving extends Sculpture {
  private animate!: (pose: Pose) => void;

  rig(animate: (pose: Pose) => void) {
    this.finish();
    this.animate = animate;
    animate({ t: 0, age: -1, stride: 0, walk: 0, load: 0, strike: 0, air: 0, move: "bite" });
    return this;
  }

  pose(f: Fighter, t: number, stride: number, walk: number) {
    // Keep the pose continuous through both state transitions. A slam must
    // touch down on attack entry, while a leap stays extended through travel.
    const a = f.attack,
      leap = f.move === "pounce";
    const age =
      f.phase === "tell" ? f.time - a.tell : f.phase === "attack" ? f.time : f.phase === "rest" ? a.active + f.time : -a.tell;
    const swing = f.move === "slam" ? 0.19 : f.ranged ? 0.13 : 0.065;
    const contact = leap ? 0.105 : f.move === "bite" ? 0.047 : 0;
    const release = f.move === "slam" ? unit((age + swing) / swing) ** 2 : smooth((age + swing) / (swing + contact));
    const load = smooth((age + a.tell) / (a.tell - swing)) * (1 - release);
    const strike = release * (1 - smooth((age - (leap ? a.active * 0.64 : a.active)) / (leap ? 0.12 : 0.28)));
    const air = leap ? sin(PI * unit(age / a.active)) : 0;
    this.animate({ t, age, stride, walk, load, strike, air, move: f.move });
  }
}
