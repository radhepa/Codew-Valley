"""Thistle, the mayor: round and stately, bald with a fringe of white hair, big moustache, golden collar, chain of office, cane.

Measured from art/specs/sheets/mayor.png, painted by paint_mayor.py. Units and axes are those of drawn_cast.py:
x from the spine (+ is the character's left), depth (negative is the front), y down the sheet.
"""
from math import cos, radians, sin, tau
from valley_mesh import V, tr
from turn_models import SIDES, Piece
from turn_patterns import patterns
from drawn_cast import INKS, PLAIN, skull, eye, ear, flip, on_loft
from drawn_player import Worn, GOLD
from drawn_paint import island_uv
from drawn_sheets import SHEETS, face_uv
from drawn_parts import Hair, bead, belt, gown, jewel, leg, open_hand, sleeve

K = "mayor"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
HAIR_DARK = "a4a6b0"
RUBY = ["f78682", "ae1b35", "700e28", "a31530", "ed5560", "86112d", "c92646", "ffd3a2", "c42040"]

# y, half width, front, back [, centre, front drop, back drop]
# He carries a paunch: it swells below the chain and hangs over the belt.
# Cut up the back of the skirt a little and fan it out clear of the rising heel.
GOWN = [(276, 36, 40, 38), (290, 62, 52, 52), (306, 75, 60, 58), (326, 80, 69, 62), (350, 84, 79, 64), (374, 87, 85, 65), (392, 87, 85, 65), (404, 83, 78, 64), (434, 82, 74, 64), (446, 87, 78, 66),
        (470, 92, 82, 71, 0, 0, -1), (498, 96, 86, 79, 0, 0, -5), (527, 101, 90, 88, 0, 0, -10)]


def head(body):
    rows = [(133, 10, 12, 14, 0), (136.5, 31, 35, 33, 0), (146, 49, 54, 49, 0), (161, 62, 66, 58, 0), (180, 68, 72, 62, 0), (200, 70, 74, 62, 0), (220, 70, 74.5, 60, 0), (238, 68, 74, 54, 3),
            (252, 61, 72.5, 43, 7), (263, 47, 69, 27, 9), (271.5, 24, 62, 2, 10)]
    m = skull(K, body, rows, [(205, 3, .5), (214, 5.6, 5), (223, 9.6, 12.5), (231, 12.6, 18.5), (236.8, 10.6, 12), (240.4, 6, .3)], lambda i, y: True)
    m.inks = [SKIN if ink == INKS[K]["hair"] else ink for ink in m.inks]     # the top facet, too: he is bald
    k = 0
    for f in m.polys:       # carry the forehead round the temples and onto the bald crown
        pts = [m.verts[i] for i in f]
        if (min(q.z for q in pts) > SOLE - 181 or min(abs(q.x) for q in pts) > 47) and all(uv == PLAIN for uv in m.coords[k:k + len(f)]):
            m.coords[k:k + len(f)] = [face_uv(K, q.x, min(176, SOLE - q.z)) for q in pts]
        k += len(f)
    m.__class__ = Worn
    eye(m, SHEETS[K]["lids"])
    ear(m, 77, 8, 221, 1.15)
    fringe(m, rows)

    # Bushy brows, high in the middle and falling to the outside: a kind, slightly worried man.
    for s, _ in SIDES:
        for path in ([(10, 194, 1.8), (18, 190.5, 5), (30, 190.5, 5.4), (40, 195, 4.4), (50, 203, .7)], [(24, 193, 2.8), (33, 196, 4.5), (41, 201, 3.2), (46, 207, .6)]):
            m.wrapped(m.limb, [(s * x, m.surface(x, y) - 1.6, y, r, r * .8 + .4) for x, y, r in path], "hair", [i / (len(path) - 1) for i in range(len(path))], 5)

    # The moustache: two full wings that meet under the nose and turn up at the ends, over a shorter lock on each side.
    for s, _ in SIDES:
        m.wrapped(m.limb, [(s * x, d, y, r, w) for x, d, y, r, w in [(6, -75, 244, 3, 4), (16, -75, 248, 6, 5), (25, -73, 253, 5.6, 4.6), (35, -69, 259, .8, .8)]], "hair", [.3, .5, .75, 1], 5)
        m.wrapped(m.limb, [(s * x, d, y, r, w) for x, d, y, r, w in [(-1, -77, 240, 5, 5), (9, -79, 241, 8.4, 6.6), (22, -76, 245, 9, 6.6), (35, -72, 249, 7, 5.6), (45, -68, 248, 4, 3.6), (53, -64, 240, .8, .8)]],
                  "hair", [0, .2, .45, .7, .9, 1], 7)
    return m


