"""Otto, the librarian: data and paint. The geometry is in drawn_librarian.py."""
from drawn_paint import Cloth, eyes_at, fabric, leather, locks, rgb, shades

HAIR, DARK = "d0ccc0", "4a3c30"
SHEET = dict(centre=dict(F=0, S=665), face=(249, 1.5, 1.2),
             **eyes_at(22.5, 247, 12.6, 9.6, ink="744921", glow="bd904a", rim="30200e", line="3a241c", r=(.57, .87), lid=2.6, open_=.87))
# x, y, width, height in the atlas
ISLANDS = dict(
    gown=(0, 130, 256, 160), hair=(258, 130, 130, 124), sleeve=(390, 130, 120, 100), trousers=(258, 256, 120, 80),
    boot=(0, 292, 180, 86), cuff=(0, 380, 150, 26), belt=(0, 408, 180, 22), trim=(0, 432, 200, 14))
# See check_hair.py: rows of the sheet that must be covered. The crown is bald by design.
HEAD = dict(ear=219, nape=272, crown=206, temple=84)
CLOTH, GILT = "20693c", "dbbb69"


def book(px):
    # Half of a stitched open book, mirrored about the back seam. One pixel of bleed on each edge.
    thread = {"+": rgb("edd593"), "g": rgb("cba551"), "o": rgb("976433")}
    page = ("...+++++.", ".++....+.", "+......+g", "g..gg..+g", "g......+g", "g..gg..+g",
            "g......+g", "g..+++++g", "g++.....g", "+..gggggg", ".ggoooooo", ".oo......")
    for y, row in enumerate(page, 11):
        for x, ink in enumerate(row, 1):
            if ink != ".":
                px[y, x] = px[y, -x - 1] = thread[ink]
    # A short copper ribbon sewn into the left page.
    px[19:25, 5:7] = rgb("c96d35")
    px[19:24, 5] = rgb("e29447")
    px[25, 6] = rgb("c96d35")
    px[:, 0], px[:, -1] = px[:, 1], px[:, -2]
    return px


def cloth(key, w, h):
    c = Cloth(w, h, sum(map(ord, key)))
    if key == "gown":
        return book(fabric(c, "gown", *shades(CLOTH, .58, .73, .88, 1, 1.15), waist=.53))
    if key == "hair":
        return locks(c, *shades("e4e2d6", .67, .79, .90, .98, 1.06, 1.12))
    if key == "sleeve":
        return fabric(c, "sleeve", *shades(CLOTH, .62, .77, .90, 1.03, 1.18))
    if key == "trousers":
        return fabric(c, "trousers", *shades("4a322a", .50, .66, .82, .96, 1.1))
    if key == "trim":
        c.light = .64 + .42 * c.noise(16, 2)
        px = c.tones(*shades(GILT, .74, .88, 1, 1.12))
        px[1] = rgb("f3d88c")
        px[-2] = rgb("b18944")
        px[h // 2, 1::4] = rgb("b99152")
        return px
    if key == "cuff":
        return leather(c, key, h, *shades("b06a34", .62, .78, .92, 1.05, 1.2))
    return leather(c, key, h, *(("40200f", "5c3016", "784220", "91552a", "aa6a38") if key == "boot" else ("4a2412", "663418", "834820", "9c5c2c")))


def face(c, shape, line):
    # These inks multiply the skin. A line on the middle of a row of pixels stays whole: rows are 1.67 apart, counted from 249.83.
    row = lambda n: 249.83 + n / .6
    fold, deep = "#e6c4ad", "#d6a086"
    line([(-21, row(-24)), (-16, row(-24)), (-12, row(-23)), (12, row(-23)), (16, row(-24)), (21, row(-24))], fold, 1.8)
    line([(-13, row(-21)), (-9, row(-20)), (9, row(-20)), (13, row(-21))], fold, 1.8)
    for m in (1, -1):
        line([(m * 13, row(9)), (m * 18, row(11)), (m * 26, row(11)), (m * 32, row(9))], fold, 1.6)
        line([(m * 35, row(7)), (m * 39, row(6))], fold, 1.6)
        line([(m * 12, row(16)), (m * 17, row(18)), (m * 20, row(21)), (m * 20.5, row(24))], deep, 1.8)
    line([(-14, row(22)), (-10, row(23)), (-6, row(24)), (7, row(24)), (12, row(23)), (14, row(22))], "#96584a", 2)
    line([(-6, row(28)), (6, row(28))], fold, 1.6)
