"""The seven teachers of the Order: measurements, dyes and painted cloth, on the same atlas as the villagers.

    python art/scripts/order_paint.py [briar flint ...]

writes art/textures/wizard_<key>.png with the painter of drawn_paint.py. order_tailor.py cuts the geometry.
Importing this module enters the seven in the tables of the town kit. It is not named paint_*.py, because
drawn_sheets.enlist() would then take each of them for a villager with a drawing of their own.
"""
from functools import partial
from math import tau
import drawn_paint
import drawn_sheets
from drawn_paint import Cloth, eyes_at, fabric, leather, rgb, shades
from turn_patterns import Pattern, patterns

NAMES = dict(briar="Fig", flint="Tonko", kite="Kite", maris="Skim", nix="Io", orrin="Docket", solenne="Noon")

# Every sheet is drawn at the scale of the town, so a head, an eye and a boot are as large as a neighbour's.
SCALE = 2.97
# sole, chin, height of the shoulders and of the waist, centre of a leg, skin, hair, darkest hair
BUILDS = dict(
    briar=(640, 301, 340, 416, 27, "f3bd92", "7a4326", "2e1512"),
    flint=(646, 308, 346, 438, 36, "d08a5e", "c2521c", "4a1810"),
    kite=(704, 311, 350, 440, 30, "d99a6e", "c9a468", "654726"),
    maris=(668, 306, 344, 428, 29, "e9b08c", "6a45a0", "22123c"),
    nix=(622, 297, 335, 404, 26, "f2c4a6", "3d2147", "170c20"),
    orrin=(712, 311, 350, 446, 31, "8f4c34", "2a1d20", "120b0e"),
    solenne=(742, 310, 350, 446, 31, "7c3f2c", "dcdcea", "8c8ca6"),
)

# Pairs of eyes: the bearing of each face starts here.
EYES = dict(
    briar=dict(at=(22.8, 250, 14.6, 12.2), ink="37723a", glow="86c25a", rim="15301d", line="35190f", r=(.60, .88), lid=3.1, tilt=.2, gaze=(.3, .1)),
    flint=dict(at=(25, 250, 13.6, 10), ink="7a4214", glow="d98e34", rim="2c160c", line="2c120a", r=(.60, .92), lid=3.2, tilt=.3, open_=.9, gaze=(.2, .5)),
    kite=dict(at=(22, 249, 14, 10.4), ink="566a6e", glow="a9c4bc", rim="222c34", line="2c1a14", r=(.58, .90), lid=3.2, tilt=1.6, open_=.9, gaze=(.6, .5)),
    maris=dict(at=(23, 249, 14.8, 10.8), ink="1c7a78", glow="62cbb4", rim="0e3038", line="1f1230", r=(.58, .92), lid=4.1, tilt=.9, open_=.82, gaze=(-.3, .9)),
    nix=dict(at=(23.6, 249, 15.4, 13.2), ink="6a3fae", glow="b48cf0", rim="26124a", line="1c0e26", r=(.62, .86), lid=3.2, tilt=.1, gaze=(.2, -.3)),
    orrin=dict(at=(22.6, 250, 13.2, 9.8), ink="7c4a1c", glow="d49a44", rim="22100a", line="150b0a", r=(.58, .92), lid=3.4, tilt=-.3, open_=.86, gaze=(.2, .7)),
    solenne=dict(at=(23, 249, 15, 10.4), ink="a8691a", glow="f2c24c", rim="2c160a", line="150c12", r=(.56, .92), lid=3.8, tilt=2.0, open_=.92, gaze=(.3, .4)),
)
MOUTH = dict(briar=283.5, flint=290, kite=291, maris=287.5, nix=281, orrin=292.5, solenne=290.5)
BLUSH = dict(briar=.8, flint=.45, kite=.2, maris=.35, nix=.75)

