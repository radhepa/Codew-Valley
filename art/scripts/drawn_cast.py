"""Characters traced facet by facet from their turnaround sheets.

Coordinates are sheet units: x from the spine (+x is character left), depth
into the drawing (negative faces the viewer) and y down the sheet. Every
costume facet samples the front, side or back drawing it faces. Skin is one
pigment, with the features on their own island. See drawn_sheets.py.
"""
from math import exp, sin, cos, pi, tau, hypot, radians, atan2
from valley_mesh import V
from turn_models import Piece, tone, tools, SIDES, WHITE
from turn_patterns import patterns
from drawn_sheets import OWN, SHEETS, view_uv, strip_uv, face_uv, eye_uv, lash_uv, grain_uvs

PLAIN = (6 / 512, 1 - 6 / 640)
INKS = {
    "player": dict(skin=patterns["player"].skull[3], hair="18265f", dark="16294f"),
    "innkeeper": dict(skin=patterns["innkeeper"].skull[3], hair="4a1c10", dark="2a1216"),
    "merchant": dict(skin=patterns["merchant"].skull[3], hair="1b1424", dark="4a1020"),
    "baker": dict(skin=patterns["baker"].skull[3], hair="7a2413", dark="4a3a30"),
    "captain": dict(skin=patterns["captain"].skull[3], hair="c4c9d6", dark="33333c"),
    **{k: dict(skin=patterns[k].skull[3], hair=own.HAIR, dark=own.DARK) for k, own in OWN.items()},
}


class Traced(Piece):
    """A mesh whose facets pick the drawing they face."""

    def facet(self, ids, ink=WHITE, uv=None, smooth=False):
        self.polys.append(tuple(ids))
        self.inks.append(ink)
        self.tiles.append("cloth" if smooth else "plain")
        self.coords.extend(uv or [PLAIN] * len(ids))

    def at(self, x, d, y):
        return self.vertex(self.xyz(x, d, y))

    def project(self, start, views="FSB", mirror=False, clamp=None, inset=None, side=1.0, rows=(0, 999), lift=0):
        """Give the facets from `start` on the UVs of the view they face."""
        n = sum(len(f) for f in self.polys[:start])
        for f in self.polys[start:]:
            pts = [self.verts[i] for i in f]
            normal = V((0, 0, 0))
            for a, b in zip(pts, pts[1:] + pts[:1]):
                normal += a.cross(b)
            nx, ny = abs(normal.x) * side, normal.y
            view = "S" if nx > abs(ny) and "S" in views else "F" if ny <= 0 else "B"
            if view not in views:
                view = views[0]
            for q in pts:
                x, d, y = q.x, -q.y, self.p.sole - q.z
                if inset:   # stay clear of the outline, where the neighbours start
                    mx, md = inset(y)
                    x, d = mx + (x - mx) * .84, md - 7 * (view == "S") + (d - md) * .84
                y = max(rows[0], min(rows[1], y - lift))
                if views == "T":
                    uv = strip_uv(self.k, 26 * sin(3 * atan2(q.x, -q.y)), y)
                elif view == "S":
                    uv = strip_uv(self.k, d, y) if "T" in views else view_uv(self.k, "S", d, y)
                else:
                    if clamp:
                        w = clamp(y)
                        x = max(-w, min(w, x))
                    if mirror:
                        x = -abs(x)
                    elif view == "B":
                        x = -x
                    uv = view_uv(self.k, view, x, y)
                self.coords[n] = uv
                n += 1

    def outward(self, start):
        """Wind one closed solid so its faces point out."""
        pts = [self.verts[i] for f in self.polys[start:] for i in f]
        mid = sum(pts, V((0, 0, 0))) / len(pts)
        volume = 0
        for f in self.polys[start:]:
            a = self.verts[f[0]] - mid
            for i, j in zip(f[1:], f[2:]):
                volume += a.dot((self.verts[i] - mid).cross(self.verts[j] - mid))
        if volume < 0:
            self.polys[start:] = [f[::-1] for f in self.polys[start:]]

    def rings3(self, rings, ink=WHITE, smooth=False, caps=(True, True), cap=None):
        """Join closed rings of points into a solid and return its first facet."""
        start = len(self.polys)
        ids = [[self.vertex(q) for q in ring] for ring in rings]
        n = len(ids[0])
        for a, b in zip(ids, ids[1:]):
            for i in range(n):
                t = (i + 1) % n
                self.facet((a[i], a[t], b[t], b[i]), ink, smooth=smooth)
        if caps[0]:
            self.facet(ids[0][::-1], cap or ink)
        if caps[1]:
            self.facet(ids[-1], cap or ink)
        self.outward(start)
        return start

    def loft(self, rows, n=16, power=.86, **kw):
        """rows: y, half width, front, back[, centre x[, front drop[, back drop]]]"""
        rings = []
        for y, w, f, b, *opt in rows:
            cx, df, db = (*opt, 0, 0, 0)[:3]
            ring = []
            for i in range(n):
                a = tau * i / n
                u, v = sin(a), cos(a)
                u = (abs(u) ** power) * (1 if u > 0 else -1)
                c = (abs(v) ** power) * (1 if v > 0 else -1)
                ring.append(self.xyz(cx + w * u, -(f if c > 0 else b) * c, y + (df if c > 0 else db) * abs(c)))
            rings.append(ring)
        return self.rings3(rings, **kw)

    def limb(self, rows, n=8, turn=None, **kw):
        """rows: x, depth, y, thickness, breadth. Sections follow the path."""
        pts = [self.xyz(*r[:3]) for r in rows]
        rings = []
        for i, r in enumerate(rows):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            if len(r) > 5:
                t = V((r[5], 0, -r[6])).normalized()
            fwd = (V((0, -1, 0)) + t * t.y).normalized()
            lat = t.cross(fwd).normalized()
            ring = []
            for j in range(n):
                a = tau * (j + .5) / n
                q = pts[i] + lat * (r[3] * cos(a) * 1.05) + fwd * (r[4] * sin(a) * 1.05)
                ring.append(turn(q) if turn else q)
            rings.append(ring)
        return self.rings3(rings, **kw)

    def slab(self, grid, inside, ink=WHITE, back=None, smooth=False):
        """A sheet of facets with thickness. inside(q) gives the rear surface."""
        start = len(self.polys)
        top = [[self.vertex(q) for q in row] for row in grid]
        low = [[self.vertex(inside(q)) for q in row] for row in grid]
        for a, b in zip(top, top[1:]):
            for i in range(len(a) - 1):
                self.facet((a[i], a[i + 1], b[i + 1], b[i]), ink, smooth=smooth)
        for a, b in zip(low, low[1:]):
            for i in range(len(a) - 1):
                self.facet((b[i], b[i + 1], a[i + 1], a[i]), back or ink)
        for a, b in ((top[0], low[0]), (low[-1], top[-1])):
            for i in range(len(a) - 1):
                self.facet((b[i], b[i + 1], a[i + 1], a[i]), ink)
        for i in (0, -1):
            for j in range(len(top) - 1):
                q = (top[j][i], top[j + 1][i], low[j + 1][i], low[j][i])
                self.facet(q if i == 0 else q[::-1], ink)
        self.outward(start)
        return start

    def spike(self, base, tip, swell=None, ink=WHITE, smooth=False):
        """A faceted lock from a ring of base points to one tip."""
        base = [self.xyz(*q) for q in base]
        tip = self.xyz(*tip)
        mid = sum(base, V((0, 0, 0))) / len(base)
        bend = self.xyz(*swell) if swell else mid.lerp(tip, .45)
        start = len(self.polys)
        a = [self.vertex(q) for q in base]
        b = [self.vertex(bend + (q - mid) * .62) for q in base]
        t = self.vertex(tip)
        for i in range(len(a)):
            j = (i + 1) % len(a)
            self.facet((a[i], a[j], b[j], b[i]), ink, smooth=smooth)
            self.facet((b[i], b[j], t), ink, smooth=smooth)
        self.facet(a[::-1], ink)
        self.outward(start)
        return start


