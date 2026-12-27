"""Lord Chuck: data and paint. The geometry is in drawn_lord_vane.py."""
from drawn_paint import Cloth, eyes_at, fabric, leather, locks, rgb, shades

HAIR, DARK = "12131f", "120c16"
SHEET = dict(centre=dict(F=0, S=582), face=(209, 1.5, 1.2),
             **eyes_at(23, 207, 14, 9.6, tilt=1.4, open_=.78, gaze=(.55, 1.35), r=(.58, .87),
                       ink="314256", glow="7599aa", rim="181c28", line="120c16", lid=3.4))
# x, y, width, height in the atlas
ISLANDS = dict(
    gown=(0, 130, 256, 160), hair=(258, 130, 130, 124), sleeve=(390, 130, 120, 80), bracer=(390, 212, 120, 90), trousers=(258, 256, 120, 80), scarf=(258, 338, 252, 70),
    boot=(0, 292, 180, 86), cuff=(0, 380, 150, 26), belt=(0, 408, 180, 22), lining=(0, 450, 120, 90), trim=(0, 432, 200, 14), stitch=(202, 432, 200, 10))
# See check_hair.py: rows of the sheet that must be covered.
HEAD = dict(ear=186, nape=236)
NAVY, RED = "0e2342", "9a121e"


def embroidery(px):
    """The ledger's winged lozenge, stitched across the coat's centre back seam."""
    half = (
        "h           ",
        "hl          ",
        "hlb      lhh",
        "lhbb  llhlb ",
        "lb  lhlbbb  ",
        "b  llbb  ll ",
        "   lb  llb  ",
        "   lbllbb   ",
        "   llbb     ",
        "  llb       ",
        " llb        ",
        "hlb         ",
        "bb          ",
        "l           ",
        "b           ",
    )
    thread = dict(h="cbb791", l="927e60", b="374867")
    for j, row in enumerate(half, 16):
        for i, key in enumerate(row, 1):
            if key != " ":
                px[j, i] = px[j, -1 - i] = rgb(thread[key])


def cloth(key, w, h):
    from math import tau
    c = Cloth(w, h, sum(map(ord, key)))
    np, u, v = c.np, c.u, c.v
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    if key == "gown":
        px = fabric(c, "gown", *shades("142c4e", .46, .65, .85, 1.03, 1.25), waist=.56)
        px[v < .55] *= (.86, .86, .88)
        embroidery(px)
        return px
    if key == "hair":
        return locks(c, *shades("20243c", .50, .72, .97, 1.26, 1.62, 2.05))
    if key == "sleeve":
        return fabric(c, "sleeve", *shades(NAVY, .52, .70, .88, 1.05, 1.24))
    if key == "bracer":
        return fabric(c, "bracer", *shades("341a2a", .50, .70, .90, 1.12, 1.4))
    if key == "trousers":
        return fabric(c, "trousers", *shades("241a30", .50, .68, .86, 1.05, 1.25))
    if key == "lining":
        c.light = .62 - .42 * v + .10 * np.sin(u * tau * 5) * v + .10 * c.noise(6, 4)
        return c.grain(.10).tones(*shades("2a1a30", .42, .60, .80, 1))
    if key == "scarf":
        c.light = .54 + .16 * c.noise(9, 5) + .16 * np.sin((v * 5 + .35 * np.sin(u * tau * 2)) * tau) - .16 * bump(v, 1, .2)
        return c.grain(.10).tones(*shades(RED, .52, .70, .86, 1, 1.18))
    if key == "trim":
        c.light = .61 + .36 * c.noise(24, 2) + .14 * bump(v, .34, .13) - .28 * bump(v, .82, .13)
        return c.tones(*shades("9e1622", .70, .86, 1, 1.14))
    if key == "stitch":     # a red cord wound with silver thread
        px = np.empty((h, w, 3))
        px[:] = rgb("9e1622")
        slant = (np.arange(w)[None, :] + np.arange(h)[:, None]) % 6 < 4
        px[slant] = rgb("d8cfc0")
        return px
    if key == "cuff":
        c.light = .56 + .26 * c.noise(12, 3) + .22 * bump(v, .29, .07) - .3 * bump(v, .9, .16)
        return c.grain(.1).tones(*shades(RED, .60, .78, .94, 1.1))
    if key == "boot":
        px = leather(c, key, h, "120b14", "1d1320", "2a1c2c", "382638", "493448")
        px[int(h * .86):] = rgb("140c12")
        px[int(h * .86)] = rgb("4a3644")
        return px
    return leather(c, key, h, "3a1216", "541c1e", "6e2826", "883a34")


def face(c, shape, line):
    shape([(-6, 239), (0, 236.4), (6, 239), (0, 241.4)], "#c99a80")
    # Whole texels of the face are 1.33 wide and 1.67 high; a line drawn between them falls apart.
    box = lambda x0, y0, x1, y1, ink: shape([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], ink)
    box(-10.6, 254, 5.3, 255.6, "#612e31")
    box(4, 252.4, 10.6, 254, "#612e31")
    box(9.3, 250.7, 12, 252.4, "#612e31")       # one corner lifted: he has heard your offer
    box(-4, 257.4, 4, 259, "#dcb8ac")
    for s in (1, -1):
        # A little fatigue showing under the careful grooming.
        box(s * 16, 219, s * 26.6, 220.6, "#e3c7be")
        box(s * 26.6, 217.4, s * 30.6, 219, "#e3c7be")
