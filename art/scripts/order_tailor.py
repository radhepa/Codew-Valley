"""What the seven teachers of the Order share: hats, the brass serpent, capelets, sleeves, a hand on a staff.

They are built from the parts of the villagers, in the same units, on the same skeleton, so they blink, talk and
walk like their neighbours. Each teacher's own clothes are in order_cast.py; order_paint.py holds the dyes.
Axes are those of drawn_cast.py: x from the spine (+ is the character's left), depth (negative is the front), y down the sheet.
"""
from math import cos, hypot, pi, radians, sin, tau
from mathutils import Quaternion
from valley_mesh import V
from turn_models import SIDES
from turn_patterns import patterns
import drawn_cast
from drawn_cast import CONTOUR, FIGURE, INKS, ear, even_skin, eye, figure, figure_shade, skull, weathered
from drawn_player import GOLD, GOLD_DARK, Worn
from drawn_paint import island_uv
from drawn_parts import Hair, between, brows, flip, on_rows, open_hand, sleeve
from drawn_sheets import SHEETS
from order_paint import BUILDS, NAMES

LIGHT = "ffe08a"
TEAL, TEAL_LIGHT, TEAL_DARK = "2fae9c", "a4f4dc", "14605c"

for _key in NAMES:
    INKS["wizard_" + _key] = dict(skin=BUILDS[_key][5], hair=BUILDS[_key][6], dark=BUILDS[_key][7])


# ---------------------------------------------------------------- figures

# Luciana's dress, as shares of the way from neck to waist (0 to 1) and from waist to hem (1 to 2).
CUT = [(0, 22, 22, 24), (.085, 36, 29, 31), (.18, 46, 35, 35), (.32, 49, 42, 37), (.49, 49.5, 47.5, 36), (.66, 47.5, 47.5, 33.5), (.83, 44, 43, 30.5), (1, 40.5, 40, 27),
       (1.19, 42, 42, 29), (1.31, 49, 46, 37), (1.49, 57.5, 51, 46), (1.70, 66.5, 57, 54), (1.87, 73.5, 61.5, 60), (2, 79, 65, 64.5)]


def robe(top, waist, hem, chest=1.0, middle=1.0, flare=1.0, deep=1.0):
    """Rows of a garment for gown(). chest, middle, flare: breadth at the shoulders, the belt and the hem. deep: front to back."""
    rows = []
    for t, w, f, b in CUT:
        k = chest + (middle - chest) * max(0, (t - .3) / .7) if t < 1 else middle + (flare - middle) * (t - 1) ** .8
        rows.append((top + (waist - top) * t if t < 1 else waist + (hem - waist) * (t - 1), w * k, f * k * deep, b * k * deep))
    return rows


def fitted(m, rows, n=12, power=1, ink=None):
    return m.loft(rows, n=n, power=power, ink=ink)


def neck(m, y0, y1, w=18.5):
    """From inside the jaw down into the collar."""
    k = (y1 - y0) / 60
    m.loft([(y0 + a * k, w * p, w * q, w * r) for a, p, q, r in ((0, .92, .97, .92), (22, .97, 1.03, 1.08), (42, 1.08, 1.08, 1.3), (60, 1.3, 1.2, 1.4))], n=12, power=1, ink=INKS[m.k]["skin"])


def head(k, body, rows, nose, ears, brow, bushy=(1.6, 3), skin_rows=None):
    """Skull, eyes, ears and brows as on every villager. ears: x, depth, y, size, tilt, or None under long hair.
    brow: x, y of the upper edge, then of the lower one, for the character's left; a second pair replaces it on the right."""
    low = rows[-3][0]
    m = skull(k, body, rows, nose, skin_rows or (lambda i, y: i <= 4 if y < 226 else i <= 5 if y < 262 else i <= 6 if y < low else True))
    m.__class__ = Worn
    eye(m, SHEETS[k]["lids"])
    if ears:
        first, start = len(m.verts), len(m.polys)
        ear(m, *ears[:4], tilt=ears[4])
        for q in m.verts[first:]:       # sink the root of the ear into the cheek
            if abs(q.x) < ears[0]:
                q.x *= .90
        m.tiles[start:] = ["plain"] * (len(m.polys) - start)
    ink = INKS[k]["dark"]
    left, right = brow if len(brow) == 2 and isinstance(brow[0][0], (list, tuple)) and isinstance(brow[0][0][0], (list, tuple)) else (brow, brow)
    if left is right:
        brows(m, *left, ink, out=bushy)
    else:       # as brows() does, but each side has a line of its own
        for s, (top, under) in ((1, left), (-1, right)):
            grid = [[m.xyz(s * x, m.surface(x, y) - d, y) for x, y in line] for line, d in ((top, bushy[0]), (under, bushy[1]))]
            m.slab(grid, lambda q: q + V((0, 3, 0)), ink)
    return m


