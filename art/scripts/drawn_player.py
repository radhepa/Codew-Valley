"""The founder. There is no turnaround of the player, only one small figure,
so the costume is modelled here and wrapped in the cloth of drawn_paint.py.
Units and axes are those of drawn_cast.py.
"""
from math import sin, cos, pi, radians, hypot
from valley_mesh import V
from turn_models import SIDES
from turn_patterns import patterns
from drawn_cast import Traced, skull, eye, ear, on_loft, band, flip, hand
from drawn_paint import island_uv

K = "player"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
GOLD, GOLD_DARK = "f2bd4c", "a86a22"


class Worn(Traced):
    def wrap(self, start, n, key, vs, front=0, ink=None):
        """Lay an island around rings made by rings3. vs: v of each ring, None for a plain ring gap."""
        k = sum(len(f) for f in self.polys[:start])
        for j, (a, b) in enumerate(zip(vs, vs[1:])):
            for i in range(n):
                f = self.polys[start + j * n + i]
                if a is not None and b is not None:
                    u = ((i - front) / n + .5) % 1
                    # rings3 may have flipped the winding of the whole solid
                    ids = {}
                    first = self.ring0 + j * n
                    for q in f:
                        r, c = divmod(q - self.ring0, n)
                        ids[q] = (u + (1 / n if c != i else 0), a if r == j else b)
                    self.coords[k:k + 4] = [island_uv(self.k, key, *ids[q]) for q in f]
                k += 4

    def wrapped(self, make, rows, key, vs, n, front=0, **kw):
        self.ring0 = len(self.verts)
        start = make(rows, n=n, **kw)
        self.wrap(start, n, key, vs, front)
        return start

    def sheet(self, start, rows, cols, key, box=(0, 0, 1, 1), edge="10183c"):
        """Lay an island over the outer face of a slab."""
        u0, v0, u1, v1 = box
        k = sum(len(f) for f in self.polys[:start])
        for i, f in enumerate(self.polys[start:], start):
            at = [divmod(q - self.ring0, cols) for q in f]
            if any(r >= rows for r, _ in at):
                self.inks[i] = edge
            if all(r < rows for r, _ in at):
                self.coords[k:k + len(f)] = [island_uv(self.k, key, u0 + (u1 - u0) * c / (cols - 1), v0 + (v1 - v0) * r / (rows - 1)) for r, c in at]
            k += len(f)

    def lock(self, points, width, thick, out=None, steps=5, dark="a9b0cc"):
        """A blade of hair through a few control points: ridged outside, keeled inside, ending in a point."""
        pts = [self.xyz(*q) for q in points]
        mid = self.xyz(0, 2, 200) if out is None else self.xyz(*out)

        def at(t):      # Catmull-Rom through the points
            t *= len(pts) - 1
            i = min(len(pts) - 2, int(t))
            t -= i
            a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
            return (b * 2 + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * .5
        rings = []
        for j in range(steps):
            t = j / steps
            p = at(t)
            along = (at(min(1, t + .08)) - at(max(0, t - .08))).normalized()
            up = p - mid
            up = (up - along * up.dot(along)).normalized()
            side = along.cross(up).normalized()
            w = width * (.74 + .26 * sin(pi * min(1, t * 1.9))) * (1 - t ** 2.2 * .92)
            h = thick * (1 - t * .75)
            rings.append([p - side * w, p + up * h, p + side * w, p - up * h * .55])
        tip = pts[-1]
        start = len(self.polys)
        ids = [[self.vertex(q) for q in ring] for ring in rings]
        last = self.vertex(tip)
        for j in range(steps):
            for i in range(4):
                u0, u1 = (0, .5) if i in (0, 2) else (.5, 1)
                ink = "ffffff" if i < 2 else dark
                e = (i + 1) % 4
                v0, v1 = j / steps, (j + 1) / steps
                if j + 1 < steps:
                    self.facet((ids[j][i], ids[j][e], ids[j + 1][e], ids[j + 1][i]), ink,
                               [island_uv(self.k, "hair", *q) for q in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))])
                else:
                    self.facet((ids[j][i], ids[j][e], last), ink,
                               [island_uv(self.k, "hair", *q) for q in ((u0, v0), (u1, v0), ((u0 + u1) / 2, v1))])
        self.facet(ids[0][::-1], dark, [island_uv(self.k, "hair", .5, 0)] * 4)
        n = len(self.polys)
        before = self.polys[start:]
        self.outward(start)
        if self.polys[start:] != before:    # keep each corner on its own paint
            k = sum(len(f) for f in self.polys[:start])
            for f in self.polys[start:n]:
                self.coords[k:k + len(f)] = self.coords[k:k + len(f)][::-1]
                k += len(f)

    def box(self, x, d, y, w, t, h, ink, key=None):
        """A small block with bevelled ends: buckles, buttons and pouches."""
        ring = lambda yy, g: [self.xyz(x + a * w * g, d + b * t * g, yy) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        self.ring0 = len(self.verts)
        s = self.rings3([ring(y - h, .9), ring(y - h * .75, 1), ring(y + h * .8, 1.04), ring(y + h, .9)], ink)
        if key:
            k = sum(len(f) for f in self.polys[:s])
            for f in self.polys[s:]:
                for i, q in enumerate(f):
                    p = self.verts[q]
                    self.coords[k + i] = island_uv(self.k, key, .5 + (p.x - x) / (2.2 * w), .5 + (self.p.sole - p.z - y) / (2 * h))
                k += len(f)
        return s

    def cuff(self, cx, rows, cut):
        """A turned-down boot cuff with a notched edge. rows: y, half width, front, back, notch[, front drop, back drop]."""
        n = 12
        rings = []
        for y, w, f, b, notch, *opt in rows:
            df, db = (*opt, 0, 0)[:2]
            ring = []
            for i in range(n):
                c = cos(2 * pi * i / n)
                ring.append(self.xyz(cx + w * sin(2 * pi * i / n), -(f if c > 0 else b) * c, y + (notch if i % 2 else -notch * .3) + (df if c > 0 else db) * abs(c)))
            rings.append(ring)
        self.ring0 = len(self.verts)
        self.wrap(self.rings3(rings, cap=cut), n, "cuff", [0, .05, .2, .95, 1])


def player_lock(hair, outward, rows, tip):
    """Swept, five-sided lock. Each station gives x, depth, y, half-width and ridge height."""
    m = hair.m
    centres = [V(r[:3]) for r in rows] + [V(tip)]
    rings = []
    for i, (_, _, _, width, height) in enumerate(rows):
        along = (centres[i + 1] - centres[max(0, i - 1)]).normalized()
        side = along.cross(V(outward)).normalized()
        high = side.cross(along)
        rings.append([m.xyz(*(centres[i] + side * (x * width) + high * (d * height)))
                      for x, d in ((-1, 0), (-.14, 1), (1, .04), (.64, -.74), (-.61, -.83))])

    # Two lit faces share the long ridge. Turn the darker planes back into the mass.
    start = len(m.polys)
    ids = [[m.vertex(q) for q in row] for row in rings]
    end = m.at(*tip)
    across = (0, .46, 1, .75, .27)
    for j, row in enumerate(ids):
        for i, ink in enumerate(("ffffff", "ffffff", "a5adce", "7881b0", "939fcb")):
            k = (i + 1) % 5
            u, v = across[i], across[k]
            top, bottom = j / len(ids), (j + 1) / len(ids)
            face = [row[i], row[k]]
            uv = [(u, top), (v, top)]
            if j + 1 < len(ids):
                face.extend((ids[j + 1][k], ids[j + 1][i]))
                uv.extend(((v, bottom), (u, bottom)))
            else:
                face.append(end)
                uv.append(((u + v) / 2, 1))
            m.facet(face, ink, [island_uv(K, "sweep", *pos) for pos in uv])
    m.facet(ids[0][::-1], "101939")
    hair._keep(start)


def player_head(body):
    from drawn_parts import Hair
    from drawn_sheets import SHEETS
    rows = [(168, 40, 54, 44, 0), (178, 42, 57, 46, 0), (192, 44, 61, 50, 0), (210, 45, 63, 53, 0), (224, 45, 63, 53, 0),
            (237, 43, 62.5, 50, 3), (249, 38, 62, 42, 7), (261, 29, 60, 29, 10), (271, 20, 56.5, 9, 12), (277, 11.5, 51, -12, 13)]
    m = skull(K, body, rows, [(225, 2.8, .4), (232, 4.2, 5), (238.5, 5.7, 11), (242.5, 4.9, 6.4), (245, 3.8, .2)],
              lambda i, y: y >= 178 and (i <= 4 if y < 206 else i <= 5 if y < 224 else i <= 6 if y < 261 else True))
    m.__class__ = Worn
    eye(m, SHEETS[K]["lids"])
    from drawn_parts import brows       # that module builds on this one
    brows(m, [(35, 204), (30, 199.5), (24, 198), (15, 200), (8, 203.5)],
          [(34.6, 205.4), (30, 202.7), (24, 202.4), (15.5, 204.8), (9, 207)], "141a30", out=(1.8, 3.4))
    ear(m, 47.2, 1, 225.5, 1.03)

    # A continuous, close-fitting underlayer, cut high above the brows and round the ears.
    hair = Hair(m, [(120, 14, 9, 22), (128, 32, 36, 42), (140, 46, 57, 59), (154, 53, 67, 67),
                    (174, 55, 70, 71), (194, 54, 69, 72), (214, 52, 66, 69),
                    (234, 49, 62, 62), (252, 43, 58, 51), (264, 35, 53, 40)], "0d1535")
    hair.shell([(-180, 259), (-166, 252), (-153, 262), (-138, 253), (-123, 257), (-108, 235),
                (-100, 207), (-87, 207), (-77, 214), (-68, 225), (-59, 208), (-51, 202), (-43, 187),
                (-33, 182), (-22, 180), (-14, 184), (-4, 177), (8, 179), (20, 184), (31, 181),
                (41, 188), (51, 201), (59, 208), (68, 225), (77, 214), (87, 207), (100, 207),
                (108, 235), (123, 257), (138, 253), (153, 261), (166, 251), (180, 259)], thick=7)

    # An off-centre part and one long wave across the forehead, with a short return on the other side.
    def lock(out, rows, tip):
        player_lock(hair, out, rows, tip)

    for s in (-1, 1):
        lock((s, -.45, 0), [(s*34, -24, 147, 12, 8), (s*48, -34, 168, 17, 10),
                            (s*51, -30, 194, 14, 8), (s*48, -28, 213, 9, 6)], (s*44, -26, 234))
    lock((-1, -1, 0), [(-10, -31, 132, 17, 9), (-29, -53, 145, 23, 14),
                        (-44, -52, 165, 20, 13), (-46, -46, 191, 13, 10)], (-39, -45, 217))
    lock((1, -1, 0), [(-2, -39, 129, 16, 9), (23, -55, 141, 23, 12),
                       (43, -50, 161, 21, 13), (47, -44, 190, 14, 9)], (40, -46, 216))
    lock((0, -1, 0), [(-5, -32, 129, 14, 8), (-13, -60, 140, 18, 11),
                       (-22, -68, 156, 16, 11), (-29, -65, 177, 11, 8)], (-34, -57, 198))
    lock((0, -1, 0), [(-17, -39, 132, 12, 9), (-19, -62, 145, 17, 12),
                       (-14, -72, 162, 16, 12), (-10, -73, 178, 10, 8)], (-13, -67, 194))
    lock((0, -1, -.2), [(-22, -34, 136, 14, 9), (-9, -58, 141, 21, 15),
                         (10, -71, 155, 23, 14), (23, -68, 173, 15, 10)], (28, -60, 195))

    # The crest defines the height. The smaller tufts follow its sweep towards the left shoulder.
    lock((0, -1, -.4), [(-34, -19, 153, 21, 16), (-20, -31, 130, 23, 18),
                         (1, -30, 115, 17, 13), (22, -17, 103, 9, 8)], (33, 0, 90))
    lock((0, -1, -.6), [(-10, 2, 147, 25, 20), (13, -9, 127, 25, 20),
                         (37, -4, 117, 17, 14), (55, 9, 113, 9, 7)], (67, 25, 104))
    lock((.3, -1, -.6), [(20, 0, 159, 21, 13), (39, -9, 145, 21, 17),
                          (57, -3, 137, 16, 13), (73, 12, 133, 9, 8)], (86, 31, 131))
    lock((0, 1, -.7), [(-32, 5, 148, 15, 14), (-20, 26, 128, 21, 16),
                        (1, 41, 119, 18, 13), (22, 50, 116, 10, 8)], (39, 57, 107))

    # Follow the crown's turn across the back, breaking up the outline at three different heights.
    for s in (-1, 1):
        lock((s, .1, -.4), [(s*29, -20, 145, 17, 11), (s*50, -5, 151, 21, 15),
                             (s*58, 19, 161, 17, 12), (s*63, 37, 165, 11, 8)], (s*73, 55, 160 - s*6))
        lock((s, .1, -.1), [(s*42, -26, 167, 14, 10), (s*54, -9, 177, 18, 10),
                             (s*57, 14, 188, 15, 10), (s*62, 33, 194, 10, 8)], (s*74, 50, 195 - s*5))
        lock((s, .6, 0), [(s*37, 18, 176, 14, 9), (s*49, 32, 198, 19, 11),
                           (s*50, 43, 222, 15, 11), (s*51, 43, 238, 10, 7)], (s*58, 39, 250 + s*3))
        lock((s, .36, 0), [(s*41, 28, 186, 10, 8), (s*50, 28, 205, 13, 9),
                            (s*47, 25, 225, 12, 8), (s*43, 26, 241, 9, 6)], (s*38, 30, 254))
    lock((0, 1, 0), [(-17, 44, 178, 16, 12), (-15, 67, 202, 24, 15),
                      (-7, 66, 229, 23, 13), (3, 61, 245, 15, 10)], (17, 56, 260))
    lock((-.6, 1, 0), [(-21, 41, 167, 15, 13), (-35, 59, 194, 21, 14),
                        (-37, 58, 218, 19, 12), (-32, 56, 239, 11, 8)], (-20, 54, 258))
    lock((.6, 1, 0), [(4, 46, 162, 16, 12), (18, 68, 190, 25, 15),
                       (28, 66, 215, 19, 12), (37, 59, 232, 12, 8)], (50, 57, 242))
    lock((-.5, 1, -.25), [(-19, 20, 132, 14, 11), (-34, 49, 152, 22, 17),
                           (-44, 56, 175, 18, 13), (-51, 58, 193, 11, 9)], (-61, 64, 207))
    lock((.55, 1, -.3), [(-5, 22, 133, 17, 12), (21, 50, 146, 24, 17),
                          (41, 57, 163, 22, 15), (55, 62, 177, 12, 8)], (68, 68, 180))
    lock((0, 1, -.2), [(-32, 25, 138, 17, 10), (-18, 57, 150, 26, 17),
                        (3, 73, 168, 27, 17), (23, 76, 186, 18, 13)], (42, 79, 196))
    lock((0, 1, 0), [(-34, 37, 161, 14, 11), (-26, 65, 180, 19, 14),
                      (-14, 75, 202, 18, 14), (0, 74, 218, 12, 9)], (14, 74, 228))
    return m


def player_body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    m.hem = SOLE - 482
    m.loft([(244, 17, 20, 15), (258, 19, 25, 16), (276, 20, 24, 20), (300, 24, 24, 24)], n=12, power=1, ink=SKIN)

    # One solid from collar to hem and back up inside, so a stride cannot part its layers.
    tunic = [(294, 38, 28, 33), (303, 51, 38, 41), (318, 55, 47, 45), (340, 54.5, 50, 44), (366, 52.5, 48, 41), (392, 51, 46, 39),
             (408, 51, 46, 39.5), (420, 53, 48, 41.5), (440, 57.5, 52.5, 47), (460, 62, 57.5, 53), (471, 64, 60, 56),
             (471.5, 65.6, 61.6, 57.6), (482, 67.2, 63.4, 59.6), (482.5, 63.5, 59.6, 55.8), (462, 54, 50, 46), (452, 40, 36, 32)]
    vs = [(y - 294) / 178 for y, *_ in tunic[:11]] + [None] * 5
    start = m.wrapped(m.loft, tunic, "tunic", vs, 16, power=.88, cap="3d2417")
    m.wrap(start + 16 * 11, 16, "trim", [0, 1])
    for i in range(start + 16 * 12, start + 16 * 15):
        m.inks[i] = "50301f"
    k = sum(len(f) for f in m.polys[:start + 16 * 10])
    for i in range(k, k + 64):
        m.coords[i] = island_uv(K, "trim", .02, .1)

    # Belt, buckle, and the strap that carries the pouch.
    m.wrapped(m.loft, [(399, 48, 43, 36), (399.5, 55, 50.5, 43.5), (419, 57, 52, 45.5), (419.5, 49, 44, 38)], "belt", [0, .05, .95, 1], 16, power=.88)
    for back, path in ((False, [(33, 306), (24, 322), (13, 339), (1, 356), (-12, 373), (-25, 390), (-34, 402)]),
                       (True, [(33, 304), (25, 320), (13, 338), (0, 356), (-14, 374), (-28, 391), (-38, 402)])):
        m.ring0 = len(m.verts)
        start = band(m, tunic, .88, path, 6.6, back, 2.4)
        m.sheet(start, len(path), 2, "belt", (0, 0, .35, 1), "ffffff")
        # across is v, along is u on the belt island
        k = sum(len(f) for f in m.polys[:start])
        for f in m.polys[start:]:
            at = [divmod(q - m.ring0, 2) for q in f]
            if all(r < len(path) for r, _ in at):
                m.coords[k:k + len(f)] = [island_uv(K, "belt", .5 * r / (len(path) - 1), c) for r, c in at]
            else:
                for i in range(k, k + len(f)):
                    m.coords[i] = island_uv(K, "belt", .3, .95)
            k += len(f)

    m.box(-1.5, -52.5, 409.5, 15, 3.4, 13.4, GOLD)
    m.box(-1.5, -55.4, 409.5, 9, 1.6, 7.4, "5a2617")
    m.box(-1.5, -56.4, 409.5, 2, 1.8, 9.4, GOLD_DARK)
    m.box(-42, -44, 428, 17, 12, 20, "ffffff", "pouch")
    # Keep the stone below the lowest roll, centred on the leather even when he nods.
    from drawn_parts import jewel
    jewel(m, -2, -48.7, 360, 8, 9.5, ("8bf2d3", "28a397", "116774", "178682", "55d8b9"), rim=GOLD, n=4, depth=10)

    # Two tails fall from the knot of the scarf at the back.
    for x0, x1, y1, w0, w1, lean in [(6, 23, 395, 8, 14, -2), (-5, -17, 378, 8, 12, 3)]:
        grid = []
        for j in range(7):
            t = j / 6
            y = 306 + (y1 - 306) * t
            c = x0 + (x1 - x0) * t ** .8 + lean * sin(pi * t)
            w = w0 + (w1 - w0) * t ** .7
            row = []
            for i in (-1, -.34, .34, 1):
                x = c + i * w
                yy = y + i * lean * t + (11 * (abs(i) - .6) if j == 6 else 0)
                d = on_loft(tunic, .88, x, min(396, max(303, yy)), True) + 7 + 8 * sin(pi * min(1, t * 1.15)) * .6 + (3 if abs(i) < .5 else 0) + 5 * t + (8 if lean < 0 else 0)
                row.append(m.xyz(x, d, yy))
            grid.append(row)
        m.ring0 = len(m.verts)
        start = m.slab(grid, lambda q: q + V((0, -3.4, 0)), back="1f7a7c")
        m.sheet(start, 7, 4, "tail", edge="1f7a7c")

    # A thick cowl of three rolls, hanging lower at the front.
    cowl = [(286, 30, 28, 30, 0, 6, 0), (274, 37, 37, 38, 0, 17, -6), (271, 45, 46, 45, 0, 17, -5), (278, 51, 53, 50, 0, 17, -3), (285, 50, 52, 49, 0, 18, -1),
            (289, 56, 57, 53, 0, 19, 1), (296, 61.5, 62, 57, 0, 21, 2), (304, 58, 58.5, 54, 0, 23, 2), (307, 61, 61, 56, 0, 25, 3), (317, 59, 59, 54, 0, 27, 3),
            (321, 50, 51, 46, 0, 24, 2), (312, 42, 40, 38, 0, 10, 0)]
    m.wrapped(m.loft, cowl, "scarf", [0, .06, .14, .26, .36, .44, .60, .70, .76, .92, 1, 1], 16, power=.94, cap="1f5a60")
    # The gathered ends tuck inside a slanted knot at the nape.
    first = len(m.verts)
    m.wrapped(m.loft, [(290, 9, 7, 7, -3), (296, 15, 11, 12, -2), (303, 16, 12, 14),
                       (311, 14, 10, 12, 2), (318, 9, 8, 8, 3)], "knot", [0, .23, .5, .77, 1], 10, power=.9, cap="359e96")
    for q in m.verts[first:]:
        q.y += 59
        q.z += q.x * .23
    return m


def player_arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 60, 0, SOLE - 314), body)
    first = len(m.verts)
    N = 10

    def tube(rows, key, vs, **kw):
        # limb rings start half a step off the outer side; .25 of a turn on is the front
        return m.wrapped(m.limb, flip(rows, s), key, vs, N, front=N * .25 - .5, **kw)
    tube([(-52, 0, 298, 10, 15, -.95, .3), (-62, 0, 301, 19, 24, -.75, .66), (-70, 0, 313, 24, 27.5, -.4, .92), (-75, 0, 332, 24.5, 28, -.1, 1),
          (-77.5, 0, 350, 22.5, 26, 0, 1), (-78.5, 0, 362, 20, 23, 0, 1)], "sleeve", [0, .15, .35, .62, .88, 1], ink="ffffff")
    tube([(-78, 0, 357, 20, 23, 0, 1), (-78.2, 0, 356, 25.5, 28.5, 0, 1), (-79, 0, 368, 25, 28, 0, 1), (-79, 0, 369, 17, 19, 0, 1)], "trim", [.1, .1, .9, 1])
    tube([(-79, 0, 366, 16.5, 19, 0, 1), (-81, 0, 380, 17.5, 20, 0, 1), (-83, 0, 394, 15.5, 18, 0, 1)], "shirt", [0, .5, 1])
    tube([(-82.5, 0, 391, 15, 17, -.05, 1), (-82.6, 0, 389.5, 20.8, 23, -.05, 1), (-83.4, 0, 397, 21.6, 24, -.05, 1), (-85.5, 0, 424, 19, 21.6, -.05, 1),
          (-87.6, 0, 446, 17, 20.6, -.05, 1), (-88, 0, 456, 17.6, 22, -.05, 1), (-87.6, 0, 464, 14, 20, -.2, 1)], "bracer", [0, .03, .14, .5, .82, .95, 1], cap="3c1710")
    # Bare fingers past the glove, half curled.
    rows = [(15.5 - j * 10.4, [(-95, 459, 7), (-93.5, 471, 7.2), (-84, 476, 7), (-75.5, 469.5, 6.2), (-78, 462, 4.8)]) for j in range(4)]
    thumb = [(-80, -15, 443, 7.4, 7.4), (-72, -22, 450, 8, 7.4), (-71.5, -23, 460, 7.6, 7), (-77, -22, 466, 5, 5)]
    hand(m, s, None, SKIN, rows, thumb)
    for i in range(first, len(m.verts)):
        q = m.verts[i]
        q.y -= 11 * max(0, min(1, (SOLE - 325 - q.z) / 125)) ** 1.5
    m.palm = m.xyz(s * 85, -12, 464)
    return m