def toward_axis(t, lift=0):
    def move(q):
        r = hypot(q.x, q.y) or 1
        return V((q.x * (1 - t / r), q.y * (1 - t / r), q.z + lift))
    return move


# ---------------------------------------------------------------- head

CONTOUR = [(0, -1), (.32, -.985), (.58, -.94), (.78, -.82), (.92, -.60), (1, -.28),
           (1, .10), (.86, .60), (.48, .90), (0, 1)]
CONTOUR += [(-u, d) for u, d in CONTOUR[-2:0:-1]]


def skull(k, body, rows, nose, bald):
    """rows: y, half width, front, back. bald(i, y) marks exposed skin."""
    p = patterns[k]
    ink = INKS[k]
    m = Traced(k, "head", (0, 0, p.sole - p.eyes[-1] - 5), body)
    rings = [[m.at(u * w, -d * (-f) if d < 0 else d * b, y + (max(0, d + .5) * -lift)) for u, d in CONTOUR]
             for y, w, f, b, lift in rows]
    n = len(CONTOUR)
    for j, (hi, lo) in enumerate(zip(rings, rings[1:])):
        for i in range(n):
            t = (i + 1) % n
            ids = (lo[i], lo[t], hi[t], hi[i])
            if bald(min(i, n - 1 - i), rows[j][0]):
                front = i <= 4 or i >= n - 5
                uv = [face_uv(k, m.verts[v].x, p.sole - m.verts[v].z) for v in ids] if front else None
                m.facet(ids, ink["skin"], uv, True)
            else:
                m.facet(ids, ink["hair"], None, True)
    m.facet(rings[0], ink["hair"])
    m.facet(rings[-1][::-1], ink["skin"])

    def surface(x, y):
        """Depth of the face at a point in the front drawing."""
        x = abs(x)
        j = next((q for q in range(len(rows) - 2) if rows[q + 1][0] >= y), len(rows) - 2)
        t = max(0, min(1, (y - rows[j][0]) / (rows[j + 1][0] - rows[j][0])))
        edge = [m.verts[a].lerp(m.verts[b], t) for a, b in zip(rings[j][:7], rings[j + 1][:7])]
        for a, b in zip(edge, edge[1:]):
            if x <= b.x:
                return a.y + (b.y - a.y) * (x - a.x) / max(.01, b.x - a.x)
        return edge[-1].y
    m.surface = surface

    # A faceted wedge: bridge, tip and shaded underside.
    prev = None
    for y, w, relief in nose:
        line = [m.at(s * w, surface(s * w, y) - relief * (1 - abs(s) ** 1.5) + .4 * abs(s), y - abs(s))
                for s in (-1, -.42, .42, 1)]
        if prev:
            under = y > nose[-2][0]
            for i in range(3):
                ids = (line[i], line[i + 1], prev[i + 1], prev[i])
                m.facet(ids, tone(ink["skin"], .93, .84, .80) if under else ink["skin"], None, not under)
        prev = line
    return m


def eye(m, lids):
    """lids: x, top, bottom of the eye on the left of the front drawing."""
    c = SHEETS[m.k]["centre"]["F"]
    for s, _ in SIDES:
        rows = []
        for x, top, low in lids:
            x = (x - c) if s < 0 else (c - x)
            rows.append([(m.at(x, m.surface(x, y) - 1.0, y), eye_uv(m.k, s, x, y)) for y in (low, (low + top) / 2, top)])
            rows[-1].insert(0, (m.at(x, m.surface(x, low) - 1.0, low + .5), lash_uv(m.k, s, x)))
        for a, b in zip(rows, rows[1:]):
            for j in (0, 1, 2):
                ids, uv = zip(a[j], b[j], b[j + 1], a[j + 1])
                if s > 0:
                    ids, uv = ids[::-1], uv[::-1]
                m.polys.append(tuple(ids))
                m.inks.append(WHITE)
                m.tiles.append("eye")
                m.coords.extend(uv)


def ear(m, x, depth, y, size=1.0, tilt=.35):
    """Round human ear: folded rim, bowl and lobe."""
    skin = INKS[m.k]["skin"]
    rim = [(-6, -10), (0, -14), (6, -12), (9, -6), (8, 2), (5, 8), (1, 13), (-4, 12), (-6, 4)]
    for s, _ in SIDES:
        rings = []
        for out, k in ((-4, .92), (4, 1), (6, .84), (3.4, .56)):
            rings.append([m.xyz(s * (x + (out + tilt * u * k) * size), depth + u * k * size, y + v * k * size) for u, v in rim])
        start = m.rings3(rings, skin, smooth=True, cap=tone(skin, .80, .64, .60))
        n = len(rim)
        for i in range(n):
            m.inks[start + 2 * n + i] = tone(skin, .88, .76, .72)


