"""Codew Valley dollhouses. See art/specs/interiors.md for layout conventions."""
from collections import deque
from contextlib import contextmanager
import json
from math import sin, cos, radians, tau, pi, atan2, hypot, dist, tan
import os
from random import Random
import struct

import bpy
from mathutils import Matrix, Vector as V
import common
from valley_scenery import Shape, bract, ornament
from valley_world import ART, COLORS, DISTRICT, paint

MODELS = ART.parent / 'public' / 'models'
SIDES = (-1, 1)
ROOM_COLORS = dict(board_honey='bd7841', board_russet='9b542e', glow_ember='df3914', glow_fire='ff6316')


class Room(Shape):
    """Draw in Blender metres. Faces -Y at yaw 0, +X at 90. Floors are z=0."""

    def __init__(self, building, width=10, depth=8):
        if not bpy.app.background:
            raise RuntimeError('Run room scripts in background Blender only')
        super().__init__()
        self.model = common.reset()
        self.root = common.empty('room', self.model)
        self.name = building
        self.width, self.depth = width, depth
        self.frame = Matrix.Identity(4)
        self.solids = []
        self.layers = []

    @contextmanager
    def at(self, x, y, z=0, yaw=0, scale=1, solid=None):
        """Local frame for a group, optionally enclosing it in one collision box."""
        parent = self.frame
        local = common.M((x, y, z), (0, 0, yaw), scale)
        self.frame = parent @ local
        first = len(self.verts)
        yield
        if solid:
            self.collider(solid, *bounds([self.frame @ V(p) for p in self.verts[first:]]))
        self.verts[first:] = [local @ V(p) for p in self.verts[first:]]
        self.frame = parent

    def layer(self, name):
        """Finish a batch in world space, leaving empty shape buffers for the next."""
        if self.frame != Matrix.Identity(4):
            raise ValueError('Call layer() outside at()')
        if self.faces:
            self.layers.append(self.finish(name, parent=self.root))
            super().__init__()

    def collider(self, name, lo, hi):
        """World-space axis-aligned min and max corners, wireframe in the source."""
        if any(a >= b for a,b in zip(lo,hi)):
            raise ValueError('Invalid collider bounds '+name)
        box = Shape()
        box.block((V(lo)+V(hi))/2, V(hi)-V(lo), 'iron')
        ob = box.finish(f'col_{name}_{len(self.solids)+1:02d}')
        ob.data.materials.clear()
        ob.display_type = 'WIRE'
        ob.hide_render = True
        self.solids.append(ob)

    def marker(self, name, x, y, z, yaw=0):
        if name in self.model.objects:
            raise ValueError('Duplicate room node ' + name)
        ob = common.empty(name, self.model, loc=self.frame @ V((x, y, z)))
        ob.rotation_euler.z = self.frame.to_euler().z + radians(yaw)
        ob.empty_display_size = .17
        return ob

    def spot(self, role, x, y, yaw=0):
        return self.marker('spot_'+role, x, y, 0, yaw)

    def light(self, name, x, y, z):
        return self.marker('light_'+name, x, y, z)

    def timber(self, a, b, width=.13, ink='wood_dark', depth=None):
        """Rectangular brace in the local XZ plane."""
        delta = V(b)-V(a)
        self.block((V(a)+V(b))/2, (width, depth or width, delta.length), ink,
                   (0, atan2(delta.x, delta.z)*360/tau, 0))

    def floor(self, kind):
        w, d = self.width, self.depth
        rng = Random(932)
        step, length, grouting, inks = {
            'planks': (.34, 2.55, 'wood_dark', ['wood', 'wood', 'board_honey', 'board_russet']),
            'flagstones': (.60, .91, 'stone_dark', ['crag_light', 'crag_grey', 'quartz']),
            'tiles': (.53, .53, 'stone_mid', ['crag_light', 'stone_warm']),
        }[kind]
        self.block((0, 0, -.104), (w, d, .191), grouting)
        rows = round(d/step)
        for j in range(rows):
            y = -d/2+j*d/rows
            n = round(w/length)
            cuts = [-w/2 + w*i/n for i in range(n+1)]
            if kind == 'planks':
                for i in range(1, n):
                    cuts[i] += rng.uniform(-.28, .28)*length + (-1)**j*.14*length
            elif kind == 'flagstones' and j%2:
                cuts[1:-1] = [x+w/(2*n) for x in cuts[:-1]]
            for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
                ink = inks[(i+j)%2] if kind == 'tiles' else rng.choice(inks)
                # Keep the walking surface flat. The foundation shows in the joints.
                x0, x1, y0, y1 = a+.007, b-.007, y+.007, y+d/rows-.007
                self.poly([(x0,y0,0),(x1,y0,0),(x1,y1,0),(x0,y1,0)], ink)
        self.layer('floor')

    def window(self, x, z=1.72, w=1.22, h=1.22, trim='door'):
        with self.at(x, 0, z):
            self.block((0, -.042, 0), (w+.18, .11, h+.17), 'wood_dark')
            self.block((0, -.105, 0), (w, .028, h), 'glass')
            for i in (-1, 0, 1):
                t = .085 if i else .048
                self.block((w*i/2, -.135, 0), (t, .076, h+.08), 'wood_light')
                self.block((0, -.147, h*i/2), (w, .065, t), 'wood_light')
            self.block((0, -.129, -h/2-.09), (w+.39, .34, .113), 'wood')
            self.block((0, -.12, h/2+.106), (w+.29, .21, .09), trim)
            for s in SIDES:
                self.block((s*w*.36, -.111, -h/2-.23), (.105, .189, .2), 'wood_mid')

    def wall(self, length, style, windows, trim, bays):
        stone = style == 'stone'
        if style not in ('stone', 'timber'):
            raise ValueError('Unknown wall style ' + style)
        self.block((0, .092, 1.56), (length, .184, 3.12), 'stone' if stone else 'plaster')
        for h, height, depth, ink in [
            (.166, .33, .14, 'stone_mid' if stone else 'wood_mid'),
            (.37, .082, .19, 'stone_light' if stone else 'wood'),
            (2.941, .08, .154, trim), (3.105, .25, .31, 'wood_dark')]:
            self.block((0, .022, h), (length, depth, height), ink)
        for i in range(bays+1):
            x = length*(i/bays-.5)
            if any(abs(x-u)<.86 for u in windows):
                continue
            self.block((x, -.027, 1.51), (.204, .245, 3.02), 'stone_mid' if stone else 'wood_dark')
            self.block((x, -.037, 2.895), (.31, .28, .139), 'stone_light' if stone else 'wood_mid')
            for s in SIDES:
                if 0 <= i+s <= bays and all(abs(x+.44*s-u)>.99 for u in windows):
                    self.timber((x, -.041, 2.19), (x+.79*s, -.041, 3), .129)
        for u in windows:
            self.window(u, trim=trim)

    def shell(self, floor='planks', walls='timber', back=(), left=(), right=(),
              trim='door', mat='wine', gap=1.75):
        """Window offsets are world x (back) and world y (left/right)."""
        if gap < 1 or gap > self.width-.5:
            raise ValueError('Exit needs at least 0.9 m clear between posts')
        self.floor(floor)
        w, d = self.width, self.depth
        for s in SIDES:
            length = (w-gap)/2
            x = s*(w+gap)/4
            self.block((x, -d/2, .107), (length, .214, .24), 'stone_mid')
            self.block((x, -d/2, .269), (length, .26, .096), 'wood_dark')
            self.block((s*(gap/2+.063), -d/2, .21), (.19, .28, .42), 'wood')
            self.block((s*(gap/2+.063), -d/2, .423), (.213, .306, .055), trim)
        self.block((0, -d/2, .005), (gap-.07, .32, .036), 'wood_light')
        self.layer('front_wall')
        with self.at(0, d/2):
            self.wall(w, walls, back, trim, 4)
        for s, windows in [(-1, left), (1, right)]:
            with self.at(s*w/2, 0, yaw=-s*90):
                self.wall(d, walls, [-s*y for y in windows], trim, 3)
        # The two visible cut ends carry square end-grain plugs.
        for s in SIDES:
            self.block((s*(w/2+.019), -d/2-.029, 3.103), (.277,.064,.224), 'endgrain')
        self.layer('frame')
        self.rug(0, -d/2+.675, gap-.12, .87, mat)
        self.marker('door', 0, -d/2+.74, 0, 180)

    def rug(self, x, y, w, d, ink='wine', edge='silk', yaw=0, z=.008):
        with self.at(x, y, z, yaw):
            for i, (border, color) in enumerate([(0, ink), (.061, edge), (.1, ink)]):
                a, b = w/2-border, d/2-border
                self.poly([(-a,-b,.003*i),(a,-b,.003*i),(a,b,.003*i),(-a,b,.003*i)], color)
            for s in SIDES:
                for j in range(int(w/.107)):
                    u = .107*(j-(int(w/.107)-1)/2)
                    self.poly([(u+dx,s*(d/2+dy),-.002) for dx,dy in
                               [(-.026,0),(.026,0),(.026,.064),(-.026,.064)]][::s], edge)
                for t in SIDES:
                    self.block((s*(w/2-.171), t*(d/2-.171), .007), (.086, .086, .007), edge, (0,0,45))

    def table(self, x, y, w=1.5, d=.86, h=.76, yaw=0, ink='wood'):
        with self.at(x, y, yaw=yaw, solid='table'):
            for s in SIDES:
                u = s*(w/2-.176)
                for t in SIDES:
                    v = t*(d/2-.145)
                    self.block((u, v, (h-.09)/2), (.124,.129,h-.09), 'wood_mid')
                    self.block((u, v, .094), (.153,.159,.103), 'wood')
                self.block((u,0,.215), (.095,d-.14,.094), 'wood')
                self.block((0,s*(d/2-.134),h-.16), (w-.23,.089,.132), 'wood_dark')
            self.block((0,0,.22), (w-.11,.106,.116), 'wood_mid')
            for i in (-1,0,1):
                self.block((0,i*d/3,h-.056), (w,d/3-.009,.112), ink)

    def stool(self, x, y, h=.49, ink='wood_light', yaw=0):
        with self.at(x, y, yaw=yaw, solid='stool'):
            for i in range(3):
                a = i*tau/3
                self.beam((.19*sin(a),.19*cos(a),.012),(.123*sin(a),.123*cos(a),h-.08),
                          .045,'wood_mid',.061,5)
            self.section((0,0,h), [(-.123,.21,.21),(-.085,.248,.248),(-.02,.248,.248),(0,.22,.22)],
                         lambda i,j: 'wood_dark' if j==0 else ink, 9)

    def chair(self, x, y, yaw=0, ink='door'):
        with self.at(x, y, yaw=yaw, solid='chair'):
            for s in SIDES:
                self.block((s*.201,-.191,.222), (.078,.078,.444), 'wood_mid')
                self.block((s*.201,.192,.504), (.081,.082,1.008), 'wood_mid')
                self.block((s*.201,0,.173), (.054,.39,.056), 'wood')
            self.block((0,0,.442), (.523,.496,.086), 'wood')
            self.block((0,.192,.853), (.381,.069,.199), ink)
            self.block((0,.192,.998), (.515,.104,.066), 'wood')
            ornament(self, (0,.15,.854), .068)

    def shelf(self, x, y, z, w, d=.34, yaw=0):
        """Floating shelf with top at z and rear edge at y."""
        with self.at(x, y, z, yaw):
            self.block((0,-d/2,-.043), (w,d,.086), 'wood')
            self.block((0,-d,-.074), (w+.028,.053,.065), 'wood_mid')
            for s in SIDES:
                self.block((s*w*.365,-.108,-.165), (.094,.274,.081), 'wood_dark', (-40,0,0))

    def cupboard(self, x, y, w=1.5, d=.53, h=1, yaw=0, ink='door'):
        with self.at(x, y, yaw=yaw, solid='cupboard'):
            self.block((0,0,h/2), (w-.08,d-.08,h-.086), 'wood_mid')
            for z in (.065,h-.055):
                self.block((0,0,z), (w,d,.13 if z<.1 else .11), 'wood')
            for s in SIDES:
                self.block((s*w*.227,-d/2,h/2), (w*.43,.052,h-.285), ink)
                self.block((s*w*.226,-d/2-.027,h/2), (w*.34,.025,h-.401), 'wood')
                self.gem((s*.076,-d/2-.064,h*.57), (.045,.057,.046), 'brass', 5)
                for dz in SIDES:
                    self.block((s*w*.409,-d/2-.046,h/2+dz*(h/2-.23)), (.14,.027,.059), 'iron')

    def bed(self, x, y, yaw=0, quilt='wine', solid=True):
        """1.22 x 2.04 m, pillow at local +Y."""
        with self.at(x, y, yaw=yaw, solid='bed' if solid else None):
            self.block((0,0,.244), (1.13,2,.209), 'wood_mid')
            self.block((0,0,.423), (1.088,1.87,.194), 'canvas')
            for s in SIDES:
                h = .946 if s==1 else .537
                self.block((0,s*.952,h*.62), (1.1,.097,h*.62), 'wood')
                for t in SIDES:
                    self.block((t*.551,s*.952,h/2), (.109,.119,h), 'wood_dark')
                    self.gem((t*.551,s*.952,h), (.076,.076,.089), 'brass', 5)
            self.block((0,-.255,.467), (1.152,1.337,.202), quilt)
            self.block((0,.331,.569), (1.161,.18,.067), 'white')
            for y0 in (-.775,-.678,.138):
                self.block((0,y0,.561), (1.16,.045,.03), 'silk')
            self.section((0,.648,.515), [(0,.418,.144),(.086,.49,.225),(.162,.413,.173),
                                          (.187,.258,.103)], 'white', 8)
            for u in (-.3,0,.3):
                self.block((u,-.245,.57), (.194,.194,.009), 'silk', (0,0,45))
                self.block((u,-.245,.578), (.118,.118,.009), quilt, (0,0,45))

    def crate(self, x, y, z=0, size=.7, yaw=0, solid=True):
        with self.at(x, y, z, yaw, size, 'crate' if solid else None):
            self.block((0,0,.49), (.92,.92,.978), 'wood_light')
            for s in SIDES:
                for t in SIDES:
                    self.block((.445*s,.445*t,.5), (.112,.112,1), 'wood_mid')
                for h in (.079,.921):
                    self.block((0,s*.464,h), (.81,.06,.116), 'wood')
                    self.block((s*.464,0,h), (.06,.81,.116), 'wood')
                self.block((0,s*.466,.499), (.992,.075,.116), 'wood', (0,45*s,0))
                self.block((s*.228,0,.983), (.096,.878,.034), 'wood')

    def barrel(self, x, y, z=0, scale=1, yaw=0, solid=True):
        with self.at(x, y, z, yaw, scale, 'barrel' if solid else None):
            self.section((0,0,0), [(0,.305,.305),(.2,.35,.35),(.454,.371,.371),
                                   (.71,.35,.35),(.91,.305,.305)],
                         lambda i,j: 'wood' if i%3 else 'board_honey', 10, cap='wood_mid')
            for z0,r,k in [(.115,.34,.019),(.733,.359,-.019)]:
                self.section((0,0,z0), [(0,r,r),(.07,r+k,r+k)], 'iron',10)
            self.section((0,0,.902), [(0,.278,.278),(.02,.278,.278)], 'wood', 10)
            self.beam((.156,0,.919),(.156,0,.956),.044,'wood_light',n=6)

    def lamp(self, x, y, z, scale=1, light=None):
        """Standing hexagonal hooded lantern. Use a bracket when wall mounted."""
        with self.at(x, y, z, scale=scale):
            self.section((0,0,0), [(0,.166,.166),(.069,.16,.16),(.094,.126,.126),
                                   (.385,.126,.126),(.411,.191,.191),(.544,.055,.055)],
                         lambda i,j: 'glow' if j==2 else 'iron',6)
            for j in range(6):
                a = tau*j/6
                self.block((.127*sin(a),-.127*cos(a),.239), (.028,.028,.309), 'iron')
            self.beam((0,0,.541),(0,0,.6),.041,'gold',n=6)
            if light:
                self.light(light, 0,-.244,.26)

    def candle(self, x, y, z, h=.196):
        self.beam((x,y,z),(x,y,z+.036),.088,'brass',.104,7)
        self.beam((x,y,z+.033),(x,y,z+h),.053,'canvas',n=6)
        self.section((x,y,z+h), [(0,.017,.017),(.043,.039,.036),(.147,.004,.005,.027,0)], 'glow',5)

    def books(self, x, y, z, n=5, yaw=0):
        """A run of upright volumes, starting with spine centred at x."""
        with self.at(x, y, z, yaw):
            for i in range(n):
                h = (.325,.29,.376,.36)[i%4]
                ink = ('wine','door','wood_mid','cobalt','iris','jade')[i%6]
                self.block((i*.097,0,h/2), (.09,.239,h), ink)
                self.block((i*.097,0,h-.005), (.067,.209,.014), 'canvas')
                for v in (.059,h-.058):
                    self.block((i*.097,-.12,v), (.092,.011,.019), 'brass')

    def pot(self, x, y, z, scale=1, ink='brick', fill='soil_dark'):
        with self.at(x, y, z, scale=scale):
            self.section((0,0,0), [(0,.148,.148),(.058,.196,.196),(.217,.239,.239),
                                   (.335,.207,.207),(.355,.246,.246),(.414,.246,.246),
                                   (.414,.191,.191),(.379,.189,.189)], ink, 9, cap=fill)

    def plant(self, x, y, z=0, scale=1, ink='brick', flowers='petal_pink', solid=False):
        with self.at(x, y, z, scale=scale, solid='plant' if solid else None):
            self.pot(0,0,0,ink=ink)
            for i in range(13):
                bract(self,(0,0,.39),i*2.4,.375-.012*i,.099,.031*i+.02,
                      ('leaf_deep','oak','grass_light','grass_dark')[i%4])
            if flowers:
                for x0,y0,h in ((-.16,-.05,.756),(.046,.094,.856),(.154,-.112,.708)):
                    self.beam((0,0,.39),(x0,y0,h),.014,'leaf_deep',n=4)
                    for j in range(5):
                        a = j*tau/5
                        self.gem((x0+.062*cos(a),y0,h+.062*sin(a)),(.049,.034,.05),flowers,4)
                    self.gem((x0,y0-.029,h),(.043,.032,.044),'gold',4)

    def fireplace(self, x, y, yaw=0, light='hearth'):
        """2.46 m stone fire surround. Rear edge y, mantel at 1.89."""
        with self.at(x, y, yaw=yaw, solid='hearth'):
            self.block((0,-.577,.085), (2.46,1.154,.17), 'stone_dark')
            self.block((0,-.098,.896), (2.072,.196,1.51), 'ink')
            for s in SIDES:
                for i in range(4):
                    self.block((s*.907,-.442,.305+i*.281), (.446+i%2*.056,.82,.274),
                               ['stone_mid','stone','stone_warm'][i%3])
            # Voussoirs cut on elliptical radii with a dropped keystone.
            for i in range(9):
                a, b = pi*(i+.027)/9, pi*(i+.973)/9
                bottom = .26 if i==4 else .32
                ring = [(.68*cos(t),1.164+bottom*sin(t)) for t in (a,b)]
                ring += [(1.135*cos(t),1.21+.519*sin(t)) for t in (b,a)]
                self.loft([[(u,v,h) for u,h in ring[::-1]] for v in (0,-.88-.034*(i%2==0))],
                          'stone_light' if i==4 else ('stone' if i%2 else 'stone_warm'))
            self.block((0,-.38,1.622), (2.197,.76,.23), 'stone_dark')
            self.block((0,-.466,1.801), (2.419,.932,.178), 'wood_mid')
            self.block((0,-.934,1.844), (2.426,.055,.074), 'wood')
            self.loft([[(-w,-d,h),(w,-d,h),(w,0,h),(-w,0,h)]
                       for w,d,h in [(1.08,.627,1.89),(.71,.42,2.566),(.71,.42,3.216)]], 'stone')
            self.block((0,-.25,3.215), (1.56,.54,.144), 'stone_light')
            for i in range(5):
                self.block(((i-2)*.441,-.963,.184), (.431,.347,.057), 'stone_warm' if i%2 else 'stone')
            for j in range(4):
                u = (j-1.5)*.245
                self.beam((u-.126,-.918,.31),(u+.121,-.222,.298),.094,'wood_dark',n=7,cap='wood')
            self.beam((-.578,-.675,.403),(.578,-.613,.418),.079,'glow_ember',n=8)
            for i,h in enumerate((.39,.64,.488,.794,.362,.561,.317)):
                self.section(((i-3)*.156,-.584+.088*(-1)**i,.356),
                             [(0,.097,.081),(.31*h,.134,.105),(.62*h,.068,.051,.052,0),
                              (h,.007,.006,-.058,0)], 'glow' if i%2==0 else 'glow_fire', 5)
            if light:
                self.light(light,0,-1.005,.744)

    def export(self, cast=None, pitch=29, crowd=None):
        self.layer('fittings')
        palette = COLORS | DISTRICT.get(self.name, {}) | ROOM_COLORS
        for layer in self.layers:
            missing = {m.name for m in layer.data.materials if m.name not in palette
                       and not m.name.startswith('glow')}
            if missing:
                raise ValueError(f'Unknown Valley pigments {missing}')
        bpy.context.view_layer.update()
        validate(self.model)
        common.bake_ao(self.layers, samples=12, distance=.85, floor=.53)
        COLORS.update(ROOM_COLORS)
        paint(self.name, self.layers)
        name = 'interior_'+self.name
        path = MODELS/(name+'.glb')
        bpy.ops.object.select_all(action='DESELECT')
        for obj in self.model.objects:
            obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True,
                                  export_yup=True, export_vertex_color='ACTIVE', export_animations=False,
                                  export_cameras=False, export_lights=False, export_texcoords=True)
        check_file(path, self.model)
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.preferences.filepaths.save_version = 0
        common.save_blend(name)
        if cast is not None:
            preview(name, self.model, cast, pitch, crowd)


