"""Codew Valley woodland squirrel, built with the existing character art kit.

Rebuild: powershell -File art/blender.ps1 art/scripts/squirrel.py
An independent wildlife asset: no gameplay code or other model is changed.
Front -Y, Z up, metres; body origin at the ground. Russet fur, cream bib,
the house oval eyes, rounded paws, a continuous sculpted plume and an acorn.
"""
import os
import sys
import math
import json
import importlib

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import common
import villagers_common as vc
importlib.reload(common)
importlib.reload(vc)
import bpy
import bmesh
from mathutils import Vector, Matrix
from common import Part, M, bm_tube
from villagers_common import S, sphere, frame


COLOURS = {
    "sq_fur": "#B47A4D", "sq_fur_light": "#C78E5D",
    "sq_fur_shadow": "#925E3D", "sq_tail": "#A86A40",
    "sq_tail_light": "#BD8553", "sq_cream": "#EAD7B3",
    "sq_muzzle": "#F0DEC1", "sq_ear": "#C9987E",
    "sq_nose": "#56392E", "sq_toe": "#81543A",
    "sq_acorn": "#BC8B4B", "sq_acorn_light": "#C99A59",
    "sq_cap": "#795A39", "sq_cap_light": "#A18152",
    "sq_leaf": "#788D48",
}


def ball(p, mat, c, radii, rot=(0, 0, 0), u=28, v=18):
    p.add(sphere(u, v), mat, M(c, rot) @ S(*radii), smooth=True)


def line(p, pts, mat, radius=0.002, segs=7):
    p.add(bm_tube(pts, radius, segs), mat, smooth=True)


def blob_between(p, mat, a, b, width, depth=None):
    a, b = Vector(a), Vector(b)
    p.add(sphere(24, 16), mat,
          frame((a + b) * 0.5, b - a) @ S(width, depth or width, (b - a).length * 0.5 + width * 0.6),
          smooth=True)


