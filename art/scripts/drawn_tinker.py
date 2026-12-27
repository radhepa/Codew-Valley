"""Emil, the tinker: floppy beret with a turquoise, orange bob, green vest over cream sleeves, laced bracers.

Measured from art/specs/sheets/tinker.png, painted by paint_tinker.py. Units and axes are those of drawn_cast.py:
x from the spine (+ is the character's left), depth (negative is the front), y down the sheet.
"""
from math import asin, cos, degrees, sin, tau
from turn_models import SIDES
from turn_patterns import patterns
from drawn_cast import skull, eye, ear, flip
from drawn_player import Worn, GOLD, GOLD_DARK
from drawn_sheets import SHEETS
from drawn_paint import island_uv
from drawn_parts import Hair, belt, bend, between, brows, fist, gown, leg, on_rows, panel, sleeve

K = "tinker"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
HAIR_DARK = "661e0a"
STEEL = "aab4bc"

# y, half width, front, back
GOWN = [(288, 22, 22, 24), (297, 38, 29, 31), (307, 49, 36, 36), (322, 52, 43, 38), (340, 52.5, 47, 38), (358, 51.5, 47.5, 36), (378, 50, 46, 34.5),
        (396, 49, 44, 33.5), (417, 49, 44, 34), (425, 49.5, 44.5, 34), (431, 50, 45, 35), (436, 50, 45, 35),
        (448, 54.5, 48.5, 40), (466, 60.5, 53.5, 46), (484, 66, 58, 52), (497, 70, 61.5, 56)]


def strap(m, rows, path, half=6.6, thick=5):
    """A closed run of leather over a garment, shoulder included. path: bearing, y and lift of its middle."""
    at = lambda a, y, lift: m.xyz(*on_rows(rows, a, y, lift))
    mid = [at(*q) for q in path]
    grid, deep = [], {}
    for i, (a, y, lift) in enumerate(path):
        along = (mid[min(len(mid) - 1, i + 1)] - mid[max(0, i - 1)]).normalized()
        out = (at(a + 2, y, lift) - at(a - 2, y, lift)).cross(at(a, y + 1, lift) - at(a, y - 1, lift)).normalized()
        if out.dot(mid[i] - m.xyz(0, 0, 340)) < 0:
            out = -out
        side = along.cross(out).normalized() * half
        row = [mid[i] - side, mid[i] + side]
        for q in row:
            deep[tuple(q)] = q - out * thick
        grid.append(row)
    m.ring0 = len(m.verts)
    start = m.slab(grid, lambda q: deep[tuple(q)])
    k = sum(len(f) for f in m.polys[:start])
    for f in m.polys[start:]:
        at_ = [divmod(q - m.ring0, 2) for q in f]
        top = all(j < len(path) for j, _ in at_)
        m.coords[k:k + len(f)] = [island_uv(K, "strap", j % len(path) / (len(path) - 1), c if top else .98) for j, c in at_]
        k += len(f)
    return grid


def adjuster(m, grid, j):
    """The brass slide on the back follows the strap, including its pitch."""
    side = (grid[j][1] - grid[j][0]).normalized()
    centre = (grid[j][0] + grid[j][1]) * .5
    along = (grid[j + 1][0] - grid[j - 1][0]).normalized()
    out = side.cross(along).normalized()
    if out.y < 0:
        out = -out

    def frame(w, h, e):
        return [centre + side * u + along * v + out * e for u, v in
                ((1-w, -h), (w-1, -h), (w, 1-h), (w, h-1), (w-1, h), (1-w, h), (-w, h-1), (-w, 1-h))]

    bottom = frame(10, 9, -2.5)
    start = m.rings3([bottom, frame(10, 9, 2), frame(9, 8, 3), frame(6.5, 5.5, 3), frame(6.5, 5.5, -2.5), bottom],
                     GOLD, caps=(False, False))
    m.inks[start:start + 8] = [GOLD_DARK] * 8
    m.rings3([frame(7, 1.6, -.8), frame(7, 1.6, 2.6)], "ffda72")


