"""Farming (src/life/farming): the founder's field beside the mill. Soil, every crop's growth
stages and the field's props, in one file the game clones nodes from: public/models/farm.glb.
Previews: art/previews/farming.png (the field in use) and farming_crops.png (every stage).

Soft, painterly and muted like the valley (Pokemon Legends: Arceus mood, Animal Crossing
softness): curved two-sided leaves with a folded midrib, smooth-shaded fruit, baked AO in
vertex colours (each crop is baked standing on a soil tile, so its base sits in shade).

Nodes (each a top-level object, origin at its bottom centre, front -Y; positions in the file
don't matter, the game places every clone itself):
  soil_untilled   a 1.2 m patch of worn turf where a plot can be tilled
  soil            tilled soil with three ridged rows; materials farm_soil, farm_soil_dark and
                  farm_clod (the game darkens them while the soil is damp)
  seeded          sown seed: little dibbled holes with seed showing (stage 0 of every crop)
  <crop>_1 .. _4  sprout, young, budding, ripe for wheat, carrot, potato, garlic, cabbage,
                  pumpkin, strawberry, chamomile and mint (ids from src/life/farming/items.ts)
  fence_w, fence_n  low split-rail fence lengths (west side 7.0 m along Y, north 5.0 m along X)
  seed_box        Daria's seed box on legs; seed_gift is the cloth bundle with a note left in it
  barrel          a rain barrel with the can's hook
  rune_post       the field rune: a little standing stone, carved lines in material glow_field
  sign            a hand-painted sign with a sprout
"""
import sys, os, math, random, importlib

HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else r"C:\Users\minal\python-village\art\scripts"
sys.path.insert(0, HERE)
import common
importlib.reload(common)
import villagers_common as vc
importlib.reload(vc)
import bpy, bmesh
from common import Part, M, bm_box, bm_cyl, bm_tube, bm_lathe, bm_ico, bm_uv, bm_slab, jitter
from villagers_common import lathe, sphere, S
from mathutils import Vector, Matrix

TAU = 2 * math.pi

common.PALETTE.update({
    # soil (the game tints these darker while damp)
    "farm_soil": "#7A5D44", "farm_soil_dark": "#5E4735", "farm_clod": "#8B6D51",
    "turf": "#86965A", "turf_dark": "#6C7F48", "turf_dirt": "#8E7A5B",
    # leaves
    "leaf": "#6E9A4A", "leaf_dark": "#4D7A3A", "leaf_light": "#9DBA5E", "leaf_yellow": "#B9B45A",
    "stem": "#7E9C50", "sprout": "#92BC5C", "seed": "#D8C79A",
    # crops
    "wheat_green": "#A3B262", "wheat_stalk": "#C2A35A", "wheat_ear": "#D8B45E", "wheat_ear_dark": "#B48E45",
    "carrot": "#D8772F", "carrot_dark": "#B55E28", "frond": "#679B4C",
    "potato": "#BC9561", "potato_leaf": "#5F8C46", "potato_flower": "#D9CDE6", "flower_eye": "#E7C24E",
    "garlic": "#ECE5D4", "garlic_purple": "#B497AE", "garlic_leaf": "#7AA06A", "garlic_dry": "#C9B77E",
    "cabbage": "#93B486", "cabbage_light": "#C5D8A8", "cabbage_dark": "#5E8A68", "cabbage_vein": "#D7E3BF",
    "pumpkin": "#D27C34", "pumpkin_dark": "#B3622A", "pumpkin_stem": "#7C6B3B", "pumpkin_leaf": "#5E8E45",
    "pumpkin_flower": "#E9B83F", "pumpkin_green": "#8FA552",
    "berry": "#C8413A", "berry_dark": "#9E2F2C", "berry_green": "#BCC77C", "berry_seed": "#E9D58A",
    "strawberry_leaf": "#4F8A45", "petal": "#F3EEE4",
    "chamomile_leaf": "#86A85A", "chamomile_eye": "#E3B53A",
    "mint": "#5B9E6D", "mint_dark": "#3E7A52", "mint_flower": "#B8A2D6",
    # props
    "glow_field": "#FFC861", "paper": "#EDE3CC", "twine": "#D2BC8C", "bundle": "#A9B88E", "rope": "#B79B68",
    "hoop": "#5C5F63", "seed_red": "#B0533F", "seed_ochre": "#C39A3E", "seed_teal": "#5C8A84",
})

PLOT = 1.2           # plot size; the soil tile is a little smaller so plots read as separate beds
RIDGES = (-0.34, 0.0, 0.34)
RIDGE_TOP = 0.115    # where plants stand


# ------------------------------------------------------------------ geometry helpers

def leaf_bm(L, W, pitch, droop=0.5, fold=0.3, n=7, prof=None, twist=0.0, lift=0.0):
    """A curved leaf along +X from the origin: rises at `pitch` degrees, bends down by `droop`
    radians over its length; `fold` lifts the edges into a V (fraction of the half width);
    prof(s) is the half-width profile (0..1) along the length."""
    prof = prof or (lambda s: math.sin(math.pi * s) ** 0.75)
    bm = bmesh.new()
    th0 = math.radians(pitch)
    c = Vector((0, 0, 0))
    centre = [c.copy()]
    angles = [th0]
    for i in range(1, n + 1):
        s = (i - 0.5) / n
        th = th0 - droop * s ** 1.4 + lift * s
        c = c + Vector((math.cos(th), 0, math.sin(th))) * (L / n)
        centre.append(c.copy())
        angles.append(th)
    base = bm.verts.new(centre[0])
    rows = []
    for i in range(1, n):
        s = i / n
        w = 0.5 * W * prof(s)
        th = angles[i]
        nrm = Vector((-math.sin(th), 0, math.cos(th)))
        tw = math.radians(twist) * s
        side = Vector((0, math.cos(tw), math.sin(tw)))
        cc = centre[i]
        rows.append((bm.verts.new(cc + side * w + nrm * fold * w),
                     bm.verts.new(cc),
                     bm.verts.new(cc - side * w + nrm * fold * w)))
    tip = bm.verts.new(centre[-1])
    l0, c0, r0 = rows[0]
    bm.faces.new((base, c0, l0))
    bm.faces.new((base, r0, c0))
    for (l1, c1, r1), (l2, c2, r2) in zip(rows, rows[1:]):
        bm.faces.new((l1, c1, c2, l2))
        bm.faces.new((c1, r1, r2, c2))
    l9, c9, r9 = rows[-1]
    bm.faces.new((l9, c9, tip))
    bm.faces.new((c9, r9, tip))
    return bm


def leaf(p, mat, base, yaw, pitch, L, W, droop=0.5, fold=0.3, n=7, prof=None, twist=0.0, lift=0.0, roll=0.0):
    """Add a leaf at `base` heading `yaw` degrees (0 = +X, counter-clockwise from above)."""
    p.add(leaf_bm(L, W, pitch, droop, fold, n, prof, twist, lift), mat, M(base, (roll, 0, yaw)), smooth=True)


BLADE = lambda s: (1 - s) ** 0.8 * min(1.0, s * 7)              # a grass blade: widest near the base
OVAL = lambda s: math.sin(math.pi * s) ** 0.7                     # a round leaf
SPEAR = lambda s: math.sin(math.pi * s ** 0.75) ** 0.9            # widest a third along


