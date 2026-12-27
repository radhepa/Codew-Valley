"""Luciana, the herbalist: a long fall of violet hair with a flower, mint cowl, lilac dress, three vials on the belt.

Measured from art/specs/sheets/herbalist.png, painted by paint_herbalist.py. Units and axes are those of drawn_cast.py:
x from the spine (+ is the character's left), depth (negative is the front), y down the sheet.
"""
from math import cos, degrees, hypot, pi, sin, tau
from turn_models import SIDES
from turn_patterns import patterns
from drawn_cast import skull, eye, ear, on_loft
from drawn_player import Worn, GOLD
from drawn_sheets import SHEETS
from drawn_paint import island_uv
from drawn_parts import Hair, belt, between, brows, cowl, gown, hoop, jewel, leaf, leg, open_hand, sleeve

K = "herbalist"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
HAIR_DARK = "190c22"

# y, half width, front, back
GOWN = [(322, 22, 22, 24), (331, 36, 29, 31), (341, 46, 35, 35), (356, 49, 42, 37), (374, 49.5, 47.5, 36), (392, 47.5, 47.5, 33.5), (410, 44, 43, 30.5), (428, 40.5, 40, 27), (450, 42, 42, 29),
        (464, 49, 46, 37), (485, 57.5, 51, 46), (510, 66.5, 57, 54), (530, 73.5, 61.5, 60), (545, 79, 65, 64.5)]


def tress(hair, path, w, lift, u0, inks=("ffffff", "d2c6da"), flick=1, rise=2.6, steps=5):
    """A broad lock that hugs the mass: both edges sink into it, so no light shows beneath, and one ridge stands off.
    path: bearing and y of its spine. w: half width. u0: where its strip of the island starts.
    inks: tints of its two planes. flick: how far the tip leaves the mass. rise: how soon the root surfaces."""
    m = hair.m

    def at(t):      # Catmull-Rom through the path
        t *= len(path) - 1
        i = min(len(path) - 2, int(t))
        t -= i
        a, b, c, d = path[max(0, i - 1)], path[i], path[i + 1], path[min(len(path) - 1, i + 2)]
        return [(q * 2 + (r - p) * t + (p * 2 - q * 5 + r * 4 - e) * t * t + (q * 3 - p - r * 3 + e) * t ** 3) * .5 for p, q, r, e in zip(a, b, c, d)]

    def put(bearing, y, up):
        return m.at(*hair.at(bearing, max(158.5, y), up))
    rings = []
    for j in range(steps):
        t = j / steps
        a, y = at(t)
        (a0, y0), (a1, y1) = at(max(0, t - .06)), at(min(1, t + .06))
        half, front, back, *_ = between(hair.walls, max(158.5, y))
        turn = degrees(1 / ((half + (front if abs(a) < 90 else back)) / 2))      # one unit sideways, in degrees
        da, dy = (a1 - a0) / turn, y1 - y0
        n = hypot(da, dy)
        k = w * (.72 + .28 * sin(pi * min(1, t * 1.8))) * (1 - t ** 3 * .75)
        grown = min(1, .1 * (rise > 3) + t * rise)       # the root starts below the surface
        up = lift * grown + flick * t ** 3
        side = lambda e, high: put(a + e * k * dy / n * turn, y - e * k * da / n, high)
        rings.append([side(-1, up * .3 - 2), side(-.15, up + 5.5 * grown - 3), side(1, up * .3 - 2), side(0, -7)])
    a, y = path[-1]
    tip = put(a, y, lift * .6 + flick)
    start = len(m.polys)
    strip = lambda e, t: island_uv(m.k, "hair", u0 + .14 * e, (path[0][1] + (y - path[0][1]) * t - 157) / 275)
    for j in range(steps):
        for i in range(4):
            e = (i + 1) % 4
            lo, hi = ((0, .5), (.5, 1), (1, .5), (.5, 0))[i]
            ink = inks[i] if i < 2 else HAIR_DARK
            if j + 1 < steps:
                ids, at4 = (rings[j][i], rings[j][e], rings[j + 1][e], rings[j + 1][i]), ((lo, j), (hi, j), (hi, j + 1), (lo, j + 1))
            else:
                ids, at4 = (rings[j][i], rings[j][e], tip), ((lo, j), (hi, j), (.5, j + 1))
            m.facet(ids, ink, [strip(p, q / steps) for p, q in at4] if i < 2 else None)
    m.facet(rings[0][::-1], HAIR_DARK)
    hair._keep(start)