def cog(m, x, d, y, r, teeth=7):
    """A brass cog lying on the strap, with a dark eye."""
    n = teeth * 4
    ring = lambda k, e, tooth=0: [m.xyz(x + (r * k + (tooth if i % 4 < 2 else 0)) * sin(tau * (i + .5) / n), d - e, y - (r * k + (tooth if i % 4 < 2 else 0)) * cos(tau * (i + .5) / n)) for i in range(n)]
    start = m.rings3([ring(.8, -3, r * .3), ring(.8, 2, r * .3), ring(.74, 3, r * .24), ring(.36, 3), ring(.3, 1.2)], GOLD, cap="4a2412")
    for i in range(start, start + n):
        m.inks[i] = GOLD_DARK


def watch_pin(m):
    """Turquoise clock on the beret. Tilt its bezel with the sloping felt."""
    def at(u, v, lift):
        return m.xyz(12 + .97 * u - .05 * v + .22 * lift, -74 + .22 * u + .22 * v - .95 * lift, 157 + .97 * v + .22 * lift)

    def ring(r, lift):
        return [at(r * sin(tau * i / 12), -r * cos(tau * i / 12), lift) for i in range(12)]

    start = m.rings3([ring(14, -9), ring(15, 2), ring(13.6, 4.3), ring(11.3, 4.3), ring(10.4, 3), ring(8, 3.6)], GOLD, cap="136860")
    for i in range(12):
        m.inks[start + i] = GOLD_DARK
        m.inks[start + 12 + i] = "ffe691" if i in (0, 9, 10, 11) else "d49737"
        m.inks[start + 36 + i] = "67371c"
        m.inks[start + 48 + i] = ("1b887c", "41b7a4", "268b85", "72d8bd")[i % 4]

    # Each hand is a tapered strip, pinned to the enamel by a brass boss.
    for dx, dy in ((-5.5, -4), (4.5, -7.8)):
        side = at(-dy, dx, 0) - at(0, 0, 0)
        side.normalize()
        m.rings3([[at(x, y, h) + side * w for x, y, w in ((0, 0, -1.35), (dx, dy, -.9), (dx, dy, .9), (0, 0, 1.35))]
                  for h in (3, 5)], "ffea9a")
    m.rings3([ring(2.3, 4), ring(2.3, 5.8)], GOLD)


