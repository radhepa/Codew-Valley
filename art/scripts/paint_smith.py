"""Ingrid, the smith: data and paint. The geometry is in drawn_smith.py."""
from drawn_paint import Cloth, eyes_at, fabric, leather, rgb, shades

HAIR, DARK = "b04a1c", "2e1810"
SHEET = dict(centre=dict(F=0, S=545), face=(268, 1.5, 1.2),
             **eyes_at(25, 267, 15.5, 11.6, ink="5d3020", glow="b56a36", rim="2a1410", line="301a12",
                       r=(.60, .9), lid=3.3, open_=.89, tilt=1.5, gaze=(.25, .65)))
# A short taper at each outer corner travels with the eyelids through a blink or a cheer.
SHEET["lids"] = ((-42, 261.2, 261.7), (-40.5, 261.9, 264.1), *SHEET["lids"][1:])
SHEET["eyes"] = ((-42.5, -10), (10, 42.5), SHEET["eyes"][2])
# x, y, width, height in the atlas
ISLANDS = dict(
    gown=(0, 130, 256, 150), hair=(258, 130, 130, 124), sleeve=(390, 130, 120, 64), bracer=(390, 196, 120, 80), trousers=(258, 256, 120, 80), wrist=(422, 278, 88, 30),
    boot=(0, 282, 180, 86), cuff=(0, 370, 150, 26), belt=(0, 398, 180, 22), trim=(0, 422, 200, 14), binding=(182, 352, 328, 16),
    strap=(0, 440, 16, 158), yoke=(42, 440, 110, 44), yoke_back=(154, 440, 110, 44), iron=(266, 440, 128, 72), wood=(396, 440, 40, 120), wrap=(438, 440, 60, 60), strike=(438, 502, 40, 40))
# See check_hair.py: rows of the sheet that must be covered.
HEAD = dict(ear=250, nape=300)
HIDE, YOKE, TAN, STITCH = "683418", "85441f", "a9652f", "e0a868"