# ---------------------------------------------------------------- paint on odd shapes

def zig(c, n, passes):
    """Share of an island at column c of n. The island runs round several times, back and forth, so no facet straddles a seam."""
    return abs((c * passes / n) % 2 - 1)


def paper(m, start, first, n, key, vs, passes=1, tints=("ffffff",)):
    """Lay an island on rings made by rings3(), several times round. vs: v of each ring, None for rings that stay plain."""
    k = sum(len(f) for f in m.polys[:start])
    for j, (a, b) in enumerate(zip(vs, vs[1:])):
        for i in range(n):
            f = m.polys[start + j * n + i]
            if a is not None and b is not None:
                uv = []
                for q in f:
                    r, c = divmod(q - first, n)
                    right = c != i
                    u = zig(i + right, n, passes) if passes > 1 else (i / n + .5) % 1 + right / n
                    uv.append(island_uv(m.k, key, u, a if r == j else b))
                m.coords[k:k + 4] = uv
                m.inks[start + j * n + i] = tints[i % len(tints)]
            k += len(f)


def rope(m, points, inks, n=6, axis=(0, 0, 1), key=None):
    """A tube through x, depth, y, radius[, breadth]. inks: one colour, or a function of facet and ring."""
    start = len(m.polys)
    first = len(m.verts)
    m.tube([(*m.xyz(*p[:3]), *p[3:]) for p in points], inks, n=n, axis=axis)
    m.outward(start)
    if key:
        paper(m, start, first, n, key, [i / (len(points) - 1) for i in range(len(points))])
    return start


def smooth_path(points, steps):
    """Catmull-Rom through tuples of any length."""
    out = []
    for i in range(len(points) - 1):
        a, b, c, d = points[max(0, i - 1)], points[i], points[i + 1], points[min(len(points) - 1, i + 2)]
        for j in range(steps):
            t = j / steps
            out.append(tuple((q * 2 + (r - p) * t + (p * 2 - q * 5 + r * 4 - e) * t * t + (q * 3 - p - r * 3 + e) * t ** 3) * .5 for p, q, r, e in zip(a, b, c, d)))
    return out + [tuple(points[-1])]


def strand(m, points, width, thick, at=.2, dark="b0a0a8", steps=5, key="hair", out=(0, 2, 215)):
    """A broad lock: Worn.lock(), but it takes only as much of the island as it is wide, so its strands are no finer than the mass
    beneath. at: where on the island they come from."""
    n = len(m.polys)
    k = len(m.coords)
    m.lock(points, width, thick, out=out, steps=steps, dark=dark)
    pts = [V(q) for q in points]
    span, long = min(.9, width * .0125), min(.95, .0075 * sum((b - a).length for a, b in zip(pts, pts[1:])))
    x0, y0 = island_uv(m.k, "hair", 0, 0)
    x1, y1 = island_uv(m.k, "hair", 1, 1)
    at = (at % 1) * (1 - span)
    for i in range(k, len(m.coords)):
        u, v = (m.coords[i][0] - x0) / (x1 - x0), (m.coords[i][1] - y0) / (y1 - y0)
        m.coords[i] = island_uv(m.k, key, at + u * span, .04 + v * long)
    return n


def beard(m, walls, top, low, dark, thick=9, swell=(-3, 2.5, 5.5, 5, .5)):
    """A curtain of beard from ear to ear under the chin, clear of the mouth. top, low: bearing and height from the chin outwards."""
    hair = Hair(m, walls, dark, power=.7)
    top, low = ([(-a, y) for a, y in line[:0:-1]] + line for line in (top, low))
    grid = []
    for j, out in enumerate(swell):
        t = j / (len(swell) - 1)
        grid.append([m.xyz(*hair.at(a + (b - a) * t, y + (z - y) * t, out + (1.6 if i % 2 else 0) * (0 < j))) for i, ((a, y), (b, z)) in enumerate(zip(top, low))])

    def inside(q):
        r = hypot(q.x, q.y) or 1
        return V((q.x * (1 - thick / r), q.y * (1 - thick / r), q.z + 1))
    m.ring0 = len(m.verts)
    start = m.slab(grid, inside, back=dark)
    m.sheet(start, len(grid), len(top), "hair", (0, .1, 1, .8), edge=dark)
    return hair


