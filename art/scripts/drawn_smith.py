"""Ingrid, the smith: a mop of orange hair in two jagged tiers with a short tail, leather cuirass and yoke, one long glove, sledge.

Measured from art/specs/sheets/smith.png, painted by paint_smith.py. Units and axes are those of drawn_cast.py:
x from the spine (+ is the character's left), depth (negative is the front), y down the sheet.
"""
from math import sin, cos, tau, hypot
from valley_mesh import V, tr
from turn_models import SIDES
from turn_patterns import patterns
from drawn_cast import skull, eye, ear, flip, on_loft
from drawn_paint import island_uv
from drawn_player import Worn, GOLD
from drawn_sheets import SHEETS
from drawn_parts import Hair, bead, belt, brows, fist, gown, hoop, leg, on_rows, panel, sleeve

K = "smith"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
HAIR_DARK = "8c3c1a"
SILVER, SILVER_DARK = "c6cad2", "6e727c"

# y, half width, front, back
GOWN = [(338, 24, 22, 24), (347, 45, 31, 34), (358, 57, 42, 40), (372, 59, 53, 43), (390, 61, 62, 42), (408, 57, 57, 40), (426, 52, 49, 37), (443, 49, 46, 35), (463, 51, 47, 37),
        (480, 60.5, 54, 42), (500, 66, 60, 47), (521, 72, 65.5, 52)]


def comb(m, start, rows, line, length=.92):
    """Lay the hair island over the outer face of a slab at the scale of the other pixels. line: bearing of each column first."""
    fold = lambda a: abs((a / 90) % 2 - 1)
    k = sum(len(f) for f in m.polys[:start])
    for f in m.polys[start:]:
        at = [divmod(q - m.ring0, len(line)) for q in f]
        if all(r < rows for r, _ in at):
            m.coords[k:k + len(f)] = [island_uv(m.k, "hair", fold(line[c][0] + 180), .04 + length * r / (rows - 1)) for r, c in at]
        k += len(f)


def tier(hair, top, line, thick=6, levels=(0, .3, .58, .82, 1)):
    """A layer of hair lying on the mass, cut to points that kick out. line: bearing, height and lift of each valley and tip in turn."""
    m = hair.m
    grid = [[m.xyz(*hair.at(a, top + (y - top) * t, 1 + (lift - 1) * t ** 1.5)) for a, y, lift in line] for t in levels]

    deep = iter([thick * (1 - .45 * t) for t in levels for _ in line])

    def inside(q):
        k = max(0, 1 - next(deep) / (hypot(q.x, q.y) or 1))
        return V((q.x * k, q.y * k, q.z))
    m.ring0 = len(m.verts)
    start = m.slab(grid, inside, back=hair.dark)
    for i, f in enumerate(m.polys[start:], start):      # the cut edge
        if any(q - m.ring0 >= len(levels) * len(line) for q in f):
            m.inks[i] = hair.dark
    comb(m, start, len(levels), line, .53)
    if line[-1][0] - line[0][0] == 360:
        m.facet([m.vertex(q) for q in grid[0][:-1]], uv=[island_uv(m.k, "hair", .5, .1)] * (len(line) - 1))


def slim(m, start, key, share, length=1, x=0, y=0):
    """Sample a smaller patch for short locks and thin tubes. Keep the pixel scale of the surrounding material."""
    left, top = island_uv(m.k, key, 0, 0)
    right, bottom = island_uv(m.k, key, 1, 1)
    a, b = island_uv(m.k, key, x, y)
    for i in range(sum(len(f) for f in m.polys[:start]), len(m.coords)):
        u, v = m.coords[i]
        if left <= u <= right and bottom <= v <= top:
            m.coords[i] = a + (u - left) * share, b + (v - top) * length