def head(body):
    rows = [(158, 47, 53, 47, 0), (178, 54, 59, 51, 0), (200, 57, 61, 52, 0), (217, 57, 60.5, 51, 0), (233, 56.5, 60, 47, 3), (247, 52, 59, 38, 8), (259, 42, 56.5, 25, 11),
            (269, 26, 53, 7, 12), (275, 10, 48, -12, 12)]
    m = skull(K, body, rows, [(225, 2.4, .3), (231, 4, 4), (236.5, 5.6, 10.5), (239, 5.4, 7), (241.5, 4, .2)],
              lambda i, y: y >= 178 and i <= 4 if y < 200 else i <= 6 if y < 269 else True)
    m.__class__ = Worn
    eye(m, SHEETS[K]["lids"])
    # Sink only the ear roots into the skull, leaving the rolled edges clear of the bob.
    base, first = len(m.verts), len(m.tiles)
    ear(m, 61.5, -.5, 220, 1.06)
    for i, q in enumerate(m.verts[base:]):
        if i % 36 < 9:
            q.x *= .87
    m.tiles[first:] = ["plain"] * (len(m.tiles) - first)
    # A raised brow on his left, over the higher corner of his smile.
    base = len(m.verts)
    brows(m, [(35, 205.5), (30, 201.5), (24, 199.5), (16, 200), (9, 202)], [(34.5, 207), (30, 204.5), (24, 204), (16, 204.5), (9.7, 205.2)], "913310")
    for q in m.verts[base:]:
        if q.x > 0:
            q.z += 1.7

    # A thick bob: a choppy fringe under the beret, broad sidelocks right before the ears, long locks down to the nape.
    hair = Hair(m, [(168, 54, 60, 55), (184, 60, 66, 64), (204, 63.5, 68, 69), (224, 63, 66, 70), (240, 61, 63, 68), (256, 56, 58, 62), (270, 48, 53, 54), (284, 41, 49, 46)], HAIR_DARK)
    back = [(81, 228), (85, 205), (90, 202), (97, 204), (100, 240), (107, 252), (115, 267), (126, 263), (139, 273), (151, 269), (166, 275)]
    hair.shell([(-180, 271)] + [(-a, y) for a, y in back[::-1]] + [(-74, 250), (-66, 244), (-59, 226), (-49, 223), (-42, 205), (-34, 199), (-25, 192), (-14, 186), (-1, 192), (8, 194), (17, 192), (29, 193), (39, 199),
               (50, 220), (59, 224), (66, 244), (74, 250)] + back + [(180, 271)], ridge=2.4)
    for a0, a1, a2, y2, w in [(-7, -25, -36, 199, 11), (-22, -42, -48, 225, 13), (-38, -55, -57, 229, 10),
                               (-18, -4, 9, 196, 13), (-3, 14, 23, 191, 10), (15, 34, 43, 208, 12), (28, 46, 53, 227, 12)]:
        m.lock([hair.at(a0, 172, -4), hair.at((a0 + a1) / 2, 185, -3), hair.at(a1, (188 + y2) / 2 + 2, 3), hair.at(a2, y2, 1.5)], w, 7, (0, 10, 200), dark="c08878")
    for s, _ in SIDES:
        m.lock([hair.at(s * 67, 184, -3), hair.at(s * 71, 210, 2), hair.at(s * 75, 239, 4), hair.at(s * 72, 263, 3)], 13, 7, (0, -10, 210), dark="c08878")
        m.lock([hair.at(s * 114, 196, -3), hair.at(s * 111, 222, 2), hair.at(s * 112, 250, 4), hair.at(s * 118, 270, -1)], 14, 7, (0, 10, 220), dark="c08878")
    # Broad, staggered clumps turn back in under the ears and towards the nape.
    for a, tip, y, w in [(178, 185, 280, 19), (157, 164, 276, 17), (-159, -149, 274, 16), (140, 143, 268, 15),
                         (-140, -136, 279, 18), (123, 132, 276, 17), (-122, -118, 265, 13)]:
        m.lock([hair.at(a, 200, -8), hair.at(a - 3, 219, .5), hair.at(a, 253, 5), hair.at(tip, y, -2)], w, 8, (0, 10, 220), dark="c08878")

    # The beret: a band round the head, a wide soft disc that sags backwards and to the right.
    m.hat = len(m.polys)
    n = 16
    path = [(0, 1, 188, 55, 60, 9), (0, 1, 193, 64.5, 69.5, 9), (0, 1, 192, 68, 73, 9), (-1, 2, 180, 69.5, 74, 9), (-5, 6, 176, 83, 84, 11), (-10, 11, 164, 92, 93, 14), (-14, 16, 148, 89, 88, 17), (-17, 18, 133, 74, 74, 18),
            (-18, 17, 122, 53, 53, 17), (-18, 15, 115, 29, 29, 15), (-18, 15, 114, 8, 8, 15)]
    m.ring0 = len(m.verts)
    start = m.rings3(bend(m, path, n), cap="ffffff")
    for k, q in enumerate(m.verts[-len(path) * n:]):        # soft folds: the disc droops to the right and is never quite round
        j, i = divmod(k, n)
        if 4 <= j <= 8:
            t = tau * i / n
            q.z -= 5 * max(0, -sin(t)) + 2.4 * sin(3 * t + j)
    m.wrap(start, n, "hat", [0, .03, .07, .22, .36, .66, 1, None, None, None, None], 0)
    m.inks[start + 10 * n] = "4c5620"       # the lining
    k = sum(len(f) for f in m.polys[:start + 6 * n])        # the crown is cut from one flat piece, so its pixels do not pinch
    for i in range(start + 6 * n, start + 10 * n + 2):
        f = m.polys[i]
        flat = [m.verts[q] for q in f]
        if i != start + 10 * n:
            m.coords[k:k + len(f)] = [island_uv(K, "crown", .5 + (q.x + 15) / 190, .5 - (q.y - 16) / 190) for q in flat]
        k += len(f)
    for i in range(start, start + n):
        m.inks[i] = "565a30"
    m.box(-18, 15, 112, 2.6, 2.6, 4.5, "4c5620")            # the little stalk
    watch_pin(m)
    return m


