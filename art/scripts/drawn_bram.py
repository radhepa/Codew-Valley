"""Bram, the innkeeper: bald crown, big beard, bare arms under a leather apron.

Measured from art/specs/sheets/innkeeper.png, painted by drawn_paint.py.
Units and axes are those of drawn_cast.py.
"""
from math import sin, cos, pi, radians
from valley_mesh import V
from turn_models import SIDES
from turn_patterns import patterns
from drawn_cast import skull, eye, ear, on_loft, flip
from drawn_player import Worn, GOLD, GOLD_DARK
from drawn_sheets import SHEETS

K = "innkeeper"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
HAIR = "4a1c10"
POWER = .86


def arc(rows, a, y, lift=0, power=POWER):
    """A point on a loft at a bearing from the front, in degrees."""
    j = next((q for q in range(len(rows) - 2) if rows[q + 1][0] >= y), len(rows) - 2)
    t = max(0, min(1, (y - rows[j][0]) / (rows[j + 1][0] - rows[j][0])))
    w, f, b = (u + (v - u) * t + lift for u, v in zip(rows[j][1:4], rows[j + 1][1:4]))
    u, c = sin(radians(a)), cos(radians(a))
    return w * abs(u) ** power * (1 if u > 0 else -1), -(f if c > 0 else b) * abs(c) ** power * (1 if c > 0 else -1), y


def bram_head(body):
    rows = [(143, 20, 30, 34, 0), (149, 39, 46, 47, 0), (158, 52, 59, 58, 0), (172, 63, 67, 67, 0), (190, 68.5, 73, 70, 0), (206, 69.5, 74.5, 72, 0),
            (222, 69, 74.5, 72, 0), (240, 67, 73, 66, 2), (256, 62, 72, 54, 4), (274, 50, 69, 38, 6), (288, 30, 61, 20, 8), (294, 12, 54, 5, 8)]
    m = skull(K, body, rows, [(213, 4, .4), (221, 7, 5), (230, 11.5, 14), (236.5, 13, 18), (242.5, 9, 1)], lambda i, y: True)
    m.__class__ = Worn
    m.inks[(len(rows) - 1) * 18] = SKIN     # the bald crown
    eye(m, SHEETS[K]["lids"])
    ear(m, 73.5, 12, 230, 1.28)

    # Heavy brows stand off the forehead.
    for s, _ in SIDES:
        top = [(-46, 200.5), (-38, 196.5), (-28, 194.5), (-19, 196), (-11.5, 202)]
        low = [(-44.5, 204), (-38, 203), (-28, 203), (-20, 205.5), (-12, 209)]
        grid = [[m.xyz(-s * x, m.surface(x, y) - d, y) for x, y in line] for line, d in ((top, 1.4), (low, 3))]
        m.slab(grid, lambda q: q + V((0, 3, 0)), HAIR)

    # Hair survives as a ring from the temples round the nape.
    ring = [(150, 40, 44, 46), (168, 62, 66, 64), (190, 69, 74, 72), (222, 69, 74, 73), (240, 67, 73, 66), (256, 60, 70, 55), (272, 46, 60, 40)]
    edge = [(76, 184, 212), (90, 171, 216), (101, 171, 222), (112, 175, 250), (124, 181, 259), (137, 187, 264), (151, 193, 268), (166, 198, 270), (180, 200, 271)]
    edge = edge + [(360 - a, y0, y1) for a, y0, y1 in edge[-2::-1]]
    grid = []
    for t, lift in ((0, .5), (.14, 6), (.4, 9), (.7, 8.5), (.9, 5), (1, 1)):
        grid.append([m.xyz(*arc(ring, a, y0 + (y1 - y0) * t, lift * min(1, .35 + .3 * min(i, len(edge) - 1 - i)) + (1.8 if i % 2 else 0), .95)) for i, (a, y0, y1) in enumerate(edge)])
    m.ring0 = len(m.verts)
    start = m.slab(grid, lambda q: V((q.x * .94, q.y * .94, q.z)), back="2c0f0a", smooth=True)
    m.sheet(start, 6, len(edge), "hair", edge="2c0f0a")

    # Beard: one mass from the sideburns to the chin, cut into chunky locks along the bottom.
    mass = [(206, 70, 74, 60), (222, 73, 75, 60), (238, 75, 76, 60), (256, 74, 77, 58), (272, 69, 79, 54), (286, 59, 79, 44), (297, 45, 72, 32), (306, 30, 60, 18)]
    line = [(96, 206, 272), (85, 206, 280), (75, 207, 286), (66, 222, 290), (57, 240, 294), (48, 252, 297), (39, 258, 299), (29, 263, 301), (19, 266, 302), (9, 266.5, 303), (0, 266, 303)]
    line = [(-a, y0, y1) for a, y0, y1 in line[:-1]] + line[::-1]
    grid = []
    for t, lift in ((0, -1), (.12, 2), (.38, 4), (.66, 4), (.88, 1.5), (1, -4)):
        row = []
        for i, (a, y0, y1) in enumerate(line):
            tuft = i % 2 and abs(a) < 70      # the sideburns lie flat
            row.append(m.xyz(*arc(mass, a, y0 + (y1 + (4 if tuft else -2) - y0) * t, lift * min(1, max(.35, (104 - abs(a)) / 36)) + (2.4 if tuft else 0) * (t > .1), .95)))
        grid.append(row)
    grid.append([V((q.x * .6, q.y * .62, q.z + 12)) for q in grid[-1]])      # tucked under the chin
    m.ring0 = len(m.verts)
    start = m.slab(grid, lambda q: V((q.x * .93, q.y * .93, q.z + 1)), back="2c0f0a", smooth=True)
    m.sheet(start, 7, len(line), "beard", edge="2c0f0a")

    # Moustache: two full wings that hang from the nose and flick out at the tips.
    for s, _ in SIDES:
        path = [(-3, 246, 7.5, 7), (12, 243.5, 9.5, 9), (25, 247, 9, 9), (38, 253.5, 7, 7.5), (48, 259, 4.4, 5), (56, 258, 1.4, 2)]
        rows = [(s * x, m.surface(x, y) - 4 - (2 if 5 < x < 40 else 0), y, r, w) for x, y, r, w in path]
        m.wrapped(m.limb, rows, "beard", [0, .2, .42, .64, .84, 1], 8, smooth=True)
    return m


