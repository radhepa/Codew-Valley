"""Lord Chuck: hair swept back in black spikes, waxed moustache, red scarf, navy coat split before and behind, ledger.

Measured from art/specs/sheets/lord_vane.png, painted by paint_lord_vane.py. Units and axes are those of drawn_cast.py:
x from the spine (+ is the character's left), depth (negative is the front), y down the sheet.
"""
from math import asin, degrees
from turn_models import SIDES, Piece
from valley_mesh import V, tr
from turn_patterns import patterns
from drawn_cast import skull, eye, ear, on_loft
from drawn_player import Worn
from drawn_sheets import SHEETS
from drawn_paint import island_uv
from drawn_parts import Hair, bead, cowl, jewel, leaf, leg, on_rows, sash, sleeve
from paint_lord_vane import ISLANDS

K = "lord_vane"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
HAIR_DARK, NIGHT = "0b0a14", "120c1a"
RIBBON, RIBBON_LIGHT = "84101c", "a81a28"
HIDE, HIDE_DARK, GILT, PAGE, PAGE_DARK = "5a1626", "42101e", "d8a040", "e2cfa2", "b89c6c"
SILVER, SILVER_DARK = "c4c0b8", "77706c"

# y, half width, front, back
GOWN = [(296, 22, 22, 24), (305, 38, 29, 31), (315, 50, 35, 36), (332, 56, 42, 39), (352, 56.5, 46.5, 39), (374, 54, 46.5, 37), (394, 51, 45, 35), (412, 49, 44, 34), (440, 50, 45, 35),
        (454, 54, 48.5, 40), (476, 60.5, 54.5, 47), (502, 67.5, 60, 54), (530, 74, 65, 61), (552, 78.5, 68.5, 66)]


class Mane(Hair):
    """Hair whose paint keeps the pixel size of the cloth: each facet takes only as much of the island as it is wide."""

    def shell(self, line, *args, **kw):
        k = len(self.m.coords)
        start = super().shell(line, *args, **kw)
        x, y, w, h = ISLANDS[self.key]
        for f in self.m.polys[start:]:      # wind the island round the head twice
            for i in range(k, k + len(f)):
                u, v = self.m.coords[i]
                self.m.coords[i] = ((x + 2 + abs((u * 512 - x - 2) * 2 / (w - 4) % 2 - 1) * (w - 4)) / 512, v)
            k += len(f)
        return start

    def spine(self, points, at=0):
        """A solid lock along a bent path: a flat hexagon with a ridge on top, closed to a point at its tip.
        points: x, depth, y, half width, height. at: where on the island its strands are taken from."""
        m = self.m
        pts = [m.xyz(*q[:3]) for q in points]
        start = len(m.polys)
        rings, mid = [], m.xyz(0, 4, 190)
        for i, (q, (*_, w, h)) in enumerate(zip(pts[:-1], points)):
            along = (pts[i + 1] - pts[max(0, i - 1)]).normalized()
            up = q - mid
            up = (up - along * up.dot(along)).normalized()
            side = along.cross(up).normalized()
            rings.append([m.vertex(q + side * (w * a) + up * (h * b)) for a, b in ((-1, -.35), (-.5, .6), (.08, 1), (.6, .55), (1, -.35), (0, -.95))])
        last = m.vertex(pts[-1])
        n, long = 6, [0]
        for a, b in zip(pts, pts[1:]):
            long.append(long[-1] + (b - a).length)
        wide = max(q[3] for q in points) * .83 / 126       # a texel of hair is as large as a texel of cloth
        tints = ("b4b4cc", "ffffff", "ffffff", "c4c4d8", "ffffff", "bcbcd0")
        # Keep the entire lock on one stretch of the island. Wrapping in the middle of a facet makes hairline stripes.
        start_u = .04 + (at % 1) * (.92 - 3 * wide)
        uv = lambda i, j, low=False: island_uv(K, self.key, start_u + wide * i * .5, min(1, long[j] * .83 / 120) * (.32 if low else 1) + .17 * low)
        for j, (a, b) in enumerate(zip(rings, rings[1:])):
            for i in range(n):
                e = (i + 1) % n
                m.facet((a[i], a[e], b[e], b[i]), tints[i], [uv(i, j, i > 3), uv(i + 1, j, i > 3), uv(i + 1, j + 1, i > 3), uv(i, j + 1, i > 3)])
        for i in range(n):
            j = len(rings) - 1
            m.facet((rings[-1][i], rings[-1][(i + 1) % n], last), tints[i], [uv(i, j, i > 3), uv(i + 1, j, i > 3), uv(i + .5, j + 1, i > 3)])
        m.facet(rings[0][::-1], self.dark)
        self._keep(start)
        return start