# One side of the fringe, from the sideburn to the middle of the nape: bearing and height of a column's root, then of its tip, then how far it stands out.
FRINGE = [(80, 178, 64, 236, -11), (82, 167, 66, 257, -3), (85, 167, 74, 250, 1), (89, 160, 83, 210, 1), (95, 167, 92, 202, 4), (102, 158, 105, 209, 2), (110, 166, 113, 252, 5),
          (120, 160, 122, 268, 0), (130, 166, 131, 250, 5), (140, 162, 141, 271, 0), (150, 166, 151, 252, 5), (160, 163, 161, 273, 0), (170, 166, 171, 254, 5)]
SWELL = [(0, -4), (.14, 5), (.34, 10), (.58, 12), (.8, 10), (1, 6)]      # how far the mass stands off the skull on its way down


def fringe(m, rows):
    """White hair from temple to temple, round the back. It grows out of the scalp along a ragged line and hangs in broad planes."""
    scalp = Hair(m, [(y, w, f, b) for y, w, f, b, _ in rows[2:6]] + [(222, 71, 74, 63), (240, 70, 74, 62), (256, 66, 72, 58), (274, 60, 68, 52)], HAIR_DARK)
    line = FRINGE + [(180, 163, 180, 268, 0)] + [(360 - a, y, 360 - c, z, k) for a, y, c, z, k in FRINGE[::-1]]
    grid = [[m.xyz(*scalp.at(a + (c - a) * t, y + (z - y) * t, out + k * min(1, t * 4) - (9 * t * t if min(a, 360 - a) < 88 else 0))) for a, y, c, z, k in line] for t, out in SWELL]

    def inside(q):
        r = max(1, (q.x ** 2 + q.y ** 2) ** .5)
        return V((q.x * (1 - 6 / r), q.y * (1 - 6 / r), q.z))
    m.ring0 = len(m.verts)
    start = m.slab(grid, inside, back=HAIR_DARK)
    m.sheet(start, len(SWELL), len(line), "hair", edge=HAIR_DARK)
    # Locks laid over the mass, combed backwards at the temples and down behind.
    for s, _ in SIDES:
        for a, y, spread, up, c, z, out in [(74, 212, 9, 34, 67, 262, 3), (88, 180, 13, 22, 103, 203, 20), (108, 186, 16, 24, 122, 226, 20), (132, 188, 18, 26, 141, 226, 20), (158, 194, 19, 28, 164, 242, 19),
                                            (116, 236, 15, 34, 120, 274, 15), (145, 240, 17, 36, 148, 279, 15)]:
            x, d, _y = scalp.at(c, z, out)
            lock(scalp, s, a, y, spread, up, (s * x, d, z), 11)
    lock(scalp, 1, 180, 240, 17, 36, (0, scalp.at(180, 279, 15)[1], 279), 11)
    lock(scalp, 1, 181, 186, 18, 24, scalp.at(177, 224, 20), 11)


def lock(hair, s, a, y, spread, up, tip, base):
    """A broad blade of hair, flush with the mass at its root, with a ridge that runs off to its tip."""
    m = hair.m
    root = [V(hair.at(s * a - spread, y, base - 3)), V(hair.at(s * a, y - up, base - 6)), V(hair.at(s * a + spread, y, base - 3))]
    crest = V(hair.at(s * a, y - up * .2, base + 5)).lerp(V(tip), .16)
    low = V(hair.at(s * a, y + 16, base - 9))
    start = len(m.polys)
    l, u, r, g, t, n = (m.at(*q) for q in (*root, crest, tip, low))
    uv = {l: (.1, .3), u: (.5, .05), r: (.9, .3), g: (.5, .4), t: (.5, 1), n: (.5, .8)}
    for ids in ((l, g, u), (u, g, r), (l, t, g), (g, t, r), (l, n, t), (t, n, r), (l, u, n), (u, r, n)):
        dark = n in ids
        m.facet(ids, HAIR_DARK if dark else "ffffff", None if dark else [island_uv(K, "hair", *uv[q]) for q in ids])
    hair._keep(start)