def stem(p, mat, pts, r0, r1=None, segs=6):
    r1 = r0 * 0.6 if r1 is None else r1
    n = len(pts)
    p.add(bm_tube(pts, [r0 + (r1 - r0) * i / (n - 1) for i in range(n)], segs), mat, smooth=True)


def curve_pts(base, yaw, pitch, L, droop, n=6):
    """Points along a stem from base heading yaw/pitch (degrees), bending down by droop radians."""
    pts = [Vector(base)]
    th = math.radians(pitch)
    a = math.radians(yaw)
    c = Vector(base)
    for i in range(1, n + 1):
        s = (i - 0.5) / n
        t = th - droop * s
        c = c + Vector((math.cos(t) * math.cos(a), math.cos(t) * math.sin(a), math.sin(t))) * (L / n)
        pts.append(c.copy())
    return pts


def heading(pts):
    d = pts[-1] - pts[-2]
    return math.degrees(math.atan2(d.y, d.x)), math.degrees(math.atan2(d.z, math.hypot(d.x, d.y)))


def blob(p, r, loc, mat, scale=(1, 1, 1), rot=(0, 0, 0), u=16, v=10):
    p.add(sphere(u, v), mat, M(loc, rot, (r * scale[0], r * scale[1], r * scale[2])), smooth=True)


def daisy(p, c, r, petals=12, up=(0, 0, 1), eye="chamomile_eye", petal="petal"):
    """A little daisy facing `up` at c: a domed yellow eye and a ring of white petals."""
    fr = vc.frame(c, up)
    p.add(sphere(12, 8), eye, fr @ S(r * 0.42, r * 0.42, r * 0.3), smooth=True)
    for k in range(petals):
        a = 360 * k / petals
        p.add(leaf_bm(r, r * 0.42, -8, droop=0.25, fold=0.15, n=3, prof=OVAL), petal,
              fr @ M((0, 0, 0.002), (0, 0, a)) @ M((r * 0.3, 0, 0)), smooth=True)


def tri_leaf(p, mat, base, yaw, pitch, L, W, droop=0.4):
    """A strawberry leaf: three round leaflets on a short stalk."""
    for d in (-38, 0, 38):
        leaf(p, mat, base, yaw + d, pitch - abs(d) * 0.3, L * (1 if d == 0 else 0.9), W, droop=droop, fold=0.35, n=5, prof=OVAL)


# ------------------------------------------------------------------ soil

def soil_part(rnd):
    """Tilled soil: a soft-edged bed with three raised rows and a scatter of clods."""
    p = Part("soil")
    half = PLOT / 2 - 0.05
    pts = []
    for i in range(40):
        a = TAU * i / 40
        c, s = math.cos(a), math.sin(a)
        r = 1.0 / ((abs(c) ** 5 + abs(s) ** 5) ** (1 / 5))
        pts.append((c * r * half * (1 + rnd.uniform(-0.015, 0.015)), s * r * half * (1 + rnd.uniform(-0.015, 0.015))))
    bed = bm_slab(pts, 0.05)
    p.add(bed, "farm_soil_dark")
    # the bed's soft rim: a low rounded lip all round
    rim = [Vector((x * 0.985, y * 0.985, 0.045)) for x, y in pts] + [Vector((pts[0][0] * 0.985, pts[0][1] * 0.985, 0.045))]
    p.add(bm_tube(rim, 0.03, 6, cap=False), "farm_soil", smooth=True)
    # three ridges running along X, rounded at the ends
    for y in RIDGES:
        prof = []
        for k in range(11):
            x = -half + 0.06 + (2 * half - 0.12) * k / 10
            end = min(1.0, (half - abs(x)) / 0.16)
            prof.append((x, 0.05 + 0.065 * end ** 0.6 + rnd.uniform(-0.006, 0.006)))
        bm = bmesh.new()
        rings = []
        for x, top in prof:
            ring = []
            for j in range(9):
                a = math.pi * j / 8
                ring.append(bm.verts.new((x, y + math.cos(a) * 0.15, 0.03 + (top - 0.03) * math.sin(a) ** 0.8)))
            rings.append(ring)
        for a, b in zip(rings, rings[1:]):
            for j in range(8):
                bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
        # end caps
        for ring, flip in ((rings[0], True), (rings[-1], False)):
            cen = bm.verts.new(((ring[0].co.x), y, 0.03))
            for j in range(8):
                f = (ring[j], ring[j + 1], cen)
                bm.faces.new(tuple(reversed(f)) if flip else f)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        p.add(bm, "farm_soil", smooth=True)
    # clods and pebbles
    for i in range(22):
        x, y = rnd.uniform(-half + 0.08, half - 0.08), rnd.uniform(-half + 0.08, half - 0.08)
        near = min(abs(y - r) for r in RIDGES)
        z = 0.055 + (0.06 if near < 0.06 else 0.0)
        p.add(jitter(bm_ico(rnd.uniform(0.018, 0.034), 1), 0.006, i), rnd.choice(["farm_clod", "farm_soil", "farm_clod"]),
              M((x, y, z), (rnd.uniform(0, 90), 0, rnd.uniform(0, 90)), (1.2, 1.0, 0.7)), smooth=True)
    return p


def untilled_part(rnd):
    """Worn turf: a low lumpy patch of short grass with bare dirt showing, a few tufts."""
    p = Part("soil_untilled")
    half = PLOT / 2 - 0.06
    pts = []
    for i in range(36):
        a = TAU * i / 36
        c, s = math.cos(a), math.sin(a)
        r = 1.0 / ((abs(c) ** 4 + abs(s) ** 4) ** (1 / 4))
        pts.append((c * r * half * (1 + rnd.uniform(-0.04, 0.04)), s * r * half * (1 + rnd.uniform(-0.04, 0.04))))
    bm = bm_slab(pts, 0.022)
    p.add(bm, "turf_dirt")
    for i in range(7):    # mossy patches of short turf
        x, y = rnd.uniform(-0.38, 0.38), rnd.uniform(-0.38, 0.38)
        p.add(jitter(bm_cyl(rnd.uniform(0.12, 0.22), rnd.uniform(0.09, 0.18), 0.018, 9), 0.01, i), rnd.choice(["turf", "turf_dark"]),
              M((x, y, 0.016)), smooth=True)
    for k in range(16):   # little grass tufts
        x, y = rnd.uniform(-0.45, 0.45), rnd.uniform(-0.45, 0.45)
        for b in range(4):
            leaf(p, rnd.choice(["turf", "turf_dark", "leaf_light"]), (x, y, 0.02), rnd.uniform(0, 360), rnd.uniform(62, 80),
                 rnd.uniform(0.07, 0.13), 0.022, droop=0.9, fold=0.2, n=4, prof=BLADE)
    for i in range(5):    # pebbles
        p.add(jitter(bm_ico(rnd.uniform(0.02, 0.035), 1), 0.006, 30 + i), "stone_light",
              M((rnd.uniform(-0.45, 0.45), rnd.uniform(-0.45, 0.45), 0.024), scale=(1.2, 1, 0.6)), smooth=True)
    return p


