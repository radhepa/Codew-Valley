"""Interface frames cut from the village's own materials.

Every piece is a lit board, cloth or stone built from the grey tiles in
art/textures/valley and the colours of the inn, the lantern posts and the rune
stone. Pieces are drawn at 2x; grain texels are 2 CSS pixels wide, edges are smooth.
Run: python art/ui/make_ui_art.py [out dir, default src/ui/kit]
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "src/ui/kit"
OUT.mkdir(parents=True, exist_ok=True)
S = 2                # device pixels per CSS pixel
TEXEL = 2 * S        # device pixels per grain texel
LINE = (38, 14, 18)  # the dark line around every piece
SOFT = (152, 100, 61)  # and round the small things: slots and cards


def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def tile(name):
    a = np.asarray(Image.open(ROOT / f"art/textures/valley/{name}.png").convert("L"), float)
    lo, hi = np.percentile(a, [2, 98])
    return np.clip((a - lo) / (hi - lo), 0, 1)


TILES = {n: tile(n) for n in ("grain", "wall", "crag", "metal", "weave", "wash")}

# dark, middle, light: shadows lean to burgundy and lights to honey, as on the models
CEDAR = ("#6d2a1c", "#a94f28", "#d07c3c")
OAK = ("#a8682c", "#d69c4c", "#f0c479")
PALE = ("#cfa565", "#ecd096", "#fbeabd")
OX = ("#35101a", "#5c1c25", "#85323a")
DOOR = ("#063f35", "#0c6a54", "#2a9270")
EMERALD = ("#0a5d4a", "#0c6a54", "#1f8a6c")
BRASS = ("#94581a", "#dda038", "#ffe08a")
RED = ("#7c1722", "#b42a30", "#d9524a")
TEAL = ("#0a4a48", "#12706a", "#35a090")
HONEY = ("#d9a24a", "#ffe29a", "#fff3c4")
SLATE = ("#27414b", "#476470", "#6f8f96")


def ramp(t, cols):
    a, b, c = map(rgb, cols)
    t = np.clip(t, 0, 1)[..., None]
    return np.where(t < .5, a + (b - a) * t * 2, b + (c - b) * (t * 2 - 1))


def grid(w, h):
    y, x = np.mgrid[0:h * S, 0:w * S]
    return (x + .5) / S, (y + .5) / S


def sample(name, w, h, along="x", seed=0):
    """Grain texels under a w x h piece, running along x or y. Repeats every 128 CSS px."""
    t = TILES[name]
    y, x = np.mgrid[0:h * S, 0:w * S] // TEXEL
    x, y = x + seed * 13, y + seed * 29
    return t[x % 64, y % 64] if along == "x" else t[y % 64, x % 64]


def wobble(u, amp, seed, period=128.):
    """Hand-cut edges that still repeat with the grain."""
    r = np.random.default_rng(seed)
    return sum(amp / (i + 1) * np.sin(2 * np.pi * (k * u / period) + r.uniform(0, 6.28)) for i, k in enumerate((2, 5, 9)))


def box(x, y, x0, y0, x1, y1, r=2., amp=0., seed=1):
    """Distance inside a rounded box (positive inside)."""
    n = wobble(x, amp, seed) + wobble(y, amp, seed + 7)
    dx, dy = np.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r, np.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r
    return -(np.hypot(np.maximum(dx, 0), np.maximum(dy, 0)) + np.minimum(np.maximum(dx, dy), 0) - r) + n


def lines(x, y, pts):
    """Distance inside a convex polygon, points clockwise on screen."""
    d = np.full_like(x, 1e9)
    for (ax, ay), (bx, by) in zip(pts, pts[1:] + pts[:1]):
        L = np.hypot(bx - ax, by - ay)
        d = np.minimum(d, ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / L)
    return d


class Art:
    def __init__(s, w, h):
        s.w, s.h = w, h
        s.x, s.y = grid(w, h)
        s.c = np.zeros((h * S, w * S, 3))
        s.a = np.zeros((h * S, w * S))

    def over(s, col, alpha):
        alpha = np.clip(alpha, 0, 1)
        out = alpha + s.a * (1 - alpha)
        s.c = np.where(out[..., None] > 0, (col * alpha[..., None] + s.c * (s.a * (1 - alpha))[..., None]) / np.maximum(out, 1e-6)[..., None], s.c)
        s.a = out

    def piece(s, d, cols, tex="grain", along="x", bevel=4., relief=.8, contrast=.62, line=1.5, seed=0, shade=0., drop=0., ink=LINE):
        """Lay one lit piece over the art. d is the distance inside its shape in CSS px."""
        if drop:  # contact shadow on whatever lies below, never outside it
            sh = np.roll(np.roll(d, int(drop * S), 0), int(drop * S / 2), 1)
            s.c = s.c * (1 - .5 * np.clip((sh + drop) / drop, 0, 1) * (d < 0))[..., None]
        g = sample(tex, s.w, s.h, along, seed)
        e = np.clip(d / bevel, 0, 1)
        z = bevel * (1 - (1 - e) ** 2) * relief
        gy, gx = np.gradient(z, 1 / S)
        lit = (-gx * -.5 - gy * -.8 + .75) / np.sqrt(gx ** 2 + gy ** 2 + 1)
        t = .5 + (g - .5) * contrast + (lit - .75) * .85 + shade
        s.over(np.broadcast_to(np.array(ink, float), s.c.shape), np.clip((d + line) * S + .5, 0, 1))
        s.over(ramp(t, cols), np.clip(d * S + .5, 0, 1))
        return s

    def flat(s, d, col):
        s.over(np.broadcast_to(rgb(col), s.c.shape), np.clip(d * S + .5, 0, 1))
        return s

    def stud(s, cx, cy, r=3., cols=BRASS):
        return s.piece(r - np.hypot(s.x - cx, s.y - cy), cols, "metal", bevel=r, relief=1.1, contrast=.15, line=1.2, drop=1.5)

    def save(s, name):
        im = Image.fromarray(np.dstack([s.c, s.a * 255]).round().clip(0, 255).astype(np.uint8), "RGBA")
        im.save(OUT / f"{name}.webp", quality=90, method=6, exact=False)


def frame(name, cols, beam, corner, studs, seed=0):
    """A nine-slice of four beams. Corners are `corner` CSS px and edges one 128 px grain repeat."""
    n = corner * 2 + 128
    a = Art(n, n)
    x, y, m = a.x, a.y, 1.5
    a.piece(box(x, y, 3, m, n - 3, beam, 1.5, .55, seed + 1), cols, seed=seed)
    a.piece(box(x, y, 3, n - beam, n - 3, n - m, 1.5, .55, seed + 2), cols, seed=seed + 1, shade=-.08)
    a.piece(box(x, y, m, 1.5, beam, n - 1.5, 1.5, .55, seed + 3), cols, along="y", seed=seed + 2, drop=2)
    a.piece(box(x, y, n - beam, 1.5, n - m, n - 1.5, 1.5, .55, seed + 4), cols, along="y", seed=seed + 3, shade=-.05, drop=2)
    for cx in (beam / 2 + .7, n - beam / 2 - .7):
        for cy in (beam / 2 + .7, n - beam / 2 - .7):
            a.stud(cx, cy, studs)
    a.save(name)


def board(name, cols, tex="grain", contrast=.45, h=44, corner=14, r=5, shade=.03, bevel=4.5, rim=None, ink=LINE):
    """A painted board: buttons, and cards at the larger size."""
    w = corner * 2 + 128
    a = Art(w, h)
    d = box(a.x, a.y, 2, 2, w - 2, h - 3, r, .5, 3)
    if rim:
        a.piece(d, rim, "metal", bevel=2.5, contrast=.2, line=1)
        d = d - 3.5
    a.piece(d, cols, tex, bevel=bevel, contrast=contrast, shade=shade, ink=ink, line=.6 if rim else 1.5)
    a.save(name)


def panel(name, cols, tex, contrast, shade, rim=None, ink=LINE):
    board(name, cols, tex, contrast, 172, 22, 6, shade, 2.5, rim, ink)


def band(a, x0, x1, top, bottom):
    """A brass strap round a beam."""
    a.piece(box(a.x, a.y, x0, top, x1, bottom, 1.5, .3, 9), BRASS, "metal", bevel=3.5, relief=.9, contrast=.25, drop=2)


def crossbeam(name, cols, h, corner=52, strap=(19, 31), dim=0.):
    """A long beam with chiselled ends and brass straps, for the head of a sheet."""
    w = corner * 2 + 128
    a = Art(w, h)
    x, y = a.x, a.y
    c = 6
    d = np.minimum(box(x, y, 3, 5, w - 3, h - 5, 2, .7, 3), lines(x, y, [(c + 3, 0), (w - c - 3, 0), (w - 3, h * .3), (w - 3, h * .7), (w - c - 3, h), (c + 3, h), (3, h * .7), (3, h * .3)]))
    a.piece(d, cols, seed=4, bevel=6, contrast=.55, shade=-.03)
    a.c *= 1 - dim * np.clip(np.minimum(y - 8, h - 8 - y) / 8, 0, 1)[..., None]  # quieter wood behind the lettering
    band(a, *strap, 2, h - 2), band(a, w - strap[1], w - strap[0], 2, h - 2)
    a.save(name)


def plank(name, cols, tip, h=56, left=26, right=44):
    """A signpost plank that points right, like the ones by the inn."""
    w = left + 128 + right
    a = Art(w, h)
    x, y = a.x, a.y
    d = np.minimum(lines(x, y, [(6, 5), (w - 34, 4), (w - 3, h / 2), (w - 34, h - 5), (4, h - 4)]), box(x, y, 3, 3, w, h - 3, 2, .8, 5))
    a.piece(d, cols, bevel=5, seed=2, contrast=.6)
    t = np.minimum(d, x - (w - 33) + wobble(y, .8, 4))
    a.piece(t, tip, bevel=4, seed=7, contrast=.5, line=0)
    a.save(name)


def post(name):
    """The upright behind the title menu: repeats down, brass straps at every plank gap."""
    a = Art(34, 128)
    a.piece(np.minimum(a.x - 5, 29 - a.x) + wobble(a.y, .7, 2), CEDAR, along="y", bevel=7, relief=.9, seed=3)
    a.save(name)


def cap(name):
    """The point on top of the post."""
    a = Art(48, 46)
    a.piece(lines(a.x, a.y, [(24, 2), (40, 28), (8, 28)]), CEDAR, along="y", bevel=6, seed=1)
    a.piece(box(a.x, a.y, 5, 26, 43, 40, 2, .4, 3), BRASS, "metal", bevel=4, contrast=.25, drop=2)
    a.save(name)


def foot(name):
    """The rough stone the post stands in."""
    a = Art(72, 44)
    a.piece(lines(a.x, a.y, [(16, 4), (54, 3), (66, 22), (68, 40), (4, 40), (7, 20)]), ("#4f4757", "#857c8c", "#b5acb4"), "crag", bevel=7, contrast=.5, seed=2)
    a.save(name)


def ribbon(name, cols, h=38):
    """Cloth with swallowtail ends and gold piping, from the crest."""
    e, w = 34, 34 * 2 + 128
    a = Art(w, h)
    x, y = a.x, a.y
    u = np.minimum(x, w - x)
    tail = np.minimum.reduce([y - 8, h - 2 - y, u - 2 - np.maximum(0, 11 - np.abs(y - (h + 6) / 2)) * .8, 26 - u])
    a.piece(tail, cols, "weave", bevel=2.5, contrast=.18, shade=-.3)
    main = np.minimum.reduce([y - 2, h - 8 - y, u - 16])
    a.piece(main, cols, "weave", bevel=3, contrast=.18, drop=2)
    for yy in (6.2, h - 12.2):
        a.flat(np.minimum(.9 - np.abs(y - yy), u - 18), "#f0c25e")
    a.save(name)


def pennant(name):
    """The guild's red banner, hung from its rod."""
    w, h = 26 * 2 + 128, 96
    a = Art(w, h)
    x, y = a.x, a.y
    d = np.minimum.reduce([x - 9, w - 9 - x, y - 6, h - 4 - y])
    a.piece(d, RED, "weave", bevel=3, contrast=.2)
    a.flat(np.minimum(1.1 - np.abs(d - 6), y - 14), "#f0c25e")
    a.piece(box(x, y, 2, 2, w - 2, 12, 3, .4, 2), OX, bevel=4)
    a.stud(6, 7, 4), a.stud(w - 6, 7, 4)
    a.save(name)


