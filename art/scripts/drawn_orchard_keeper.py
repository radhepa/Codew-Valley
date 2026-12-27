"""Asha, the orchard keeper: two red bunches tied with leaves, freckles, green tunic, satchel and a bedroll.

Measured from art/specs/sheets/orchard_keeper.png, painted by paint_orchard_keeper.py. Units and axes are those of drawn_cast.py:
x from the spine (+ is the character's left), depth (negative is the front), y down the sheet.
"""
from math import hypot
from valley_mesh import V
from turn_models import SIDES, tone
from turn_patterns import patterns
from drawn_cast import skull, eye, flip, on_loft
from drawn_paint import ISLANDS, W, H, island_uv
from drawn_player import Worn, GOLD
from drawn_sheets import SHEETS
from drawn_parts import Hair, belt, between, brows, gown, leaf, leg, open_hand, pouch, sleeve, vee

K = "orchard_keeper"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
HAIR_DARK = "66180c"

# y, half width, front, back
GOWN = [(293, 22, 22, 24), (302, 37, 29, 31), (312, 47, 35, 35), (327, 49.5, 42, 36), (345, 49.5, 46, 35.5), (363, 48, 46.5, 34), (384, 45.5, 44, 31), (407, 43, 41.5, 29), (431, 44.5, 43, 31),
        (446, 51, 47, 38), (466, 59, 52, 46), (487, 67, 58, 54), (503, 72.5, 62, 59)]


def patch(m, k, u, v, du, dv):
    """Squeeze the paint of the corners from k on into one patch of the hair island, so that a narrow lock has the same pixels as the cap."""
    x, y, w, h = ISLANDS[K]["hair"]
    for i in range(k, len(m.coords)):
        a, b = m.coords[i]
        m.coords[i] = island_uv(K, "hair", u + du * (a * W - x - 2) / (w - 4), v + dv * ((1 - b) * H - y - 2) / (h - 4))


def tress(m, points, width, thick, out, at):
    k = len(m.coords)
    m.lock(points, width, thick, out, dark="c08878")
    patch(m, k, at % .78, .12, width / 65, .6)


def cap(hair, line, levels, ridge):
    """The mass of hair, painted from the front round to the back on both sides alike: no seam, and square pixels."""
    m, top = hair.m, hair.walls[0][0]
    start = hair.shell(line, ridge=ridge, levels=levels)
    n, k = len(line), sum(len(f) for f in m.polys[:start])

    def uv(r, c):
        a, y = line[c]
        # Narrow the sampled strip as the rings converge. Spreading the whole
        # island over the crown pulls other dyes into the mipmapped parting.
        spread = min(1, .015 + 6.5 * levels[r])
        return island_uv(K, "hair", .5 + spread * (abs(a) / 180 - .5), .06 + levels[r] * (y - top) / 150)

    for f in m.polys[start:-1]:
        at = [divmod(q - m.ring0, n) for q in f]
        if all(r < len(levels) for r, _ in at):
            m.coords[k:k + len(f)] = [uv(r, c) for r, c in at]
        k += len(f)