def tool_bag(m):
    """A leather satchel tipped round the hip. Keep the whole kit within the
    rig's 120 mm rigid group, including the spanner and screwdriver."""
    base = len(m.verts)
    m.box(0, 0, 414.5, 16.3, 10.5, 12.5, "ffffff", "pouch")
    m.box(0, 0, 402.2, 14.4, 7.3, 1.1, "411b11")
    flap = [(-16, 403), (16, 403), (16, 410), (4, 417), (-4, 417), (-16, 410)]
    start = m.rings3([[m.xyz(x, d, y) for x, y in flap] for d in (-8, -11.8)], "602513", cap="b6582b")
    m.inks[start] = "c77943"
    m.box(0, -12, 416, 3, 1.6, 3.6, GOLD)

    # A small bevel catches light on the spanner jaws. The screwdriver has
    # a brass ferrule between its blue-green handle and the steel shaft.
    half = [(2.8, 0), (2.8, 10), (7, 13.5), (8.4, 20), (5, 25.5), (3.4, 19)]
    shape = [*half, *[(-u, v) for u, v in half[::-1]]]
    m.rings3([[m.xyz(-7 + u * k - v * .13, e, 410 - v - u * .13) for u, v in shape]
              for e, k in ((-2.8, .84), (-1.8, 1), (2, 1))], "657989", cap=STEEL)
    m.limb([(6, 0, 410, 2, 2), (7, 0, 396, 2, 2)], n=6, ink=STEEL)
    m.limb([(7, 0, 399, 3.3, 3.3), (7, 0, 395, 3.3, 3.3)], n=6, ink=GOLD)
    m.limb([(7, 0, 396, 3, 3), (7.4, 0, 393, 4.6, 4.6), (8.4, 0, 386.5, 4.8, 4.8), (8.5, 0, 384.5, 3, 3)], n=6, ink="259989")
    for q in m.verts[base:]:
        q.x, q.y = -37.5 + .94 * q.x + .342 * q.y, -46.5 - .342 * q.x + .94 * q.y
        q.z += 7