TORSO = [(254, 33, 24, 40), (268, 36, 27, 44), (288, 38, 30, 48), (298, 48, 33, 53), (306, 65, 38, 60), (316, 75, 47, 66), (335, 83.5, 63, 72), (352, 87, 72, 73),
         (378, 86, 77, 69), (400, 82, 76, 63), (420, 79, 73.5, 58), (436, 79, 72, 57)]
APRON = [(334, 84, 63.5, 72), (430, 82, 75, 60), (455, 85.5, 75, 60), (478, 88, 75, 60), (500, 91, 76, 60)]


def crest(x, d):
    """Height of the shoulder over a point: the first ring of the torso that reaches it."""
    y = TORSO[0][0]
    while y < 330:
        j = next(q for q in range(len(TORSO) - 1) if TORSO[q + 1][0] >= y)
        t = (y - TORSO[j][0]) / (TORSO[j + 1][0] - TORSO[j][0])
        w, f, b = (u + (v - u) * t for u, v in zip(TORSO[j][1:4], TORSO[j + 1][1:4]))
        if (abs(x) / w) ** (2 / POWER) + (abs(d) / (f if d < 0 else b)) ** (2 / POWER) <= 1:
            break
        y += .5
    return y


def bram_body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    m.hem = SOLE - 500
    m.wrapped(m.loft, TORSO, "torso", [max(0, y - 268) / 168 for y, *_ in TORSO], 16, power=POWER, smooth=True, cap=SKIN)
    # Seat of the trousers.
    seat = len(m.verts)
    m.wrapped(m.loft, [(430, 77, 66, 59), (446, 76, 60, 62), (464, 74, 56, 62), (480, 66, 50, 55), (494, 52, 42, 44), (501, 40, 34, 36)], "trousers", [0, .1, .2, .3, .4, .45], 16,
              power=.9, smooth=True, cap="2a1216")
    m.seat = range(seat, len(m.verts))

    def panel(rows, levels, angles, vs, lift, key="apron"):
        grid = [[m.xyz(*arc(rows, a, y, lift)) for a in angles] for y in levels]
        m.ring0 = len(m.verts)
        start = m.slab(grid, lambda q: V((q.x * .955, q.y * .955, q.z)), back="5c1412", smooth=True)
        m.sheet(start, len(levels), len(angles), key, (0, vs[0], 1, vs[1]), edge="6d1916")
    bib = [-67.5, -45, -22.5, 0, 22.5, 45, 67.5]
    panel(TORSO, (337, 352, 378, 400, 421), bib, (0, .5), 3.2)
    panel(APRON, (430, 455, 478, 489, 500), [-86, *bib, 86], (.52, 1), 0)

    # Straps run from the bib over the shoulders and down the bare back.
    for s, _ in SIDES:
        path = [(50, 356, 0), (50.5, 340, 0), (50.5, 325, 0), (50, 314, 0), (49.5, None, -22), (49, None, -11), (49, None, 0), (48.5, None, 14), (48.5, None, 28), (48, None, 42), (47.5, 319, 1), (46.5, 330, 1), (44.5, 350, 1), (41, 376, 1), (37.5, 400, 1), (35, 420, 1)]
        grid = []
        for x, y, place in path:
            row = []
            for k in (-6, 6):
                over = y
                if y is not None:
                    d = (1 if place else -1) * (on_loft(TORSO, POWER, x + k, y, bool(place)) + (4.6 if not place and y > 334 else 2.6))
                else:
                    d, over = place, crest(x + k, place) - 3.6
                row.append(m.xyz(s * (x + k), d, over))
            grid.append(row)
        m.ring0 = len(m.verts)
        start = m.slab(grid, lambda q, s=s: q + (V((s * 30, 0, SOLE - 372)) - q).normalized() * 4, "ffffff", back="6d1916")
        m.sheet(start, len(path), 2, "strap", edge="7d1f1a")
        m.box(s * 50, -on_loft(TORSO, POWER, 50, 350, False) - 8, 350, 6, 2.4, 6, GOLD)
        m.box(s * 50, -on_loft(TORSO, POWER, 50, 350, False) - 10.4, 350, 2, 1.2, 2, GOLD_DARK)

    m.wrapped(m.loft, [(416, 80, 72, 58), (416.5, 88.5, 80.5, 67), (440, 89.5, 80.5, 67), (440.5, 80, 72, 58)], "belt", [0, .05, .95, 1], 16, power=POWER, cap="4a2012")
    m.box(-4, -82.5, 428.5, 17, 3.4, 13.6, GOLD)
    m.box(-4, -85.4, 428.5, 10.4, 1.6, 7.6, "5a2617")
    m.box(-4, -86.4, 428.5, 2.2, 1.8, 9.6, GOLD_DARK)

    # The towel is folded over the belt and hangs to the hem.
    grid = []
    for y, x, w in [(412, 50, 15), (424, 50, 16), (441, 51, 16.5), (458, 51.5, 15), (476, 51, 15.6), (491, 50, 16.4)]:
        grid.append([m.xyz(x + i * w, -on_loft(APRON, POWER, x + i * w, max(431, y), False) - (9.5 if y < 445 else 5) - (2.4 if abs(i) < .5 else 0), y + (2.5 * i if y > 485 else 0)) for i in (-1, -.34, .34, 1)])
    m.ring0 = len(m.verts)
    m.sheet(m.slab(grid, lambda q: q + V((0, 4.4, 0)), back="b9a98a", smooth=True), 6, 4, "towel", edge="cdbd9c")
    m.box(49, -68, 424, 21, 6, 9.5, "ffffff", "towel")
    return m


