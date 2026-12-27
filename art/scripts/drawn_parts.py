"""Pieces that several villagers share: masses of hair, hoops, boots, belts, tunics, sleeves and hands.

Everything is measured in the units of a turnaround sheet, see drawn_cast.py. A villager's own file
(drawn_<id>.py) places these parts and adds what only that character wears.
"""
from math import sin, cos, pi, tau, radians, hypot
from valley_mesh import V
from drawn_cast import on_loft, band, flip, INKS
from drawn_player import Worn, GOLD, GOLD_DARK
from drawn_paint import island_uv


def between(rows, y):
    """The values of a table of rows at a height, without the height itself."""
    j = next((q for q in range(len(rows) - 2) if rows[q + 1][0] >= y), len(rows) - 2)
    t = max(0, min(1, (y - rows[j][0]) / (rows[j + 1][0] - rows[j][0])))
    a, b = (list(r[1:]) + [0] * 6 for r in (rows[j], rows[j + 1]))
    return [p + (q - p) * t for p, q in zip(a, b)]


# ---------------------------------------------------------------- hair

class Hair:
    """One mass of hair. walls: y, half width, front, back[, centre x] of its outer surface."""

    def __init__(self, m, walls, dark, key="hair", power=.9):
        self.m, self.walls, self.dark, self.key, self.power = m, walls, dark, key, power

    def at(self, a, y, lift=0):
        """x, depth, y on the mass at a bearing from the front in degrees (+ is the character's left)."""
        w, f, b, cx, *_ = between(self.walls, y)
        u, c = sin(radians(a)), cos(radians(a))
        return (cx + (w + lift) * abs(u) ** self.power * (1 if u > 0 else -1),
                -((f if c > 0 else b) + lift) * abs(c) ** self.power * (1 if c > 0 else -1), y)

    def shell(self, line, thick=5, ridge=1.4, levels=(0, .14, .32, .54, .78, 1), box=(0, 0, 1, 1), smooth=False):
        """The mass from the crown to a jagged edge. line: bearing and lowest height of each column, right round."""
        m = self.m
        top = self.walls[0][0]
        closed = line[-1][0] - line[0][0] > 350
        grid = [[m.xyz(*self.at(a, top + (y - top) * t, (ridge if i % 2 else 0) * min(1, t * 3))) for i, (a, y) in enumerate(line)] for t in levels]

        def inside(q):
            r = hypot(q.x, q.y) or 1
            k = max(0, 1 - thick / r)
            return V((q.x * k, q.y * k, q.z))
        m.ring0 = len(m.verts)
        start = m.slab(grid, inside, back=self.dark, smooth=smooth)
        m.sheet(start, len(levels), len(line), self.key, box, edge=self.dark)
        if closed:
            m.facet([m.vertex(q) for q in grid[0][:-1]], uv=[island_uv(m.k, self.key, .5, .1)] * (len(line) - 1))
        return start

    def horn(self, base, r, tip, swell=None, fat=.72, n=5, flat=.8, sink=.35):
        """A big faceted spike. base: x, depth, y of its root; it grows from inside the mass to the tip."""
        m = self.m
        c, t = m.xyz(*base), m.xyz(*tip)
        bend = m.xyz(*swell) if swell else c.lerp(t, .45)
        along = (bend - c).normalized()
        side = along.cross(V((0, -1, 0)))
        if side.length < .3:
            side = along.cross(V((0, 0, 1)))
        side.normalize()
        up = side.cross(along).normalized()
        c = c - along * r * sink
        rings = []
        for p, k in ((c, 1), (bend, fat)):
            rings.append([p + side * (r * k * cos(tau * (i + .5) / n)) + up * (r * k * flat * sin(tau * (i + .5) / n)) for i in range(n)])
        start = len(m.polys)
        ids = [[m.vertex(q) for q in ring] for ring in rings]
        last = m.vertex(t)
        for i in range(n):
            e = (i + 1) % n
            a, b = (0, .5) if i % 2 else (.5, 1)
            m.facet((ids[0][i], ids[0][e], ids[1][e], ids[1][i]), uv=[island_uv(m.k, self.key, *q) for q in ((a, .05), (b, .05), (b, .5), (a, .5))])
            m.facet((ids[1][i], ids[1][e], last), uv=[island_uv(m.k, self.key, *q) for q in ((a, .5), (b, .5), ((a + b) / 2, 1))])
        m.facet(ids[0][::-1], self.dark)
        self._keep(start)
        return start

    def shingle(self, a, y, spread, up, tip, under=24):
        """A kite of hair lying on the mass: flush at the root, ridged to its tip."""
        m = self.m
        root = [V(self.at(a - spread, y - 4, -2)), V(self.at(a, y - up, -1)), V(self.at(a + spread, y - 4, -2))]
        crest = V(self.at(a, y - up * .4, 4)).lerp(V(tip), .22)
        low = V(self.at(a, y + under, -3))
        start = len(m.polys)
        l, u, r, g, t, n = (m.at(*q) for q in (*root, crest, tip, low))
        uv = {l: (.1, .35), u: (.5, .05), r: (.9, .35), g: (.5, .4), t: (.5, 1), n: (.5, .8)}
        for ids in ((l, g, u), (u, g, r), (l, t, g), (g, t, r), (l, n, t), (t, n, r), (l, u, n), (u, r, n)):
            dark = n in ids
            m.facet(ids, self.dark if dark else "ffffff", None if dark else [island_uv(m.k, self.key, *uv[q]) for q in ids])
        self._keep(start)
        return start

    def _keep(self, start):
        """Point the solid outwards and leave each corner on its own paint."""
        m = self.m
        before = m.polys[start:]
        m.outward(start)
        if m.polys[start:] != before:
            k = sum(len(f) for f in m.polys[:start])
            for f in m.polys[start:]:
                m.coords[k:k + len(f)] = m.coords[k:k + len(f)][::-1]
                k += len(f)


