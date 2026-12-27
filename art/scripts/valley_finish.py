"""Street-facing detail for the last construction stage. Blender space, front = -Y."""
from math import cos, sin, tau
from random import Random

import bpy
from mathutils import Matrix, Vector as V

from valley_scenery import Shape, ornament


def climb(s, path, bloom, seed, size=1):
    """Folded leaves alternating along woody stems, with clustered five-petal flowers."""
    rng = Random(seed)
    for a, b in zip(path, path[1:]):
        a, b = V(a), V(b)
        s.beam(a, b, .029*size, 'leaf_deep', n=5)
        steps = max(1, round((b-a).length / (.137*size)))
        for j in range(steps):
            root = a.lerp(b, (j+.1)/steps)
            sign = (-1)**j
            for k in (1, -1):
                v = size*rng.uniform(.74, 1.18)
                end = root + V((sign*k*rng.uniform(.10, .29), -.133, rng.uniform(-.31, .06)))*v
                mid = root.lerp(end, .49)
                rib = mid + V((0, -.071*v, .018*v))
                across = V((end.z-root.z, 0, root.x-end.x)).normalized() * (.127*v)
                # Each leaf has two differently lit halves, pointed tip and a broad shoulder.
                for side, ink in ((-1, 'oak_moss'), (1, rng.choice(['oak', 'oak_bright', 'grass']))):
                    edge = mid + across*side
                    s.poly([root, edge, rib][::side], ink)
                    s.poly([rib, edge, end][::side], ink)
            if bloom and rng.random() < .32:
                p = root + V((sign*.06, -.187, -.061))*size
                for i in range(5):
                    t = i*tau/5 + j
                    s.gem(p + V((.074*cos(t), 0, .074*sin(t)))*size,
                          (.067*size, .046*size, .067*size), bloom, 4)
                s.gem(p + V((0, -.041*size, 0)), (.05*size, .038*size, .05*size), 'gold', 5)


def sheaf(s, x, y, z, scale):
    # A carved fan of three ears. Each grain catches the light on a different plane.
    for lean in (-1, 0, 1):
        def point(t, side=0):
            return V((x, y, z)) + V((t*lean*.32 + side, -abs(side)*.3, t*(1-.18*abs(lean))))*scale
        s.beam(point(-.08), point(1.06), .028*scale, 'brass', n=5)
        for i in range(6):
            t = .34 + i*.105
            s.beam(point(t), point(t+.15, (-1)**i*.114), .068*scale,
                   'gold' if i%2 else 'silk', .022*scale, 5)
    s.block((x, y-.04*scale, z+.14*scale), (.30*scale, .10*scale, .12*scale), 'wine')


def star(s, centre, radius, angle=0):
    across = V((cos(angle), sin(angle), 0))
    out = V((sin(angle), -cos(angle), 0))
    ring = [V(centre) + (across*cos(i*tau/8) + V((0, 0, sin(i*tau/8)))) *
            (radius if i%2 == 0 else .34*radius) for i in range(8)]
    for i, p in enumerate(ring):
        s.poly([p, ring[(i+1)%8], V(centre) + out*radius*.39], 'gold' if i%2 else 'silk')