def head(body):
    rows = [(146, 42, 48, 44, 0), (164, 48, 55, 48, 0), (186, 50.5, 58, 50, 0), (206, 50.5, 58, 49, 0), (222, 49, 57.5, 46, 3), (238, 44.5, 57, 37, 7), (252, 36.5, 55.5, 25, 10),
            (266, 25.5, 53.5, 11, 12), (278, 14, 51, -6, 12), (285.5, 5.5, 47, -16, 12)]
    m = skull(K, body, rows, [(203, 2.6, .5), (212, 3.6, 6.5), (221, 4.2, 12.5), (229, 5, 17), (235, 5.6, 19), (238.6, 4.8, 11.5), (241, 3.2, .3)],
              lambda i, y: i <= 5 if y < 206 else i <= 6 if y < 278 else True)
    m.__class__ = Worn
    eye(m, SHEETS[K]["lids"])
    first_ear = len(m.tiles)
    ear(m, 56.5, 6, 206, 1.05)
    m.tiles[first_ear:] = ["plain"] * (len(m.tiles) - first_ear)
    # One incredulous arch over the more level, appraising brow.
    for s, arch in ((-1, [(40, 186, 1.8), (32, 176, 5), (25, 176.8, 5.8), (16, 181, 6), (8, 187, 5.1)]),
                    (1, [(40, 193, 1.6), (33, 184, 4.6), (26, 185.5, 5.6), (17, 189, 6.2), (8, 193, 5.5)])):
        grid = [[m.xyz(s * x, m.surface(x, y + h * k) - (1.4 + 1.55 * k), y + h * k) for x, y, h in arch] for k in (0, 1)]
        m.slab(grid, lambda q: q + V((0, 3.4, 0)), HAIR_DARK)
    for s, _ in SIDES:      # the waxed moustache: two full wings that droop, run out level and curl up at the tips
        path = [(-1, 239, 2.2, 2), (5, 240.2, 3.8, 3.4), (13, 243.4, 4.4, 3.6), (21, 246 - s * .65, 3.4, 2.8), (28.5, 246 - s, 2.5, 2.2), (34, 242 - s, 2, 1.8), (35.4, 236.8 - s, 1.5, 1.4), (31.3, 235 - s, .5, .5)]
        m.limb([(s * x, m.surface(max(x, 0), y) - 2.8, y, r, w) for x, y, r, w in path], n=5, ink=HAIR_DARK)

    # A widow's peak. Broad locks are combed over the crown, and run out behind in long spikes that all sweep up and back.
    hair = Mane(m, [(108, 12, 12, 22), (113, 30, 32, 38), (121, 43, 47, 50), (133, 53, 57, 59), (150, 56, 59.5, 62), (172, 57, 60.5, 64), (196, 56.5, 61, 64), (220, 54, 60, 60), (240, 47, 55, 52), (262, 35, 48, 41)], HAIR_DARK)
    side = [(12, 167), (24, 158), (36, 157), (48, 164), (58, 180), (66, 212), (73, 227), (80, 203), (90, 197), (99, 203), (106, 236), (117, 248), (129, 242), (141, 251), (154, 243), (167, 248)]
    hair.shell([(-180, 243)] + [(-a, y) for a, y in side[::-1]] + [(0, 176)] + side + [(180, 243)], ridge=2.4, levels=(0, .19, .4, .69, 1))
    for i, (a, y, w) in enumerate([(56, 172, 13), (-56, 172, 13), (38, 156, 15), (-38, 156, 15), (19, 159, 15), (-19, 159, 15), (0, 173, 16)]):
        lift = 1 + i * .25
        (x0, d0, y0), (x1, d1, y1), (x2, d2, y2), (x3, d3, y3) = hair.at(a, y, -2.5), hair.at(a, y - 13, lift), hair.at(a, (y + 128) / 2, lift + 1), hair.at(a, 124, lift + .5)
        hair.spine([(x0, d0, y0, w * .34, 1.5), (x1, d1, y1, w * .92, 5), (x2, d2, y2, w, 6), (x3, d3, y3, w * .94, 6), (x3 * .72, d3 * .5 + 2, 103 + abs(a) / 9, w * .8, 6), (x3 * .6, 34, 104, 4, 4)], at=i * .13)
    sweep = [((3, -8, 118), 26, (22, 74, 70)), ((-25, -4, 124), 21, (-38, 76, 94)), ((29, -4, 126), 21, (56, 72, 96)),
             ((40, 0, 150), 21, (80, 48, 117)), ((-40, 0, 150), 21, (-74, 54, 124)), ((-9, 26, 138), 27, (-16, 102, 114)),
             ((23, 24, 152), 25, (44, 98, 138)), ((-31, 24, 162), 23, (-54, 94, 152)), ((4, 34, 172), 26, (10, 108, 158)),
             ((42, 18, 180), 20, (69, 72, 162)), ((-42, 18, 186), 20, (-67, 74, 170)), ((26, 34, 192), 23, (42, 96, 184)), ((-12, 40, 186), 25, (-24, 104, 184)),
             ((-34, 28, 206), 18, (-52, 78, 208)), ((9, 42, 208), 21, (16, 92, 210))]
    for i, ((x, d, y), w, (x1, d1, y1)) in enumerate(sweep):
        at = lambda t, sag=0: (x + (x1 - x) * t, d + (d1 - d) * t, y + (y1 - y) * t + sag)
        hair.spine([(*at(0), w * .8, w * .34), (*at(.34, 4), w, w * .5), (*at(.68, 3), w * .62, w * .34), (x1, d1, y1, 0, 0)], at=i * .17)
    # Behind the ears full locks turn outwards, clear of the scarf. The rest is a queue, tied with a ribbon.
    for s, _ in SIDES:
        for i, (x, d, x1, d1, y1, w) in enumerate([(47, 34, 58, 52, 258, 13), (52, 20, 67, 30, 262, 13)]):
            hair.spine([(s * x * .9, d, 190, w * .6, 4), (s * (x + 3), d + 5, 214, w, 7), (s * (x + 7), d + 9, 236, w * .86, 6), (s * x1, d1, y1, 0, 0)], at=.2 + i * .3)
    hair.spine([(0, 46, 206, 20, 6), (0, 58, 222, 17, 9), (0, 66, 236, 8, 7), (0, 74, 240, 0, 0)], at=.5)
    hair.spine([(0, 60, 234, 6, 6), (1, 76, 250, 13, 11), (3, 84, 272, 14, 11), (5, 86, 294, 10, 8), (9, 80, 318, 0, 0)], at=.1)
    m.limb([(0, 61, 232, 9, 9.6), (0, 65, 236, 10, 10.6), (0, 69, 240, 9, 9.6)], n=8, ink=RIBBON)
    for s, _ in SIDES:
        leaf(m, (0, 72, 236), (s * 25, 80, 226 + s), 7, RIBBON, up=(0, 1, 0), lift=3, light=RIBBON_LIGHT)
        leaf(m, (0, 72, 238), (s * 20, 88, 264 + s * 3), 5, RIBBON, up=(0, 1, 0), lift=2, light=RIBBON_LIGHT)
    bead(m, 0, 78, 236, 4.4, GILT, n=4)
    return m


