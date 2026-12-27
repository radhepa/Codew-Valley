"""Look at each head from all around for bald patches and for hair poking through a hat.

    blender -b --factory-startup --python-exit-code 1 -P art/scripts/check_hair.py [-- ids...]

Rays run in from 144 directions, and count where they meet the head squarely. Where hair belongs the first thing they meet must not be
skin, and above the brim it must not be hair. Heights are those of the turnaround sheets.
"""
import sys
from collections import Counter
from math import atan2, cos, degrees, pi, radians, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from drawn_cast import TALLER, INKS, OWN, sculpt
from turn_patterns import patterns
from valley_cast import CAST

# ear: scalp above this row is covered from the temple (a bearing) back. nape: covered down to here behind the ears.
# brim (no skin may touch it): row of the hat's lower edge in front, at the side and behind.
HEADS = {
    "player": dict(ear=206, nape=246),
    "innkeeper": dict(ear=208, nape=252, crown=205, temple=84),     # bald on top, by design
    "merchant": dict(ear=232, nape=278, brim=(214, 227, 247)),
    "baker": dict(ear=262, nape=300, brim=(228, 240, 256)),
    "captain": dict(ear=200, nape=244),
    **{k: own.HEAD for k, own in OWN.items()},
}


def check(name):
    want, p = HEADS[name], patterns[name]
    head = sculpt(CAST[name])[1]
    scale = p.stature / (p.sole - p.top)
    rise = head.pivot.z * (1 - 1 / TALLER.get(name, 1))
    tree = BVHTree.FromPolygons(head.verts, head.polys)
    mid = Vector((0, 0, (p.sole - want["ear"]) * scale + rise))
    bald, poke = Counter(), Counter()
    for yaw in range(0, 360, 15):
        for pitch in (-28, -12, 5, 20, 45, 70):
            a, b = radians(yaw), radians(pitch)
            out = Vector((sin(a) * cos(b), -cos(a) * cos(b), sin(b)))
            right = Vector((cos(a), sin(a), 0))
            up = right.cross(out) * -1
            for i in range(-32, 33):
                for j in range(-32, 33):
                    hit, _, f, _ = tree.ray_cast(mid + out * 2000 + right * (i * 9) + up * (j * 9), -out)
                    if hit is None:
                        continue
                    y, bearing = p.sole - (hit.z - rise) / scale, abs(degrees(atan2(hit.x, -hit.y)))
                    skin = head.inks[f] == INKS[name]["skin"]
                    low = want["ear"] if want.get("temple", 72) < bearing <= 118 else want["nape"] if bearing > 126 else 0
                    facing = hit.x * out.x + hit.y * out.y > .5 * Vector((hit.x, hit.y)).length * cos(b)
                    if pitch < -20:
                        low = 0      # from far below, only the hairline at the rim counts
                    brim = 0
                    if "brim" in want:
                        front, side, back = want["brim"]
                        c = cos(radians(bearing))
                        brim = side + ((front if c > 0 else back) - side) * abs(c)
                    if skin and facing and want.get("crown", 0) < y < max(low, brim and brim + 3):
                        bald[round(bearing, -1), round(y, -1)] += 1
                    if "brim" in want and pitch > -20 and f < head.hat and not skin:     # from far below one looks up into the hat
                        if y < brim - 4:
                            poke[round(bearing, -1), round(y, -1)] += 1
    print("Hair", name, "bald", dict(bald.most_common(6)), "through the hat", dict(poke.most_common(6)), flush=True)
    return not bald and not poke


ids = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else list(HEADS)
assert all([check(k) for k in ids]), "bald patches or clipping"
