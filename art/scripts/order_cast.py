"""The seven teachers of the Order of the Venom, one function each. Shared parts are in order_tailor.py, dyes in order_paint.py.

They were redrawn from the first set of robes: each keeps the colours, the trade and the thing in the right hand, and has
a face, a cut of clothes, a hat and a head of hair of their own.
"""
from math import cos, degrees, pi, radians, sin, tau
from valley_mesh import V
from turn_models import SIDES
from turn_patterns import patterns
from drawn_cast import INKS, flip, on_loft
from drawn_player import GOLD, GOLD_DARK, Worn
from drawn_paint import island_uv
from drawn_parts import Hair, bead, belt, between, cowl, fist, gown, hoop, jewel, leaf, leg, on_rows, panel, pouch, sash, sleeve, vee
from order_tailor import (LIGHT, TEAL, TEAL_DARK, TEAL_LIGHT, Hat, Limb, Staff, beard, coat, finish, head, mantle, neck, paper, plait, robe, rope, serpent, smooth_path, strand, streamer, tier)


def trunk(k, hem):
    p = patterns[k]
    m = Worn(k, "body", (0, 0, p.sole - p.dress[2] - 26))
    m.hem = p.sole - hem
    return m


def legs(k, body, **kw):
    p = patterns[k]
    cx = p.joints[3]
    kw = dict(wide=.95, thigh=.72) | kw
    lift, plain = kw.pop("boot", 89), kw.pop("plain", False)
    out = [leg(Worn(k, "leg_" + side, (s * cx, 0, body.pivot.z), body), s, cx, p.dress[2] + 31, p.sole - lift, p.sole, **kw) for s, side in SIDES]
    if plain:       # under a long skirt: press the turned cuff, five rings of twelve, against the boot
        for m, (s, _) in zip(out, SIDES):
            for q in m.verts[-60:]:
                q.x, q.y = s * cx + (q.x - s * cx) * .76, q.y * .76
    return out


def blossom(m, centre, facing, r, petals, heart=("f0c24a", "ffe08a"), layers=((6, 1, .0, .34), (5, .66, .5, .36)), lift=.22):
    """An open flower. centre: x, depth, y. facing: the way it looks, as x, depth, height. petals: a dark and a light ink for each layer."""
    c = m.xyz(*centre)
    out = V(facing).normalized()
    side = out.cross(V((0, 0, 1))).normalized()
    high = side.cross(out)
    sheet = lambda q: (q.x, q.y, m.p.sole - q.z)
    for j, (count, size, turn, wide) in enumerate(layers):
        ink, light = petals[j % len(petals)]
        for i in range(count):
            a = tau * (i + turn) / count
            ray = side * cos(a) + high * sin(a)
            base = c + out * (r * .16 * j)
            leaf(m, sheet(base + ray * r * .06), sheet(base + ray * r * size + out * r * (lift + .30 * j)), r * wide, ink, up=out, light=light, lift=r * .10)
    if heart:
        m.rings3([[c + out * (r * h) + (side * cos(tau * i / 6) + high * sin(tau * i / 6)) * (r * q) for i in range(6)] for h, q in ((.1, .20), (.34, .22), (.46, .10))], heart[0], cap=heart[1])


# ---------------------------------------------------------------- Fig, keeper of the rose

def briar():
    k = "wizard_briar"
    p = patterns[k]
    hem = 542
    G = robe(318, 416, hem - 10, chest=.95, middle=.95, flare=1.02)
    b = trunk(k, hem)
    neck(b, 266, 328, 17)
    gown(b, G, "gown", "1c3422", "trim", high=10, n=24, pleat=(436, 6))
    tier(b, G, 420, 482, "second", n=24, points=8, tooth=20, lift=(2, 7), cap="8c2f4c", passes=4, tints=("ffffff", "ffffff", "e6dce0"))
    belt(b, G, 405, 424, wide=11)
    mantle(b, [(304, 27, 27, 28), (301, 34, 35, 34), (308, 42, 42, 40), (321, 57, 49, 47, 3, 2), (336, 68, 56, 53, 8, 5), (353, 73, 62, 58, 12, 8), (353.6, 69, 58, 54, 12, 8), (334, 58, 46, 44, 4, 3)],
           "mantle", [0, .08, .22, .5, .78, 1, None, None], n=24, points=8, tooth=17, cap="3c5a24", tints=("ffffff", "eef0e2", "eef0e2"))
    d = -on_loft(G, .9, 0, 352, False)
    blossom(b, (0, d - 15, 330), (0, -1, .12), 10.5, (("c23a58", "ee7a8c"), ("d8506a", "ff9ca4")))

    rows = [(184, 44, 50, 46, 0), (204, 50, 56.5, 49, 0), (226, 54, 60, 50, 0), (246, 55, 60.5, 49, 0), (262, 54, 60, 45, 3), (275, 49.5, 58.5, 36, 7), (286, 39.5, 56, 23, 10), (295, 25, 52.5, 6, 12), (301, 10.5, 47.5, -12, 12)]
    h = head(k, b, rows, [(255, 2.2, .4), (261.5, 3.6, 4.2), (267, 5.2, 8.6), (270.8, 4.8, 5), (273.4, 3.2, .2)], None,
             ([(36.4, 234.4), (30.6, 229.8), (23.4, 228.4), (15.4, 229.8), (10, 232.6)], [(36, 235.4), (30.6, 232.4), (23.4, 232), (15.8, 233.4), (10.4, 235)]))
    # A chestnut bob that turns in under the jaw, with a side parting.
    hair = Hair(h, [(186, 46, 50, 48), (198, 54, 58, 58), (212, 59, 63, 64), (230, 62.5, 64.5, 68), (250, 65, 63, 69), (270, 66.5, 60, 68), (286, 65, 56, 64), (300, 57, 49, 55)], INKS[k]["dark"])
    side = [(9, 219), (20, 216), (32, 226), (43, 240), (51, 262), (58, 292), (66, 300), (76, 297), (88, 304), (102, 298), (118, 304), (134, 299), (150, 305), (166, 300)]
    hair.shell([(-180, 304)] + [(-a, y) for a, y in side[::-1]] + [(0, 222)] + side + [(180, 304)], ridge=2.6, levels=(0, .16, .36, .56, .76, .9, 1))
    dark = "b49a92"
    for s, _ in SIDES:
        for i, (a, a1, a2, a3, y1, y2, w) in enumerate([(30, 48, 58, 54, 216, 293, 15), (50, 69, 80, 73, 220, 304, 19), (84, 100, 106, 99, 222, 307, 20), (116, 128, 134, 127, 226, 303, 21), (146, 156, 160, 154, 230, 308, 21)]):
            strand(h, [hair.at(s * a, 194, -5), hair.at(s * a1, y1, 2), hair.at(s * a2, 262, 6), hair.at(s * a3, y2, 1.5)], w, 7, at=i * .37 + s * .1, dark=dark)
        strand(h, [hair.at(s * 13, 193, -4), hair.at(s * 27, 207, 2.5), hair.at(s * 43, 226, 5), hair.at(s * 53, 256, 2)], 14, 7, at=.5 + s * .2, dark=dark)
    strand(h, [hair.at(180, 198, -4), hair.at(180, 230, 2), hair.at(178, 268, 6), hair.at(184, 310, 2)], 20, 7, at=.7, dark=dark)
    strand(h, [hair.at(12, 192, -4), hair.at(-3, 206, 2.5), hair.at(-19, 219, 5), hair.at(-35, 229, 2)], 13, 6, at=.3, dark=dark)

    # Moss-green felt gone soft with rain. The point has flopped over and grown a bud.
    brim = lambda a: (50 + 7 * sin(radians(a * 2 + 40)) + 5 * sin(radians(a * 3)), 6 * cos(radians(a)) - 13 * abs(sin(radians(a))) ** 3 + 5 * sin(radians(a * 3 + 30)))
    hat = Hat(h, (0, 4, 208, 61, 67, 7), brim, [(17, 60, 0, 0), (30, 55, 0, 1), (38, 55.5, 1, 2), (55, 47, 4, 4), (62, 46, 6, 6), (78, 36, 13, 9), (90, 27, 24, 12), (95, 19.5, 38, 14), (90, 13, 52, 15), (77, 8, 62, 15), (62, 0, 66, 14)], under="5c6a48")
    serpent(hat, 330, -52, .2, .75)
    x, d, y = hat.on(38, .9, 5)
    for a, r, ink, light in ((-70, 25, "3c7a34", "74b04a"), (10, 26, "4a8a3a", "86c25a"), (75, 23, "3c7a34", "74b04a"), (150, 21, "4a8a3a", "86c25a"), (220, 22, "3c7a34", "74b04a")):
        t = radians(a)
        leaf(h, (x, d + 1, y), (x + r * cos(t) * .85, d + r * cos(t) * .55 - 1, y - r * sin(t)), 6.4, ink, up=(.55, -.8, .2), light=light, lift=2.4)
    blossom(h, (x + 2, d - 2, y), (.55, -.8, .24), 18, (("b8304c", "e8607a"), ("d84c66", "ff94a0")), layers=((6, 1, .0, .40), (5, .68, .5, .40)))
    q = hat.tip
    tip = (q.x, q.y, p.sole - q.z)
    for i in range(3):
        a = tau * i / 3
        leaf(h, (tip[0], tip[1], tip[2] - 5), (tip[0] + 6 * cos(a), tip[1] + 6 * sin(a), tip[2] + 8), 3, "4a8a3a", up=(cos(a), sin(a), 0), light="86c25a", lift=1)
    h.limb([(tip[0], tip[1], tip[2] + t, r, r) for t, r in ((-3, 2), (3, 5), (9, 5.4), (17, .8))], n=6, ink="d84c66")

    arm = Limb(k, wide=-1, long=.94, thick=.95)
    arms = []
    for s, side in SIDES:
        m = arm.mesh(s, side, b)
        arm.puff(m, s, big=1.08, trim=None)
        arm.fore(m, s, "long")
        arm.cuff(m, s, 372, 384, 17, "third")
        arm.cuff(m, s, 430, 447, 13.6, "third", flare=1.16)
        arm.grip(m, .80) if s < 0 else arm.open(m, s, .92)
        arms.append(m)
    return finish(k, [b, h, *arms, *legs(k, b, edge="7a4a22", under="2c1a14"), rosewood(arms[0])], (372, 11, 17, 416, .09, 460, .06))