def line(points, y):
    """The value at a height of a list of (y, value)."""
    (y0, v0), (y1, v1) = next((q for q in zip(points, points[1:]) if q[1][0] >= y), (points[-2], points[-1]))
    return v0 + (v1 - v0) * max(0, min(1, (y - y0) / (y1 - y0)))


FRONT = [(438, .6), (470, 8.5), (502, 16.5), (532, 23.5), (563, 31)]        # half the opening, in front and behind
VENT = [(484, .3), (516, 5), (563, 12)]


def skirt(m):
    """The coat below the belt, in one solid with its openings: the edges are corners of the cloth, so no stride can part them.
    Going round one half: lining, red edge, folds, red edge of the vent, lining."""
    folds = 7
    rows = [r for r in GOWN if r[0] >= 440]
    last = rows[-1]
    rows = [(430, *rows[0][1:]), *rows[:3], (484, 63, 56, 49.5), *rows[3:]]
    grown = lambda y, g: (y, *(v + g for v in last[1:]))
    outer = [*rows, grown(552.4, 1.4), grown(563, 3)]
    full = [*outer, grown(563.4, -1), grown(552, -7), grown(538, -20)]

    def bearing(row, x, back):
        a = degrees(asin(min(1, x / row[1]) ** (1 / .9)))
        return 180 - a if back else a

    grid = []
    for j, row in enumerate(full):
        y = min(row[0], 563)
        inner = j > len(outer)
        f, b = line(FRONT, y), line(VENT, y)
        open_f, open_b = max(0, min(1, (y - 436) / 26)), max(0, min(1, (y - 484) / 20))
        edge = 3 + 3.6 * open_f, .4 + 5 * open_b
        a0, a1 = bearing(row, f, False), bearing(row, f + edge[0], False)
        b1, b0 = bearing(row, b + edge[1], True), bearing(row, b, True)
        deep = 0 if inner else 1
        ledge = max(0, row[1] - last[1]) * deep if j >= len(rows) else 0       # the hem band stands out, the lining does not
        half = [(0, -5 * open_f * deep - ledge, 0), (a0, -5 * open_f * deep - ledge, 0), (a0, 2 * deep, 0), (a1, 1.6 * deep, 0)]
        sink = 9 * max(0, min(1, (y - 440) / 90)) * (j < len(full) - 1)
        half += [(a1 + (b1 - a1) * (i + (.62 if i % 2 else .38 if i else 0)) / folds, -sink if i % 2 else 0, 0) for i in range(folds)]
        half += [(b1, 1.6 * open_b * deep, 0), (b0, 2 * open_b * deep, 0), (b0, -4 * open_b * deep - ledge, 0), (180, -4 * open_b * deep - ledge, 0)]
        ring = []
        for a, g, _ in half:
            x, d, yy = on_rows([row, (row[0] + 1, *row[1:])], a, row[0], g)
            # Cut up the back of the tails over the rising boot. Keep the piping and facing on that same curve.
            flare = max(0, min(1, (yy - 480) / 72))
            lift = 24 * flare * max(0, min(1, (40 + d) / 76))
            ring.append(m.xyz(x, d + 4 * flare * max(-1, min(1, d / 48)), yy - lift))
        ring += [m.xyz(-x, d, yy) for x, d, yy in ((q.x, q.y, SOLE - q.z) for q in ring[-2:0:-1])]
        # Where a vent closes its two sides become a single vertex.
        ids = []
        for q in ring:
            ids.append(ids[-1] if ids and (q - m.verts[ids[-1]]).length < .001 else m.vertex(q))
        grid.append((ids, [a for a, *_ in half] + [360 - a for a, *_ in half[-2:0:-1]]))
    h = len(half) - 1       # facets in one half
    kinds = ["lining", "wall", "edge"] + ["cloth"] * (h - 6) + ["edge", "wall", "lining"]
    kinds += kinds[::-1]
    n = len(kinds)
    for j, ((hi, ha), (lo, la)) in enumerate(zip(grid, grid[1:])):
        y0, y1 = full[j][0], full[j + 1][0]
        for i, kind in enumerate(kinds):
            t = (i + 1) % n
            ids = tuple(dict.fromkeys((hi[i], lo[i], lo[t], hi[t])))
            if len(ids) < 3:
                continue
            behind = h // 2 < (i if i < h else n - 1 - i)
            # The rear seam is the right edge of the island on one tail and the left edge on the other.
            turns = [(q / 360 + .5) if i < h else (q / 360 - .5) for q in (ha[i], la[i], la[t] or 360 * (t == 0), ha[t] or 360 * (t == 0))]
            v = [(y - 296) / 256 for y in (y0, y1, y1, y0)]
            if j >= len(outer) - 1:
                # Fold the dark facing under the piping, right around both vents.
                m.facet(ids, "261729" if j == len(outer) - 1 else NIGHT)
            elif kind in ("lining", "wall") and (not behind or y0 >= 484):
                m.facet(ids, "ffffff", [island_uv(K, "lining", .5 + m.verts[q].x / 80, (SOLE - m.verts[q].z - 430) / 134) for q in ids])
            elif j == len(outer) - 2 or kind == "edge" and (not behind or y0 >= 484):
                along = [u * 2 % 1 for u in turns] if kind == "cloth" else [(y - 430) / 140 for y in (y0, y1, y1, y0)]
                m.facet(ids, "ffffff", [island_uv(K, "trim", u, .5) for u in along])
            else:
                m.facet(ids, "ffffff", [island_uv(K, "gown", u, q) for u, q in zip(turns, v)])
    m.facet(tuple(dict.fromkeys(grid[0][0])), NIGHT)
    # Close the sloping lining around a raised centre so the triangles flex with each side.
    centre = m.at(0, 0, 511)
    rim = list(dict.fromkeys(grid[-1][0]))
    for a, b in zip(rim, rim[1:] + rim[:1]):
        m.facet((centre, b, a), NIGHT)