# x, y, width, height in the atlas. All seven share the plan of the large pieces, so a change of paint can be compared across the cast.
PLAN = dict(
    gown=(0, 130, 256, 150), hat=(258, 130, 252, 130), brim=(258, 262, 252, 56), hair=(258, 320, 160, 124), sleeve=(420, 320, 90, 64),
    mantle=(0, 282, 256, 70), boot=(0, 354, 180, 86), trousers=(182, 354, 74, 86), cuff=(0, 442, 150, 26), belt=(0, 470, 180, 22), trim=(0, 494, 200, 14),
    wood=(420, 386, 40, 120), iron=(462, 386, 48, 58), long=(258, 446, 160, 66), strap=(462, 446, 48, 60),
    second=(0, 510, 256, 86), third=(258, 514, 252, 82), coat=(258, 4, 176, 122))
# Only the shared pieces that a teacher wears are painted.
WORN = dict(
    briar="gown hat brim hair sleeve mantle boot trousers cuff belt trim wood long second third",
    flint="gown hat brim hair sleeve mantle boot trousers cuff belt trim wood iron long strap second third",
    kite="gown hat brim hair sleeve mantle boot trousers cuff belt trim wood iron long second third coat",
    maris="gown hat brim hair sleeve mantle boot trousers cuff belt trim wood iron long strap second third",
    nix="gown hat brim hair sleeve mantle boot trousers cuff belt trim wood iron long second third",
    orrin="gown hat brim hair sleeve mantle boot trousers cuff belt trim wood iron long strap second third coat",
    solenne="gown hat brim hair sleeve mantle boot trousers cuff belt trim wood iron long second third coat",
)

# What each piece is made of: a kind of cloth, its dye, then options for the weave.
DYES = dict(
    briar=dict(gown=("gown", "3f7f45", dict(waist=.40)), hat=("felt", "3c7a40"), brim=("brim", "468a48", "e8c06a"), hair=("locks", "8a4c2a"), sleeve=("shirt", "f0dcb6"),
               mantle=("leafy", "8fb84a"), boot=("boot", "8a4a26"), trousers=("trousers", "6a4630"), cuff=("cuff", "b7783c"), belt=("scarf", "d8506a"), trim=("trim", "f0c86c"),
               wood=("wood", "96503a"), long=("sleeve", "efdcb8"), second=("petal", "e0667e"), third=("leafy", "5c9c48")),
    flint=dict(gown=("gown", "a8431f", dict(waist=.62, folds=9)), hat=("felt", "93391f"), brim=("brim", "7f2f1c", "d9953c"), hair=("locks", "d4601e"), sleeve=("sleeve", "e0b878"),
               mantle=("scarf", "3f5c9c"), boot=("boot", "5c2a18"), trousers=("trousers", "4c3432"), cuff=("cuff", "9a5a2c"), belt=("belt", "6c3a1e"), trim=("trim", "e8a648"),
               wood=("wood", "7c4a26"), iron=("iron", "6c6a78"), long=("bracer", "6a3420"), strap=("strap", "7c4524"), second=("hide", "7a4526"), third=("ember", "f2902c")),
    kite=dict(gown=("gown", "3d7cb0", dict(waist=.62, folds=9)), hat=("felt", "2f66a0"), brim=("brim", "28598e", "f0d898"), hair=("locks", "cfa866"), sleeve=("sleeve", "3d7cb0"),
              mantle=("plume", "f2ecdc"), boot=("boot", "565064"), trousers=("trousers", "454860"), cuff=("cuff", "dccba8"), belt=("scarf", "cc4030"), trim=("trim", "f4e6c0"),
              wood=("wood", "8a5a34"), iron=("iron", "c8923a"), long=("shirt", "eee2c6"), second=("sail", "d4412e"), third=("feather", "f0ead8"), coat=("coat", "2f629a")),
    maris=dict(gown=("gown", "22708c", dict(waist=.46)), hat=("felt", "2a5a90"), brim=("brim", "2f689c", "8ce0d0"), hair=("locks", "7c52b4"), sleeve=("sleeve", "2a86a0"),
               mantle=("net", "34a89c"), boot=("boot", "4a3a5c"), trousers=("trousers", "2c3c5c"), cuff=("cuff", "d8a05a"), belt=("belt", "c08a4c"), trim=("trim", "a8ecd8"),
               wood=("wood", "a88a6c"), iron=("iron", "b8c8d4"), long=("sleeve", "e8f0e4"), strap=("strap", "d0a468"), second=("wave", "3cb4ac"), third=("wave", "a4e4d4")),
    nix=dict(gown=("gown", "7a4cae", dict(waist=.40)), hat=("felt", "5a3798"), brim=("brim", "6a42a8", "f2c0dc"), hair=("locks", "5a3270"), sleeve=("sleeve", "9a68c8"),
             mantle=("velvet", "4a2c7c"), boot=("boot", "6c3558"), trousers=("trousers", "f0e2ec"), cuff=("cuff", "e2b0d0"), belt=("belt", "8c4a78"), trim=("trim", "ffd98c"),
             wood=("wood", "6a4078"), iron=("iron", "e2b04c"), long=("sleeve", "f0c0dc"), second=("velvet", "e88cc0"), third=("glow", "ffd46a")),
    orrin=dict(gown=("gown", "c0603a", dict(waist=.62, folds=8)), hat=("felt", "1f6470"), brim=("brim", "1a5460", "e0a848"), hair=("locks", "3a2a2c"), sleeve=("sleeve", "1f6e78"),
               mantle=("scarf", "d8a040"), boot=("boot", "4c2c22"), trousers=("trousers", "3a2e3c"), cuff=("cuff", "d8a55c"), belt=("belt", "6a3820"), trim=("trim", "e8bc60"),
               wood=("wood", "8a5230"), iron=("iron", "e0a848"), long=("shirt", "f0e2c0"), strap=("strap", "7a4322"), second=("paper", "f0e0b8"), third=("hide", "8c3f28"), coat=("coat", "1c6672")),
    solenne=dict(gown=("gown", "2b3478", dict(waist=.44)), hat=("felt", "262c70"), brim=("brim", "2c3480", "ffd060"), hair=("locks", "dcdcea"), sleeve=("sleeve", "343e90"),
                 mantle=("sun", "e8a838"), boot=("boot", "7a4a2c"), trousers=("trousers", "1f2450"), cuff=("cuff", "f0c050"), belt=("belt", "e0a83c"), trim=("trim", "ffdc7c"),
                 wood=("wood", "342c5c"), iron=("iron", "f0b83c"), long=("shirt", "f6eacb"), second=("stole", "f6e6bc"), third=("feather", "ffe08a"), coat=("coat", "303a8c")),
)