def rosewood(hand):
    """A briar stem that never stopped growing: crooked, thorned, and in flower."""
    t = Staff("rosewood", hand)
    m = t.m
    t.shaft([(t.foot, 4.6), (t.foot + 30, 6, -2), (-110, 6.8, 3), (-60, 6.4, -1), (-24, 7, 0), (0, 7, 0), (24, 7, 0), (60, 6.4, 4), (96, 7, -3), (130, 6, 3), (158, 7.4, 0), (170, 5, 0)])
    t.ring(-30, -24, 9), t.ring(22, 28, 9)
    for h, o, s in ((-96, 7, 1), (-52, -6, -1), (50, 9, 1), (88, -10, -1), (118, 8, 1)):
        leaf(m, t.at(h, o * .5), t.at(h + 9, o + s * 12), 4, "7c3a2c", up=(0, -1, 0), light="b0604a", lift=2.4)
    # a tendril with three leaves climbs the upper half
    coil = [(*t.at(34 + 112 * j / 14, 8.6 * cos(j * 1.05), 8.6 * sin(j * 1.05)), 1.8, 1.8) for j in range(15)]
    rope(m, coil, "4a8a3a", n=5)
    for h, o, deep, long in ((58, 9, -4, 20), (92, -9, -3, -20), (124, 9, -4, 19)):
        leaf(m, t.at(h, o, deep), t.at(h + 12, o + long, deep - 5), 7, "3c7a34", up=(0, -1, .3), light="86c25a", lift=3)
    top = t.at(172)
    for i in range(6):      # sepals, then three rows of petals closing on the heart
        a = tau * i / 6
        leaf(m, t.at(162), t.at(164, 40 * cos(a), 40 * sin(a)), 11, "3c7a34", up=(0, 0, 1), light="86c25a", lift=3)
    for count, r, h0, h1, w, turn, ink, light in ((6, 33, 166, 194, 18, .5, "b42c4a", "e4586e"), (5, 25, 170, 209, 16, 0, "cc3e58", "f47a88"), (4, 14, 174, 219, 13, .5, "dc5068", "ffa0a8")):
        for i in range(count):
            a = tau * (i + turn) / count
            leaf(m, t.at(h0, 3 * cos(a), 3 * sin(a)), t.at(h1, r * cos(a), r * sin(a)), w, ink, up=(-cos(a), sin(a), .2), light=light, lift=-4)
    t.gem(194, 9, 24, ("ffb8b4", "f08890", "ffd0c4"))
    return m


# ---------------------------------------------------------------- Tonko, the bell founder

def chime(m, x, d, y, r, tall, inks=(GOLD, "d8982e", LIGHT, GOLD_DARK), n=8, tilt=0):
    """A little bronze bell hanging from its crown at x, depth, y."""
    rows = [(-2, .24), (0, .5), (.18 * tall, .62), (.55 * tall, .70), (.82 * tall, .92), (tall, 1.12), (tall + 1.6, 1.0)]
    start = m.rings3([[m.xyz(x + r * k * sin(tau * i / n) + tilt * v, d - r * k * cos(tau * i / n), y + v) for i in range(n)] for v, k in rows], inks[0], cap=inks[3])
    for j in range(len(rows) - 1):
        for i in range(n):
            m.inks[start + j * n + i] = inks[2] if j == 4 else inks[1] if j in (0, 5) else inks[(i + j) % 2]
    m.limb([(x + tilt * (tall - 2), d, y + tall - 2, 1.2, 1.2), (x + tilt * (tall + 3), d, y + tall + 3, r * .28, r * .28), (x + tilt * (tall + 7), d, y + tall + 7, r * .1, r * .1)], n=5, ink=inks[3])


def flint():
    k = "wizard_flint"
    p = patterns[k]
    hem = 520
    G = [(316, 27, 26, 28), (325, 47, 35, 37), (336, 62, 43, 44), (352, 69, 51, 48), (372, 70.5, 57.5, 49), (394, 69.5, 60.5, 48.5), (416, 67.5, 60, 47), (438, 66, 58, 46), (456, 68, 59, 48), (474, 72, 62, 52), (492, 76.5, 65, 57), (509, 80.5, 68, 62)]
    b = trunk(k, hem)
    neck(b, 270, 330, 23)
    gown(b, G, "gown", "3c1810", "trim", high=11, n=20, pleat=(462, 5))
    apron = [[(a * f, y + e * abs(a) / 40) for a in (-40, -27, -13, 0, 13, 27, 40)] for f, y, e in ((.62, 356, 0), (.70, 374, 0), (.92, 398, 0), (1, 424, 0), (1, 450, 0), (1.02, 474, 0), (1.04, 497, -6))]
    panel(b, G, apron, "second", lift=3.4, thick=4, edge="4a2614")
    for s, _ in SIDES:
        sash(b, G, [(s * 40, 326), (s * 37, 338), (s * 31, 350), (s * 27, 362)], [(s * 40, 326), (s * 33, 346), (s * 20, 372), (s * 6, 398), (-s * 8, 424)], half=5.4, lift=3.2, key="strap")
        bead(b, s * 26, -on_loft(G, .9, 26, 361, False) - 7, 361, 3.2, GOLD)
    d = belt(b, G, 426, 449, wide=17, out=7.4)
    # bells for small jobs on the belt, and a rag he never washes
    for x, r, tall in ((-46, 8.4, 15), (-31, 6.2, 12), (44, 7.2, 14)):
        dd = -on_loft(G, .9, abs(x), 452, False) - 12
        rope(b, [(x, dd + 3, 444, 1.4), (x, dd, 453, 1.4)], GOLD_DARK, n=4)
        chime(b, x, dd, 454, r, tall)
    cowl(b, 292, k=.96, wide=1.06, high=.62, front=24, back=8, key="mantle", cap="1f2c52")

    rows = [(184, 48, 52, 48, 0), (204, 54, 58, 51, 0), (226, 58, 61, 52, 0), (246, 59, 61, 51, 0), (262, 59.5, 61, 47, 2), (277, 57.5, 60.5, 38, 5), (290, 50.5, 59, 26, 8), (300, 37.5, 57, 10, 10), (308, 18, 52, -10, 10)]
    h = head(k, b, rows, [(253, 3.6, .5), (261, 6, 6), (268.5, 9, 12), (274, 9, 10), (278.6, 6.4, .3)], (62, 3, 252, 1.12, .5),
             ([(42, 236.5), (34, 229), (25, 227.8), (15, 230), (8.6, 233)], [(41.6, 239.4), (34, 235), (25, 234.4), (15.4, 236.4), (9, 238.4)]), bushy=(1.8, 4.2))
    hair = Hair(h, [(186, 50, 53, 50), (200, 60, 60, 61), (216, 63.5, 64, 66), (232, 64, 64, 68), (250, 62, 62, 66), (268, 57, 60, 58), (282, 48, 54, 46)], INKS[k]["dark"])
    side = [(10, 212), (24, 210), (38, 216), (50, 224), (60, 240), (68, 246), (76, 238), (88, 234), (100, 238), (108, 262), (120, 274), (134, 270), (148, 279), (164, 273)]
    hair.shell([(-180, 280)] + [(-a, y) for a, y in side[::-1]] + [(0, 209)] + side + [(180, 280)], ridge=3, levels=(0, .2, .45, .7, 1))
    dark = "b88a74"
    for s, _ in SIDES:
        for i, (a, a1, y1, y2, w, up) in enumerate([(96, 104, 232, 262, 15, 10), (116, 122, 240, 279, 17, 9), (138, 140, 236, 272, 18, 10), (162, 164, 244, 286, 18, 9)]):
            strand(h, [hair.at(s * a, 198, -5), hair.at(s * a, (198 + y1) / 2, 3), hair.at(s * a1, y1, 7), hair.at(s * (a1 + 5), y2, up)], w, 9, at=i * .29 + s * .1, dark=dark, steps=4)
        strand(h, [hair.at(s * 8, 194, -4), hair.at(s * 24, 206, 4), hair.at(s * 40, 217, 6), hair.at(s * 52, 229, 4)], 13, 7, at=.5, dark=dark, steps=4)
    # A beard as broad as a bell mouth, trimmed by sparks.
    curtain = beard(h, [(236, 59.5, 61, 52), (262, 60.5, 61.5, 50), (277, 60, 62, 48), (290, 57, 62, 46), (302, 51, 62, 44), (316, 43, 60, 40), (336, 30, 55, 30)],
                    [(0, 299.5), (13, 300), (27, 299), (41, 293), (55, 283), (69, 268), (83, 250), (97, 238)], [(0, 333), (13, 326), (27, 331), (41, 322), (55, 318), (69, 306), (83, 293), (99, 272)], INKS[k]["dark"])
    for s, _ in SIDES:
        for i, (a, y0, a1, y1, w) in enumerate(((84, 246, 70, 312, 13), (64, 276, 50, 325, 13), (42, 296, 30, 334, 12), (18, 303, 11, 338, 11))):
            strand(h, [curtain.at(s * a, y0, -6), curtain.at(s * (a - 3), y0 + (y1 - y0) * .35, 6.5), curtain.at(s * (a1 + 4), y0 + (y1 - y0) * .7, 7.5), curtain.at(s * a1, y1, 3)], w, 6, at=.12 + i * .22, dark=dark, steps=4, out=(0, 0, 270))

    # A short hat that has been through the furnace door: a crumpled crown, singed notches, and a bell to say where he is.
    notch = (0, 2, -1, 3, 0, -9, 2, 0, 3, -2, 1, -11, 3, 0, 2, -3)
    hat = Hat(h, (0, 4, 209, 66, 71, 6), lambda a: (35 + notch[round(a / 22.5) % 16], 13 * abs(sin(radians(a))) ** 2 - 2 + notch[(round(a / 22.5) + 5) % 16] * .5),
              [(17, 66, 0, 0), (28, 60, 0, 1), (38, 62, -1, 3), (52, 50, -3, 7), (59, 51, -5, 9), (73, 38, -12, 15), (79, 27, -23, 20), (77, 17, -36, 23), (67, 10, -46, 24), (57, 0, -50, 24)], under="58382a")
    serpent(hat, 330, -40, .15, .55, r=4.8, drop=False)
    x, d, y = (hat.tip.x, hat.tip.y, p.sole - hat.tip.z)
    chime(h, x, d, y - 1, 9.5, 18)
    for s, _ in SIDES:      # goggles pushed up on the crown
        x, d, y = hat.on(s * 19, 1.9, 5)
        hoop(h, x, d - 2, y, 14.4, 3.4, "a8662a", n=10)
        h.rings3([[h.xyz(x + r * sin(tau * i / 8), d + e, y - r * cos(tau * i / 8)) for i in range(8)] for r, e in ((12, 1), (12, -1), (5, -4))], "2a7884", cap="8fe0e4")
        rope(h, [(*hat.on(s * a, 1.85, 2.6), 3.6, 1.6) for a in (38, 60, 84, 108, 132, 156, 180)], "5a2c18", n=5)
    x, d, y = hat.on(0, 1.9, 7)
    h.box(x, d, y, 5, 2.4, 2.6, GOLD_DARK)

    arm = Limb(k, wide=17, long=.99, thick=1.24)
    arms = []
    for s, side in SIDES:
        m = arm.mesh(s, side, b)
        arm.puff(m, s, big=1.0, trim=None, cap="5a3a20")
        arm.cuff(m, s, 370, 383, 18.4, "sleeve", flare=1.04, cap="5a3a20")
        arm.fore(m, s, bare=True, slim=1.08)
        arm.cuff(m, s, 412, 446, 14.8, "long", flare=.86, cap="2c140c")
        for y in (419, 438):
            arm.cuff(m, s, y, y + 4, 15.6 - (y - 419) * .1, "strap", cap="2c140c")
        arm.grip(m, 1.0) if s < 0 else arm.open(m, s, 1.12)
        arms.append(m)
    return finish(k, [b, h, *arms, *legs(k, b, wide=1.14, thigh=1.06, edge="5a2c18", under="24141a", boot=92), kiln(arms[0])])