def body_mesh():
    p = Part("body")
    # Rounded pear shape: broad haunches, a small chest and no hard waist seam.
    profile = [(0.025, .058), (.095, .075), (.144, .125), (.159, .19),
               (.151, .255), (.132, .316), (.104, .369), (.072, .402), (.024, .417)]
    p.add(vc.lathe(profile, 40, ys=.86, cap_bottom=True, cap_top=True), "sq_fur", smooth=True)
    # The cream bib follows the torso surface rather than floating in front.
    bm = bmesh.new()
    rows = []
    for j in range(27):
        t = j / 26
        z = .088 + .302 * t
        rr = next((ra + (rb - ra) * (z - za) / (zb - za)
                   for (ra, za), (rb, zb) in zip(profile, profile[1:]) if za <= z <= zb), .05)
        half = .68 * math.sin(math.pi * t) ** .48
        row = []
        for i in range(21):
            a = -half + 2 * half * i / 20
            row.append(bm.verts.new(((rr + .0015) * math.sin(a),
                                     -(rr * .86 + .0018) * math.cos(a), z)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for i in range(20):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    p.add(bm, "sq_cream", smooth=True)
    return p


HC = (0, -.066, .514)
HEAD = vc.Head(HC, .202, .162, .174)


def head_mesh():
    p = Part("head")
    HEAD.skull(p, "sq_fur")
    # Soft cheek volumes echo Pip's rounded muzzle, with a shorter animal snout.
    for s in (-1, 1):
        ball(p, "sq_fur_light", (s * .132, -.153, .455), (.078, .086, .061))
        ball(p, "sq_muzzle", (s * .039, -.215, .454), (.059, .037, .037))
        # Upright squirrel ears, their darker inner bowls embedded in the outer ears.
        ball(p, "sq_fur", (s * .133, -.038, .677), (.051, .039, .087), (0, s * 13, s * -3))
        ball(p, "sq_ear", (s * .137, -.071, .685), (.029, .010, .054), (0, s * 13, 0))
        ball(p, "sq_fur_shadow", (s * .147, -.025, .742), (.019, .022, .039), (0, s * 12, 0), 18, 12)
        # A small fur flick on the cheek, never a spike or a separate furry ball.
        blob_between(p, "sq_fur_light", (s * .172, -.109, .458),
                     (s * .208, -.076, .466), .018, .021)
    # Tiny triangular button nose with softly rounded edges.
    nose = sphere(28, 18)
    for v in nose.verts:
        if v.co.y < 0:
            v.co.x *= .72 + .28 * ((v.co.z + 1) * .5)
    p.add(nose, "sq_nose", M((0, -.252, .472)) @ S(.024, .013, .017), smooth=True)
    # Quiet, closed W smile and one pair of small incisors.
    line(p, [(0, -.252, .463), (0, -.254, .452)], "sq_nose", .0018)
    for s in (-1, 1):
        line(p, [(s * .004, -.251, .452), (s * .012, -.250, .448),
                 (s * .022, -.247, .450), (s * .028, -.244, .455)], "sq_nose", .0018)
        p.box((.0105, .006, .014), (s * .006, -.249, .441), "white", bevel=.002, segs=2, smooth=True)
    # Subtle forehead fur, same sculpted language as the villagers' hair.
    for x, z, w in ((-.018, .678, .012), (.003, .687, .015), (.022, .675, .011)):
        ball(p, "sq_fur_light", (x, -.093, z), (w, .030, .013), (-12, 0, -18), 18, 10)
    return p


def eye_mesh(side):
    p = Part("eye_l" if side > 0 else "eye_r")
    # Reuse the exact oval and highlight from Codew Valley's shared character kit.
    HEAD.eye(p, side, x=.096, z=.017, w=.025, h=.035)
    return p


def arm_mesh(side):
    p = Part("arm_l" if side > 0 else "arm_r")
    shoulder = (side * .109, -.043, .350)
    elbow = (side * .139, -.122, .289)
    grip = (side * .076, -.191, .300)
    # Bent forelegs: slender shoulders lead into compact rounded paws.
    blob_between(p, "sq_fur", shoulder, elbow, .036)
    blob_between(p, "sq_fur_light", elbow, grip, .030)
    ball(p, "sq_fur_light", grip, (.035, .034, .038), (0, side * 18, side * 20))
    ball(p, "sq_fur_light", (side * .053, -.204, .317), (.014, .018, .021))
    # Two shallow toe marks are enough at gameplay distance.
    for dz in (-.008, .005):
        line(p, [(side * .068, -.222, .292 + dz), (side * .083, -.221, .292 + dz)],
             "sq_toe", .0013, 6)
    return p, shoulder


def leg_mesh(side):
    p = Part("leg_l" if side > 0 else "leg_r")
    pivot = (side * .108, .016, .160)
    ball(p, "sq_fur", (side * .126, .008, .118), (.071, .078, .099))
    ball(p, "sq_fur_light", (side * .113, -.069, .039), (.059, .100, .038), (0, 0, side * -7))
    for dx in (-.014, .009):
        x = side * .113 + dx
        line(p, [(x, -.159, .046), (x, -.144, .063), (x, -.123, .070)], "sq_toe", .0015, 6)
    return p, pivot


# An organic continuous centreline and cross section: no chain of tail spheres.
TAIL_CONTROLS = [
    ((0, .094, .137), .034, .035),
    ((.002, .214, .155), .067, .063),
    ((.012, .349, .225), .103, .095),
    ((.028, .444, .364), .136, .118),
    ((.042, .478, .537), .156, .134),
    ((.042, .439, .716), .160, .137),
    ((.031, .327, .846), .149, .127),
    ((.010, .178, .884), .121, .099),
    ((-.012, .064, .819), .080, .064),
    ((-.014, .047, .747), .034, .028),
    ((-.012, .064, .718), .003, .003),
]


def catmull(a, b, c, d, t):
    return .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t
                 + (-a + 3 * b - 3 * c + d) * t * t * t)


def tail_samples():
    samples = []
    controls = [(Vector(c), a, b) for c, a, b in TAIL_CONTROLS]
    for i in range(len(controls) - 1):
        for k in range(8):
            val = [catmull(controls[max(i - 1, 0)][j], controls[i][j], controls[i + 1][j],
                           controls[min(i + 2, len(controls) - 1)][j], k / 8) for j in range(3)]
            samples.append(tuple(val))
    samples.append((Vector(TAIL_CONTROLS[-1][0]), .003, .003))
    return samples


def tail_meshes():
    samples = tail_samples()
    rings = []
    for i, (c, width, depth) in enumerate(samples):
        tang = samples[min(i + 1, len(samples) - 1)][0] - samples[max(0, i - 1)][0]
        tang.normalize()
        across = Vector((1, 0, 0))
        normal = across.cross(tang).normalized()
        t = i / (len(samples) - 1)
        ring = []
        for j in range(32):
            a = 2 * math.pi * j / 32
            # Very shallow lengthwise fur flutes, fading out at both ends.
            ripple = 1 + .025 * math.sin(math.pi * t) * math.cos(7 * a + 2 * t)
            ring.append(c + ripple * (across * (math.cos(a) * width) + normal * (math.sin(a) * depth)))
        rings.append(ring)
    parts = []
    # Keep the plume continuous: splitting its rings makes visible AO/normal seams.
    # Its root pivot is sufficient for the game's rigid-part animation convention.
    for name, start, end in (("tail", 0, 80),):
        bm = bmesh.new()
        rr = [[bm.verts.new(v) for v in ring] for ring in rings[start:end + 1]]
        for i in range(len(rr) - 1):
            for j in range(32):
                k = (j + 1) % 32
                f = bm.faces.new((rr[i][j], rr[i + 1][j], rr[i + 1][k], rr[i][k]))
                f.smooth = True
        if start == 0:
            bm.faces.new(tuple(rr[0]))
        if end == len(rings) - 1:
            bm.faces.new(tuple(reversed(rr[-1])))
        p = Part(name)
        p.add(bm, "sq_tail", smooth=True)
        parts.append((p, samples[start][0]))
    return parts


def acorn_mesh():
    p = Part("acorn")
    c = Vector((0, -.192, .290))
    profile = [(.003, -.064), (.020, -.055), (.038, -.029), (.045, .003), (.041, .028), (.015, .035)]
    p.add(vc.lathe(profile, 28, cap_bottom=True, cap_top=True), "sq_acorn", M(c), smooth=True)
    ball(p, "sq_cap", c + Vector((0, 0, .029)), (.051, .050, .022), u=28, v=14)
    # Quiet diagonal hatching follows the cap's domed surface.
    for ring in range(3):
        z = .026 + ring * .008
        r = .050 * math.sqrt(max(.01, 1 - ((z - .029) / .022) ** 2))
        count = 16 - ring * 3
        for j in range(count):
            a = 2 * math.pi * (j + .45 * ring) / count
            pos = c + Vector((r * math.cos(a), r * math.sin(a), z))
            ball(p, "sq_cap_light", pos, (.0045, .0030, .0016), (0, 0, math.degrees(a) + 40), 10, 6)
    line(p, [c + Vector((0, 0, .045)), c + Vector((.001, .001, .059)),
             c + Vector((.009, .002, .066))], "sq_cap", .0055, 8)
    return p, c


def validate(objs):
    bpy.context.view_layer.update()
    meshes = [o for o in objs if o.type == 'MESH']
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    lo = [min(v[i] for v in pts) for i in range(3)]
    hi = [max(v[i] for v in pts) for i in range(3)]
    assert abs(lo[2]) < .002, ('feet must meet ground', lo)
    assert all(o.scale == Vector((1, 1, 1)) for o in objs), 'Unapplied scale'
    assert all(o.data.color_attributes.get('Col') for o in meshes), 'Missing vertex AO'
    assert all(o.parent for o in meshes if o.name != 'body'), 'Unparented part'
    assert not bpy.data.images, 'No image textures should be needed'
    report = {'triangles': common.tris(meshes), 'mesh_count': len(meshes),
              'bounds_blender': {'min': lo, 'max': hi},
              'size_metres': [round(b - a, 4) for a, b in zip(lo, hi)],
              'nodes': {o.name: {'parent': o.parent.name if o.parent else None,
                                'pivot': [round(v, 5) for v in o.matrix_world.translation]} for o in objs}}
    print('SQUIRREL_VALIDATED ' + json.dumps(report), flush=True)
    return report


def main():
    # This script is run in its own headless process; never in an unrelated live file.
    model = common.reset()
    print('INITIAL_SCENE', {'objects': len(bpy.context.scene.objects), 'collections': [c.name for c in bpy.context.scene.collection.children]}, flush=True)
    vc.palette(COLOURS)
    body = body_mesh().to_object(model, origin=(0, 0, 0))
    head = head_mesh().to_object(model, body, (0, -.027, .395))
    objs = [body, head]
    bpy.context.view_layer.update()
    for s in (-1, 1):
        eye = eye_mesh(s).to_object(model, head, HEAD.fpt(s * .096, .017)[0])
        arm, pivot = arm_mesh(s)
        arm = arm.to_object(model, body, pivot)
        leg, pivot = leg_mesh(s)
        leg = leg.to_object(model, body, pivot)
        objs += [eye, arm, leg]
    parent = body
    for part, pivot in tail_meshes():
        bpy.context.view_layer.update()
        parent = part.to_object(model, parent, pivot)
        objs.append(parent)
    p, pivot = acorn_mesh()
    objs.append(p.to_object(model, body, pivot))
    vc.tune_materials()
    common.setup_render((1200, 1200))
    bpy.context.view_layer.update()
    common.preview_rig(objs, azim=-38, elev=16, lens=65, margin=1.08)
    common.bake_ao(objs, samples=48, distance=.38, floor=.66)
    # A very gentle fur gradient; the plain material colours stay reusable in game.
    for ob in objs:
        if ob.type == 'MESH' and not ob.name.startswith('eye'):
            common.height_tint(ob, .01, .91, low=.90, high=1.0)
    report = validate(objs)
    common.export('squirrel.glb', objs)
    common.preview_materials()
    common.render(os.path.join(common.OUT_PREV, 'squirrel.png'))
    common.save_blend('squirrel')
    # Two extra views expose the face and the full tail contour for art review.
    common.preview_rig(objs, azim=-90, elev=8, lens=65, margin=1.06)
    common.render(os.path.join(common.OUT_PREV, 'squirrel_side.png'))
    common.preview_rig(objs, azim=0, elev=10, lens=65, margin=1.08)
    common.render(os.path.join(common.OUT_PREV, 'squirrel_front.png'))
    print('SQUIRREL_COMPLETE', report['triangles'], flush=True)


if __name__ == '__main__' or globals().get('RUN_MAIN'):
    main()