def window(name):
    """The inn's window: the speaker leans out between emerald shutters."""
    w, h = 236, 196
    a = Art(w, h)
    x, y = a.x, a.y
    for x0, x1, sd in ((3, 38, 1), (w - 38, w - 3, 5)):
        a.piece(box(x, y, x0, 12, x1, h - 22, 2, .5, sd), DOOR, along="y", bevel=3, seed=sd, contrast=.7)
        for yy in (38, h - 52):
            a.piece(box(x, y, x0 + 1, yy, x1 - 1, yy + 7, 2, .3, 3), BRASS, "metal", bevel=2.5, contrast=.25, drop=1.5)
    hole = -box(x, y, 50, 22, w - 50, h - 30, 1.5, 0)
    a.piece(np.minimum(box(x, y, 34, 6, w - 34, h - 14, 2, .6, 2), hole), OX, along="y", bevel=4, seed=2, drop=2)
    inner = -box(x, y, 55, 27, w - 55, h - 34, 1.5, 0)
    a.piece(np.minimum(box(x, y, 48, 20, w - 48, h - 28, 1.5, .3, 6), inner), OAK, bevel=2.5, seed=3, drop=1.5)
    a.piece(box(x, y, 24, h - 30, w - 24, h - 12, 2, .6, 8), CEDAR, bevel=5, seed=6, drop=2)
    a.save(name)