def seeded_part(rnd):
    """Fresh-sown: dibbled holes along the ridges with a seed or two showing."""
    p = Part("seeded")
    for y in RIDGES:
        for x in (-0.33, 0.0, 0.33):
            c = Vector((x + rnd.uniform(-0.03, 0.03), y + rnd.uniform(-0.02, 0.02), RIDGE_TOP - 0.004))
            p.add(lathe([(0.0, 0.0), (0.03, 0.002), (0.042, 0.008), (0.036, 0.014)], 14, cap_bottom=False), "farm_soil_dark", M(c), smooth=True)
            p.add(bm_tube(vc.ring_pts(Matrix.Translation(c + Vector((0, 0, 0.012))), 0.04, 14), 0.008, 5, cap=False), "farm_clod", smooth=True)
            for k in range(2):
                blob(p, 0.008, c + Vector((rnd.uniform(-0.012, 0.012), rnd.uniform(-0.012, 0.012), 0.006)), "seed",
                     (1.5, 0.9, 0.7), (0, 0, rnd.uniform(0, 180)), 8, 6)
    return p


# ------------------------------------------------------------------ crops
# Each returns a Part for stage 1..4 (sprout, young, budding, ripe). Plants stand on the ridges.

def spots(rnd, n_per_ridge=3, jit=0.03):
    xs = (-0.33, 0.0, 0.33) if n_per_ridge == 3 else (-0.3, 0.3)
    out = []
    for y in RIDGES:
        for x in xs:
            out.append(Vector((x + rnd.uniform(-jit, jit), y + rnd.uniform(-jit * 0.6, jit * 0.6), RIDGE_TOP - 0.01)))
    return out


def seedling(p, rnd, c, mat="sprout", size=1.0):
    """Two round seed leaves on a little stem."""
    top = c + Vector((0, 0, 0.035 * size))
    stem(p, "stem", [c, c + Vector((0.004, 0, 0.02 * size)), top], 0.006 * size, 0.005 * size, 5)
    yaw = rnd.uniform(0, 180)
    for d in (0, 180):
        leaf(p, mat, top, yaw + d, 28, 0.05 * size, 0.034 * size, droop=0.5, fold=0.3, n=4, prof=OVAL)


def wheat(stage, rnd):
    p = Part(f"wheat_{stage}")
    for c in spots(rnd, 3, 0.04):
        n = (4, 7, 6, 6)[stage - 1]
        H = (0.13, 0.33, 0.55, 0.64)[stage - 1]
        for k in range(n):
            yaw = rnd.uniform(0, 360)
            if stage <= 2:
                leaf(p, rnd.choice(["wheat_green", "leaf_light", "leaf"]), c, yaw, rnd.uniform(64, 82), H * rnd.uniform(0.75, 1.1), 0.026,
                     droop=rnd.uniform(0.7, 1.3), fold=0.25, n=6, prof=BLADE)
                continue
            # a stalk with an ear on top and a couple of leaves
            ripe = stage == 4
            lean = rnd.uniform(4, 13)
            pts = curve_pts(c + Vector((rnd.uniform(-0.02, 0.02), rnd.uniform(-0.02, 0.02), 0)), yaw, 90 - lean,
                            H * rnd.uniform(0.85, 1.05), 0.15 if not ripe else 0.4, 6)
            stem(p, "wheat_stalk" if ripe else "wheat_green", pts, 0.0065, 0.0045, 5)
            hy, hp = heading(pts)
            ear_len = 0.11 if ripe else 0.09
            # the ear: a plump braided spike with kernels up both sides, and whiskery awns when ripe
            e0 = pts[-1]
            fr = vc.frame(e0, pts[-1] - pts[-2])
            if ripe:
                fr = fr @ Matrix.Rotation(math.radians(rnd.uniform(14, 30)), 4, "X")
            p.add(lathe([(0.004, 0.0), (0.012, 0.012), (0.014, ear_len * 0.5), (0.011, ear_len * 0.85), (0.002, ear_len)], 8,
                        rfun=lambda a, z: 0.003 * abs(math.sin(z * 120 + a * 2)), cap_top=True, cap_bottom=True),
                  "wheat_ear" if ripe else "wheat_green", fr, smooth=True)
            if ripe:
                for j in range(6):
                    z = ear_len * (0.25 + 0.12 * j)
                    for sgn in (1, -1):
                        a0 = fr @ Vector((sgn * 0.012, 0, z))
                        a1 = fr @ Vector((sgn * 0.03, 0, z + 0.07))
                        stem(p, "wheat_ear_dark", [a0, (a0 + a1) / 2 + Vector((0, 0, 0.01)), a1], 0.0018, 0.0008, 3)
            for j in range(2):
                b = pts[1 + j]
                leaf(p, "wheat_stalk" if ripe else "wheat_green", b, yaw + rnd.uniform(-160, 160), rnd.uniform(25, 45), H * 0.42, 0.022,
                     droop=1.1, fold=0.25, n=5, prof=BLADE)
    return p


def frond(p, rnd, base, yaw, pitch, L, mat="frond", pairs=4, leaflet=0.05, droop=0.6):
    """A carrot frond: a stalk with paired feathery leaflets."""
    pts = curve_pts(base, yaw, pitch, L, droop, 6)
    stem(p, "stem", pts, 0.004, 0.0025, 5)
    for i in range(1, pairs + 1):
        q = pts[min(len(pts) - 1, 1 + i)]
        hy, hp = heading(pts[:2 + i])
        for sgn in (1, -1):
            leaf(p, mat, q, hy + sgn * 55, hp - 18, leaflet * (1.15 - i * 0.12), leaflet * 0.6, droop=0.5, fold=0.4, n=4, prof=SPEAR)
    hy, hp = heading(pts)
    leaf(p, mat, pts[-1], hy, hp, leaflet * 0.8, leaflet * 0.5, droop=0.4, fold=0.4, n=4, prof=SPEAR)


def carrot(stage, rnd):
    p = Part(f"carrot_{stage}")
    for c in spots(rnd, 3, 0.03):
        if stage == 1:
            seedling(p, rnd, c, "frond", 0.9)
            leaf(p, "frond", c + Vector((0, 0, 0.02)), rnd.uniform(0, 360), 70, 0.06, 0.012, droop=0.4, fold=0.3, n=4, prof=SPEAR)
            continue
        n = (0, 3, 5, 6)[stage - 1]
        L = (0, 0.13, 0.22, 0.27)[stage - 1]
        for k in range(n):
            frond(p, rnd, c + Vector((0, 0, 0.01)), rnd.uniform(0, 360) if k else rnd.uniform(0, 360), rnd.uniform(55, 80), L * rnd.uniform(0.8, 1.1),
                  pairs=3 if stage == 2 else 4, leaflet=0.045 if stage == 2 else 0.06, droop=0.7)
        if stage >= 3:
            # the orange shoulder of the root shows above the soil
            sh = 0.02 if stage == 3 else 0.045
            r = 0.026 if stage == 3 else 0.036
            p.add(lathe([(r * 0.7, -0.03), (r, -0.005), (r * 0.95, sh * 0.6), (r * 0.55, sh), (0.0, sh + 0.004)], 14, cap_top=True),
                  "carrot", M(c, (rnd.uniform(-5, 5), rnd.uniform(-5, 5), 0)), smooth=True)
            for k in range(4):
                a = rnd.uniform(0, TAU)
                p.add(bm_tube([c + Vector((math.cos(a) * r * 0.98, math.sin(a) * r * 0.98, sh * (0.15 + 0.15 * k))),
                               c + Vector((math.cos(a + 0.5) * r * 0.98, math.sin(a + 0.5) * r * 0.98, sh * (0.17 + 0.15 * k)))], 0.0022, 4),
                      "carrot_dark", smooth=True)
    return p


