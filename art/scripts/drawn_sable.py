"""Myriam, who runs the market: wrapped turban with a jewel, long veil, brocade skirt.

Measured from art/specs/sheets/merchant.png, painted by drawn_paint.py.
Units and axes are those of drawn_cast.py.
"""
from math import sin, cos, pi, tau, radians
from valley_mesh import V
from turn_models import SIDES
from turn_patterns import patterns
from drawn_cast import skull, eye, ear, on_loft, flip
from drawn_player import Worn, GOLD, GOLD_DARK
from drawn_sheets import SHEETS

K = "merchant"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
TEAL, TEAL_DARK = "4fd0c0", "1f8f8a"
POWER = .9

# y at the side, half width, front, back, centre x, front drop, back drop
TURBAN = [(226, 57, 60, 52, 0, -12, 18), (227, 67, 64.5, 66, 0, -13, 20), (215, 73, 66.5, 75, 0, -10, 15), (199, 76, 66, 80, 0, -7, 9), (184, 76, 65, 80, 2, -4, 5),
          (169, 71, 61, 74, 5, -2, 3), (156, 58, 52, 60, 10, 0, 2), (146, 40, 38, 40, 16, 0, 1), (140, 22, 22, 22, 20, 0, 0), (138.4, 7, 7, 7, 20, 0, 0)]


def wound(m, a, r, lift=0):
    """A point on the turban at a bearing and a fractional row, with its lean to one side."""
    j = max(0, min(len(TURBAN) - 2, int(r)))
    t = r - j
    y, w, f, b, cx, df, db = (p + (q - p) * t for p, q in zip(TURBAN[j], TURBAN[j + 1]))
    u, c = sin(radians(a)), cos(radians(a))
    x = cx + (w + lift) * abs(u) ** .92 * (1 if u > 0 else -1)
    d = -((f if c > 0 else b) + lift) * abs(c) ** .92 * (1 if c > 0 else -1)
    return m.xyz(x, d, y + (df if c > 0 else db) * abs(c) - max(0, r - 1) * .022 * x)


def bead(m, x, d, y, r, ink, n=5):
    m.rings3([[m.xyz(x + r * k * sin(tau * i / n), d - r * k * cos(tau * i / n), y + r * h) for i in range(n)] for h, k in ((-1, .3), (-.45, 1), (.45, 1), (1, .3))], ink)