def bend(m, path, n=14, power=1.0, tip=None):
    """Closed rings along a bent spine: caps with a tail, hoods, horns. path: x, depth, y, half width, half length, lean.
    lean is how far the ring's axis has turned from upright to backwards, in degrees. Column 0 faces the front."""
    rings = []
    for x, d, y, a, b, lean in path:
        c, u = cos(radians(lean)), sin(radians(lean))
        ring = []
        for i in range(n):
            p, q = sin(tau * i / n), cos(tau * i / n)
            p, q = (abs(v) ** power * (1 if v > 0 else -1) for v in (p, q))
            ring.append(m.xyz(x + a * p, d - b * q * c, y - b * q * u))
        rings.append(ring)
    if tip:
        rings.append([m.xyz(*tip).lerp(q, .02) for q in rings[-1]])
    return rings


# ---------------------------------------------------------------- jewellery and small things

def hoop(m, x, d, y, r, thick, ink, n=10, turn=0):
    """A ring standing upright, facing the front, or the side when turn is 1."""
    rings = []
    for i in range(n + 1):
        a = tau * i / n
        ring = []
        for k, e in ((r - thick, 0), (r, -thick), (r + thick, 0), (r, thick)):
            p, q = k * sin(a), e
            ring.append(m.xyz(x + (q if turn else p), d + (p if turn else q), y - k * cos(a)))
        rings.append(ring)
    return m.rings3(rings, ink)


def bead(m, x, d, y, r, ink, n=5):
    return m.rings3([[m.xyz(x + r * k * sin(tau * i / n), d - r * k * cos(tau * i / n), y + r * h) for i in range(n)]
                     for h, k in ((-1, .3), (-.45, 1), (.45, 1), (1, .3))], ink)


def jewel(m, x, d, y, w, h, inks, rim=GOLD, n=6, depth=7):
    """A cut stone in a bezel on the front of the body. inks: one per facet, then the table."""
    ring = lambda k, e: [m.xyz(x + w * k * sin(tau * i / n), d - e, y - h * k * cos(tau * i / n)) for i in range(n)]
    start = m.rings3([ring(1.25, -2), ring(1.3, depth * .45), ring(1, depth * .55), ring(.9, depth * .5), ring(.45, depth)], rim, cap=inks[-1])
    for i in range(n):
        m.inks[start + n * 3 + i] = inks[i % (len(inks) - 1)]
    return start


def brows(m, top, low, ink, out=(1.6, 3)):
    """Eyebrows that stand off the forehead. top, low: x (positive), y from the outer end to the inner one."""
    for s in (1, -1):
        grid = [[m.xyz(s * x, m.surface(x, y) - d, y) for x, y in line] for line, d in ((top, out[0]), (low, out[1]))]
        m.slab(grid, lambda q: q + V((0, 3, 0)), ink)


# ---------------------------------------------------------------- clothes

