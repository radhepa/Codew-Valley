"""Thistle, the mayor: data and paint. The geometry is in drawn_mayor.py."""
from drawn_paint import Cloth, eyes_at, fabric, leather, locks, rgb, shades

HAIR, DARK = "d4d2cc", "241a24"
SHEET = dict(centre=dict(F=0, S=562), face=(218, 1.5, 1.2), blush=.85,
             **eyes_at(24.5, 216.5, 10.8, 8.8, ink="294459", glow="71a3ac", rim="161a26", line="2a1c1c", lid=2.7, tilt=-.6, open_=.78))
SHEET["iris"].update(glint=(-2.9, -2.5, 2.15), pupil=(3.6, 4.5))
# x, y, width, height in the atlas
ISLANDS = dict(
    gown=(0, 130, 256, 160), hair=(258, 130, 130, 124), sleeve=(390, 130, 120, 100), trousers=(258, 256, 120, 80), collar=(254, 338, 256, 60),
    boot=(0, 292, 180, 86), cuff=(0, 380, 150, 26), belt=(0, 408, 180, 22), trim=(0, 432, 260, 16))
# See check_hair.py: rows of the sheet that must be covered. The crown is bald by design.
HEAD = dict(ear=196, nape=240, crown=172, temple=84)
CLOTH, GILT = "521974", "d0a046"


def cloth(key, w, h):
    c = Cloth(w, h, sum(map(ord, key)))
    np, u, v = c.np, c.u, c.v
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    if key == "gown":
        # A pair of folds fans out from the small of the back. Below the belt, match the eight raised pleats.
        back = np.minimum(u, 1 - u)
        edge = v + back * .94 + .025 * c.noise(12, 6)
        c.light += .13 * bump(v, .32, .15) - .24 * bump(v, .54, .08)
        c.light -= .10 * bump(abs(u - .5), .25, .06) + .12 * bump(v, .18, .06)
        for at in (.41, .49):
            c.light += (.11 * bump(edge, at - .033, .028) - .20 * bump(edge, at, .022)) * (back < .18)
        fold = np.cos(16 * np.pi * (u + .009 * c.noise(10, 4)))
        c.light = np.where(v < .58, c.light, .62 + .21 * fold - .27 * bump(v, .61, .065) - .11 * bump(v, 1, .035))
        c.light += .13 * c.noise(15, 9)
        return c.grain(.085, (3, 2)).tones(*shades("602285", .56, .71, .84, 1, 1.14))
    if key == "hair":
        return locks(c, *shades("e5e7ed", .66, .79, .91, .99, 1.04, 1.1))
    if key == "sleeve":
        return fabric(c, "sleeve", *shades(CLOTH, .60, .76, .90, 1.04, 1.2))
    if key == "trousers":
        return fabric(c, "trousers", "20131a", "2e1d24", "3c272c", "4c3438", "5e4346")
    if key == "collar":     # cloth of gold with a key pattern woven along the edge
        c.light = .56 + .16 * c.noise(8, 5) + .18 * bump(v, .45, .16) - .2 * bump(v, .18, .08)
        px = c.grain(.08).tones(*shades(GILT, .60, .76, .90, 1.02, 1.14))
        key_ = ["111111110", "000000010", "011110010", "010010010", "010000010", "011111110"]
        top = h - 15
        for j, row in enumerate(key_):
            for i in range(w):
                if row[(i - 2) % 9] == "1":
                    px[top + 2 * j:top + 2 * j + 2, i] = rgb("ae772d")
        px[top - 3:top - 1] = rgb("f0cc78")
        px[-3:-1] = rgb("92581e")
        return px
    if key == "trim":
        c.light = .62 + .3 * c.noise(24, 2)
        px = c.tones(*shades(GILT, .74, .88, 1, 1.14))
        px[1] = rgb("ffe19a")
        px[-2] = rgb("92581e")
        # A lozenge on every high point of the hem, picked up on the bands of the sleeves.
        x = np.abs((np.arange(w) - 1 + 8) % 16 - 8)
        for j in range(4):
            px[j + 2, x <= min(j, 3 - j) + 1] = rgb("b77a27")
        px[3:5, x == 0] = rgb("ffdd86")
        return px
    if key == "cuff":
        px = leather(c, key, h, *shades("b06a34", .62, .78, .92, 1.05, 1.2))
        # The folded leather flexes with the ankle. Work the two brass eyelets into the fold.
        for i in (w // 2 - 6, w // 2 + 6):
            px[7:10, i - 1:i + 2] = rgb("89441f")
            px[7:9, i - 1:i + 1] = rgb("e1aa56")
            px[7, i - 1] = rgb("ffdc88")
        return px
    return leather(c, key, h, *(("38130e", "50200f", "6a2d18", "84401f", "9e522c") if key == "boot" else ("4a2412", "663418", "834820", "9c5c2c")))


def face(c, shape, line):
    """A painted pixel is 1.33 units wide and 1.67 high. Rows are the middles of such pixels, so strokes stay whole."""
    fold, row = "#edc9ad", lambda j: 218 + (2 * j - 63) / 1.2
    stroke = lambda x0, x1, j, ink=fold: line([(x0, row(j)), (x1, row(j))], ink, 2)
    stroke(-14, 14, 5)          # the forehead lifts in the middle, along with the brows
    stroke(-9, 9, 9)
    for m in (1, -1):
        stroke(m * 16, m * 26, 6)
        stroke(m * 10.7, m * 17.3, 10)
        stroke(m * 20, m * 28, 39)
        stroke(m * 29.3, m * 32, 38)
        stroke(m * 34.7, m * 41.3, 41, "#ffdbcb")     # high colour on the cheek
        stroke(m * 36, m * 40, 42, "#ffdbcb")
        stroke(m * 40, m * 44, 31)          # crow's feet
        stroke(m * 40, m * 42.7, 33)
        stroke(m * 6.7, m * 10.7, 54, "#813e32")
        stroke(m * 10.7, m * 12, 53, "#9c5540")
    stroke(-6.7, 6.7, 55, "#813e32")
    stroke(-4.7, 4.7, 59)