# Embroidered round the hem of the gown, on the pattern of drawn_sheets.HEMS.
HEMS = dict(
    briar=("d8506a", "ffd0c0", (           # rosebuds on their stalks
        "    ++    ", "   +##+   ", "   #+##   ", "   +##+   ", "    ##    ", " +  ++  + ", " ++ ++ ++ ", "  ++++++  ", "    ++    ", "    ++    ")),
    flint=("e8a23c", "ffdc7a", (           # hand bells
        "    ++    ", "   #  #   ", "    ##    ", "   ####   ", "   #++#   ", "  ##++##  ", "  ##++##  ", " ######## ", "    ++    ")),
    kite=("d4412e", "ffe9b8", (            # kites on their strings
        "    ##    ", "   #++#   ", "  #++++#  ", "   #++#   ", "    ##    ", "     #    ", "    + +   ", "     #    ", "   + +    ", "    #     ")),
    maris=("8ce0d0", "f2fff0", (           # leaping fish
        "          ", "   ####  #", "  #++###+#", " #+######+", " ######## ", "  ####  ##", "          ", "+  ++  ++ ", " ++  ++  +")),
    nix=("ffcf74", "fff0b8", (             # a moon and its star
        "   ###    ", "  ##   +  ", " ##   +++ ", " ##    +  ", " ##       ", " ###   ## ", "  ######  ", "   ####   ")),
    orrin=("f0c878", "fff0c8", (           # keys
        "   ###    ", "  #+ +#   ", "  #   #   ", "  #+ +#   ", "   ###    ", "    #     ", "    ##+   ", "    #     ", "    ###   ")),
    solenne=("ffc94c", "fff2b0", (         # noon suns
        "    ##    ", " #  ##  # ", "  # ++ #  ", "   ++++   ", "## ++++ ##", "## ++++ ##", "   ++++   ", "  # ++ #  ", " #  ##  # ", "    ##    ")),
)
STAR = ("..o..", "..o..", "oolo" "o", "..o..", "..o..")
TWINKLE = (".o.", "olo", ".o.")
# Single stitches on the crown of a hat: figure, thread, light thread, and where, as shares of the island.
SEWN = dict(
    briar=dict(hat=((("..o..", ".olo.", "..o..", ".o.o."), "d8506a", "ffd0c0", ((.12, .72), (.30, .52), (.66, .60), (.86, .76), (.52, .34), (.05, .40), (.80, .38))),)),
    flint=dict(hat=((("o.o.o", ".ooo.", "o.o.o"), "5a2012", "3a140e", ((.20, .62), (.62, .40), (.84, .74))),)),
    kite=dict(hat=((("o....", ".oo..", "..lo.", ".oo..", "o...."), "f0e6c8", "ffffff", ((.10, .70), (.34, .50), (.60, .66), (.82, .44), (.22, .30))),)),
    maris=dict(hat=(((".oo..", "o..o.", "....o"), "8ce0d0", "c8fff0", ((.08, .76), (.24, .60), (.40, .74), (.58, .58), (.74, .74), (.90, .60), (.16, .40), (.50, .38), (.82, .38))),)),
    nix=dict(hat=((STAR, "ffcf74", "fff6d0", ((.10, .68), (.44, .46), (.74, .70))), (TWINKLE, "ffcf74", "fff6d0", ((.26, .80), (.30, .36), (.60, .80), (.88, .50), (.62, .28), (.92, .84)))),
             mantle=((TWINKLE, "ffcf74", "fff6d0", ((.10, .5), (.28, .7), (.50, .46), (.72, .7), (.90, .5))),)),
    orrin=dict(hat=((("ooooo",), "e0a848", "ffe0a0", ((.10, .80), (.30, .80), (.50, .80), (.70, .80), (.90, .80))),)),
    solenne=dict(hat=((STAR, "ffcf5c", "fff6d0", ((.14, .70), (.50, .52), (.84, .72), (.30, .40))), (TWINKLE, "ffcf5c", "fff6d0", ((.32, .84), (.64, .80), (.70, .34), (.06, .46), (.92, .50), (.48, .22)))),
                 coat=((TWINKLE, "ffcf5c", "fff6d0", ((.15, .2), (.4, .34), (.7, .22), (.86, .46), (.25, .56), (.55, .62))),)),
)


