"""Otto, the librarian: bald crown, a storm of white spikes, round spectacles, green robe with gold bands.

Measured from art/specs/sheets/librarian.png, painted by paint_librarian.py. Units and axes are those of drawn_cast.py:
x from the spine (+ is the character's left), depth (negative is the front), y down the sheet.
"""
from math import cos, sin, tau
from turn_models import SIDES
from turn_patterns import patterns
from drawn_cast import INKS, skull, eye, ear, flip
from drawn_player import Worn
from drawn_sheets import SHEETS
from drawn_paint import island_uv
from drawn_parts import Hair, belt, hoop, leg, open_hand, sleeve

K = "librarian"
SKIN = patterns[K].skull[3]
SOLE = patterns[K].sole
HAIR_DARK, STEEL, GILT = "aaa392", "52463f", "d0ac54"

# y, half width, front, back, inner edge of the gold braid
GOWN = [(320, 36, 26, 30, 20), (328, 45, 32, 35, 21), (340, 49, 37, 37, 20), (354, 50, 42, 38, 18),
        (378, 50, 46, 36.5, 13), (403, 48.5, 45, 35, 7.5), (428, 47, 44, 34, 1.5), (452, 48, 45, 36, 1),
        (466, 55, 53, 43, 2.5), (488, 61, 59, 49, 5), (512, 66, 62, 54, 7.5), (532, 70, 63, 58, 9.5), (546, 73, 64, 61, 11)]


def spectacles(m):
    # The rims turn towards the temples. The bridge sits on the ridge of the nose.
    for s, _ in SIDES:
        start = len(m.verts)
        hoop(m, s * 22.5, -65.8, 247, 16.8, 1.5, STEEL, n=16)
        for q in m.verts[start:]:
            q.y += (s * q.x - 22.5) * .14
        m.limb([(s * 38, -63.6, 240.5, 1.5, 1.5), (s * 46, -55, 239.5, 1.5, 1.5),
                (s * 56.8, 3, 231.5, 1.5, 1.5), (s * 55, 16, 239, 1.4, 1.4)], n=4, ink=STEEL)
        m.box(s * 39.2, -63, 240.5, 2.1, 1.7, 2.5, GILT)
    m.limb([(-6, -68, 246, 1.5, 1.5), (0, -68.5, 244, 1.6, 1.6), (6, -68, 246, 1.5, 1.5)], n=5, ink=STEEL)


def eyebrows(m):
    # A swept point at the temple, a thick ridge over the eye and a small lift at the inner corner.
    line = [(39, 231, 1), (32, 224, 5.6), (24, 221.5, 7.4), (16, 222, 8.7), (10, 225, 6), (8, 227, 1.5)]
    for s, _ in SIDES:
        rings = []
        for x, y, h in line:
            rings.append([m.xyz(s * x, m.surface(x, y + h * k) - relief, y + h * k)
                          for k, relief in ((-.5, -1), (-.48, 2), (0, 5), (.5, 2.5), (.5, -1))])
        m.rings3(rings, "e4e1d4")


