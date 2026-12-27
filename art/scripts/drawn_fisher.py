"""Marlo, the fisher: plaited straw hat, long black hair, navy shirt under a teal vest, rod and tackle box.

Measured from art/specs/sheets/fisher.png, painted by paint_fisher.py. Units and axes are those of drawn_cast.py:
x from the spine (+ is the character's left), depth (negative is the front), y down the sheet.
"""
from math import cos, hypot, sin, tau
from valley_mesh import V, tr
from turn_models import SIDES
from turn_patterns import patterns
from drawn_cast import skull, eye, ear, on_loft
from drawn_paint import island_uv
from drawn_player import Worn
from drawn_sheets import SHEETS
from drawn_parts import Hair, belt, bend, brows, cowl, gown, leg, panel, sash, sleeve

K = "fisher"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
HAIR_DARK = "120c16"
BRASS, BRASS_DARK = "eaa838", "9a5f20"
# The rig's palm pivots stay fixed. Offset the hands and their
# handles slightly outwards so the two loads clear the skirt as the arms swing.
ROD_ANGLE = (29, -16, 0)
ROD_GRIP = V((-8.5, -4, 0))
BOX_GRIP = V((4, 8.5, 0))

# y, half width, front, back
GOWN = [(336, 26, 24, 26), (346, 44, 32, 35), (356, 57, 40, 42), (370, 63, 47, 46), (388, 63.5, 51, 46), (408, 61.5, 50, 44), (428, 58.5, 47.5, 41), (443, 56.5, 45.5, 39), (465, 57, 46, 40),
        (482, 61, 49.5, 45), (502, 65.5, 53, 50), (521, 69.5, 56, 54)]


def head(body):
    rows = [(214, 46, 52, 46, 0), (230, 52, 58, 50, 0), (246, 54, 62, 52, 0), (262, 54.5, 63.5, 53, 0), (276, 54, 63, 52, 1), (290, 51.5, 62.5, 48, 4), (302, 45, 62, 40, 8), (312, 34.5, 60, 25, 11),
            (319.5, 22.5, 56.5, 8, 13), (324.5, 10, 52, -12, 13)]
    m = skull(K, body, rows, [(268, 3.3, .4), (277, 5, 5), (284.5, 7, 11.5), (288, 6.2, 7), (291, 4, .2)],
              lambda i, y: y >= 230 and i <= 4 if y < 246 else i <= 6 if y < 319 else True)
    m.__class__ = Worn
    eye(m, SHEETS[K]["lids"])
    first, root = len(m.polys), len(m.verts)
    ear(m, 57.5, 1.5, 268, 1.08, tilt=.28)
    # Bury the back of the lobe in the cheek, without flattening its rolled rim.
    for side in (root, root + 36):
        for q in m.verts[side:side + 9]:
            q.x *= .92
    m.tiles[first:] = ["plain"] * (len(m.polys) - first)
    brows(m, [(41, 253), (34, 248.5), (26, 247), (16, 248), (9, 250)], [(40.4, 254.4), (34, 252), (26, 251.3), (17, 252.6), (9.5, 254)], "211320", out=(1.6, 2.7))

    # Long straight hair to the shoulder blades, with a lock before each ear and an uneven fringe.
    hair = Hair(m, [(203, 48, 54, 52), (220, 56, 64, 62), (240, 58.5, 66.5, 66), (265, 59, 65.5, 68), (290, 61, 61, 70), (315, 62.5, 55, 70), (340, 62, 50, 68), (364, 58, 46, 62)], HAIR_DARK)
    side = [(9, 239), (17, 246), (26, 238), (35, 248), (43, 244), (50, 262), (57, 310), (64, 328), (72, 310), (80, 258), (86, 252), (94, 252), (102, 256), (105, 306), (114, 338), (131, 331),
            (143, 355), (156, 339), (168, 360)]
    hair.shell([(-180, 346)] + [(-a, y) for a, y in side[::-1]] + [(0, 233)] + side + [(180, 346)], ridge=3, levels=(0, .12, .28, .46, .66, .84, 1))
    # Loose locks over the mass: they give the fringe and the fall behind their relief.
    for a0, a1, a2, y2, w in [(0, 14, 24, 246, 12), (-7, -19, -30, 244, 12), (20, 33, 42, 257, 10), (-26, -36, -45, 254, 11)]:
        m.lock([hair.at(a0, 208, -4), hair.at((a0 + a1) / 2, 222, 1), hair.at(a1, 235, 4), hair.at(a2, y2, 3)], w, 6, dark="8a8098")
    for a, end, y1, w in [(180, 175, 368, 22), (153, 149, 359, 19), (-152, -156, 361, 19), (126, 119, 347, 17), (-126, -122, 350, 17)]:
        m.lock([hair.at(a, 226, -4), hair.at(a, 262, 2), hair.at(a + 2, 311, 3), hair.at(end, y1, .5)], w, 9, dark="94839c")

    m.hat = len(m.polys)
    straw_hat(m)
    return m