def head(body):
    rows = [(206, 46, 54, 46, 0), (224, 51, 60, 50, 0), (242, 54, 63, 52, 0), (258, 54.5, 64, 53, 0), (274, 54, 63.5, 53, 1), (288, 50, 63, 48, 4), (300, 43, 62, 40, 8), (311, 31.5, 60, 25, 11),
            (318.5, 19, 56.5, 8, 13), (323, 9, 52, -12, 13)]
    m = skull(K, body, rows, [(267, 2.8, .4), (276, 4.4, 5.4), (283, 6.2, 12), (287, 5.4, 7.4), (290.4, 3.8, .2)],
              lambda i, y: y >= 206 and i <= 4 if y < 242 else i <= 5 if y < 274 else i <= 6 if y < 318 else True)
    m.__class__ = Worn
    eye(m, SHEETS[K]["lids"])
    start = len(m.polys)
    ear(m, 61, 4, 268, 1.05)
    m.tiles[start:] = ["plain"] * (len(m.polys) - start)
    brows(m, [(42, 249.8), (36, 245.2), (31, 243.8), (22, 245.6), (15, 249), (9, 254)],
          [(41.8, 250.8), (36, 248.3), (31, 248.1), (22.5, 250.1), (15.7, 253.8), (9.8, 257.8)], "982f11", out=(1.6, 3))
    for s, _ in SIDES:
        bead(m, s * 64.5, 3, 280.2, 3.1, GOLD)
        hoop(m, s * 64, 3, 288, 6.2, 1.8, GOLD)

    hair = Hair(m, [(177, 2, 2, 2), (180, 22, 22, 29), (188, 38, 45, 45), (199, 49, 60, 57), (213, 57, 68.5, 66), (232, 59, 69, 69), (252, 57.5, 67, 66), (272, 56.5, 65, 57), (290, 54, 64, 45), (305, 44, 61, 33), (315, 30, 57, 25)], HAIR_DARK)
    back = [(77, 262), (88, 257), (96, 260), (101, 286), (109, 298), (121, 309), (135, 304), (150, 314), (165, 307)]
    line = [(-180, 315)] + [(-a, y) for a, y in back[::-1]] + [(-70, 290), (-62, 266), (-54, 247), (-45, 233), (-36, 225), (-27, 222), (-17, 221), (-7, 225), (4, 220), (10, 216), (16, 213), (28, 222), (39, 235), (48, 232),
            (55, 254), (62, 266), (70, 290)] + back + [(180, 315)]
    comb(m, hair.shell(line, ridge=2.4), 6, line)
    # The fringe is combed from the left over the brow.
    for root, turn, y, tip, end, w, u in [(18, -25, 214, -48, 241, 18, .08), (23, -4, 212, -23, 242, 21, .35),
                                          (22, 13, 209, -3, 234, 15, .61), (29, 36, 217, 41, 243, 15, .24)]:
        start = len(m.polys)
        m.lock([hair.at(root, 196, -7), hair.at((root + turn) / 2, 204, 3), hair.at(turn, y, 7), hair.at(tip, end, 1.5)], w, 10, (0, 12, 238), dark="c09080")
        slim(m, start, "hair", .32, .55, u, .12)
    for s, _ in SIDES:      # a long point on the cheek, close before each ear
        start = len(m.polys)
        m.lock([(s * 55, -18, 232), (s * 58, -17, 258), (s * 54, -21, 284), (s * 37, -30, 314)], 11.5, 5, (0, -4, 262), dark="c09080")
        slim(m, start, "hair", .20, .68, .44, .17)
    # The lower tier hangs over the ears and the undercut behind them, the upper one falls from the crown over the roots of the fringe.
    tier(hair, 200, [(58, 226, 2), (67, 247, 6), (77, 232, 3), (88, 250, 9), (99, 234, 4), (111, 254, 12), (123, 236, 4), (136, 258, 13), (150, 239, 4), (164, 256, 12), (177, 240, 4),
                     (191, 262, 13), (205, 240, 4), (219, 254, 12), (232, 237, 4), (246, 256, 13), (259, 235, 4), (270, 249, 9), (282, 232, 3), (293, 246, 6), (302, 226, 2)])
    tier(hair, 177, [(-34, 203, 7), (-20, 212, 9), (-5, 205, 8), (20, 215, 13), (36, 205, 8), (47, 214, 10), (58, 201, 5), (74, 224, 12), (92, 206, 6), (110, 226, 15), (130, 207, 6), (152, 222, 15),
                     (170, 209, 7), (188, 232, 14), (206, 208, 6), (226, 224, 17), (246, 206, 6), (264, 228, 13), (282, 204, 5), (300, 217, 9), (326, 203, 7)])
    # Broad bent tufts, swept out from one part. The outer locks fan away from the tall central one.
    for base, r, tip, swell, u in [((2, -16, 206), 29, (6, -21, 156), (11, -24, 181), .25),
                                  ((22, -21, 208), 23, (46, -44, 171), (37, -32, 193), .52),
                                  ((37, -2, 212), 24, (78, -12, 188), (54, -8, 196), .40),
                                  ((-21, -9, 206), 25, (-43, -25, 173), (-27, -22, 187), .12),
                                  ((1, 16, 204), 23, (-3, 56, 168), (4, 32, 188), .55)]:
        start = hair.horn(base, r, tip, swell, fat=.68)
        slim(m, start, "hair", .37, .43, u, .08)
    # Tail and thong at the nape.
    for tip, r, u in [((-2, 90, 354), 14, .26), ((-19, 82, 335), 11, .46), ((18, 84, 330), 11, .18), ((2, 98, 314), 10, .62)]:
        root = len(m.verts)
        start = hair.horn((0, 49, 299), r, tip, None, fat=1.05, sink=.1)
        # Gather all four roots inside the tie before they fan out.
        for i in range(root, root + 5):
            m.verts[i] = m.verts[i].lerp(m.xyz(0, 49, 299), .55)
        slim(m, start, "hair", .24, .52, u, .19)
    m.limb([(0, 38, 292, 11, 10), (0, 40, 293, 14.4, 13), (0, 52, 301, 14.4, 13), (0, 53, 302, 10, 9)], n=8, ink="3a1c14")
    return m