def sable_head(body):
    rows = [(204, 46, 52, 44, 0), (222, 52, 58, 48, 0), (238, 54.5, 59.5, 49, 0), (252, 53, 59, 48, 0), (266, 47.5, 57.5, 43, 3), (278, 38.5, 55.5, 34, 8), (288, 28.5, 53, 22, 11),
            (296.5, 17.5, 50, 6, 12), (302, 8, 45.5, -12, 12)]
    m = skull(K, body, rows, [(250, 2.1, .4), (258, 3, 4), (264, 4.4, 9), (267.4, 3.9, 5.6), (270, 2.8, .2)], lambda i, y: y >= 222 and i <= 5 if y < 266 else i <= 6 if y < 296 else True)
    m.__class__ = Worn
    eye(m, SHEETS[K]["lids"])
    from drawn_parts import brows       # that module builds on this one
    brows(m, [(39, 231), (33.5, 226.6), (27, 225), (19, 226), (11, 228.4)],
          [(38.8, 231.6), (33.2, 228.6), (26.8, 227.6), (19, 229), (11.2, 231.4)], "2a1622", out=(1.4, 2.2))
    ear(m, 57.5, 4, 247, 1.0)
    for s, _ in SIDES:
        # Two gold beads and a cut drop hang from each lobe.
        bead(m, s * 59.5, 2, 265, 3.2, GOLD)
        bead(m, s * 59.5, 2, 271.5, 2.8, GOLD_DARK)
        start = m.loft([(274, .8, -1.2, 2.8, s * 59.5), (287, 7, 4, 8, s * 59.5), (297.5, .8, -1.2, 2.8, s * 59.5)], n=6, power=1, ink=TEAL)
        for i in range(6):
            m.inks[start + i] = ("9ff0e2", "6fdccb")[i % 2]
            m.inks[start + 6 + i] = (TEAL_DARK, "2aa79c")[i % 2]

    # A short bob under the turban, longest at the nape.
    edge = [(64, 238), (76, 243), (87, 248), (98, 270), (110, 283), (122, 288), (136, 291), (152, 292), (166, 293), (180, 293)]
    edge = edge + [(360 - a, y) for a, y in edge[-2::-1]]
    grid = []
    for t in (0, .3, .62, .86, 1):
        row = []
        for i, (a, y1) in enumerate(edge):
            y = 212 + (y1 + (2.5 if i % 2 else -2) * t - 212) * t
            c, u = cos(radians(a)), sin(radians(a))
            r = 1 - max(0, (y - 268) / 60) ** 1.3
            row.append(m.xyz((57 + (1.6 if i % 2 else 0)) * r * u, (-59 if c > 0 else 53 + (1.6 if i % 2 else 0)) * r * abs(c) - 2, y))
        grid.append(row)
    m.ring0 = len(m.verts)
    m.sheet(m.slab(grid, lambda q: V((q.x * .93, q.y * .93, q.z)), back="120910", smooth=True), 5, len(edge), "hair", edge="120910")
    # The hairline under the fringe, tucked into the turban, so no scalp shows between the locks and the rim.
    line = [(-53.5, 243), (-49, 234), (-41, 228), (-31, 225), (-18, 223.5), (-6, 223), (6, 223), (18, 224), (31, 227), (41, 232), (49, 238), (53.5, 244)]
    grid = [[m.xyz(x * 1.035, m.surface(min(52, abs(x)), y) - 2.6, y) for x, y in ((x, 205 + (y1 - 205) * t) for x, y1 in line)] for t in (0, .5, 1)]
    m.ring0 = len(m.verts)
    m.sheet(m.slab(grid, lambda q: q + V((0, 1.6, 0)), back="120910", smooth=True), 3, len(line), "hair", (0, .1, 1, .6), edge="120910")
    # Fringe swept to one side and a pointed lock before each ear.
    for points, w, h in [([(2, 208, -1), (19, 216, 5), (37, 226, 6), (53, 241, 3)], 11, 6), ([(16, 205, 0), (34, 213, 6), (47, 224, 6), (55, 238, 3)], 12, 7),
                         ([(-20, 212, 0), (-33, 219, 4), (-44, 228, 4), (-52, 240, 2)], 9, 5)]:
        m.lock([(x, m.surface(min(52, abs(x)), max(205, y)) - off, y) for x, y, off in points], w, h, (points[1][0] * .5, 10, 235), dark="8f86a8")
    for s, _ in SIDES:
        m.lock([(s * 48, -30, 222), (s * 56, -29, 238), (s * 56, -28, 254), (s * 50.5, -32, 271)], 10, 5, (0, -10, 245), dark="8f86a8")

    m.hat = len(m.polys)
    # Turban, with two gold cords crossing at the jewel and again behind.
    n = 20
    m.ring0 = len(m.verts)
    start = m.rings3([[wound(m, 360 * i / n, j, 1.6 if i % 2 and 1 < j < 7 else 0) for i in range(n)] for j in range(len(TURBAN))], cap="7d1c33", smooth=True)
    m.inks[start + (len(TURBAN) - 1) * n + 1] = "a02a4a"
    m.wrap(start, n, "turban", [1, .98, .84, .67, .51, .35, .20, .08, .02, 0])

    def cord(row, lift=1.4, half=.17):
        rings = []
        for i in range(25):
            a = 15 * i
            r = row(radians(a))
            rings.append([wound(m, a, r - half, lift), wound(m, a, r - half * .5, lift + 3.2), wound(m, a, r + half * .5, lift + 3.2), wound(m, a, r + half, lift)])
        start = m.rings3(rings, GOLD)
        for i in range(start, start + 24 * 4):
            m.inks[i] = (GOLD_DARK, "e2a743", "f7cf70", "e2a743")[(i - start) % 4]
    cord(lambda a: 1.05)
    cord(lambda a: 3.0 + 1.35 * sin(a) + .25 * cos(a))
    cord(lambda a: 3.0 - 1.35 * sin(a) + .25 * cos(a))
    shape = [(0, -20), (12, -10.5), (12, 10.5), (0, 20), (-12, 10.5), (-12, -10.5)]
    start = m.rings3([[m.xyz(x * k, -d, 199 + y * k) for x, y in shape] for k, d in ((1, 58), (1.04, 71), (.94, 73), (.74, 73), (.70, 74), (.36, 79))], GOLD, cap="c8fff2")
    for i in range(6):
        m.inks[start + 6 * 3 + i] = GOLD_DARK
        m.inks[start + 6 * 4 + i] = ("2fb5a6", "59d8c6", TEAL_DARK, "1a7d7b", "2aa79c", "8ff0de")[i]

    # The veil hangs from inside the turban, always clear of the hair and the shoulders, and ends in a point.
    grid = []
    for y, half, d, side in [(230, 57, 60, 22), (250, 58.5, 62, 24), (274, 59, 64, 27), (300, 59, 67, 33), (326, 58, 70, 42), (350, 57, 73, 52), (372, 56, 76, 60)]:
        row = []
        for i in range(9):
            u = i / 4 - 1
            bow = (cos(radians(70 * u)) - cos(radians(70))) / (1 - cos(radians(70)))
            fold = (3 if i % 2 else 0) * min(1, (y - 230) / 40)
            row.append(m.xyz(half * sin(radians(70 * u)) / sin(radians(70)), side + (d - side) * bow + fold, y + (17 * (1 - abs(u)) if y == 372 else 0)))
        grid.append(row)
    m.ring0 = len(m.verts)
    m.sheet(m.slab(grid, lambda q: q + V((-q.x * .03, -2, 0)), back="8c2438", smooth=True), 7, 9, "veil", edge="8c2438")
    return m