def slot(name, rim, floor, glow=False, ink=LINE):
    """One compartment of a wooden crate."""
    n = 64
    a = Art(n, n)
    d = box(a.x, a.y, 2, 2, n - 2, n - 2, 5, .3, 4)
    a.piece(d, rim, bevel=3, contrast=.5, seed=2, ink=ink)
    i = d - (4.5 if glow else 3.5)
    a.over(np.broadcast_to(np.array(ink, float), a.c.shape), np.clip((i + 1) * S + .5, 0, 1))
    fall = np.clip(1 - np.minimum(a.x - 7, (a.y - 7)) / 9, 0, 1) * .42
    a.over(ramp(.62 + (sample("wall", n, n) - .5) * .12 - fall + (.2 if glow else 0), floor), np.clip(i * S + .5, 0, 1))
    a.save(name)


def tablet(name):
    """The rune stone's face: chipped slate, a gold inlay and the dark glass inside."""
    c = 22
    n = c * 2 + 128
    a = Art(n, n)
    x, y = a.x, a.y
    d = box(x, y, 1.5, 1.5, n - 1.5, n - 1.5, 5, .8, 3)
    a.piece(np.minimum(d, -box(x, y, 13, 13, n - 13, n - 13, 3, 0)), SLATE, "crag", bevel=5, contrast=.5)
    a.piece(np.minimum(box(x, y, 11.5, 11.5, n - 11.5, n - 11.5, 3, 0), -box(x, y, 14.5, 14.5, n - 14.5, n - 14.5, 2, 0)), BRASS, "metal", bevel=1.6, contrast=.2, line=1)
    a.save(name)