def plait(m, path, r, dark="a898b0", turns=9, tie=None):
    """Two rows of plump, overlapping turns down a path of x, depth, y."""
    line = smooth_path(path, 6)
    pts = [m.xyz(*q) for q in line]

    def at(t):
        t = max(0, min(.9999, t)) * (len(pts) - 1)
        return pts[int(t)].lerp(pts[int(t) + 1], t - int(t))
    for i in range(turns * 2):
        s = 1 if i % 2 else -1
        t = i / (turns * 2)
        along = (at(t + .06) - at(t - .06)).normalized()
        front = along.cross(V((1, 0, 0))).normalized()
        side = front.cross(along)
        size = r * (1 - .32 * t)
        step = (at(t + .5 / turns) - at(t)).length
        rings = []
        for u, x, d, w in ((-.55, .95, -.2, .30), (.1, .74, .30, .66), (.8, .28, .42, .66), (1.5, -.30, .05, .26)):
            c = at(t) + along * (u * step) + side * (s * size * x * .72) + front * (size * d)
            rings.append([c + side * (size * w * sin(tau * j / 6)) + front * (size * w * .92 * cos(tau * j / 6)) for j in range(6)])
        first = len(m.verts)
        start = m.rings3(rings, cap=dark)
        k = sum(len(f) for f in m.polys[:start])
        shift = (i * .23) % .8
        for f in m.polys[start:start + 18]:
            for q in f:
                a, c = divmod(q - first, 6)
                m.coords[k] = island_uv(m.k, "hair", shift + .18 * abs(c / 3 - 1), .2 + .2 * a)
                k += 1
    if tie:
        q = at(1)
        x, d, y = q.x, q.y, m.p.sole - q.z
        m.limb([(x, d, y + a, b * r, b * r) for a, b in ((-6, .5), (-5, .78), (1, .78), (2, .5))], n=8, ink=tie)
        start = m.limb([(x, d, y + a, b * r, b * r * .8) for a, b in ((1, .4), (8, .72), (17, .5), (26, .06))], n=6)
        k = sum(len(f) for f in m.polys[:start])
        for f in m.polys[start:]:
            for q in f:
                m.coords[k] = island_uv(m.k, "hair", .1 + .02 * (q % 6), .7)
                k += 1


def streamer(m, path, width, key, back, steps=4, thick=3, side=(1, 0, 0), notch=10):
    """A ribbon through x, depth, y. width: at its start and at its end, which is cut to a swallow tail."""
    pts = [V(q) for q in smooth_path(path, steps)]
    long = [0]
    for a, b in zip(pts, pts[1:]):
        long.append(long[-1] + (b - a).length)
    grid = []
    for i, q in enumerate(pts):
        t = long[i] / long[-1]
        along = (pts[min(len(pts) - 1, i + 1)] - pts[max(0, i - 1)]).normalized()
        across = (V(side) - along * along.dot(V(side))).normalized()
        w = width[0] + (width[1] - width[0]) * t ** .8
        cut = notch if i == len(pts) - 1 else 0
        out = along.cross(across)
        grid.append([m.xyz(*(q + across * (w * u) + out * (2.4 * (1 - abs(u))) - along * (cut * (1 - abs(u))))) for u in (-1, -.36, .36, 1)])
    normal = [(b - a).cross(c - a).normalized() for a, b, c in ((g[0], g[3], h[0]) for g, h in zip(grid, grid[1:]))]
    normal.append(normal[-1])
    lookup = {tuple(q): n for g, n in zip(grid, normal) for q in g}
    m.ring0 = len(m.verts)
    start = m.slab(grid, lambda q: q - lookup[tuple(q)] * thick, back=back)
    m.sheet(start, len(grid), 4, key, edge=back)
    return start


# ---------------------------------------------------------------- hats