def cloth(key, w, h):
    from math import tau
    c = Cloth(w, h, sum(map(ord, key)))
    np, u, v = c.np, c.u, c.v
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    if key == "gown":
        px = fabric(c, "gown", *shades("824620", .60, .75, .88, 1, 1.13), waist=.62, folds=9)
        # A darker cuirass between the belt and the yoke, which is a piece of its own.
        # Burnished shoulders, with short horizontal creases where the leather bends above the belt.
        side = abs(u - .5)
        fold = v + .025 * np.cos(tau * 4 * u) + .035 * c.noise(9, 2)
        c.light = .54 + .24 * c.noise(8, 5) - .24 * bump(v, .24, .05) - .22 * bump(v, .60, .05) - .16 * bump(side, .25, .05)
        c.light += .24 * bump(side, .09, .08) * bump(v, .34, .09) + .12 * bump(side, .47, .09) * bump(v, .37, .11)
        c.light += (.12 * bump(fold, .48, .026) - .14 * bump(fold, .51, .023)) * (.65 + c.noise(7, 3))
        top = c.grain(.12).tones(*shades(HIDE, .58, .74, .90, 1.05, 1.25))
        px[v < .59] = top[v < .59]
        return px
    if key in ("yoke", "yoke_back"):
        c.light = .60 + .20 * c.noise(5, 3) + .14 * bump(v, .45, .25) - .2 * bump(v, 0, .12)
        px = c.grain(.12).tones(*shades(YOKE, .62, .78, .90, 1.02, 1.15))
        px[-2] = rgb("4a1f10")
        px[-4, 1::4] = px[-4, 2::4] = rgb(STITCH)
        if key == "yoke":       # the slit under the lacing
            px[1:int(h * .77), w // 2] = rgb("2c140c")
            for x in (w // 2 - 3, w // 2 + 3):
                for y in (4, 9, 11, 15):
                    px[y-1:y+1, x:x+2] = rgb("4b2315")
        else:
            # A little anvil stamped into the shoulder leather. Light catches the lower edge of the impression.
            mark = ("          #   ", "         ###  ", "          #   ", "    ######### ", "############# ",
                    "  ##########  ", "     #####    ", "      ###     ", "     #####    ", "    #######   ")
            for dy, ink in [(1, "c98244"), (0, "502310")]:
                for y, row in enumerate(mark, 5 + dy):
                    for x, bit in enumerate(row, w // 2 - 7):
                        if bit == "#":
                            px[y, x] = rgb(ink)
        return px
    if key == "iron":
        # Eight facets round the head, each with a worn bright arris; soot in the waist, bare metal on the striking rims.
        facet = u * 8 % 1
        c.light = .42 + .30 * c.noise(8, 6) + .10 * np.sin(u * tau) - .22 * (bump(v, .29, .03) + bump(v, .71, .03))
        c.light += .34 * (np.minimum(facet, 1 - facet) < .07) + .26 * (bump(v, .05, .03) + bump(v, .95, .03) + .6 * bump(v, .22, .02) + .6 * bump(v, .78, .02))
        return c.grain(.12, (4, 2)).tones("302c32", "42404b", "575765", "737586", "a8acb6")
    if key == "strike":     # hammered bright in the middle
        c.light = .74 - .8 * ((u - .5) ** 2 + (v - .5) ** 2) + .5 * c.noise(5, 5)
        return c.grain(.12, (4, 2)).tones("42404b", "575765", "737586", "a8acb6")
    if key == "wood":
        c.light = .55 + .5 * c.noise(7, 2) + .25 * c.noise(10, 5) - .2 * bump(v, .72, .05)
        return c.grain(.10, (1, 6)).tones("7a4a22", "965e2c", "b0743a", "c68c4c")
    if key == "wrap":
        turn = (v * 6 + u) % 1
        c.light = .60 + .2 * c.noise(6, 6) - .5 * (turn < .2) + .15 * bump(turn, .45, .15)
        return c.grain(.10).tones("34160e", "54281a", "6c3822", "824a2e")
    if key == "hair":
        # One broken band of firelight across the copper locks, deep russet below the overhang.
        c.light = .465 + .43 * c.noise(8, 2) + .22 * c.noise(17, 3)
        c.light += .19 * bump(v + .13 * c.noise(7, 1), .32, .095) - .12 * bump(v, .91, .21) - .09 * bump(v, 0, .10)
        return c.grain(.075, (2, 4)).tones("833414", "a94114", "c85214", "df6119", "f47a24", "fa952c")
    if key == "sleeve":
        return fabric(c, "sleeve", *shades("783c1c", .60, .76, .90, 1.04, 1.2))
    if key == "bracer":
        px = fabric(c, "bracer", *shades("543022", .56, .74, .88, 1.02, 1.2, cool=.02))
        px[2] = rgb("96542b")
        px[3] = rgb("39170e")
        px[21] = rgb("361811")
        px[22] = rgb("8a4522")
        for y in range(4, int(h * .5), 5):              # laced along the back of the hand
            px[y, w // 2 - 3:w // 2 + 4] = rgb("c8864a")
            px[y + 1, w // 2 - 4] = px[y + 1, w // 2 + 4] = rgb("2a0f0a")
        return px
    if key == "wrist":
        c.light = .5 + .25 * bump(v, .35, .2) - .3 * bump(v, 1, .2) + .15 * c.noise(8, 2)
        return c.grain(.1).tones("1c1518", "2b2125", "3d3035", "54454a")
    if key == "strap":
        c.light = .56 + .27 * c.noise(2, 8) + .17 * bump(u, .4, .3) - .15 * bump(u, .78, .14)
        px = c.tones(*shades(TAN, .62, .8, 1, 1.15))
        px[1::4, 1] = px[1::4, -2] = rgb("5a2c14")
        return px
    if key == "trousers":
        return fabric(c, "trousers", "20131a", "2e1d24", "3c272c", "4c3438", "5e4346")
    if key in ("trim", "binding"):
        c.light = .62 + .3 * c.noise(24, 2)
        px = c.tones(*shades(TAN, .74, .88, 1, 1.14))
        px[2, 1::4] = rgb("693318")
        px[-2] = rgb("8f4d24")
        if key == "binding":
            px[1] = rgb("87421f")
            px[4] = rgb("d18a49")
        return px
    if key == "cuff":
        return leather(c, key, h, *shades("b06a34", .62, .78, .92, 1.05, 1.2))
    if key == "boot":
        px = leather(c, key, h, "38130e", "50200f", "6a2d18", "84401f", "9e522c")
        # Double thickness over the toes, the seam curving down towards the welt at the sides.
        cap = v - 9 * (u - .5) ** 2
        px[(cap > .61) & (cap < .64) & (v < .84)] = rgb("512210")
        px[(cap >= .64) & (cap < .665) & (v < .84)] = rgb("9d5028")
        return px
    return leather(c, key, h, "4a2412", "663418", "834820", "9c5c2c")


def face(c, shape, line):
    shape([(-5, 288.4), (0, 286.2), (5, 288.4), (0, 290.3)], "#c88260")
    line([(-12, 301), (-7, 301.9), (5, 301.9), (10, 301), (12, 299.8)], "#76321f", 2)
    line([(-4.5, 305.6), (4, 305.6)], "#cf8969", 1.6)