def hazel_head(body):
    rows = [(226, 44, 55, 40, 0), (240, 50, 62, 46, 0), (258, 54, 64.5, 52, 0), (272, 54, 63.5, 54, 0), (286, 53.5, 63, 53, 4),
            (298, 48.5, 62.5, 44, 9), (309, 36, 60.5, 28, 12), (318, 21, 57, 8, 14), (324.5, 8, 52, -14, 14)]
    m = skull("baker", body, rows, [(275, 2.6, .4), (281, 4, 5), (286.5, 5.6, 11.5), (290, 5, 7), (293, 3.6, .2)],
              lambda i, y: y >= 240 and (i <= 3 if y < 286 else i <= 6 if y < 318 else True))
    eye(m, SHEETS["baker"]["lids"])
    from drawn_parts import brows       # that module builds on this one
    brows(m, [(33, 256), (27.5, 251.6), (21, 250), (13.5, 251.4), (8, 254.4)],
          [(32.6, 257), (27.5, 254.2), (21, 253.4), (14, 254.8), (8.6, 256.6)], "7a2413", out=(1.4, 2.6))
    ear(m, 55.5, 1, 277, 1.0)

    # Bob: a flared mantle of eight folded locks behind the ears.
    grid = []
    for y0, w, b, tip in [(234, 55, 51, 0), (257, 63, 60, 0), (274, 72.5, 66, 0), (289, 80, 71, 0), (305, 76.5, 66, 0), (319, 66, 57, 1)]:
        row = []
        for i in range(17):
            a = radians(-84 + 168 * i / 16)
            ridge = 2.4 if i % 2 else -1.6
            back = cos(a)
            y = y0 + (12 * back if y0 < 270 else 4 * back) + tip * (8 if i % 2 else 0)
            row.append(m.xyz((w + ridge) * sin(a), 5 + (b + ridge - 5) * back, y))
        grid.append(row)
    start = m.slab(grid, toward_axis(9), back=INKS["baker"]["hair"])
    m.project(start, rows=(262, 318), clamp=lambda y: 76 - max(0, y - 296) * .7)

    def cheek(d):
        d = d / 64 if d < 0 else d / 54
        for (u0, d0), (u1, d1) in zip(CONTOUR, CONTOUR[1:10]):
            if d <= d1:
                return 54 * (u0 + (u1 - u0) * max(0, (d - d0) / (d1 - d0)))
        return 0

    # Locks in front of the ears sweep down to a point on the cheek.
    for s, _ in SIDES:
        grid = []
        for y, front, back, off in [(230, -58, 18, 2), (246, -54, 18, 4.5), (261, -47, 10, 6.5), (268, -43, -4, 7.5), (279, -40, -5, 8.5), (291, -42, -9, 7.5), (301, -49, -28, 3)]:
            row = []
            for t in (0, .33, .7, 1):
                d = front + (back - front) * t
                w = cheek(d) + off * (.3 if t == 0 else .8 if t < 1 else 1) + (1.8 if t in (.33, .7) else 0)
                row.append(m.xyz(s * w, d, y + (4 * sin(pi * t) if y > 295 else 0)))
            grid.append(row)
        start = m.slab(grid, toward_axis(6), back=INKS["baker"]["hair"])
        m.project(start, rows=(254, 296))

    # Fringe, cut to the tips and partings in the front drawing.
    cut = [(-50, 280), (-48.5, 268), (-44.5, 258), (-37, 250.5), (-30, 247.5), (-21, 242), (-13.5, 240), (-6, 248.5), (3, 241),
           (12, 233), (18, 236), (20, 246.5), (26, 241.5), (32, 237.5), (37.5, 243), (44, 254), (48.5, 268), (50, 280)]
    grid = []
    for t in (0, .5, .8, 1):
        row = []
        for i, (x, y) in enumerate(cut):
            yy = 222 + (y - 222) * t
            xx = x * (.93 + .07 * t)
            row.append(V((xx, m.surface(min(53, abs(xx)), yy) - (5.5, 5, 4, 2.2)[int(t > 0) + int(t > .5) + int(t > .8)]
                          - (1.4 if i % 2 else 0), m.p.sole - yy)))
        grid.append(row)
    start = m.slab(grid, lambda q: V((q.x, q.y + 3.4, q.z)), back=INKS["baker"]["hair"])
    m.project(start, "F", rows=(243, 999))

    m.hat = len(m.polys)
    # Toque. Each ring leans back with the band. Pleats alternate under the crown.
    rings = []
    n = 12
    for w, f, b, mid, front, back in [(58, 66, 57, 240, 228, 255), (64.5, 73, 63.5, 239.5, 227.5, 257), (63.5, 70, 63, 222, 209.5, 239.5),
                                      (82, 80, 83, 203, 187, 219), (81, 77, 82, 194, 177, 206),
                                      (71, 65, 60, 178, 163, 182), (36, 36, 18, 162, 157, 162)]:
        ring = []
        for i in range(n):
            a = tau * (i + .5) / n
            u, c = sin(a), cos(a)
            y = mid + ((front if c > 0 else back) - mid) * abs(c)
            ring.append(m.xyz(w * 1.03 * u, -(f if c > 0 else b) * 1.03 * c, y))
        rings.append(ring)
    start = m.rings3(rings, cap="f4ead6")
    tones = [("6b4a3a",) * 2, ("eee2cc", "ebdfc8"), ("e0d1b5", "e3d5bb"), ("efe4cf", "ece0ca"), ("f3e9d5", "eee2cc"), ("f6eddb", "f2e7d2")]
    for j, pair in enumerate(tones):
        for i in range(n):
            m.inks[start + j * n + i] = pair[i % 2]
    m.inks[start + len(tones) * n] = "6b4a3a"
    return m