class Hat:
    """A felt hat in one solid: under the brim, over its edge, then up the crown to the tip.

    seat: x, depth, y, half width, half length of the opening and how far it is tipped back, in degrees.
    brim(a): reach and rise of the edge at a bearing from the front, + to the character's left.
    crown: height above the seat, radius and the shift of its centre to the left and backwards, bottom first. The last one is the tip.
    """

    def __init__(self, m, seat, brim, crown, n=16, under="6a6458", passes=4, curl=.36):
        self.m, self.n = m, n
        x, d, y, a, b, lean = seat
        self.centre = m.xyz(x, d, y)
        c, s = cos(radians(lean)), sin(radians(lean))
        self.side, self.front, self.up = V((1, 0, 0)), V((0, -c, s)), V((0, s, c))
        edge = [brim(((360 * i / n + 180) % 360) - 180) for i in range(n)]

        def flat(k, high, r=0):
            """A ring of the brim: k of the way out, high above the plane of the seat."""
            return [self.centre + self.side * (sin(tau * i / n) * (a + r + e * k)) + self.front * (cos(tau * i / n) * (b + r + e * k)) + self.up * (h * k ** (1 / curl) * 1.0 + high)
                    for i, (e, h) in enumerate(edge)]
        rings = [flat(0, -3, -5), flat(.55, -1.6), flat(1, -1.6), flat(1, 2.2), flat(.90, 2.8), flat(.5, 2.6), flat(0, 3)]
        self.brim = len(rings)
        spine = [self.centre + self.side * ox + self.front * -od + self.up * h for h, r, ox, od in crown]
        ratio = b / a
        for j, (h, r, *_ ) in enumerate(crown[:-1]):
            along = (spine[j + 1] - (spine[j - 1] if j else self.centre)).normalized()
            q = self.up.rotation_difference(along)
            k = 1 + (ratio - 1) * max(0, 1 - h / 60)
            rings.append([spine[j] + q @ (self.side * (sin(tau * i / n) * r) + self.front * (cos(tau * i / n) * r * k)) for i in range(n)])
        rings.append([spine[-1].lerp(q, .02) for q in rings[-1]])
        self.rings, self.spine, self.tip = rings, spine, spine[-1]
        m.hat = len(m.polys)
        first = len(m.verts)
        start = m.rings3(rings, cap=under)
        long = [0]          # how far up the crown each ring lies
        for p, q in zip([self.centre + self.up * 3, *spine], spine):
            long.append(long[-1] + (q - p).length)
        tints = ("ffffff", "ece6e0")
        m.inks[start:start + 2 * n] = [under] * (2 * n)
        paper(m, start, first, n, "brim", [None, None, 1, 1, .90, .5, .03], passes, tints)
        paper(m, start, first, n, "hat", [None] * (self.brim - 1) + [1 - q / long[-1] for q in long], 1, tints)

    def on(self, a, t, out=0):
        """A point on the crown at a bearing. t counts its rings, from 0 where the brim meets it."""
        j = min(len(self.rings) - self.brim - 1, int(t))
        i = (a / 360 * self.n) % self.n
        c, e = int(i), i - int(i)
        lo, hi = (self.rings[self.brim - 1 + j + q] for q in (0, 1))
        p = [ring[c].lerp(ring[(c + 1) % self.n], e) for ring in (lo, hi)]
        q = p[0].lerp(p[1], t - j)
        mid = sum(lo, V((0, 0, 0))) / self.n
        away = q - mid
        away = (away - self.up * away.dot(self.up)).normalized()
        q = q + away * out
        return q.x, q.y, self.m.p.sole - q.z

    def rim(self, a, k=1.0, high=0):
        """A point over the brim: k of the way from the crown to its edge."""
        i = (a / 360 * self.n) % self.n
        c, e = int(i), i - int(i)
        inner, outer = (ring[c].lerp(ring[(c + 1) % self.n], e) for ring in (self.rings[self.brim - 1], self.rings[3]))
        q = inner.lerp(outer, k) + self.up * high
        return q.x, q.y, self.m.p.sole - q.z


