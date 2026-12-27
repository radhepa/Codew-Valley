export interface Point { x: number; z: number }
export interface Bounds { min: Point; max: Point }
export type Solid = Bounds | (Point & { r: number });

export function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function remaining(from: Point, route: Point[]) {
  let left = 0;
  for (const p of route) {
    left += distance(from,p);
    from = p;
  }
  return left;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** Keep a route until the walker moves off its end or a corner stops us. */
export class Pursuit {
  private path: Point[] = [];
  private best = Infinity;
  private stalled = 0;

  next(grid: WalkGrid, from: Point, target: Point, dt: number) {
    while (this.path.length && distance(from,this.path[0]) < .15) {
      this.path.shift();
      this.best = Infinity;
    }
    const end = this.path.at(-1);
    if (!end || distance(end,target) > 1.25 || this.stalled > .45) {
      this.path = grid.route(from,target) ?? [];
      // Recover from clipping the inside of a corner during a turn.
      const start = grid.near(from);
      if (this.stalled > .45 && start && distance(start,from) > .16) this.path.unshift(start);
      this.best = Infinity;
      this.stalled = 0;
    }
    const next = this.path[0];
    if (!next) return null;
    const d = distance(from,next);
    if (d < this.best - .04) {
      this.best = d;
      this.stalled = 0;
    } else this.stalled += dt;
    return next;
  }
}

/** One grid per floor. The outer ring stays blocked, so neighbours never wrap. */
export class WalkGrid {
  private width: number;
  private height: number;
  private cost: Uint8Array;
  private previous: Int32Array;
  private best: Float64Array;
  private directions: number[];

  constructor(private bounds: Bounds, private step: number, solids: Solid[], paths: [number, number][][] = []) {
    const { min, max } = bounds;
    const w = this.width = Math.ceil((max.x - min.x) / step) + 1;
    const h = this.height = Math.ceil((max.z - min.z) / step) + 1;
    this.directions = [1, -1, w, -w, w+1, w-1, -w+1, -w-1];
    this.cost = new Uint8Array(w*h);
    this.previous = new Int32Array(w*h);
    this.best = new Float64Array(w*h);
    for (let i = 0; i < w*h; i++) {
      const { x, z } = this.point(i);
      if (Math.min(x-min.x, max.x-x, z-min.z, max.z-z) >= .34) this.cost[i] = paths.length ? 18 : 10;
    }
    // Paint just the road strips, instead of measuring every cell against every path.
    for (const path of paths) for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i-1], dx = path[i][0]-x, dz = path[i][1]-z;
      const n = Math.ceil(Math.hypot(dx,dz) / step);
      for (let j = 0; j <= n; j++) {
        this.stamp({ x: x + dx*j/n, z: z + dz*j/n, r: 1.35 }, 0, (k, d) => {
          this.cost[k] = Math.min(this.cost[k], 10 + Math.floor(d * 4));
        });
      }
    }
    for (const s of solids) this.stamp(s, .34 + step * .15, i => this.cost[i] = 0);
  }

  private point(i: number) {
    const { min } = this.bounds;
    return { x: min.x + (i % this.width)*this.step, z: min.z + Math.floor(i / this.width)*this.step };
  }

  private stamp(s: Solid, padding: number, apply: (i: number, d: number) => void) {
    const lo = "r" in s ? s : s.min, hi = "r" in s ? s : s.max;
    const r = padding + ("r" in s ? s.r : 0);
    const { min } = this.bounds;
    const x0 = Math.max(0, Math.floor((lo.x-r-min.x)/this.step));
    const x1 = Math.min(this.width-1, Math.ceil((hi.x+r-min.x)/this.step));
    const z0 = Math.max(0, Math.floor((lo.z-r-min.z)/this.step));
    const z1 = Math.min(this.height-1, Math.ceil((hi.z+r-min.z)/this.step));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const i = z*this.width+x, p = this.point(i);
      const d = Math.hypot(p.x-clamp(p.x,lo.x,hi.x), p.z-clamp(p.z,lo.z,hi.z));
      if (d <= r) apply(i, d);
    }
  }

  private cell(p: Point) {
    let index = -1, best = Infinity;
    this.stamp({ x: p.x, z: p.z, r: 1.6 }, 0, (i, d) => {
      if (this.cost[i] && d < best) { best = d; index = i; }
    });
    return index;
  }

  near(p: Point) {
    const i = this.cell(p);
    return i < 0 ? null : this.point(i);
  }

  /** Other walkers only matter for a detour. Restore the floor before returning. */
  route(from: Point, to: Point, avoid: Point[] = []) {
    const start = this.cell(from), end = this.cell(to);
    if (start < 0 || end < 0) return null;
    const restore = new Map<number, number>();
    for (const p of avoid) this.stamp({ x: p.x, z: p.z, r: .86 }, 0, i => {
      if (this.cost[i] && i !== start && i !== end) {
        restore.set(i, this.cost[i]);
        this.cost[i] = 0;
      }
    });
    const route = this.search(start, end);
    for (const [i, cost] of restore) this.cost[i] = cost;
    return route;
  }

  /** Eight-way A* with a binary heap. Keep just the turns for the walker. */
  private search(start: number, end: number) {
    const w = this.width, cost = this.cost, best = this.best, prev = this.previous;
    best.fill(Infinity);
    best[start] = 0;
    const heap = [{ i: start, f: 0 }];
    const gx = end%w, gz = Math.floor(end/w);
    while (heap.length) {
      const { i } = heap[0], last = heap.pop()!;
      if (i === end) {
        const route = [this.point(i)];
        for (let j = i; j !== start; j = prev[j]) {
          const k = prev[j];
          if (k !== start && j-k !== k-prev[k]) route.push(this.point(k));
        }
        return route.reverse();
      }
      if (heap.length) {
        let a = 0;
        while (a*2+1 < heap.length) {
          let b = a*2+1;
          if (b+1 < heap.length && heap[b+1].f < heap[b].f) b++;
          if (heap[b].f >= last.f) break;
          heap[a] = heap[b];
          a = b;
        }
        heap[a] = last;
      }
      if (best[i] < 0) continue;
      const g = best[i];
      best[i] = -1;
      for (const d of this.directions) {
        const j = i+d;
        if (!cost[j] || best[j] < 0) continue;
        const diagonal = Math.abs(d) !== 1 && Math.abs(d) !== w;
        if (diagonal && (!cost[i+Math.sign(d)*w] || !cost[j-Math.sign(d)*w])) continue;
        const next = g + cost[j]*(diagonal ? Math.SQRT2 : 1);
        if (next >= best[j]) continue;
        best[j] = next;
        prev[j] = i;
        const dx = Math.abs(j%w-gx), dz = Math.abs(Math.floor(j/w)-gz);
        const f = next + 10*(Math.max(dx,dz) + .414*Math.min(dx,dz));
        let a = heap.length;
        while (a && heap[(a-1)>>1].f > f) {
          heap[a] = heap[(a-1)>>1];
          a = (a-1)>>1;
        }
        heap[a] = { i: j, f };
      }
    }
    return null;
  }
}