def rook_head(body):
    rows = [(150, 52, 48, 55, 0), (164, 57, 58, 60, 0), (184, 59.5, 62, 62, 0), (206, 60.5, 62.5, 62, 0), (222, 60.5, 63, 58, 0), (236, 58.5, 65, 48, 0),
            (252, 53, 63.5, 40, 0), (267, 39, 61, 34, 0), (277, 22, 59, 28, 0), (283.5, 9, 55, 18, 0)]
    m = skull("captain", body, rows, [(202, 4, .5), (214, 6, 5), (228.5, 9.5, 17), (234, 9, 9), (238.5, 6, .2)],
              lambda i, y: y >= 164 and (i <= 5 if y < 236 else i <= 6 if y < 252 else True))
    eye(m, SHEETS["captain"]["lids"])
    ear(m, 60, 6, 219, 1.18)
    # Pale brows are solid wedges, since ink can only darken the skin.
    for s, _ in SIDES:
        top = [(-46, 192), (-34, 185), (-24, 189), (-10.5, 199)]
        low = [(-45.5, 193.5), (-33, 193), (-22, 197.5), (-9.5, 203)]
        grid = [[m.xyz(-s * x, m.surface(x, y) - d, y) for x, y in line] for line, d in ((top, 1.4), (low, 2.2))]
        m.slab(grid if s < 0 else grid, lambda q: q + V((0, 2.6, 0)), "f6f7fa")

    # Swept-back mass of hair. Each column runs from the crown to the hairline,
    # past the temple and round the nape.
    wall = [(112, 20, 14, 24), (121, 40, 40, 40), (130, 54, 58, 56), (147, 64, 71, 70), (163, 67.5, 69, 74), (174, 66.5, 65.5, 77),
            (188, 65, 65, 77), (205, 64, 65, 77), (220, 63.5, 66, 75), (240, 56, 66, 58), (256, 42, 60, 42), (268, 30, 50, 33)]

    def mass(a, y):
        j = next((q for q in range(len(wall) - 2) if wall[q + 1][0] >= y), len(wall) - 2)
        t = max(0, min(1, (y - wall[j][0]) / (wall[j + 1][0] - wall[j][0])))
        w, f, b = (p + (q - p) * t for p, q in zip(wall[j][1:], wall[j + 1][1:]))
        c = cos(a)
        u = sin(a)
        return m.xyz(w * (abs(u) ** .9) * (1 if u > 0 else -1), -(f if c > 0 else b) * (abs(c) ** .9) * (1 if c > 0 else -1), y)
    # angle from the front, lowest hair
    line = [(0, 176), (13, 169.5), (26, 163.5), (38, 166), (47, 176), (55, 200), (64, 231), (74, 214), (84, 205), (96, 203),
            (105, 214), (113, 238), (125, 254), (140, 262), (158, 266), (180, 268)]
    line = [(-a, y) for a, y in line[:0:-1]] + line
    grid = []
    for t in (0, .16, .34, .55, .78, 1):
        grid.append([mass(radians(a), 113 + (y - 113) * t) for a, y in line])
    start = m.slab(grid, toward_axis(5), back=INKS["captain"]["hair"], smooth=True)
    m.facet([m.vertex(q) for q in grid[0][:-1]], WHITE)
    m.project(start, rows=(85, 256))

    # Locks breaking out of the mass: base on the head, then the drawn tip.
    def lock(a, y, spread, up, tip):
        """A broad kite-shaped shingle: flush at the root, ridged to its tip."""
        root = [mass(radians(a - spread), y - 6), mass(radians(a), y - up), mass(radians(a + spread), y - 6)]
        root = [m.xyz(q.x * .975, q.y * .975, m.p.sole - q.z) for q in root]
        tip = m.xyz(*tip)
        ridge = mass(radians(a), y - up * .45)
        ridge = V((ridge.x * 1.05, ridge.y * 1.05, ridge.z)).lerp(tip, .22)
        under = mass(radians(a), y + 26)
        start = len(m.polys)
        l, u, r, g, t, n = [m.vertex(q) for q in (*root, ridge, tip, V((under.x * .985, under.y * .985, under.z)))]
        for ids in ((l, g, u), (u, g, r), (l, t, g), (g, t, r), (l, n, t), (t, n, r), (l, u, n), (u, r, n)):
            m.facet(ids)
        m.outward(start)
        m.project(start, "B" if abs(a) > 125 else "S", rows=(118, 256), clamp=lambda y: 64)

    def crown(points, tip, swell):
        m.project(m.spike(points, tip, swell))
    crown([(-46, -50, 136), (-6, -68, 137), (30, -52, 134), (34, 6, 124), (-36, 10, 126)], (21, 19, 87), (3, -24, 112))
    crown([(12, -44, 136), (54, -36, 143), (58, 22, 140), (12, 30, 124)], (52, 38, 108), (40, 0, 123))
    crown([(-58, -36, 146), (-14, -42, 130), (-12, 30, 124), (-60, 26, 142)], (-38, 52, 113), (-36, 6, 123))
    lock(82, 146, 38, 30, (81, 24, 136))
    lock(-82, 150, 38, 30, (-77, 28, 143))
    for a, y, spread, up, tip in [(180, 142, 36, 36, (4, 87, 143)), (134, 148, 32, 34, (58, 57, 152)), (-134, 148, 32, 34, (-58, 57, 155)),
                                  (157, 182, 32, 38, (31, 92, 187)), (-157, 182, 32, 38, (-29, 92, 190)), (112, 188, 28, 36, (72, 36, 196)), (-112, 188, 28, 36, (-72, 36, 199)),
                                  (180, 218, 32, 38, (2, 85, 226)), (135, 222, 30, 36, (53, 59, 235)), (-135, 222, 30, 36, (-53, 59, 237))]:
        lock(a, y, spread, up, tip)
    return m


# ---------------------------------------------------------------- costume