def potato_leaf(p, rnd, base, yaw, pitch, L, mat="potato_leaf"):
    """A compound potato leaf: a stalk with three pairs of oval leaflets and one at the tip."""
    pts = curve_pts(base, yaw, pitch, L, 0.9, 5)
    stem(p, "stem", pts, 0.006, 0.003, 5)
    for i, q in enumerate(pts[2:-1]):
        hy, hp = heading(pts[:3 + i])
        for sgn in (1, -1):
            leaf(p, mat, q, hy + sgn * 70, hp - 8, L * 0.32, L * 0.2, droop=0.3, fold=0.3, n=4, prof=OVAL)
    hy, hp = heading(pts)
    leaf(p, mat, pts[-1], hy, hp, L * 0.38, L * 0.24, droop=0.3, fold=0.3, n=4, prof=OVAL)


def potato(stage, rnd):
    p = Part(f"potato_{stage}")
    for c in [Vector((x + rnd.uniform(-0.03, 0.03), y, RIDGE_TOP - 0.01)) for y in RIDGES for x in (-0.25, 0.25)]:
        if stage == 1:
            for k in range(3):
                leaf(p, "potato_leaf", c + Vector((0, 0, 0.012)), 120 * k + rnd.uniform(0, 40), 40, 0.06, 0.04, droop=0.6, fold=0.35, n=4, prof=OVAL)
            continue
        n = (0, 5, 7, 7)[stage - 1]
        L = (0, 0.15, 0.22, 0.23)[stage - 1]
        tall = (0, 0.05, 0.12, 0.1)[stage - 1]
        crown = c + Vector((0, 0, tall))
        stem(p, "stem", [c, c + Vector((0.01, 0, tall * 0.5)), crown], 0.012, 0.009, 6)
        for k in range(n):
            mat = "potato_leaf"
            if stage == 4 and k % 3 == 0:
                mat = "leaf_yellow"
            potato_leaf(p, rnd, crown + Vector((0, 0, rnd.uniform(-0.02, 0.03))), 360 * k / n + rnd.uniform(-15, 15),
                        rnd.uniform(15, 50), L * rnd.uniform(0.85, 1.1), mat)
        if stage == 3:
            for k in range(3):   # little star flowers on top
                a = rnd.uniform(0, TAU)
                fc = crown + Vector((math.cos(a) * 0.05, math.sin(a) * 0.05, 0.08 + rnd.uniform(0, 0.03)))
                stem(p, "stem", [crown, fc], 0.003, 0.002, 4)
                for j in range(5):
                    leaf(p, "potato_flower", fc, 72 * j + rnd.uniform(0, 20), 15, 0.025, 0.022, droop=0.2, fold=0.2, n=3, prof=OVAL)
                blob(p, 0.008, fc + Vector((0, 0, 0.005)), "flower_eye", (1, 1, 1.3), u=8, v=6)
        if stage == 4:
            for k in range(3):   # potatoes peeking out of the ridge
                a = rnd.uniform(0, TAU)
                d = rnd.uniform(0.08, 0.13)
                blob(p, rnd.uniform(0.032, 0.042), c + Vector((math.cos(a) * d, math.sin(a) * d, -0.005)), "potato",
                     (1.35, 1.0, 0.8), (0, rnd.uniform(-20, 20), rnd.uniform(0, 180)))
    return p


def garlic(stage, rnd):
    p = Part(f"garlic_{stage}")
    for c in spots(rnd, 3, 0.025):
        n = (2, 4, 6, 6)[stage - 1]
        H = (0.08, 0.2, 0.3, 0.3)[stage - 1]
        yaw0 = rnd.uniform(0, 360)
        if stage == 4:   # the bulb sits up out of the soil
            p.add(lathe([(0.0, -0.02), (0.03, -0.012), (0.042, 0.012), (0.034, 0.035), (0.014, 0.05), (0.008, 0.07)], 16,
                        rfun=lambda a, z: -0.0045 * abs(math.sin(a * 4)), cap_top=True, cap_bottom=True),
                  "garlic", M(c, (0, 0, rnd.uniform(0, 90))), smooth=True)
            for k in range(4):
                a = TAU * k / 4 + 0.3
                stem(p, "garlic_purple", [c + Vector((math.cos(a) * 0.035, math.sin(a) * 0.035, -0.005)),
                                          c + Vector((math.cos(a) * 0.038, math.sin(a) * 0.038, 0.02)),
                                          c + Vector((math.cos(a) * 0.022, math.sin(a) * 0.022, 0.045))], 0.0035, 0.002, 4)
        base = c + Vector((0, 0, 0.06 if stage == 4 else 0.0))
        for k in range(n):
            yaw = yaw0 + (180 if k % 2 else 0) + rnd.uniform(-20, 20)
            mat = "garlic_leaf"
            if stage == 4 and k < 3:
                mat = "garlic_dry"
            leaf(p, mat, base, yaw, rnd.uniform(62, 80), H * rnd.uniform(0.8, 1.05), 0.03 if stage > 1 else 0.018,
                 droop=rnd.uniform(0.9, 1.5) if stage < 4 else 1.9, fold=0.15, n=6, prof=BLADE, twist=rnd.uniform(-30, 30))
        if stage == 3:   # the curling flower scape
            pts = [base]
            for i in range(1, 9):
                t = i / 8
                pts.append(base + Vector((0.05 * math.sin(t * 5.0), 0.04 * (1 - math.cos(t * 5.0)), 0.32 * t ** 0.7)))
            stem(p, "garlic_leaf", pts, 0.004, 0.003, 5)
            blob(p, 0.012, pts[-1], "cabbage_light", (1, 1, 1.8))
    return p


def cabbage(stage, rnd):
    p = Part(f"cabbage_{stage}")
    cs = [Vector((x, y, RIDGE_TOP - 0.02)) for x in (-0.27, 0.27) for y in (-0.27, 0.27)]
    for c in cs:
        c = c + Vector((rnd.uniform(-0.03, 0.03), rnd.uniform(-0.03, 0.03), 0))
        if stage == 1:
            seedling(p, rnd, c, "cabbage", 1.1)
            continue
        n = (0, 5, 8, 9)[stage - 1]
        L = (0, 0.12, 0.2, 0.24)[stage - 1]
        for k in range(n):
            yaw = 360 * k / n + rnd.uniform(-12, 12)
            leaf(p, rnd.choice(["cabbage", "cabbage_dark", "cabbage"]), c + Vector((0, 0, 0.01)), yaw, rnd.uniform(20, 38) + (stage - 2) * 6,
                 L * rnd.uniform(0.9, 1.08), L * 0.85, droop=0.55 if stage < 4 else 0.85, fold=0.45, n=6, prof=OVAL, lift=-0.1)
            # pale midrib vein
            leaf(p, "cabbage_vein", c + Vector((0, 0, 0.012)), yaw, rnd.uniform(20, 30) + (stage - 2) * 6, L * 0.7, 0.012,
                 droop=0.5, fold=0.0, n=4, prof=BLADE)
        if stage >= 3:
            hr = 0.06 if stage == 3 else 0.105
            blob(p, hr, c + Vector((0, 0, hr * 0.85)), "cabbage_light", (1, 1, 0.92), u=20, v=12)
            # wrapping leaves cupped round the head
            for k in range(5 if stage == 4 else 3):
                a = 360 * k / 5 + rnd.uniform(-10, 10)
                leaf(p, "cabbage", c + Vector((0, 0, 0.012)), a, 62, hr * 1.9, hr * 1.7, droop=1.7, fold=0.6, n=6, prof=OVAL)
    return p