def kiln(hand):
    """A founder's fire on a pole: an iron brazier under a bell-shaped hood, still hot."""
    t = Staff("kiln", hand, lean=10)
    m = t.m
    t.ring(t.foot, t.foot + 16, 7, "4c4a58")
    t.shaft([(t.foot + 12, 5.4), (-90, 7), (-24, 7.6), (24, 7.6), (72, 7), (112, 6.4)])
    t.ring(-29, -21, 10, "6c6a78"), t.ring(21, 29, 10, "6c6a78"), t.ring(66, 74, 9.6, GOLD), t.ring(100, 106, 11, "6c6a78")
    pot = lambda rows, key, tints=("ffffff", "dcd8d8"), n=8: paper(m, m.limb([(*t.at(h), r, r) for h, r in rows], n=n, cap="2c2a34"), len(m.verts) - n * len(rows), n, key, [i / (len(rows) - 1) for i in range(len(rows))], 2, tints)
    pot([(104, 8), (108, 15), (118, 24), (128, 28), (133, 29), (134, 24), (127, 21)], "iron")
    pot([(124, 17), (132, 22), (142, 19), (150, 11), (156, 2)], "third", ("ffffff", "ffe8c0"))
    for i in range(4):          # four posts carry the hood
        a = tau * (i + .5) / 4
        rope(m, [(*t.at(h, r * cos(a), r * sin(a)), 2.4) for h, r in ((130, 26), (146, 27), (160, 25), (170, 20))], "8a8898", n=5, axis=(0, 1, 0))
    for i, (o, d, tall, w) in enumerate(((0, 0, 42, 11), (10, 5, 30, 8), (-10, -5, 32, 8), (4, -10, 27, 7))):
        leaf(m, t.at(140, o, d), t.at(140 + tall * .8, o * 1.1, d), w, ("f07a20", "ffb83c", "f8942c", "ffd45c")[i], up=(0, -1, 0), light=("ffd45c", "fff0a0", "ffc84c", "fff6c0")[i], lift=4)
    pot([(160, 32), (161, 34), (166, 31), (176, 25), (190, 19), (202, 15), (209, 8), (212, 3)], "iron", ("ffe2b0", "f0c078"))
    hoop(m, *t.at(218), 7, 2, GOLD, n=8)
    for i in range(8):
        a = tau * i / 8
        bead(m, *t.at(163, 34 * cos(a), 34 * sin(a)), 2.6, LIGHT, n=4)
    return m


# ---------------------------------------------------------------- Kite, courier of the high road

def quill(m, base, tip, w, key="third", side=(1, 0, 0), curve=(0, 0, 0), back="b8a888", box=(0, 0, 1, 1)):
    """A feather from its root to its tip, with a ridge and two nicks."""
    a, z = V(base), V(tip)
    along = (z - a).normalized()
    across = (V(side) - along * along.dot(V(side))).normalized()
    up = along.cross(across).normalized()
    grid = []
    for t, l, r in ((0, .12, .12), (.10, .16, .16), (.2, .62, .7), (.36, .95, 1), (.44, 1, .62), (.47, .96, .98), (.66, .9, .94), (.70, .55, .9), (.74, .84, .84), (.9, .5, .52), (1, .05, .05)):
        c = a.lerp(z, t) + V(curve) * (4 * t * (1 - t))
        grid.append([m.xyz(*(c - across * (w * l) - along * (w * .25 * l))), m.xyz(*(c + up * 2)), m.xyz(*(c + across * (w * r) - along * (w * .25 * r)))])
    m.ring0 = len(m.verts)
    n = m.xyz(*up) - m.xyz(0, 0, 0)
    start = m.slab(grid, lambda q: q - n * 2.6, back=back)
    m.sheet(start, len(grid), 3, key, box, edge=back)


def paper_kite(m, c, lean, up, down, wide, bows=5):
    """A diamond of red and cream paper on two spars, carried flat on the back. c: where the spars cross. lean: degrees to the character's right."""
    c, a = V(c), radians(lean)
    axis, cross = V((-sin(a), .06, -cos(a))), V((cos(a), 0, -sin(a)))
    out = V((0, 1, 0))
    at = lambda u, v, e=0: c + cross * u + axis * v + out * e
    rim = [at(0, up), at(wide, 0), at(0, -down), at(-wide, 0)]
    front, back = [m.at(*q) for q in rim], [m.at(*(q + out * 2)) for q in rim]
    middle, behind = m.at(*at(0, 0, -5)), m.at(*at(0, 0, 9))
    key = ("second", "long", "second", "long")
    for i in range(4):
        j = (i + 1) % 4
        paint = [island_uv(m.k, key[i], *q) for q in ((.5, .04), (.04, .96), (.96, .96))]
        m.facet((behind, back[i], back[j]), uv=paint)
        m.facet((middle, front[j], front[i]), uv=[paint[0], paint[2], paint[1]])
        m.facet((front[i], front[j], back[j], back[i]), "f4e6c0")
    rope(m, [(*at(0, up + 5, 5), 1.8), (*at(0, 0, 11), 2.2), (*at(0, -down - 4, 5), 1.8)], "8a5a34", n=5, axis=(1, 0, 0))
    rope(m, [(*at(-wide - 4, 0, 5), 1.7), (*at(0, 0, 13), 2.1), (*at(wide + 4, 0, 5), 1.7)], "8a5a34", n=5, axis=(0, 0, 1))
    foot = at(0, -down)
    path = smooth_path([tuple(foot + V(q)) for q in ((0, 2, 0), (16, 8, 18), (6, 12, 40), (22, 16, 62), (14, 20, 84))], 4)
    rope(m, [(*q, 1.1) for q in path], "f4e6c0", n=4, axis=(0, 1, 0))
    for i in range(bows):
        q = V(path[2 + i * 3])
        for s in (1, -1):
            leaf(m, q, q + V((s * 11, 1, -4 + i % 2 * 5)), 4.6, ("d4412e", "f2c66c")[i % 2], up=(0, 1, 0), light=("f0705a", "ffe9b8")[i % 2], lift=1.8)


def kite():
    k = "wizard_kite"
    p = patterns[k]
    hem = 512
    # A lean man's cut: the shoulders are the widest part of him, and the jacket is short, because he runs.
    G = [(320, 23, 22, 25), (329, 40, 30, 33), (340, 53, 37, 38), (356, 55, 43.5, 39.5), (376, 54, 46, 39), (398, 50.5, 45.5, 37), (420, 47, 43, 35), (440, 45.5, 42, 34), (460, 49, 45, 38), (478, 55.5, 50, 45), (494, 61, 54.5, 51), (502, 64, 57, 54)]
    b = trunk(k, hem)
    neck(b, 274, 334, 17.5)
    gown(b, G, "gown", "1c3450", "trim", high=9, n=20, pleat=(458, 5))
    # The back of it is cut like a swallow's tail.
    long = [*G, (560, 68, 60, 63), (622, 74, 64, 76)]
    cut = {86: 494, 100: 520, 116: 560, 134: 600, 150: 626, 164: 596, 174: 540, 180: 500}
    ends = [*cut.items()] + [(360 - a, y) for a, y in [*cut.items()][-2::-1]]
    grid = [[(a, 446 + (y - 446) * t) for a, y in ends] for t in (0, .14, .3, .48, .66, .84, 1)]
    first = len(b.verts)
    panel(b, long, grid, "coat", lift=6, thick=4, edge="f4e6c0", back="1c3450")
    rope(b, [(q.x, q.y, p.sole - q.z, 2) for q in b.verts[first + 6 * len(ends):first + 7 * len(ends)]], "f4e6c0", n=5)
    belt(b, G, 429, 451, wide=1, out=4.6)
    for x0, x1, y1, w in ((-24, -31, 520, 9), (-18, -13, 500, 8)):       # the ends of a red sash
        d = [-on_loft(G, .9, abs(x0 + (x1 - x0) * t), min(501, 440 + (y1 - 440) * t), False) - 7 - 3 * t for t in (0, .5, 1)]
        streamer(b, [(x0, d[0], 440), ((x0 + x1) / 2 - 2, d[1], (440 + y1) / 2), (x1, d[2], y1)], (6, w), "second", "8c281c", steps=3, notch=8)
    d = -on_loft(G, .9, 21, 440, False) - 7
    b.rings3([[b.xyz(-21 + r * sin(tau * i / 6), d + e, 440 - r * cos(tau * i / 6)) for i in range(6)] for e, r in ((2, 8), (-3, 9), (-6, 5))], "d4412e", cap="f0705a")
    for s, _ in SIDES:
        for y in (384, 402, 420):
            bead(b, s * 13, -on_loft(G, .9, 13, y, False) - 1.4, y, 2.9, GOLD)
    # A cape of swift's feathers in two rows, for luck on the long roads.
    wing = [(302, 26, 26, 28), (296, 35, 35, 35), (304, 44, 43, 42), (318, 61, 50, 49, 3, 3), (336, 74, 57, 56, 8, 8), (354, 80, 63, 61, 13, 14), (366, 82, 65, 63, 16, 20), (366.6, 78, 61, 59, 16, 20), (336, 60, 46, 45, 6, 8)]
    mantle(b, wing, "mantle", [0, .06, .18, .40, .64, .88, 1, None, None], n=24, points=12, tooth=15, cap="5c7c98", passes=2, tints=("dfe8f0", "cfdcea"))
    mantle(b, [(y - 4 if j < 3 else y - 4 - (j - 2) * 4.6, w * (1.03 if j < 4 else 1 - (j - 3) * .03), f * 1.05, bb * 1.05, *more) for j, (y, w, f, bb, *more) in enumerate(wing[:8])] + [(322, 52, 42, 41)],
           "mantle", [0, .06, .18, .36, .56, .78, 1, None, None], n=24, points=12, tooth=13, cap="8c9cac", passes=2)
    paper_kite(b, (-14, 76, 388), 33, 122, 84, 66)
    x, dd, y = 60, -4, 478
    satchel(b, x, dd, y)
    for e in (-15, 15):
        rope(b, [(54, dd + e, 438, 2.6), (62, dd + e, 448, 2.6), (64, dd + e, 462, 2.6)], "8a4e28", n=4, axis=(0, 1, 0))

    rows = [(184, 40, 50, 45, 0), (204, 46.5, 56, 49, 0), (226, 49.5, 59, 50, 0), (246, 50, 59, 49, 0), (262, 48.6, 58.5, 45, 3), (277, 43.6, 57.5, 36, 7), (291, 34.5, 55.5, 23, 10), (303, 21, 52.5, 6, 12), (311, 9, 47.5, -12, 12)]
    low, high = ([(37, 233.4), (30.6, 228.4), (23, 227.6), (14.6, 230), (8.6, 233)], [(36.4, 235.6), (30.6, 232.4), (23, 232.2), (15, 234.4), (9.2, 236.8)]), \
        ([(37, 229), (30.6, 222.2), (23, 221.4), (14.6, 225), (8.6, 229.6)], [(36.4, 231.2), (30.6, 226.4), (23, 226.2), (15, 229.4), (9.2, 233.2)])
    h = head(k, b, rows, [(252, 2.4, .4), (258, 3.8, 6.4), (264, 4.6, 11), (270, 5.2, 14.4), (275.4, 5, 12), (279, 3.4, .3)], (53.5, 3, 250, 1.0, .5), (low, high), bushy=(1.7, 3.6))
    # Fair hair, bleached by weather and combed straight back into a tail that the wind has hold of.
    hair = Hair(h, [(186, 42, 51, 47), (198, 50.5, 57.5, 56), (212, 53.5, 60.5, 61), (230, 54.5, 61, 63), (248, 53, 60, 62), (266, 48, 56, 57), (282, 40, 50, 46)], INKS[k]["dark"])
    side = [(12, 206), (25, 207), (38, 212), (50, 222), (58, 238), (66, 256), (74, 250), (82, 233), (92, 230), (102, 238), (112, 258), (126, 268), (142, 266), (160, 274)]
    hair.shell([(-180, 274)] + [(-a, y) for a, y in side[::-1]] + [(0, 204)] + side + [(180, 274)], ridge=2.2, levels=(0, .2, .45, .7, 1))
    dark = "b0987c"
    for s, _ in SIDES:
        for i, pts in enumerate(([(12, 200, -3), (44, 208, 3), (84, 222, 5), (126, 242, 5), (164, 256, 3)], [(40, 204, -3), (66, 214, 3), (98, 228, 5), (134, 248, 5), (168, 262, 3)], [(92, 236, -3), (112, 244, 3), (138, 256, 4), (170, 268, 2)])):
            strand(h, [hair.at(s * a, y, e) for a, y, e in pts], 11, 6, at=i * .3 + s * .1, dark=dark, steps=6)
        strand(h, [hair.at(s * 62, 226, -3), hair.at(s * 65, 240, 2), hair.at(s * 66, 254, 2.4), hair.at(s * 64, 272, .6)], 7, 4, at=.4, dark=dark, steps=4)
    strand(h, [hair.at(14, 200, -3), hair.at(4, 212, 5), hair.at(-14, 222, 6), hair.at(-30, 238, 3)], 6.5, 5, at=.7, dark=dark)
    h.limb([(0, 58, 256, 9, 9), (4, 64, 258, 11, 11), (9, 71, 261, 11, 11), (13, 76, 263, 9, 9)], n=8, ink="d4412e")
    for i, (pts, w) in enumerate((([(8, 70, 260), (34, 88, 262), (62, 98, 276), (92, 104, 280), (120, 112, 300)], 13), ([(8, 72, 263), (30, 92, 274), (54, 104, 292), (84, 112, 304), (102, 118, 326)], 12), ([(8, 70, 258), (30, 84, 252), (58, 92, 258), (84, 96, 256), (106, 104, 266)], 9))):
        strand(h, pts, w, 9, at=.15 + i * .3, dark=dark, steps=7)
    # A courier's hat, long before and behind, turned up at the sides, its point laid flat by the wind.
    hat = Hat(h, (0, 3, 207, 57, 64, 6), lambda a: (36 + 26 * cos(radians(a)) ** 4 + 4 * sin(radians(a)), 25 * abs(sin(radians(a))) ** 2.4 - 4),
              [(16, 57, 0, 0), (28, 52.5, 0, 3), (42, 47, 0, 9), (55, 41, 2, 20), (65, 34, 5, 35), (70, 27.5, 9, 51), (76, 21, 14, 66), (78, 15, 20, 82), (86, 9, 27, 97), (98, 0, 32, 110)], under="1c3c5c")
    serpent(hat, -330, 38, .15, .62, r=4.2)
    root = V(hat.on(-62, .7, 2))
    for i, (dx, dd, dy, w, key) in enumerate(((-34, 44, -74, 11.5, "third"), (-48, 62, -46, 10, "third"), (-26, 60, -34, 8, "second"))):
        quill(h, root + V((0, i * 5, i * 2)), root + V((dx, dd, dy)), w, key, side=(.3, .8, .2), curve=(-8, 6, -6), back=("c0b090", "c0b090", "8c281c")[i])

    arm = Limb(k, wide=2, long=1.03, thick=.98)
    arms = []
    for s, side in SIDES:
        m = arm.mesh(s, side, b)
        arm.puff(m, s, big=.94, trim=None, cap="1c3450")
        arm.fore(m, s, "sleeve", cap="1c3450", slim=1.05)
        arm.cuff(m, s, 402, 446, 14.6, "long", flare=.86, cap="8c8068")       # linen wound round the wrists
        for y in (408, 420, 432):
            arm.cuff(m, s, y, y + 3, 15.6 - (y - 408) * .05, "second", cap="8c281c")
        arm.grip(m, .88) if s < 0 else arm.open(m, s, .98)
        arms.append(m)
    return finish(k, [b, h, *arms, *legs(k, b, wide=.96, thigh=.66, edge="9c8c6c", under="1c1826", boot=106), vane(arms[0])])