def serpent(hat, a0, a1, t0=.35, t1=.95, r=4.6, body=(GOLD, LIGHT, GOLD, GOLD_DARK, GOLD_DARK, GOLD), eyes=TEAL, drop=True):
    """The badge of the Order: a brass snake wound round the crown for a hat band, head raised over the brim. It holds a drop of venom."""
    m = hat.m
    steps = max(8, round(abs(a1 - a0) / 24))
    turn = 1 if a1 > a0 else -1
    pts = []
    for j in range(steps + 1):
        s = j / steps
        fat = r * min(1, .22 + s * 2.6) * (1 - .22 * max(0, s - .8) * 5)
        pts.append((*hat.on(a0 + (a1 - a0) * s, t0 + (t1 - t0) * s + .10 * sin(s * tau * 1.5), r * .55), fat, fat))
    # the neck leaves the felt and carries a flat, arrow-shaped head
    for da, dt, out, k, w in ((10, .22, 5, .92, .86), (19, .36, 9, 1.12, 1.95), (27, .34, 12, 1.2, 2.3), (35, .24, 14, .95, 1.5), (39, .19, 14.6, .5, .8)):
        pts.append((*hat.on(a1 + turn * da, t1 + dt, r * .55 + out), r * k, r * w))
    band = lambda i, j: body[i] if j % 3 else GOLD_DARK if i in (2, 3, 4) else "d8982e"
    rope(m, pts, band, n=6, axis=(0, 0, 1))
    skull_ = V(hat.on(a1 + turn * 24, t1 + .36, r * .55 + 11.5))
    ahead = V(hat.on(a1 + turn * 36, t1 + .22, r * .55 + 14.6)) - skull_
    across = ahead.cross(V((0, 0, -1)))
    across.normalize()
    for s in (1, -1):
        p = skull_ + across * (s * r * 1.45) + V((0, 0, -r * .74))
        m.rings3([[m.xyz(*(p + V((k * sin(tau * i / 4), -k * cos(tau * i / 4), h)))) for i in range(4)] for h, k in ((-2.4, .7), (0, 2.4), (2.4, .7))], eyes)
    if drop:
        x, d, y = skull_ + ahead * 1.05
        m.rings3([[m.xyz(x + k * sin(tau * i / 5), d - k * cos(tau * i / 5), y + h) for i in range(5)] for h, k in ((2, .4), (7, 2.4), (10.5, 3), (13.5, 1.4))], TEAL, cap=TEAL_DARK)


# ---------------------------------------------------------------- cloth

def mantle(m, rows, key, vs, n=24, points=0, tooth=0, sharp=1.0, power=.92, cap="3a2a30", passes=1, tints=("ffffff",)):
    """A short cape over the shoulders. rows: y, half width, front, back[, front drop, back drop]; the last two are the underside.
    points: how many leaves, scallops or rays its edge has; tooth: how deep they are cut; sharp: below 1 for scallops."""
    rings = []
    for j, (y, w, f, b, *drop) in enumerate(rows):
        df, db = (*drop, 0, 0)[:2]
        ring = []
        for i in range(n):
            u, c = sin(tau * i / n), cos(tau * i / n)
            p, q = abs(u) ** power * (1 if u > 0 else -1), abs(c) ** power * (1 if c > 0 else -1)
            low = 0
            if points and vs[j] is not None:
                phase = abs((i * points / n) % 1 * 2 - 1)
                low = tooth * (phase ** sharp - .5) * max(0, (vs[j] - .55) / .45)
            elif points:
                phase = abs((i * points / n) % 1 * 2 - 1)
                low = tooth * (phase ** sharp - .5) * (.9 if j == len(rows) - 2 else .3)
            ring.append(m.xyz(w * p, -(f if c > 0 else b) * q, y + (df if c > 0 else db) * abs(q) + low))
        rings.append(ring)
    first = len(m.verts)
    start = m.rings3(rings, cap=cap)
    m.ring0 = first
    paper(m, start, first, n, key, vs, passes, tints)
    for j, (a, b) in enumerate(zip(vs, vs[1:])):
        if a is None or b is None:
            m.inks[start + j * n:start + (j + 1) * n] = [cap] * n
    return start


def tier(m, rows, y0, y1, key, n=24, points=8, tooth=8, sharp=1.0, lift=(1.5, 5), power=.9, cap="1a2030", passes=2, tints=("ffffff",), ripple=0):
    """A layer of a skirt over the rows of a gown, from y0 down to a cut edge at y1."""
    ys = [y0, y0 + (y1 - y0) * .34, y0 + (y1 - y0) * .7, y1]
    out = [lift[0] + (lift[1] - lift[0]) * t for t in (0, .34, .7, 1)]
    rings = []

    def ring(y, g, share):
        w, f, b, *_ = between(rows, y)
        line = []
        for i in range(n):
            u, c = sin(tau * i / n), cos(tau * i / n)
            wavy = g + (ripple * share * (1 if i % 2 else -1))
            p, q = abs(u) ** power * (1 if u > 0 else -1), abs(c) ** power * (1 if c > 0 else -1)
            low = tooth * (abs((i * points / n) % 1 * 2 - 1) ** sharp - .5) * share
            line.append(m.xyz((w + wavy) * p, -((f if c > 0 else b) + wavy) * q, y + low))
        return line
    rings = [ring(y0 - .5, -4, 0)] + [ring(y, g, s) for y, g, s in zip(ys, out, (0, .1, .5, 1))] + [ring(y1 - .5, lift[1] - 3.2, 1), ring(y0 + (y1 - y0) * .6, -3, .2)]
    first = len(m.verts)
    start = m.rings3(rings, cap=cap)
    paper(m, start, first, n, key, [0, 0, .34, .7, 1, None, None], passes, tints)
    for j in (4, 5):
        m.inks[start + j * n:start + (j + 1) * n] = [cap] * n
    return start