def straw_hat(m):
    """A wide cone of flat planes, in rings that lie over one another. Each plane is a wedge of plaited straw, cut flat from the island,
    so the pixels are as large at the peak as at the brim, and the plait turns at every edge."""
    n, wide = 14, 128
    path = [(0, 0, 214, 60, 66, 7), (0, -7, 241, 124, 121, 7), (0, -8, 237, 128, 125, 7), (0, -7, 230, 122, 119, 7)]
    for a, y in ((99, 217), (76, 203), (54, 190), (33, 177)):
        path += [(0, -7 * a / 128, y - 1.5, a + 1.5, a - 1, 6), (0, -7 * a / 128, y - 3.5, a - 2, a - 4, 6)]
    path += [(0, 0, 163, 11, 11, 2), (0, 0, 157, 3, 3, 0)]
    first = len(m.verts)
    start = m.rings3(bend(m, path, n), cap="8a5c2c")
    k = sum(len(f) for f in m.polys[:start])
    down = [.42, .93, 1, .93] + [.92 * r[3] / 122 for r in path[4:]]      # rows of the island; the last few are the bound rim
    for j in range(len(path) - 1):
        for i in range(n):
            f = m.polys[start + j * n + i]
            for q in f:
                r, c = divmod(q - first, n)
                side = 1 if c != i else -1
                m.coords[k] = island_uv(K, "hat", ((i * 3 % 4) + .5 + side * .43 * path[r][3] / wide) / 4, down[r])
                k += 1
            if j == 0:
                m.inks[start + i] = "8c8074"      # the shaded underside
            elif i % 2:
                m.inks[start + j * n + i] = "efe9e0"      # neighbouring planes catch the light differently


def body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    m.hem = SOLE - 532
    m.loft([(290, 20, 22, 20), (310, 22, 24, 24), (330, 24, 24, 27), (344, 28, 25, 28)], n=12, power=1, ink=SKIN)
    gown(m, GOWN, "gown", "16263a", "trim", high=11, n=20, pleat=(466, 5))
    # The vest is a panel of its own, bound with straw-coloured braid.
    line = [-74, -58, -38, -19, 0, 19, 38, 58, 74]
    drop = [0, 2, 5, 8, 10, 8, 5, 2, 0]
    start = panel(m, GOWN, [[(a, 357 + d) for a, d in zip(line, drop)]] + [[(a, y) for a in line] for y in (378, 396, 416, 436, 446)], "vest", edge="dcb878", back="1d5a60")
    rows, cols = 6, len(line)
    for i in range(start + 2 * rows * (cols - 1), len(m.polys)):     # only the neckline is bound, not the sides
        m.inks[i] = "1d5a60"
    for r in range(2, rows):        # the belt gathers the vest into folds
        for c in range(1, cols - 1):
            q = m.verts[m.ring0 + r * cols + c]
            k = 1 + (-.75 if c % 2 else .4) * (r - 1) / hypot(q.x, q.y)
            q.x, q.y = q.x * k, q.y * k
    belt(m, GOWN, 443, 465, wide=15, out=7, metal=BRASS, metal_dark=BRASS_DARK)
    over = [(y, w + 3, f + 3, b, ) for y, w, f, b in GOWN]
    # The strap comes out from under the scarf and ends under the belt.
    sash(m, over, [(27, 342), (28, 352), (27, 358), (25, 365), (20, 376), (12, 391), (1, 409), (-11, 427), (-23, 451)],
         [(27, 342), (28, 351), (26.4, 356.5), (23.5, 364), (16, 379), (5, 396), (-9, 414), (-21, 432), (-31, 451)], half=7.4)
    strap_buckle(m, over, (-5, 418), (-.55, .83))
    fish_clasp(m)
    cowl(m, 316, k=.86, wide=.95, high=.72, front=16, back=8, cap="14304a")
    return m