def player_leg(s, side, body):
    m = Worn(K, "leg_" + side, (s * patterns[K].joints[3], 0, body.pivot.z), body)

    def tube(rows, key, vs, n=12, **kw):
        return m.wrapped(m.loft, [(y, w, f, b, s * cx) for y, w, f, b, cx in rows], key, vs, n, **kw)
    # Round the thigh up into the seat. A lifted trailing hem reveals the rear of this joint.
    tube([(417, 13, 15, 15, 22), (426, 19, 21, 21, 23), (440, 22, 25, 25, 24), (462, 23.5, 27, 27, 25), (488, 23, 26, 25.5, 26), (512, 20.8, 25, 23, 27), (522, 21, 26.5, 21, 27.2), (534, 19.6, 23.5, 22, 27.4),
          (560, 20, 22, 24, 27.6)], "trousers", [0, .035, .08, .21, .40, .60, .68, .78, 1], power=.94, cap="725539")
    tube([(566, 20.5, 23, 27, 28), (578, 21, 22.5, 27.5, 28), (595, 19.8, 21.5, 26, 28), (604, 21.6, 33, 27, 28), (612, 24.6, 54, 28.5, 28.6), (621, 26.6, 62, 30, 29),
          (631, 27.6, 65, 31, 29.4), (631.6, 29, 67.5, 32.4, 29.6), (640, 29.2, 68.5, 32.6, 29.6)], "boot", [0, .16, .40, .52, .62, .74, .85, .87, 1], power=.84, cap="3a1a14")
    # Turned-down cuff with a notched edge.
    m.cuff(s * 27.8, [(558, 20, 22, 25, 0), (547, 25, 27.5, 29.5, 0), (549, 27.3, 31, 33, 0), (571, 27.1, 31, 33, 5), (571.5, 23.5, 25, 28, 4)], "5a2c18")
    return m


def build_player():
    body = player_body()
    arms = [player_arm(s, side, body) for s, side in SIDES]
    return [body, player_head(body), *arms, *[player_leg(s, side, body) for s, side in SIDES]]