def bounds(points):
    return [V([fn(p[i] for p in points) for i in range(3)]) for fn in (min,max)]


def validate(model):
    """Read the actual Blender nodes, not layout metadata."""
    nodes = model.objects
    required = ['room','door','floor','frame','front_wall','spot_host','spot_bed']
    required += [f'spot_guest_{i:02d}' for i in range(1,5)]
    missing = [name for name in required if name not in nodes]
    if missing:
        raise ValueError(f'Missing nodes {missing}')
    if nodes['room'].type!='EMPTY' or any(o.type!='EMPTY' for o in nodes if o.name.startswith('light_')):
        raise ValueError('room and light_* must be empties')
    if sum(o.name.startswith('light_') for o in nodes)>4:
        raise ValueError('At most four room lights')

    def extents(o):
        return bounds([o.matrix_world @ V(p) for p in o.bound_box])

    lo, hi = extents(nodes['floor'])
    if not (9<=hi.x-lo.x<=12 and 7<=hi.y-lo.y<=9 and abs(hi.z)<.001 and
            abs(lo.x+hi.x)<.001 and abs(lo.y+hi.y)<.001):
        raise ValueError(f'Invalid floor bounds {lo}, {hi}')
    if not 3 <= extents(nodes['frame'])[1].z <= 3.4:
        raise ValueError('Frame should be 3 to 3.4 m high')
    if extents(nodes['front_wall'])[1].z > .5:
        raise ValueError('Front wall must be at most 0.5 m')
    obstacles = []
    spots = {}
    for o in nodes:
        if o.name.startswith('col_'):
            obstacles.append(extents(o))
        elif o.name.startswith('spot_') or o.name=='door':
            x,y,z = o.matrix_world.translation
            if o.type!='EMPTY' or abs(z)>.001:
                raise ValueError(o.name+' must be an empty at floor level')
            for key, p in spots.items():
                if dist(p,(x,y))<.89999:
                    raise ValueError(f'{o.name} too close to {key}')
            spots[o.name] = (x,y)
        elif o.type=='MESH' and o.parent!=nodes['room']:
            raise ValueError(o.name+' must be a child of room')

    def free(x,y,r):
        if not (lo.x+r <= x <= hi.x-r and lo.y+r <= y <= hi.y-r):
            return False
        return all(hypot(max(a.x-x,0,x-b.x),max(a.y-y,0,y-b.y))>=r for a,b in obstacles)

    # Flood a 10 cm lattice from the precise door position. Also check that a
    # broader 90 cm passage leads to within one step of each standing place.
    x0,y0 = spots['door']
    if abs(x0)>.01 or y0-lo.y>1.2:
        raise ValueError('door must be just inside the centre exit')
    for radius in (.35,.45):
        if not free(x0,y0,radius):
            raise ValueError('Blocked door')
        queue = deque([(0,0)])
        seen = {(0,0)}
        reached = set()
        while queue:
            i,j = queue.popleft()
            reached.add((i,j))
            for p in ((i-1,j),(i+1,j),(i,j-1),(i,j+1)):
                if p not in seen and free(x0+.1*p[0],y0+.1*p[1],radius):
                    queue.append(p)
                seen.add(p)
        for name,(x,y) in spots.items():
            if not free(x,y,.35):
                raise ValueError(f'{name} obstructed at {x}, {y}')
            if not any(hypot(x0+.1*i-x,y0+.1*j-y)<.148 for i,j in reached):
                raise ValueError(f'{name} unreachable for radius {radius}')