def head(body):
    rows = [(167.5, 11, 14, 14, 0), (171.5, 25, 32, 27, 0), (180, 38, 47, 39, 0), (193, 47, 57, 46, 0), (210, 51.5, 62, 49, 0), (228, 52.5, 63, 50, 0), (245, 51, 62.5, 49, 0), (262, 47.5, 61.5, 45, 3),
            (276, 41.5, 60, 37, 7), (290, 34, 58, 25, 10), (301, 25.5, 55, 11, 12), (308, 15, 51, -8, 12), (311, 9, 46, -24, 8)]
    m = skull(K, body, rows, [(238, 3, .8), (247, 4.8, 8), (257, 5.8, 13.5), (269, 8.2, 21), (276, 7.4, 15.5), (281, 5, .4)], lambda i, y: True)
    m.inks = [SKIN if ink == INKS[K]["hair"] else ink for ink in m.inks]     # the top facet, too: he is bald
    m.__class__ = Worn
    eye(m, SHEETS[K]["lids"])
    ear(m, 55.5, 3, 249, 1.23, tilt=.68)
    eyebrows(m)

    # Hair grows only from ear to ear, round the back, and stands out in spikes.
    hair = Hair(m, [(196, 47.5, 57, 46), (204, 55, 62, 58), (218, 59.5, 65, 66), (238, 59.5, 64, 67), (256, 55, 61, 61), (274, 46, 57, 50), (292, 35, 50, 37)], HAIR_DARK)
    side = [(73, 212), (80, 224), (90, 225), (99, 230), (106, 264), (117, 279), (129, 278), (142, 287), (155, 280), (168, 293)]
    line = side + [(180, 285)] + [(360 - a, y) for a, y in side[::-1]]
    first = len(m.verts)
    hair.shell(line, ridge=2.4)
    # Turn both surfaces of the hairline into the scalp above the ears.
    for layer in (0, 6):
        for j in range(6):
            for i in range(len(line)):
                near = min(i, len(line) - 1 - i)
                k = .84 if near == 0 or j == 5 and near < 4 else .92 if near == 1 or j == 4 and near < 4 else 1
                q = m.verts[first + (layer + j) * len(line) + i]
                q.x, q.y = q.x * k, q.y * k
    for s, _ in SIDES:      # the big tufts over the ears, then tier upon tier round the back
        for base, r, tip in [((43, -7, 211), 15, (64, 9, 173)), ((47, 9, 209), 19, (81, 28, 184)),
                             ((50, 16, 219), 16, (84, 39, 207)), ((41, 27, 205), 20, (57, 54, 183)),
                             ((43, 35, 218), 22, (69, 74, 200)), ((43, 35, 237), 19, (70, 69, 234)),
                             ((40, 32, 254), 17, (55, 57, 274))]:
            hair.horn((s * base[0], *base[1:]), r, (s * tip[0], *tip[1:]), None, fat=.72)
        for base, r, tip in [((23, 41, 206), 21, (39, 72, 188)), ((26, 45, 226), 23, (50, 90, 211)), ((24, 48, 244), 21, (42, 83, 257)), ((31, 38, 258), 16, (34, 53, 290)), ((14, 45, 262), 16, (15, 58, 295))]:
            hair.horn((s * base[0], *base[1:]), r, (s * tip[0], *tip[1:]), None, fat=.76)
    # Down the middle the tiers turn from standing up to lying on the nape, so no spike points straight back.
    for base, r, tip in [((1, 43, 208), 22, (-7, 78, 186)), ((-1, 47, 224), 24, (10, 91, 208)), ((0, 50, 242), 26, (-6, 88, 267)), ((0, 45, 264), 15, (1, 58, 301))]:
        hair.horn(base, r, tip, None, fat=.76)

    spectacles(m)
    return m