BODICE = [(317, 24, 17, 27), (322, 35, 21, 32), (329, 44, 25, 36), (342, 48, 35, 40), (356, 50, 45, 40.5), (370, 50.5, 52, 39.5), (384, 48.5, 52, 36), (402, 44.5, 47.5, 32), (418, 41.5, 44, 29.5),
          (432, 40.5, 42.5, 28)]


def sable_body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    m.hem = SOLE - 546
    m.loft([(262, 17, 18, 17), (286, 18, 19, 19), (304, 18.5, 15.5, 22), (316, 20, 17, 26), (330, 25, 22, 28)], n=12, power=1, ink=SKIN, smooth=True)
    m.loft([(305, 18, 15, 21, 0, 3, 0), (304.5, 20.6, 17.6, 24, 0, 3, 0), (310, 21, 18, 24.6, 0, 5, 0), (310.5, 18, 15, 21, 0, 5, 0)], n=12, power=1, ink="e2a743")
    m.wrapped(m.loft, BODICE, "bodice", [(y - 317) / 115 for y, *_ in BODICE], 16, power=POWER, smooth=True, cap="551642")

    # One solid: brocade outside, red lining inside. The hem opens in front and behind.
    skirt = [(440, 43, 44, 30, 0), (452, 48, 46.5, 34, 0), (470, 54.5, 51, 40, 0), (490, 61.5, 55, 46, .2), (512, 67.5, 58, 50.5, .5), (530, 72, 58.5, 52, .85), (546, 75.5, 58.5, 52.5, 1),
             (546.5, 72, 55, 49, 1), (526, 65, 51, 45, .8), (500, 57, 45, 40, .3), (470, 46, 40, 32, 0)]
    n = 16
    rings = []
    for y, w, f, b, open_ in skirt:
        ring = []
        for i in range(n):
            u, c = sin(tau * i / n), cos(tau * i / n)
            lift = 27 * open_ * max(0, abs(c) - .72) / .28
            ring.append(m.xyz(w * abs(u) ** POWER * (1 if u > 0 else -1), -(f if c > 0 else b) * abs(c) ** POWER * (1 if c > 0 else -1), y - lift))
        rings.append(ring)
    m.ring0 = len(m.verts)
    start = m.rings3(rings, cap="4a1020", smooth=True)
    m.wrap(start, n, "skirt", [(y - 440) / 106 for y, *_ in skirt[:7]] + [None] * 4)
    for i in range(start + 6 * n, start + 10 * n):
        m.inks[i] = "8c2436" if i >= start + 7 * n else "d79a3c"

    m.wrapped(m.loft, [(427, 38, 39, 25), (427.5, 44, 46.5, 32), (449, 46, 48, 33.5), (449.5, 40, 41, 27)], "belt", [0, .05, .95, 1], 16, power=POWER)
    m.box(0, -49, 438.5, 15, 3, 11.6, GOLD)
    m.box(0, -51.6, 438.5, 9.4, 1.6, 6.4, "5a2617")
    m.box(3, -52.6, 438.5, 5, 1.8, 1.8, GOLD_DARK)

    # Beads down to a ring that hangs on the breast.
    for s, _ in SIDES:
        for x, y in [(37, 336), (36, 347), (33, 357.5), (28.5, 367.5), (23, 377), (17, 386)]:
            bead(m, s * x, -on_loft(BODICE, POWER, x, y, False) - 1.6, y, 4.4, "f2c766")
    rings = []
    for i in range(13):
        a = tau * i / 12
        ring = []
        for r, d in ((12, 0), (14.4, -2.6), (17, 0), (14.4, 2.6)):
            x, y = r * sin(a), 401 - r * cos(a)
            ring.append(m.xyz(x, -on_loft(BODICE, POWER, 0, min(430, y), False) - 4.4 + d, y))
        rings.append(ring)
    m.rings3(rings, "e2a743")
    return m


