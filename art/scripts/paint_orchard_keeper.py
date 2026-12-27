"""Asha, the orchard keeper: data and paint. The geometry is in drawn_orchard_keeper.py."""
from drawn_paint import Cloth, eyes_at, fabric, leather, locks, rgb, shades

HAIR, DARK = "9c2c14", "2c2812"
SHEET = dict(centre=dict(F=0, S=668), face=(219, 1.2, 1.2),
             **eyes_at(23.5, 217, 14.6, 11.9, ink="176744", glow="47b884", rim="103625", line="291512",
                       r=(.65, .97), lid=3.5, tilt=1.5, gaze=(.4, -.45)))
SHEET["iris"]["pupil"] = (5.2, 6.7)
# x, y, width, height in the atlas
ISLANDS = dict(
    gown=(0, 130, 356, 210), sleeve=(358, 130, 152, 64), roll=(358, 196, 152, 144),
    hair=(0, 342, 200, 152), spiral=(202, 342, 62, 62), trousers=(266, 342, 144, 134), pouch=(412, 342, 44, 42),
    boot=(0, 496, 190, 100), cuff=(192, 496, 164, 36), trim=(192, 534, 314, 14), belt=(192, 550, 280, 24))
# See check_hair.py: rows of the sheet that must be covered.
HEAD = dict(ear=202, nape=250)
LEAF, HEM = "5f9430", "d6c26c"


def cloth(key, w, h):
    from math import tau
    c = Cloth(w, h, sum(map(ord, key)))
    np, u, v = c.np, c.u, c.v
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    if key == "gown":
        px = fabric(c, "gown", *shades("73a638", .61, .78, .91, 1, 1.09), waist=.58, folds=8)
        px[v < .57] *= (.85, .88, .86)
        # Pairs of little orchard leaves worked into the lower border, one
        # sprig per raised fold. Keep the gold thread for the buds and edging.
        sprig = (".....o.....", ".xx..o..xx.", "..xx...xx..", "...xx.xx...", ".....x.....")
        for centre in range(8):
            for j, row in enumerate(sprig):
                for i, stitch in enumerate(row):
                    if stitch != ".":
                        x = 1 + (round((w - 2) * centre / 8) + i - 5) % (w - 2)
                        px[h - 9 + j, x] = rgb("e6c862" if stitch == "o" else "a1bc47")
        px[-3:-2] = rgb("547529")
        return px
    if key == "hair":
        return locks(c, "5d170f", "76200f", "922610", "ae3515", "ca481d", "e4682f")
    if key == "sleeve":
        return fabric(c, "sleeve", *shades(LEAF, .62, .77, .90, 1.03, 1.18))
    if key == "roll":       # canvas, rolled and dusty towards the ground
        c.light = .62 + .22 * c.noise(7, 8) + .06 * np.sin(v * tau * 4) - .14 * bump(u, .54, .16)
        c.light -= .24 * bump(abs(v - .5), .24, .065)
        px = c.grain(.10).tones(*shades("c7ac6a", .60, .76, .90, 1.02, 1.14))
        px[(abs(v - .5) > .43) & (abs(v - .5) < .45)] = rgb("936537")
        return px
    if key == "spiral":
        x, y = u - .5, v - .5
        turn = (np.hypot(x, y) * 9 + np.arctan2(y, x) / tau) % 1
        c.light = .62 - .5 * (turn < .3) + .08 * c.noise(6, 6)
        return c.tones(*shades("bfa66a", .42, .62, .88, 1.02, 1.14))
    if key == "pouch":
        return fabric(c, "pouch", *shades("a04e28", .54, .72, .88, 1.05))
    if key == "trousers":
        # Calm wool: lit down the front of the leg, creased only where it enters the boot.
        c.light = .56 + .16 * bump(u, .5, .16) + .07 * c.noise(7, 4) - .22 * bump(v, .90, .05) - .14 * bump(v, .62, .10)
        return c.grain(.07).tones(*shades("66602a", .62, .75, .88, 1.02))
    if key == "trim":
        c.light = .64 + .23 * c.noise(24, 2) - .26 * (v > .72) + .12 * (v < .33)
        return c.tones(*shades(HEM, .74, .88, 1, 1.1))
    if key == "cuff":
        return leather(c, key, h, *shades("b06a34", .62, .78, .92, 1.05, 1.2))
    return leather(c, key, h, *(("3c150f", "56200f", "702f1a", "8a4022", "a4532e") if key == "boot" else ("4a2412", "663418", "834820", "9c5c2c")))


def face(c, shape, line):
    # Centre each freckle on one texel, with different constellations on the cheeks.
    for i, j in [(-23, 11), (-21, 9), (-20, 13), (-18, 11), (-17, 15), (-15, 9), (-13, 12),
                 (11, 10), (14, 12), (16, 9), (17, 14), (19, 11), (21, 9), (21, 13)]:
        x, y = (2 * i + 1) / 1.2, 219 + (2 * j + 1) / 1.2
        line([(x, y)], "#9c4727" if j % 3 else "#b45a34", 2.1)
    for m in (1, -1):
        line([(m * 35, 211), (m * 41, 207.5)], "#2a1614", 2.9)
    shape([(-4.4, 239.8), (0, 237.6), (4.4, 239.8), (0, 241.2)], "#c67d57")
    line([(-13.5, 248), (-8.5, 251), (0, 252.6), (8.5, 251), (13, 247)], "#702616", 2.9)
    line([(-3.3, 256.5), (3.3, 256.5)], "#dfa78c", 1.8)
