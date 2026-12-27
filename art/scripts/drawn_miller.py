"""Daria, the miller: red cap with a feather, one long braid over the shoulder, red cowl, blue dress.

Measured from art/specs/sheets/miller.png, painted by paint_miller.py. Units and axes are those of drawn_cast.py:
x from the spine (+ is the character's left), depth (negative is the front), y down the sheet.
"""
from math import cos, radians, sin, tau
from valley_mesh import V
from turn_models import SIDES
from turn_patterns import patterns
from drawn_cast import skull, eye, ear, flip, on_loft
from drawn_player import Worn, GOLD
from drawn_sheets import SHEETS
from drawn_paint import island_uv
from drawn_parts import Hair, belt, brows, gown, jewel, leg, open_hand, sleeve

K = "miller"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
HAIR_DARK = "7a4c1c"
RED_DARK = "6c1418"

# y, half width, front, back
GOWN = [(322, 20, 20, 18), (331, 34, 26, 24), (341, 47, 34, 30), (356, 49, 42, 35), (374, 49.5, 47, 36), (392, 48, 47.5, 34), (410, 45, 44, 31), (428, 41.5, 41, 28), (450, 43, 42.5, 30),
        (464, 53, 51, 39), (485, 61, 57, 48), (510, 68, 60, 55), (530, 74, 63, 60), (545, 78.5, 65, 64.5)]


def tail(m, path, tip, n=14):
    """Closed rings along the spine of a cap, like drawn_parts.bend(), but the tail can also swing to one side.
    path: x, depth, y, half width, half length, lean backwards, swing to the character's right (both in degrees)."""
    rings = []
    for x, d, y, a, b, lean, swing in path:
        c, u, g, h = cos(radians(lean)), sin(radians(lean)), cos(radians(swing)), sin(radians(swing))
        ring = []
        for i in range(n):
            p, q = a * sin(tau * i / n), b * cos(tau * i / n)
            ring.append(m.xyz(x + p * g + q * c * h, d + p * h - q * c * g, y - q * u))
        rings.append(ring)
    return rings + [[m.xyz(*tip).lerp(q, .02) for q in rings[-1]]]