def fish_clasp(m):
    """A little hammered brass fish pinning the strap on the back."""
    def plate(points, x, y):
        # The back curves away beneath the tail. Lay the plate along the surface.
        def at(a, b, lift):
            return m.xyz(a, on_loft(GOWN, .9, a, b, True, 20) + lift, b)
        rim = [m.vertex(at(a, b, 3.3)) for a, b in points]
        high = m.vertex(at(x, y, 6))
        low = m.vertex(at(x, y, 1))
        start = len(m.polys)
        for a, b in zip(rim, rim[1:] + rim[:1]):
            light = SOLE - (m.verts[a].z + m.verts[b].z) * .5 < y
            m.facet((a, b, high), "ffcf68" if light else BRASS)
            m.facet((b, a, low), BRASS_DARK)
        m.outward(start)
    plate([(-8, 396), (0, 390), (8, 390), (16, 397), (8, 403), (1, 403)], 4, 396)
    plate([(-6, 396), (-16, 390), (-14, 397), (-16, 403)], -11, 397)
    m.gem((9, 49, SOLE - 396), (1.5, 1.1, 1.5), "542916", n=4)


def strap_buckle(m, rows, at, along):
    """A small buckle lying square on the strap. along: direction of the strap in the drawing."""
    def ring(k, w, out):
        pts = []
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            x, y = (at[i] + along[i] * a * 7 * k + (along[1], -along[0])[i] * b * w for i in (0, 1))
            pts.append(m.xyz(x, -on_loft(rows, .9, x, y, False) - 2.4 - out, y))
        return pts
    m.rings3([ring(1, 9.4, -2), ring(1, 9.4, 1.8), ring(.86, 8.4, 2.6)], BRASS)
    m.rings3([ring(.5, 5.4, 1), ring(.5, 5.4, 3)], "5a2617")
    m.rings3([ring(.14, 7, 2), ring(.14, 7, 4)], BRASS_DARK)


def arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 60, 0, SOLE - 360), body)
    sleeve(m, s, [(-50, 0, 345, 10, 15, -.95, .3), (-61, 0, 346, 19, 24, -.75, .66), (-70, 0, 357, 24.5, 28, -.4, .92), (-75, 0, 375, 25, 28.5, -.1, 1), (-77.5, 0, 392, 22.5, 26, 0, 1),
                  (-79, -1, 408, 19.5, 22.5, 0, 1), (-81, -2, 426, 17, 19.5, 0, 1)], "sleeve", [0, .1, .28, .5, .7, .86, 1], cap="16263a")
    sleeve(m, s, [(-77.8, 0, 396, 21, 24, 0, 1), (-77.9, 0, 395, 25.6, 29, 0, 1), (-79.2, -.5, 406, 24.6, 28, 0, 1), (-79.2, -.5, 407, 18, 21, 0, 1)], "trim", [0, 0, 1, 1])
    sleeve(m, s, [(-81, -2, 421, 15, 17, -.05, 1), (-81, -2, 419, 21.6, 24, -.05, 1), (-82.6, -3, 429, 22, 24.4, -.05, 1), (-85, -5, 448, 18.6, 21.4, -.05, 1), (-87, -7.5, 466, 16.4, 19.4, -.05, 1),
                  (-87, -7.5, 467, 11, 13, -.05, 1)], "bracer", [0, .04, .2, .6, 1, 1], cap="3c1710")
    m.palm = m.xyz(s * 84, -17.5, 492)
    if side == "r":
        rod_hand(m)
    else:
        box_hand(m)
    return m


def rod_hand(m):
    """The index finger is nearest the reel. Stack the fingers along the sloping cane."""
    g = tr(m.palm + ROD_GRIP, ROD_ANGLE)
    angles = [tau * i / 8 for i in range(8)]
    wrist = [m.xyz(-87 + 10.8 * cos(a), -8 + 12.8 * sin(a), 461) for a in angles]
    heel = [m.xyz(-92 + 12.4 * cos(a), -14 + 10 * sin(a), 470 - 2 * cos(a) - 2 * sin(a)) for a in angles]
    rings = [[g((x + w * cos(a), d + r * sin(a), z)) for a in angles]
             for x, d, z, w, r in [(0, 14.8, 10, 14.5, 8.9), (-1, 13.5, 1, 15, 7.8), (-2, 11, -10, 13, 6), (-2, 10, -17, 9, 4)]]
    m.rings3([wrist, heel, *rings], SKIN)
    # Curl from the back of the hand around the shaft. Each tip tucks beneath the thumb.
    for z, size in ((13, 1), (4, 1), (-5, .96), (-13.5, .87)):
        arc = [(-8, 11), (-11, 3), (-9.5, -6), (-2, -10.5), (6.5, -8), (10, -1.5 - 16 * (1 - size))]
        m.tube([(x, d, z, 5.25 * size, 5.4 * size) for x, d in arc], SKIN, n=6, axis=(0, 0, 1), T=g)
    m.tube([(7, 13, 11, 7), (12, 5, 14, 6.8), (13.5, -5, 13, 6), (9, -13, 9, 5.5), (0, -15, 5, 4.3)], SKIN, n=6, T=g)