def gown(m, rows, key, lining, trim, high=10, power=.9, n=16, smooth=False, pleat=(999, 0)):
    """A garment in one solid: down the outside to the hem, then up again inside, so a stride cannot part its layers.
    rows are those of loft(); the last one is the upper edge of the trim. trim: a colour, or the name of an island.
    pleat: below this height every second column sinks in, by so much at the hem."""
    y0, y1 = rows[0][0], rows[-1][0]
    last = list(rows[-1]) + [0] * (7 - len(rows[-1]))

    def ring(y, grow):
        return (y, *(max(6, v + grow) for v in last[1:4]), *last[4:])
    full = [*rows, ring(y1 + .4, 1.6), ring(y1 + high, 3), ring(y1 + high + .4, -1), ring(y1 - 10, -7), ring(y1 - 24, -20)]
    start = m.wrapped(m.loft, full, key, [(r[0] - y0) / (y1 - y0) for r in rows] + [None] * 5, n, power=power, smooth=smooth, cap=lining)
    for j, r in enumerate(full):
        deep = pleat[1] * max(0, min(1, (r[0] - pleat[0]) / max(1, y1 - pleat[0])))
        for i in range(1, n, 2):
            q = m.verts[m.ring0 + j * n + i]
            k = 1 - deep / max(1, hypot(q.x, q.y))
            q.x, q.y = q.x * k, q.y * k
    first = start + n * len(rows)
    dyed = len(trim) == 6 and all(c in "0123456789abcdef" for c in trim)
    for i in range(first - n, first + 4 * n):
        if i >= first + n:
            m.inks[i] = lining
        elif dyed:
            m.inks[i] = trim
    if not dyed:
        m.wrap(first, n, trim, [0, 1])
        k = sum(len(f) for f in m.polys[:first - n])
        for i in range(k, k + 4 * n):
            m.coords[i] = island_uv(m.k, trim, .02, .1)
    return start


def belt(m, rows, y0, y1, buckle=0, power=.9, wide=14, metal=GOLD, metal_dark=GOLD_DARK, hole="5a2617", out=4.5):
    """A belt over the rows of a garment, with its buckle at x = buckle."""
    a, b = between(rows, y0), between(rows, y1)
    ring = lambda y, r, g: (y, r[0] + g, r[1] + g, r[2] + g, *r[3:6])
    m.wrapped(m.loft, [ring(y0, a, -4), ring(y0 + .4, a, out), ring(y1 - .4, b, out), ring(y1, b, -4)], "belt", [0, .05, .95, 1], 16, power=power)
    mid, high = (y0 + y1) / 2, (y1 - y0) / 2
    d = -on_loft([ring(y0, a, out), ring(y1, b, out)], power, abs(buckle), mid, False)
    m.box(buckle, d - 1, mid, wide, 3.2, high + 3, metal)
    m.box(buckle, d - 3.8, mid, wide * .63, 1.6, high * .72, hole)
    m.box(buckle + wide * .12, d - 4.9, mid, wide * .3, 1.6, 1.8, metal_dark)
    return d


def sash(m, rows, front, back, half=6.6, power=.9, lift=2.4, key="belt"):
    """A strap across the chest. front and back: x, y points from the shoulder to the hip."""
    for behind, path in ((False, front), (True, back)):
        if not path:
            continue
        m.ring0 = len(m.verts)
        start = band(m, rows, power, path, half, behind, lift)
        k = sum(len(f) for f in m.polys[:start])
        for f in m.polys[start:]:       # along the strap is u on the island of the belt
            at = [divmod(q - m.ring0, 2) for q in f]
            whole = all(r < len(path) for r, _ in at)
            m.coords[k:k + len(f)] = [island_uv(m.k, key, .5 * r / (len(path) - 1), c) if whole else island_uv(m.k, key, .3, .95) for r, c in at]
            k += len(f)


COWL = [(280, 30, 28, 30, 0), (267, 37, 37, 38, .1), (265, 45, 46, 45, .2), (272, 51, 53, 50, .35), (281, 50, 52, 49, .45), (285, 56, 57, 53, .6),
        (295, 61.5, 62, 57, .8), (304, 58, 58.5, 54, .9), (307, 61, 61, 56, 1), (317, 59, 59, 54, 1.1), (321, 50, 51, 46, .95), (312, 42, 40, 38, .4)]


def cowl(m, top, k=1.0, wide=1.0, front=25, back=2, side=0, high=1.0, key="scarf", cap="1f5a60"):
    """Three rolls of cloth round the neck. top: its highest row. front and back: how far the lowest roll sags there."""
    rows = [(top + (y - 265) * k * high + side * g, w * k * wide, f * k, b * k, 0, front * g, back * g) for y, w, f, b, g in COWL]
    m.wrapped(m.loft, rows, key, [0, .06, .14, .26, .36, .44, .60, .70, .76, .92, 1, 1], 16, power=.94, cap=cap)
    return rows