def body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    braid = 10
    m.hem = SOLE - GOWN[-1][0] - braid
    m.loft([(246, 28, 26, 26), (266, 30, 30, 30), (284, 34, 34, 36)], n=12, power=1, ink=SKIN)
    start = gown(m, GOWN, "gown", "26103e", "trim", high=braid, pleat=(446, 10))
    # Worn.wrap numbers rows from ring0. Start at the braid, so its top and bottom sample different rows.
    m.ring0 += 16 * len(GOWN)
    m.wrap(start + 16 * len(GOWN), 16, "trim", [0, 1])
    # Tuck the two inner courses behind the pleats as the back swings up. Leave the folded edge intact.
    for q in m.verts[m.ring0 + 3 * 16:]:
        if q.y > 0:
            q.y *= .86
    # The golden collar falls to a point in front and behind.
    m.wrapped(m.loft, [(272, 34, 36, 36, 0, 0, -4), (268, 42, 44, 45, 0, 0, -5), (274, 50, 50, 51, 0, 0, -4), (289, 69, 61, 61, 0, 2, 0), (303, 84, 70, 68, 0, 8, 8), (313, 90, 74, 71, 0, 13, 15), (317, 89, 73, 70, 0, 13, 15), (314, 76, 62, 58, 0, 10, 12)],
              "collar", [0, .05, .18, .5, .8, .96, 1, 1], 16, power=.94, cap="8a5c1c")
    jewel(m, 0, -75, 327, 7, 8.6, RUBY[:6] + [RUBY[-1]], n=6)
    front = lambda x, y, lift: -on_loft(GOWN, .9, abs(x), y, False) - lift
    for s, _ in SIDES:      # the chain of office
        cord = [(s * 52, -52, 321, 1.6, 1.6)]
        for j in range(6):
            t = j / 5.4
            x, y = 50 - 38 * t, 331 + 29 * t ** 1.1
            d = front(x, y, 2.6 + 1.6 * t)
            cord.append((s * x, d, y, 1.6, 1.6))
            bead(m, s * x, d, y, 5.4 if j % 2 else 4.2, GOLD if j % 2 else "fff0ba", n=6)
        m.limb(cord + [(s * 9, -86, 361, 1.6, 1.6)], n=5, ink="d69330")
    # Seat the back of the bezel against the sloping chest.
    back = len(m.verts)
    jewel(m, 0, front(0, 370, 1), 370, 14, 14.5, RUBY, n=8)
    for q in m.verts[back:back + 8]:
        q.y = front(q.x, SOLE - q.z, -1.5)
    d = belt(m, GOWN, 406, 433, wide=18)
    # Bring the tongue of the buckle all the way to its hinge.
    for q in m.verts[-16:]:
        q.x += 5.5
    for s, _ in SIDES:
        for y in (409, 430):
            bead(m, s * 14, d - 4, y, 1.9, "ffe28c", n=5)
    return m


def arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 84, 0, SOLE - 306), body)
    sleeve(m, s, [(-60, 0, 293, 12, 18, -.95, .3), (-78, 0, 291, 24, 30, -.75, .66), (-93, 0, 303, 31, 35, -.45, .9), (-104, 0, 325, 32.5, 35.5, -.25, 1), (-112, 0, 349, 30, 33, -.2, 1), (-117, 0, 368, 28, 31, -.2, 1)],
           "sleeve", [0, .12, .28, .46, .66, .8], cap="26103e")
    sleeve(m, s, [(-116, 0, 365, 20, 22, -.2, 1), (-116, 0, 364, 31, 34, -.2, 1), (-119.6, 0, 380, 32, 35, -.2, 1), (-119.6, 0, 381, 20, 22, -.2, 1)], "trim", [0, 0, 1, 1], cap="26103e")
    sleeve(m, s, [(-118, 0, 372, 21, 23, -.2, 1), (-124, -2.4, 396, 22, 24, -.2, 1), (-129.6, -6, 420, 18.6, 21, -.2, 1), (-131.4, -7, 429, 18, 20.4, -.2, 1), (-131, -7, 429.6, 12, 14, -.2, 1)], "sleeve", [.6, .75, .92, 1, 1], cap="26103e")
    if s < 0:
        grip(m)
    else:
        m.limb(flip([(-129, -5.4, 414, 13, 15, -.15, 1), (-132, -8, 430, 13, 15, -.12, 1), (-133.6, -9.4, 444, 10.4, 12.6, -.1, 1)], s), n=8, ink=SKIN)
        start = len(m.tiles)
        open_hand(m, s, 133.6, -9.4, 441, k=1.14)
        m.tiles[start:] = ["plain"] * (len(m.tiles) - start)
    return m


SHAFT = (-3, -16, 0)     # centre of the wrap relative to the existing right palm joint