def coat(m, rows, y0, y1, edge, key="coat", lift=3.2, thick=4, lining="20303c", trim=None, cols=15, levels=9, sway=0, vent=0, back_rise=0, power=.9, box=(0, 0, 1, 1)):
    """An open coat in one piece, from one front edge round the back to the other. edge(y): bearing of the front edge.
    vent: the back parts below the waist by this many degrees at the hem. back_rise: how far the tails are cut up behind."""
    grid = []
    for j in range(levels):
        t = j / (levels - 1)
        y = y0 + (y1 - y0) * t
        a = edge(y)
        line = []
        for i in range(cols):
            e = i / (cols - 1)
            b = a + (360 - 2 * a) * e
            fold = sway * max(0, t - .45) * (1 if i % 2 else -1) if 0 < i < cols - 1 else 0
            behind = max(0, -cos(radians(b)))
            grow = lift + fold + (max(0, t - .5) * 9 if y1 > rows[-1][0] - 30 else 0)
            x, d, yy = on_rows(rows, b, min(y, rows[-1][0]), grow, power)
            line.append(m.xyz(x, d, y - back_rise * behind * max(0, t - .5) * 2))
        grid.append(line)

    def inside(q):
        r = hypot(q.x, q.y) or 1
        return V((q.x * (1 - thick / r), q.y * (1 - thick / r), q.z))
    m.ring0 = len(m.verts)
    start = m.slab(grid, inside, back=lining)
    m.sheet(start, levels, cols, key, box, edge=lining)
    if trim:        # piping down both edges and along the hem
        for col, s in ((0, 1), (cols - 1, -1)):
            pts = [grid[j][col] for j in range(levels)]
            m.limb([(q.x, q.y - .8, m.p.sole - q.z, 1.9, 1.9) for q in pts], n=5, ink=trim)
        rope(m, [(q.x, q.y, m.p.sole - q.z, 2.1, 2.1) for q in grid[-1]], trim, n=5)
    return start


# ---------------------------------------------------------------- arms

