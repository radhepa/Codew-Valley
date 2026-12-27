"""Texture atlases for the characters traced from their turnaround sheets.

    python art/scripts/drawn_sheets.py baker captain

Reads art/specs/sheets/<id>.png (front, side and back drawings) and writes
art/textures/<id>.png. The three views sit side by side under the face and
eye islands, so drawn_cast.py can project every facet from the view it faces.
"""
import sys
from pathlib import Path

ART = Path(__file__).resolve().parents[1]
W, H = 512, 640
ROW = 128                    # first row of the drawn views
EYE = (46, 32)               # one eye patch, above a band of dark lash
# The village is pixel art in three dimensions. Pip sets the grid: a texel is
# 6 to 8 mm, colours are few and no facet is bare. One painted pixel is PIX
# atlas pixels, and facets without a drawing take a repeating tile of grain.
PIX = 2
TEXEL = 6.6                  # millimetres
GRAIN = dict(skin=(364, 2, 72, 124), cloth=(438, 2, 72, 124))
PERIOD = (16, 32)            # painted pixels after which a tile repeats

# centre: spine of the front, side and back drawing. span: units kept left and
# right of it. face: centre row and pixels per unit across and down.
SHEETS = {
    "baker": dict(
        centre=dict(F=231, S=545, B=883), span=dict(F=(-104, 90), S=(-84, 84), B=(-104, 90)),
        rows=(153, 684), scale=.885, blush=.6, face=(276, 1.55, 1.3), eyes_row=600,
        eyes=((191.5, 219), (243, 270.5), (257, 281.5)), strip=(334, 556)),
    "captain": dict(
        centre=dict(F=292, S=664, B=1048), span=dict(F=(-148, 86), S=(-94, 84), B=(-148, 86)),
        rows=(85, 672), scale=.79, face=(224, 1.4, 1.03), eyes_row=600,
        eyes=((248, 277.5), (306.5, 336), (198, 217)), strip=(272, 506),
        # x, top and bottom of the eye on the left. His are painted, not cropped.
        lids=((248.5, 201, 202.5), (252, 199.6, 209), (257, 199.4, 213.6), (263, 200.4, 215.6),
              (269, 202.6, 214.8), (274, 205.6, 212), (277, 208.4, 209.6)),
        iris=dict(at=(264, 207.6), r=(6.5, 6.5), rim="#26323f", ink="#5f86a6", glow="#8fb4cc", pupil=(2.9, 2.9), lid=2.7, shade=4.6,
                  line="#2a1614", glint=(-2.4, -2.4, 1.35))),
    # No turnaround exists for the player: drawn_paint.py paints every garment.
    "player": dict(
        centre=dict(F=0), face=(226, 1.6, 1.2), eyes_row=600, eyes=((-34, -8), (8, 34), (208, 232)),
        lids=((-33.5, 216.5, 218), (-30.8, 211.8, 224.5), (-26.2, 209.4, 229.2), (-20.4, 209, 231), (-14.8, 210.6, 230.4),
              (-11, 213.8, 227), (-8.6, 218.6, 220.6)),
        iris=dict(at=(-20.2, 220), r=(7.8, 10), rim="#16294f", ink="#2c68b8", glow="#5fa8e6", pupil=(3.6, 5), lid=3.1, shade=5.2,
                  line="#1c1526", glint=(-3, -4, 2.3))),
    "innkeeper": dict(
        centre=dict(F=0), face=(232, 1.5, 1.1), blush=.9, eyes_row=600, eyes=((-40, -11), (11, 40), (211, 235)),
        lids=((-39.5, 220.5, 222), (-36, 216.8, 228), (-31, 214.8, 232), (-24.5, 214.2, 233.2), (-18, 215.8, 232), (-14, 219, 228.6), (-11.6, 223, 225)),
        iris=dict(at=(-24.6, 223.6), r=(8, 8.8), rim="#1f0e08", ink="#57301a", glow="#94582f", pupil=(4, 4.6), lid=3.1, shade=5,
                  line="#28120c", glint=(-3, -3.4, 2.2))),
    "merchant": dict(
        centre=dict(F=0), face=(250, 1.5, 1.2), eyes_row=600, eyes=((-41, -9), (9, 41), (237, 260)),
        lids=((-40.5, 238.4, 239.8), (-36, 238.4, 247), (-31, 238.2, 253.4), (-24, 238.8, 256.8), (-17, 241, 256.6), (-12.6, 244.8, 253.6), (-10, 249, 250.8)),
        iris=dict(at=(-23, 248.4), r=(8, 9.2), rim="#1e0f12", ink="#5a2f22", glow="#a4643c", pupil=(3.8, 4.8), lid=3.6, shade=5.6,
                  line="#1c0e18", glint=(-3, -3.8, 2.2))),
}


