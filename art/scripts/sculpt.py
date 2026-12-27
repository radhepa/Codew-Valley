"""Sculpting kit for the hero models (Pip and the player), 2026-11.

The villager kit (villagers_common.py) assembles characters from primitives and metaballs with
flat palette materials. This kit is for models that should look sculpted and painted by hand:

  forms   signed-distance shapes (ellipsoids, capsules) fused with smooth unions and read back
          as a radial surface (`radial`), so a head has cheeks, a muzzle and a chin instead of
          being one ellipsoid
  paint   `Surf`, a parametric surface whose grid is cut along the zero line of any number of
          fields (`split`), so two-tone markings, lip lines and embroidery get crisp edges that
          follow the design, not the mesh; every region is then painted per corner (`emit`)
  bake    `finish` multiplies that paint by a tinted ambient-occlusion bake (warm in the
          shadows of skin, cool on cloth) into the 'Col' attribute the game reads as COLOR_0

Painted materials have a white base colour; the colour lives in the vertex colours.
Set ART_FAST=<folder> to skip the bake, the export and the save, and write previews there.
"""
import math
import os
import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler
from mathutils.kdtree import KDTree
import common
from common import Part

FAST = os.environ.get("ART_FAST", "")


# ---------------------------------------------------------------- colour

def rgb(h):
    """Linear RGB (numpy) from a hex string."""
    h = h.lstrip("#")
    return np.array([common.srgb_to_lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)])


def mixc(a, b, t):
    """a + (b - a) * t for colours: a, b are (3,) or (N, 3), t a number or (N,)."""
    a, b, t = np.asarray(a, float), np.asarray(b, float), np.asarray(t, float)
    if t.ndim:
        t = t[:, None]
    return a + (b - a) * t