def sable_arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 50, 0, SOLE - 338), body)
    N = 10

    def tube(rows, key=None, vs=None, **kw):
        if not key:
            return m.limb(flip(rows, s), n=N, **kw)
        return m.wrapped(m.limb, flip(rows, s), key, vs, N, front=N * .25 - .5, **kw)
    tube([(-40, 0, 326, 9, 15, -.95, .3), (-50, 0, 328, 16, 22, -.75, .66), (-57, 0, 340, 18.5, 23.5, -.4, .92), (-61, 0, 357, 17.5, 21.5, -.15, 1), (-64, 0, 374, 15.2, 17.5, -.15, 1)],
         "sleeve", [0, .1, .2, .34, .46], smooth=True, cap="a8323f")
    tube([(-65, 0, 376, 13.6, 15.4, -.15, 1), (-68.5, -1, 396, 13.4, 14.8, -.18, 1), (-72.5, -4, 418, 12.2, 13.6, -.18, 1), (-76, -7, 438, 10, 11.2, -.18, 1), (-78, -9, 452, 8.8, 10, -.1, 1)],
         "sleeve", [.48, .62, .76, .9, 1], smooth=True, cap="a8323f")
    for x, d, y, r, w, deep in ((-63.6, 0, 369.5, 17.4, 19.8, 11), (-77.6, -8.6, 447, 10.8, 12.2, 7.5)):
        tube([(x, d, y + 1, r - 4, w - 4, -.15, 1), (x, d, y, r, w, -.15, 1), (x - deep * .15, d - .6, y + deep, r - .4, w - .4, -.15, 1), (x - deep * .15, d - .6, y + deep + .6, r - 5, w - 5, -.15, 1)], ink="e2a743")
    m.limb(flip([(-78.5, -9.5, 452, 7.6, 9, -.1, 1), (-80.5, -12, 462, 8.4, 13, 0, 1), (-82.5, -14, 474, 8, 15, 0, 1), (-83, -15, 482, 5.6, 13.4, 0, 1)], s), n=8, ink=SKIN, smooth=True)
    for j in range(4):
        k = (.92, 1, .96, .82)[j]
        path = [(-83, 476, 4.6), (-85.5, 476 + 13 * k, 4.6), (-84.5, 476 + 24 * k, 4.1), (-80.5, 476 + 32 * k, 2.8)]
        m.limb([(-s * x, -4 - j * 7.6, y, r, 4) for x, y, r in path], n=6, ink=SKIN, smooth=True)
    m.limb([(-s * x, *q) for x, *q in [(-77, -20, 463, 5.4, 5.4), (-72, -28, 472, 5.2, 5), (-72, -31, 482, 4.4, 4.2), (-74.5, -31, 489, 2.8, 2.8)]], n=6, ink=SKIN, smooth=True)
    m.palm = m.xyz(s * 81, -16, 482)
    return m


def sable_leg(s, side, body):
    m = Worn(K, "leg_" + side, (s * patterns[K].joints[3], 0, body.pivot.z), body)

    def tube(rows, key, vs, n=12, **kw):
        return m.wrapped(m.loft, [(y, w, f, b, s * cx) for y, w, f, b, cx in rows], key, vs, n, **kw)
    tube([(465, 21, 25, 25, 25), (490, 22.4, 27, 27, 27), (520, 21.4, 27.5, 23, 28.6), (545, 19.6, 27.5, 18, 29.4), (567, 17.8, 26.5, 15.6, 29.8), (585, 18.2, 21.5, 20, 30), (604, 18, 18.6, 25, 30)],
         "trousers", [0, .16, .38, .58, .74, .88, 1], power=.94, smooth=True)
    tube([(606, 20, 20, 26, 30), (624, 19, 16.5, 25.4, 30), (636, 18.6, 15, 25.6, 30), (642, 20.4, 26, 26.6, 30), (651, 23.6, 45, 28, 30.2), (662, 26.4, 56, 30, 30.4), (670, 28, 61.5, 31, 30.6),
          (670.6, 29.4, 64, 32.2, 30.6), (677, 29.6, 65, 32.4, 30.6)], "boot", [0, .22, .40, .50, .62, .74, .85, .87, 1], power=.84, cap="2c0e0c")
    m.cuff(s * 30, [(600, 18, 18.6, 25, 0, 4, -4), (590, 23, 23, 27.6, 0, 6, -4), (592, 27.4, 27.6, 31.6, 0, 6, -4), (609, 27, 27, 31, 3.4, 5, -5), (609.5, 20.6, 20, 26, 3, 5, -5)], "5a2c18")
    return m


def build_sable():
    body = sable_body()
    arms = [sable_arm(s, side, body) for s, side in SIDES]
    return [body, sable_head(body), *arms, *[sable_leg(s, side, body) for s, side in SIDES]]