def brace(m, s):
    """One strap from its rivet on the yoke, over the shoulder beside the collar, down the back into the belt."""
    grid = []
    for behind, x, y in [(0, 34, 388), (0, 34.5, 372), (0, 35.5, 358), (0, 36.5, 347.5), (None, 37, -10), (None, 37, 10), (1, 36.5, 347.5), (1, 35.5, 358), (1, 34, 372), (1, 32, 390), (1, 30, 408), (1, 28.5, 426), (1, 28, 447)]:
        row = []
        for e in (-1, 1):
            q = x + e * 5.6
            if behind is None:      # on the ridge of the shoulder, where the garment is as wide as q
                row.append(m.xyz(s * q, y, 338 + 9 * (q - 24) / 21 - 3.4))
            else:
                lift = 6.2 if y < 360 else 5 if y <= 390 else 3.4 if y < 440 else 1.9
                row.append(m.xyz(s * q, (1 if behind else -1) * (on_loft(GOWN, .9, q, y, bool(behind), 20) + lift), y))
        grid.append(row)
    m.ring0 = len(m.verts)
    core = m.xyz(s * 24, 0, 392)
    start = m.slab(grid, lambda q: q + (V((core.x, core.y, min(q.z, core.z))) - q).normalized() * 4, back="6e3a1a")
    m.sheet(start, len(grid), 2, "strap", edge="6e3a1a")
    # Seat the fasteners on the sloping leather, including the outside edge of each rivet.
    for back, x, y, lift, r in [(False, 34.2, 381, 5.6, 3.5), (True, 28.4, 432, 3.6, 2.7)]:
        m.box(s * x, 0, y, r, 1.8, r, GOLD)
        for q in m.verts[m.ring0:]:
            q.y += (1 if back else -1) * (on_loft(GOWN, .9, q.x, SOLE - q.z, back, 20) + lift)