def body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    m.hem = SOLE - 507
    m.loft([(240, 18, 19, 18), (264, 19, 20, 20), (285, 21, 21, 23), (300, 25, 22, 26)], n=12, power=1, ink=SKIN)
    start = gown(m, GOWN, "gown", "123c28", "trim", high=10, pleat=(438, 8))
    # Wrap from the top ring of the binding, so both rows sample the trim.
    m.ring0 += len(GOWN) * 16
    m.wrap(start + len(GOWN) * 16, 16, "trim", [0, 1])
    # A kerchief knotted round the neck fills the open vest.
    m.wrapped(m.loft, [(284, 21, 23, 24), (281, 26, 28, 29), (287, 31, 32, 33), (296, 33, 31, 34), (297, 26, 26, 28)], "scarf", [0, .2, .5, .9, 1], 12, power=1, cap="3a2c14")
    line = lambda y, half: [(a * half, y) for a in (-1, -.55, 0, .55, 1)]
    panel(m, GOWN, [line(293, 46), line(303, 30), line(315, 19), line(327, 8), line(335, 1)], "scarf", lift=3.4, edge="3a2c14")
    # The front fold clears the leading knee on the run. Keep all the rigid
    # belt hardware above that fold, even on the tool side.
    belt(m, GOWN, 396, 417, wide=15.5, out=5.5)
    # The strap runs from the pouch over the shoulder, between kerchief and sleeve, and down the back to the belt.
    turn = lambda x, y: degrees(asin(min(1, abs(x) / between(GOWN, y)[0]) ** (1 / .9))) * (1 if x > 0 else -1)
    front = [(-32, 409, 1.5), (-26, 396, 2.6), (-15, 383, 3.6), (-3, 363, 3.6), (9, 344, 3.6), (20, 326, 3.6), (29, 310, 3.8)]
    behind = [(28, 311, 3.8), (16, 329, 3.6), (3, 348, 3.6), (-10, 367, 3.6), (-23, 388, 3.6), (-31, 399, 2.6), (-36, 409, 1.5)]
    shoulder = [(50, 300.5, 4.4), (70, 295.5, 5), (90, 294, 5), (110, 295.5, 5), (130, 300.5, 4.4)]
    grid = strap(m, GOWN, [(turn(x, y), y, k) for x, y, k in front] + shoulder + [(180 - turn(x, y), y, k) for x, y, k in behind])
    adjuster(m, grid, len(front) + len(shoulder) + 2)
    x, d, y = on_rows(GOWN, 0, 359, 5)
    cog(m, -.5, d, y, 9)
    tool_bag(m)
    return m


def arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 53, 0, SOLE - 317), body)
    sleeve(m, s, [(-41, 0, 306, 7, 10, -.95, .3), (-52, 0, 304, 15, 20, -.75, .66), (-63, 0, 312, 23, 26, -.4, .92), (-69, 0, 328, 26.5, 29, -.2, 1), (-75, 0, 350, 26, 28.5, -.12, 1), (-78, 0, 368, 22, 25, -.1, 1)],
           "sleeve", [0, .12, .3, .54, .8, 1], cap="4a3a20")
    sleeve(m, s, [(-78, 0, 366, 17, 19, -.1, 1), (-78, 0, 364, 25, 28, -.1, 1), (-79.5, 0, 372, 28, 31, -.1, 1), (-81, 0, 384, 26.5, 29.5, -.1, 1), (-81, 0, 385, 15, 17, -.1, 1)], "roll", [0, .05, .4, .95, 1], cap="4a3a20")
    m.limb(flip([(-79, 0, 372, 16, 18, -.1, 1), (-83, -1, 392, 15.4, 17.2, -.12, 1), (-86, -2.4, 410, 14, 16, -.12, 1)], s), n=8, ink=SKIN)
    sleeve(m, s, [(-85, -2, 402, 14, 15.6, -.1, 1), (-85, -2, 400, 21.4, 23.4, -.1, 1), (-86.4, -2.8, 409, 20.6, 22.6, -.1, 1), (-89.6, -5, 431, 17.6, 19.6, -.1, 1), (-92, -7.6, 449, 15, 18, -.1, 1),
                  (-93.4, -8.6, 461, 14.6, 20.6, 0, 1), (-92.6, -9, 474, 13, 21.2, 0, 1), (-91.6, -9, 481, 9, 16.6, 0, 1)], "bracer", [0, .04, .16, .44, .66, .8, .95, 1], cap="2a0f0a")
    first = len(m.tiles)
    fist(m, s, 93, -9, 453, palm=False)
    m.tiles[first:] = ["plain"] * (len(m.tiles) - first)        # knuckles keep their planes
    return m


def build():
    b = body()
    legs = [leg(Worn(K, "leg_" + side, (s * patterns[K].joints[3], 0, b.pivot.z), b), s, 30.5, 446, 576, SOLE, wide=.98, thigh=.95) for s, side in SIDES]
    return [b, head(b), *[arm(s, side, b) for s, side in SIDES], *legs]