def pouch(m, x, d, y, w=15, h=18, clasp=GOLD):
    m.box(x, d, y, w, 10, h, "ffffff", "pouch")
    m.box(x, d - 11.5, y + h * .05, 2.6, 1.6, 4, clasp)


# ---------------------------------------------------------------- limbs

def sleeve(m, s, rows, key, vs, n=10, **kw):
    """A tube along an arm. rows: x, depth, y, thickness, breadth, direction. Its front is the middle of the island."""
    return m.wrapped(m.limb, flip(rows, s), key, vs, n, front=n * .25 - .5, **kw)


def open_hand(m, s, x, d, y, k=1.0):
    """A relaxed hand below a wrist at x, depth, y."""
    skin = INKS[m.k]["skin"]
    at = lambda a, b, c: (-(x + a * k), d + b * k, y + c * k)
    m.limb(flip([(*at(0, 0, -3), 8 * k, 9.6 * k, -.1, 1), (*at(2, -2.5, 8), 8.6 * k, 13 * k, 0, 1), (*at(4, -4.5, 20), 8.2 * k, 15 * k, 0, 1), (*at(4.5, -5.5, 28), 5.8 * k, 13.4 * k, 0, 1)], s),
           n=8, ink=skin, smooth=True)
    for j in range(4):
        q = (.92, 1, .96, .82)[j]
        path = [(4.5, 22, 4.7), (7, 22 + 13 * q, 4.7), (6, 22 + 24 * q, 4.2), (2, 22 + 32 * q, 2.9)]
        m.limb([(s * (x + a * k), d + (5.5 - j * 7.6) * k, y + b * k, r * k, 4.1 * k) for a, b, r in path], n=6, ink=skin, smooth=True)
    m.limb([(s * (x + a * k), d + b * k, y + c * k, r * k, w * k) for a, b, c, r, w in
            [(1.5, -10, 11, 5.6, 5.6), (-3.5, -18, 20, 5.4, 5.2), (-6.5, -21, 30, 4.5, 4.3), (-4, -21, 37, 2.9, 2.9)]], n=6, ink=skin, smooth=True)
    m.palm = m.xyz(s * (x + 2.5 * k), d - 6 * k, y + 28 * k)


def fist(m, s, x, d, y, k=1.0, palm=True):
    """A half closed hand below a wrist at x, depth, y. palm: draw the back of the hand too, not only the fingers."""
    skin = INKS[m.k]["skin"]
    if palm:
        m.limb(flip([(-x, d, y - 3, 9 * k, 11 * k, -.1, 1), (-x - 1 * k, d, y + 9 * k, 10 * k, 17 * k, 0, 1), (-x, d - 1 * k, y + 21 * k, 9 * k, 18.5 * k, 0, 1), (-x + 1 * k, d - 1 * k, y + 29 * k, 6 * k, 15 * k, 0, 1)], s),
               n=8, ink=skin, smooth=True)
    for j in range(4):
        path = [(6.5, 18, 6.6), (6.5, 30, 6.9), (-2, 36, 6.8), (-10.5, 30, 6), (-8.5, 22, 4.7)]
        m.limb([(s * (x + a * k), d + (14 - j * 9.8) * k, y + b * k, r * k, 5.2 * k) for a, b, r in path], n=6, ink=skin, smooth=True)
    m.limb([(s * (x + a * k), d + b * k, y + c * k, r * k, w * k) for a, b, c, r, w in
            [(-1, -15, 8, 7, 7), (-9, -22, 15, 7.4, 7), (-10, -24, 24, 7, 6.6), (-5, -23, 30, 4.8, 4.8)]], n=6, ink=skin, smooth=True)
    m.palm = m.xyz(s * (x - 3 * k), d - 9 * k, y + 27 * k)