def origin(name, view):
    """Atlas column of a view's spine."""
    s = SHEETS[name]
    x = 1
    for key in "FSB":
        lo, hi = s["span"][key]
        if key == view:
            return x - lo * s["scale"]
        x += (hi - lo) * s["scale"] + 2


def view_uv(name, view, x, y):
    """x is measured from the spine in the drawing, y down the sheet."""
    s = SHEETS[name]
    lo, hi = s["span"][view]
    x = min(hi - 1, max(lo + 1, x))
    y = min(s["rows"][1] - 1.5, max(s["rows"][0] + 1.5, y))
    return (origin(name, view) + x * s["scale"]) / W, 1 - (ROW + (y - s["rows"][0]) * s["scale"]) / H


def strip_uv(name, depth, y):
    """Flank of the costume, which the arm hides in every drawing."""
    a, b = SHEETS[name]["strip"]
    return (330 + max(-29, min(29, depth))) / W, 1 - (6 + 114 * max(0, min(1, (y - a) / (b - a)))) / H


def face_uv(name, x, y):
    mid, sx, sy = SHEETS[name]["face"]
    return (128 + x * sx) / W, 1 - max(3, min(125, 64 + (y - mid) * sy)) / H


def eye_uv(name, side, x, y):
    """side -1 is the eye on the left of the drawing."""
    s = SHEETS[name]
    a, b = s["eyes"][0 if side < 0 else 1]
    top, low = s["eyes"][2]
    left = 8 if side < 0 else 202
    u = (x + s["centre"]["F"] - a) / (b - a)
    v = (y - top) / (low - top)
    return ((left + .5 + (EYE[0] - 1) * max(0, min(1, u))) / W,
            1 - (s["eyes_row"] + .5 + (EYE[1] - 1) * max(0, min(1, v))) / H)


def lash_uv(name, side, x):
    """Dark row under the patch: the largest V in the game, where blink.ts shuts the eye."""
    return eye_uv(name, side, x, 0)[0], 1 - (SHEETS[name]["eyes_row"] + EYE[1] + 4) / H


def streaks(h, w, seed=3):
    """Thresholds from 0 to 1 in short horizontal runs. Tone borders break up along them, as on Pip's scales."""
    import numpy as np
    rng = np.random.default_rng(seed)
    out = np.empty((h, w))
    for row in out:
        a = -int(rng.integers(6))
        while a < w:
            long = int(rng.integers(3, 9))
            row[max(0, a):max(0, a + long)] = rng.random()
            a += long
    return out