def pumpkin_leaf(p, rnd, base, yaw, L, mat="pumpkin_leaf"):
    """A big lobed leaf on a stalk, lying open toward the sky."""
    pts = curve_pts(base, yaw, 55, L * 0.7, 1.1, 4)
    stem(p, "stem", pts, 0.008, 0.005, 5)
    hy, hp = heading(pts)
    for d in (-35, 0, 35):
        leaf(p, mat, pts[-1], hy + d, 8, L * (0.62 if d == 0 else 0.5), L * 0.55, droop=0.35, fold=0.25, n=5, prof=OVAL)


def vine(p, rnd, start, yaw, L, n=8):
    pts = [Vector(start)]
    for i in range(1, n + 1):
        t = i / n
        a = math.radians(yaw + 25 * math.sin(t * 4.2 + rnd.uniform(0, 0.4)))
        pts.append(pts[-1] + Vector((math.cos(a), math.sin(a), 0)) * (L / n) + Vector((0, 0, 0.004 * math.sin(t * 9))))
    stem(p, "pumpkin_leaf", pts, 0.009, 0.005, 6)
    return pts


def tendril(p, c, r=0.03):
    pts = [c + Vector((r * (1 - t) * math.cos(t * 14), r * (1 - t) * math.sin(t * 14), 0.02 * t)) for t in [i / 14 for i in range(15)]]
    stem(p, "stem", pts, 0.0022, 0.0012, 4)


def pumpkin(stage, rnd):
    p = Part(f"pumpkin_{stage}")
    c = Vector((0, 0, RIDGE_TOP - 0.02))
    if stage == 1:
        seedling(p, rnd, c, "pumpkin_leaf", 1.6)
        return p
    vines = (0, 2, 3, 3)[stage - 1]
    L = (0, 0.3, 0.48, 0.52)[stage - 1]
    yaw0 = rnd.uniform(0, 360)
    for k in range(vines):
        pts = vine(p, rnd, c, yaw0 + 360 * k / vines, L)
        for i in (2, 5, 8):
            if i < len(pts):
                pumpkin_leaf(p, rnd, pts[i], yaw0 + 360 * k / vines + rnd.uniform(-70, 70), (0.2 if stage == 2 else 0.27) * rnd.uniform(0.85, 1.1))
        tendril(p, pts[-1])
    pumpkin_leaf(p, rnd, c, yaw0 + 40, 0.2 if stage == 2 else 0.28)
    if stage == 3:
        # a yellow trumpet flower and a small green fruit
        fc = c + Vector((0.12, -0.14, 0.08))
        p.add(lathe([(0.004, 0.0), (0.008, 0.02), (0.02, 0.05), (0.04, 0.07), (0.044, 0.075)], 10,
                    rfun=lambda a, z: 0.006 * abs(math.sin(a * 2.5)) * (z / 0.075)), "pumpkin_flower", vc.frame(fc, (0.3, -0.5, 1)), smooth=True)
        blob(p, 0.06, Vector((-0.12, 0.1, RIDGE_TOP + 0.03)), "pumpkin_green", (1.15, 1.15, 0.85))
    if stage == 4:
        pc = Vector((0.04, -0.06, RIDGE_TOP - 0.01))
        R = 0.2
        p.add(lathe([(0.0, 0.0), (R * 0.55, 0.01), (R * 0.95, R * 0.35), (R, R * 0.7), (R * 0.85, R * 1.15), (R * 0.4, R * 1.36), (0.0, R * 1.3)],
                    32, rfun=lambda a, z: -0.022 * (1 - abs(math.cos(a * 5))) ** 1.5 * math.sin(math.pi * min(1, z / (R * 1.36)))),
              "pumpkin", M(pc, (0, 0, rnd.uniform(0, 60))), smooth=True)
        stem(p, "pumpkin_stem", [pc + Vector((0, 0, R * 1.26)), pc + Vector((0.01, 0.0, R * 1.42)), pc + Vector((0.035, 0.01, R * 1.5))], 0.022, 0.016, 7)
        tendril(p, pc + Vector((0.03, 0.0, R * 1.45)), 0.04)
    return p


def strawberry(stage, rnd):
    p = Part(f"strawberry_{stage}")
    cs = [Vector((x, y, RIDGE_TOP - 0.01)) for y in (-0.3, 0.3) for x in (-0.3, 0.0, 0.3)]
    for c in cs:
        c = c + Vector((rnd.uniform(-0.03, 0.03), rnd.uniform(-0.03, 0.03), 0))
        if stage == 1:
            tri_leaf(p, "strawberry_leaf", c, rnd.uniform(0, 360), 50, 0.04, 0.035)
            continue
        n = (0, 4, 5, 6)[stage - 1]
        L = (0, 0.07, 0.085, 0.09)[stage - 1]
        for k in range(n):
            yaw = 360 * k / n + rnd.uniform(-15, 15)
            pts = curve_pts(c, yaw, 62, L * 1.1, 0.8, 4)
            stem(p, "stem", pts, 0.004, 0.003, 4)
            hy, hp = heading(pts)
            tri_leaf(p, "strawberry_leaf", pts[-1], hy, 18, L * 0.75, L * 0.65)
        if stage >= 3:
            for k in range(2 if stage == 3 else 3):
                a = rnd.uniform(0, TAU)
                tip = c + Vector((math.cos(a) * 0.1, math.sin(a) * 0.1, 0.03))
                stem(p, "stem", [c + Vector((0, 0, 0.02)), (c + tip) / 2 + Vector((0, 0, 0.05)), tip], 0.0025, 0.002, 4)
                if stage == 3 and k == 0:
                    daisy(p, tip + Vector((0, 0, 0.012)), 0.022, 5, (math.cos(a) * 0.5, math.sin(a) * 0.5, 1))
                    continue
                ripe = stage == 4
                # a berry hanging off the stalk, with its green calyx
                bc = tip + Vector((0, 0, -0.02))
                s = 0.028 if ripe else 0.018
                p.add(lathe([(0.0, -s * 1.5), (s * 0.55, -s * 1.15), (s * 0.95, -s * 0.5), (s, 0.0), (s * 0.7, s * 0.35), (0.0, s * 0.42)], 14,
                            cap_top=True, cap_bottom=True), "berry" if ripe else "berry_green", M(bc, (rnd.uniform(-15, 15), rnd.uniform(-15, 15), 0)), smooth=True)
                for j in range(5):
                    leaf(p, "strawberry_leaf", bc + Vector((0, 0, s * 0.35)), 72 * j, -10, s * 0.9, s * 0.5, droop=0.2, fold=0.2, n=3, prof=SPEAR)
                if ripe:
                    for j in range(8):
                        a2 = TAU * j / 8 + 0.3
                        z = -s * (0.3 + 0.12 * (j % 3))
                        rr = s * (0.9 - 0.15 * (j % 3))
                        blob(p, 0.0024, bc + Vector((math.cos(a2) * rr, math.sin(a2) * rr, z)), "berry_seed", u=6, v=4)
    return p


