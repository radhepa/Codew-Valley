"""Luciana, the herbalist: data and paint. The geometry is in drawn_herbalist.py."""
from drawn_paint import Cloth, eyes_at, fabric, leather, rgb, shades

HAIR, DARK = "2a1636", "2a1c20"
SHEET = dict(centre=dict(F=0, S=672), face=(250, 1.55, 1.2),
             **eyes_at(23, 248, 14, 11.5, ink="482432", glow="995428", rim="23101d", line="1a0f16",
                       r=(.60, .86), lid=3.3, tilt=.65, gaze=(.45, -.35)))
# x, y, width, height in the atlas
ISLANDS = dict(
    gown=(0, 130, 256, 150), hair=(258, 130, 252, 240), scarf=(0, 282, 256, 66), sleeve=(204, 432, 120, 64), long=(326, 432, 130, 84), trousers=(204, 518, 120, 80),
    boot=(0, 350, 180, 86), cuff=(0, 438, 150, 26), belt=(0, 466, 180, 22), trim=(0, 490, 200, 14), white=(182, 350, 70, 14),
    rose=(258, 372, 84, 36), sage=(342, 372, 84, 36), iris=(426, 372, 84, 36))
# See check_hair.py: rows of the sheet that must be covered.
HEAD = dict(ear=230, nape=278)
LILAC, MINT, PURPLE = "a984c0", "93cfa6", "6c3f92"
BREWS = dict(rose=("72182b", "bc2635", "ee5145", "ff9580"), sage=("125540", "278936", "55cb46", "a3ef76"),
             iris=("193267", "214bb2", "3989e9", "81ceff"))


def flasks(c, inks):
    """Clear shoulders above the meniscus, then a window reflected in the curved glass."""
    np, u, v = c.np, c.u, c.v
    c.light = .36 + .30 * np.cos((u - .48) * 4 * np.pi) + .15 * (v > .58) - .4 * (v > .80)
    px = c.tones(*inks)
    px[v < .29] = rgb("b2d2de")
    px[(v < .22) & (abs(u - .5) < .21)] = rgb("deeff1")
    px[(v >= .29) & (v < .36)] = rgb(inks[3])
    px[(v >= .33) & (v < .56) & (abs(u - .385) < .037)] = rgb(inks[3])
    px[(abs(u - .43) < .036) & (abs(v - .405) < .085)] = rgb("ffffff")
    px[(abs(u - .64) < .024) & (abs(v - .63) < .064)] = rgb(inks[3])
    return px


def embroidery(px):
    """Six paired sprigs above a running stitch. Centre the first on the front pleat."""
    sprig = ("....o....", "....g....", "m...s...m", "smm.s.mms", ".ssmsmss.", "...sss...", "....s....")
    thread = dict(m="b6efb0", s="6eb58e", o="ffe299", g="eaa850")
    h, w = px.shape[:2]
    for x in range(w):
        if (x - 1) % 4 < 2:
            px[h - 5, x] = rgb(MINT)
    for x in range(1, w - 1, (w - 2) // 6):
        for j, row in enumerate(sprig):
            for i, mark in enumerate(row):
                if mark in thread:
                    px[h - 12 + j, 1 + (x + i - 5) % (w - 2)] = rgb(thread[mark])
    return px


def cloth(key, w, h):
    c = Cloth(w, h, sum(map(ord, key)))
    np, u, v = c.np, c.u, c.v
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    if key in BREWS:
        return flasks(c, BREWS[key])
    if key == "gown":
        px = fabric(c, "gown", *shades(LILAC, .66, .80, .91, 1.02, 1.14), waist=.51)
        return embroidery(px)
    if key == "hair":
        wave = v + .11 * c.noise(13, 3) + .045 * c.noise(36, 4)
        c.light = .47 + .32 * c.noise(30, 2) + .13 * c.noise(8, 3)
        c.light += .26 * bump(wave, .17, .06) + .26 * bump(wave, .52, .056) + .23 * bump(wave, .78, .050)
        c.light[:h // 24] = .5
        c.light[int(h * .15):, w // 2 - 1:w // 2 + 1] = (.12, .30)       # the parting, on the front column of the shell; no lock's strip may cross it
        return c.grain(.06, (2, 6)).tones(*shades("492956", .44, .62, .82, 1.04, 1.34))
    if key == "scarf":
        return fabric(c, "scarf", *shades(MINT, .58, .74, .87, .98, 1.08, 1.18))
    if key == "sleeve":
        return fabric(c, "sleeve", *shades(PURPLE, .62, .78, .92, 1.05, 1.2))
    if key == "long":
        return fabric(c, "sleeve", *shades("8f58ac", .64, .79, .91, 1.02, 1.15))
    if key == "trousers":
        return fabric(c, "trousers", "20131a", "2e1d24", "3c272c", "4c3438", "5e4346")
    if key in ("trim", "white"):
        c.light = .62 + .3 * c.noise(24, 2)
        return c.tones(*shades(MINT if key == "trim" else "e8e0ea", .76, .89, 1, 1.08))
    if key == "cuff":
        return leather(c, key, h, *shades("b07a3a", .62, .78, .92, 1.05, 1.2))
    return leather(c, key, h, *(("3c170f", "562412", "70341b", "8a4624", "a45a32") if key == "boot" else ("4a2412", "663418", "834820", "9c5c2c")))


def face(c, shape, line):
    shape([(-5.6, 270.6), (0, 267.4), (5.6, 270.6), (0, 272.8)], "#aa6952")
    shape([(-5, 286), (5, 286), (3, 287.9), (-3, 287.9)], "#d88984")
    line([(-12, 280.6), (-8, 282.6), (-3, 283.6), (3, 283.6), (8, 282.6), (12, 280.6)], "#702532", 1.8)