def strap(m, front, over, back, half=6.6, lift=3.4):
    """One strap from the belt over the shoulder and down to the belt behind. front, back: x, y from the shoulder down. over: x, depth."""
    def flat(path, behind):
        grid = []
        for i, (x, y) in enumerate(path):
            a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
            q = hypot(b[0] - a[0], b[1] - a[1])
            nx, ny = (b[1] - a[1]) / q * half, (a[0] - b[0]) / q * half
            # Flatten the tab where it goes under the belt. The centre follows the
            # curve of the waist so neither edge has to stand proud of the cloth.
            if y >= 402:
                nx, ny = half, 0
            h = 1.3 if y > 407 else lift
            grid.append([m.xyz(x + e * nx, (1 if behind else -1) * (on_loft(GOWN, .9, x + e * nx, y + e * ny, behind) + h), y + e * ny) for e in (-1, 0, 1)])
        return grid

    def top(x, d):      # the first row of the gown that reaches out as far as this
        y = GOWN[0][0] + .5
        while y < 312 and (between(GOWN, y)[0] <= abs(x) or on_loft(GOWN, .9, abs(x), y, d > 0) < abs(d)):
            y += .5
        return y - lift
    grid = flat(front, False)[::-1] + [[m.xyz(x + e * 5.3, d, top(x + e * 5.3, d)) for e in (-1, 0, 1)] for x, d in over] + flat(back, True)
    m.ring0 = len(m.verts)
    heart = lambda q: V((m.xyz(12, 0, 0).x, 0, min(q.z, m.xyz(0, 0, 326).z)))
    start = m.slab(grid, lambda q: q + (heart(q) - q).normalized() * 5)
    k = sum(len(f) for f in m.polys[:start])
    for f in m.polys[start:]:       # along the strap is u on the island of the belt
        at = [divmod(q - m.ring0, 3) for q in f]
        whole = all(r < len(grid) for r, _ in at)
        m.coords[k:k + len(f)] = [island_uv(K, "belt", r / (len(grid) - 1), c / 2) if whole else island_uv(K, "belt", .3, .95) for r, c in at]
        k += len(f)


def apple_pin(m, x, y):
    """A russet enamel apple in a brass setting, tilted with the chest."""
    outline = [(0, -5), (4, -6.5), (7, -4), (7.4, .5), (4.6, 6), (2, 7),
               (0, 6.2), (-2, 7), (-4.6, 6), (-7.4, .5), (-7, -4), (-4, -6.5)]
    def ring(k, d):
        return [m.xyz(x + u * k, d - .1 * v, y + v * k) for u, v in outline]
    start = m.rings3([ring(.97, -47), ring(1, -51), ring(.8, -52), ring(.56, -53.6)], GOLD)
    for i in range(12):
        m.inks[start + 24 + i] = "f87833" if i in (9, 10, 11) else "aa2915"
    m.inks[-1] = "d23b18"
    leaf(m, (x, -51, y - 4), (x + 7.5, -51.5, y - 12), 3.3, "5e9628", light="bed85b")


def hip_bag(m):
    # The top sits on the belt, the base kicks out over the pleats in a stride.
    k = len(m.verts)
    pouch(m, 0, 0, 426.5, w=15.5, h=15)
    for q in m.verts[k:]:
        d = q.y - .28 * (SOLE - q.z - 426.5)
        q.x, q.y = -43.5 + .665 * q.x + .747 * d, -35 - .747 * q.x + .665 * d


def ears(m):
    """Round ears turned a little forward, with the root sunk into the cheek."""
    rim = [(-7, -7), (-4, -11), (2, -12), (7, -10), (9, -5), (8, 2), (4, 9), (0, 12), (-5, 11), (-7, 5)]
    for s, _ in SIDES:
        rings = []
        for out, k in ((-7, .76), (1, 1), (4.2, .91), (4.5, .72), (1.2, .53)):
            rings.append([m.xyz(s * (57.7 + .76 * out + (.65 * u - .14 * v) * k),
                                3 - .65 * out + .76 * u * k, 218.5 + v * k) for u, v in rim])
        start = m.rings3(rings, SKIN)
        m.inks[start + 3 * len(rim):start + 4 * len(rim)] = [tone(SKIN, .88, .76, .72)] * len(rim)
        m.inks[-1] = tone(SKIN, .78, .60, .56)