def waist(m):
    """Bevelled silver frame with a tongue hinged at the right edge."""
    rows = [(412, 45, 40, 30), (412.4, 53.5, 48.5, 38.5), (439.6, 54.5, 49.5, 39.5), (440, 46, 41, 31)]
    m.wrapped(m.loft, rows, "belt", [0, .05, .95, 1], 16, power=.9)

    def rim(w, h, d):
        return [m.xyz(w * x, d, 426 + h * y) for x, y in
                ((-.81, -1), (.81, -1), (1, -.74), (1, .74), (.81, 1), (-.81, 1), (-1, .74), (-1, -.74))]

    m.rings3([rim(18, 15, -45), rim(18, 15, -52), rim(16.6, 13.6, -54), rim(12, 9, -54), rim(11.5, 8.5, -51)],
             SILVER, cap="451920")
    m.box(6, -53, 426, 9, 1.8, 2.1, "a69c8a")


def body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    m.hem = SOLE - 563
    m.loft([(246, 16, 18, 16), (268, 17, 19, 18), (290, 20, 20, 23), (304, 25, 22, 26)], n=12, power=1, ink=SKIN)
    chest = [r for r in GOWN if r[0] <= 440]
    m.wrapped(m.loft, chest, "gown", [(r[0] - 296) / 256 for r in chest], 16, power=.9, cap=NIGHT)
    skirt(m)
    for s, _ in SIDES:
        sash(m, GOWN, [(s * 35, 326), (s * 26, 344), (s * 16, 366), (s * 7, 386), (s * 1.5, 397)], [], half=2.2, lift=2.1, key="stitch")
    on = lambda x, y, k: (x, -on_loft(GOWN, .9, abs(x), y, False) - k, y)
    for s, _ in SIDES:      # the clasp of the company hangs between the cords on two chains
        m.limb([(*on(s * 5, 356, 2), 1.5, 1.5), (*on(s * 13, 355, 2), 1.5, 1.5), (*on(s * 22, 350, 2.4), 1.5, 1.5)], n=4, ink=SILVER_DARK)
    jewel(m, 0, on(0, 358, 0)[1], 358, 7.4, 8.6, ("8a1420", "c02836", "e0505a", "a81c2a", "6a0e18", "8a1420", "b82432"), rim=SILVER, n=6, depth=6)
    leaf(m, on(0, 391, 2.5), on(0, 404, 2.5), 5.3, SILVER_DARK, lift=3, light=SILVER, thick=3)
    collar = len(m.verts)
    cowl(m, 264, k=.98, front=29, back=8, cap="4a0a12")
    for q in m.verts[collar:]:      # dip the upper folds clear of the pointed chin
        q.z -= 25 * max(0, min(1, -q.y / 35)) ** 2 * max(0, min(1, (q.z - (SOLE - 338)) / 66))
    waist(m)
    return m