def box_hand(m):
    """Hook the fingers under the transverse handle between its two posts."""
    grip = m.palm + BOX_GRIP
    m.limb([(87, -8, 462, 10, 12), (90, -9, 474, 10, 16), (92, -9, 483, 10, 18), (96, -9, 491, 5.5, 16)], ink=SKIN)
    for d, k in ((-22.5, 1), (-13.5, 1), (-4.5, .96), (4.5, .87)):
        arc = [(9, -10), (10, 0), (5, 8), (-5, 8), (-9, 1), (-7, -5)]
        m.limb([(grip.x + x, d, SOLE - grip.z + y, 5.4 * k, 4.8 * k) for x, y in arc], n=6, ink=SKIN)
    m.limb([(88, -20, 474, 7, 7), (82, -25, 481, 6.8, 6), (78, -26, 489, 6, 5.8), (78, -22, 495, 4.6, 4.6)], n=6, ink=SKIN)


def chest(m, T, low, high, half, top=None):
    """A wooden box from z = low to high, painted with planks. half: x, y; top: the same at its upper edge, for a lid."""
    top = top or half
    q = [m.vertex(T((s * a, t * b, z))) for z, (a, b) in ((low, half), (high, top)) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    px = lambda v: v * 3.06 / 6.6       # sheet units to painted pixels
    for ids, w, h in (((1, 2, 6, 5), half[1], high - low), ((3, 0, 4, 7), half[1], high - low), ((0, 1, 5, 4), half[0], high - low), ((2, 3, 7, 6), half[0], high - low),
                      ((4, 5, 6, 7), top[0], 2 * top[1]), ((3, 2, 1, 0), half[0], 2 * half[1])):
        u, v = px(2 * w) / 78, px(h) / 38
        if h > high - low:      # planks run along the lid
            m.facet([q[i] for i in ids], uv=[island_uv(K, "wood", *c) for c in ((0, 0), (0, px(2 * w) / 38), (px(h) / 78, px(2 * w) / 38), (px(h) / 78, 0))])
        else:
            m.facet([q[i] for i in ids], uv=[island_uv(K, "wood", *c) for c in ((0, v), (u, v), (u, 0), (0, 0))])


def tackle_box(hand):
    m = Worn(K, "tackle_box", hand.palm, hand)
    g = tr(hand.palm + BOX_GRIP + V((8, 0, -56)))
    chest(m, g, -27, 10, (20, 40))
    chest(m, g, 11.5, 20, (21.4, 41.4))
    chest(m, g, 20, 27, (21.4, 41.4), (15, 35))
    chest(m, g, 9, 12, (18.6, 38.6))
    for t in (-1, 1):
        m.block((-8, t * 27, 38), (2.8, 2.8, 13), BRASS_DARK, "plain", T=g)
        m.block((-8, t * 27, 28), (5.4, 5.4, 2), BRASS, "plain", T=g)
    m.tube([(-8, -29, 50, 3.5), (-8, -20, 56, 4.2), (-8, 20, 56, 4.2), (-8, 29, 50, 3.5)], "7a3c1c", n=6, T=g)
    for s in (-1, 1):
        for t in (-1, 1):
            m.block((s * 17.4, t * 37.4, -23.5), (4.4, 4.4, 5), BRASS, "plain", T=g)
            m.block((s * 18.6, t * 38.6, 16), (4.4, 4.4, 5), BRASS, "plain", T=g)
        m.block((s * 20.8, 0, 7), (2.4, 7, 9), BRASS, "plain", T=g)
        m.block((s * 23.2, 0, 4), (.8, 2, 3), "4a2412", "plain", T=g)
    return m


def rod(hand):
    """A bamboo rod with a reel; the line runs through three eyes to a float and a hook."""
    m = Worn(K, "rod", hand.palm, hand)
    grip_frame = tr(hand.palm + ROD_GRIP, ROD_ANGLE)
    # The cane seats at a slight outward angle in the ferrule, clear of the hat.
    socket = tr((0, 0, 62), (0, -14, 0))

    def g(p):
        x, y, z = p
        return grip_frame(socket((x, y, z - 62)) if z > 62 else p)

    line = [(-50, 0, 6), (112, 0, 5), (193, -11, 4), (259, -28, 3), (307, -53, 2)]

    def at(z):
        j = next((i for i in range(len(line) - 2) if line[i + 1][0] >= z), len(line) - 2)
        t = (z - line[j][0]) / (line[j + 1][0] - line[j][0])
        return [p + (q - p) * t for p, q in zip(line[j][1:], line[j + 1][1:])]
    pts, inks = [], []
    cane, grip, joint = "cf9550", "7a3f20", "8f5a28"
    stops = [(-50, 1.2, BRASS_DARK), (-46, 1.6, grip), (-24, 1, BRASS), (-21, 0, grip), (21, 0, BRASS), (24, .9, grip), (60, .8, BRASS_DARK), (64, .8, cane)]
    for z in (112, 152, 193, 228, 259, 285):
        stops += [(z - 2.4, 0, joint), (z, 1.5, joint), (z + 2.4, 0, cane)]
    for z, fat, ink in [*stops, (307, 0, joint)]:
        y, r = at(z)
        pts.append((0, y, z, r + fat))
        inks.append(ink)
    m.tube(pts, lambda i, j: inks[min(j, len(inks) - 1)], n=6, T=g)
    drum = lambda p: g((p[2] - 1, p[0] - 17, p[1] + 44))
    m.lathe([(z, r, r) for z, r in ((-8, 13), (-6, 15), (-4.5, 15), (-4, 10), (4, 10), (4.5, 15), (6, 15), (8, 13))], lambda i, j: "e6d9b4" if j == 3 else ("8d8f92", "a9abab")[i % 2], "plain", 8, drum)
    m.block((-1, -5, 44), (2.6, 4, 7), "6c6e72", "plain", T=g)
    m.tube([(-14, -17, 44, 3.8), (-8, -17, 44, 3.8)], BRASS_DARK, n=6, T=g)
    m.block((-12, -20, 49), (1.4, 2.2, 8), "6c6e72", "plain", rotation=(28, 0, 0), T=g)
    m.gem((-15, -24, 54), (4, 3.4, 3.4), "7a3f20", n=5, T=g)
    eyes = [(z, at(z)[0] - at(z)[1] - 5) for z in (150, 226, 283)]
    for z, y in eyes:
        m.block((0, y + 3, z), (1.2, 4, 1.6), "8d8f92", "plain", T=g)
    m.tube([(0, -27, 50, .6), *((0, y, z, .6) for z, y in eyes), (0, -55, 307, .6)], "f4e9bb", n=3, T=g)
    # Hang the float outside the arc of the cane so it reads from the front too.
    bobber, hook = (-24, -113, 168), (-27, -121, 150)
    m.tube([(0, -54, 307, .7), (*bobber, .7), (*hook, .7)], "f4e9bb", n=3, T=g)
    m.gem(bobber, (5.4, 5.4, 8), lambda i, j: "f2e6c4" if j == 2 else "d8512a", T=g)
    m.tube([(*hook, 1), (-29, -125, 140, 1), (-30, -121, 135, 1), (-30, -116, 139, .8)], "8d8f92", n=4, T=g)
    return m


def build():
    b = body()
    arms = [arm(s, side, b) for s, side in SIDES]
    legs = [leg(Worn(K, "leg_" + side, (s * patterns[K].joints[3], 0, b.pivot.z), b), s, 34, 482, 592, SOLE, wide=.95) for s, side in SIDES]
    # Draw in the inner edge of the turned leather where the boots pass mid-stride.
    for m, (s, _) in zip(legs, SIDES):
        for q in m.verts:
            at_boot = min(1, max(0, (SOLE - q.z - 482) / 110))
            q.x += s * (5 * max(0, 1 - abs(q.x) / 21) * at_boot - 1.5 * (1 - at_boot))
    return [b, head(b), *arms, *legs, rod(arms[0]), tackle_box(arms[1])]