def sstep(e0, e1, x):
    t = np.clip((np.asarray(x, float) - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def gauss(d, w):
    return np.exp(-(np.asarray(d, float) / w) ** 2)


def lines(lo, hi, n, fine=()):
    """Grid lines from lo to hi: n even steps, plus denser runs (a, b, count) where a thin
    painted feature (a mouth, a seam) needs the mesh to catch it."""
    xs = [np.linspace(lo, hi, n)] + [np.linspace(a, b, m) for a, b, m in fine]
    xs = np.unique(np.concatenate(xs))
    return xs[np.concatenate([[True], np.diff(xs) > 1e-5])]


def unit(a):
    a = np.asarray(a, float)
    return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


# ---------------------------------------------------------------- materials

MATS = {}            # name -> (roughness, metallic, AO shadow tint)
SHADOW = np.array([0.50, 0.50, 0.56])


def define(name, hexcol="#FFFFFF", rough=0.8, metal=0.0, shadow=None):
    """Register a material. Painted materials keep the white default and carry colour in the paint.
    `shadow` is the colour the paint is multiplied by where the AO bake is fully occluded."""
    common.PALETTE[name] = hexcol
    MATS[name] = (rough, metal, SHADOW if shadow is None else np.asarray(shadow, float))


def tune():
    for name, (rough, metal, _) in MATS.items():
        m = bpy.data.materials.get(name)
        if m and m.node_tree:
            b = m.node_tree.nodes.get("Principled BSDF")
            b.inputs["Roughness"].default_value = rough
            b.inputs["Metallic"].default_value = metal


# ---------------------------------------------------------------- signed distance forms (numpy, points are (N, 3))

def rotm(rx=0.0, ry=0.0, rz=0.0):
    """3x3 numpy rotation from XYZ Euler degrees (its columns are the rotated axes)."""
    return np.array(Euler((math.radians(rx), math.radians(ry), math.radians(rz)), "XYZ").to_matrix())


def sd_ellipsoid(p, c, r, rot=None):
    q = p - np.asarray(c, float)
    if rot is not None:
        q = q @ rot
    r = np.asarray(r, float)
    k0 = np.linalg.norm(q / r, axis=1)
    k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)


def sd_sphere(p, c, r):
    return np.linalg.norm(p - np.asarray(c, float), axis=1) - r


def sd_capsule(p, a, b, ra, rb=None):
    """Capsule from a to b; with rb the radius runs from ra to rb (a rounded cone, approximately)."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    pa, ba = p - a, b - a
    h = np.clip((pa @ ba) / (ba @ ba), 0.0, 1.0)
    r = ra if rb is None else ra + (rb - ra) * h
    return np.linalg.norm(pa - h[:, None] * ba, axis=1) - r


def smin(a, b, k):
    """Smooth union of two distances (k = blend distance)."""
    h = np.maximum(k - np.abs(a - b), 0.0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    """Smooth intersection; smax(d, -cutter, k) carves a cutter out of d."""
    return -smin(-a, -b, k)


def radial(sdf, dirs, tmax=0.5, coarse=80, fine=20):
    """Distance from the origin to the outermost surface of `sdf` along each unit direction
    (0 where a ray misses). The form must be star-shaped from the origin for this to be all of it."""
    dirs = np.asarray(dirs, float)
    n = len(dirs)
    ts = np.linspace(tmax, 0.0, coarse)
    hi = np.zeros(n)
    lo = np.zeros(n)
    found = np.zeros(n, bool)
    prev = sdf(dirs * tmax)
    for k in range(1, coarse):
        cur = sdf(dirs * ts[k])
        cross = (~found) & (prev > 0) & (cur <= 0)
        hi[cross], lo[cross] = ts[k - 1], ts[k]
        found |= cross
        prev = cur
        if found.all():
            break
    for _ in range(fine):
        mid = (hi + lo) / 2
        inside = sdf(dirs * mid[:, None]) <= 0
        lo = np.where(inside, mid, lo)
        hi = np.where(inside, hi, mid)
    return np.where(found, (hi + lo) / 2, 0.0)


def gradient(sdf, p, h=2e-4):
    """Outward unit normals of an sdf at points p."""
    p = np.asarray(p, float)
    g = np.stack([sdf(p + e) - sdf(p - e) for e in (np.array([h, 0, 0]), np.array([0, h, 0]), np.array([0, 0, h]))], axis=1)
    return unit(g)


# ---------------------------------------------------------------- parts that carry paint

class PPart(Part):
    """A common.Part whose corners carry a 'Paint' colour (linear RGB, white where unpainted)."""

    def __init__(self, name):
        super().__init__(name)
        self.paint = self.bm.loops.layers.float_color.new("Paint")

    def mat_index(self, matname):
        if matname not in self.mats:
            self.mats.append(matname)
        return self.mats.index(matname)

    def add(self, bm2, matname, matrix=None, smooth=False, color=None):
        matrix = matrix or Matrix()
        idx = self.mat_index(matname)
        lay2 = bm2.loops.layers.float_color.get("Paint")
        flat = (1.0, 1.0, 1.0, 1.0) if color is None else (float(color[0]), float(color[1]), float(color[2]), 1.0)
        flip = matrix.to_3x3().determinant() < 0
        vmap = {v: self.bm.verts.new(matrix @ v.co) for v in bm2.verts}
        for f in bm2.faces:
            vs = [vmap[v] for v in f.verts]
            cols = [tuple(l[lay2]) for l in f.loops] if lay2 else [flat] * len(vs)
            if flip:
                vs.reverse()
                cols.reverse()
            try:
                nf = self.bm.faces.new(vs)
            except ValueError:
                continue
            nf.material_index = idx
            nf.smooth = smooth
            for l, c in zip(nf.loops, cols):
                l[self.paint] = c
        bm2.free()
        return self

    def merge(self, other, matrix=None):
        matrix = matrix or Matrix()
        remap = [self.mat_index(mn) for mn in other.mats]
        lay2 = other.bm.loops.layers.float_color.get("Paint")
        flip = matrix.to_3x3().determinant() < 0
        vmap = {v: self.bm.verts.new(matrix @ v.co) for v in other.bm.verts}
        for f in other.bm.faces:
            vs = [vmap[v] for v in f.verts]
            cols = [tuple(l[lay2]) for l in f.loops] if lay2 else [(1.0, 1.0, 1.0, 1.0)] * len(vs)
            if flip:
                vs.reverse()
                cols.reverse()
            try:
                nf = self.bm.faces.new(vs)
            except ValueError:
                continue
            nf.material_index = remap[f.material_index]
            nf.smooth = f.smooth
            for l, c in zip(nf.loops, cols):
                l[self.paint] = c
        other.bm.free()
        return self


# ---------------------------------------------------------------- painted parametric surfaces

class Surf:
    """A surface pos(U, V) -> (N, 3) sampled on a grid, whose faces can be cut along the zero
    line of fields f(P, U, V) -> (N,) before it is painted and added to a PPart.

    us, vs: grid lines. wrap: U is periodic (us must not repeat the first line at the end).
    pole0 / pole1: the first / last row is one point (a fan of triangles)."""

    def __init__(self, us, vs, pos, wrap=True, period=2 * math.pi, pole0=False, pole1=False):
        self.pos, self.wrap, self.period = pos, wrap, period
        us, vs = np.asarray(us, float), np.asarray(vs, float)
        nu, nv = len(us), len(vs)
        U, V, start, self.poles = [], [], [], set()
        for j in range(nv):
            start.append(len(U))
            if (j == 0 and pole0) or (j == nv - 1 and pole1):
                self.poles.add(len(U))
                U.append(us[0])
                V.append(vs[j])
            else:
                U.extend(us)
                V.extend([vs[j]] * nu)
        self.U, self.V = np.array(U), np.array(V)
        self.P = np.asarray(pos(self.U, self.V), float)
        polys = []
        ncol = nu if wrap else nu - 1
        for j in range(nv - 1):
            a, b = start[j], start[j + 1]
            pa, pb = (j == 0 and pole0), (j + 1 == nv - 1 and pole1)
            for i in range(ncol):
                i2 = (i + 1) % nu
                if pa and pb:
                    continue
                if pa:
                    polys.append([a, b + i2, b + i])
                elif pb:
                    polys.append([a + i, a + i2, b])
                else:
                    polys.append([a + i, a + i2, b + i2, b + i])
        self.polys = polys
        self.fields = []            # [name, f, values]

    def _lerp(self, A, B, T):
        ua, ub = self.U[A], self.U[B]
        if self.wrap:
            d = (ub - ua + self.period / 2) % self.period - self.period / 2
            un = (ua + T * d) % self.period
        else:
            un = ua + T * (ub - ua)
        pa = np.array([i in self.poles for i in A])
        pb = np.array([i in self.poles for i in B])
        un = np.where(pa, ub, np.where(pb, ua, un))
        return un, self.V[A] + T * (self.V[B] - self.V[A])

    def split(self, name, f, refine=3):
        """Cut every face that crosses f = 0. The region where f < 0 is called `name` in emit()."""
        F = np.asarray(f(self.P, self.U, self.V), float)
        n0 = len(self.U)
        cache, A, B = {}, [], []
        out = []
        for poly in self.polys:
            vals = [F[i] for i in poly]
            if min(vals) >= 0 or max(vals) <= 0:
                out.append(poly)
                continue
            pos_l, neg_l = [], []
            n = len(poly)
            for k in range(n):
                a, b = poly[k], poly[(k + 1) % n]
                fa, fb = vals[k], vals[(k + 1) % n]
                if fa >= 0:
                    pos_l.append(a)
                if fa <= 0:
                    neg_l.append(a)
                if fa * fb < 0:
                    key = (a, b) if a < b else (b, a)
                    c = cache.get(key)
                    if c is None:
                        c = cache[key] = n0 + len(A)
                        A.append(key[0])
                        B.append(key[1])
                    pos_l.append(c)
                    neg_l.append(c)
            if len(pos_l) >= 3:
                out.append(pos_l)
            if len(neg_l) >= 3:
                out.append(neg_l)
        self.polys = out
        if A:
            A, B = np.array(A), np.array(B)
            ta, tb = np.zeros(len(A)), np.ones(len(A))
            fa, fb = F[A].copy(), F[B].copy()
            T = fa / (fa - fb)
            for _ in range(refine):                 # regula falsi along each cut edge
                un, vn = self._lerp(A, B, T)
                fn = np.asarray(f(self.pos(un, vn), un, vn), float)
                same = (fn * fa) > 0
                ta, fa = np.where(same, T, ta), np.where(same, fn, fa)
                tb, fb = np.where(same, tb, T), np.where(same, fb, fn)
                T = np.clip(ta + (tb - ta) * fa / np.where(fa - fb == 0, 1e-12, fa - fb), ta, tb)
            T = np.clip(T, 0.04, 0.96)             # no slivers
            un, vn = self._lerp(A, B, T)
            pn = np.asarray(self.pos(un, vn), float)
            for fld in self.fields:
                fld[2] = np.concatenate([fld[2], np.asarray(fld[1](pn, un, vn), float)])
            self.U, self.V, self.P = np.concatenate([self.U, un]), np.concatenate([self.V, vn]), np.vstack([self.P, pn])
            F = np.concatenate([F, np.zeros(len(A))])
        self.fields.append([name, f, F])
        return self

    def emit(self, part, shade, smooth=True, ref=None, vint=None, flip=None):
        """Add the faces to a PPart. shade(inside) -> (material name, colour) where `inside` is
        the frozenset of field names the face lies in and colour is an RGB triple or a function
        (P, U, V) -> (N, 3). ref: a point inside the form (faces are turned to face away from it;
        default: the centre of the surface). vint: {vertex int layer: array or fn(P, U, V)}."""
        P, U, V = self.P, self.U, self.V
        bm, paint = part.bm, part.paint
        ref = P.mean(axis=0) if ref is None else np.asarray(ref, float)
        if flip is None:
            tot = 0.0
            for poly in self.polys[::7]:
                a, b, c = P[poly[0]], P[poly[1]], P[poly[2]]
                tot += float(np.dot(np.cross(b - a, c - a), (a + b + c) / 3 - ref))
            flip = tot < 0
        layers = {}
        for lname, val in (vint or {}).items():
            lay = bm.verts.layers.int.get(lname) or bm.verts.layers.int.new(lname)
            layers[lname] = (lay, np.asarray(val(P, U, V) if callable(val) else val).astype(int))
        verts = [None] * len(P)
        shades = {}
        for poly in self.polys:
            inside = frozenset(name for name, _, F in self.fields if float(F[poly].sum()) < 0)
            sh = shades.get(inside, 0)
            if sh == 0:
                res = shade(inside)             # None leaves that region out of the mesh
                if res is not None:
                    matname, col = res
                    C = np.asarray(col(P, U, V) if callable(col) else col, float)
                    if C.ndim == 1:
                        C = np.tile(C, (len(P), 1))
                    res = (part.mat_index(matname), np.clip(C, 0.0, 1.0))
                sh = shades[inside] = res
            if sh is None or len(set(poly)) < 3:
                continue
            vs = []
            for i in poly:
                v = verts[i]
                if v is None:
                    v = verts[i] = bm.verts.new(P[i])
                    for lay, arr in layers.values():
                        v[lay] = int(arr[i])
                vs.append(v)
            order = list(reversed(range(len(poly)))) if flip else list(range(len(poly)))
            try:
                nf = bm.faces.new([vs[k] for k in order])
            except ValueError:
                continue
            nf.material_index = sh[0]
            nf.smooth = smooth
            C = sh[1]
            for l, k in zip(nf.loops, order):
                c = C[poly[k]]
                l[paint] = (c[0], c[1], c[2], 1.0)
        return self


# ---------------------------------------------------------------- curves

def catmull(points, per=8):
    """Dense Catmull-Rom samples (numpy (N, 3)) through control points."""
    pts = [np.asarray(p, float) for p in points]
    pts = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        for k in range(per):
            t = k / per
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                              + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    out.append(pts[-2])
    return np.array(out)


class Path:
    """A space curve sampled by arc length, with a twist-free frame (N, B) round the tangent T.
    at(s) -> (P, T, N, B) arrays; s runs 0 .. total and is extended straight beyond the ends."""

    def __init__(self, pts, normal=(0, 0, 1), step=None):
        pts = np.asarray(pts, float)
        seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
        L = np.concatenate([[0.0], np.cumsum(seg)])
        self.total = float(L[-1])
        n = max(int(self.total / (step or self.total / (len(pts) * 2))), 8)
        self.s = np.linspace(0.0, self.total, n + 1)
        self.P = np.stack([np.interp(self.s, L, pts[:, k]) for k in range(3)], axis=1)
        T = unit(np.gradient(self.P, axis=0))
        N = np.zeros_like(T)
        nrm = np.asarray(normal, float)
        nrm = nrm - T[0] * (nrm @ T[0])
        if np.linalg.norm(nrm) < 1e-6:
            nrm = np.cross(T[0], (1.0, 0.0, 0.0))
        N[0] = nrm / np.linalg.norm(nrm)
        for i in range(1, len(T)):
            v = N[i - 1] - T[i] * (N[i - 1] @ T[i])
            N[i] = v / max(np.linalg.norm(v), 1e-12)
        self.T, self.N = T, N

    def at(self, s):
        s = np.atleast_1d(np.asarray(s, float))
        sc = np.clip(s, 0.0, self.total)
        P = np.stack([np.interp(sc, self.s, self.P[:, k]) for k in range(3)], axis=1)
        T = unit(np.stack([np.interp(sc, self.s, self.T[:, k]) for k in range(3)], axis=1))
        N = np.stack([np.interp(sc, self.s, self.N[:, k]) for k in range(3)], axis=1)
        N = unit(N - T * np.sum(N * T, axis=1, keepdims=True))
        P = P + T * (s - sc)[:, None]
        return P, T, N, np.cross(T, N)


def tube(part, path, radius, matname, color=None, segs=16, n=None, s0=0.0, s1=None, caps=True, squash=1.0):
    """A round (or squashed along N) tube along a Path. radius: number or fn(s) -> array.
    color: RGB, or fn(P, U, V) with V = arc length. Ends close in a small dome."""
    s1 = path.total if s1 is None else s1
    n = n or max(int((s1 - s0) / 0.004), 4)
    rf = radius if callable(radius) else (lambda s: np.full(len(np.atleast_1d(s)), float(radius)))
    r0, r1 = float(rf(np.array([s0]))[0]), float(rf(np.array([s1]))[0])
    dome = (25.0, 55.0, 90.0) if caps else ()
    rows = [(s0 - r0 * math.cos(math.radians(a)) * 0.9, s0, math.sin(math.radians(a))) for a in dome[:-1]] if caps else []
    rows = [(s0 - r0 * 0.9, s0, 0.0)] + rows if caps else []
    rows += [(s0 + (s1 - s0) * k / n, s0 + (s1 - s0) * k / n, 1.0) for k in range(n + 1)]
    if caps:
        rows += [(s1 + r1 * math.cos(math.radians(a)) * 0.9, s1, math.sin(math.radians(a))) for a in reversed(dome[:-1])]
        rows += [(s1 + r1 * 0.9, s1, 0.0)]
    tab = np.array(rows)
    idx = np.arange(len(rows), dtype=float)

    def pos(U, V):
        sC, sR, k = (np.interp(V, idx, tab[:, j]) for j in range(3))
        P, T, N, B = path.at(sC)
        return P + (N * (np.cos(U) * squash)[:, None] + B * np.sin(U)[:, None]) * (rf(sR) * k)[:, None]

    surf = Surf(np.arange(segs) * (2 * math.pi / segs), idx, pos, pole0=caps, pole1=caps)
    col = (1.0, 1.0, 1.0) if color is None else color
    if callable(col):
        fn = col
        col = lambda P, U, V: fn(P, U, np.interp(V, idx, tab[:, 0]))
    surf.emit(part, lambda inside: (matname, col), ref=path.at(np.array([(s0 + s1) / 2]))[0][0])
    return surf


def _wprof(v):
    """Width along a lock: a quick rounded start, widest at 30%, then a long taper to a sharp tip."""
    v = np.clip(v, 0.0, 1.0)
    a = np.sqrt(np.clip(1 - (1 - v / 0.3) ** 2, 0.0, 1.0))
    b = np.clip(1 - (np.clip(v - 0.3, 0.0, 1.0) / 0.7) ** 2.4, 0.0, 1.0) ** 1.05
    return np.where(v < 0.3, a, b)


def _tprof(v):
    v = np.clip(v, 0.0, 1.0)
    a = np.sqrt(np.clip(1 - (1 - v / 0.3) ** 2, 0.0, 1.0))
    b = np.clip(1 - (np.clip(v - 0.3, 0.0, 1.0) / 0.7) ** 2.5, 0.0, 1.0) ** 0.8
    return np.where(v < 0.3, a, b)


def spike_w(v):
    """Width along an anime spike: full almost at once, then a steady taper to a sharp point."""
    v = np.clip(v, 0.0, 1.0)
    return np.minimum(1.0, (v / 0.08) ** 0.5) * (1 - v ** 1.35) ** 0.9


def spike_t(v):
    v = np.clip(v, 0.0, 1.0)
    return np.minimum(1.0, (v / 0.08) ** 0.5) * (1 - v ** 1.8) ** 0.6


def clump_w(v):
    """Width along a thick clump of hair: full almost at once, then a light taper to a soft tip."""
    v = np.clip(v, 0.0, 1.0)
    return np.minimum(1.0, (v / 0.12) ** 0.5) * (1 - v ** 1.9) ** 0.8


def clump_t(v):
    v = np.clip(v, 0.0, 1.0)
    return np.minimum(1.0, (v / 0.12) ** 0.5) * (1 - v ** 3.0) ** 0.5


def surface_loft(part, origin, rfun, dirs, lifts, w, th, matname, color, n=44, segs=18, under=0.35,
                 wprof=_wprof, tprof=_tprof):
    """A flat, tapering lock (hair, a brow) lying on a radial surface. Its centre line runs through
    the unit directions `dirs` from `origin`, each `lifts` above the surface rfun(dirs) -> radius;
    it is 2w wide and th thick at its fullest, bends round the surface across its width, and is
    flatter underneath (`under`). color: RGB or fn(P, U, V) with V = 0 at the root, 1 at the tip."""
    origin = np.asarray(origin, float)
    dense = catmull(np.column_stack([unit(np.asarray(dirs, float)), np.asarray(lifts, float)]), 12)
    D, Lf = unit(dense[:, :3]), dense[:, 3]
    C = D * (rfun(D) + Lf)[:, None]
    L = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    s = np.linspace(0.0, L[-1], n + 1)
    D = unit(np.stack([np.interp(s, L, D[:, k]) for k in range(3)], axis=1))
    Lf = np.interp(s, L, Lf)
    C = D * (rfun(D) + Lf)[:, None]
    T = unit(np.gradient(C, axis=0))
    Sd = unit(np.cross(D, T))
    idx = np.linspace(0.0, 1.0, n + 1)

    def pos(U, V):
        d0 = unit(np.stack([np.interp(V, idx, D[:, k]) for k in range(3)], axis=1))
        sd = unit(np.stack([np.interp(V, idx, Sd[:, k]) for k in range(3)], axis=1))
        lf = np.interp(V, idx, Lf)
        sn = np.sin(U)
        y = th * tprof(V) * np.where(sn > 0, sn, under * sn)
        ang = w * wprof(V) * np.cos(U) / np.maximum(rfun(d0) + lf, 1e-6)
        d = unit(d0 * np.cos(ang)[:, None] + sd * np.sin(ang)[:, None])
        return origin + d * (rfun(d) + lf + y)[:, None]

    surf = Surf(np.arange(segs) * (2 * math.pi / segs), idx, pos, pole0=True, pole1=True)
    surf.emit(part, lambda inside: (matname, color))
    return surf


def bead_eye(part, sdf, origin, target, w, h, base, glow, tmax=0.5, bulge=0.0052, paint=None, highlights=True):
    """The house eye, second version: a glossy bead set into a head (material `eye_dark`, an
    upright oval, as the game's blink expects), near-black with a warm glow in its lower half,
    one big highlight up and to the character's right and a small one opposite (material `white`).
    sdf: the head form round `origin`; target: a point (relative to origin) the eye centre faces."""
    origin = np.asarray(origin, float)
    d0 = unit(np.asarray(target, float))[None]
    C = (d0 * radial(sdf, d0, tmax=tmax)[:, None])[0]
    nrm = gradient(sdf, C[None])[0]
    ex = unit(np.cross((0.0, 0.0, 1.0), nrm))
    ez = np.cross(nrm, ex)

    def lens(a, b, extra):
        d = unit(C + ex * a[:, None] + ez * b[:, None])
        t = radial(sdf, d, tmax=tmax)
        lift = bulge * np.sqrt(np.clip(1 - (a / w) ** 2 - (b / h) ** 2, 0.0, 1.0)) - 0.0007 + extra
        return origin + d * t[:, None] + nrm * lift[:, None]

    def disc(a0, b0, ra, rb, nu, rows, extra, matname, col):
        surf = Surf(np.arange(nu) * (2 * math.pi / nu), np.sin(np.linspace(0, math.pi / 2, rows)),
                    lambda U, V: lens(a0 + ra * V * np.cos(U), b0 + rb * V * np.sin(U), extra), pole0=True)
        surf.emit(part, lambda inside: (matname, col), ref=origin)

    def bead(P, U, V):
        g = sstep(0.15, 0.95, -V * np.sin(U)) * (1 - sstep(0.72, 1.0, V))
        return mixc(base, glow, 0.9 * g)

    # paint(P, U, V): U is the angle round the eye (0 = his left), V runs 0 at the centre to 1 at the rim
    disc(0.0, 0.0, w, h, 56, 16, 0.0, "eye_dark", paint or bead)
    if highlights:
        disc(-0.30 * w, 0.38 * h, 0.31 * w, 0.27 * h, 20, 5, 0.0011, "white", (1, 1, 1))
        disc(0.36 * w, -0.34 * h, 0.13 * w, 0.10 * h, 12, 4, 0.0011, "white", (1, 1, 1))


# ---------------------------------------------------------------- bake, export, previews

def shot(path, target, az=-18, el=6, dist=1.75, lens=60):
    """Preview from the scene camera: az degrees round from the front (negative = toward the
    model's left, +X), el degrees up, dist metres from target."""
    cam = bpy.context.scene.camera
    target = Vector(target)
    az, el = math.radians(az), math.radians(el)
    cam.location = target + Vector((-math.sin(az) * dist * math.cos(el), -math.cos(az) * dist * math.cos(el), math.sin(el) * dist))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    common.render(path)


def _loop_mats(me):
    n = len(me.polygons)
    lt, mi = np.empty(n, np.int32), np.empty(n, np.int32)
    me.polygons.foreach_get("loop_total", lt)
    me.polygons.foreach_get("material_index", mi)
    return np.repeat(mi, lt)


def vertex_ao(me, ao):
    """Per-vertex mean of a per-corner array, and each corner's vertex index."""
    vi = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", vi)
    tot = np.bincount(vi, weights=ao, minlength=len(me.vertices))
    cnt = np.maximum(np.bincount(vi, minlength=len(me.vertices)), 1)
    return tot / cnt, vi


def finish(name, objs, res=(1000, 1000), ao_fix=None, shots=(), ao_gamma=1.0, **rig):
    """Bake AO, multiply it (tinted per material) into the paint as 'Col', export the .glb,
    render previews and save the .blend. shots: (suffix, target, az, el, dist[, lens]).
    ao_fix(ob, ao) -> ao lets a model repair the per-corner AO before it is used."""
    bpy.context.view_layer.update()
    prev_dir = FAST or common.OUT_PREV
    common.setup_render((720, 720) if FAST else res)
    common.preview_rig(objs, **rig)
    meshes = [o for o in objs if o.type == "MESH"]
    paints = {}
    for o in meshes:
        me = o.data
        a = np.ones(len(me.loops) * 4, np.float32)
        ca = me.color_attributes.get("Paint")
        if ca:
            ca.data.foreach_get("color", a)
        paints[o.name] = a.reshape(-1, 4)[:, :3].astype(float)
    if FAST:
        for o in meshes:
            me = o.data
            for ca in list(me.color_attributes):
                me.color_attributes.remove(ca)
            me.color_attributes.active_color = me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
    else:
        common.bake_ao(objs, floor=0.0)
    for o in meshes:
        me = o.data
        ca = me.color_attributes["Col"]
        n = len(me.loops)
        if FAST:
            ao = np.ones(n)
        else:
            a = np.empty(n * 4, np.float32)
            ca.data.foreach_get("color", a)
            ao = a.reshape(-1, 4)[:, 0].astype(float)
            if ao_fix:
                ao = ao_fix(o, ao)
        tint = np.array([MATS.get(m.name, (0, 0, SHADOW))[2] for m in me.materials])
        sh = tint[_loop_mats(me)]
        mult = sh + (1.0 - sh) * (np.clip(ao, 0.0, 1.0) ** ao_gamma)[:, None]
        out = np.concatenate([np.clip(paints[o.name] * mult, 0.0, 1.0), np.ones((n, 1))], axis=1)
        ca.data.foreach_set("color", out.astype(np.float32).ravel())
        me.update()
    if not FAST:
        common.export(name + ".glb", objs)
    common.preview_materials()
    common.render(os.path.join(prev_dir, name + ".png"))
    if not FAST:
        common.save_blend(name)
    sun = bpy.data.objects.get("preview_sun")
    sun_z = sun.rotation_euler.z if sun else 0.0
    for sh_ in shots:                       # an optional 7th value turns the sun (degrees) for that shot
        suffix, target, az, el, dist = sh_[:5]
        if sun:
            sun.rotation_euler.z = math.radians(sh_[6]) if len(sh_) > 6 else sun_z
        shot(os.path.join(prev_dir, "%s_%s.png" % (name, suffix)), target, az, el, dist, sh_[5] if len(sh_) > 5 and sh_[5] else 60)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    return {"tris": common.tris(objs),
            "size_xyz": tuple(round(max(getattr(q, a) for q in pts) - min(getattr(q, a) for q in pts), 3) for a in "xyz"),
            "parts": {o.name: common.tris([o]) for o in objs},
            "origins": {o.name: tuple(round(c, 3) for c in o.location) for o in objs},
            "parents": {o.name: (o.parent.name if o.parent else None) for o in objs}}
