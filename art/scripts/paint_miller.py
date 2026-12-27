"""Daria, the miller: data and paint. The geometry is in drawn_miller.py."""
from drawn_paint import eyes_at, fabric, leather, locks, shades, rgb

HAIR, DARK = "d9a243", "3a2226"
SHEET = dict(centre=dict(F=0, S=672), face=(247, 1.5, 1.2), blush=.62,
             **eyes_at(22.6, 248, 13.7, 11.6, tilt=1.3, open_=.92, ink="21754a", glow="63b65c",
                       rim="113325", line="321b1d", lid=3.5, r=(.62, .88), gaze=(.45, .45)))
SHEET["iris"].update(pupil=(4.25, 5.6), glint=(-3.3, -3.5, 2.3))
# x, y, width, height in the atlas
ISLANDS = dict(
    gown=(0, 130, 256, 150), hat=(258, 130, 252, 90), hair=(258, 222, 130, 120), scarf=(0, 282, 256, 70), sleeve=(390, 222, 120, 60), trousers=(390, 284, 120, 80),
    boot=(0, 354, 180, 86), cuff=(182, 354, 150, 26), belt=(182, 382, 180, 22), trim=(182, 406, 200, 14),
    feather=(0, 444, 48, 80), plait=(50, 444, 46, 28))
# See check_hair.py: rows of the sheet that must be covered, and the lower edge of the hat in front, at the side and behind.
HEAD = dict(ear=232, nape=278, brim=(193, 227, 260))


def cloth(key, w, h):
    from math import tau
    from drawn_paint import Cloth
    c = Cloth(w, h, sum(map(ord, key)))
    np, u, v = c.np, c.u, c.v
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    if key == "gown":
        px = fabric(c, "gown", *shades("3674b4", .58, .73, .88, 1, 1.14), waist=.51, folds=12)
        px[v < .5] *= (.86, .86, .90)         # the bodice is a deeper blue than the skirt
        # One ear of wheat stitched into the centre back, across the UV seam.
        wheat = ("*   ", "o   ", "o  *", "o *o", "o*o ", "o  *", "o *o", "o*o ", "o   ", "o   ", "o   ")
        for j, row in enumerate(wheat):
            for i, stitch in enumerate(row):
                if stitch != " ":
                    px[19 + j, [1 + i, w - 2 - i]] = rgb("ffd47d" if stitch == "*" else "cd8c3c")
        return px
    if key == "hat":
        c.light = .56 + .16 * c.noise(7, 4) + .20 * bump(v, .30, .12) - .20 * bump(v, .11, .03) - .24 * bump(v, 1, .10) + .12 * np.sin((v * 6 + .5 * np.sin(u * tau * 2)) * tau) * v
        return c.grain(.10).tones(*shades("b4221e", .58, .74, .88, 1, 1.14))
    if key == "hair":
        return locks(c, *shades("e2ad4c", .49, .65, .80, .96, 1.10, 1.24))
    if key == "plait":
        c.light = .42 + .23 * np.cos((u - .5) * tau) + .18 * bump(v, .42 + .09 * np.sin(u * tau), .15)
        c.light -= .29 * bump(v, .96, .19) + .16 * bump(v, 0, .2)
        return c.grain(.08, (2, 3)).tones("875324", "b0752c", "ce9034", "e3a948", "f0bf60", "ffdc85")
    if key == "scarf":
        return fabric(c, "scarf", *shades("b8241e", .54, .70, .85, 1, 1.12, 1.24))
    if key == "sleeve":
        return fabric(c, "sleeve", *shades("ece6da", .72, .84, .94, 1, 1.05))
    if key == "trousers":
        return fabric(c, "trousers", "20131a", "2e1d24", "3c272c", "4c3438", "5e4346")
    if key == "trim":
        c.light = .53 + .23 * c.noise(24, 2) + .26 * bump(v, .31, .10) - .32 * bump(v, .94, .18)
        return c.tones("85191a", "a4211c", "c52f22", "dc4831")
    if key == "feather":
        c.light = .64 + .19 * np.sin((v * 6 - abs(u - .5) * 3) * tau) - .13 * (u > .5) + .15 * bump(v, .85, .2)
        c.light[abs(u - .5) < .05] = .12
        return c.tones("986024", "c38932", "e1aa40", "f3c764", "ffe39a")
    if key == "cuff":
        return leather(c, key, h, *shades("b4662f", .62, .78, .92, 1.05, 1.2))
    return leather(c, key, h, *(("3c150f", "56200f", "702f1a", "8a4022", "a4532e") if key == "boot" else ("4a2412", "663418", "834820", "9c5c2c")))


def face(c, shape, line):
    shape([(-5.5, 270), (0, 268), (5.5, 270), (0, 273)], "#d99775")
    line([(-11.7, 281), (-7, 283.1), (0, 284.5), (7.5, 283), (12, 280)], "#893b32", 2.5)
    line([(-3.8, 288), (3.8, 288)], "#e0a488", 1.4)