def finishing_work(name, stage):
    # Remove only our previous pass. Source blends can already contain painted meshes.
    old = bpy.data.objects.get('street_detail')
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    s = Shape()
    if name == 'tavern':
        climb(s, [(-3.81,-3.02,.71), (-3.69,-3.04,2.28), (-3.85,-3.04,3.52),
                  (-3.63,-3.05,4.89), (-2.69,-3.04,4.92)], 'petal_pink', 49)
        climb(s, [(3.78,-3.04,5.01), (3.74,-3.05,4.19), (3.91,-3.06,3.5)], 'petal_pink', 37)
        for x in (-2.12, 2.12):
            climb(s, [(x-.58,-3.23,1.43), (x+.53,-3.24,1.4)], 'petal_yellow', 5+int(x), .74)
    elif name == 'bakery':
        # A ridge finial, clear of the projecting roof over the door.
        s.section((-2.2,0,5.23), [(0,.22,.22),(.31,.16,.16),(.39,.09,.09)], 'bronze', 8)
        sheaf(s, -2.2,0,5.57,1.03)
        climb(s, [(-2.91,-2.62,.37), (-2.83,-2.61,1.38), (-2.95,-2.6,2.41)], 'petal_white', 72)
    elif name == 'mill':
        # Keep behind the plane of the turning sails.
        for side in (-1, 1):
            start = len(s.verts)
            s.block((0,-2.71,4.01), (.56,.065,.83), 'cobalt')
            sheaf(s, 0,-2.76,3.71,.59)
            turn = Matrix.Rotation(side*tau/16, 3, 'Z')
            s.verts[start:] = [turn @ V(p) for p in s.verts[start:]]
    elif name == 'dock':
        # Marlo's net floats, hung to dry in a shallow catenary over the door.
        last = None
        for i in range(13):
            p = V(((i-6)*.23, -1.776, 2.72+.012*(i-6)**2))
            if last is not None:
                s.beam(last, p, .024, 'rope', n=5)
            last = p
            if i%2:
                ink = ['vermillion','jade','cobalt'][i%3]
                s.section(p, [(-.24,.032,.032),(-.17,.096,.096),(-.08,.096,.096),(0,.046,.046)],
                          lambda _, j: 'canvas' if j == 1 else ink, 7)
            elif i in (0,12):
                s.beam(p, p+V((0,.24,0)), .058, 'brass')
    elif name == 'market':
        # Open the view to the well and Myriam between the entrance planters.
        for key in ('standard', 'banner_crest'):
            obj = bpy.data.objects[key]
            if not obj.get('at_entrance'):
                obj.location.x += 4.32
                obj['at_entrance'] = True
        for x in (-2,2):
            climb(s, [(x-.29,-5.49,.58), (x+.33,-5.48,.61)], 'petal_pink', 37+int(x), .91)
    elif name == 'forge':
        # A pair of iron smith's hammers, hung either side of the gable vent.
        for d in (-1,1):
            x = d*1.17
            s.beam((x+d*.29,-2.22,3.34), (x-d*.18,-2.22,4.12), .063, 'brass', n=6)
            s.block((x-d*.13,-2.25,4.03), (.68,.17,.265), 'iron', (0,-d*31,0))
            s.block((x-d*.13,-2.35,4.03), (.15,.05,.276), 'bronze', (0,-d*31,0))
            for direction in (-1,1):
                s.block((x-d*.13+direction*.29,-2.25,4.03+d*direction*.174),
                        (.11,.214,.287), 'quartz', (0,-d*31,0))
    elif name == 'library':
        climb(s, [(3.31,-4.28,2.29), (2.88,-4.02,3.26), (3.1,-4.17,4.67),
                  (2.67,-3.72,5.41), (2.86,-3.95,6.29)], 'bluebell', 23, .89)
        climb(s, [(-3.46,-3.09,5.96), (-3.34,-3.15,4.84), (-3.53,-3.17,3.58)], None, 83)
    elif name == 'apothecary':
        climb(s, [(-2.34,-2.13,.36), (-2.47,-2.14,1.44), (-2.38,-2.12,2.63),
                  (-1.63,-2.15,2.62)], 'bluebell', 24)
        climb(s, [(5.32,-1.61,.44), (5.28,-1.61,1.54), (5.32,-1.61,2.13)], 'petal_white', 30, .8)
    elif name == 'townhall':
        duplicate = bpy.data.objects.get('council_loft')
        if duplicate:
            bpy.data.objects.remove(duplicate, do_unlink=True)
        climb(s, [(-1.8,-4.52,4.03), (-.43,-4.55,3.93), (.71,-4.55,4.05),
                  (1.87,-4.52,3.99)], 'petal_yellow', 45)
        climb(s, [(7.47,-3.61,.74), (7.3,-3.65,2.09), (7.42,-3.64,4.0)], None, 14)
    elif name == 'clocktower':
        for d in (-1,1):
            for z in (8.48,10.62):
                star(s, (1.11*d,-1.67,z), .282)
            s.block((d*1.14,-1.55,6.34), (.36,.093,2.13), 'jade')
            for z in (5.39,7.29):
                s.block((d*1.14,-1.61,z), (.39,.07,.082), 'brass')
            ornament(s, (d*1.14,-1.617,6.34), .167)
        climb(s, [(1.47,-1.67,.69), (1.36,-1.66,2.15), (1.51,-1.65,3.54),
                  (1.13,-1.64,4.07)], 'petal_white', 8, .92)
    elif name == 'guildhall':
        for d in (-1,1):
            climb(s, [(d*4.38,-2.96,.4), (d*4.44,-2.98,1.5),
                      (d*4.35,-2.99,2.97)], None, 18+int(d))
    elif name == 'observatory':
        # Gilt constellations in the gallery rail, readable from the hillside.
        for i in range(12):
            a = i*tau/12
            p = V((3.32*sin(a), -3.32*cos(a), 6.04))
            s.beam(p, p+V((-.14*sin(a), .14*cos(a), 0)), .141, 'patina', n=8)
            star(s, p, .293, a)
    return s.finish('street_detail', parent=stage)