def chamomile(stage, rnd):
    p = Part(f"chamomile_{stage}")
    for c in [Vector((x + rnd.uniform(-0.04, 0.04), y + rnd.uniform(-0.03, 0.03), RIDGE_TOP - 0.01)) for y in RIDGES for x in (-0.28, 0.0, 0.28)]:
        if stage == 1:
            for k in range(5):
                leaf(p, "chamomile_leaf", c, rnd.uniform(0, 360), rnd.uniform(40, 70), 0.06, 0.012, droop=0.8, fold=0.2, n=4, prof=BLADE)
            continue
        # feathery basal leaves
        for k in range(6):
            leaf(p, "chamomile_leaf", c, rnd.uniform(0, 360), rnd.uniform(30, 60), 0.09, 0.014, droop=0.9, fold=0.2, n=4, prof=BLADE)
        stems = (0, 3, 4, 4)[stage - 1]
        H = (0, 0.14, 0.22, 0.25)[stage - 1]
        for k in range(stems):
            pts = curve_pts(c, rnd.uniform(0, 360), rnd.uniform(70, 86), H * rnd.uniform(0.8, 1.1), 0.25, 5)
            stem(p, "chamomile_leaf", pts, 0.003, 0.0022, 4)
            for j in (1, 2, 3):
                hy, hp = heading(pts[:j + 2])
                leaf(p, "chamomile_leaf", pts[j], hy + rnd.choice((-1, 1)) * 60, 30, 0.04, 0.01, droop=0.7, fold=0.2, n=3, prof=BLADE)
            if stage == 3:
                blob(p, 0.011, pts[-1] + Vector((0, 0, 0.004)), "cabbage_light", (1, 1, 0.8), u=10, v=6)
            elif stage == 4:
                daisy(p, pts[-1] + Vector((0, 0, 0.004)), 0.03, 13, (rnd.uniform(-0.3, 0.3), rnd.uniform(-0.3, 0.3), 1))
    return p


def mint_sprig(p, rnd, base, yaw, H, nodes, mat="mint", flower=False):
    pts = curve_pts(base, yaw, rnd.uniform(74, 86), H, 0.3, nodes + 1)
    stem(p, "mint_dark", pts, 0.0045, 0.003, 4)
    for i in range(1, nodes + 1):
        q = pts[i]
        s = 1.0 - 0.1 * i
        for sgn in (1, -1):
            leaf(p, mat if i % 3 else "mint_dark", q, yaw + 90 * (i % 2) + 90 * (sgn > 0) * 2, 22, 0.05 * s + 0.01, 0.034 * s + 0.008,
                 droop=0.45, fold=0.4, n=5, prof=OVAL)
    if flower:
        top = pts[-1]
        hy, hp = heading(pts)
        fr = vc.frame(top, pts[-1] - pts[-2])
        for k in range(9):
            z = 0.008 * k
            a = k * 2.4
            blob(p, 0.008 - 0.0004 * k, fr @ Vector((math.cos(a) * 0.006, math.sin(a) * 0.006, z)), "mint_flower", u=6, v=4)


def mint(stage, rnd):
    p = Part(f"mint_{stage}")
    cs = [Vector((x, y, RIDGE_TOP - 0.01)) for x in (-0.26, 0.26) for y in (-0.26, 0.26)]
    for c in cs:
        c = c + Vector((rnd.uniform(-0.03, 0.03), rnd.uniform(-0.03, 0.03), 0))
        if stage == 1:
            seedling(p, rnd, c, "mint", 1.0)
            continue
        sprigs = (0, 3, 5, 6)[stage - 1]
        H = (0, 0.08, 0.15, 0.2)[stage - 1]
        for k in range(sprigs):
            d = rnd.uniform(0, 0.05)
            a = rnd.uniform(0, TAU)
            mint_sprig(p, rnd, c + Vector((math.cos(a) * d, math.sin(a) * d, 0)), rnd.uniform(0, 360), H * rnd.uniform(0.8, 1.1),
                       (0, 2, 3, 4)[stage - 1], flower=stage == 4 and k % 2 == 0)
    return p


CROPS = {"wheat": wheat, "carrot": carrot, "potato": potato, "garlic": garlic, "cabbage": cabbage,
         "pumpkin": pumpkin, "strawberry": strawberry, "chamomile": chamomile, "mint": mint}


# ------------------------------------------------------------------ props

def rail_fence(name, length, rnd):
    """Split-rail fence along +X from 0 to length: chunky posts and two softly bowed rails."""
    p = Part(name)
    posts = max(2, int(round(length / 1.25)) + 1)
    xs = [length * i / (posts - 1) for i in range(posts)]
    for i, x in enumerate(xs):
        h = 0.72 + rnd.uniform(-0.04, 0.03)
        p.add(jitter(bm_cyl(0.065, 0.055, h, 7, bevel=0.012), 0.006, i, keep_bottom=0.0), rnd.choice(["wood_mid", "wood"]),
              M((x, 0, -0.05), (rnd.uniform(-3, 3), rnd.uniform(-3, 3), rnd.uniform(0, 60))), smooth=True)
        p.add(bm_cyl(0.07, 0.03, 0.05, 7), "wood_dark", M((x, 0, h - 0.06)), smooth=True)
    for z in (0.3, 0.56):
        for a, b in zip(xs, xs[1:]):
            mid = Vector(((a + b) / 2, rnd.uniform(-0.01, 0.01), z - 0.025))
            p.add(bm_tube([Vector((a, 0, z)), mid, Vector((b, 0, z + rnd.uniform(-0.02, 0.02)))], [0.034, 0.03, 0.034], 7), "wood_light", smooth=True)
    # long grass at the foot of the posts
    for i, x in enumerate(xs):
        for k in range(5):
            leaf(p, rnd.choice(["turf", "turf_dark", "leaf_light"]), (x + rnd.uniform(-0.1, 0.1), rnd.uniform(-0.08, 0.08), 0), rnd.uniform(0, 360),
                 rnd.uniform(60, 80), rnd.uniform(0.14, 0.24), 0.03, droop=1.0, fold=0.2, n=4, prof=BLADE)
    return p