def snap(art, size, inks=None, colours=12, weave=0):
    """Redraw a picture on the pixel grid, each pixel one of the given inks."""
    import numpy as np
    from PIL import Image, ImageColor
    small = art.resize((size[0] // PIX, size[1] // PIX), Image.BOX)
    if inks is None:
        px = np.asarray(small).astype(np.float32)
        table = small.quantize(colours, Image.Quantize.MEDIANCUT, kmeans=3)
        table = np.array(table.getpalette()[:colours * 3], np.float32).reshape(-1, 3)
        if weave:
            px += (streaks(*px.shape[:2]) - .5)[:, :, None] * weave
        small = Image.fromarray(table[((px[:, :, None] - table) ** 2).sum(axis=3).argmin(axis=2)].astype(np.uint8))
    else:
        px = np.asarray(small).astype(np.float32)
        table = np.array([ImageColor.getrgb(c) if isinstance(c, str) else c for c in inks], np.float32)
        small = Image.fromarray(table[((px[:, :, None] - table) ** 2).sum(axis=3).argmin(axis=2)].astype(np.uint8))
    return small.resize(size, Image.NEAREST)


def grain(kind, w, h):
    """A repeating tile of hard pixels that multiplies the pigment of a facet: stitches for cloth, sparse flecks for skin."""
    import numpy as np
    pw, ph = PERIOD
    y, x = np.mgrid[:ph, :pw]
    tile = np.ones((ph, pw, 3))
    if kind == "cloth":
        row, col = y // 4, (x + (y // 4) * 3) % 8
        tile[(y % 4 == 0)] = (.965, .955, .955)
        tile[(y % 4 == 1) & (col < 3)] = (.905, .885, .885)
        tile[(y % 4 == 2) & (col > 1) & (col < 5)] = (.905, .885, .885)
        tile[(y % 8 == 0) & (x % 8 > 5)] = (.905, .885, .885)
    else:
        rng = np.random.default_rng(5)
        for tone, n in (((.965, .935, .92), 20), ((.92, .86, .835), 7)):
            for _ in range(n):
                a, b, long = rng.integers(ph), rng.integers(pw), rng.integers(2, 6)
                tile[a, (b + np.arange(long)) % pw] = tone
    ys, xs = np.mgrid[:h // PIX, :w // PIX]
    return np.kron(tile[ys % ph, xs % pw], np.ones((PIX, PIX, 1))) * 255


def face_light(name):
    """Form shadow of a bare face, in three tones. Kept faint: the neck and hands have none, and must match."""
    import numpy as np
    s = SHEETS[name]
    mid, sx, sy = s["face"]
    v, u = np.mgrid[:ROW // PIX, :256 // PIX]
    x, y = ((u + .5) * PIX - 128) / sx, ((v + .5) * PIX - 64) / sy
    cut = streaks(*x.shape)
    shade = np.clip((abs(x) / 52) ** 4 * .9 + np.clip((y - 18) / 40, 0, 1) ** 1.6 * 1.1, 0, 1.6)
    # A tight threshold keeps the tones flat and only frays their borders.
    tones = np.array([(1, 1, 1), (.975, .96, .955), (.95, .925, .915)])
    out = tones[np.clip(np.floor(shade + .5 + (cut - .5) * .5), 0, 2).astype(int)]
    rosy = s.get("blush", 0) * np.clip(1.25 - np.hypot((abs(x) - 31) / 13, (y - 25) / 8), 0, 1)
    out[rosy > .35 + .4 * cut] *= (.985, .84, .80)
    return np.kron(out, np.ones((PIX, PIX, 1))) * 255


def grain_uvs(kind, pts, normal):
    """Lay the tile over a facet from the side it faces. pts and normal are in millimetres, model space."""
    x0, y0, w, h = GRAIN[kind]
    ax = max(range(3), key=lambda i: abs(normal[i]))
    flat = [((q[1], q[2]) if ax == 0 else (q[0], q[2]) if ax == 1 else (q[0], q[1])) for q in pts]
    out = []
    for i, size in ((0, w), (1, h)):
        a = [q[i] / TEXEL for q in flat]
        room = size / PIX - 1
        base = min(a) - min(a) % PERIOD[i]
        a = [v - base for v in a]
        if max(a) > room:       # start nearer the edge of the tile, or squeeze a very large facet
            a = [v - min(a) for v in a]
            a = [v * min(1, room / max(a)) for v in a]
        out.append([.5 + v for v in a])
    return [((x0 + u * PIX) / W, 1 - (y0 + v * PIX) / H) for u, v in zip(*out)]


def painted_eye(s, mirror):
    """Iris under a heavy lid. Mirrored, so both eyes look straight ahead."""
    from PIL import Image, ImageDraw
    a, z = s["eyes"][0]
    top, low = s["eyes"][2]
    k = s["iris"]
    cx, cy = k["at"]
    rx, ry = k["r"]
    q = 24
    eye = Image.new("RGB", (round((z - a) * q), round((low - top) * q)), "#f4f1ee")
    pen = ImageDraw.Draw(eye)

    def at(x, y):
        return (x - a) * q, (y - top) * q

    def disc(x, y, rx, ry, col):
        pen.ellipse((*at(x - rx, y - ry), *at(x + rx, y + ry)), fill=col)

    def lid(thick, col):
        edge = [(x, t) for x, t, _ in s["lids"]]
        edge = [(a, edge[0][1]), *edge, (z, edge[-1][1])]
        pen.polygon([at(x, top - 1) for x in (a, z)] + [at(x, y + thick) for x, y in edge[::-1]], fill=col)

    lid(k["shade"], "#c3c4cc")
    disc(cx, cy, rx, ry, k["rim"])
    disc(cx, cy, rx - 1, ry - 1, k["ink"])
    disc(cx, cy + 1.8 * ry / 6.5, rx - 2.9, ry - 2.9, k["glow"])
    disc(cx, cy - .2, *k["pupil"], "#10141b")
    lid(k["lid"], k["line"])
    gx, gy, gr = k["glint"]
    disc(cx + (gx if not mirror else -gx), cy + gy, gr, gr, "#ffffff")
    eye = snap(eye, EYE, ["#c3c4cc", "#f4f1ee", k["rim"], k["ink"], k["glow"], "#10141b", k["line"], "#ffffff"])
    return eye.transpose(Image.FLIP_LEFT_RIGHT) if mirror else eye


def grade(sheet):
    """The game's film curve lifts and greys the paint. Grade against it."""
    import numpy as np
    drawn = (sheet < 254).any(axis=2)
    paint = (sheet[drawn] / 255) ** 1.10
    grey = paint @ np.array([.3, .59, .11], np.float32)
    paint = grey[:, None] + (paint - grey[:, None]) * 1.2
    sheet[drawn] = np.clip(paint * [.985, .99, 1.035], 0, 1) * 255
    return drawn


def face_pens(name, zoom=6):
    """An enlarged face island with a polygon pen and a round line pen, in sheet units."""
    from PIL import Image, ImageDraw
    ink = Image.new("RGB", (256 * zoom, ROW * zoom), "white")
    pen = ImageDraw.Draw(ink)
    mid, sx, sy = SHEETS[name]["face"]
    c = SHEETS[name]["centre"]["F"]

    def at(p):
        return ((128 + (p[0] - c) * sx) * zoom, (64 + (p[1] - mid) * sy) * zoom)

    def shape(points, col):
        pen.polygon([at(p) for p in points], fill=col)

    def line(points, col, width):
        pts = [at(p) for p in points]
        pen.line(pts, fill=col, width=round(width * zoom), joint="curve")
        for x, y in pts:
            q = width * zoom / 2
            pen.ellipse((x - q, y - q, x + q, y + q), fill=col)
    return ink, shape, line


def hazel_face(c, shape, line):
    for m in (1, -1):
        q = (lambda x: x) if m > 0 else (lambda x: 2 * c - x)
        shape([(q(x), y) for x, y in [(195, 253), (199, 249.5), (207, 247.5), (214, 249), (220, 254),
                                      (213, 252), (206, 251), (200, 252)]], "#8a3423")
        line([(q(192), 264), (q(195.5), 266)], "#4a2a26", 1.5)
        line([(q(192.5), 268), (q(196), 268.5)], "#4a2a26", 1.3)
        for x, y in [(198, 283), (202, 287), (205, 281.5), (208, 285.5), (212, 282), (204, 290), (211, 288.5), (216, 284)]:
            line([(q(x), y)], "#cf8d74", 1.7)
    shape([(225, 291), (231, 288), (237, 291), (231, 293.6)], "#cc7f68")
    line([(218, 300.5), (222, 302.4), (231, 303.2), (240, 302.4), (244, 300.5)], "#8e4238", 2)
    line([(227, 307), (235, 307)], "#e2ac98", 1.3)

def rook_face(c, shape, line):
    for m in (1, -1):
        q = (lambda x: x) if m > 0 else (lambda x: 2 * c - x)
        line([(q(283), 203), (q(284.5), 208)], "#dcab94", 1.2)
    shape([(280, 232), (286, 228), (292, 231), (298, 228), (304, 232), (298, 235), (292, 237), (286, 235)], "#c98468")
    line([(269.5, 250), (274, 246.4), (299, 246.4), (304.5, 250)], "#5a2018", 2.6)
    line([(281, 252.5), (295, 252.5)], "#dba38a", 1.4)

FACES = {"baker": hazel_face, "captain": rook_face}


def finish(name, sheet, ink, eyes, colours=None):
    """Put the cloth on the pixel grid, lay in the face, the eyes, the lash rows and the grain, and save the atlas."""
    import numpy as np
    from PIL import Image
    s = SHEETS[name]
    if colours:
        def flat(part, n):
            return np.asarray(snap(Image.fromarray(np.clip(part, 0, 255).astype(np.uint8)), part.shape[1::-1], None, n, 22))
        flank = flat(sheet[:ROW, 298:362], 6)       # its few tones would be lost among the drawing's
        sheet[:] = flat(sheet, colours)
        sheet[:ROW, 298:362] = flank
    inks = [c for n, c in sorted(ink.getcolors(1 << 20), reverse=True)[:12]]
    face = np.asarray(snap(ink, (256, ROW), inks)).astype(np.float32)
    bare = (face > 250).all(axis=2)
    face[bare] = face_light(name)[bare]
    sheet[:ROW, :256] = face
    sheet[:12, :12] = 255
    for left, patch in zip((8, 202), eyes):
        sheet[s["eyes_row"]:s["eyes_row"] + EYE[1], left:left + EYE[0]] = np.asarray(patch)
        sheet[s["eyes_row"] + EYE[1]:, left - 4:left + EYE[0] + 4] = (52, 24, 22)
    for kind, (x, y, w, h) in GRAIN.items():
        tile = grain(kind, w, h)
        # Mip levels average over the border, so the tile is surrounded by white.
        sheet[max(0, y - 2):y + h + 2, x - 2:x + w + 2] = 255
        sheet[y:y + h, x:x + w] = tile
    Image.fromarray(np.clip(sheet, 0, 255).astype(np.uint8)).save(ART / "textures" / (name + ".png"))


def bake(name):
    import numpy as np
    from PIL import Image, ImageDraw
    from scipy.ndimage import distance_transform_edt, binary_dilation

    s = SHEETS[name]
    art = Image.open(ART / "specs" / "sheets" / (name + ".png")).convert("RGB")
    px = np.asarray(art).astype(np.float32)
    r, g, b = px.transpose(2, 0, 1)
    # The backdrop and its guide lines are the only greens on the sheet.
    blank = (g - r > 5) & (g - b > -1) & (g < 175)
    blank = binary_dilation(blank, iterations=1)
    hide = Image.new("1", art.size)
    pen = ImageDraw.Draw(hide)
    # Skin never comes from the drawing: hair and cloth continue beneath it.
    for poly in {
        "baker": [
            [(181, 292), (183, 266), (190, 255), (201, 249), (217, 243), (226, 250), (242, 235), (250, 248),
             (262, 240), (272, 252), (279, 266), (281, 292), (275, 303), (255, 335), (207, 335), (187, 303)],
            [(534, 260), (553, 262), (554, 288), (561, 302), (570, 302), (590, 302), (581, 284), (581, 264),
             (592, 258), (604, 244), (640, 236), (640, 330), (553, 337), (548, 305), (536, 292)],
            [(855, 334), (912, 334), (912, 326), (855, 326)]],
        "captain": [
            [(243, 236), (241, 178), (250, 168), (263, 163), (276, 167), (290, 175), (304, 168), (318, 163),
             (333, 167), (343, 177), (346, 236), (400, 240), (400, 190), (352, 200), (345, 280), (292, 288), (240, 280)],
            [(195, 190), (232, 200), (236, 240), (195, 240)], [(400, 190), (353, 200), (348, 240), (400, 240)],
            [(604, 193), (663, 205), (681, 233), (692, 183), (706, 173), (716, 164), (729, 172), (760, 220),
             (735, 280), (633, 276), (646, 240)],
            [(945, 192), (977, 200), (984, 240), (945, 240)], [(1148, 190), (1117, 200), (1111, 240), (1148, 240)],
            [(990, 262), (1105, 262), (1085, 276), (1012, 276)]],
    }[name]:
        pen.polygon(poly, fill=1)
    blank |= np.asarray(hide)
    rows = np.arange(px.shape[0])[:, None]
    warm = (r - b > 42) & (g > 98) & (g < r * .86)
    blank |= binary_dilation(warm & (rows < s["strip"][0] - 1), iterations=2)
    near = distance_transform_edt(blank, return_distances=False, return_indices=True)
    px = px[near[0], near[1]]

    sheet = np.full((H, W, 3), 255, np.float32)
    filled = Image.fromarray(px.astype(np.uint8))
    k = s["scale"]
    y0, y1 = s["rows"]
    for view in "FSB":
        lo, hi = s["span"][view]
        c = s["centre"][view]
        w, h = round((hi - lo) * k) + 2, round((y1 - y0) * k)
        part = filled.resize((w, h), Image.LANCZOS, box=(c + lo - 1 / k, y0, c + lo - 1 / k + w / k, y0 + h / k))
        x = round(origin(name, view) + lo * k) - 1
        sheet[ROW:ROW + h, x:x + w] = np.asarray(part)[:, :W - x]

    # The hidden flank: one colour per row from the cloth beside the arm.
    a, z = s["strip"]
    for j in range(128):
        y = a + (z - a) * max(0, min(1, (j - 6) / 114))
        if name == "baker":
            row = np.array([[50, 103, 155]]) * (1 + .1 * (y - a) / (z - a))
        else:
            row = px[int(y), 694:704] if y < 403 else px[int(y), 619:624]
            if y < 306:
                row = px[312, 706:712]
            if y < 283:     # the collar
                row = px[288, 285:299]
        tint = np.median(row, axis=0)
        for i in range(62):
            fold = 1 + .05 * np.sin(i * .30 + .8) + .012 * np.sin(i * 1.1 + j * .05)
            sheet[j, 299 + i] = np.clip(tint * fold, 0, 255)

    drawn = grade(sheet)
    if name == "captain":   # bright white hair: lift the drawn greys, keep the strokes
        end = ROW + round((272 - y0) * k)
        hair = sheet[ROW:end]
        grey = hair.mean(axis=2)
        plain = (hair.max(axis=2) - hair.min(axis=2) < 45) & drawn[ROW:end]
        lo, hi = np.percentile(grey[plain], (4, 86))
        lit = np.clip((grey[plain] - lo) / (hi - lo), 0, 1)[:, None]
        hair[plain] = np.array([168, 180, 208]) * (1 - lit) + np.array([255, 255, 255]) * lit

    # Facial detail multiplies the skin pigment. Everything else stays white.
    ink, shape, line = face_pens(name)
    FACES[name](s["centre"]["F"], shape, line)
    # Eyes come from the drawing, cut out by the lid geometry, unless they are painted.
    top, low = s["eyes"][2]
    raw = Image.open(ART / "specs" / "sheets" / (name + ".png")).convert("RGB")
    finish(name, sheet, ink, [painted_eye(s, i > 0) if "iris" in s else snap(raw.crop((round(a * 1), round(top), round(z), round(low))), EYE, None, 12)
                              for i, (a, z) in enumerate(s["eyes"][:2])], 40)


# A villager may keep its data and painters in a file of its own, paint_<id>.py, beside its geometry in drawn_<id>.py.
OWN = {}


def enlist():
    from importlib import import_module
    from traceback import print_exc
    import drawn_paint
    for path in sorted(Path(__file__).parent.glob("paint_*.py")):
        k = path.stem[6:]
        try:
            own = import_module(path.stem)
            SHEETS[k], drawn_paint.ISLANDS[k], drawn_paint.PAINTERS[k] = own.SHEET, own.ISLANDS, (own.cloth, own.face)
            OWN[k] = own
        except Exception:       # one broken file must not stop work on the other villagers
            print("Skipped", path.name)
            print_exc()


enlist()
if __name__ == "__main__":
    from drawn_paint import PAINTERS, paint
    for model in sys.argv[1:] or SHEETS:
        (paint if model in PAINTERS else bake)(model)
        print("Painted", model)