def robe(m):
    # The braid, dark inset and gold hem share their vertices with the cloth, even over a bent knee.
    n = 24
    rows = GOWN + [(546.5, 74, 65, 62, 11), (556, 76, 67, 64, 12), (556, 72, 63, 60, 12),
                   (536, 64, 55, 52, 10), (519, 48, 42, 38, 8)]
    def mirror(half):
        return [m.xyz(*p) for p in half] + [m.xyz(-x, d, h) for x, d, h in half[-2:0:-1]]

    rings = []
    throat_drop = {320: (0, -40, 345), 328: (0, -41, 348), 340: (0, -42, 351)}
    for y, w, f, b, edge in rows:
        half = []
        for i in range(n // 2 + 1):
            a = tau * i / n
            x = w * sin(a) ** .9
            d = -(f if i < 6 else -b) * abs(cos(a)) ** .9
            if i in (1, 2, 3):
                x = (edge, edge + 9, (edge + 9 + .88 * w) / 2)[i - 1]
                d = -f * (1 - (x / w) ** (2 / .9)) ** .45
            if i in (1, 2):
                d -= 1.8
            if i == 3:
                # Forward ridges over the knees, flattening out into the bottom band.
                d -= 9 * max(0, 1 - abs(y - 495) / 43)
            if i % 2 and i > 3:
                pleat = 1 - .065 * max(0, (y - 452) / 104)
                x, d = x * pleat, d * pleat
            half.append((x, d, y))
        # A low point at the throat. The gold binding turns along the neckline and round the nape.
        if y in throat_drop:
            half[0] = throat_drop[y]
        rings.append(mirror(half))

    # Match the neckline to the very same ring on which the neck ends.
    throat = [(0, -36, 335), (13, -21, 315), (17, -16, 314), (19, -13, 313)]
    throat += [(22 * sin(tau * i / n), -23 * cos(tau * i / n), 313) for i in range(4, 13)]
    rim = mirror(throat)
    neck = [[m.xyz(w * sin(tau * i / n), -d * cos(tau * i / n), y) for i in range(n)]
            for y, w, d in ((271, 16, 17), (294, 18, 19), (309, 19.5, 21))]
    m.rings3(neck + [rim], ink=SKIN, caps=(True, False))
    top = len(m.verts)
    start = m.rings3([rim] + rings, cap="12381c", caps=(False, True))
    for ring, key, vs in ((0, "trim", [0, 1]), (1, "gown", [(r[0] - 320) / 226 for r in GOWN]), (len(GOWN), "trim", [0, .1, 1])):
        m.ring0 = top + ring * n
        m.wrap(start + ring * n, n, key, vs)
    lining = start + n * (len(GOWN) + 2)
    for i in range(lining, len(m.inks)):
        m.inks[i] = "12381c"
    # Lay the stitches along the stripe and turn them across the hem.
    first = start + n
    k = sum(map(len, m.polys[:first]))
    for idx in range(first, lining):
        j, i = divmod(idx - first, n)
        facet = m.polys[idx]
        col = min(i, n - i - 1)
        if col == 1 or (col == 0 and rows[j][0] >= 452):
            key = "trim" if col else "trousers"
            uv = []
            for q in facet:
                r, c = divmod(q - top - n, n)
                v = min(c, n - c) - col
                u = (rows[r][0] - 320) / 236
                uv.append(island_uv(K, key, u, v) if col else island_uv(K, key, .5 + .12 * v, u))
            m.coords[k:k + len(facet)] = uv
        k += len(facet)


def body():
    m = Worn(K, "body", (0, 0, SOLE - patterns[K].dress[2] - 26))
    m.hem = SOLE - 583    # put the control below the edge to soften the flying tail of the robe
    robe(m)
    belt(m, [r[:4] for r in GOWN], 428, 452, wide=15)
    return m


def arm(s, side, body):
    m = Worn(K, "arm_" + side, (s * 46, 0, SOLE - 335), body)
    sleeve(m, s, [(-38, 0, 331, 9, 13, -.98, .2), (-43, 0, 334, 14.5, 19, -.92, .4), (-51, 0, 338, 18.5, 23.5, -.8, .6),
                  (-59, 0, 347, 20.5, 24.5, -.5, .87), (-66, 0, 359, 20.5, 23.5, -.25, 1), (-74, -1, 380, 19, 22, -.2, 1),
                  (-81, -4, 407, 20.5, 23.5, -.2, 1), (-85, -6, 425, 23, 26, -.15, 1)], "sleeve", [0, .05, .15, .29, .45, .64, .86, 1], cap="12381c")
    sleeve(m, s, [(-84.6, -6, 424, 15, 17, -.15, 1), (-84.6, -6, 423, 24.6, 27.6, -.15, 1), (-87, -7.4, 436, 26, 29, -.15, 1), (-87, -7.4, 436.6, 16, 18, -.15, 1)], "trim", [0, 0, 1, 1], cap="12381c")
    m.limb(flip([(-82, -5, 412, 11.6, 13.2, -.15, 1), (-86, -8, 432, 9.8, 11.4, -.12, 1), (-88.4, -9.6, 449, 8.2, 9.8, -.1, 1)], s), n=8, ink=SKIN)
    first = len(m.polys)
    open_hand(m, s, 88.4, -9.6, 446)
    m.tiles[first:] = ["plain"] * (len(m.tiles) - first)     # hard planes, like the sleeves: the helper would smooth them
    return m


def build():
    b = body()
    legs = [leg(Worn(K, "leg_" + side, (s * patterns[K].joints[3], 0, b.pivot.z), b), s, 31, 462, 592, SOLE, wide=.96, thigh=.72, under="2a1a16") for s, side in SIDES]
    for trouser in legs:
        for q in trouser.verts:
            # Tuck the front of the thigh back into the robe at full stride.
            if q.y < 0:
                q.y *= 1 - .48 * max(0, 1 - abs(SOLE - q.z - 519) / 49)
    return [b, head(b), *[arm(s, side, b) for s, side in SIDES], *legs]