def satchel(m, x, d, y):
    """A leather bag on the hip: broad face outwards, flap, buckle, three letters sticking up."""
    def face(sign, half, high, dx, box, key):
        q = [m.at(x + dx, d + a * half, y + b * high) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        m.facet(q if sign > 0 else q[::-1], uv=[island_uv(m.k, key, *c) for c in ((box[0], box[1]), (box[2], box[1]), (box[2], box[3]), (box[0], box[3]))])
    for dd, tall, lean in ((-12, 13, -2), (1, 17, 1), (13, 11, 3)):
        m.box(x + 1, d + dd, y - 21 - tall * .3, 1.4, 8.6, tall, "f4e8cc")
        m.box(x + 2.8, d + dd, y - 24 - tall * .5, .5, 2.4, 2.4, "c8402c")
    m.box(x, d, y, 9, 27, 21, "9a5a30")
    m.box(x + 2.5, d, y - 8, 9, 28.5, 14, "7c4222")
    m.box(x + 11, d, y + 5, 2, 5, 6, GOLD)
    m.box(x + 13, d, y + 5, .8, 2.4, 3, "5a2617")


def vane(hand):
    """The weather vane from the first inn he ever delivered to. It still turns."""
    t = Staff("weather_vane", hand, lean=9)
    m = t.m
    t.ring(t.foot, t.foot + 14, 6.6, "9a6420")
    t.shaft([(t.foot + 10, 5), (-100, 6.4), (-24, 7), (24, 7), (110, 6), (168, 4.6)])
    t.ring(-28, -22, 9), t.ring(22, 28, 9), t.ring(118, 125, 9.4), t.ring(164, 170, 7)
    for h, r in ((30, 8.6), (38, 8.4), (46, 8.2)):      # a wrap of red cord
        t.ring(h, h + 5, r, "d4412e")
    t.gem(150, 9, 11, (GOLD, LIGHT, "d8982e"))
    c = V(t.at(178))
    # the arrow lies along the wind: a point in front of him, a swallow's tail behind
    bar = lambda u: c + V((u * .82, u * -.18, -u * .05))
    rope(m, [(*bar(u), 2.6) for u in (-44, 0, 40)], GOLD, n=6)
    for up in (1, -1):
        leaf(m, bar(-36), bar(-62), 0.1, GOLD)
        m.facet([m.at(*bar(-66)), m.at(*(bar(-42) + V((0, 0, 11 * up)))), m.at(*(bar(-46) + V((0, -3, 0))))], LIGHT if up < 0 else GOLD)
        m.facet([m.at(*bar(-66)), m.at(*(bar(-46) + V((0, 3, 0)))), m.at(*(bar(-42) + V((0, 0, 11 * up))))], GOLD if up < 0 else GOLD_DARK)
        m.facet([m.at(*(bar(-42) + V((0, 0, 11 * up)))), m.at(*(bar(-46) + V((0, 3, 0)))), m.at(*(bar(-46) + V((0, -3, 0))))], GOLD_DARK)
        quill(m, bar(26), bar(54) + V((0, 0, 14 * up)), 7, "iron", side=(0, 0, 1), back=GOLD_DARK)
    # the swallow above it, cut from sheet brass: body, head, two raised wings, a forked tail
    s = c + V((2, 0, -26))
    rope(m, [(*c, 2.2), (*(s + V((0, 0, 4))), 2.2)], GOLD_DARK, n=5, axis=(0, 1, 0))
    start = m.limb([(*(s + V(q)), r, r * .9) for *q, r in ((-27, -5, -3, .8), (-20, -4, -4, 5), (-8, -2, -1, 7.6), (6, 0, 1, 6), (18, 2, 2, 2.6))], n=6, ink=GOLD)
    for i in range(24):
        m.inks[start + i] = (GOLD, LIGHT, "2b6ea8", "3c8cc8", "2b6ea8", "d8982e")[i % 6]
    for w in (-1, 1):
        leaf(m, s + V((-6, w * 3, -3)), s + V((14, w * 31, -25)), 8, "2b6ea8", up=(-.5, 0, .8), light="54a8dc", lift=2.6)
        leaf(m, s + V((15, w * 1.5, 1)), s + V((38, w * 9, 1)), 3.6, "2b6ea8", up=(0, 0, 1), light="54a8dc", lift=1.6)
    # a pennant to show which way to run
    streamer(m, [t.at(140, 2), V(t.at(136)) + V((-20, 10, 4)), V(t.at(130)) + V((-40, 14, 2)), V(t.at(116)) + V((-60, 26, 10))], (8, 11), "second", "8c281c", side=(0, 0, 1), thick=2, steps=3)
    return m


# ---------------------------------------------------------------- Skim, reader of shallows

def dangle(m, points, r=2.6, inks=("f4f0e4", "ffffe8", "d8e8ec"), cord="c8b48a", drop=None):
    """Beads on a cord through x, depth, y points."""
    rope(m, [(*q, .9) for q in points], cord, n=4, axis=(0, 1, 0))
    for i, q in enumerate(points[1:]):
        bead(m, *q, r * (1 if i % 2 else 1.3), inks[i % len(inks)], n=6)
    if drop:
        x, d, y = points[-1]
        m.rings3([[m.xyz(x + k * sin(tau * i / 5), d - k * cos(tau * i / 5), y + v) for i in range(5)] for v, k in ((3, .6), (7, 3.4), (12, 4.4), (18, 1))], drop, cap=drop)


def maris():
    k = "wizard_maris"
    p = patterns[k]
    hem = 598
    G = robe(320, 428, hem - 10, chest=.98, middle=.98, flare=1.0)
    b = trunk(k, hem)
    neck(b, 270, 330, 17.5)
    gown(b, G, "gown", "14304a", "trim", high=11, n=24, pleat=(452, 6))
    # Three tides, each breaking over the one below.
    tier(b, G, 500, 560, "second", n=24, points=8, tooth=13, sharp=.55, lift=(3, 6), cap="125a60", passes=2)
    tier(b, G, 462, 522, "third", n=24, points=8, tooth=13, sharp=.55, lift=(4, 9), cap="2c7c78", passes=2)
    tier(b, G, 434, 484, "second", n=24, points=8, tooth=12, sharp=.55, lift=(2, 11), cap="125a60", passes=2)
    belt(b, G, 417, 437, wide=1, out=4)
    d = -on_loft(G, .9, 0, 427, False)
    shell(b, 0, d - 8, 427, 13)
    for s, x in ((1, 24), (-1, -26)):
        dd = -on_loft(G, .9, 25, 440, False) - 13
        dangle(b, [(x, dd + 4, 434), (x + s, dd - 1, 446), (x + s * 2, dd - 4, 457), (x + s * 2, dd - 6, 468)], drop="3cc4b4")
    mantle(b, [(300, 27, 27, 29), (296, 36, 36, 36), (304, 45, 44, 43), (318, 60, 50, 50, 3, 4), (336, 72, 57, 57, 8, 10), (356, 79, 64, 63, 14, 18), (374, 82, 68, 67, 18, 28), (374.6, 78, 64, 63, 18, 28), (344, 62, 47, 47, 8, 10)],
           "mantle", [0, .06, .18, .38, .62, .84, 1, None, None], n=24, points=8, tooth=12, sharp=.6, cap="125a60", passes=2)
    for i in range(8):      # floats of the net
        a = 45 * i + 22.5
        q = on_rows([(374, 82, 68, 67), (380, 82, 68, 67)], a, 377, 1)
        bead(b, q[0], q[1], 377 + (18 if cos(radians(a)) > 0 else 28) * abs(cos(radians(a))) ** .92 + 3, 3.6, ("f4f0e4", "ff9c78")[i % 2], n=6)

    rows = [(184, 43, 50, 46, 0), (204, 50.5, 56, 49, 0), (226, 54, 59, 50, 0), (246, 54, 59, 49, 0), (262, 51.5, 58.5, 45, 3), (276, 44, 57.5, 36, 8), (289, 31.5, 55, 23, 11), (299, 17.5, 51.5, 6, 12), (306, 7, 47, -12, 12)]
    h = head(k, b, rows, [(254, 2.1, .4), (261, 3.4, 4.6), (268, 4.8, 10), (272.4, 4.6, 6.4), (275, 3, .2)], None,
             ([(37.6, 232.6), (31.4, 228.6), (24, 227.6), (15.6, 229.2), (10, 232)], [(37, 233.8), (31.4, 231.4), (24, 231.2), (16, 232.8), (10.6, 234.6)]))
    # A violet bob that keeps the shape of the last wave to hit it. Longer on her left.
    hair = Hair(h, [(186, 45, 50, 48), (198, 54, 58, 58), (212, 59, 63, 64), (232, 62.5, 64, 68), (252, 63, 62, 68), (272, 66, 58, 68), (292, 70, 54, 70), (312, 72, 50, 71), (330, 68, 46, 66)], INKS[k]["dark"])
    left = [(10, 214), (24, 214), (36, 224), (46, 240), (54, 268), (61, 306), (69, 325), (78, 318), (90, 329), (104, 320), (118, 326), (134, 317), (150, 322), (166, 312)]
    right = [(12, 222), (24, 232), (36, 240), (46, 250), (54, 276), (62, 298), (72, 309), (84, 300), (98, 309), (114, 303), (130, 311), (148, 306), (165, 314)]
    hair.shell([(-180, 316)] + [(-a, y) for a, y in right[::-1]] + [(0, 214)] + left + [(180, 316)], ridge=3, levels=(0, .14, .32, .5, .68, .85, 1))
    dark = "9c90b8"
    curl = lambda s, a, sway, y1, w, at, up=6, y0=195: strand(h, [hair.at(s * a, y0, -5), hair.at(s * (a + sway), y0 + (y1 - y0) * .28, 2.5), hair.at(s * (a - sway * .4), y0 + (y1 - y0) * .56, up), hair.at(s * (a + sway * .7), y0 + (y1 - y0) * .82, up + 2), hair.at(s * (a - sway * .3), y1, up + 9)], w, 8, at=at, dark=dark, steps=7)
    for s, table in ((1, [(52, 10, 330, 16), (76, 9, 338, 18), (102, 9, 334, 19), (130, 9, 330, 20), (158, 9, 326, 20)]), (-1, [(54, 9, 311, 15), (80, 9, 318, 18), (106, 9, 316, 19), (134, 9, 322, 20), (160, 8, 324, 20)])):
        for i, (a, sway, y1, w) in enumerate(table):
            curl(s, a, sway, y1, w, i * .27 + s * .1)
    # the fringe breaks from her left temple right across the forehead
    strand(h, [hair.at(34, 194, -4), hair.at(16, 205, 4), hair.at(-10, 219, 7), hair.at(-37, 233, 4)], 15, 8, at=.6, dark=dark)
    strand(h, [hair.at(22, 193, -4), hair.at(-2, 203, 4), hair.at(-32, 218, 7), hair.at(-55, 246, 3)], 15, 8, at=.35, dark=dark)
    strand(h, [hair.at(30, 195, -4), hair.at(38, 209, 4), hair.at(47, 228, 6), hair.at(55, 262, 3)], 13, 7, at=.8, dark=dark)

    # Wide as an umbrella and always wet; its point curls over like a breaker.
    brim = lambda a: (60 + 5 * sin(radians(a * 3 + 40)), -13 + 9 * cos(radians(a * 4)) + 4 * cos(radians(a)))
    hat = Hat(h, (0, 4, 208, 61, 67, 7), brim, [(17, 61, 0, 0), (29, 56, 0, 1), (42, 57, -1, 2), (58, 48, -3, 4), (68, 47.5, -5, 5), (86, 37, -11, 7), (99, 28, -23, 7), (103, 20, -38, 4), (96, 14, -51, 0), (84, 8.5, -57, -4), (76, 0, -52, -8)], under="2c4a5c", passes=4)
    serpent(hat, -330, 46, .2, .7, r=4.2)
    x, d, y = hat.on(-38, .9, 6)
    blossom(h, (x, d, y), (-.5, -.82, .2), 19, (("e8703c", "ffa468"),), heart=("ffc890", "ffe0b0"), layers=((5, 1, .05, .30),), lift=.06)
    for pts in ([(0, 0, 0), (-7, 3, -16), (-5, 4, -30), (-12, 4, -44)], [(-7, 3, -17), (-19, 5, -27), (-22, 6, -38)], [(-5, 4, -30), (5, 3, -40), (6, 3, -49)]):
        base = V(hat.on(-64, 1.1, 0))
        rope(h, [(*(base + V(q) * 1.05), r) for q, r in zip(pts, (4.2, 3.6, 3, 1.5))], "f07c6c", n=5, axis=(0, 1, 0))
    for a, long in ((68, 3), (84, 5), (100, 4), (-98, 4), (-116, 3)):       # strings of pearls hang from the brim, clear of her face
        x, d, y = hat.rim(a, .97)
        dangle(h, [(x, d, y + 2)] + [(x, d, y + 11 + 9 * j) for j in range(long)], drop="3cc4b4" if long > 3 else None)

    arm = Limb(k, wide=0, long=.97)
    arms = []
    for s, side in SIDES:
        m = arm.mesh(s, side, b)
        arm.fore(m, s, "long", cap="8ca49c")
        arm.bell(m, s, "sleeve", mouth=.92, lining="14405a", trim="a8ecd8")
        arm.grip(m, .84) if s < 0 else arm.open(m, s, .95)
        arms.append(m)
    return finish(k, [b, h, *arms, *legs(k, b, wide=.84, thigh=.66, notch=(2, 2, -2), edge="8a5a2c", under="1c1828", plain=True), fork(arms[0])], (378, 14, 17, 428, .08, 472, .06))


def shell(m, x, d, y, r, inks=("ffd8b8", "f4a888", "ffeeda")):
    """A scallop, fan upwards, on the front of the belt."""
    hub = m.at(x, d - 2, y + r * .75)
    arc = [(-100, .74), (-72, .98), (-44, 1.06), (-15, 1.12), (15, 1.12), (44, 1.06), (72, .98), (100, .74)]
    top = [m.at(x + r * k * sin(radians(a)), d - (3.4 if i % 2 else 1), y + r * .35 - r * k * cos(radians(a))) for i, (a, k) in enumerate(arc)]
    low = [m.at(x + r * k * sin(radians(a)), d + 5, y + r * .35 - r * k * cos(radians(a))) for a, k in arc]
    start = len(m.polys)
    for i in range(len(arc) - 1):
        m.facet((hub, top[i + 1], top[i]), inks[i % 2])
        m.facet((top[i], top[i + 1], low[i + 1], low[i]), inks[1])
    m.outward(start)
    m.box(x, d - 1, y + r * .82, r * .42, 3, 2.6, inks[2])


def fork(hand):
    """A silver tuning fork on driftwood. Struck on a rock, it gives her the depth."""
    t = Staff("tuning_fork", hand, lean=11)
    m = t.m
    t.shaft([(t.foot, 5), (-150, 6.6, 3), (-104, 6, -2), (-50, 7, 1), (-22, 7, 0), (22, 7, 0), (64, 6.4, -2), (104, 7, 1), (124, 6, 0)])
    for h in (-28, -23, 23, 28, 33):
        t.ring(h, h + 4.4, 9, "d8b880")
    dangle(m, [t.at(27, 9, -4), t.at(16, 14, -6), t.at(6, 16, -6), t.at(-4, 17, -6)], drop="3cc4b4")
    t.ring(112, 126, 9.4, "8ea2b4"), t.ring(126, 131, 11, "dce8ee")
    curve = [(128, 0), (138, 3), (147, 12), (156, 19.5), (168, 22), (196, 22), (222, 21)]
    for s in (1, -1):
        first = len(m.verts)
        rows = [(*t.at(h, s * o), 5.4, 6.2) for h, o in curve]
        start = m.limb(rows, n=6)
        paper(m, start, first, 6, "iron", [i / (len(rows) - 1) for i in range(len(rows))], 2)
        t.ring(222, 228, 7.4, "dce8ee", n=6, o=(s * 21, 0))
    t.gem(178, 11, 15, ("3cc4b4", "a4f4dc", "2a9c94", "dcfff4"))
    t.gem(178, 3.4, 26, ("f4f0e4", "dce8ee"))
    return m


# ---------------------------------------------------------------- Io, steward of the little moon

def star(m, x, d, y, r, inks=("ffd46a", "fff0b0"), thick=3):
    """A five-pointed star, ridged on both sides."""
    front, back = m.at(x, d - thick, y), m.at(x, d + thick, y)
    rim = [m.at(x + r * k * sin(tau * i / 10), d, y - r * k * cos(tau * i / 10)) for i, k in enumerate((1, .46) * 5)]
    for i in range(10):
        j = (i + 1) % 10
        m.facet((front, rim[j], rim[i]), inks[i % 2])
        m.facet((back, rim[i], rim[j]), inks[1 - i % 2])


def crescent(m, x, d, y, r, inks=("ffd46a", "fff0b0", "d8982e"), thick=4, open_=40, n=10):
    """A moon with its horns to the character's left."""
    rings = []
    for i in range(n + 1):
        t = i / n
        a = radians(open_ + (360 - 2 * open_) * t)
        w = r * (.05 + .30 * sin(pi * t) ** .8)
        e = thick * (.25 + .75 * sin(pi * t))
        c = (x + (r - w * .9) * cos(a), y - (r - w * .9) * sin(a))
        rings.append([m.xyz(c[0] + q * cos(a), d + z, c[1] - q * sin(a)) for q, z in ((-w, 0), (0, -e), (w, 0), (0, e))])
    start = m.rings3(rings, inks[0])
    for j in range(n):
        for i in range(4):
            m.inks[start + j * 4 + i] = inks[(1, 0, 2, 2)[i]]


def nix():
    k = "wizard_nix"
    p = patterns[k]
    hem = 522
    G = robe(312, 404, hem - 9, chest=.93, middle=.94, flare=1.12, deep=1.04)
    b = trunk(k, hem)
    neck(b, 262, 322, 16.5)
    gown(b, G, "gown", "341a4a", "trim", high=9, n=24, pleat=(424, 7))
    wide = [*G, (hem + 16, 92, 76, 76)]
    tier(b, wide, hem - 26, hem + 9, "second", n=24, points=12, tooth=6, sharp=.7, lift=(-6, -3), cap="a04c84", passes=4)
    belt(b, G, 393, 412, wide=1, out=4.2)
    d = -on_loft(G, .9, 0, 402, False)
    star(b, 0, d - 8, 402, 12)
    # A short cape of night over her shoulders, closed with the moon.
    mantle(b, [(298, 26, 26, 28), (293, 34, 34, 34), (300, 43, 41, 41), (314, 58, 48, 48, 3, 4), (331, 69, 55, 55, 8, 14), (350, 75, 61, 62, 12, 30), (366, 78, 65, 67, 14, 48), (366.6, 74, 61, 63, 14, 48), (334, 58, 45, 45, 6, 14)],
           "mantle", [0, .07, .2, .4, .62, .82, 1, None, None], n=24, points=12, tooth=6, cap="b0588c", passes=1, tints=("ffffff", "ece4f4"))
    crescent(b, -2, -58, 330, 13, thick=4)
    star(b, 5.4, -61, 330, 5.4, thick=2)

    rows = [(184, 45, 50, 46, 0), (204, 51, 56.5, 49, 0), (226, 55.5, 60, 50, 0), (246, 56.5, 60.5, 49, 0), (260, 55, 60, 45, 3), (272.5, 50, 58.5, 36, 7), (283, 40, 56, 23, 10), (291.5, 25.5, 52.5, 6, 12), (297, 10.5, 47.5, -12, 12)]
    h = head(k, b, rows, [(254, 2, .4), (260, 3.2, 3.6), (265.4, 4.4, 7.4), (268.6, 4.2, 4.4), (271, 2.8, .2)], (59, 2, 251, .88, .4),
             ([(37, 232.4), (31, 227.4), (24, 226.4), (16, 228.6), (10.6, 232)], [(36.6, 233.4), (31, 230), (24, 229.6), (16.4, 231.8), (11, 234)]))
    hair = Hair(h, [(186, 47, 50, 48), (198, 55, 58, 58), (212, 60, 64, 63), (230, 62, 65.5, 66), (248, 60, 63, 65), (264, 56, 59, 60), (280, 47, 53, 49)], INKS[k]["dark"])
    side = [(9, 225), (18, 223), (28, 226), (38, 225), (47, 236), (54, 262), (61, 274), (69, 256), (78, 236), (90, 232), (102, 238), (112, 262), (126, 274), (142, 268), (160, 277)]
    hair.shell([(-180, 272)] + [(-a, y) for a, y in side[::-1]] + [(0, 223)] + side + [(180, 272)], ridge=2.4, levels=(0, .2, .45, .7, 1))
    dark = "9484ac"
    # A straight fringe, cut by herself, and two long plaits.
    for i, a in enumerate((-36, -19, -2, 15, 32)):
        strand(h, [hair.at(a * .8, 194, -4), hair.at(a, 207, 3), hair.at(a + 1.5, 218, 5), hair.at(a + (4 if i % 2 else -2), 229 + (i % 2) * 3, 3)], 11.4, 6, at=i * .23, dark=dark, steps=4)
    for s, _ in SIDES:
        strand(h, [hair.at(s * 45, 195, -4), hair.at(s * 52, 216, 4), hair.at(s * 57, 244, 5), hair.at(s * 55, 281, 2)], 12, 7, at=.4 + s * .2, dark=dark)
        for i, (a, a1) in enumerate(((78, 88), (110, 104), (146, 122))):
            strand(h, [hair.at(s * a, 196, -4), hair.at(s * a, 222, 3), hair.at(s * a1, 248, 5), hair.at(s * 92, 276, -1)], 17, 7, at=i * .3 + s * .1, dark=dark)
        path = [(s * 56, 6, 266), (s * 63, -8, 286), (s * 62, -32, 308), (s * 55, -52, 334), (s * 47, -62, 364), (s * 44, -66, 394), (s * 45, -67, 418)]
        plait(h, path, 13.5, dark=dark, turns=8, tie="ffd46a")
        star(h, s * 45, -76, 414, 6.4, thick=2)

    # The hat was a long one, until the moon asked to borrow its shape.
    brim = lambda a: (50 + 4 * sin(radians(a * 2)), 3 + 7 * cos(radians(a * 3)) - 6 * abs(sin(radians(a))))
    hat = Hat(h, (0, 4, 207, 60, 66, 7), brim, [(16, 60, 0, 0), (28, 54, 0, 1), (42, 52, 1, 2), (60, 42, 4, 3), (78, 33, 11, 3), (94, 25.5, 23, 2), (104, 19.5, 39, 0), (105, 14.5, 55, -3), (97, 10.5, 69, -6), (84, 7, 76, -8), (71, 4, 75, -10), (62, 0, 69, -11)], under="4a3a5c")
    serpent(hat, 330, -44, .2, .7, r=4.1)
    q = hat.tip
    x, d, y = q.x, q.y, p.sole - q.z
    rope(h, [(x, d, y - 2, .9), (x, d, y + 12, .9)], GOLD_DARK, n=4, axis=(0, 1, 0))
    star(h, x, d, y + 20, 10)
    for a, r in ((-36, 10), (30, 7)):
        x, d, y = hat.on(a, 1.5, 4)
        star(h, x, d, y, r)

    arm = Limb(k, wide=-2, long=.90, thick=.94)
    arms = []
    for s, side in SIDES:
        m = arm.mesh(s, side, b)
        arm.fore(m, s, "long", cap="8c5474")
        arm.bell(m, s, "sleeve", mouth=1.0, lining="4a2c7c", trim="ffd98c")
        arm.grip(m, .78) if s < 0 else arm.open(m, s, .9)
        arms.append(m)
    return finish(k, [b, h, *arms, *legs(k, b, wide=.90, thigh=.68, edge="b07aa0", under="2c1830", boot=84), lamp(arms[0])], (366, 9, 16, 404, .08, 446, .05))


def lamp(hand):
    """A crook with the little moon hung in it. She takes it in when it rains."""
    t = Staff("dream_lamp", hand, lean=9)
    m = t.m
    t.shaft([(t.foot, 4.6), (-120, 6, 1), (-70, 6.4, -1), (-22, 6.6, 0), (22, 6.6, 0), (80, 6.2, 0), (136, 5.6, 0)])
    t.ring(t.foot, t.foot + 12, 6.4), t.ring(-27, -21, 8.6), t.ring(21, 27, 8.6), t.ring(94, 100, 8.4)
    crook = smooth_path([(134, 0), (160, -2), (184, 5), (196, 22), (190, 40), (174, 47), (163, 42)], 3)
    first = len(m.verts)
    start = m.limb([(*t.at(h, o), 5.6 - 3 * i / len(crook), 5.6 - 3 * i / len(crook)) for i, (h, o) in enumerate(crook)], n=8)
    paper(m, start, first, 8, "wood", [abs((i / 6) % 2 - 1) for i in range(len(crook))], 2)
    bead(m, *t.at(161, 41), 4.4, GOLD, n=6)
    x, d, y = t.at(158, 41)
    rope(m, [(x, d, y, 1.1), (x, d, y + 13, 1.1)], GOLD_DARK, n=4, axis=(0, 1, 0))
    crescent(m, x + 1, d, y + 34, 23, thick=6.5, open_=38, n=12)
    star(m, x + 7, d, y + 34, 9, inks=("fff0b0", "ffffe0"), thick=4)
    for a in (0, 1, 2):
        star(m, x - 13 + a * 13, d - 2 + a * 2, y + 66 + (a % 2) * 9, 4.6, thick=1.6)
        rope(m, [(x - 13 + a * 13, d - 2 + a * 2, y + 52 - abs(a - 1) * 4, .7), (x - 13 + a * 13, d - 2 + a * 2, y + 63 + (a % 2) * 9, .7)], GOLD_DARK, n=4, axis=(0, 1, 0))
    return m


# ---------------------------------------------------------------- Docket, archivist of lost things

def tag(m, x, d, y, w, h, turn=0, ink="f4e6c4", seal="c8402c"):
    """A paper label on a string, hanging against whatever is behind it."""
    c, s = cos(turn), sin(turn)
    ring = lambda k, e: [m.xyz(x + a * k * c - e * s, d + a * k * s + e * c, y + b * k) for a, b in ((-w * .5, 0), (w * .5, 0), (w, h * .2), (w, h), (-w, h), (-w, h * .2))]
    m.rings3([ring(1, 1.2), ring(1, -1.2)], ink)
    m.rings3([[m.xyz(x + a * c + e * s, d + a * s - e * c, y + b) for a, b in ((-w * .55, h * .5), (w * .55, h * .5), (w * .55, h * .62), (-w * .55, h * .62))] for e in (1, 1.9)], "8a6a4c")
    if seal:
        m.rings3([[m.xyz(x + (2.6 * k * cos(tau * i / 6)) * c + e * s, d + (2.6 * k * cos(tau * i / 6)) * s - e * c, y + h * .82 + 2.6 * k * sin(tau * i / 6)) for i in range(6)] for e, k in ((1, 1), (2.4, .7))], seal)
    rope(m, [(x, d, y + 2, .8), (x, d + 1.5, y - 8, .8)], "d8c49a", n=4, axis=(0, 1, 0))


def orrin():
    k = "wizard_orrin"
    p = patterns[k]
    hem = 552
    G = [(320, 23, 22, 25), (329, 38, 29, 32), (340, 50, 36, 37), (356, 52.5, 42, 38.5), (376, 52, 45, 38), (400, 49.5, 45.5, 37), (424, 46.5, 43.5, 35), (446, 45, 42, 34), (468, 47, 44, 37), (492, 51, 48, 42), (518, 56, 52.5, 48), (542, 60, 56, 53)]
    b = trunk(k, hem)
    neck(b, 274, 334, 17.5)
    gown(b, G, "gown", "4a2014", "trim", high=9, n=20, pleat=(470, 4))
    for y in (370, 388, 406, 424):
        bead(b, 0, -on_loft(G, .9, 0, y, False) - 1.5, y, 2.7, GOLD)
    belt(b, G, 436, 456, wide=12, out=3)
    long = [*G, (590, 73, 66, 66), (626, 79, 71, 74)]
    front = lambda y: 24 + 4 * sin(pi * max(0, min(1, (y - 334) / 112))) if y < 446 else 24 + 22 * ((y - 446) / 180)
    coat(b, long, 333, 626, front, lift=5.6, lining="123c46", trim="e0a848", cols=17, levels=11, sway=8, back_rise=10)
    for s, _ in SIDES:      # broad lapels
        panel(b, G, [[(s * a, y) for a, y in line][::s] for line in (((34, 336), (24, 334)), ((37, 352), (21, 356)), ((36, 372), (20, 384)), ((28, 396), (22, 410)))], "coat", box=(.1, .1, .5, .5), lift=9.6, thick=3, edge="e0a848")
        for i, (a, y) in enumerate(((44, 470), (62, 482))):      # everything he has not yet found an owner for
            x, d, yy = on_rows(long, s * a, y, 12)
            tag(b, x, d, yy, 7, 24 + i * 5, turn=radians(s * a) * .8, ink=("f4e6c4", "e8d0a0")[i], seal=("c8402c", "2f8c9c")[i])
    cowl(b, 281, k=.86, wide=.9, high=.7, front=20, back=6, key="mantle", cap="8a5c1c")
    # A quiver of scrolls behind the right shoulder.
    over = [(y, w + 6, f + 6, bb + 6) for y, w, f, bb in long]
    sash(b, over, [(-37, 336), (-31, 352), (-21, 374), (-9, 396), (5, 418), (19, 440), (34, 464)], [(-37, 336), (-30, 356), (-15, 384), (2, 412), (20, 440), (35, 464)], half=5, lift=2.4, key="strap")
    axis = lambda t, r: (22 - 58 * t, 64 + 3 * t, 448 - 128 * t, r, r)
    first = len(b.verts)
    start = b.limb([axis(t, r) for t, r in ((0, 9), (.02, 13), (.06, 14.4), (.5, 15.4), (.9, 16.4), (.93, 17.8), (1, 17.8), (1.005, 14))], n=10, cap="3a1e12")
    paper(b, start, first, 10, "third", [0, .04, .1, .5, .86, .9, 1, 1], 2)
    for t in (.12, .48, .84):
        b.limb([axis(t, 15), axis(t + .004, 18), axis(t + .05, 18), axis(t + .054, 15)], n=10, ink=GOLD_DARK)
    for i, (dx, dd, more) in enumerate(((-6, -4, .22), (6, -3, .16), (0, 6, .29))):
        rows = []
        for t, r in ((.8, 6), (1 + more, 6.4), (1 + more, 3), (.98 + more, 2)):
            x, d, y, *_ = axis(t, r)
            rows.append((x + dx, d + dd, y, r, r))
        start = b.limb(rows, n=8, ink=("f4e6c4", "e8d4a8", "fbf0d4")[i], cap="8a6a4c")

    rows = [(184, 41.5, 50, 47, 0), (204, 47.5, 56, 50, 0), (226, 50.5, 59, 51, 0), (246, 51, 59, 50, 0), (262, 49.5, 58.5, 46, 2), (278, 45, 57.5, 37, 6), (292, 36.5, 56, 24, 9), (303, 23.5, 53, 7, 11), (311, 10, 48, -12, 11)]
    h = head(k, b, rows, [(252, 3, .5), (260, 4.4, 6), (268, 6.6, 12.6), (275, 7.6, 13), (280.6, 5.6, .4)], (54.5, 3, 251, 1.06, .5),
             ([(37.4, 231.4), (31, 225.8), (23.4, 224.6), (15, 226), (9, 228.6)], [(37, 233), (31, 228.8), (23.4, 228), (15.4, 229.6), (9.4, 231.6)]))
    hair = Hair(h, [(186, 43, 51, 49), (198, 50.5, 57.5, 56), (214, 53, 61, 60), (232, 53.5, 62, 61), (250, 52, 60, 59), (268, 47, 56, 53), (282, 40, 51, 43)], INKS[k]["dark"])
    side = [(12, 210), (26, 211), (40, 216), (52, 226), (61, 244), (68, 258), (75, 248), (83, 232), (95, 231), (104, 240), (112, 264), (126, 273), (144, 276), (162, 274)]
    hair.shell([(-180, 276)] + [(-a, y) for a, y in side[::-1]] + [(0, 209)] + side + [(180, 276)], ridge=1.6, levels=(0, .2, .45, .7, 1))
    for s, _ in SIDES:      # grey has come in at the temples
        for i, (a, y0, y1, w) in enumerate(((62, 214, 258, 9), (71, 212, 246, 8))):
            strand(h, [hair.at(s * a, y0 - 10, -3), hair.at(s * a, y0 + 8, 2), hair.at(s * a, (y0 + y1) / 2 + 6, 2.4), hair.at(s * a, y1, 1)], w, 4, at=.2, dark="b8b0b0", steps=4)
        for i, (a, y1) in enumerate(((104, 262), (126, 275), (150, 278))):
            strand(h, [hair.at(s * a, 200, -4), hair.at(s * a, 224, 1.5), hair.at(s * a, 250, 3), hair.at(s * (a + 4), y1, 1)], 17, 5, at=i * .3, dark="8c7c80", steps=4)
        # round reading glasses, a size too large
        first = len(h.verts)
        hoop(h, s * 22.8, -64.6, 250, 17.4, 1.7, "f2bd4c", n=16)
        for q in h.verts[first:]:
            q.y += (s * q.x - 22.8) * .15
        h.limb([(s * 39.4, -62, 246, 1.5, 1.5), (s * 47, -52, 244.5, 1.5, 1.5), (s * 55.6, 0, 240, 1.5, 1.5), (s * 54.6, 14, 247, 1.3, 1.3)], n=4, ink="d8982e")
        # and the cord that has saved them a hundred times
        rope(h, [(s * 54, 10, 247, .9), (s * 56, 0, 270, .9), (s * 49, -14, 292, .9), (s * 42, -24, 308, .9)], "d8982e", n=4, axis=(0, 1, 0))
    h.limb([(-6, -66.4, 248.6, 1.6, 1.6), (0, -67.4, 246, 1.7, 1.7), (6, -66.4, 248.6, 1.6, 1.6)], n=5, ink="f2bd4c")

    # A tall hat of many folds. Each one holds a pencil, or did.
    hat = Hat(h, (0, 4, 207, 57, 64, 6), lambda a: (35 + 3 * cos(radians(a * 2)), 5 + 4 * cos(radians(2 * a + 60))),
              [(18, 57, 0, 0), (33, 50, 0, 1), (37, 53, 0, 1), (55, 44, 1, 2), (59, 47, 1, 2), (77, 37.5, 4, 4), (81, 40, 4, 4), (98, 30, 9, 8), (102, 32, 10, 9), (117, 21, 18, 14), (128, 12, 28, 19), (133, 0, 39, 23)], under="2a3c40")
    serpent(hat, -330, 40, .15, .6, r=4.3)
    root = V(hat.on(-58, .8, 2))
    quill(h, root, root + V((-26, 30, -92)), 13, "second", side=(.6, .7, 0), curve=(-10, 4, 0), back="c8a878")
    x, d, y = hat.on(96, 1.2, 3)
    tag(h, x + 2, d, y + 6, 8, 27, turn=pi / 2, seal="2f8c9c")

    arm = Limb(k, wide=0, long=1.04, thick=.97)
    arms = []
    for s, side in SIDES:
        m = arm.mesh(s, side, b)
        arm.puff(m, s, big=.94, trim=None, cap="0e3640")
        arm.fore(m, s, "sleeve", cap="0e3640", slim=1.08)
        arm.cuff(m, s, 418, 446, 16, "coat", flare=1.12, cap="0e3640")
        arm.cuff(m, s, 416, 420, 16.8, "trim", cap="0e3640")
        arm.cuff(m, s, 445, 451, 13.6, "long", flare=1.04, cap="8c7c60")
        if s < 0:
            start = len(m.polys)
            fist(m, s, 78.5, -9.5, arm.y(452), .94)
            m.tiles[start:] = ["plain"] * (len(m.polys) - start)
        else:
            arm.open(m, s, .98)
        arms.append(m)
    return finish(k, [b, h, *arms, *legs(k, b, wide=.94, thigh=.66, edge="8a5a2c", under="1c1218", boot=96), folio(arms[0])])


def folio(hand):
    """A case for loose leaves, carried by its handle. The papers have opinions of their own."""
    m = Worn(hand.k, "folio", hand.palm, hand)
    c = hand.palm
    x, d, y = c.x, c.y, m.p.sole - c.z
    rope(m, [(x, d + e, y + v, 3.2) for e, v in ((-19, 14), (-17, 3), (-9, 0), (9, 0), (17, 3), (19, 14))], "5a2c18", n=6, axis=(1, 0, 0))
    y += 49
    for i, (e, tall, lean, w) in enumerate(((-24, 12, -3, 13), (-3, 17, 2, 15), (21, 10, 5, 12))):       # loose leaves, over the top edge
        q = [m.at(x + (i - 1) * 3 + a, d + e + b * w + lean * (v > 0), y - 34 - v) for v in (-8, tall) for a, b in ((-.6, -1), (.6, -1), (.6, 1), (-.6, 1))]
        for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6)):
            m.facet([q[j] for j in f], ("fbf0d4", "ecdcb4", "f4e6c4")[i])
        for f in ((1, 2, 6, 5), (3, 0, 4, 7)):
            m.facet([q[j] for j in f], uv=[island_uv(m.k, "second", *p) for p in ((0, 1), (.4, 1), (.4, .3), (0, .3))])
    w, t, v = 11, 46, 35
    corner = lambda k, e: [m.at(x + s * w * k, d + e, y + u * v * k) for s, u in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    rings = [corner(.86, -t), corner(1, -t + 3), corner(1, t - 3), corner(.86, t)]
    start = len(m.polys)
    m.facet(rings[0], "6a2c1c"), m.facet(rings[3][::-1], "6a2c1c")
    for a, b_, e0, e1 in ((rings[0], rings[1], 0, .04), (rings[1], rings[2], .04, .96), (rings[2], rings[3], .96, 1)):
        for i in range(4):
            j = (i + 1) % 4
            broad = i % 2
            uv = [island_uv(m.k, "third", e, f) for e, f in ((e0, 0), (e0, 1), (e1, 1), (e1, 0))] if broad else None
            m.facet((a[i], a[j], b_[j], b_[i]), "ffffff" if broad else "7a3422", uv)
    m.outward(start)
    for s in (-1, 1):
        for e in (-1, 1):
            for u in (-1, 1):
                m.box(x + s * 9.6, d + e * 41, y + u * 30.5, 2.6, 6, 6, GOLD)
        m.box(x + s * 11.6, d, y - 2, 1.4, 11, 11, "d8982e")
        m.box(x + s * 13.2, d, y - 2, .8, 6.4, 6.4, "6a2c1c")
        m.box(x + s * 14, d, y + 1, .6, 1.6, 3.4, LIGHT)
    streamer(m, [(x + 3, d - 20, y + 28), (x + 4, d - 23, y + 40), (x + 3, d - 22, y + 56)], (3.4, 4), "mantle", "8a5c1c", side=(0, 1, 0), thick=1.4, steps=2, notch=4)
    return m


# ---------------------------------------------------------------- Noon, first light of the Order

def solenne():
    k = "wizard_solenne"
    p = patterns[k]
    hem = 706
    G = robe(320, 446, hem - 12, chest=1.02, middle=1.0, flare=1.02, deep=1.0)
    b = trunk(k, hem)
    neck(b, 274, 334, 17.5)
    gown(b, G, "gown", "141a40", "trim", high=13, n=24, pleat=(480, 7))
    # A cloak of the hour before dawn hangs from the shoulders, open in front.
    cloak = [(y, w + 5, f + 5, bb + 9) for y, w, f, bb in G]
    coat(b, cloak, 336, hem - 26, lambda y: 58 + 14 * max(0, (y - 446) / 240), lift=3, lining="e8b84c", trim="ffd060", cols=15, levels=11, sway=9, back_rise=14)
    # The stole: two long panels with the hours of the day worked down them.
    for s, _ in SIDES:
        grid = [[(s * a, y) for a in line][::s] for y, line in ((352, (13, 20, 27)), (382, (11, 18.5, 26)), (414, (10, 18, 26)), (446, (10, 19, 28)), (482, (9.5, 18, 26.5)), (520, (9, 17, 25)), (560, (8.6, 16, 23.6)), (600, (8.4, 15.6, 22.8)), (636, (8.2, 15.2, 22.4)))]
        panel(b, G, grid, "second", box=(0, 0, .5, 1) if s < 0 else (.5, 0, 1, 1), lift=3, thick=3.4, edge="c88c2c")
        for i, a in enumerate((9.4, 15.2, 21)):       # tassels
            x, d, y = on_rows(G, s * a, 638, 3)
            b.limb([(x, d, y - 1, 1.6, 1.6), (x, d, y + 3, 2.8, 2.8), (x, d - .5, y + 15, 2.2, 2.2), (x, d - .5, y + 17, .8, .8)], n=5, ink=(GOLD, LIGHT, GOLD)[i])
    belt(b, G, 434, 458, wide=1, out=6.4)
    d = -on_loft(G, .9, 0, 446, False)
    sunburst(b, (0, d - 10, 446), (0, -1, 0), 11, 17, n=12)
    mantle(b, [(302, 28, 28, 30), (296, 37, 37, 38), (303, 48, 46, 46), (318, 63, 53, 52, 3, 3), (338, 76, 61, 59, 8, 6), (358, 84, 68, 65, 14, 11), (370, 87, 71, 68, 17, 14), (371, 83, 67, 64, 17, 14), (344, 64, 48, 47, 8, 6)],
           "mantle", [0, .05, .18, .40, .66, .9, 1, None, None], n=32, points=16, tooth=17, cap="7a4c14", tints=("ffffff", "f4ead8"))
    jewel(b, 0, -62, 336, 8.6, 11, ["6ce0ee", "38a8c8", "1c6c94", "2c8cb0", "8cf0f4", "d4ffff"], n=8, depth=8)

    rows = [(184, 42, 50, 46, 0), (204, 49, 56, 49, 0), (226, 52, 59, 50, 0), (246, 53, 59, 49, 0), (262, 52.5, 58.5, 45, 3), (277, 46.5, 57.5, 36, 7), (291, 34.5, 55.5, 23, 10), (302, 20.5, 52.5, 6, 12), (310, 8.5, 47.5, -12, 12)]
    h = head(k, b, rows, [(252, 2.6, .4), (260, 4, 5.4), (268, 6, 11.6), (273.4, 6, 8.4), (277, 4.2, .3)], (56.5, 2, 251, .98, .45),
             ([(39, 230), (32.4, 224.6), (24.6, 224), (15.6, 227.4), (9.6, 231.4)], [(38.6, 231.2), (32.4, 227.4), (24.6, 227.2), (16, 230.4), (10, 233.6)]))
    for s, _ in SIDES:
        hoop(h, s * 60, -2, 272, 8, 1.8, GOLD)
        bead(h, s * 60, -2, 282, 3, "8fe0f0", n=6)
    # White hair to the waist, parted in the middle and laid behind the ears.
    hair = Hair(h, [(186, 45, 50, 48), (198, 54, 58, 58), (212, 58, 62, 65), (232, 60, 62, 69), (256, 61, 60, 71), (284, 64, 54, 74), (314, 70, 46, 76), (346, 74, 40, 77), (390, 72, 36, 80), (440, 62, 32, 80)], INKS[k]["dark"])
    side = [(9, 208), (20, 213), (32, 221), (44, 231), (55, 240), (65, 243), (75, 238), (86, 234), (96, 238), (104, 296), (111, 384), (121, 410), (132, 398), (145, 424), (158, 410), (169, 432)]
    hair.shell([(-180, 420)] + [(-a, y) for a, y in side[::-1]] + [(0, 203)] + side + [(180, 420)], ridge=2, levels=(0, .05, .12, .22, .36, .52, .68, .84, 1))
    dark = "c4c4dc"
    for s, _ in SIDES:
        for i, (a, y0, y1, w, up) in enumerate(((172, 200, 446, 21, 4), (146, 200, 436, 21, 5), (122, 202, 420, 20, 5), (104, 206, 396, 17, 5))):
            q = y1 - y0
            strand(h, [hair.at(s * a, y0, -5), hair.at(s * (a - 4), y0 + q * .25, up), hair.at(s * (a + 3), y0 + q * .5, up + 2), hair.at(s * (a - 4), y0 + q * .76, up + 2), hair.at(s * (a + 2), y1, up)], w, 7, at=i * .27 + s * .12, dark=dark, steps=7)
        strand(h, [hair.at(s * 6, 192, -4), hair.at(s * 24, 204, 3), hair.at(s * 50, 222, 5), hair.at(s * 84, 238, 5), hair.at(s * 104, 268, 3)], 14, 7, at=.3, dark=dark, steps=6)
        strand(h, [hair.at(s * 30, 193, -4), hair.at(s * 52, 206, 3), hair.at(s * 80, 222, 5), hair.at(s * 104, 246, 6), hair.at(s * 112, 300, 4)], 15, 7, at=.6, dark=dark, steps=6)
        # two bound falls lie over the collar in front of the shoulders
        front = [(s * 56, -8, 232), (s * 63, -12, 262), (s * 66, -34, 300), (s * 60, -60, 334), (s * 53, -75, 372), (s * 50, -76, 408), (s * 49, -72, 440)]
        strand(h, front, 17, 9, at=.8, dark=dark, steps=9, out=(0, 30, 330))
        strand(h, [(x + s * 7, d + 4, y) for x, d, y in front[:-1]], 12, 8, at=.35, dark=dark, steps=8, out=(0, 30, 330))
        i, y = 3, 350
        t = (y - front[i][2]) / (front[i + 1][2] - front[i][2])
        x, d, _y = V(front[i]).lerp(V(front[i + 1]), t)
        h.limb([(x + s * 2, d - 1, y + v, r * f, r * f * .8) for r in (15,) for v, f in ((-6, .8), (-5, 1), (4, 1), (5, .8))], n=8, ink=GOLD)

    # The tallest hat in the Order, and behind it the hour it is named for.
    hat = Hat(h, (0, 4, 206, 59, 66, 6), lambda a: (54 + 5 * cos(radians(a * 2)), 7 - 3 * cos(radians(a * 2))),
              [(17, 59, 0, 0), (31, 52, 0, 1), (50, 46.5, 0, 2), (72, 39, 0, 4), (96, 31, 0, 7), (118, 23.5, 2, 12), (136, 16, 5, 19), (148, 9.5, 9, 28), (153, 0, 14, 40)], under="24264c")
    serpent(hat, 330, -42, .15, .55, r=4.8)
    c = V(hat.centre) + V((0, 52, 60))
    halo = lambda a, r, e=0: (c.x + r * sin(a), c.y + e, p.sole - c.z - r * cos(a))
    rope(h, [(*halo(tau * i / 24, 56), 3, 3) for i in range(25)], lambda i, j: (GOLD, LIGHT, GOLD, GOLD_DARK, GOLD_DARK, "d8982e")[i], n=6, axis=(0, 1, 0))
    for i in range(12):
        a = tau * (i + .5) / 12
        if abs(a - pi) < 1.0:
            continue        # none point down into the brim
        leaf(h, halo(a, 58), halo(a, 82 if i % 2 else 74), 6, GOLD, up=(0, -1, 0), light=LIGHT, lift=3)
    x, d, y = hat.on(0, 1.6, 4)
    sunburst(h, (x, d, y), (0, -1, .25), 7.4, 13, n=10)

    arm = Limb(k, wide=2, long=1.05)
    arms = []
    for s, side in SIDES:
        m = arm.mesh(s, side, b)
        arm.fore(m, s, "long", cap="a08c5c")
        arm.bell(m, s, "sleeve", mouth=1.1, lining="e8b84c", trim="ffd060")
        arm.cuff(m, s, 440, 452, 11.4, "iron", cap="7a4c14")
        arm.grip(m, .88) if s < 0 else arm.open(m, s, .98)
        arms.append(m)
    return finish(k, [b, h, *arms, *legs(k, b, wide=.84, thigh=.62, notch=(2, 2, -2), edge="b07820", under="12142c", plain=True), meridian(arms[0])], (384, 14, 17, 446, .08, 496, .04))


def sunburst(m, centre, facing, r, long, n=10, inks=(GOLD, LIGHT)):
    """A gold disc with rays."""
    c = m.xyz(*centre)
    out = V(facing).normalized()
    side = out.cross(V((0, 0, 1))).normalized()
    high = side.cross(out)
    sheet = lambda q: (q.x, q.y, m.p.sole - q.z)
    for i in range(n):
        a = tau * i / n
        ray = side * cos(a) + high * sin(a)
        leaf(m, sheet(c + ray * r * .8), sheet(c + ray * (long if i % 2 else long * 1.25)), r * .3, inks[0], up=out, light=inks[1], lift=1.6)
    m.rings3([[c + out * h + (side * cos(tau * i / 8) + high * sin(tau * i / 8)) * (r * k) for i in range(8)] for h, k in ((-2, 1), (2, 1), (4, .72), (5, .3))], inks[0], cap=inks[1])


def meridian(hand):
    """A staff with the rings of the year at its head and the sun hung in the middle of them."""
    t = Staff("meridian", hand, lean=13)
    m = t.m
    t.shaft([(t.foot + 10, 5), (-140, 6.6), (-24, 7.2), (24, 7.2), (120, 6.6), (188, 5.6)])
    t.ring(t.foot, t.foot + 18, 7.4), t.ring(-29, -21, 9.6), t.ring(21, 29, 9.6), t.ring(96, 100, 8.6), t.ring(104, 108, 8.6), t.ring(180, 190, 9)
    c = V(t.at(226))
    hoops = ((38, (1, 0, 0), (0, 0, 1), GOLD), (32, (.35, .94, 0), (0, 0, 1), "d8982e"), (36, (.94, -.2, .28), (0, 1, 0), LIGHT))
    for r, u, v, ink in hoops:
        u, v = V(u).normalized(), V(v)
        v = (v - u * u.dot(v)).normalized()
        rope(m, [(*(c + (u * sin(tau * i / 16) + v * cos(tau * i / 16)) * r), 2.4, 2.4) for i in range(17)], ink, n=5, axis=tuple(u.cross(v)))
    sunburst(m, c, (0, -1, 0), 11, 18, n=12)
    sunburst(m, c + V((0, 1, 0)), (0, 1, 0), 11, 18, n=12)
    for i, a in enumerate((0, 90, 180, 270)):
        q = c + V((sin(radians(a)), 0, -cos(radians(a)))) * 38
        bead(m, *q, 4, "8fe0f0", n=6)
    leaf(m, c + V((0, 0, -42)), c + V((0, 0, -62)), 4.6, GOLD, light=LIGHT, lift=3)
    for s, _ in SIDES:      # two ribbons of dawn
        streamer(m, [t.at(184, s * 7), V(t.at(168)) + V((s * 11, 5, 0)), V(t.at(146)) + V((s * 8, 9, 0)), V(t.at(120)) + V((s * 15, 13, 0))], (4.6, 6.4), "second", "c88c2c", side=(1, 0, 0), thick=1.8, steps=3, notch=6)
    return m


CAST = dict(briar=briar, flint=flint, kite=kite, maris=maris, nix=nix, orrin=orrin, solenne=solenne)


def build(key):
    return CAST[key]()