def head(body):
    rows = [(184, 42, 50, 46, 0), (204, 49, 56, 49, 0), (226, 52, 59, 50, 0), (246, 52, 59, 49, 0), (262, 50.5, 58.5, 45, 3), (276, 44.5, 57.5, 36, 8), (288, 33.5, 55, 23, 11),
            (298, 19.5, 51.5, 6, 12), (304.5, 8, 47, -12, 12)]
    m = skull(K, body, rows, [(251, 2.4, .4), (259, 3.9, 5), (265.5, 5.7, 11), (269.5, 5, 6.8), (272.5, 3.4, .2)],
              lambda i, y: y >= 184 and i <= 3 if y < 204 else i <= 4 if y < 226 else i <= 5 if y < 246 else i <= 6 if y < 298 else True)
    m.__class__ = Worn
    eye(m, SHEETS[K]["lids"])
    # Draw the roots into the taper of the jaw, leaving the folded rims clear.
    first, start = len(m.verts), len(m.polys)
    ear(m, 56.5, -3.5, 249.5, .94, tilt=.51)
    for q in m.verts[first:]:
        if abs(q.x) < 57:    # the inner ring, including the back of the lobe
            q.x *= .87
    m.tiles[start:] = ["plain"] * (len(m.polys) - start)
    brows(m, [(36.8, 233), (31, 228.2), (23, 226.5), (15, 227.8), (10, 230.2)], [(36, 234.2), (30, 230.6), (23, 230), (15.6, 231.4), (10.5, 232.4)], "291322")
    for s, _ in SIDES:
        hoop(m, s * 58, -3.5, 267.6, 7.4, 1.7, GOLD)

    # Parted in the middle, tucked behind the ears, then one heavy fall down the back.
    hair = Hair(m, [(156.6, 3, 1.5, 4), (158.2, 16, 10, 21), (162, 32, 30, 40), (172, 48, 48, 58), (190, 57.5, 59.5, 70), (212, 60, 62.5, 75), (240, 60, 62, 77), (270, 63, 58, 76), (310, 77, 52, 85), (345, 74, 42, 83),
                    (380, 72, 34, 91), (428, 62, 26, 93)], HAIR_DARK)
    side = [(10, 207), (22, 213), (35, 222), (47, 232), (57, 239), (66, 242), (76, 237), (87, 233), (97, 235), (105, 290), (111, 372), (120, 396), (131, 382), (143, 410), (156, 394), (168, 420)]
    hair.shell([(-180, 402)] + [(-a, y) for a, y in side[::-1]] + [(0, 201)] + side + [(180, 402)], ridge=1.4, levels=(0, .008, .025, .05, .12, .22, .36, .52, .68, .84, 1))
    # Three tiers of broad locks, the lowest first, each lying on the one below.
    for y0, lift, flick, inks, tier in ((286, 1, 2, ("d6bedf", "aa99be"), [(180, 425, 17), (155, 415, 17), (131, 406, 16), (112, 388, 11)]),
                                        (226, 3, 4, ("f0e3f6", "c7b2d4"), [(167, 384, 17), (142, 370, 17), (118, 350, 14)]),
                                        (159, 5, 4, ("ffffff", "d2c6da"), [(180, 318, 18), (154, 302, 18), (128, 314, 17)])):
        for i, (a, y1, w) in enumerate(tier):
            for s in ((1,) if a == 180 else (1, -1)):
                q, sway = (y1 - y0) / 4, 3.8 * s * (-1) ** i
                path = [(s * a, y0), (s * a + sway, y0 + q), (s * a - sway, y0 + 2 * q), (s * a + sway, y0 + 3 * q), (s * a - sway, y1)]
                strip = (0, 1, 2, 4, 5, 6)[(i * 3 + (s > 0) + y0 // 50) % 6] / 7
                tress(hair, path, w * 1.4, lift, strip, inks, flick, steps=7 if y0 == 159 else 5)
    # The two little face-framing locks follow the cheek, not the flare of the long hair.
    temple = Hair(m, [(205, 59, 62, 70), (227, 57, 60, 68), (241, 54, 59, 63),
                      (258, 52, 57, 50), (274, 47, 56, 43)], HAIR_DARK)
    for s, _ in SIDES:      # combed from the parting past the temple and behind the ear
        tress(temple, [(s * 48, 207), (s * 60, 224), (s * 65, 241), (s * 65, 253), (s * 56, 271)], 9.5, 4, .16, ("e0cce8", "beabcd")[::s], flick=2, rise=4)
        tress(hair, [(s * 70, 159), (s * 92, 176), (s * 103, 206), (s * 107, 250), (s * 110, 322)], 17, 6, .3, flick=4)
        tress(hair, [(s * 8, 161), (s * 36, 171), (s * 69, 193), (s * 94, 222), (s * 107, 266)], 16, 9, .55, ("ffffff", "cbbdd4")[::s], rise=4)
        tress(hair, [(s * 3, 172), (s * 18, 187), (s * 40, 205), (s * 64, 219), (s * 92, 226)], 13, 9, .8, ("f4ecf6", "b9a9c6")[::s], rise=6)

    # The flower over the left temple: leaves behind, petals in front, a gold heart.
    cx, cd, cy = 55, -36, 193
    out = (.62, -.72, .25)
    for i, (a, r, w, ink, light) in enumerate([(-75, 34, 8, "5f9a3c", "8cc455"), (-20, 38, 8.6, "6aa844", "9ad062"), (38, 36, 8, "5f9a3c", "8cc455"), (95, 32, 7.4, "6aa844", "9ad062"), (-125, 26, 7, "6aa844", "9ad062"),
                                               (-48, 34, 9, "8a5cb8", "b48ade"), (8, 37, 9.4, "9a6cc8", "c29cea"), (66, 31, 8.4, "8a5cb8", "b48ade"), (-104, 27, 8, "9a6cc8", "c29cea"), (128, 25, 7.6, "8a5cb8", "b48ade")]):
        t = tau * a / 360
        near = 3 if i > 4 else 0
        leaf(m, (cx + out[0] * near, cd + out[1] * near, cy), (cx + r * sin(t) * .84 + 4 + near, cd + r * sin(t) * .55 - 5 - near, cy - r * cos(t)), w, ink, up=out, light=light, lift=3)
    for i in range(5):
        t = tau * (i * 24 - 50) / 360
        leaf(m, (cx + 5, cd - 7, cy), (cx + 5 + 11 * sin(t), cd - 13, cy - 13 * cos(t)), 1.8, "f0c24a", up=out, light="ffe08a", lift=1.4)
    return m


def keeper(m, anchor, x):
    """Fold a leather keeper from a stitch on the inside of the belt to the back of the glass.

    The shared vertex lets this piece flex with the belt. The last section is level with
    the middle of its bottle so they travel together as the hem rises over a knee.
    """
    start = len(m.polys)
    rows = ([(423, 30, 6, 2.6), (428, 38, 6, 4.5), (434, 45, 5, 5), (439, 53, 4, 4.8)] if x else
            [(432, 43, 5, 2.6), (448, 43, 5, 2.6), (454, 59, 5, 5.5), (460, 68, 4, 4.8)])
    last = [anchor] * 4
    for y, d, w, r in rows:
        ring = [m.at(x + u * w, -d + v * r, y) for u, v in ((-1, 1), (-1, -1), (1, -1), (1, 1))]
        for i in range(4):
            ids = [last[i - 1], ring[i - 1], ring[i]]
            if last[i] != anchor:
                ids.append(last[i])
            m.facet(ids, ("623018", "8c4927", "a55729", "8c4927")[i])
        last = ring
    m.facet(ring[::-1], "522615")
    m.outward(start)


def vial(m, x, key):
    """One turned profile from stopper to base, with a brass band under the lip."""
    # Keep the outer flasks above the moving pleats, with the middle one slung under
    # the buckle. Each glass fits the rig's 120 mm limit for a rigid accessory.
    top, neck = (423, -51) if x else (444, -66)
    profile = [(0, 3.9), (.8, 4.6), (4.2, 4.6), (4.8, 5.6), (7, 5.6), (7.6, 4.8), (9.4, 4.8),
               (10, 3.8), (12, 3.8), (15.2, 9.4), (21.2, 12.2), (28.1, 10.3), (32, 4.6)]
    m.ring0 = len(m.verts)
    start = m.limb([(x, neck - y * .55, top + y, r, r) for y, r in profile], n=8, cap="c38851")
    for j, ink in enumerate(("d99956", "995932", "c6e7ed", "ecf8fa", "92b8c6", GOLD, "a76528", "c5e3eb")):
        m.inks[start + 8 * j:start + 8 * (j + 1)] = [ink] * 8
    m.inks[-1] = {"rose": "781929", "sage": "205038", "iris": "193766"}[key]
    m.wrap(start, 8, key, [None] * 8 + [0, .16, .46, .80, 1], front=1.5)


def body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    m.hem = SOLE - 557
    m.loft([(270, 17, 18, 17), (292, 18, 19, 20), (312, 20, 20, 24), (330, 24, 22, 26)], n=12, power=1, ink=SKIN)
    gown(m, GOWN, "gown", "3a2648", "trim", high=12, n=24, pleat=(452, 7))
    waist = len(m.verts)
    belt(m, GOWN, 419, 440, wide=13)
    for i, x in ((14, -29), (0, 0), (2, 29)):    # front three attachment points on the inner belt
        keeper(m, waist + i, x)
    cowl(m, 299, k=.89, wide=.94, high=.675, front=28, back=14, cap="4d8a66")
    jewel(m, 0, -on_loft(GOWN, .9, 0, 378, False), 378, 8.4, 12, ["8042ba", "562186", "381863", "e3a2ff", "a962da"], n=4)
    vial(m, -29, "rose")
    vial(m, 0, "sage")
    vial(m, 29, "iris")
    return m


def arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 48, 0, SOLE - 342), body)
    sleeve(m, s, [(-36, 0, 331, 9, 15, -.95, .3), (-48, 0, 330, 16, 21.5, -.75, .66), (-56, 0, 341, 19.5, 24.5, -.4, .92), (-61, 0, 356, 19.5, 24, -.15, 1), (-63.5, 0, 371, 17.5, 21, -.15, 1)],
           "sleeve", [0, .15, .4, .75, 1], cap="3c2258")
    sleeve(m, s, [(-63.4, 0, 370, 14, 17, -.15, 1), (-63.5, 0, 369, 19.4, 23, -.15, 1), (-65, 0, 378, 19.6, 23.2, -.15, 1), (-65, 0, 378.6, 13, 15, -.15, 1)], "white", [0, 0, 1, 1])
    sleeve(m, s, [(-64, 0, 374, 13.6, 15.4, -.15, 1), (-68.5, -1, 396, 13.4, 14.8, -.18, 1), (-72.5, -4, 418, 12, 13.4, -.18, 1), (-76, -7, 438, 10.2, 11.6, -.18, 1), (-78, -9, 451, 10.4, 12, -.1, 1),
                  (-78, -9, 451.6, 6, 7, -.1, 1)], "long", [.05, .3, .55, .8, 1, 1], cap="4c2a66")
    start = len(m.polys)
    open_hand(m, s, 78.5, -9.5, 453)
    m.tiles[start:] = ["plain"] * (len(m.polys) - start)       # hard planes on the hand too
    return m


def build():
    b = body()
    legs = [leg(Worn(K, "leg_" + side, (s * patterns[K].joints[3], 0, b.pivot.z), b), s, 29.5, 470, 588, SOLE, wide=.95, thigh=.78) for s, side in SIDES]
    return [b, head(b), *[arm(s, side, b) for s, side in SIDES], *legs]