def seed_box(rnd):
    """Daria's seed box: a little lidded crate on legs, lid propped open, packets and pouches inside."""
    p = Part("seed_box")
    W, D, H, Z = 0.62, 0.42, 0.26, 0.42
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.box((0.06, 0.06, Z + 0.02), (sx * (W / 2 - 0.05), sy * (D / 2 - 0.05), (Z + 0.02) / 2), "wood_mid", bevel=0.01)
    p.box((W, D, 0.03), (0, 0, Z + 0.015), "wood", bevel=0.008)
    for sy in (-1, 1):
        for k in range(3):
            p.box((W, 0.025, 0.08), (0, sy * (D / 2 - 0.0125), Z + 0.07 + k * 0.085), rnd.choice(["wood_light", "wood"]), bevel=0.008)
    for sx in (-1, 1):
        for k in range(3):
            p.box((0.025, D - 0.05, 0.08), (sx * (W / 2 - 0.0125), 0, Z + 0.07 + k * 0.085), "wood_light", bevel=0.008)
    for sx in (-1, 1):   # corner battens
        for sy in (-1, 1):
            p.box((0.04, 0.04, H + 0.02), (sx * (W / 2 - 0.02), sy * (D / 2 - 0.02), Z + H / 2 + 0.03), "wood_mid", bevel=0.008)
    # lid tipped back on two leather hinges
    lid = M((0, D / 2 + 0.02, Z + H + 0.03), (-108, 0, 0))
    p.add(bm_box(W + 0.04, D + 0.04, 0.035, bevel=0.01), "wood", lid @ M((0, -(D + 0.04) / 2, 0)))
    p.add(bm_box(W * 0.5, 0.05, 0.012, bevel=0.004), "wood_dark", lid @ M((0, -(D + 0.04) * 0.75, 0.022)))
    # a painted sprout on the lid's underside (shows when propped open)
    for d in (-1, 1):
        p.add(leaf_bm(0.09, 0.06, 10, droop=0.2, fold=0.0, n=4, prof=OVAL), "leaf", lid @ M((0, -(D + 0.04) / 2, -0.02), (180, 0, 90 + d * 50)))
    for sx in (-0.18, 0.18):
        p.box((0.07, 0.03, 0.05), (sx, D / 2 + 0.01, Z + H + 0.03), "leather_dark", bevel=0.005)
    # inside: packets standing in a row and a sack of seed
    for k, m in enumerate(["seed_red", "paper", "seed_ochre", "seed_teal", "paper"]):
        x = -0.22 + k * 0.1
        p.box((0.085, 0.02, 0.12), (x, -0.06 + rnd.uniform(-0.02, 0.02), Z + 0.07 + 0.12 / 2 + 0.06), m, rot=(rnd.uniform(-12, 6), 0, rnd.uniform(-6, 6)), bevel=0.006)
    p.add(lathe([(0.0, 0.0), (0.07, 0.005), (0.09, 0.05), (0.085, 0.11), (0.05, 0.15), (0.03, 0.16), (0.045, 0.19)], 12,
                cap_top=True, cap_bottom=True), "sack", M((0.17, 0.09, Z + 0.035)), smooth=True)
    for k in range(9):
        blob(p, 0.012, (0.17 + rnd.uniform(-0.04, 0.04), 0.09 + rnd.uniform(-0.04, 0.04), Z + 0.2 + rnd.uniform(-0.01, 0.01)), "seed", (1.4, 1, 0.8),
             (0, 0, rnd.uniform(0, 180)), 8, 6)
    # a little trowel leaning on the side
    tw = M((W / 2 + 0.03, -0.08, 0.02), (0, -14, 0))
    p.add(bm_cyl(0.014, 0.014, 0.2, 7), "wood_light", tw)
    p.add(leaf_bm(0.16, 0.08, 90, droop=0.0, fold=0.3, n=4, prof=SPEAR), "steel", tw @ M((0, 0, 0.2), (0, 0, 90)))
    return p


def seed_gift(rnd):
    """A cloth bundle tied with twine, with a folded note tucked under the knot."""
    p = Part("seed_gift")
    p.add(jitter(lathe([(0.0, 0.0), (0.08, 0.01), (0.1, 0.05), (0.075, 0.09), (0.03, 0.105), (0.02, 0.12), (0.04, 0.16)], 14,
                       rfun=lambda a, z: 0.008 * math.sin(a * 5) * (z / 0.16), cap_top=True, cap_bottom=True), 0.004, 3), "bundle", smooth=True)
    p.add(bm_tube(vc.ring_pts(Matrix.Translation((0, 0, 0.11)), 0.032, 14), 0.006, 5, cap=False), "twine", smooth=True)
    for sgn in (1, -1):
        p.add(leaf_bm(0.05, 0.03, 30, droop=0.3, fold=0.2, n=4, prof=OVAL), "twine", M((0.0, -0.03, 0.11), (0, 0, -90 + sgn * 40)), smooth=True)
    p.box((0.09, 0.004, 0.06), (0.03, -0.075, 0.075), "paper", rot=(-20, 0, 12))
    p.box((0.05, 0.002, 0.004), (0.03, -0.078, 0.085), "ink", rot=(-20, 0, 12))
    return p


def barrel(rnd):
    """A rain barrel with iron hoops, a little water showing, and a hook on its side."""
    p = Part("barrel")
    R, H = 0.3, 0.78
    prof = [(R * 0.86, 0.0), (R * 0.97, H * 0.25), (R, H * 0.5), (R * 0.97, H * 0.75), (R * 0.88, H)]
    p.add(lathe(prof, 24, rfun=lambda a, z: -0.006 * (1 - abs(math.cos(a * 9))) ** 4, cap_bottom=True), "wood", smooth=True)
    p.add(bm_cyl(R * 0.84, R * 0.84, 0.02, 24), "glass", M((0, 0, H - 0.06)))
    p.add(lathe([(R * 0.84, H - 0.1), (R * 0.85, H - 0.002)], 24), "wood_mid", smooth=True)
    for z in (0.12, H * 0.5, H - 0.12):
        rr = R * (0.9 if z < 0.2 or z > H - 0.2 else 1.0) + 0.006
        p.add(bm_tube(vc.ring_pts(Matrix.Translation((0, 0, z)), rr, 28), 0.012, 5, cap=False), "hoop", smooth=True)
    hk = Vector((R + 0.01, 0, H * 0.72))
    stem(p, "hoop", [hk, hk + Vector((0.04, 0, 0)), hk + Vector((0.05, 0, -0.04)), hk + Vector((0.035, 0, -0.06))], 0.008, 0.007, 5)
    for k in range(6):
        leaf(p, rnd.choice(["turf", "turf_dark"]), (math.cos(k) * R * 0.95, math.sin(k) * R * 0.95, 0), math.degrees(k), 70, 0.2, 0.03,
             droop=1.0, fold=0.2, n=4, prof=BLADE)
    return p


def rune_post(rnd):
    """The field rune: a knee-high standing stone with a sprout carved in glowing lines."""
    p = Part("rune_post")
    prof = [(0.2, 0.0), (0.21, 0.08), (0.19, 0.35), (0.16, 0.55), (0.1, 0.66), (0.0, 0.69)]
    p.add(jitter(lathe(prof, 12, ys=0.62, cap_top=True, cap_bottom=True), 0.012, 5, keep_bottom=0.0), "stone_light", smooth=True)
    # carved: a stem, two leaves and a ring, slightly proud of the front face (-Y)
    def on_face(x, z):
        r = 0.19 - 0.05 * max(0.0, (z - 0.35) / 0.3)
        return Vector((x, -0.62 * math.sqrt(max(r * r - x * x, 1e-6)) - 0.006, z))
    pts = [on_face(0.0, 0.14 + 0.03 * i) for i in range(10)]
    stem(p, "glow_field", pts, 0.008, 0.008, 5)
    for sgn in (1, -1):
        lp = [on_face(sgn * 0.01 * i, 0.32 + 0.012 * i - 0.0018 * i * i) for i in range(9)]
        stem(p, "glow_field", lp, 0.007, 0.005, 5)
    ring = [on_face(0.075 * math.cos(a), 0.3 + 0.075 * math.sin(a)) for a in [TAU * i / 28 for i in range(29)]]
    stem(p, "glow_field", ring, 0.006, 0.006, 5)
    for k in range(3):   # moss at the foot, little stones
        blob(p, rnd.uniform(0.05, 0.08), (rnd.uniform(-0.2, 0.2), rnd.uniform(-0.15, 0.15), 0.01), "grass_dark", (1.4, 1.1, 0.45))
    for k in range(8):
        leaf(p, rnd.choice(["turf", "turf_dark", "leaf_light"]), (rnd.uniform(-0.22, 0.22), rnd.uniform(-0.15, 0.15), 0), rnd.uniform(0, 360),
             rnd.uniform(60, 80), rnd.uniform(0.12, 0.2), 0.03, droop=1.0, fold=0.2, n=4, prof=BLADE)
    return p