def bram_arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 84, 0, SOLE - 318), body)
    N = 10

    def tube(rows, key, vs, **kw):
        return m.wrapped(m.limb, flip(rows, s), key, vs, N, front=N * .25 - .5, **kw)
    # Boulder shoulder, biceps and forearm in one form.
    tube([(-60, 0, 303, 11, 22, -.95, .3), (-78, 0, 301.5, 23, 30, -.75, .66), (-93, 0, 313, 29.5, 34, -.45, .9), (-100, 0, 331, 29.5, 34, -.25, .97),
          (-104, 0, 348, 25, 29.5, -.2, 1), (-108, 0, 364, 28, 31.5, -.2, 1), (-112, -1, 380, 23.5, 27, -.2, 1), (-116, -3, 392, 22, 24.5, -.2, 1), (-119, -4, 404, 23, 25.5, -.2, 1)],
         "arm", [0, .1, .24, .40, .54, .68, .82, .92, 1], smooth=True, cap=SKIN)
    tube([(-118, -3.5, 398, 21, 23, -.2, 1), (-118, -3.5, 396, 28, 31, -.2, 1), (-120, -4.5, 408, 28.4, 31.4, -.2, 1), (-126, -8, 434, 22.6, 26, -.2, 1), (-128, -9, 445, 23, 26.5, -.15, 1),
          (-128, -9, 443, 16, 18, -.15, 1)], "bracer", [0, .04, .30, .82, 1, 1], cap="3c1710")
    m.limb(flip([(-126, -9, 438, 15.5, 18, -.1, 1), (-129, -11, 453, 17.5, 24, 0, 1), (-130.5, -13, 469, 15.5, 25.5, 0, 1), (-129, -13, 479, 10, 21, 0, 1)], s), n=8, ink=SKIN, smooth=True)
    # Big half-closed fist.
    for j in range(4):
        path = [(-137, 466, 8.2), (-136, 481, 8.6), (-125, 488, 8.2), (-114.5, 481, 7.4), (-117, 472, 5.6)]
        m.limb([(-s * x, 5.5 - j * 12.6, y, r, 6.5) for x, y, r in path], n=6, ink=SKIN, smooth=True)
    m.limb([(-s * x, *q) for x, *q in [(-118, -25, 447, 9, 9), (-108, -34, 456, 9.6, 9), (-107, -36, 468, 9, 8.4), (-113, -35, 475, 6, 6)]], n=6, ink=SKIN, smooth=True)
    m.palm = m.xyz(s * 124, -14, 474)
    return m


