"""Hand-painted garments, for characters that are not projected from a drawing.

Each garment owns an island of the atlas: u runs around the body with the
front at .5, v runs down the cloth. Paint is posterised into a few tones with
hard pixel edges, the way Pip's scales are.
"""
W, H = 512, 640

# x, y, width, height in the atlas
ISLANDS = {
    "player": dict(
        tunic=(0, 130, 256, 140), scarf=(0, 272, 256, 84), sleeve=(258, 130, 124, 66), bracer=(386, 130, 124, 66),
        hair=(258, 198, 96, 130), sweep=(322, 330, 40, 76), knot=(366, 330, 84, 32),
        trousers=(358, 198, 152, 76), boot=(0, 358, 200, 96), cuff=(358, 276, 152, 26),
        shirt=(358, 304, 152, 24), tail=(204, 358, 44, 110), pouch=(258, 330, 60, 54), belt=(0, 456, 200, 22), trim=(0, 480, 200, 14)),
    "innkeeper": dict(
        torso=(0, 130, 384, 140), arm=(386, 130, 126, 84), bracer=(386, 216, 126, 60), strap=(386, 278, 24, 90), towel=(412, 278, 60, 72),
        apron=(0, 272, 200, 124), trousers=(202, 272, 180, 88), boot=(0, 398, 188, 84), hair=(190, 398, 190, 72), cuff=(192, 472, 190, 28),
        beard=(0, 484, 190, 84), belt=(0, 570, 240, 22)),
    "merchant": dict(
        bodice=(0, 130, 252, 100), hair=(254, 130, 110, 100), veil=(412, 130, 98, 128), skirt=(0, 232, 340, 96), sleeve=(344, 262, 110, 110),
        turban=(0, 330, 340, 84), boot=(0, 416, 180, 72), trousers=(182, 416, 132, 110), cuff=(0, 490, 180, 26), belt=(0, 518, 180, 24)),
}
BARE = {"torso", "arm"}      # skin: its pigment must match the plain facets, so it is never graded


def island_uv(name, key, u, v):
    x, y, w, h = ISLANDS[name][key]
    # Two pixels in from the border, where the smaller mip levels stay clean.
    return (x + 2 + (w - 4) * max(0, min(1, u))) / W, 1 - (y + 2 + (h - 4) * max(0, min(1, v))) / H


class Cloth:
    """Brightness map of one island, turned into flat tones at the end."""

    def __init__(self, w, h, seed):
        import numpy as np
        self.np = np
        self.w, self.h = w, h
        self.rng = np.random.default_rng(seed)
        self.v, self.u = np.mgrid[:h, :w]
        self.u = (self.u + .5) / w
        self.v = (self.v + .5) / h
        self.light = np.full((h, w), .55)
        self.dither = 0, False

    def noise(self, cols, rows, smooth=True):
        """Value noise that repeats around the body."""
        np = self.np
        g = self.rng.random((rows + 2, cols))
        x, y = self.u * cols, self.v * rows
        i, j = x.astype(int), y.astype(int)
        fx, fy = x - i, y - j
        if smooth:
            fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        else:
            fx, fy = 0, 0
        a = g[j, i % cols] * (1 - fx) + g[j, (i + 1) % cols] * fx
        b = g[j + 1, i % cols] * (1 - fx) + g[j + 1, (i + 1) % cols] * fx
        return a * (1 - fy) + b * fy - .5

    def grain(self, amount, cell=(6, 2)):
        """Dither the tone borders: a checkerboard for cloth, a comb along the strands where cell is upright."""
        self.dither = amount, cell[1] > cell[0]
        return self

    def tones(self, *inks):
        """Clean shapes in flat tones on a grid of large pixels. Darkest ink first."""
        from scipy.ndimage import median_filter
        from drawn_sheets import BLOCK as k
        np = self.np
        table = np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in inks], np.float32)
        h, w = -(-self.h // k), -(-self.w // k)
        wide = np.pad(self.light, ((0, h * k - self.h), (0, w * k - self.w)), mode="edge")
        light = wide.reshape(h, k, w, k).mean(axis=(1, 3))
        # Deeper folds than were painted, so they read from across the square.
        light = light.mean() + (light - light.mean()) * 1.45
        amount, upright = self.dither
        light = median_filter(light, (3, 1) if upright else 3, mode="nearest") * len(inks)
        y, x = np.mgrid[:h, :w]
        light += ((x if upright else x + y) % 2 - .5) * min(.4, amount * 1.6)
        flat = table[np.clip(light.astype(int), 0, len(inks) - 1)]
        return np.kron(flat, np.ones((k, k, 1)))[:self.h, :self.w]


    def smooth(self, *inks):
        """A soft ramp without pixels, for skin. Darkest ink first."""
        np = self.np
        table = np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in inks], np.float32)
        at = (np.arange(len(inks)) + .5) / len(inks)
        return np.stack([np.interp(self.light, at, table[:, k]) for k in range(3)], axis=2)