def sign(rnd):
    """A small hand-painted board on a stake: a sprout in a field of furrows."""
    p = Part("sign")
    p.add(jitter(bm_cyl(0.035, 0.03, 0.95, 6), 0.004, 2, keep_bottom=0.0), "wood_mid", M((0, 0.02, 0)), smooth=True)
    board = M((0, 0, 0.78), (0, rnd.uniform(-4, 4), 0))
    p.add(bm_box(0.5, 0.04, 0.3, bevel=0.02, segs=2), "wood_light", board)
    p.add(bm_box(0.44, 0.01, 0.24, bevel=0.01), "plaster", board @ M((0, -0.022, 0)))
    for k in range(3):   # furrows
        p.add(bm_box(0.34, 0.006, 0.018, bevel=0.004), "farm_soil", board @ M((0, -0.028, -0.07 + k * 0.035 - 0.035)))
    stem(p, "leaf_dark", [board @ Vector((0, -0.03, -0.04)), board @ Vector((0, -0.03, 0.07))], 0.008, 0.007, 5)
    for sgn in (1, -1):
        p.add(leaf_bm(0.07, 0.045, 25, droop=0.4, fold=0.0, n=4, prof=OVAL), "leaf", board @ M((0, -0.03, 0.05), (90, 0, 90 - sgn * 90)) @ M((0, 0, 0), (0, 0, 0)))
    return p


# ------------------------------------------------------------------ build

def main():
    rnd = random.Random(17)
    model = common.reset()
    nodes = []          # (name, Part, grid position)
    nodes.append(("soil_untilled", untilled_part(rnd), (0, 0)))
    nodes.append(("soil", soil_part(rnd), (1, 0)))
    nodes.append(("seeded", seeded_part(rnd), (2, 0)))
    for r, (cid, fn) in enumerate(CROPS.items()):
        for s in range(1, 5):
            nodes.append((f"{cid}_{s}", fn(s, random.Random(100 * r + s)), (s - 1, r + 1)))
    props = [("fence_w", rail_fence("fence_w", 7.0, rnd), (5, 0)), ("fence_n", rail_fence("fence_n", 5.0, rnd), (5, 3)),
             ("seed_box", seed_box(rnd), (5, 6)), ("seed_gift", seed_gift(rnd), (6, 6)), ("barrel", barrel(rnd), (5, 7)),
             ("rune_post", rune_post(rnd), (6, 7)), ("sign", sign(rnd), (5, 8))]
    nodes += props
    GAP = 2.2
    objs = {}
    for name, part, (gx, gy) in nodes:
        ob = part.to_object(model, origin=(0, 0, 0), sharp_angle=70)
        ob.name = name
        ob.location = (gx * GAP + (5 if name.startswith("fence") else 0), -gy * GAP, 0)
        objs[name] = ob
    vc.tune_materials()
    bpy.context.view_layer.update()
    # bake: every crop stands on a soil occluder so its base sits in soft shade
    occ = []
    soil_me = objs["soil"].data
    for name, ob in objs.items():
        if name.split("_")[0] in CROPS or name == "seeded":
            o2 = bpy.data.objects.new("occ_" + name, soil_me)
            common.coll("PREVIEW").objects.link(o2)
            o2.location = ob.location
            occ.append(o2)
    ground = bpy.data.objects.new("occ_ground", bpy.data.meshes.new("occ_ground"))
    gbm = bmesh.new()
    bmesh.ops.create_grid(gbm, x_segments=1, y_segments=1, size=60)
    gbm.to_mesh(ground.data)
    gbm.free()
    common.coll("PREVIEW").objects.link(ground)
    ground.location = (10, -10, -0.002)
    common.setup_render((1400, 1000))
    common.bake_ao(list(objs.values()), samples=48, distance=0.35, floor=0.45)
    for o in occ + [ground]:
        bpy.data.objects.remove(o, do_unlink=True)
    # sunlit tips: a gentle bottom-to-top gradient on every plant
    for name, ob in objs.items():
        if name.split("_")[0] in CROPS:
            common.height_tint(ob, 0.05, 0.5, 0.82, 1.0)
    common.export("farm.glb", list(objs.values()))
    counts = {name: common.tris([ob]) for name, ob in objs.items()}
    common.preview_materials()
    previews(objs)
    common.save_blend("farming")
    print("FARM_TRIS", counts)
    print("FARM_TOTAL", sum(counts.values()))
    return counts


def place(objs, name, loc, rot=0.0):
    ob = objs[name].copy()
    common.coll("PREVIEW").objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (0, 0, math.radians(rot))
    ob.hide_render = False
    return ob


def previews(objs):
    for ob in objs.values():
        ob.hide_render = True
    # 1. every stage: soil, seeded, sprout .. ripe for each crop, in rows
    shown = []
    names = list(CROPS)
    for r, cid in enumerate(names):
        y = -r * 1.45
        for s in range(5):
            x = s * 1.45
            shown.append(place(objs, "soil", (x, y, 0)))
            shown.append(place(objs, "seeded" if s == 0 else f"{cid}_{s}", (x, y, 0)))
    for k, n in enumerate(("soil_untilled", "soil")):
        shown.append(place(objs, n, (-1.6, -k * 1.45, 0)))
    common.preview_rig(shown, azim=0, elev=52, lens=50, margin=1.0)
    common.render(os.path.join(common.OUT_PREV, "farming_crops.png"))
    for o in shown:
        bpy.data.objects.remove(o, do_unlink=True)
    # 2. the field in use, from about the game camera's angle
    shown = []
    plan = [["wheat_4", "carrot_3", "pumpkin_4"], ["potato_2", "soil", "cabbage_4"], ["strawberry_4", "seeded", "garlic_3"], ["chamomile_4", "mint_4", "soil_untilled"]]
    for row, line in enumerate(plan):
        for col, n in enumerate(line):
            x, y = (col - 1) * 1.5, 2.25 - row * 1.5
            if n != "soil_untilled":
                shown.append(place(objs, "soil", (x, y, 0)))
            if n != "soil":
                shown.append(place(objs, n, (x, y, 0), rnd_rot(row, col)))
    shown.append(place(objs, "fence_w", (-2.45, -3.3, 0), 90))
    shown.append(place(objs, "fence_n", (-2.45, 3.25, 0)))
    shown.append(place(objs, "seed_box", (1.9, -3.35, 0), 8))
    shown.append(place(objs, "seed_gift", (1.98, -3.35, 0.73), 8))
    shown.append(place(objs, "barrel", (2.65, -2.6, 0)))
    shown.append(place(objs, "rune_post", (-1.95, -3.45, 0), -10))
    shown.append(place(objs, "sign", (-2.6, -3.55, 0), 6))
    common.preview_rig(shown, azim=8, elev=40, lens=50, margin=0.95)
    common.render(os.path.join(common.OUT_PREV, "farming.png"))


def rnd_rot(r, c):
    return (r * 73 + c * 151) % 360


if __name__ == "__main__" or globals().get("RUN_MAIN"):
    RESULT = main()