class Limb:
    """Luciana's arm, moved and stretched to another body. wide: extra breadth of the shoulders. long: length of the arm, 1 is hers."""

    def __init__(self, k, wide=0, long=1.0, thick=1.0):
        self.k, self.wide, self.long, self.thick = k, wide, long, thick
        self.top = patterns[k].dress[0]
        self.scale = max(.9, min(1.1, thick))

    def y(self, y):
        return self.top + (y - 342) * self.long

    def rows(self, rows):
        return [(x - self.wide, d, self.y(y), a * self.thick, b * self.thick, *rest) for x, d, y, a, b, *rest in rows]

    def mesh(self, s, side, body):
        k = self.k
        return Worn(k, "arm_" + side, (s * (48 + self.wide * .9), 0, patterns[k].sole - self.top), body)

    def puff(self, m, s, key="sleeve", trim="trim", big=1.0, cap="2a2028"):
        g = big
        sleeve(m, s, self.rows([(-34, 0, 331, 9, 15, -.95, .3), (-48, 0, 329, 16 * g, 21.5 * g, -.75, .66), (-57, 0, 341, 20 * g, 25 * g, -.4, .92), (-62, 0, 356, 20.5 * g, 25 * g, -.15, 1), (-64, 0, 372, 17 * g, 20.6 * g, -.15, 1)]),
               key, [0, .15, .4, .75, 1], cap=cap)
        if trim:
            sleeve(m, s, self.rows([(-63.6, 0, 371, 14, 17, -.15, 1), (-63.7, 0, 370, 18.6, 22, -.15, 1), (-65, 0, 379, 18.6, 22, -.15, 1), (-65, 0, 379.6, 13, 15, -.15, 1)]), trim, [0, 0, 1, 1], cap=cap)

    def fore(self, m, s, key="long", bare=False, slim=1.0, cap="3c2832", end=451):
        rows = [(-64, 0, 368, 13.8, 15.8, -.15, 1), (-68.5, -1, 394, 13.6, 15, -.18, 1), (-72.5, -4, 418, 12.2, 13.6, -.18, 1), (-76, -7, 438, 10.2, 11.6, -.18, 1), (-78, -9, end, 9.6, 11.2, -.1, 1)]
        rows = [(x, d, y, a * slim, b * slim, *r) for x, d, y, a, b, *r in rows]
        if bare:
            m.limb(flip(self.rows(rows), s), n=8, ink=INKS[self.k]["skin"])
        else:
            sleeve(m, s, self.rows([*rows, (-78, -9, end + .6, 6, 7, -.1, 1)]), key, [.02, .3, .55, .8, 1, 1], cap=cap)

    def cuff(self, m, s, y0, y1, r, key="trim", flare=1.0, cap="3c2832"):
        """A band round the forearm between two heights of Luciana's sheet."""
        t = lambda y: (-64 - 14 * (y - 370) / 81, -9 * max(0, (y - 380) / 71))
        (x0, d0), (x1, d1) = t(y0), t(y1)
        sleeve(m, s, self.rows([(x0, d0, y0 + .4, r * .62, r * .72, -.16, 1), (x0, d0, y0, r, r * 1.14, -.16, 1), (x1, d1, y1, r * flare, r * 1.14 * flare, -.14, 1), (x1, d1, y1 + .5, r * .62, r * .72, -.14, 1)]), key, [0, 0, 1, 1], cap=cap)

    def bell(self, m, s, key="sleeve", mouth=1.0, lining="30203c", trim=GOLD):
        """A wide wizard's sleeve: narrow on the upper arm, open like a bell flower over the wrist, longer below."""
        g = mouth
        rows = [(-34, 0, 331, 9, 15, -.95, .3), (-48, 0, 330, 16.5, 21.5, -.75, .66), (-57, 0, 341, 19.4, 24.4, -.4, .92), (-61.5, 0, 357, 18.6, 23.4, -.15, 1), (-65.5, 0, 380, 16.6, 20.6, -.15, 1),
                (-70, -2, 402, 18.4 * g, 22.6 * g, -.18, 1), (-75, -4, 424, 22.6 * g, 28 * g, -.18, 1), (-78.6, -5, 441, 26 * g, 33 * g, -.14, 1),
                (-79.4, -5, 446, 26.4 * g, 33.6 * g, -.14, 1), (-79.2, -5, 444.6, 23 * g, 30 * g, -.14, 1), (-74, -4, 420, 13, 15, -.14, 1)]
        start = sleeve(m, s, self.rows(rows), key, [0, .10, .22, .36, .52, .68, .84, .97, 1, None, None], cap=lining, n=12)
        for j, ink in ((7, trim), (8, trim), (9, lining)):
            m.inks[start + j * 12:start + (j + 1) * 12] = [ink] * 12
        k = sum(len(f) for f in m.polys[:start + 7 * 12])
        for i in range(k, k + 24 * 4):
            m.coords[i] = drawn_cast.PLAIN

    def open(self, m, s, k=.96):
        start = len(m.polys)
        open_hand(m, s, 78.5 + self.wide, -9.5, self.y(453), k)
        m.tiles[start:] = ["plain"] * (len(m.polys) - start)

    def grip(self, m, k=.86):
        """The right hand closed on a staff: palm behind it, four fingers round its outside, the thumb across the first of them."""
        skin = INKS[self.k]["skin"]
        wx, wd, wy = -76 - self.wide, -7, self.y(438)
        m.palm = m.xyz(wx - 4 * k + 3, wd - 30 * k + 16, wy + 54 * k - 4)
        c = m.palm + V(SHAFT)
        wrist = [(y, [(x + r * cos(tau * i / 10), d + w * sin(tau * i / 10)) for i in range(10)]) for y, x, d, r, w in [(58, 4, 31, 11, 13), (38, 2, 27, 11.4, 13.4)]]
        palm = [(24, [(12, 20), (9, 30), (-2, 34), (-11, 30), (-15, 20), (-13, 12), (-10, 7), (-7, 9), (0, 10), (9, 10)]),
                (13, [(13, 15), (8, 22), (-3, 25), (-13, 20), (-19, 9), (-19, -2), (-11, -5), (-9, 5), (-4, 9), (8, 9)]),
                (-8, [(10, 14), (5, 20), (-5, 22), (-14, 17), (-19, 8), (-19, -3), (-11, -5), (-9, 5), (-4, 9), (6, 9)]),
                (-17, [(5, 13), (0, 17), (-6, 18), (-13, 14), (-17, 7), (-17, -2), (-12, -3), (-10, 5), (-5, 10), (3, 10)])]
        m.rings3([[c + V((x, d, z)) * k for x, d in row] for z, row in wrist + palm], skin)
        for z, half, end in [(13, 5.5, 62), (3, 5.6, 76), (-7, 5.3, 73), (-16, 4.6, 57)]:
            rings = []
            for angle, radius, size in [(-102, 14.3, 1.1), (-90, 14.1, 1.1), (-45, 13.7, 1), (0, 13.5, 1), (45, 13, .9), (end, 12, .65)]:
                a = radians(angle)
                away = V((sin(a), -cos(a), 0))
                rings.append([c + (away * max(8.85, radius + 5.3 * size * cos(tau * i / 8)) + V((0, 0, z + half * size * sin(tau * i / 8)))) * k for i in range(8)])
            m.rings3(rings, skin)
        start = len(m.polys)
        m.tube([(*(c + V((x, d, z)) * k), r * k, r * k) for x, d, z, r in [(6, 15, 6, 8), (14, 10, 12, 7.6), (16, -2, 15, 7), (12, -14, 14, 6.2), (6, -17, 10, 4)]], skin, n=7, axis=(0, 0, 1))
        m.outward(start)