def binding(hand):
    """Ledger frame in the hand. Its top edge runs between the thumb and four fingertips."""
    return tr(hand.palm + V((5, 3, -51)), (-6, -8, -8))


def fingers(m, s):
    # The palm doubles as the grip pivot. Keep it fixed for both the book and the armature.
    m.palm = m.xyz(s * (104.6 - 3 * 1.02), -10.5 - 9 * 1.02, 462 + 27 * 1.02)
    if s < 0:
        for j, length in enumerate((.83, .96, 1, .94)):
            path = [(6.5, 18, 6.4), (7, 30, 6.8), (-1, 37, 6.5), (-10.5, 31, 5.9), (-9, 23, 4.7)]
            m.limb([(-105 - x, 3.7 - 9.7 * j, 480 + (y - 18) * length, r, 5.1) for x, y, r in path], n=6, ink=SKIN)
        m.limb([(-104, -25, 470, 7, 7), (-95, -32, 477, 7.4, 7), (-95, -33, 486, 7, 6.6), (-99, -30, 492, 5, 5)], n=6, ink=SKIN)
        return

    T = binding(m)

    def digit(path):
        rows = []
        for x, d, z, r, w in path:
            a, b, c = T((x, d, z))
            rows.append((a, b, SOLE - c, r, w))
        m.limb(rows, n=6, ink=SKIN)

    for j, end in enumerate((40, 36.5, 35, 37)):
        d = 14.4 - 9.6 * j
        digit([(5, d, 62, 5.8, 5), (12, d, 54, 5.8, 5), (17.2, d, 48, 5.2, 5),
               (17.5, d, end + 4, 5.1, 4.9), (16, d, end, 4.2, 4.4)])
    digit([(-2, -10, 64, 7, 6.6), (-12, -15, 54, 7.1, 6.7), (-18, -14, 46, 6.4, 6.1), (-17, -9, 37, 5.2, 5.2)])


def arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 55, 0, SOLE - 315), body)
    sleeve(m, s, [(-38, 0, 305, 11, 16, -.95, .3), (-54, 0, 299.5, 21, 27, -.75, .66), (-67, 0, 310, 28, 31, -.4, .92), (-76, 0, 335, 28.6, 31.6, -.25, 1), (-82, 0, 362, 25, 28, -.2, 1), (-88, 0, 390, 22, 25, -.2, 1),
                  (-90, 0, 402, 20, 22, -.2, 1)], "sleeve", [0, .12, .26, .46, .68, .9, 1], cap=NIGHT)
    sleeve(m, s, [(-83, 0, 366, 18, 20, -.2, 1), (-83, 0, 365, 28.6, 31.6, -.2, 1), (-87.6, 0, 384, 27.6, 30.6, -.2, 1), (-87.6, 0, 385, 18, 20, -.2, 1)], "trim", [0, 0, 1, 1], cap=NIGHT)
    sleeve(m, s, [(-90, -1, 397, 17, 19, -.2, 1), (-90, -1, 396, 27, 29.6, -.2, 1), (-92, -2, 405, 26.4, 29, -.2, 1), (-97, -5, 431, 23.4, 26, -.2, 1), (-101, -8, 452, 20, 23, -.2, 1), (-101.4, -8, 453, 16.4, 19.4, -.15, 1),
                  (-104.6, -10, 470, 15, 21, 0, 1), (-104, -10.5, 483, 13.4, 21.6, 0, 1), (-103, -10.5, 490, 9, 17, 0, 1)], "bracer", [0, .04, .14, .38, .58, .62, .8, .95, 1], cap=NIGHT)
    # Sit the strap below the elbow so both edges turn with the forearm.
    sleeve(m, s, [(-97, -5, 430, 19, 21, -.2, 1), (-97, -5, 430.5, 25.2, 27.6, -.2, 1),
                  (-99, -6.4, 441, 23.8, 26.2, -.2, 1), (-99, -6.4, 441.5, 18, 20, -.2, 1)], "belt", [.3, .3, .7, .7], cap=NIGHT)
    bead(m, s * 98, -34.2, 436, 4.2, SILVER)
    fingers(m, s)
    return m