def braid(m, body):
    """Overlapping turns of a plait. The last few turns follow the bodice as the spine bends."""
    path = [(-42, 33, 268), (-47, 16, 280), (-43, -8, 288), (-39, -31, 299),
            (-35, -47, 315), (-31, -56, 336), (-28, -57, 358), (-26, -55, 378), (-26, -54, 397)]
    path = [m.xyz(*p) for p in path]
    turns = 15

    def centre(t):
        u = t * (len(path) - 1) / turns
        i = min(len(path) - 2, max(0, int(u)))
        return path[i].lerp(path[i + 1], u - i)

    # Each turn comes up from the back, runs diagonally across the face and
    # disappears under its neighbour. Keep the sections normal to the braid
    # even on the stretch over the shoulder, where it is nearly horizontal.
    sections = [(-1.04, .16, -.22, .52, .39), (.04, .38, -.08, .65, .59),
                (.73, .32, .12, .67, .65), (1.38, -.16, .18, .54, .52), (1.98, -.44, -.08, .20, .23)]
    def turn(i):
        s = 1 if i % 2 else -1
        rings = []
        for step, x, d, w, h in sections:
            t = i + step
            if t > turns - 1:
                t = turns - 1 + (t - turns + 1) * .62
            along = (centre(t + .55) - centre(t - .55)).normalized()
            front = along.cross(V((1, 0, 0))).normalized()
            side = front.cross(along)
            r = (12.8 - 3 * t / turns) * min(1, max(.24, .62 + (turns - t) * .42))
            p = centre(t) + side * (s * r * x) + front * (r * d)
            rings.append([p + side * (r * w * sin(tau * j / 8)) + front * (r * h * cos(tau * j / 8)) for j in range(8)])
        return rings

    # Every third turn belongs to the same strand. Continue it around
    # the back, sharing the narrowest ring between successive turns.
    for piece, first, last in ((m, 0, 9), (body, 9, turns)):
        for start in range(first, first + 3):
            rings = turn(start)
            for i in range(start + 3, last, 3):
                rings.extend(turn(i)[1:])
            piece.ring0 = len(piece.verts)
            p = piece.rings3(rings, cap=HAIR_DARK)
            for _ in range(len(rings) // 4):
                piece.wrap(p, 8, "plait", [0, .22, .48, .76, 1])
                piece.ring0 += 32
                p += 32

    # One surface for the tie and tassel so they cannot slide apart as she runs.
    rows = [(-26, -54, 393, 6, 5), (-26, -54, 394, 9, 7.7), (-26, -54, 398, 8.5, 7.2),
            (-26, -54, 402, 9, 7.7), (-26, -54, 403, 6, 5), (-26, -53, 407, 8.6, 7.2),
            (-25, -50, 414, 6.7, 4.8), (-22, -46, 423, .7, .7)]
    body.ring0 = len(body.verts)
    p = body.limb(rows, n=10, cap=RED_DARK)
    body.wrap(p, 10, "trim", [0, .05, .46, .95, 1])
    body.ring0 += 40
    body.wrap(p + 40, 10, "hair", [.12, .33, .63, 1])


def head(body):
    rows = [(196, 45, 50, 46, 0), (204, 48.5, 53.6, 47.8, 0), (230, 54, 59, 50, 0), (246, 54, 59, 49, 0), (262, 52.5, 58.5, 45, 3), (276, 46.5, 57.5, 36, 8), (288, 35, 55, 23, 11),
            (298, 22, 51.5, 6, 12), (304, 9.5, 47, -12, 12)]
    m = skull(K, body, rows, [(252, 2.3, .4), (259, 3.6, 4.6), (265.5, 5.3, 9.2), (269.5, 4.8, 5), (272, 3.3, .2)],
              lambda i, y: y >= 204 and i <= 4 if y < 230 else i <= 5 if y < 262 else i <= 6 if y < 298 else True)
    m.__class__ = Worn
    eye(m, SHEETS[K]["lids"])
    first = len(m.polys)
    ear(m, 57, 4, 249, .97)
    m.tiles[first:] = ["plain"] * (len(m.polys) - first)

    brows(m, [(37, 233), (31, 228.2), (24, 226.8), (15, 228.5), (9.8, 231.7)],
          [(36.5, 234), (31, 231.1), (24, 231), (15.5, 232.6), (10.3, 234.2)], "89531d")

    # Hair parted in the middle, swept past the temples and rolled in at the nape.
    hair = Hair(m, [(186, 44, 48, 46), (198, 52, 55, 56), (212, 56, 60.5, 61), (230, 57.5, 63, 64), (250, 57, 62, 64), (268, 54, 59, 61), (284, 47, 55, 53), (298, 36, 49, 40)], HAIR_DARK)
    side = [(12, 210), (25, 217), (38, 227), (48, 242), (55, 260), (62, 277), (69, 283), (76, 266), (83, 240), (92, 234), (101, 242), (105, 266), (111, 283), (121, 295), (134, 286), (148, 298), (165, 290)]
    hair.shell([(-180, 298)] + [(-a, y) for a, y in side[::-1]] + [(0, 206)] + side + [(180, 298)], ridge=2.2)
    for s, _ in SIDES:
        m.lock([hair.at(s * 2, 193, -3), hair.at(s * 18, 206, 1), hair.at(s * 39, 222, 3.5), hair.at(s * 55, 254, 1.5)], 12, 6, dark="b9a080")
        m.lock([hair.at(s * 22, 194, -6), hair.at(s * 44, 214, 1.5), hair.at(s * 60, 244, 4.5), hair.at(s * 62, 283, 0)], 14, 6, dark="b9a080")
        m.lock([hair.at(s * 46, 200, -5), hair.at(s * 62, 220, 1), hair.at(s * 73, 246, 3), hair.at(s * 74, 277, .5)], 10, 5, dark="b9a080")

    # The hair of the nape is gathered to the right, where the braid starts, crosses the shoulder and lies on the dress.
    for a, y, b, y1, w in ((-207, 251, -169, 276, 11), (-177, 251, -148, 269, 11), (-140, 241, -128, 264, 10)):
        m.lock([hair.at(a, y, -8), hair.at((a + b) / 2, (y + y1) / 2 + 5, .4), hair.at(b, y1, 3),
                (-44, 34, 276), (-49, 18, 283)], w, 5, dark="b9a080", steps=6)
    m.lock([hair.at(106, 235, -7), hair.at(117, 256, 0), hair.at(135, 276, 2),
            hair.at(168, 283, 3), hair.at(-154, 282, 2), (-47, 26, 281)], 12, 5, dark="b9a080", steps=9)
    braid(m, body)

    m.hat = len(m.polys)
    # A soft cap, its tail folded over behind and swung to her right, so the point shows from the front too.
    rings = tail(m, [(0, 4, 219, 52, 60, 27, 0), (0, 4, 228, 59.5, 68, 27, 0), (0, 5, 227, 65, 74.5, 27, 0), (0, 9, 213, 68, 78, 27, 0), (0, 10.5, 209.5, 64.5, 74, 27, 0), (-1, 15, 197, 67.5, 75, 28, 0),
                     (-5, 23, 181, 63, 68, 32, 4), (-14, 34, 166, 53, 56, 40, 14), (-27, 47, 153, 42, 45, 53, 28), (-43, 60, 146, 33, 34, 72, 40), (-60, 72, 149, 25.5, 26, 94, 46), (-75, 82, 163, 18.5, 19, 118, 48),
                     (-86, 88, 183, 11.5, 11.5, 138, 48)], (-93, 91, 209))
    m.ring0 = len(m.verts)
    start = m.rings3(rings, cap=RED_DARK)
    m.wrap(start, 14, "hat", [1, 1, .99, .93, .90, .80, .66, .53, .42, .32, .23, .15, .07, 0])
    for i in range(start, start + 14):
        m.inks[i] = RED_DARK
    # The feather is tucked into the turned band. The two vanes have
    # different nicks and a common raised spine, painted on both faces.
    grid = []
    for t, left, right in ((0, 1.4, 1.4), (.14, 1.7, 1.7), (.24, 6, 8), (.39, 11, 12), (.43, 11, 6),
                           (.46, 11, 11), (.58, 12, 12), (.61, 6, 12), (.65, 11, 11), (.78, 9, 9),
                           (.81, 8, 4), (.84, 7, 7), (.94, 4, 4), (1, .5, .5)):
        cx, cd, cy = 62 + 42 * t ** 1.24, -10 + 20 * t, 218 - 78 * t
        grid.append([m.xyz(cx + u * .79, cd + u * .49 - (3 if u == 0 else 0), cy + u * .43 + abs(u) * .28)
                     for u in (-left, 0, right)])
    m.ring0 = len(m.verts)
    start = m.slab(grid, lambda q: q + V((0, 3.4, 0)))
    # Match the barbs across the edge even where the grid spacing changes.
    k = sum(len(f) for f in m.polys[:start])
    for i, face in enumerate(m.polys[start:]):
        if i < 4 * (len(grid) - 1):
            for j, vertex in enumerate(face):
                row, col = divmod((vertex - m.ring0) % (len(grid) * 3), 3)
                m.coords[k + j] = island_uv(K, "feather", col / 2, row / (len(grid) - 1))
        else:
            m.inks[start + i] = "c58732"
        k += len(face)
    return m


def kerchief(m):
    """Narrow over the shoulders, with a pointed bib and a fold crossing the front."""
    # Side height, half-width, front and back depths, drops, skew, texture row.
    rows = [(316, 17, 18, 19, 4, 2, 0, 0), (305, 23, 30, 27, 4, 2, 0, .05),
            (302, 26, 38, 31, 8, 2, 0, .14), (307, 28, 44, 34, 15, 6, 3, .26),
            (310, 26, 41, 32, 20, 10, 6, .36), (312, 27, 46, 36, 23, 13, 6, .44),
            (314, 28, 50, 39, 30, 22, 5, .60), (317, 27, 48, 38, 33, 28, 1, .70),
            (319, 28, 51, 41, 36, 30, 1, .76), (322, 30, 53, 42, 47, 44, 0, .92),
            (324, 29, 51, 40, 49, 46, 0, 1), (330, 23, 39, 30, 33, 32, 0, 1)]
    n = 20
    rings = []
    for y, w, f, b, df, db, skew, _ in rows:
        ring = []
        for i in range(n):
            u, v = sin(tau * i / n), cos(tau * i / n)
            drop = (df if v > 0 else db) * (.52 * abs(v) + .48 * (1 - abs(u)))
            depth = -f * v ** .87 if v > 0 else b * (-v) ** .75
            ring.append(m.xyz(w * u, depth, y + drop + skew * u * v * 2))
        rings.append(ring)
    m.ring0 = len(m.verts)
    m.wrap(m.rings3(rings, cap=RED_DARK), n, "scarf", [row[-1] for row in rows])


def body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    m.hem = SOLE - 557
    m.loft([(270, 17, 18, 17), (292, 18, 19, 20), (312, 20, 20, 24), (330, 24, 22, 26)], n=12, power=1, ink=SKIN)
    gown(m, GOWN, "gown", "1c2c50", "trim", high=12, n=24, pleat=(475, 7))
    d = belt(m, GOWN, 428, 450, wide=14)
    m.box(6, d - 5.5, 439, 5.2, 1.3, 1.8, GOLD)
    kerchief(m)
    m.box(0, -49.5, 373, 2.5, 3, 4.5, GOLD)
    jewel(m, 0, -on_loft(GOWN, .9, 0, 384, False), 384, 7.8, 9.8, ["328bd2", "48b5eb", "2064a4", "193870", "358bd1", "b5f4ff", "76d6fa"], n=6)
    return m


def arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 53, 0, SOLE - 342), body)
    sleeve(m, s, [(-44, 0, 327, 8, 12, -.55, .83), (-50, 0, 332, 16, 21, -.42, .91),
                   (-55, 0, 338, 20, 24, -.32, .95), (-62, 0, 347, 21, 25, -.22, 1),
                   (-64, 0, 359, 20, 24, -.15, 1), (-66, 0, 370, 16.5, 19.5, -.15, 1)],
           "sleeve", [0, .13, .29, .52, .79, 1], cap="b9b2a6")
    sleeve(m, s, [(-66, 0, 369, 15, 17.5, -.15, 1), (-66, 0, 368, 19, 21.5, -.15, 1),
                   (-67.5, 0, 378, 18.5, 21, -.15, 1), (-67.5, 0, 378.6, 13, 15, -.15, 1)], "trim", [0, 0, 1, 1], cap=RED_DARK)
    m.limb(flip([(-67, 0, 372, 12.6, 14.4, -.15, 1), (-70, -1, 396, 12.8, 14.2, -.18, 1), (-73, -4, 418, 11.6, 13, -.18, 1), (-76, -7, 438, 9.4, 10.8, -.18, 1), (-78.5, -9.5, 456, 8, 9.6, -.1, 1)], s),
           n=8, ink=SKIN)
    first = len(m.polys)
    open_hand(m, s, 78.5, -9.5, 453)
    m.tiles[first:] = ["plain"] * (len(m.polys) - first)     # hard planes on the hand, like the forearm
    return m


def build():
    b = body()
    legs = [leg(Worn(K, "leg_" + side, (s * patterns[K].joints[3], 0, b.pivot.z), b), s, 29.5, 470, 588, SOLE, wide=.95, thigh=.70) for s, side in SIDES]
    return [b, head(b), *[arm(s, side, b) for s, side in SIDES], *legs]