def seamless(name, tex, cols, mid, amp):
    a = Art(128, 128)
    a.over(ramp(mid + (sample(tex, 128, 128) - .5) * amp, cols), np.ones_like(a.a))
    a.save(name)


def tag(name):
    """A wooden tag that hangs from the tool rail."""
    w, h = 62, 76
    a = Art(w, h)
    x, y = a.x, a.y
    for cx in (17, w - 17):
        a.piece(np.minimum(1.6 - np.abs(x - cx), 16 - y), SLATE, "metal", bevel=1.5, contrast=.1, line=1.2)
    a.piece(box(x, y, 3, 11, w - 3, h - 3, 6, .4, 3), PALE, bevel=4, contrast=.42, seed=3)
    a.save(name)


PIECES = {
    "wall": (frame, OX, 20, 48, 3.6), "sign": (frame, CEDAR, 13, 24, 2.6, 3),
    "beam": (crossbeam, CEDAR, 74, 52, (19, 31), .13), "rail": (crossbeam, CEDAR, 26, 30, (9, 17)),
    "btn": (board, CEDAR), "btn_green": (board, DOOR), "btn_gold": (board, BRASS, "metal", .18),
    "btn_pale": (board, PALE), "btn_red": (board, RED, "grain", .4),
    "card": (panel, PALE, "wall", .2, .16, None, SOFT), "card_pick": (panel, HONEY, "wall", .2, .16, EMERALD), "card_on": (panel, PALE, "wall", .2, .3, BRASS), "strip": (panel, OAK, "grain", .34, 0.),
    "plank": (plank, OAK, CEDAR), "plank_on": (plank, ("#d98a2c", "#ffc650", "#fff0a8"), RED),
    "post": (post,), "cap": (cap,), "foot": (foot,), "window": (window,), "tablet": (tablet,), "tag": (tag,), "pennant": (pennant,), "ribbon": (ribbon, TEAL),
    "slot": (slot, ("#a5745c", "#cf9a72", "#e6b98a"), PALE, False, SOFT), "slot_pick": (slot, EMERALD, HONEY, True), "slot_on": (slot, BRASS, ("#d9a24a", "#ffe6a0", "#fff8d8"), True),
    "plaster": (seamless, "wall", ("#d3b57c", "#f1dcab", "#fff3cf"), .56, .15), "glass": (seamless, "crag", ("#0b2630", "#12343f", "#1c4650"), .42, .3),
}


def make(name):
    fn, *args = PIECES[name]
    fn(name, *args)


if __name__ == "__main__":
    with ProcessPoolExecutor(4) as pool:
        list(pool.map(make, PIECES))
    print(len(PIECES), "pieces,", sum(f.stat().st_size for f in OUT.glob("*.webp")) // 1024, "KB")