def grip(m):
    """Palm behind the upright shaft, four knuckles down its outside and the thumb laid across the index finger."""
    m.palm = m.xyz(-130.3, -19.3, 468.7)
    centre = m.palm + V(SHAFT)
    # The wrist broadens into a palm with a hollow along the inside of the fingers.
    wrist = [(y, [(x + r * cos(tau * i / 10), d + w * sin(tau * i / 10)) for i in range(10)])
             for y, x, d, r, w in [(54, 4, 30, 13, 15), (38, 2, 27, 12, 14)]]
    palm = [(24, [(12, 20), (9, 30), (-2, 34), (-11, 30), (-15, 20), (-13, 12), (-10, 7), (-7, 9), (0, 10), (9, 10)]),
            (13, [(13, 15), (8, 22), (-3, 25), (-13, 20), (-19, 9), (-19, -2), (-11, -5), (-9, 5), (-4, 9), (8, 9)]),
            (-8, [(10, 14), (5, 20), (-5, 22), (-14, 17), (-19, 8), (-19, -3), (-11, -5), (-9, 5), (-4, 9), (6, 9)]),
            (-17, [(5, 13), (0, 17), (-6, 18), (-13, 14), (-17, 7), (-17, -2), (-12, -3), (-10, 5), (-5, 10), (3, 10)])]
    m.rings3([[centre + V((x, d, z)) for x, d in row] for z, row in wrist + palm], SKIN)
    for z, half, end in [(13, 5.5, 62), (3, 5.6, 76), (-7, 5.3, 73), (-16, 4.6, 57)]:
        rings = []
        for angle, radius, size in [(-102, 14.3, 1.1), (-90, 14.1, 1.1), (-45, 13.7, 1), (0, 13.5, 1), (45, 13, .9), (end, 12, .65)]:
            a = radians(angle)
            side = V((sin(a), -cos(a), 0))
            # The inner planes follow the flats of the octagonal grip.
            rings.append([centre + side * max(8.85, radius + 5.3 * size * cos(tau * i / 8)) + V((0, 0, z + half * size * sin(tau * i / 8))) for i in range(8)])
        m.rings3(rings, SKIN)
    m.tube([(*centre + V((x, d, z)), r, r) for x, d, z, r in
            [(6, 15, 6, 8), (14, 10, 12, 7.6), (16, -2, 15, 7), (12, -14, 14, 6.2), (6, -17, 10, 4)]], SKIN, n=7, axis=(0, 0, 1))


def cane(hand):
    """The cane of office, measured from the palm: ferrule, dark shaft, wrapped grip, and a neck that leans forward, so that its cut golden knob stands clear of the cuff."""
    m = Piece(K, "cane", hand.palm, hand)
    g = tr(hand.palm + V(SHAFT))
    foot = -hand.palm.z + 6
    m.lathe([(foot, 7, 7), (foot + 19, 8, 8), (foot + 21, 9, 9), (foot + 24, 9, 9), (foot + 25, 7.5, 7.5), (-62, 8, 8),
             (18, 8, 8), (26, 9, 10, 0, -6), (39, 9, 12, 0, -28), (47, 9, 9, 0, -37)],
            lambda i, j: (GOLD, "99561c", "ffda78", "b07a28")[j] if j < 4 else ("602514", "833e1e", "702e1b", "8c4422")[i % 4], "hide", 8, g)
    # A flush leather wrap under the fingers with a rolled edge below the little finger.
    wrap = [(-62, 8.2, 8.2)] + [(z + j * 10, r, r) for j in range(4) for z, r in [(-60, 10), (-53, 10), (-51, 8.8)]] + [(19, 8.5, 8.5)]
    m.lathe(wrap, lambda i, j: ("e3ad68", "b37842", "774020")[j % 3], "hide", 8, g)
    # Sweep the finial forward of the sleeve even at the back of his running stride.
    m.lathe([(38, 9, 12, 0, -27), (44, 14, 15, 0, -34), (49, 14, 15, 0, -38), (51, 10, 11, 0, -40), (56, 10, 10, 0, -42)], lambda i, j: ("b07a28", GOLD, "b07a28", "8a5c1c")[j], "iron", 8, g)
    # Cut like a gem: a crown and a pavilion of bright and dark facets, with a polished girdle between them.
    crown = [(54, 11), (64, 20), (69, 22), (75, 22), (86, 16), (92, 7), (94, 2)]
    facets = [("884814", "d59228"), ("da9c36", "995218"), ("ffe499", GOLD), ("b07022", "f3bc46"), ("ffe094", "cb8c2b"), (GOLD, GOLD)]
    m.lathe([(z, r, r, 0, -44) for z, r in crown], lambda i, j: facets[j][i % 2], "iron", 8, g)
    return m


def build():
    b = body()
    arms = [arm(s, side, b) for s, side in SIDES]
    legs = [leg(Worn(K, "leg_" + side, (s * 38, 0, b.pivot.z), b), s, 38.5, 440, 568, SOLE, wide=1.1, thigh=1.12) for s, side in SIDES]
    return [b, head(b), *arms, *legs, cane(arms[0])]