def leg(m, s, cx, hip, cuff, sole, wide=1.0, thigh=1.0, notch=(4, 4, -5), edge="5a2c18", under="3a1a14", foot=1.0):
    """Trousers, boot and turned cuff of one leg. cx: its centre at the boot. cuff: height of the top of the boot's cuff."""
    up = lambda t: hip + (cuff + 13 - hip) * t
    x = lambda t: s * (cx - 4 * (1 - t))
    rows = [(0, 22, 25, 25), (.18, 23.5, 27, 27), (.40, 23, 26, 25.5), (.60, 20.8, 25, 23), (.68, 21, 26.5, 21), (.78, 19.6, 23.5, 22), (1, 19.4, 21.4, 23.4)]
    m.wrapped(m.loft, [(up(t), w * thigh * (1 - t) + w * wide * t, f * thigh * (1 - t) + f * wide * t, b * thigh * (1 - t) + b * wide * t, x(t)) for t, w, f, b in rows], "trousers",
              [t for t, *_ in rows], 12, power=.94, cap=under)
    k = (sole - cuff) / 93
    y = lambda v: sole - (640 - v) * k
    rows = [(566, 20.5, 23, 27), (578, 21, 22.5, 27.5), (595, 19.8, 21.5, 26), (604, 21.6, 33, 27), (612, 24.6, 54, 28.5), (621, 26.6, 62, 30), (631, 27.6, 65, 31), (631.6, 29, 67.5, 32.4), (640, 29.2, 68.5, 32.6)]
    m.wrapped(m.loft, [(y(v), w * wide, (f if f < 30 else 23 + (f - 23) * foot) * wide, b * wide, s * (cx + max(0, v - 600) * .03)) for v, w, f, b in rows], "boot",
              [0, .16, .40, .52, .62, .74, .85, .87, 1], 12, power=.84, cap=under)
    a, df, db = notch
    m.cuff(s * cx, [(y(558), 19.4 * wide, 21.4 * wide, 24 * wide, 0, df * .6, db * .6), (y(547), 25 * wide, 27 * wide, 29 * wide, 0, df, db), (y(549), 28.6 * wide, 30.6 * wide, 32.6 * wide, 0, df, db),
                    (y(571), 28.4 * wide, 30.6 * wide, 32.6 * wide, a, df, db), (y(571.5), 22.5 * wide, 24.5 * wide, 27.4 * wide, a * .8, df, db)], edge)
    return m


def on_rows(rows, a, y, lift=0, power=.9):
    """x, depth, y on a garment at a bearing from the front in degrees."""
    w, f, b, cx, *_ = between(rows, y)
    u, c = sin(radians(a)), cos(radians(a))
    return cx + (w + lift) * abs(u) ** power * (1 if u > 0 else -1), -((f if c > 0 else b) + lift) * abs(c) ** power * (1 if c > 0 else -1), y


def panel(m, rows, grid, key, box=(0, 0, 1, 1), lift=3, thick=4, edge="2a1a1a", back=None, power=.9):
    """A cut piece of cloth lying over a garment. grid: rows of (bearing, y), top row first."""
    pts = [[m.xyz(*on_rows(rows, a, y, lift, power)) for a, y in line] for line in grid]

    def inside(q):
        r = hypot(q.x, q.y) or 1
        return V((q.x * (1 - thick / r), q.y * (1 - thick / r), q.z))
    m.ring0 = len(m.verts)
    start = m.slab(pts, inside, back=back or edge)
    m.sheet(start, len(pts), len(pts[0]), key, box, edge=edge)
    return start


def leaf(m, base, tip, w, ink, up=(0, -1, 0), lift=2.4, light=None, thick=1.6):
    """A pointed leaf or petal with a ridge. up: the side it shows, as x, depth, height."""
    a, b = m.xyz(*base), m.xyz(*tip)
    along = (b - a).normalized()
    side = along.cross(V(up)).normalized()
    top = side.cross(along).normalized()
    mid = a.lerp(b, .42)
    pts = [m.vertex(q) for q in (a, mid + side * w, b, mid - side * w, mid + top * lift, mid - top * thick)]
    start = len(m.polys)
    for i in range(4):
        j = (i + 1) % 4
        m.facet((pts[i], pts[j], pts[4]), (light or ink) if i in (0, 1) else ink)
        m.facet((pts[j], pts[i], pts[5]), ink)
    m.outward(start)
    return start


def vee(m, rows, y0, y1, half, ink, edge=None, steps=4, lift=1.6, r=1.9, power=.9):
    """An open neck: a wedge of another colour lying on a garment from y0 down to y1, bound along both edges."""
    side = [(half * (1 - (j / steps) ** 1.15), y0 + (y1 - y0) * j / steps) for j in range(steps + 1)]
    deep = lambda x, y, k: m.xyz(x, -on_loft(rows, power, abs(x), max(rows[0][0] + .5, y), False) - k, y)
    grid = [[deep(k * max(.4, w), y, lift) for k in (-1, -.5, 0, .5, 1)] for w, y in side]
    m.slab(grid, lambda q: q + V((0, 3, 0)), ink)
    if edge:
        for s in (1, -1):
            pts = [deep(s * w, y, lift + .4) for w, y in side]
            m.limb([(q.x, q.y, m.p.sole - q.z, r, r) for q in pts], n=5, ink=edge)