def locks(c, *inks):
    """Broad locks of hair with a band of light near the crown. Darkest ink first."""
    np, u, v = c.np, c.u, c.v
    strand = c.noise(9, 1) * .8 + c.noise(20, 2) * .45
    c.light = .44 + .62 * strand + .20 * np.exp(-((v + .16 * c.noise(9, 1) - .30) / .13) ** 2) - .12 * np.exp(-(v / .12) ** 2)
    return c.grain(.07, (2, 6)).tones(*inks)


def player_cloth(key, w, h):
    from math import tau
    c = Cloth(w, h, sum(map(ord, key)))
    np, u, v = c.np, c.u, c.v
    sin, exp = np.sin, np.exp
    bump = lambda x, at, r: exp(-((x - at) / r) ** 2)
    if key == "tunic":
        waist = .60
        chest = v < waist
        sway = .02 * sin(v * 9) + .03 * c.noise(6, 4)
        c.light += .10 * bump(v, .22, .16) - .20 * bump(v, 0, .10) - .24 * bump(v, waist, .06)
        c.light += np.where(chest, .10 * c.noise(7, 5), 0)
        # Folds fan out from the belt to the hem.
        fold = sin((u + sway) * tau * 11) * .13 + sin((u + sway) * tau * 5 + 1) * .07
        c.light += np.where(chest, fold * .35 * v / waist, fold * np.clip((v - waist) * 5, .35, 1.25))
        c.light -= .10 * bump(abs(u - .5), .25, .05) * chest
        c.grain(.10)
        px = c.tones("7a4425", "965a30", "b3713d", "c9854a", "d99a5c", "e6b074")
        # Stitched placket down the chest.
        for y in range(int(h * .2), int(h * waist) - 4, 7):
            px[y:y + 4, w // 2 - 1:w // 2 + 1] = (112, 62, 34)
        return px
    if key == "scarf":
        # The rolls are geometry. Paint adds the creases that run off them.
        sag = v + .10 * (u - .5) + .05 * sin(u * tau * 2 + .5) + .10 * c.noise(5, 2)
        c.light = .60 + .18 * c.noise(7, 5) - .10 * bump(v, 0, .08)
        for at, r, dark in ((.36, .035, .34), (.52, .02, .16), (.70, .035, .36), (.84, .02, .15), (1.02, .08, .3)):
            c.light -= dark * bump(sag, at, r) * (.55 + .9 * abs(c.noise(6, 1)) + .3)
            c.light += .14 * bump(sag, at + .06, .035)
        c.grain(.09)
        return c.tones("145c66", "1b7a80", "2a9a96", "46b5a8", "6acbb8", "92dfca")
    if key == "knot":
        tuck = v + .15 * sin(u * tau + .3)
        c.light = .60 - .32 * bump(tuck, .52, .09) + .16 * bump(tuck, .68, .13) - .19 * v
        return c.grain(.08, (3, 2)).tones("145c66", "1b7a80", "2a9a96", "46b5a8", "6acbb8")
    if key == "tail":
        c.light = .50 + .20 * sin((u + .1 * sin(v * 5)) * tau * 1.5) + .14 * c.noise(3, 7) - .18 * bump(v, 0, .12)
        c.grain(.10)
        px = c.tones("156a72", "1f8a8b", "35a89f", "54c2b0", "7ed8c1")
        # The same little gold lozenge as the clasp, woven above the two stripes.
        diamond = abs(u - .5) * 1.25 + abs(v - .65) * 3.7
        px[diamond < .48] = (20, 104, 111)
        px[(diamond < .37) & (diamond > .18)] = (247, 214, 144)
        px[diamond < .12] = (137, 225, 198)
        px[-11:-9] = px[-7:-6] = (248, 220, 156)
        return px
    if key == "sleeve":
        c.light = .5 + .20 * bump(v, .30, .22) - .22 * bump(v, 1, .14) + .12 * sin((v * 3.2 + .35 * sin(u * tau * 2)) * tau) * v + .14 * c.noise(6, 4)
        c.grain(.10)
        return c.tones("0c3f55", "0e5668", "127079", "1c8a8c", "35a29b")
    if key == "shirt":
        c.light = .62 + .22 * sin((v * 2 + .2 * sin(u * tau * 3)) * tau) - .2 * bump(v, 0, .2)
        c.grain(.12)
        return c.tones("b49a70", "d2ba8c", "e9d7ac", "f7ebc9")
    if key == "bracer":
        c.light = .52 + .12 * sin(u * tau + 1) + .16 * c.noise(8, 5) - .25 * bump(v, 0, .08) - .2 * bump(v, 1, .1)
        c.grain(.11)
        px = c.tones("561d13", "71291a", "8d3922", "a84b2c", "c0623b")
        for y in (int(h * .20), int(h * .64)):      # two straps with stitches
            px[y:y + 9] = (92, 38, 22)
            px[y] = px[y + 8] = (62, 24, 16)
            px[y + 4, ::4] = (214, 150, 88)
        return px
    if key == "trousers":
        c.light = .56 + .16 * bump(v, .52, .12) - .20 * bump(v, .68, .06) - .25 * bump(v, 0, .16) + .10 * sin((v * 6 + .5 * sin(u * tau * 2)) * tau) * bump(v, .72, .2)
        c.light += .07 * c.noise(6, 6) + .06 * sin(u * tau)
        c.grain(.12)
        return c.tones("7d6640", "9c8354", "bba26d", "d2bb86", "e3d0a0")
    if key == "boot":
        c.light = .52 + .15 * bump(v, .55, .12) + .16 * c.noise(7, 6) - .22 * bump(v, 0, .12) + .10 * bump(u, .5, .12) - .14 * bump(v, .40, .05)
        c.grain(.11)
        px = c.tones("4c1a14", "67261a", "823522", "9b472c", "b45d3a")
        px[int(h * .86):] = (58, 26, 20)
        px[int(h * .86)] = (150, 84, 50)
        return px
    if key == "cuff":
        c.light = .58 + .20 * c.noise(16, 3) + .16 * bump(v, .2, .3) - .3 * bump(v, 1, .2)
        c.grain(.2)
        return c.tones("8e4a24", "b2652f", "cf8443", "e2a05c", "f0ba78")
    if key == "belt":
        c.light = .5 + .3 * bump(v, .3, .25) - .2 * bump(v, 1, .2) + .2 * c.noise(18, 2)
        px = c.tones("401a11", "5a2617", "74351f", "8d482a")
        px[2, ::5] = px[-3, ::5] = (196, 134, 76)
        return px
    if key == "trim":
        c.light = .7 + .25 * c.noise(24, 2) - .3 * bump(v, 1, .3)
        px = c.tones("bd9f6c", "dcc494", "efdcae", "faeecb")
        for x in range(w):                          # a zigzag of teal thread
            px[2 + abs(x % 6 - 3), x] = (38, 128, 128)
        return px
    if key == "pouch":
        c.light = .56 + .2 * bump(v, .2, .2) + .2 * c.noise(5, 5) - .2 * bump(v, 1, .2)
        c.grain(.10)
        px = c.tones("672716", "853a20", "a24e2b", "bd6739")
        flap = (v < .52 - .75 * (abs(u - .5) - .1).clip(0, 1))
        edge = flap & ~np.roll(flap, -3, 0)
        px[edge] = (84, 34, 20)
        px[(abs(u - .5) < .06) & (abs(v - .50) < .08)] = (240, 192, 88)
        return px
    if key == "hair":
        # The cap stays deep blue between the bundles, even at the crown.
        c.light = .46 + .12 * sin(tau * (8*u + .5*v)) + .15 * bump(v, .38, .2) - .18 * v
        return c.tones("090f2b", "0d1638", "14224d", "1d3164")
    if key == "sweep":
        # Broken steps of light run across each raised ridge. Keep the tips in shadow.
        strand = u + .045 * sin(v * 6)
        shine = v + .065 * sin(u * tau) + .05 * sin(3 * tau * u)
        c.light = .385 + .15 * bump(strand, .45, .34) - .16 * v
        c.light += .27 * bump(shine, .48, .135) + .09 * bump(strand, .30, .08)
        c.light -= .10 * bump(strand, .69, .06) + .10 * bump(v, .97, .15)
        c.grain(.095, (2, 3))
        return c.tones("080e26", "0e173b", "162656", "213874", "305095", "4969ab")
    raise KeyError(key)


def player_face(c, shape, line):
    for m in (1, -1):
        line([(m * 6.6, 215), (m * 5.6, 220)], "#e8bd9c", 1.4)
        line([(m * 32, 226), (m * 34, 224)], "#ce9178", 1.6)
    shape([(-5, 243.5), (0, 241), (5, 243.5), (0, 245.5)], "#d69676")
    line([(-11, 254.4), (-6, 256.5), (1, 256.5), (8, 255.5), (13, 252.8)], "#78352b", 2.4)
    line([(-4, 260.9), (4, 260.9)], "#e7b199", 1.5)


def leather(c, key, h, *inks):
    """Boots, belts and turned cuffs in shades of one hide."""
    from math import tau
    np, u, v = c.np, c.u, c.v
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    if key == "boot":
        c.light = .50 + .16 * bump(v, .56, .12) + .16 * c.noise(7, 6) - .22 * bump(v, 0, .14) + .10 * bump(u, .5, .12) - .22 * bump(v, .42, .05)
        c.grain(.11)
        px = c.tones(*inks)
        px[int(h * .86):] = (44, 18, 18)
        px[int(h * .86)] = (134, 74, 44)
    elif key == "cuff":
        c.light = .58 + .20 * c.noise(16, 3) + .16 * bump(v, .2, .3) - .3 * bump(v, 1, .2)
        px = c.grain(.2).tones(*inks)
    else:
        c.light = .5 + .3 * bump(v, .3, .25) - .2 * bump(v, 1, .2) + .2 * c.noise(18, 2)
        px = c.tones(*inks)
        px[1, ::4] = px[-2, ::4] = (196, 134, 76)
    return px


def flesh(name, *shades):
    """Tones of a character's own skin, from shadow to light."""
    from turn_patterns import patterns
    base = patterns[name].skull[3]
    rgb = [int(base[i:i + 2], 16) for i in (0, 2, 4)]
    return ["%02x%02x%02x" % tuple(min(255, round(a * b)) for a, b in zip(rgb, s)) for s in shades]


def bram_cloth(key, w, h):
    from math import tau
    c = Cloth(w, h, sum(map(ord, key)))
    np, u, v = c.np, c.u, c.v
    sin = np.sin
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    front, back = abs(u - .5), .5 - abs(u - .5)
    if key in ("torso", "arm"):
        skin = flesh("innkeeper", (.74, .59, .53), (.86, .74, .69), (.94, .88, .85), (1, 1, 1), (1.06, 1.08, 1.09))
        c.light = .69 + .05 * c.noise(9, 7)
        if key == "arm":
            c.light += .16 * bump(v, .27, .10) * bump(u, .5, .3) + .16 * bump(v, .67, .09) * bump(u, .5, .18)
            c.light -= .22 * bump(v, .50 + .05 * sin(u * tau), .035) + .16 * bump(v, .84, .04) + .12 * bump(front, .5, .12)
            return c.smooth(*skin)
        # Spine, shoulder blades and flanks behind; collar bones and breast in front.
        blade = np.hypot((back - .105) / .062, (v - .42) / .17)
        c.light -= .30 * bump(back, 0, .011) * (v > .2) + .20 * bump(blade, 1, .16) * (v > .36) + .14 * bump(back, .2, .025) * (v > .4)
        c.light += .16 * bump(blade, .1, .5) + .10 * bump(back, .045, .02) * (v > .55)
        c.light -= .24 * bump(v, .235 + .25 * front, .016) * (front > .02) * (front < .16) + .2 * bump(front, 0, .008) * (v > .26)
        px = c.smooth(*skin)
        for x, y in ((-.075, .30), (-.06, .325), (-.088, .33), (-.05, .295), (-.07, .36), (.075, .30), (.06, .325), (.088, .33), (.05, .295), (.07, .36), (-.02, .37), (.022, .375), (0, .355)):
            curl = np.exp(-((u - .5 - x) * w / 1.7) ** 2 - ((v - y) * h / 1.2) ** 2)[..., None] * .7
            px = px * (1 - curl) + np.array((168, 104, 70)) * curl
        return px
    if key == "apron":
        c.light = .52 + .13 * c.noise(5, 4) + .12 * bump(u, .42, .2) - .22 * bump(front, .5, .06) + .08 * sin((v * 3 + .3 * sin(u * tau * 2)) * tau) * (v < .5)
        c.light += .12 * sin((u + .03 * sin(v * 12)) * tau * 5) * np.clip((v - .5) * 3, 0, 1) - .2 * bump(v, .52, .05)
        px = c.grain(.11).tones("5e1614", "7a1f1a", "962b23", "ae3a2d", "c24c39")
        px[1, 1::4] = px[1, 2::4] = (222, 142, 92)               # stitched along the top of the bib
        px[int(h * .90):] = c.tones("3c0d10", "4c1113", "5e1614", "5e1614", "6d1b18")[int(h * .90):]
        px[int(h * .88), 1::4] = px[int(h * .88), 2::4] = (222, 142, 92)
        return px
    if key == "strap":
        c.light = .5 + .2 * c.noise(2, 9) + .15 * bump(u, .4, .3)
        px = c.tones("7a1f1a", "962b23", "ae3a2d", "c24c39")
        px[1::4, 1] = px[1::4, -2] = (222, 142, 92)
        return px
    if key == "towel":
        c.light = .62 + .2 * sin((u + .08 * sin(v * 6)) * tau * 1.5) + .16 * c.noise(4, 5) - .2 * bump(v, .28, .05)
        px = c.grain(.10).tones("a8987c", "c8b999", "e0d4b6", "f1e9d2")
        px[int(h * .80):int(h * .80) + 2] = px[int(h * .90):int(h * .90) + 1] = (172, 62, 48)
        return px
    if key == "bracer":
        c.light = .5 + .14 * bump(u, .5, .2) + .18 * c.noise(7, 4) - .2 * bump(v, 0, .08) - .2 * bump(v, 1, .1)
        px = c.grain(.11).tones("401710", "592014", "74301b", "8c4022", "a4522d")
        px[2, 1::3] = px[-3, 1::3] = (208, 144, 84)
        for k in range(3, h - 4, 4):                             # laced along the front
            px[k, w // 2 - 2:w // 2 + 2] = (222, 170, 108)
            px[k + 1, w // 2 - 3] = px[k + 1, w // 2 + 2] = (44, 18, 14)
        return px
    if key == "trousers":
        c.light = .52 + .16 * bump(front, .02, .12) + .14 * bump(v, .70, .06) - .24 * bump(v, .78, .04) + .08 * c.noise(7, 6) - .2 * bump(v, 1, .1)
        px = c.grain(.12).tones("20131a", "302024", "42292e", "55373a", "6a4748")
        px[int(h * .5):, w // 4 - 1] = px[int(h * .5):, 3 * w // 4] = (28, 16, 20)
        return px
    if key in ("hair", "beard"):
        strand = c.noise(26, 2) * .75 + c.noise(12, 2) * .7
        c.light = .46 + .46 * strand + .16 * bump(v + .2 * c.noise(9, 1), .34, .14) - .26 * v ** 3 - .10 * bump(v, 0, .08)
        return c.grain(.10, (1, 4)).tones("220c08", "34140c", "472012", "5a2b19", "703a24", "8c5236")
    if key == "cuff":
        return leather(c, key, h, "7a3c1c", "9a5026", "b86733", "cf8246", "e09c5c")
    return leather(c, key, h, *(("37160e", "4d2214", "65321e", "7d4329", "945737") if key == "boot" else ("4a2412", "663418", "834820", "9c5c2c")))


def bram_face(c, shape, line):
    line([(-13, 255.6), (-7, 257.4), (0, 257.8), (7, 257.4), (13, 255.6)], "#74301f", 2)
    line([(-6, 261.4), (6, 261.4)], "#d0836a", 2)
    for m in (1, -1):
        line([(m * 42, 218), (m * 45.5, 215.6)], "#c98a66", 1.4)
        line([(m * 42.5, 224), (m * 46.5, 224.6)], "#c98a66", 1.4)
        line([(m * 12, 235), (m * 14.5, 241)], "#c98a66", 1.4)


def sable_cloth(key, w, h):
    from math import tau
    c = Cloth(w, h, sum(map(ord, key)))
    np, u, v = c.np, c.u, c.v
    sin = np.sin
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    x, y = np.arange(w), np.arange(h)[:, None]
    front = abs(u - .5) * 360
    zig = lambda n, amp: np.abs(np.arange(w) * n / w % 1 - .5) * 2 * amp
    if key == "bodice":
        down = 317 + 115 * v
        c.light = .50 + .20 * bump(down, 366, 12) * bump(front, 34, 22) - .24 * bump(down, 432, 14) + .14 * c.noise(7, 5) - .10 * bump(front, 90, 25)
        c.light += .05 * sin((u + .02 * sin(v * 8)) * tau * 9) * v
        px = c.grain(.10).tones("3d0f30", "551642", "701f58", "8c2f6e", "a64486")
        scoop = np.interp(down, (317, 322, 329, 336, 342, 347, 350), (80, 62, 43, 35, 26, 14, 0))
        vee = np.interp(down, (342, 385), (34, 0))
        px[(abs(front - vee) < 3.4) & (down > 346) & (down < 387)] = (238, 196, 142)
        px[(front < scoop + 5) & (down < 354)] = (232, 188, 120)
        bare = front < scoop
        px[bare] = [int(flesh("merchant", (1, 1, 1))[0][i:i + 2], 16) for i in (0, 2, 4)]
        px[(v < .045) & ~bare] = (232, 188, 120)
        return px
    if key == "skirt":
        down = 440 + 106 * v
        c.light = .54 + .14 * sin((u + .02 * sin(v * 7)) * tau * 8) * v + .16 * c.noise(7, 4) - .22 * bump(v, 0, .08)
        px = c.grain(.10).tones("84203a", "9c2b42", "b53a4c", "ca4d59", "da6466")
        thread, gold, dim = (240, 158, 116), (234, 184, 92), (176, 116, 44)
        for at, n, amp in ((.13, 16, 4), (.48, 16, 4), (.74, 11, 5)):
            px[(abs(y - (at * h + zig(n, amp)).astype(int)) < 1)] = thread
        for at in (.31, .37):
            px[int(at * h)] = (226, 126, 100)
        dots = (abs(y - int(.68 * h)) < 1) & ((x * 11 / w % 1) < .17)
        px[dots] = thread
        # The cloth wraps over itself, in front and behind.
        for side in (u - .5, np.where(u > .5, 1 - u, -u)):
            a = side * 360
            edge = np.interp(down, (440, 468, 490, 508, 522, 534, 541), (25, 27, 19, 5, -13, -34, -54))
            px[(a > edge) & (a < edge + 9) & (a > -60) & (a < 44)] = (132, 32, 56)
            px[(abs(a - edge) < 4) & (down < 541)] = gold
        px[int(h * .90):] = gold
        px[int(h * .90)] = px[-1] = dim
        return px
    if key == "veil":
        c.light = .54 + .22 * sin(u * tau * 4 + 1.2) + .12 * c.noise(4, 6) - .2 * bump(v, 0, .10)
        px = c.grain(.09).tones("a8323f", "bf444b", "d25a58", "e27268")
        thread = (246, 178, 128)
        for at in (.17, .5, .83):
            d = abs(x - int(at * w))
            m = abs((y % 10) - 5)
            px[(d == m) | ((d == 0) & (m < 2))] = thread
        for at in (.31, .36, .64, .69):
            px[:, int(at * w)] = (240, 150, 112)
        px[-2:] = (234, 184, 92)
        return px
    if key == "turban":
        lean = v * 3.2 + .55 * sin(u * tau + .4) + .16 * sin(u * tau * 3) + .25 * c.noise(6, 2)
        c.light = .54 + .22 * sin(lean * tau) + .12 * c.noise(9, 5) + .12 * bump(v, .16, .14) - .22 * bump(v, 1, .10)
        return c.grain(.10).tones("6c1433", "861d3f", "a02a4a", "b93c57", "d05568")
    if key == "sleeve":
        c.light = .56 + .16 * bump(v, .18, .12) - .22 * bump(v, .45, .05) + .13 * sin((v * 5 + .4 * sin(u * tau * 2)) * tau) + .14 * c.noise(6, 6)
        return c.grain(.10).tones("a8323f", "c2484c", "d65f5b", "e67a6c", "f29782")
    if key == "trousers":
        c.light = .60 + .12 * bump(v, .60, .10) - .12 * bump(v, .76, .05) - .2 * bump(v, 0, .16) + .10 * sin((v * 6 + .5 * sin(u * tau * 2)) * tau) * bump(v, .8, .2) + .05 * c.noise(6, 6)
        return c.grain(.10).tones("ad9c7c", "bfae8b", "d9caa6", "ebdfc2", "f6eeda")
    if key == "hair":
        c.light = .40 + .44 * (c.noise(14, 2) * .8 + c.noise(7, 1) * .7) + .2 * bump(v + .2 * c.noise(8, 1), .36, .13)
        return c.grain(.10, (1, 4)).tones("0f0b14", "1b1424", "2a2036", "3d314e", "5a4b70")
    if key == "cuff":
        return leather(c, key, h, "74371a", "944a23", "b2602f", "c97a40", "da9455")
    return leather(c, key, h, *(("33130c", "481d12", "61301d", "7a4229", "925637") if key == "boot" else ("42190f", "5c2716", "773820", "904a2a")))


def sable_face(c, shape, line):
    for m in (1, -1):
        line([(m * 38, 237), (m * 43, 233.6)], "#2a1622", 1.8)       # a flick of kohl
    # Full lips: a bow above the seam and a softer curve below. The skin's pigment multiplies them.
    shape([(-11, 279.8), (-4, 277.4), (0, 278.2), (4, 277.4), (11, 279.8), (0, 281.6)], "#c48cbe")
    shape([(-10, 280.2), (0, 281.6), (10, 280.2), (5.6, 284.2), (0, 285.2), (-5.6, 284.2)], "#dca4cc")
    line([(-11, 279.6), (-6, 281), (0, 281.4), (6, 281), (11, 279.6)], "#6e2a22", 1.2)


def eyes_at(x, y, w, h, ink, glow, rim, line, pupil="#10141b", r=(.62, .92), lid=3, tilt=0, open_=1.0, gaze=(0, 0)):
    """A pair of painted eyes for SHEETS: centre of the one on the character's left, half width, half height and the inks.
    tilt raises the outer corner. open_ below 1 lowers the upper lid."""
    shape = ((-1.0, -.30, -.14), (-.80, -.70, .42), (-.44, -.92, .84), (0, -.95, 1), (.45, -.80, .94), (.75, -.50, .62), (.94, -.06, .10))
    lids = tuple((-x + a * w, y + b * h * (open_ if b < -.31 else 1) + tilt * a, y + c * h + tilt * a) for a, b, c in shape)
    top, low = min(q[1] for q in lids) - 1, max(q[2] for q in lids) + 1
    rx, ry = r[0] * w, r[1] * h
    ink, glow, rim, line, pupil = ("#" + c.lstrip("#") for c in (ink, glow, rim, line, pupil))
    return dict(eyes_row=600, eyes=((-x - w - .5, -x + w - .5), (x - w + .5, x + w + .5), (top, low)), lids=lids,
                iris=dict(at=(-x + .4 + gaze[0], y + gaze[1]), r=(rx, ry), rim=rim, ink=ink, glow=glow, pupil=(rx * .46, ry * .5), lid=lid, shade=lid + 2.1, line=line, glint=(-rx * .4, -ry * .4, rx * .29)))


def shades(ink, *steps, cool=.10):
    """A ramp of one dye from shadow to light. Shadows lean to violet, lights to yellow."""
    rgb = [int(ink[i:i + 2], 16) for i in (0, 2, 4)]
    out = []
    for k in steps or (.56, .72, .87, 1, 1.13):
        lean = (1 - k) * cool
        out.append("%02x%02x%02x" % tuple(max(0, min(255, round(c * k * t))) for c, t in zip(rgb, (1 + lean * .2, 1 - lean, 1 + lean * 1.2))))
    return out


def fabric(c, kind, *inks, waist=.6, folds=11, rough=.10):
    """The weaves most villagers share. inks: darkest first. waist: height of the belt on a gown, 0 for none."""
    from math import tau
    np, u, v = c.np, c.u, c.v
    sin = np.sin
    bump = lambda x, at, r: np.exp(-((x - at) / r) ** 2)
    if kind == "gown":
        sway = .02 * sin(v * 9) + .03 * c.noise(6, 4)
        fold = sin((u + sway) * tau * folds) * .13 + sin((u + sway) * tau * 5 + 1) * .07
        chest = v < waist
        c.light += .10 * bump(v, .22, .16) - .16 * bump(v, 0, .08) + np.where(chest, .10 * c.noise(7, 5), 0)
        if waist:
            c.light += .10 * bump(abs(u - .5), .11, .07) * bump(v, waist * .42, .12) - .24 * bump(v, waist, .06)
        c.light += np.where(chest, fold * .35 * v / max(waist, .01), fold * np.clip((v - waist) * 5, .35, 1.25))
        c.light -= .10 * bump(abs(u - .5), .25, .05) * chest
    elif kind == "scarf":
        sag = v + .10 * (u - .5) + .05 * sin(u * tau * 2 + .5) + .10 * c.noise(5, 2)
        c.light = .60 + .18 * c.noise(7, 5) - .10 * bump(v, 0, .08)
        for at, r, dark in ((.36, .035, .34), (.52, .02, .16), (.70, .035, .36), (.84, .02, .15), (1.02, .08, .3)):
            c.light -= dark * bump(sag, at, r) * (.55 + .9 * abs(c.noise(6, 1)) + .3)
            c.light += .14 * bump(sag, at + .06, .035)
    elif kind == "sleeve":
        c.light = .54 + .20 * bump(v, .30, .22) - .22 * bump(v, 1, .14) + .12 * sin((v * 3.2 + .35 * sin(u * tau * 2)) * tau) * v + .14 * c.noise(6, 4)
    elif kind == "shirt":
        c.light = .62 + .18 * sin((v * 2 + .2 * sin(u * tau * 3)) * tau) - .2 * bump(v, 0, .2) + .1 * c.noise(6, 3)
    elif kind == "trousers":
        c.light = .56 + .16 * bump(v, .52, .12) - .20 * bump(v, .68, .06) - .25 * bump(v, 0, .16) + .10 * sin((v * 6 + .5 * sin(u * tau * 2)) * tau) * bump(v, .72, .2)
        c.light += .07 * c.noise(6, 6) + .06 * sin(u * tau)
    elif kind == "bracer":
        c.light = .52 + .12 * sin(u * tau + 1) + .16 * c.noise(8, 5) - .25 * bump(v, 0, .08) - .2 * bump(v, 1, .1)
    elif kind == "pouch":
        c.light = .56 + .2 * bump(v, .2, .2) + .2 * c.noise(5, 5) - .2 * bump(v, 1, .2)
        px = c.grain(rough).tones(*inks)
        flap = v < .52 - .75 * (abs(u - .5) - .1).clip(0, 1)
        px[flap & ~np.roll(flap, -2, 0)] = [int(inks[0][i:i + 2], 16) * .75 for i in (0, 2, 4)]
        return px
    else:
        raise KeyError(kind)
    return c.grain(rough).tones(*inks)


def rgb(ink):
    return [int(ink[i:i + 2], 16) for i in (0, 2, 4)]


PAINTERS = {"player": (player_cloth, player_face), "innkeeper": (bram_cloth, bram_face), "merchant": (sable_cloth, sable_face)}


MATERIALS = dict(hair="hair beard sweep plait lock whisker", knit="scarf knot wrap roll tail", metal="iron strike",
                 wood="wood", leather="boot cuff belt bracer strap pouch yoke vest binding wrist")


def material(key):
    return next((m for m, keys in MATERIALS.items() if any(k in key for k in keys.split())), "cloth")


def paint(name):
    import numpy as np
    from drawn_sheets import HEMS, PIX, SHEETS, embroider, face_pens, finish, grade, stands_out, weave
    cloth, face = PAINTERS[name]
    sheet = np.full((H, W, 3), 255, np.float32)
    skin = rgb(flesh(name, (1, 1, 1))[0])
    for key, (x, y, w, h) in ISLANDS[name].items():
        if key in BARE:
            sheet[y:y + h, x:x + w] = cloth(key, w, h)
            continue
        px = cloth(key, w // PIX, h // PIX)
        plain = ~stands_out(px) & (px != skin).any(axis=2)
        px[plain] = (px * weave(material(key), *px.shape[:2]))[plain]
        if key == "gown" and name in HEMS:
            embroider(name, px)
        sheet[y:y + h, x:x + w] = np.kron(px, np.ones((PIX, PIX, 1)))
    raw = sheet.copy()
    grade(sheet)
    kept = (raw == skin).all(axis=2)
    sheet[kept] = raw[kept]
    if name == "merchant":      # the neckline is painted, so its share of drawn_cast.even_skin goes in here
        sheet[kept] = raw[kept] * (.925, .905, .895)
    for key in BARE & ISLANDS[name].keys():
        x, y, w, h = ISLANDS[name][key]
        sheet[y:y + h, x:x + w] = raw[y:y + h, x:x + w]
    # Smaller mip levels average across an island's border, so carry its paint outwards.
    from scipy.ndimage import distance_transform_edt
    bare = np.ones((H, W), bool)
    for x, y, w, h in ISLANDS[name].values():
        bare[y:y + h, x:x + w] = False
    near = distance_transform_edt(bare, return_distances=False, return_indices=True)
    sheet[:] = sheet[near[0], near[1]]
    ink, shape, line = face_pens(name)
    face(0, shape, line)
    finish(name, sheet, ink)