def check_file(path, model):
    with path.open('rb') as f:
        f.seek(12)
        length, = struct.unpack('<I4x', f.read(8))
        doc = json.loads(f.read(length))
    missing = {o.name for o in model.objects} - {n['name'] for n in doc['nodes']}
    if missing:
        raise ValueError(f'GLB lost nodes {missing}')
    triangles = 0
    for mesh in doc['meshes']:
        for p in mesh['primitives']:
            triangles += doc['accessors'][p['indices']]['count']//3
            if not mesh['name'].startswith('col_') and not {'TEXCOORD_0','COLOR_0'} <= p['attributes'].keys():
                raise ValueError('Missing paint on '+mesh['name'])
    print(path.name, triangles,'triangles,', path.stat().st_size,'bytes',flush=True)
    if triangles > 25000 or path.stat().st_size > 1500000:
        print('WARNING: room exceeds the recommended geometry or size budget')


def preview(name, model, cast, pitch=29, crowd=None):
    """Blender stand-in for game lighting. Import the actual cast only after saving."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    quick = os.getenv('ROOM_DRAFT')
    sc.cycles.samples = 3 if quick else 5
    sc.cycles.max_bounces = 2
    sc.cycles.use_denoising = True
    sc.render.threads_mode = 'FIXED'
    sc.render.threads = 6
    sc.render.resolution_x, sc.render.resolution_y = (1030,500) if quick else (1545,750)
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.view_transform = 'Standard'
    sc.world.use_nodes = True
    tree = sc.world.node_tree
    bg = next(n for n in tree.nodes if n.type=='BACKGROUND')
    ray = tree.nodes.new('ShaderNodeLightPath')
    mix = tree.nodes.new('ShaderNodeMixRGB')
    mix.inputs[1].default_value = (.71,.77,1,1)
    mix.inputs[2].default_value = (.029,.021,.051,1)
    tree.links.new(ray.outputs['Is Camera Ray'], mix.inputs[0])
    tree.links.new(mix.outputs[0], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = .64
    cam = bpy.data.cameras.new('Game')
    cam.sensor_fit = 'VERTICAL'
    cam.lens = cam.sensor_height/(2*tan(radians(18)))
    sc.camera = bpy.data.objects.new('Game', cam)
    sc.collection.objects.link(sc.camera)
    a = radians(pitch)
    sc.camera.location = (0,-12.4*cos(a),.94+12.4*sin(a))
    sc.camera.rotation_euler.x = pi/2-a
    for node in list(model.objects):
        if node.name.startswith('light_'):
            data = bpy.data.lights.new(node.name,'POINT')
            data.energy = 94 if node.name=='light_hearth' else 37
            data.color = (1,.479,.142)
            data.shadow_soft_size = .32
            lamp = bpy.data.objects.new(node.name+'_preview', data)
            sc.collection.objects.link(lamp)
            lamp.location = node.location
    key = bpy.data.lights.new('Key','AREA')
    key.energy, key.size = 555, 5
    key.color = (1,.897,.764)
    obj = bpy.data.objects.new('Key',key)
    sc.collection.objects.link(obj)
    obj.location = (-1,-3,7)
    obj.rotation_euler = (-obj.location).to_track_quat('-Z','Y').to_euler()
    add_cast(sc, model, cast)
    common.render(str(ART/'previews'/(name+'.png')))
    if crowd:
        add_cast(sc, model, crowd)
        common.render(str(ART/'previews'/(name+'_gathering.png')))


def add_cast(sc, model, cast):
    for node, character in cast.items():
        before = set(sc.objects)
        bpy.ops.import_scene.gltf(filepath=str(MODELS/(character+'.glb')))
        for ob in set(sc.objects)-before:
            if not ob.parent:
                ob.parent = model.objects[node]
