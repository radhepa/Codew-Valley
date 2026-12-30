import * as THREE from "three";

// Each side of the face has one painted eye patch. Its UVs include the pupil,
// iris and glint. As the lids meet, sample just the top row of dark lashes.
interface Eye {
  idx: number[];
  cx: number;
  halfW: number;
  pivot: number;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class Blinker {
  private eyes: Eye[];
  private position: THREE.BufferAttribute;
  private uv: THREE.BufferAttribute;
  private baseY: number[];
  private baseV: number[];
  private lash: number;
  private t = -1;
  private next = 0.5 + Math.random() * 3;
  private since = 9;
  private twice = false;
  private shown = 0;


  static on(head: THREE.Object3D | undefined | null) {
    let patch: THREE.Mesh | undefined;
    head?.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && (m.material as THREE.Material).name === "eye_dark") patch = m;
    });
    if (!patch?.geometry.attributes.uv) return null;
    return new Blinker(patch);
  }

  private constructor(patch: THREE.Mesh) {
    // Keep the small animated patch private, even on instances of the same model.
    patch.geometry = patch.geometry.clone();
    const pos = this.position = patch.geometry.attributes.position as THREE.BufferAttribute;
    this.uv = patch.geometry.attributes.uv as THREE.BufferAttribute;
    this.baseY = Array.from({ length: pos.count }, (_, i) => pos.getY(i));
    this.baseV = this.baseY.map((_, i) => this.uv.getY(i));
    this.lash = Math.max(...this.baseV);
    this.eyes = [-1, 1].map((side) => {
      const idx = this.baseY.map((_, i) => i).filter((i) => pos.getX(i) * side > 0);
      const xs = idx.map((i) => pos.getX(i)), ys = idx.map((i) => pos.getY(i));
      const left = Math.min(...xs), right = Math.max(...xs);
      return {
        idx, cx: (left + right) / 2, halfW: (right - left) / 2,
        pivot: THREE.MathUtils.lerp(Math.min(...ys), Math.max(...ys), .4),
      };
    }).filter((eye) => eye.halfW > 0);
  }

  /** Blink now (unless one just happened); force blinks even then. */
  blink(force = false) {
    if (!force && (this.t >= 0 || this.since < 0.8)) return;
    this.t = 0;
  }

  /** A paused portrait should never hold an incidental half-blink. */
  openForStill() {
    this.t = -1;
    this.next = Math.max(.45, this.next);
    this.update(0);
  }

  /** shut: eyes closed (0-1); happy: closed into ^ ^ (0-1). */
  update(dt: number, shut = 0, happy = 0, squint = 0, cheek = 0) {
    this.since += dt;
    this.next -= dt;
    if (this.next <= 0 && this.t < 0) {
      this.t = 0;
      // now and then a quick double blink
      this.twice = !this.twice && Math.random() < 0.2;
      this.next = this.twice ? 0.3 : 2 + Math.random() * 4.5;
    }
    let b = 0;
    if (this.t >= 0) {
      this.t += dt;
      // close fast, a beat shut, open a little slower
      const t = this.t;
      b = t < 0.06 ? (t / 0.06) ** 2 : t < 0.1 ? 1 : 1 - smooth(0.1, 0.21, t);
      if (t >= 0.21) {
        this.t = -1;
        this.since = 0;
        b = 0;
      }
    }
    b = Math.max(b, shut, happy);
    // the happy arc fades in with the expression, not with ordinary blinks
    const arc = happy > 0 ? happy / Math.max(b, 1e-3) : 0;
    const active = Math.max(b, Math.abs(squint), cheek);
    if (active === 0 && this.shown === 0) return;
    this.shown = active;
    this.pose(b, arc, squint, cheek);
  }

  // A signed squint closes just one eye. On a smile the lower lid
  // rises from the cheek while the lash line holds its height.
  private pose(shut: number, arc: number, squint: number, cheek: number) {
    for (const e of this.eyes) {
      const wink = Math.max(0, Math.sign(e.cx) * squint);
      const b = Math.max(shut, wink);
      const bow = b * THREE.MathUtils.lerp(-.004, .016, Math.max(arc, wink * .81));
      const lid = smooth(.32, .92, b);
      for (const i of e.idx) {
        const u = (this.position.getX(i) - e.cx) / e.halfW;
        const y = THREE.MathUtils.lerp(this.baseY[i], e.pivot, b * .86);
        const lift = cheek * (1 - b) * Math.max(0, e.pivot + .012 - this.baseY[i]) * .58;
        this.position.setY(i, y + bow * (1 - u * u) + lift);
        this.uv.setY(i, THREE.MathUtils.lerp(this.baseV[i], this.lash, lid));
      }
    }
    this.position.needsUpdate = this.uv.needsUpdate = true;
  }

  describe() {
    return this.eyes.map((e) => ({ x: e.cx, w: e.halfW * 2, pivot: e.pivot, verts: e.idx.length }));
  }
}