def head(body):
    rows = [(156, 45, 52, 46, 0), (176, 52, 58, 50, 0), (198, 55, 60, 51, 0), (215, 55, 59.5, 50, 0), (231, 54, 59, 46, 3), (245, 49, 57, 37, 8), (257, 38.5, 54, 24, 11),
            (267.5, 24, 49.5, 6, 12), (273.5, 10.5, 43, -12, 12)]
    m = skull(K, body, rows, [(220, 2.4, .4), (228, 3.8, 4), (234.5, 5.4, 9.5), (238.5, 4.8, 5.8), (241.5, 3.4, .2)],
              lambda i, y: y >= 156 and i <= 4 if y < 198 else i <= 5 if y < 231 else i <= 6 if y < 267 else True)
    m.__class__ = Worn
    eye(m, SHEETS[K]["lids"])
    ears(m)
    brows(m, [(36.5, 201), (31, 196.4), (24, 194.6), (16, 196.1), (10, 200.1)], [(36.1, 202.3), (30.8, 199.5), (24, 198.9), (16.6, 200.1), (10.8, 203.1)], "932c13")

    # A cap of hair drawn back to the two ties, close to the neck, with a broad cleft fringe.
    hair = Hair(m, [(119, 1, 1, 1), (120.6, 22, 20, 25), (125, 39, 40, 43), (133, 48, 53, 54), (150, 58, 65, 64), (172, 61.5, 68, 68), (196, 60.5, 66, 67), (218, 59, 64, 60), (238, 54, 60, 48),
                    (254, 45, 54, 35), (268, 34, 48, 26)], HAIR_DARK)
    back = [(82, 206), (91, 204), (100, 206), (110, 226), (122, 241), (136, 251), (150, 255), (165, 257)]
    cap(hair, [(-180, 258)] + [(-a, y) for a, y in back[::-1]] + [(-74, 222), (-67, 234), (-60, 210), (-51, 220), (-42, 200), (-32, 184), (-20, 187), (-5, 199), (3, 170), (14, 178), (27, 186), (39, 198), (50, 219), (60, 210),
              (67, 234), (74, 222)] + back + [(180, 258)], (0, .03, .14, .32, .54, .78, 1), 2.2)

    def root(a, y):     # at the crown the locks start under the skin of the cap, or their cut ends would show from above
        x, d, y = hair.at(a, y, -9 if y < 125 else -5)
        return x, d, y + (6 if y < 125 else 0)
    for i, (a0, a1, a2, y1, y2, w) in enumerate([(-14, -10, -4, 164, 204, 15), (-22, -28, -39, 166, 203, 16), (-34, -44, -54, 170, 226, 15), (-4, 16, 28, 160, 192, 16), (8, 32, 46, 164, 212, 17), (22, 46, 57, 170, 224, 15)]):
        tress(m, [root(a0, 120), hair.at((a0 + a1) / 2, (122 + y1) / 2, 2), hair.at(a1, y1, 4), hair.at(a2, y2, 2)], w, 8, (0, 10, 190), i * .29)
    for s, _ in SIDES:
        # Everything behind the fringe is combed to the tie: from the brow, from the crown, and from a parting down the back of the head.
        for i, (d, y) in enumerate([(-18, 124), (0, 122), (18, 124)]):
            tress(m, [(s * 2, d, 128), (s * 17, d, y), (s * 39, d + 5, y + 6), (s * 57, 14 + d * .6, 153)],
                  12, 5, (0, 0, 190), .13 + i * .28)
        for i, (a0, y0, a1, y1, w) in enumerate([(34, 138, 62, 148, 16), (36, 160, 64, 162, 16), (42, 180, 68, 175, 14), (66, 120, 84, 138, 17), (112, 120, 102, 138, 17),
                                                 (158, 120, 134, 137, 18), (177, 134, 144, 145, 15), (177, 153, 142, 155, 17), (177, 175, 142, 172, 17), (177, 199, 142, 189, 17), (176, 222, 142, 206, 16), (170, 242, 140, 222, 13)]):
            end = 104 if a0 < 90 else 114
            tress(m, [root(s * a0, y0), hair.at(s * a1, y1, 3), hair.at(s * (a1 + end) / 2, (y1 + 169) / 2, 4), hair.at(s * end, 169, 2)], w, 6, (0, 0, 190), i * .37)
        tress(m, [hair.at(s * 60, 172, -4), hair.at(s * 65, 194, 2), hair.at(s * 69, 214, 2.4), hair.at(s * 68, 238, 1.6)], 11, 5, (0, -10, 205), .5)
        # The bunch: tied high, full in the middle, ending in a point.
        m.wrapped(m.limb, [(s * x, d, y, r, w) for x, d, y, r, w in [(56, 24, 173, 9, 9), (67, 30, 164, 11, 12), (80, 38, 158, 19, 21), (94, 48, 170, 23, 25), (100, 56, 192, 20, 22), (96, 62, 216, 13, 14), (88, 65, 246, .8, .8)]],
                  "hair", [0, .12, .3, .48, .66, .84, 1], 7, front=.5)
        for tip, r, base in [((104, 74, 236), 12, (96, 58, 192)), ((78, 58, 230), 11, (88, 50, 186)), ((112, 46, 222), 11, (102, 48, 184))]:
            k = len(m.coords)
            hair.horn((s * base[0], *base[1:]), r, (s * tip[0], *tip[1:]), None)
            patch(m, k, tip[0] % 7 / 10, .3, .24, .6)
        m.limb([(s * 62, 27, 169, 11, 11), (s * 63, 27.4, 168, 14, 14), (s * 69, 31, 163, 14, 14), (s * 70, 31.6, 162, 11, 11)], n=8, ink="4f8a2c")
        for tip, w, ink, light in [((86, 1, 138), 9.5, "528c23", "a4d549"), ((78, 0, 185), 8, "437827", "8cc53a"), ((62, 14, 139), 7.5, "467d2d", "83ba34")]:
            leaf(m, (s * 66, 15, 164), (s * tip[0], *tip[1:]), w, ink, up=(s * .35, -1, .1), lift=3.6, light=light)
    return m