def bram_leg(s, side, body):
    m = Worn(K, "leg_" + side, (s * patterns[K].joints[3], 0, body.pivot.z), body)

    def tube(rows, key, vs, n=12, **kw):
        return m.wrapped(m.loft, [(y, w, f, b, s * cx) for y, w, f, b, cx in rows], key, vs, n, **kw)
    tube([(455, 27, 30, 37, 34), (480, 27, 31, 38, 35.5), (506, 24.5, 30, 36, 36), (530, 24, 30, 33.5, 36), (545, 23.4, 31, 29.5, 36), (557, 21.8, 27.5, 29, 36), (576, 21.6, 23.5, 35, 36.4),
          (596, 22, 22, 36, 36.6)], "trousers", [.1, .28, .46, .62, .72, .80, .92, 1], power=.94, smooth=True)
    tube([(598, 23, 20.5, 38, 36.6), (614, 23.4, 18.6, 38.6, 36.8), (630, 22.4, 17.4, 39.4, 37), (637, 24.4, 31, 41, 37.2), (647, 28.4, 55, 43, 37.6), (658, 31, 62.5, 43.8, 38), (667.5, 32, 65, 44.4, 38),
          (668, 33.6, 67.4, 45.8, 38), (677, 33.8, 68.4, 46, 38)], "boot", [0, .18, .40, .52, .62, .74, .85, .87, 1], power=.84, cap="2c0e0c")
    m.cuff(s * 36.6, [(592, 22, 21, 36, 0, 3, -5), (582, 27, 25, 41, 0, 5, -4), (584, 31.4, 29, 45.4, 0, 5, -4), (603, 31, 29, 45, 4, 4, -5), (603.5, 24, 21, 39, 3, 4, -5)], "5a2c18")
    return m


def build_bram():
    body = bram_body()
    arms = [bram_arm(s, side, body) for s, side in SIDES]
    return [body, bram_head(body), *arms, *[bram_leg(s, side, body) for s, side in SIDES]]