# ---------------------------------------------------------------- things carried

SHAFT = (-3, -16, 0)        # centre of the staff relative to the joint of the right palm


class Staff:
    """Something long in the right hand, leaning outwards so that its head clears the brim and its foot the hem."""

    def __init__(self, name, hand, lean=9):
        self.m = Worn(hand.k, name, hand.palm, hand)
        self.c = hand.palm + V(SHAFT)
        self.lean = radians(lean)
        self.foot = -(self.c.z - 4) / cos(self.lean)

    def at(self, h, out=0, deep=0):
        """x, depth, y at a height along the shaft above the palm. out: away from the body, deep: backwards."""
        x = self.c.x - sin(self.lean) * h - cos(self.lean) * out
        z = self.c.z + cos(self.lean) * h - sin(self.lean) * out
        return x, self.c.y + deep, self.m.p.sole - z

    def shaft(self, rows, key="wood", n=8, tints=("ffffff", "e2dcd8")):
        """rows: height, radius[, out, deep]."""
        first = len(self.m.verts)
        pts = [(*self.at(h, *(o or (0, 0))), r, r) for h, r, *o in rows]
        start = self.m.limb(pts, n=n)
        long = rows[-1][0] - rows[0][0]
        # the island is a hand's length of wood: run up and down it rather than stretch it
        up = [abs(((h - rows[0][0]) / 118) % 2 - 1) for h, *_ in rows]
        paper(self.m, start, first, n, key, up, 2, tints)
        return start

    def ring(self, h0, h1, r, ink=GOLD, n=8, o=(0, 0)):
        return self.m.limb([(*self.at(h, *o), q, q) for h, q in ((h0, r * .8), (h0 + .6, r), (h1 - .6, r), (h1, r * .8))], n=n, ink=ink)

    def gem(self, h, r, tall, inks, n=6, o=(0, 0)):
        m = self.m
        start = m.limb([(*self.at(h + tall * t, *o), r * q, r * q) for t, q in ((-1, .16), (-.35, 1), (.3, .92), (1, .16))], n=n, ink=inks[0])
        for i in range(3 * n):
            m.inks[start + i] = inks[(i * 2 + i // n) % len(inks)]
        return start


# ---------------------------------------------------------------- assembly

def finish(k, parts, shape=None):
    """Sheet units to millimetres, then the grain and even skin of the town, as drawn_cast.sculpt() does for the villagers."""
    p = patterns[k]
    scale = p.stature / (p.sole - p.top)
    if shape:
        FIGURE[k] = shape
        figure(k, parts)
    for part in parts:
        part.verts = [q * scale for q in part.verts]
        part.pivot *= scale
        if hasattr(part, "palm"):
            part.palm *= scale
    parts[0].hem *= scale
    chin = min(q.z for q in parts[1].verts[:len(CONTOUR) * 8])
    for part in parts:
        weathered(part, INKS[k]["skin"])
        if part.name in ("body", "head", "arm_l", "arm_r", "leg_l", "leg_r"):
            even_skin(part, INKS[k]["skin"], chin)
    if shape:
        figure_shade(k, parts[0], scale)
    return parts