def sew(px, figure, thread, light, places):
    h, w = px.shape[:2]
    inks = dict(o=rgb(thread), l=rgb(light))
    for u, v in places:
        for j, row in enumerate(figure):
            for i, mark in enumerate(row):
                y = int(v * h) + j - len(figure) // 2
                if mark in inks and 0 <= y < h:
                    px[y, (int(u * w) + i - len(row) // 2) % w] = inks[mark]


def cloth(name, key, w, h):
    """One island, in the flat tones and drawn weaves of the town."""
    kind, dye, *more = DYES[name][key]
    c = Cloth(w, h, sum(map(ord, key + name)))
    np, u, v = c.np, c.u, c.v
    sin = np.sin
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    five = lambda *k: shades(dye, *(k or (.62, .78, .91, 1.03, 1.16)))
    if kind in ("gown", "scarf", "sleeve", "shirt", "trousers", "bracer"):
        return fabric(c, kind, *five(), **(more[0] if more else {}))
    if kind in ("boot", "cuff", "belt"):
        px = leather(c, kind, h, *(five(.44, .60, .78, .95, 1.14) if kind == "boot" else five() if kind == "cuff" else five(.60, .78, .96, 1.16)))
        return px
    if kind == "locks":
        strand = c.noise(9, 1) * .8 + c.noise(20, 2) * .45
        c.light = .44 + .62 * strand + .22 * bump(v + .16 * c.noise(9, 1), .34, .13) + .12 * bump(v, .74, .09) - .12 * bump(v, 0, .12)
        return c.grain(.07, (2, 6)).tones(*five(*((.66, .78, .89, 1, 1.08, 1.16) if name == "solenne" else (.42, .60, .80, 1, 1.24, 1.55))))
    if kind == "felt":          # sagging folds that run round the crown, deeper towards the bent tip
        sag = v + .06 * sin(u * tau * 2 + 3 * v) + .10 * c.noise(5, 3)
        c.light = .56 + .16 * c.noise(6, 5) - .20 * bump(v, 1, .07) + .13 * sin(u * tau * 4 + 5 * v) * (.4 + v)
        for at, r in ((.17, .035), (.34, .03), (.53, .035), (.74, .03)):
            c.light += .16 * bump(sag, at + .055, .035) - .26 * bump(sag, at, r) * (.5 + abs(c.noise(5, 1)) * 1.4)
        px = c.grain(.10).tones(*five(.58, .74, .88, 1.02, 1.18))
    elif kind == "brim":        # creased from the crown to a stitched edge
        c.light = .54 + .13 * sin((u + .03 * sin(v * 5)) * tau * 3) + .16 * c.noise(7, 3) - .26 * bump(v, 0, .16) + .10 * bump(v, .7, .16)
        px = c.grain(.10).tones(*five(.60, .76, .89, 1.02, 1.16))
        px[-4, 1::4] = px[-4, 2::4] = rgb(more[0])
    elif kind == "velvet":
        c.light = .50 + .20 * sin((u + .02 * sin(v * 9)) * tau * 7) * (.35 + .65 * v) + .14 * c.noise(6, 4) - .18 * bump(v, 0, .12)
        px = c.grain(.10).tones(*five(.56, .74, .90, 1.05, 1.24))
    elif kind == "coat":
        c.light = .54 + .15 * sin((u + .03 * sin(v * 7)) * tau * 5) * (.25 + .75 * v) + .13 * c.noise(6, 6) - .14 * bump(v, .42, .06)
        px = c.grain(.10).tones(*five(.58, .74, .88, 1.02, 1.18))
    elif kind == "leafy":       # one leaf per pass: a midrib, with veins that climb from it
        side = abs(u * 8 % 1 - .5)
        vein = (v * 7 - side * 3) % 1
        c.light = .60 + .14 * c.noise(8, 4) - .16 * side + .12 * v - .22 * (vein < .20) * (side > .05) - .20 * bump(v, 0, .10)
        px = c.tones(*five(.62, .77, .90, 1.03, 1.16))
        px[:, [int((i + .5) / 8 * w) for i in range(8)]] *= .74
    elif kind == "petal":
        c.light = .48 + .34 * v + .14 * c.noise(9, 3) - .18 * bump(u * 6 % 1, .5, .10)
        px = c.grain(.08).tones(*five(.62, .78, .92, 1.06, 1.22))
    elif kind == "net":         # a shawl knotted like a fishing net
        c.light = .56 + .16 * c.noise(7, 3) - .2 * bump(v, 0, .12) + .08 * sin(u * tau * 6)
        px = c.grain(.09).tones(*five(.62, .78, .91, 1.04))
        y, x = np.mgrid[:h, :w]
        px[((x + y) % 8 == 0) | ((x - y) % 8 == 0)] = rgb(shades(dye, 1.34)[0])
        px[((x + y) % 8 == 0) & ((x - y) % 8 == 0)] = rgb("f2fff0")
    elif kind == "wave":        # rows of rollers, light along each crest
        crest = (v * 4 + .16 * abs(sin(u * tau * 5))) % 1
        c.light = .40 + .56 * crest + .10 * c.noise(6, 4)
        px = c.tones(*five(.58, .74, .90, 1.06, 1.26))
    elif kind == "tail":
        c.light = .54 + .20 * sin((u + .1 * sin(v * 5)) * tau * 1.5) + .14 * c.noise(3, 7) - .18 * bump(v, 0, .10)
        px = c.grain(.10).tones(*five(.60, .76, .90, 1.05, 1.22))
        for at in (.78, .84, .92):
            px[int(at * h):int(at * h) + 2] = rgb("ffe6a4")
    elif kind == "hide":        # a stitched apron or case
        c.light = .56 + .22 * c.noise(6, 5) + .12 * bump(v, .3, .2) - .22 * bump(abs(u - .5), .5, .07) - .14 * bump(v, 1, .12)
        px = c.grain(.12).tones(*five(.58, .74, .89, 1.03, 1.18))
        px[2:-2, [2, -3]] = px[[2, -3], 2:-2] = rgb(shades(dye, 1.7)[0])
        px[3:-2:3, [2, -3]] = px[[2, -3], 3:-2:3] = rgb(shades(dye, .6)[0])
    elif kind == "plume":       # rows of small feathers, each tipped with the colour of the sky
        y, x = np.mgrid[:h, :w]
        row = y // 7
        side, down = (x + row % 2 * 5) % 10 - 4.5, y % 7
        c.light = .86 - .05 * down + .12 * c.noise(8, 4)
        px = c.tones(*five(.74, .86, .96, 1.04))
        px[(down > 3 + abs(side) * .1) & (abs(side) < 4)] = rgb("8fc0dc")
        px[(down > 5 - (abs(side) < 3)) & (abs(side) < 4)] = rgb("4f8fbe")
        px[(abs(side) > 4) | ((down == 6) & (abs(side) > 2))] = rgb("a8b4c4")
        px[(abs(side) < 1) & (down < 4)] = rgb("cfc8bc")
    elif kind == "sail":        # paper on a frame, patched and stitched after every storm
        c.light = .58 + .16 * c.noise(5, 5) - .14 * bump(v, 1, .12) + .10 * u
        px = c.grain(.08).tones(*five(.70, .84, .96, 1.08))
        px[2, 1::4] = px[2, 2::4] = px[-3, 1::4] = px[-3, 2::4] = rgb("ffe9b8")
        px[int(h * .52):int(h * .78), int(w * .60):int(w * .76)] = rgb("f2c66c")
    elif kind == "strap":
        c.light = .56 + .27 * c.noise(2, 8) + .17 * bump(u, .4, .3)
        px = c.tones(*five(.62, .8, 1, 1.15))
        px[1::4, 1] = px[1::4, -2] = rgb(shades(dye, 1.6)[0])
    elif kind == "wood":
        c.light = .55 + .5 * c.noise(7, 2) + .25 * c.noise(10, 5) + .12 * bump(u, .5, .2)
        px = c.grain(.10, (1, 6)).tones(*five(.62, .78, .94, 1.12))
    elif kind == "iron":
        facet = u * 8 % 1
        c.light = .46 + .24 * c.noise(8, 6) + .10 * sin(u * tau) + .32 * (np.minimum(facet, 1 - facet) < .08)
        px = c.grain(.12, (4, 2)).tones(*five(.52, .70, .88, 1.08, 1.34))
    elif kind in ("ember", "glow"):
        c.light = .5 + .7 * c.noise(5, 4) + .3 * bump(v, .7, .3)
        px = c.tones(*(five(.66, .84, 1, 1.12) if kind == "glow" else ("8a2414", "d44a18", "f58a24", "ffc84c", "fff0a0")))
    elif kind == "trim":
        c.light = .66 + .28 * c.noise(24, 2) - .25 * bump(v, 1, .3)
        px = c.tones(*five(.72, .86, 1, 1.12))
        dark = rgb(shades(dye, .52)[0])
        for x in range(w):
            px[1 + abs(x % 6 - 3), x] = dark
        return px
    elif kind == "feather":
        rib = abs(u - .5)
        c.light = .66 - .34 * (((v * 11 - rib * 7) % 1) < .22) + .14 * c.noise(4, 5) - .22 * v
        px = c.tones(*five(.60, .78, .93, 1.05))
        px[:, w // 2 - 1:w // 2 + 1] = rgb(shades(dye, .52)[0])
    elif kind == "paper":       # lines of a careful hand
        c.light = .74 + .2 * c.noise(6, 5) - .16 * bump(v, 1, .15)
        px = c.tones(*five(.76, .90, 1, 1.06))
        for j, y in enumerate(range(5, h - 4, 4)):
            for x in range(4, w - 4):
                if (x * 7 + j * 13) % 11 > 2 and x % (w // 4) > 3:
                    px[y, x] = rgb("8a6a4c")
    elif kind == "sun":         # beaten gold in rays, each with a bright and a dark side
        ray = u * 16 % 1
        c.light = .34 + .46 * (ray > .5) + .16 * c.noise(16, 3) - .18 * bump(v, 0, .10) + .10 * v
        px = c.grain(.08, (4, 2)).tones(*five(.50, .66, .82, 1.0, 1.2))
        px[-4:-2] = rgb("fff2b0")
        px[-5] = rgb("8c5818")
        for i in range(16):
            x = int((i + .5) / 16 * w)
            px[int(h * .52):int(h * .52) + 3, x - 1:x + 2] = rgb("2b3478")
            px[int(h * .52) + 1, x] = rgb("8fe0f0")
    elif kind == "stole":
        c.light = .62 + .13 * sin(u * tau * 2) + .16 * c.noise(4, 8) - .2 * bump(v, 0, .06)
        px = c.grain(.09).tones(*five(.76, .88, 1, 1.05))
        px[:, [1, 2, -3, -2]] = rgb("e0a83c")
        for at in (.14, .34, .54, .74, .92):
            for half in (0, 1):
                sew(px[:, half * w // 2:(half + 1) * w // 2], HEMS["solenne"][2], "e0a83c", "f0c050", ())
                figure = tuple(row.replace("#", "o").replace("+", "l").replace(" ", ".") for row in HEMS["solenne"][2])
                sew(px, figure, "e0a83c", "ffd870", ((.25 + .5 * half, at),))
    else:
        raise KeyError(kind)
    for figure, thread, light, places in SEWN.get(name, {}).get(key, ()):
        sew(px, figure, thread, light, places)
    if kind == "brim":
        px[-2:] = rgb(shades(more[0], .86)[0])
    return px


def face(name, c, shape, line):
    """Nostrils and mouth, with whatever each of them has earned."""
    y = MOUTH[name]
    box = lambda x0, y0, x1, y1, ink: shape([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], ink)
    if name == "briar":
        shape([(-4.4, 272.4), (0, 270.6), (4.4, 272.4), (0, 274)], "#d08a70")
        line([(-10, y - 1.6), (-5.5, y + .4), (0, y + 1), (5.5, y + .4), (10, y - 1.6)], "#8a3a34", 1.9)
        line([(-3, y + 5), (3, y + 5)], "#e2ac98", 1.3)
        for m in (1, -1):
            for x, d in ((26, 268), (30.5, 271.5), (34, 267.5), (22, 271), (37, 271.5), (28, 275)):
                line([(m * x, d)], "#cf8a6c", 1.6)
    elif name == "flint":
        shape([(-7, 277), (0, 274.6), (7, 277), (0, 279.4)], "#bf7a58")
        line([(-14, y - .6), (-8, y + .8), (0, y + 1), (8, y + .4), (14, y - 1.4)], "#6c2a1c", 2.4)
        line([(-5, y + 5.4), (5, y + 5.4)], "#cc8866", 1.8)
        for m in (1, -1):       # soot he has missed again
            line([(m * 40, 262), (m * 43, 260)], "#c08058", 1.5)
        line([(27, 272), (33, 270.4)], "#8c6a60", 2.6)
        line([(29, 276), (34, 275)], "#a07c70", 2)
    elif name == "kite":
        shape([(-4.4, 277), (0, 275), (4.4, 277), (0, 278.8)], "#cd8a68")
        line([(-9, y + .8), (-3, y + 1.8), (4, y + 1), (9, y - .8), (12, y - 3)], "#7a3428", 1.9)
        line([(-2, y + 5.2), (4, y + 5)], "#dda084", 1.3)
        line([(-34, 266), (-29, 270.5)], "#e8bfa4", 1.7)     # an old nick from a slack line
    elif name == "maris":
        shape([(-4.2, 274), (0, 272.2), (4.2, 274), (0, 275.6)], "#cf8a70")
        shape([(-7, y), (-2.4, y - 1.8), (0, y - 1), (2.4, y - 1.8), (7, y), (0, y + 1)], "#cf7c74")
        shape([(-6, y + .4), (0, y + 1), (6, y + .4), (3, y + 3.4), (-3, y + 3.4)], "#e09a8e")
        line([(-9.4, y - 1.2), (-5, y + .2), (0, y + .6), (5, y + .2), (9.4, y - 1.2)], "#7c3038", 1.4)
        line([(14, y - 5)], "#7a4438", 2)
    elif name == "nix":
        shape([(-3.4, 270), (0, 268.6), (3.4, 270), (0, 271.4)], "#d8927c")
        line([(-6.5, y - .4), (-2, y + .8), (3, y + .6), (6.5, y - .8)], "#8a3e48", 1.7)
        line([(-2.4, y + 4.4), (2.4, y + 4.4)], "#e6b4a4", 1.2)
        line([(-31, 268.5)], "#c98478", 1.8)
        line([(31, 268.5)], "#c98478", 1.8)
    elif name == "orrin":
        shape([(-6, 279.4), (0, 276.8), (6, 279.4), (0, 281.6)], "#a86a54")
        line([(-10.5, y + .2), (-4, y + .8), (4, y + .4), (10.5, y - 1)], "#5a1f1c", 1.9)
        box(-4.6, y + 4.6, 4.6, y + 6, "#d89482")
        for m in (1, -1):
            line([(m * 14.5, 277), (m * 17.5, 283)], "#c08070", 1.2)
            line([(m * 37, 243), (m * 41, 241)], "#c08070", 1.1)
    else:
        shape([(-5, 277), (0, 274.6), (5, 277), (0, 279)], "#a4644e")
        shape([(-9.6, y - .2), (-3.6, y - 2.6), (0, y - 1.6), (3.6, y - 2.6), (9.6, y - .2), (0, y + 1)], "#b8606a")
        shape([(-8.6, y + .2), (0, y + 1), (8.6, y + .2), (4.6, y + 4.4), (-4.6, y + 4.4)], "#d8848a")
        line([(-10.4, y - .8), (-5, y + .5), (0, y + .8), (5, y + .5), (10.4, y - .8)], "#5c1c26", 1.4)
        for m in (1, -1):       # gold dust along the cheekbones
            for x, d in ((33, 263.4), (37, 261), (40.6, 258)):
                line([(m * x, d)], "#ffe9a8", 1.9)


def enter():
    """Give the seven their rows in the tables of the kit."""
    for key in NAMES:
        name = "wizard_" + key
        sole, chin, shoulder, waist, leg, skin, hair, dark = BUILDS[key]
        eyes = dict(EYES[key])
        x, y, w, h = eyes.pop("at")
        patterns[name] = Pattern(0, 0, 157, sole, round(SCALE * (sole - 157)), (y, x, w, h, y + 23, chin), (52, .7, 200, skin, hair), (shoulder, 50, waist, 42, sole - 90, 80), (20, 13, waist - 50, leg, sole - 90))
        drawn_sheets.SHEETS[name] = dict(centre=dict(F=0), face=(y + 2, 1.5, 1.2), blush=BLUSH.get(key, 0), **eyes_at(x, y, w, h, **eyes))
        drawn_sheets.LIPS[name] = round(64 + (MOUTH[key] - y - 2) * 1.2)
        drawn_sheets.HEMS[name] = HEMS[key]
        drawn_paint.ISLANDS[name] = {k: PLAN[k] for k in WORN[key].split()}
        drawn_paint.PAINTERS[name] = partial(cloth, key), partial(face, key)


enter()
if __name__ == "__main__":
    import sys
    for key in sys.argv[1:] or NAMES:
        drawn_paint.paint("wizard_" + key)
        print("Painted wizard_" + key)
