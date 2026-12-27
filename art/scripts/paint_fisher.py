"""Marlo, the fisher: data and paint. The geometry is in drawn_fisher.py."""
from drawn_paint import Cloth, eyes_at, fabric, leather, locks, rgb, shades

HAIR, DARK = "1c1420", "2a1c20"
SHEET = dict(centre=dict(F=0, S=545), face=(270, 1.5, 1.2),
             **eyes_at(24.5, 267, 14, 10.8, ink="3e2729", glow="9c6040", rim="241821", line="190f16",
                       lid=3.2, r=(.61, .92), open_=.89, tilt=.6, gaze=(.45, .4)))
# x, y, width, height in the atlas
ISLANDS = dict(
    gown=(0, 130, 256, 140), wood=(258, 130, 160, 80), hat=(0, 470, 252, 128), hair=(258, 228, 130, 124), sleeve=(390, 228, 120, 74), trousers=(390, 304, 120, 80), scarf=(0, 272, 256, 60),
    vest=(0, 334, 150, 90), boot=(152, 354, 180, 86), bracer=(334, 386, 120, 60), cuff=(152, 442, 150, 26), belt=(0, 426, 150, 22), trim=(0, 450, 150, 12))
# See check_hair.py: rows of the sheet that must be covered, and the lower edge of the hat in front, at the side and behind.
# The inner rim on the scalp is 66 units deep and tilted back by seven degrees.
HEAD = dict(ear=250, nape=298, brim=(206, 214, 222))
NAVY, TEAL, CREAM = "143450", "2f8c90", "dcb878"


def cloth(key, w, h):
    from math import tau
    c = Cloth(w, h, sum(map(ord, key)))
    np, u, v = c.np, c.u, c.v
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    if key == "gown":
        # Navy shirt above the belt, teal skirt below it.
        px = fabric(c, "gown", *shades(TEAL, .60, .75, .88, 1, 1.14), waist=.62)
        c.light += .13 * bump(v, .31, .13) - .13 * bump(v, .17, .07)
        c.light -= .13 * bump(v, .47 + .04 * np.sin(6 * tau * u), .035)
        top = c.tones(*shades(NAVY, .62, .78, .92, 1.06, 1.2))
        px[v < .62] = top[v < .62]
        # A narrow border of breaking waves, woven just above the plain binding.
        x = np.arange(w)
        crest = np.array([3, 3, 3, 4, 4, 5, 6, 7, 7, 7, 6, 5, 4, 4])
        phase = (x - 1) % len(crest)
        y = h - 1 - crest[phase]
        px[y + 1, x] = rgb("15565f")
        px[y, x] = rgb("63bdb3")
        px[h - 6, phase == 9] = rgb("63bdb3")
        px[h - 10, phase == 6] = rgb(CREAM)
        return px
    if key == "vest":
        fold = v + .16 * (u - .5) + .07 * c.noise(5, 3)
        c.light = .58 + .14 * c.noise(6, 5) + .16 * bump(fold, .34, .17) - .2 * bump(v, 1, .12) - .16 * bump(abs(u - .5), .5, .13)
        c.light -= .11 * bump(fold, .69, .055) + .14 * bump(v, .14, .055)
        px = c.grain(.10).tones(*shades(TEAL, .60, .75, .88, 1, 1.14))
        px[:5] = rgb(CREAM)
        px[1, ::3] = rgb("a87c40")
        return px
    if key == "hat":
        # Four wedges of plaited straw, peak at the top. The strands run up to the middle of a wedge and down again.
        x, y = np.arange(w), np.arange(h)[:, None]
        tile = x * 4 // w
        dx = np.abs(x - (tile + .5) * w / 4 + .5).astype(int)
        slope = y + dx + tile * 3
        band = slope // 5
        c.light = .74 - .22 * (slope % 5 == 0) - .16 * ((dx + band * 4) % 9 == 0) - .14 * (band % 2) + .10 * c.noise(8, 7)
        for at in (99, 76, 54, 33):        # each ring throws a little shade on the one below it
            c.light -= .24 * ((y - round(.92 * at / 122 * h)) // 2 == 0)
        px = c.tones(*shades("dba85a", .60, .76, .88, 1, 1.10))
        rim = c.tones(*shades("c08a44", .8, .8, .92, 1.04))
        rim[:, 1::5] = rgb(shades("c08a44", .62)[0])
        px[int(h * .93):] = rim[int(h * .93):]
        return px
    if key == "wood":
        y = np.arange(h)[:, None]
        c.light = .55 + .33 * c.noise(6, h, False) + .10 * ((y // 6) % 2) - .34 * (y % 6 == 5) + .16 * (y % 6 == 0)
        return c.tones(*shades("9c5228", .52, .74, .88, 1, 1.14))
    if key == "hair":
        return locks(c, *shades("402e48", .34, .48, .66, .85, 1.08, 1.36))
    if key == "scarf":
        return fabric(c, "scarf", *shades(NAVY, .55, .72, .88, 1.05, 1.22, 1.4))
    if key == "sleeve":
        return fabric(c, "sleeve", *shades(NAVY, .62, .78, .92, 1.06, 1.24))
    if key == "bracer":
        px = fabric(c, "bracer", *shades("96502a", .5, .68, .84, 1, 1.16))
        px[2, 1::3] = px[-3, 1::3] = rgb("d09a5c")
        # Waxed cord crossing the split on each guard.
        for x in (w // 4, 3 * w // 4):
            px[4:-4, x - 1:x + 2] = rgb("582816")
            for y in (7, 14, 21):
                for i in range(-2, 3):
                    px[y + i, x + i] = rgb("c47c3b")
                    px[y - i, x + i] = rgb("e2a354")
        return px
    if key == "trousers":
        return fabric(c, "trousers", "20131a", "2e1d24", "3c272c", "4c3438", "5e4346")
    if key == "trim":
        c.light = .62 + .3 * c.noise(20, 2)
        return c.tones(*shades(CREAM, .74, .88, 1, 1.1))
    if key == "cuff":
        return leather(c, key, h, *shades("b06a34", .62, .78, .92, 1.05, 1.2))
    return leather(c, key, h, *(shades("bf8347", .56, .72, .86, 1, 1.14) if key == "boot" else ("4a2412", "663418", "834820", "9c5c2c")))


def face(c, shape, line):
    # These inks multiply the brown of the skin: a reddish one would come out as lipstick.
    for s in (-1, 1):
        for x, y in ((22, 284), (28, 286), (33, 282.5), (37, 285.5)):
            line([(s * x, y + (s if x == 28 else 0))], "#d6a380", 1.75)
    shape([(-5, 289.8), (0, 287.6), (5, 289.8), (0, 291.7)], "#bd917e")
    line([(-12, 299.5), (-8, 301), (1, 301.4), (8, 300.8), (12, 298.6)], "#6c403b", 2.3)
    line([(-4, 305.5), (4, 305.5)], "#d9ac94", 1.5)