def ledger(hand):
    """The company's great ledger, carried by its upper edge. Across is x, the spine faces the front, z is up."""
    m = Piece(K, "ledger", hand.palm, hand)
    T = binding(hand)
    put = lambda pos, half, ink: m.block(pos, half, ink, T=T)
    put((0, 1, 0), (8.6, 30, 42), PAGE)
    for z in (-16, 14):      # quires, seen at the fore edge
        put((0, 1.4, z), (8.7, 30, 1), PAGE_DARK)
    m.lathe([(z, w, f) for z, w, f in ((-46, 10.4, 6.6), (-45, 11.8, 8), (45, 11.8, 8), (46, 10.4, 6.6))], HIDE_DARK, "hide", 6, lambda q: T(V(q) + V((0, -30, 0))))
    for z in (-31, 0, 31):
        m.lathe([(z - 3, 12.8, 9.4), (z + 3, 12.8, 9.4)], GILT, "hide", 6, lambda q: T(V(q) + V((0, -30, 0))))
    for s, _ in SIDES:
        put((s * 10.4, 1, 0), (1.9, 33, 46), HIDE)
        for t, _ in SIDES:
            put((s * 12.4, 2, t * 34), (.8, 23, 1.3), GILT)
            put((s * 12.4, 2 + t * 22, 0), (.8, 1.3, 34.5), GILT)
            for y in (-27, 30):
                put((s * 10.6, y, t * 41), (3, 7.2, 7.4), "494457")
                put((s * 13.6, y, t * 41), (.9, 2.6, 2.6), GILT)
            m.tube([(13 * s, 2, -19, 2.8), (13.4 * s, 2 + t * 10, -8, 2.8), (13.4 * s, 2 + t * 11, 9, 2.6), (13 * s, 2 + t * 18, 14, 1.4)], GILT, n=4, axis=(1, 0, 0), T=T)
            m.tube([(13 * s, 2 + t * 10, -3, 2.3), (13 * s, 2 + t * 17, 5, 1.3)], GILT, n=4, axis=(1, 0, 0), T=T)
        m.gem((s * 13, 2, 9), (2.6, 6.4, 13), GILT, n=4, T=T)
    put((2, 8, -51), (.9, 3.4, 9), RIBBON_LIGHT)       # a marker hangs out below
    return m


def build():
    b = body()
    arms = [arm(s, side, b) for s, side in SIDES]
    # Taper the concealed tops of the trousers inside the fitted waist, even with a knee fully raised.
    legs = [leg(Worn(K, "leg_" + side, (s * 32, 0, b.pivot.z), b), s, 32.5, 450, 594, SOLE, wide=.945, thigh=.49, edge="4a0a12", under=NIGHT) for s, side in SIDES]
    return [b, head(b), *arms, *legs, ledger(arms[1])]