def body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    m.hem = SOLE - 534
    m.loft([(288, 19, 21, 18), (306, 20, 22, 22), (326, 21, 22, 23), (342, 24, 23, 25)], n=12, power=1, ink=SKIN)
    start = gown(m, GOWN, "gown", "2c140c", "trim", high=12, n=20, pleat=(466, 6))
    # The hem binding starts partway down the loft. Give it its own ring origin for the two UV rows.
    m.ring0 += 20 * len(GOWN)
    m.wrap(start + 20 * len(GOWN), 20, "binding", [0, 1])
    m.ring0 -= 20 * len(GOWN)
    # Keep the return shallow. A long vertical lining turns inside out in the light as the back hem lifts.
    for ring, pull, y in ((len(GOWN) + 3, 7, 527), (len(GOWN) + 4, 24, 517)):
        for q in m.verts[m.ring0 + ring * 20:m.ring0 + (ring + 1) * 20]:
            k = 1 - pull / hypot(q.x, q.y)
            q.x, q.y = q.x * k, q.y * k
            q.z = SOLE - y
    # Turned lip and a dip in the stand collar at the throat.
    rim = len(m.verts)
    start = m.loft([(328, 20, 21, 22), (326, 25, 26, 27), (329, 26, 27, 28), (342, 30, 29, 31), (344, 25, 23, 26)], n=16, power=1, ink="3a2220")
    for q in m.verts[rim:rim + 48:16]:
        q.z -= 3
    m.inks[start + 16:start + 32] = ["79401f"] * 16
    belt(m, GOWN, 443, 463, wide=15, metal=SILVER, metal_dark=SILVER_DARK, hole="3a1c14")
    for q in m.verts[m.ring0:]:        # hinge the tongue on the right edge of the buckle
        q.x = 1.45 * q.x + 2.4
    for turned, key, low in ((0, "yoke", (391, 384, 386, 378)), (180, "yoke_back", (386, 383, 377, 371))):
        ends = [(s * a, low[a // 18]) for s, a in ((-1, 54), (-1, 36), (-1, 18), (1, 0), (1, 18), (1, 36), (1, 54))]
        panel(m, GOWN, [[(turned + a, 348 + (y - 348) * t) for a, y in ends] for t in (0, .28, .62, 1)], key, lift=2.4, edge="4a1f10")
    for s, _ in SIDES:
        brace(m, s)
    for y in (354, 367):
        for s, _ in SIDES:
            # One cord crosses in front. Both ends turn back into the leather.
            m.limb([(s * x, on_rows(GOWN, 0, y + dy)[1] - lift, y + dy, 1.5, 1.5)
                    for x, dy, lift in [(-8.5, 0, 1), (-6.8, 1, 4), (0, 5, 5.3 + s * 1.3), (6.8, 9, 4), (8.5, 10, 1)]], n=4, ink="e0a868")
    return m


def arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 57, 0, SOLE - 360), body)
    sleeve(m, s, [(-46, 0, 347, 10, 15, -.95, .3), (-58, 0, 347, 19, 24, -.75, .66), (-67, 0, 358, 24.5, 28, -.4, .92), (-72, 0, 375, 25, 28.5, -.1, 1), (-74.5, 0, 391, 23, 26.5, 0, 1)],
           "sleeve", [0, .15, .4, .7, 1], cap="3a160c")
    sleeve(m, s, [(-74.4, 0, 390, 18, 21, 0, 1), (-74.5, 0, 389, 25, 28.5, 0, 1), (-76, 0, 400, 25, 28.5, 0, 1), (-76, 0, 400.6, 15, 18, 0, 1)], "trim", [0, 0, 1, 1], cap="3a160c")
    m.limb(flip([(-75, 0, 393, 16, 18, -.1, 1), (-78.5, -1, 412, 17, 18.4, -.12, 1), (-82, -3.5, 432, 14.6, 16.4, -.12, 1), (-85.5, -7, 452, 12, 14, -.1, 1), (-87, -8.5, 470, 10, 12.4, -.1, 1)], s), n=8, ink=SKIN)
    hand = len(m.polys)
    if s < 0:
        sleeve(m, s, [(-83.6, -5, 441, 11, 12, -.1, 1), (-83.6, -5, 440, 17, 18.6, -.1, 1), (-86, -7.6, 456, 15.4, 17.4, -.1, 1), (-86, -7.6, 457, 10, 11, -.1, 1)], "wrist", [0, 0, 1, 1], cap="1c1518")
        fist(m, s, 87, -8.5, 465)
    else:                   # the long glove leaves the fingertips bare
        sleeve(m, s, [(-79.5, -2, 418, 15, 16.6, -.1, 1), (-79.5, -2, 416, 22, 24, -.1, 1), (-80.6, -2.6, 424, 21, 23, -.1, 1), (-84, -5.6, 444, 17.6, 19.6, -.1, 1), (-86.4, -8, 462, 15, 18, -.1, 1),
                      (-88, -9, 474, 14.6, 21, 0, 1), (-87, -9.5, 488, 13, 21.6, 0, 1), (-86, -9.5, 495, 9, 17, 0, 1)], "bracer", [0, .04, .16, .42, .64, .78, .94, 1], cap="2a0f0a")
        fist(m, s, 88, -9.5, 466, k=1.04, palm=False)
        for j in range(4):      # leather to the knuckles
            d = -9.5 + (14 - j * 9.8) * 1.04
            slim(m, m.wrapped(m.limb, [(s * (88 + a), d, 466 + y, r, 5.9) for a, y, r in [(4, 11, 7), (6.9, 20, 8), (6.9, 31, 8.3), (3.4, 36.4, 8), (3.2, 36.6, 5)]], "bracer", [.6, .7, .84, .94, 1], 6, cap="2a1610"), "bracer", .35)
        slim(m, m.wrapped(m.limb, [(s * (88 + a), -9.5 + b, 466 + y, r, r) for a, b, y, r in [(1, -11, 4, 7.4), (-3.4, -17.6, 10, 8.5), (-8.6, -22.4, 15, 8.7), (-8.8, -22.6, 15.3, 6)]], "bracer", [.6, .75, .94, 1], 6, cap="2a1610"), "bracer", .35)
    # The shared fists default to smooth shading. Use the same facets as the gauntlet on both hands.
    m.tiles[hand:] = ["plain"] * (len(m.polys) - hand)
    return m


def hammer(arm):
    """A two-faced sledge: waisted iron head with bevelled faces, wooden handle, leather grip."""
    m = Worn(K, "hammer", arm.palm, arm)
    # The handle butt clears the flared apron when the arm drops between gestures.
    g = tr(arm.palm + V((0, -4, 0)), (49, -17, -6))

    def turned(rows, key, vs, n, at, phase=.5, flat=1, cap=None, end=None):
        m.ring0 = len(m.verts)
        rings = [[g(at(z, r * sin(tau * (i + phase) / n), r * flat * cos(tau * (i + phase) / n))) for i in range(n)] for z, r in rows]
        m.wrap(m.rings3(rings, cap=cap), n, key, vs)
        if end:     # both ends are painted too
            m.coords[-2 * n:] = [island_uv(K, end, .5 + .5 * sin(tau * i / n), .5 + .5 * cos(tau * i / n)) for i in range(n)] * 2
    shaft = lambda z, x, y: (x, -y, z)
    turned([(-43, 6), (-40, 7.6), (-33, 7), (22, 6.2), (56, 8), (106, 7.4), (109, 5.6)], "wood", [0, .03, .08, .5, .7, .97, 1], 8, shaft, cap="c08a4a")
    turned([(-32, 6.6), (-31.6, 8.4), (24, 7.6), (24.4, 6)], "wrap", [0, .02, .98, 1], 8, shaft, cap="3a1a10")
    turned([(-46, 17), (-43, 23), (-29, 23), (-25, 17.4), (-13, 21.4), (13, 21.4), (25, 17.4), (29, 23), (43, 23), (46, 17)], "iron",
           [0, .05, .22, .29, .40, .60, .71, .78, .95, 1], 8, lambda z, x, y: (z, x, y + 78), flat=.96, cap="ffffff", end="strike")
    return m


def build():
    b = body()
    arms = [arm(s, side, b) for s, side in SIDES]
    legs = []
    for s, side in SIDES:
        m = leg(Worn(K, "leg_" + side, (s * patterns[K].joints[3], 0, b.pivot.z), b), s, 31, 482, 592, SOLE, wide=.98)
        # Ease the inner edge out from knee to cuff. The lifted sole passes the opposite cuff on a run.
        for q in m.verts:
            t = max(0, min(1, (SOLE - q.z - 520) / 63))
            q.x += s * t * (6 - .065 * s * q.x)
        legs.append(m)
    return [b, head(b), *arms, *legs, hammer(arms[0])]