def on_loft(rows, power, x, y, back, n=16):
    """Depth of a loft's facets at a point in the front or back drawing."""
    j = next((q for q in range(len(rows) - 2) if rows[q + 1][0] >= y), len(rows) - 2)
    t = max(0, min(1, (y - rows[j][0]) / (rows[j + 1][0] - rows[j][0])))
    w, f, b = (u + (v - u) * t for u, v in zip(rows[j][1:4], rows[j + 1][1:4]))
    ring = [(w * sin(tau * i / n) ** power if i else 0, (b if back else f) * cos(tau * i / n) ** power if i < n // 4 else 0)
            for i in range(n // 4 + 1)]
    for (x0, d0), (x1, d1) in zip(ring, ring[1:]):
        if abs(x) <= x1:
            return d0 + (d1 - d0) * (abs(x) - x0) / (x1 - x0)
    return 0


def band(m, rows, power, path, half, back, lift=2.4, thick=5, ink=WHITE):
    """A strap laid over a loft along a path of x, y points."""
    grid = []
    s = 1 if back else -1
    for i, (x, y) in enumerate(path):
        a, b = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
        q = hypot(b[0] - a[0], b[1] - a[1])
        nx, ny = (b[1] - a[1]) / q * half, -(b[0] - a[0]) / q * half
        grid.append([m.xyz(x + k * nx, s * (on_loft(rows, power, x + k * nx, max(rows[0][0] + 1, y + k * ny), back) + lift), y + k * ny)
                     for k in (-1, 1)])
    return m.slab(grid, lambda q: q + V((0, -s * thick, 0)), ink)


def hazel_body():
    p = patterns["baker"]
    skin = INKS["baker"]["skin"]
    m = Traced("baker", "body", (0, 0, p.sole - p.dress[2] - 26))
    m.hem = p.sole - 554
    power = .9
    m.loft([(284, 17, 20, 14), (300, 19, 24, 16), (322, 19.5, 23, 19), (337, 21, 22, 21), (348, 22, 22, 22)], n=12, power=1, ink=skin, smooth=True)
    rows = [(335.5, 23, 24.5, 23), (341, 34, 30, 28), (345.5, 48, 33, 33), (357, 51.5, 41, 36), (372, 52, 52, 37), (391, 53, 62, 36.5),
            (410, 53.5, 58.5, 34), (428, 50, 55, 30), (440, 47.5, 53, 29)]
    skirt = [(449, 47.5, 53, 30), (460, 54, 56, 36), (475, 62.5, 60, 43), (505, 74.5, 67, 54), (540, 86, 75, 64.5)]
    m.project(m.loft(rows, power=power, cap=INKS["baker"]["dark"], smooth=True), "T")
    m.project(m.loft(skirt, power=power, caps=(True, False), cap="30201f", smooth=True), "T")
    m.loft([(538, 85, 74, 63), (539, 87.5, 76.5, 66), (549, 90, 78.5, 68.5, 0, 5, 3), (549.5, 87, 75, 65, 0, 5, 3)], power=power, caps=(False, False), ink="e6d9c1")
    # The dark lining runs up inside to the waist: a flat lid would poke through when a knee lifts the hem.
    inside = m.loft([(549.5, 87, 75, 65, 0, 5, 3), (505, 70, 62.5, 49.5), (460, 49, 51, 31)], power=power, caps=(False, True), ink="30201f")
    m.polys[inside:] = [f[::-1] for f in m.polys[inside:]]
    # Apron bib and skirt are cut panels lying over the dress.
    def panel(rows, levels, ridges):
        # Columns follow the vertical edges of the loft, so the cloth lies flat.
        grid = []
        for y, w in levels:
            j = next((q for q in range(len(rows) - 2) if rows[q + 1][0] >= y), len(rows) - 2)
            k = max(0, min(1, (y - rows[j][0]) / (rows[j + 1][0] - rows[j][0])))
            girth = rows[j][1] + (rows[j + 1][1] - rows[j][1]) * k
            right = [0] + [min(w - 1, girth * sin(tau * i / 16) ** power) for i in ridges] + [w]
            grid.append([m.xyz(x, -on_loft(rows, power, abs(x), y, False) - 2.2, y) for x in [-x for x in right[:0:-1]] + right])
        start = m.slab(grid, lambda q: q + V((0, 4, 0)), smooth=True)
        m.project(start, "F", inset=lambda y: (0, 0))
        return grid
    panel(rows, [(371, 43), (376, 44), (391, 44.5), (410, 43), (428, 39.5), (441, 37.5)], (1, 2))
    panel(skirt, [(449, 36), (460, 40), (475, 45), (505, 53), (538.5, 59)], (1,))
    start = panel([(537, 89.5, 79, 67), (549, 92.5, 81.5, 69)], [(538, 59), (549, 61)], (1,))
    for q in m.verts[-20:]:   # keep the hem's front drop
        if q.z < p.sole - 545:
            q.z -= 5 * (1 - (q.x / 90) ** 2)
    for i in range(len(m.polys) - 28, len(m.polys)):
        m.inks[i] = "efe3cd"
        k = sum(len(f) for f in m.polys[:i])
        m.coords[k:k + 4] = [PLAIN] * 4
    for s, _ in SIDES:
        # One continuous strap from the bib, over the shoulder, to the belt.
        path = [(34, 374, 0), (33.5, 362, 0), (32.5, 351, 0), (31.5, 338.5, -20), (30.5, 334, 0), (31.5, 336, 20), (33, 349, 1), (34, 372, 1), (32.5, 391, 1), (30.5, 410, 1), (27, 441, 1)]
        grid = []
        for x, y, side_ in path:
            row = []
            for k in (-5.8, 0, 5.8):
                if side_ in (0, 1) and y != 334:
                    d = (1 if side_ else -1) * (on_loft(rows, power, x + k, y, bool(side_)) + (6.5 if y < 355 else 2.6))
                else:
                    d = side_
                row.append(m.xyz(s * (x + k), d, y + (.42 * (k + 6) if y < 345 else 0)))
            grid.append(row)
        m.slab(grid, lambda q, s=s: q + (V((s * 30, 0, p.sole - 372)) - q).normalized() * 4.5, "eadec7")
    m.loft([(439, 47, 52, 28), (440, 51, 57.5, 33), (451, 51, 57.5, 33), (452, 47, 52, 28)], power=power, ink="eadec7")
    # Bow: knot, two folded loops and hanging tails.
    m.loft([(437, 6, -31, 41), (440, 9, -30, 46), (452, 8.5, -30, 46), (456, 5.5, -31, 42)], n=8, ink="efe4ce")
    for s, _ in SIDES:
        loop = [(4, 38, 447, 5, 5), (17, 43, 445, 11, 6.5), (30, 42, 448, 14, 7), (38, 38, 452, 11, 4.5)]
        m.limb([(s * x, d, y, r, w, s * 1, -.12) for x, d, y, r, w in loop], n=6, ink="e2d5bb")
        tail = [(5, 40, 452, 4.5, 2), (12, 53, 470, 6.5, 2), (21, 66, 496, 7.5, 2)]
        m.limb([(s * x, d, y, r, w) for x, d, y, r, w in tail], n=4, ink="e8dbc3")
    return m


def rook_body():
    p = patterns["captain"]
    m = Traced("captain", "body", (0, 0, p.sole - p.dress[2] - 26))
    m.hem = p.sole - 505
    m.loft([(255, 29, 36, 30), (290, 31, 30, 32)], n=12, power=1, ink=INKS["captain"]["skin"], smooth=True)
    m.project(m.loft([(273.5, 34, 27, 34), (274, 37, 29, 37), (284, 41, 35, 40), (304, 46, 40, 44)], n=12, smooth=True), "FB", clamp=lambda y: 38)
    rows = [(284, 44, 30, 40), (291, 50, 40, 46), (301, 61, 51, 51), (320, 70, 66, 56), (342, 73.5, 74, 59), (366, 71.5, 71, 56), (391, 64.5, 64, 50),
            (391.5, 62, 61, 47.5), (404, 62, 61, 47.5)]
    seam = lambda y: 54 + max(0, min(1, (y - 285) / 60)) * 15 if y < 350 else 70
    m.project(m.loft(rows, power=.8, cap=INKS["captain"]["dark"]), "FSBT", clamp=seam, side=.42)
    m.project(m.loft([(403, 68, 62, 49), (404, 73, 67, 54), (430, 73, 67, 54), (431, 68, 62, 49)], power=.8), "FSBT", clamp=lambda y: 72, side=.42)
    skirt = [(428, 64, 60, 48), (445, 68.5, 64.5, 52), (470, 73.5, 70, 57), (494, 78, 75, 61.5), (505.5, 79.5, 77, 63)]
    m.project(m.loft(skirt, power=.8, cap="3a1218", smooth=True), "FSBT", side=.42)

    # Baldric: a thick band over the left shoulder, front and back.
    for back, path in ((False, [(49, 287), (36, 303), (22, 319), (8, 335), (-5, 351), (-18, 367), (-30, 384), (-42, 403)]),
                       (True, [(49, 287), (38, 303), (24, 320), (10, 336), (-5, 352), (-20, 368), (-36, 385), (-52, 403)])):
        m.project(band(m, rows, .8, path, 8.6, back, 2.6), "B" if back else "F")
    # Belt pouch and buckle stand clear of the tunic.
    def box(x, d, y, w, t, h, views):
        ring = lambda yy, g: [m.xyz(x + a * w * g, d + b * t * g, yy) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        m.project(m.rings3([ring(y - h, .93), ring(y - h * .8, 1), ring(y + h * .85, 1.02), ring(y + h, .9)]), views, inset=lambda yy: (x, -d + 7 * ("S" in views)))
    box(-54.5, -47, 438.5, 20, 17, 19.5, "FS")
    box(-2.5, -67.5, 417.5, 17.5, 3, 14.5, "F")
    return m


# ---------------------------------------------------------------- limbs

def pose(arm, elbow_drop):
    """Turn the drawn arm about its shoulder into the rig's resting pose."""
    s, pivot, angle = arm
    ca, sa = cos(angle), sin(angle)

    def turn(q):
        x, z = q.x * s - pivot.x * s, q.z - pivot.z
        t = max(0, min(1, -z / 130))
        return V(((pivot.x * s + x * ca + z * sa) * s, q.y - elbow_drop * t ** 1.5, pivot.z - x * sa + z * ca))
    return turn


def hand(m, s, turn, skin, fingers, thumb):
    for depth, path in fingers:
        m.limb([(-s * x, depth, y, r, 5.3) for x, y, r in path], n=6, turn=turn, ink=skin, smooth=True)
    m.limb([(-s * x, *q) for x, *q in thumb], n=6, turn=turn, ink=skin, smooth=True)


def flip(rows, s):
    """Limbs are traced on the left of the drawing. Mirror for the other side."""
    return [(-s * r[0], *r[1:5], *((-s * r[5], r[6]) if len(r) > 5 else ())) for r in rows]


def spine(rows, s):
    pts = sorted((r[2], -s * r[0], -r[1]) for r in rows)

    def at(y):
        for a, b in zip(pts, pts[1:]):
            if y <= b[0]:
                t = max(0, (y - a[0]) / max(.01, b[0] - a[0]))
                return a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t
        return pts[-1][1:]
    return at


def hazel_arm(s, side, body):
    p = patterns["baker"]
    skin = INKS["baker"]["skin"]
    m = Traced("baker", "arm_" + side, (s * 53, 0, p.sole - 364), body)
    turn = pose((s, m.pivot, radians(17.5)), 14)

    def cloth(rows, **kw):
        return m.limb(flip(rows, s), n=10, **kw)
    # Puffed sleeve and folded cuff, drawn before the arm is turned.
    first = len(m.verts)
    start = cloth([(-41, 0, 360, 13, 18, -.95, .3), (-51, 0, 361, 20, 25, -.9, .44), (-64, 0, 367, 27, 29.5, -.75, .66), (-74, 0, 379, 28, 30, -.64, .77),
                   (-81.5, 0, 390.5, 20, 22, -.62, .78), (-82, 0, 392, 17, 18, -.62, .78)])
    for j, pair in enumerate([("e9dcc4",) * 2, ("f2e8d4", "ede1cb"), ("efe4cf", "e8dbc3"), ("d8c5a6", "e3d5bb"), ("b7a587",) * 2]):
        for i in range(10):
            m.inks[start + j * 10 + i] = pair[i % 2]
    cloth([(-81, 0, 390.5, 17, 18, -.62, .78), (-82, 0, 392, 21.5, 23, -.62, .78), (-88, 0, 400.5, 20.5, 22, -.62, .78), (-88, 0, 401, 14.4, 15, -.62, .78)], ink="f0e5d0", cap="b39d84")
    for i in range(first, len(m.verts)):
        m.verts[i] = turn(m.verts[i])
    grip = side == "r"
    # Forearm, wrist and palm are one continuous form.
    path = [(-78, 0, 386, 13, 13), (-90, 0, 404, 15, 15.5), (-106, 0, 419, 14.5, 15), (-120, 0, 440, 12, 12.5), (-131, 0, 455, 9.4, 10.5),
            (-138, -2, 465, 10.6, 16), (-146, -5, 477, 10, 20.5), (-150, -5, 485, 6, 18.5)]
    m.limb([(-s * x, *q) for x, *q in path], n=8, turn=turn, ink=skin, smooth=True)
    centre = (-143, 479) if not grip else (-141, 484)
    m.palm = turn(m.xyz(-s * centre[0], -4, centre[1]))
    rows = []
    for j in range(4):
        d = 10.5 - j * 10.4
        k = (.90, 1, .98, .84)[j]
        if grip:
            path = [(-147, 472, 6.2), (-154, 486, 6.2), (-150, 497, 5.9), (-140, 499, 5.5), (-133, 492, 4.6)]
        else:
            path = [(-146, 472, 6.4), (-152.5, 476 + 14 * k, 6.4), (-154, 476 + 28 * k, 5.8), (-151, 476 + 39 * k, 4.2)]
        rows.append((d, path))
    if grip:
        thumb = [(-135, -12, 462, 7.4, 7.4), (-129, -23, 473, 7, 6.8), (-133, -27, 485, 5.6, 5.4), (-140, -27, 490, 4, 4)]
    else:
        thumb = [(-135, -13, 462, 7.4, 7.4), (-129.5, -25, 474, 7.2, 7), (-130.5, -29, 487, 6, 5.8), (-133, -28, 495, 4, 4)]
    hand(m, s, turn, skin, rows, thumb)
    return m


def rook_arm(s, side, body):
    p = patterns["captain"]
    skin = INKS["captain"]["skin"]
    m = Traced("captain", "arm_" + side, (s * 88, 0, p.sole - 312), body)
    first = len(m.verts)
    kw = dict(n=10)

    def plate(rows, **more):
        start = m.limb(flip(rows, s), **{**kw, **more})
        m.project(start, mirror=True, inset=spine(rows, s))
    plate([(-88, 0, 306, 24, 26, 0, 1), (-100, 0, 336, 30, 31, 0, 1), (-101.5, 0, 357, 30.5, 32, 0, 1), (-103, 0, 361, 32, 33.5, 0, 1), (-104, 0, 372, 31, 33, 0, 1),
           (-104.5, 0, 375, 28.5, 31, 0, 1), (-107, 0, 397, 25, 28, 0, 1)], smooth=True)
    plate([(-107, 0, 396, 25, 26, -.15, 1), (-107.5, 0, 395, 31, 31.5, -.15, 1), (-108.5, 0, 402, 31, 31.5, -.15, 1), (-109.5, 0, 405, 29, 30, -.14, 1),
           (-117, 0, 436, 23, 26, -.1, 1), (-117.5, 0, 441.5, 24, 26.5, -.1, 1), (-117, 0, 440, 18, 20, -.1, 1)], cap="3b2620")
    plate([(-117, 0, 438, 19, 22, 0, 1), (-119, 0, 449, 20.5, 24, 0, 1), (-124, 0, 464, 18.5, 25.5, 0, 1), (-127, 0, 479, 16, 24, -.1, 1), (-125, 0, 487, 10, 20, -.3, 1)])
    # Curled fingers and thumb are bare past the glove.
    rows = [(16.5 - j * 11, [(-129, 474, 7.4), (-124, 487, 7.6), (-113, 490, 7.4), (-105, 482, 6.6), (-109, 474, 5)]) for j in range(4)]
    thumb = [(-113, -16, 451, 8, 8), (-103, -23, 459, 9, 8), (-103, -24, 470, 8.5, 7.5), (-109, -23, 477, 5.5, 5.5)]
    hand(m, s, None, skin, rows, thumb)
    # Pauldron: plates arched from chest to back, one course per step outward.
    grid = []
    for x, top, low, d0, flare in [(-53, 281, 336, 36, 0), (-56, 279.5, 343, 40, 0), (-83, 283, 350, 43, 0), (-113, 293.5, 345, 40.5, 0), (-128, 309, 344, 38, 0), (-135, 325, 344, 36, 0), (-136, 340, 343.5, 35, 0)]:
        row = []
        for a in (-1, -.93, -.6, 0, .6, .93, 1):
            t = abs(a)
            y = {0: top, .6: top + (low - top) * .24, .93: top + (low - top) * .82, 1: low}[t]
            d = d0 * {0: 0, .6: .66, .93: .97, 1: 1.05}[t]
            row.append(m.xyz(-s * x, d if a > 0 else -d, y))
        grid.append(row)
    mid = m.xyz(s * 92, 0, 338)
    start = m.slab(grid, lambda q: q + (mid - q) * .08, back="6b6b74")
    m.project(start, "FB", mirror=True, rows=(0, 342))
    for i in range(first, len(m.verts)):
        q = m.verts[i]
        q.y -= 10 * max(0, min(1, (p.sole - 330 - q.z) / 130)) ** 1.5
    m.palm = m.xyz(s * 114, -12, 479)
    return m


def boot(k, s, side, body, thigh, shaft, x0, cuff=None, top=0):
    p = patterns[k]
    m = Traced(k, "leg_" + side, (s * p.joints[3], 0, body.pivot.z), body)
    mirrored = lambda rows: [(y, w, f, b, s * (x0 if not o else o[0]), *(o[1:] if o else ())) for y, w, f, b, *o in rows]
    m.project(m.loft(mirrored(thigh), n=10, power=.92, smooth=True), mirror=True, rows=(top, 999))
    for rows, smooth in shaft:
        if cuff and rows is shaft[0][0]:
            m.loft(mirrored(rows), n=12, power=.84, ink=cuff, cap="5a2c18")
        else:
            m.project(m.loft(mirrored(rows), n=12, power=.84, smooth=smooth), mirror=True)
    return m


def hazel_leg(s, side, body):
    return boot("baker", s, side, body,
                [(505, 20, 22, 22, 24), (545, 21, 28, 21, 29.5), (558, 21, 29, 20.5), (576, 19.3, 27, 25), (600, 19.5, 21, 26)],
                [([(598, 21, 24, 27), (593, 25, 30, 32, 30.5, 8, -2), (595, 27.3, 32, 33.5, 30.5, 8, -2), (611.5, 27.3, 32, 33.5, 30.5, 7, -2), (612.5, 22, 25, 28, 30.5, 7, -2)], False),
                 ([(608, 21.5, 24, 28), (620, 22, 23, 28), (638, 20.3, 21.5, 26.5), (647, 22, 34, 27), (655, 25, 57, 28.5), (664, 27, 64, 30), (674, 28, 66, 31),
                   (674.5, 28.6, 68.5, 32), (682, 28.8, 69.5, 32)], False)], 30.5, "b26c33", top=572)     # the drawing shows skirt above, so carry the stocking up


def rook_leg(s, side, body):
    m = boot("captain", s, side, body,
             [(455, 24, 27, 26, 27), (505, 26, 34, 27, 32), (530, 25, 33, 25), (552, 23.5, 29, 23.5), (580, 23.5, 25, 31)],
             [([(577, 22, 22, 28), (573.5, 28, 25, 34, 33.5), (586, 29.5, 26, 34, 33.5), (588.5, 26.5, 26, 32), (600, 25, 27, 31.5), (626, 21, 20.5, 30), (633, 22.5, 20.5, 31, 34)], False),
              ([(629, 21.5, 20, 30, 34), (633.5, 26.5, 21, 31.5, 34), (642, 27.5, 44, 34, 34.2), (653, 30, 66, 37, 35), (662, 32, 76, 39.5, 35.4), (671, 33.5, 83, 41, 35.6)], False)], 34)
    # Knee guard: a ridged shield standing off the shin.
    x0 = 37
    rows = [[(0, 544, 41)] * 5,
            [(-13, 556, 32), (-7, 552, 38.5), (0, 553, 42.5), (7, 552, 38.5), (13, 556, 32)],
            [(-22.5, 575, 21), (-13, 572, 37), (0, 577, 47), (13, 572, 37), (22.5, 575, 21)],
            [(-23, 586, 20), (-13, 590, 33), (0, 597, 34), (13, 590, 33), (23, 586, 20)]]
    grid = [[m.xyz(s * (x0 + x), -d, y) for x, y, d in row] for row in rows]
    m.project(m.slab(grid, lambda q: q + V((0, 7, 0))), mirror=True, side=.7)
    return m


def weathered(m, skin):
    """Facets without a drawing get the pixel grain of cloth. Skin stays clean and smooth."""
    k = 0
    for f, ink in zip(m.polys, m.inks):
        coords = m.coords[k:k + len(f)]
        pts = [m.verts[i] for i in f]
        normal = V((0, 0, 0))
        for a, b in zip(pts, pts[1:] + pts[:1]):
            normal += a.cross(b)
        # The face is painted from the front, so its pixels would smear into stripes over a bald crown.
        crown = (m.name == "head" and ink == skin and all(u < .5 and v > .8 for u, v in coords)
                 and (normal.normalized().z > .6 or max(v for _, v in coords) > .994))
        if ink == skin:
            if crown:
                m.coords[k:k + len(f)] = [PLAIN] * len(f)
        elif all(uv == PLAIN for uv in coords):
            # Buttons, beads and buckles are smaller than a stitch of cloth.
            if max((a - b).length for a in pts for b in pts) > 40:
                m.coords[k:k + len(f)] = grain_uvs("cloth", pts, normal)
        k += len(f)


def even_skin(m, skin, chin):
    """Light from above falls harder on the chest, neck and hands than on the jaw. Baked shade makes up the
    difference, so one complexion reads as one colour. chin: height of the bottom of the skull."""
    def even(ink, q, s):
        if ink != skin:
            return s
        s = 1 - (1 - s) * .25
        if m.k == "merchant":
            # Her open neckline puts the lit chest beside the shaded jaw, so her cheeks, jaw, neck and hands are lifted to meet it.
            if m.name == "head":
                low = max(0, min(1, 1 - (q.z - chin) / 160))
                side = max(0, min(1, (abs(q.x) - 60) / 100)) * min(1, low * 2)
                return s * min(1.48, 1 + .38 * low + .10 * low ** 4 + .3 * side)
            if m.name == "body":
                return s * (.84 + .42 * max(0, min(1, 1 - (chin - q.z) / 25)))
            return s * .96
        if m.name == "head":
            return s
        near = max(0, min(1, 1 - (chin - q.z) / 45)) if m.name == "body" else 0
        return s * (.84 - .11 * near)
    m.even = even


# The women's figures, as heights on the sheet: bust, how far it stands out and its breadth, waist and how much it narrows,
# hips and how much they widen.
FIGURE = {
    "merchant": (376, 23, 20, 434, .14, 482, .11),
    "miller": (378, 15, 17, 428, .13, 474, .09),
    "herbalist": (379, 15, 17, 428, .13, 474, .09),
    "baker": (386, 14, 18, 440, .13, 486, .06),
    "smith": (391, 15, 19, 443, .13, 484, .08),
    "orchard_keeper": (350, 10, 16, 402, .10, 448, .08),
}


def near(x, r):
    return exp(-abs(x / r) ** 2.5)


def figure(k, parts):
    """Shape a finished costume over the body beneath it. Cloth, beads, straps and long hair move together, so nothing sinks in."""
    bust, out, wide, waist, slim, hips, full = FIGURE[k]
    for m in parts[:2]:
        for q in m.verts:
            y = patterns[k].sole - q.z
            front = max(0, min(1, -q.y / 24))
            q.y -= out * front * near(abs(q.x) - 21, wide) * near(y - bust, 29 if y < bust else 21)
            if m.name == "body":
                size = 1 + out * .003 * near(y - bust, 24) - slim * near(y - waist, 22) + full * near(y - hips, 26)
                q.x *= size
                q.y *= size


def figure_shade(k, m, scale):
    """The fold beneath the bust and the dip in the middle, which the baked light is too soft to show."""
    bust, out, wide = FIGURE[k][:3]
    even = m.even

    def shade(ink, q, s):
        x, y = abs(q.x) / scale, patterns[k].sole - q.z / scale
        if q.y > -20 * scale:
            return even(ink, q, s)
        under = near(x - 20, wide + 4) * near(y - bust - 22, 13)
        dip = near(x, 9) * near(y - bust, 16)
        return even(ink, q, s) * (1 - out * (.024 * under + .012 * dip))
    m.even = shade


# How much longer than drawn the legs and the trunk are. The head keeps its size and rides on top.
TALLER = {"player": 1.072}      # eye to eye with Myriam


def lengthen(k, parts):
    more = TALLER[k] - 1
    neck = parts[1].pivot.z
    points = {id(q): q for part in parts for q in (*part.verts, part.pivot, getattr(part, "palm", None)) if q is not None}
    for q in points.values():
        q.z += more * min(q.z, neck)
    parts[0].hem += more * parts[0].hem


def sculpt(d):
    k = d.id
    p = patterns[k]
    if k in OWN:
        from importlib import import_module
        parts = import_module("drawn_" + k).build()
    elif k == "player":
        from drawn_player import build_player
        parts = build_player()
    elif k == "innkeeper":
        from drawn_bram import build_bram
        parts = build_bram()
    elif k == "merchant":
        from drawn_sable import build_sable
        parts = build_sable()
    else:
        make_body, head, arm, leg = {"baker": (hazel_body, hazel_head, hazel_arm, hazel_leg), "captain": (rook_body, rook_head, rook_arm, rook_leg)}[k]
        body = make_body()
        arms = [arm(s, side, body) for s, side in SIDES]
        parts = [body, head(body), *arms, *[leg(s, side, body) for s, side in SIDES], *tools(k, arms)]
    if k in FIGURE:
        figure(k, parts)
    scale = p.stature / (p.sole - p.top)
    for part in parts:
        part.verts = [q * scale for q in part.verts]
        part.pivot *= scale
        if hasattr(part, "palm"):
            part.palm *= scale
    parts[0].hem *= scale
    if k in TALLER:
        lengthen(k, parts)
    chin = min(q.z for q in parts[1].verts[:len(CONTOUR) * 8])      # the skull comes first
    for part in parts[:6]:
        weathered(part, INKS[k]["skin"])
        if k != "innkeeper":        # Bram's bare torso and arms are painted, already in step with his face
            even_skin(part, INKS[k]["skin"], chin)
    if k in FIGURE:
        figure_shade(k, parts[0], scale)
    return parts