def body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    m.hem = SOLE - 514
    m.loft([(238, 17, 18, 17), (262, 18, 19, 19), (283, 19, 20.5, 21), (291, 20, 25, 21.5), (300, 20, 26, 22)], n=12, power=1, ink=SKIN)
    gown(m, GOWN, "gown", "2a3c18", "trim", high=11, pleat=(434, 9))
    vee(m, GOWN, 292.5, 328, 18.5, SKIN, lift=2.6, edge="d2bb61")
    binding = [(-18.5, -16), (-21, -7), (-21, 4), (-18, 14), (-10, 20), (0, 22.6),
               (10, 20), (18, 14), (21, 4), (21, -7), (18.5, -16)]
    m.rings3([[m.xyz(x * a, d * a, y) for a, y in ((.90, 294), (.94, 291.5), (1.05, 291.5), (1.1, 295))]
              for x, d in binding], ink="d2bb61")
    belt(m, GOWN, 407, 431, wide=15)
    strap(m, [(26.5, 304), (24.5, 312), (20, 321), (15, 332), (5.5, 348), (-5.5, 367), (-17, 387), (-25.5, 402), (-30.5, 412)],
          [(26.5, -20), (26.5, -9), (26.5, 0), (26.5, 9), (26.5, 20)],
          [(26.5, 305), (21.5, 317), (13.5, 333), (0, 352), (-13, 371), (-23, 389), (-29, 402), (-32, 412)])
    apple_pin(m, 4.5, 350)
    hip_bag(m)

    # The bedroll rides on the shoulder blades, held by two straps.
    n, d, y, r = 8, 70, 302, 28
    rows = [(x, d, y + drop, r + flare, r + flare) for x, drop, flare in
            [(-86, 0, -2), (-83, 0, 0), (-41, 1, -3.3), (0, 2, -.8), (41, 1, -3.3), (83, 0, 0), (86, 0, -2)]]
    m.wrapped(m.limb, rows, "roll", [0, .02, .26, .5, .74, .98, 1], n)
    for i in (-2, -1):      # the rolled ends
        f = m.polys[i]
        k = sum(len(g) for g in m.polys[:i])
        for j, q in enumerate(f):
            p = m.verts[q]
            m.coords[k + j] = island_uv(K, "spiral", .5 + (p.y - d) / (2.1 * r), .5 + (SOLE - p.z - y) / (2.1 * r))
    for s, _ in SIDES:
        # Leather keepers bridge the gap to the back. Leave room at the ends
        # for the sleeves to sweep back on the fastest part of a run.
        m.rings3([[m.xyz(s * (x + u), depth, yy + v) for u, v in ((-6, -7), (6, -7), (6, 7), (-6, 7))]
                  for x, depth, yy in [(21, 20, 320), (25, 34, 314), (39, 46, 309), (41, 54, 306)]], "733719")
        m.wrapped(m.limb, [(s * x, d, y + 1, radius, radius) for x, radius in
                           [(34, 23), (34.2, 27.7), (48, 27.7), (48.2, 23)]], "belt", [0, .05, .95, 1], n)
        m.box(s * 41, d + 27.4, y, 9, 2, 8, GOLD)
        m.box(s * 41, d + 29.5, y, 4.6, 1.2, 4, "5a2617")
        m.box(s * 41, d + 30.3, y - 2.5, 1.3, 1.1, 3.5, GOLD)
    return m


def arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 48, 0, SOLE - 313), body)
    sleeve(m, s, [(-40, 0, 307, 7.5, 14, -.95, .3), (-49, 0, 304, 15.5, 21, -.75, .66), (-56, 0, 312, 19.5, 24, -.4, .92), (-61, 0, 327, 19.5, 24, -.15, 1), (-64, 0, 342, 20, 23.6, -.2, 1)],
           "sleeve", [0, .15, .4, .75, 1], cap="2a3c18")
    # A shallow sleeve cap clears the shoulder strap with the arms raised.
    for q in m.verts:
        q.z -= .44 * max(0, q.z - (SOLE - 306))
    sleeve(m, s, [(-63.8, 0, 341, 15, 18, -.2, 1), (-64, 0, 340, 21.8, 25.4, -.2, 1), (-66, 0, 350, 22, 25.6, -.2, 1), (-66, 0, 350.6, 14, 16, -.2, 1)], "trim", [0, 0, 1, 1], cap="2a3c18")
    m.limb(flip([(-64, 0, 345, 12.8, 14.6, -.15, 1), (-68.5, -1, 369, 12.8, 14.2, -.18, 1), (-72.5, -4, 391, 11.6, 13, -.18, 1), (-76, -7, 411, 9.4, 10.8, -.18, 1), (-78.5, -9.5, 429, 8, 9.6, -.1, 1)], s), n=8, ink=SKIN)
    first, palm = len(m.tiles), len(m.verts)
    open_hand(m, s, 78.5, -9.5, 426)
    m.tiles[first:] = ["plain"] * (len(m.tiles) - first)  # keep the knuckle planes
    for q in m.verts[palm:]:
        q.y += .15 * max(0, SOLE - q.z - 449)  # fingers follow the wrist past the temple in a wave
    return m


def trousers(s, side, body):
    """Keep the thigh under the narrow waist, then spread to clear the other boot."""
    m = Worn(K, "leg_" + side, (s * patterns[K].joints[3], 0, body.pivot.z), body)
    leg(m, s, 33.5, 448, 568, SOLE, wide=.89, thigh=.91)
    for q in m.verts:
        q.x -= s * 5.75 * max(0, min(1, (q.z - (SOLE - 542)) / 72))
    return m


def build():
    b = body()
    return [b, head(b), *[arm(s, side, b) for s, side in SIDES], *[trousers(s, side, b) for s, side in SIDES]]
