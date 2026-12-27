"""Emil, the tinker: data and paint. The geometry is in drawn_tinker.py."""
from drawn_paint import Cloth, eyes_at, fabric, leather, locks, rgb, shades

HAIR, DARK = "a83c14", "241a12"
SHEET = dict(centre=dict(F=0, S=665), face=(221, 1.5, 1.2),
             **eyes_at(22.8, 219.5, 14, 10.7, ink="295374", glow="5ca6bf", rim="15263c", line="241318", lid=3.2, r=(.61, .98)))
SHEET["iris"].update(pupil=(4.6, 5.8), glint=(-3.3, -3.4, 2.55))
# x, y, width, height in the atlas
ISLANDS = dict(
    gown=(0, 130, 256, 140), hat=(0, 430, 380, 60), crown=(384, 430, 126, 126), strap=(258, 130, 252, 16), hair=(258, 222, 130, 110), sleeve=(390, 222, 120, 64), bracer=(390, 288, 120, 80), trousers=(258, 334, 116, 80), scarf=(182, 272, 72, 44),
    roll=(390, 370, 120, 20), pouch=(182, 318, 60, 54), boot=(0, 272, 180, 86), cuff=(0, 360, 150, 26), belt=(0, 388, 180, 22), trim=(0, 412, 200, 14))
# See check_hair.py: rows of the sheet that must be covered, and the lower edge of the hat in front, at the side and behind.
HEAD = dict(ear=200, nape=248, brim=(181, 192, 203))
CREAM = "c8a66a"


def cloth(key, w, h):
    from math import tau
    c = Cloth(w, h, sum(map(ord, key)))
    np, u, v = c.np, c.u, c.v
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    if key == "gown":
        px = fabric(c, "gown", *shades("23895c", .58, .74, .88, 1, 1.14), waist=.57)
        px[v < .57] *= (.74, .81, .81)      # the vest is darker than the skirt
        px[-2:] *= (.74, .76, .82)
        return px
    if key in ("hat", "crown"):     # felt: broad flat tones, a dark tuck over the band, folds that run round the crown
        felt = shades("5c6826", .56, .72, .87, 1, 1.13)
        if key == "hat":
            c.light = .62 + .16 * c.noise(5, 2) - .34 * bump(v, .27, .05) - .16 * bump(v, .36, .10) + .10 * bump(v, .72, .16) + .10 * np.sin((v * 2 + .5 * np.sin(u * tau * 2)) * tau) * (v > .45)
        else:
            x, y = u - .5, v - .5
            far = np.hypot(x, y) * 2
            c.light = .66 + .12 * c.noise(5, 5) + .17 * np.sin((far * 2.2 + .25 * np.sin(np.arctan2(y, x) * 2 + 1)) * tau) * (far > .2)
        return c.grain(.10).tones(*felt)
    if key == "hair":
        return locks(c, *shades("cc4a14", .46, .62, .78, .93, 1.08, 1.26))
    if key == "sleeve":
        return fabric(c, "sleeve", *shades(CREAM, .66, .80, .92, 1.03, 1.14))
    if key == "roll":
        c.light = .5 + .3 * bump(v, .45, .25) - .3 * bump(v, 1, .2) + .15 * c.noise(9, 2)
        return c.grain(.08).tones(*shades(CREAM, .56, .70, .82, .94))
    if key == "bracer":
        px = fabric(c, "bracer", *shades("864020", .60, .75, .89, 1.02, 1.16))
        px[2:4] = px[24:26] = rgb("572518")
        px[4] = px[23] = rgb("b96635")
        px[26:] *= (.83, .81, .84)
        # Waxed thread crosses the seam between pairs of punched leather eyelets.
        mid = w // 2
        px[5:23, mid - 1:mid + 1] = rgb("411812")
        for y in range(6, 22, 5):
            px[y, [mid - 4, mid + 3]] = rgb("2a0f0a")
        for y in range(6, 20, 5):
            for j in range(6):
                px[y + j, mid + 2 - j] = rgb("b16a39")
                px[y + j, mid - 3 + j] = rgb("efb769")
        return px
    if key == "scarf":
        c.light = .5 + .22 * np.sin((v * 3 + abs(u - .5) * 2.4) * tau) + .14 * c.noise(6, 5)
        return c.grain(.08).tones(*shades("54401c", .56, .74, .92, 1.12))
    if key == "pouch":
        c.light = .64 + .18 * c.noise(5, 3) - .22 * bump(v, 1, .17) - .21 * bump(v, .37, .2)
        px = c.grain(.1).tones(*shades("9e5029", .55, .72, .9, 1.05))
        px[-4, 3:-3:3] = rgb("ce8249")
        return px
    if key == "trousers":
        return fabric(c, "trousers", *shades("5c5222", .60, .72, .84, .95, 1.07))
    if key == "trim":
        c.light = .66 + .4 * c.noise(24, 2)
        px = c.tones(*shades("d2b468", .74, .88, 1, 1.1))
        px[1] = rgb("ebcd84")
        px[-2] = rgb("ae7838")
        px[2:5, 3:-1:8] = rgb("af8039")
        return px
    if key == "strap":
        px = leather(c, "belt", h, "4a2412", "663418", "834820", "9c5c2c")
        px[3:5, 106:120:4] = rgb("4a2412")
        return px
    if key == "cuff":
        return leather(c, key, h, *shades("b06a34", .62, .78, .92, 1.05, 1.2))
    return leather(c, key, h, *(("3c150f", "56200f", "702f1a", "8a4022", "a4532e") if key == "boot" else ("4a2412", "663418", "834820", "9c5c2c")))


def face(c, shape, line):
    def dot(k, j, ink, wide=1, sides=(1, -1)):
        """Whole pixels of the face, so that no line frays: k columns from the middle, row j."""
        for m in sides:
            x0, x1, y0, y1 = (k + .05) / .75, (k + wide - .05) / .75, 221 + (j - 31.95) / .6, 221 + (j - 31.05) / .6
            shape([(m * x0, y0), (m * x1, y0), (m * x1, y1), (m * x0, y1)], ink)
    for j, k, w in ((41, 18, 7), (42, 15, 12), (43, 16, 10), (44, 19, 5)):
        dot(k, j, "#ffe2d7", w)
    for k, j in ((12, 41), (15, 43), (17, 40), (20, 42), (23, 41)):
        dot(k, j, "#bd7450")
    dot(18, 45, "#bd7450", sides=(-1,))
    dot(24, 44, "#bd7450", sides=(1,))
    dot(0, 51, "#893e25", 6)
    dot(0, 52, "#612018", 6)
    dot(6, 51, "#612018", 3)
    dot(8, 50, "#612018", 3)
    dot(10, 49, "#612018", 2, (1,))
    dot(0, 55, "#e6ad85", 3)
