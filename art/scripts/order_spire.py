"""The Order's round school. A mottled slate roof, bronze sky clock,
and two watch serpents on the portico. Preserve the authored masonry,
painted grain, stepped dormers, satellite turrets and two levels of detail.
"""
from math import sin, cos, tau, pi, atan2
import bpy
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from valley_mesh import Mesh, tr

BRASS, SHINE, COPPER = "efa946", "ffe29a", "9c4f39"
VERDIGRIS, JADE, INK, IVORY = "225866", "31a591", "23284b", "ffecc3"


def paint(o, far):
    """Tile-by-tile pigments, taking the baked corner shadows along."""
    m=o.data
    colors=m.color_attributes.active_color.data
    for poly in m.polygons:
        material=m.materials[poly.material_index].name
        x,y,z=poly.center
        theta=atan2(x,-y)
        r,g,b=colors[poly.loop_start].color_srgb[:3]
        tint=None
        strength=1
        if material=="Valley_tile" and b>r*1.2:
            # Cool eaves, copper ridges and a blue cap. Keep the far tower
            # dark enough to match the close roofs when the camera cuts.
            ridge=b>.47
            if z>17:
                tint="315a85" if ridge else "243a6b"
            elif z>10: tint="296979" if ridge else "203d63"
            else: tint="2d5076" if ridge else "25325b"
            if b<.33:tint="172439"
            strength=(.69 if far else 1)*(.96+.065*sin(theta*7+.7*z))
        elif material=="Valley_blocks":
            tint = "e0ccaa" if z<5 else "dcc7a7"
            strength=(.89 if far else 1)*(.98+.04*cos(theta*4+z))
        elif material=="Valley_wall" and r>.61 and g>.4:
            tint="f1cd8f"
            strength=.90 if far else 1
        elif material=="glow":
            tint="ffb24c" if z<10 else "ffcf73"
            strength=.79 if far else 1
        elif material=="glow_rune":
            tint="6aeee0"
        elif material=="Valley_metal" and r>b*1.4 and r>.4:
            tint="f4ac55"
            strength=.78+.18*g
        if tint:
            target=[(v/255)**2.2 for v in bytes.fromhex(tint)]
            # The authored mesh has a baked sunlight pass. Don't add another.
            base=max(r,g,b,.35)
            for i in poly.loop_indices:
                k=strength*(max(colors[i].color_srgb[:3])/base)**1.8
                colors[i].color=(*[min(1,c*k) for c in target],1)


class Metal(Mesh):
    """Use the tower's packed paint swatches, keeping the original shader slots."""
    def polygon(self,idx,ink,tile="metal",coords=None):
        if coords is None:
            coords=[(.5+.45*sin(tau*i/len(idx)),.5-.45*cos(tau*i/len(idx))) for i in range(len(idx))]
        self.polys.append(tuple(idx))
        self.tiles.append(tile)
        self.inks.append(ink)
        self.coords.extend(coords)

    def finish(self):
        data=bpy.data.meshes.new(self.name)
        data.from_pydata([(p-self.pivot)*.001 for p in self.verts],[],self.polys)
        data.update()
        obj=bpy.data.objects.new(self.name,data)
        bpy.context.collection.objects.link(obj)
        obj.location=self.pivot*.001
        self.obj=obj
        uvs=data.uv_layers.new(name="UVMap")
        uvs.data.foreach_set("uv",[a for pair in self.coords for a in pair])
        names={"iron":"Valley_metal","metal":"Valley_metal","grain":"Valley_grain",
               "vines":"Valley_leaf","blocks":"Valley_blocks","hide":"Valley_grain",
               "cloth":"Valley_weave","plain":"Valley_metal","shine":"glow_rune","lamp":"glow"}
        slots=[]
        for f,tile in zip(data.polygons,self.tiles):
            key=names[tile]
            if key not in slots:
                data.materials.append(bpy.data.materials[key])
                slots.append(key)
            f.material_index=slots.index(key)
        data.update()


def circle(m,x,y,z,r,thickness,pigment,segments=24,tilt=0,vertical=False):
    pts=[]
    for q in range(segments+1):
        a=tau*q/segments
        dx=r*cos(a)
        dd=r*sin(a)
        pts.append((x+dx, y+(0 if vertical else dd*cos(tilt)),
                    z+(dd if vertical else dd*sin(tilt)), thickness))
    m.tube(pts,pigment,"metal",5,axis=(0,-1,0) if vertical else (0,0,1))


def sky_clock(far):
    # The existing vertical ring and floating crystal belong to the source.
    # This inclined dial is a separate pivot so time actually turns its hands.
    m=Metal("ecliptic",(0,0,25550))
    n=20 if far else 40
    circle(m,0,0,25550,1680,45,BRASS,n,.32)
    if not far: circle(m,0,0,25550,1530,19,SHINE,n,.32)
    for i in range(7):
        a=tau*i/7
        dx,dy=cos(a),sin(a)
        def point(r):
            return (r*dx,r*dy*cos(.32),25550+r*dy*sin(.32))
        m.gem(point(1660),(148,148,207),BRASS,"metal",4)
        m.gem(point(1730),(101,102,146),"a6fbeb","shine",4)
        if far: continue
        m.tube([(*point(1480),20),(*point(1870),31),(*point(2050),4)],SHINE,"metal",4)
    m.finish()
    return m


def gate(m,far):
    # Corbels are two intertwined sentries, both facing the crystal
    # suspended above the lintel. Their tails rest on heavy masonry plinths.
    for side in [-1,1]:
        def p(x,z,y=-3630):
            return (side*x,y,z)
        m.lathe([(320,318,333),(520,357,345),(590,346,337),(690,261,263),(927,229,250)],
                lambda i,j:"968194" if j==0 else BRASS if j==1 else "e4b575",
                "blocks",6,tr(p(1453,0,-3521)))
        path=[(1510,-3475,808,170),(1310,-3630,1057,174),(1280,-3690,1420,164),
              (1492,-3610,1715,147),(1599,-3460,1947,132),(1554,-3412,2258,140),
              (1370,-3570,2508,159),(1330,-3640,2785,166),(1456,-3600,2986,154),
              (1342,-3652,3193,137),(1077,-3701,3329,134),(848,-3765,3355,145)]
        pts=[(side*x,y,z,r) for x,y,z,r in path]
        m.tube(pts,lambda i,j: JADE if i in (1,4) else SHINE if i in (0,5) else VERDIGRIS,"metal",6)
        if not far:
            m.tube([(side*x,y-r-3,z,20) for x,y,z,r in path],BRASS,"metal",5)
            for i in (2,4,7,9):
                x,y,z,r=path[i]
                m.gem((side*x,y-r-15,z),(52,36,73),BRASS,"metal",4)
                m.gem((side*x,y-r-39,z),(32,21,47),"8ee9d0","shine",4)
        m.tube([(*p(963,3380,-3783),164,169),(*p(740,3456,-3824),210,238),
                (*p(533,3415,-3848),161,163),(*p(385,3379,-3855),97,116)],JADE,"metal",6)
        m.tube([(*p(778,3326,-3813),137,84),(*p(564,3270,-3853),123,75),
                (*p(392,3299,-3855),75,58)],BRASS,"metal",6)
        for j in range(1 if far else 3):
            m.tube([(*p(820+j*45,3420-j*19,-3776),73),
                    (*p(1033+j*62,3648-j*68,-3700),61),
                    (*p(1134+j*112,3821-j*117,-3654),6)],SHINE if j==0 else BRASS,"metal",5)
        m.gem(p(662,3501,-4022),(80,36,79),INK,"metal",5)
        m.gem(p(644,3503,-4055),(53,22,60),"81e7ed","shine",5)
        if not far:
            m.tube([(*p(558,3562,-3978),26),(*p(731,3600,-3992),34),
                    (*p(985,3641,-3849),10)],BRASS,"metal",5)
            m.gem(p(473,3410,-3985),(35,22,24),INK,"metal",4)
    # Small suspended waystone between the two bronze guardians.
    m.tube([(0,-3885,3998,24),(0,-3921,3537,16)],BRASS,"metal",5)
    m.gem((0,-3921,3431),(171,98,263),BRASS,"metal",4)
    m.gem((0,-3980,3431),(125,65,201),"91eed8","shine",4)


def orbit(m,far):
    for j in range(12):
        a=(j+.5)*tau/12
        point=lambda r,h:(sin(a)*r,-cos(a)*r,h)
        # The 12 radial facets on the roof have graduated metal stitches.
        m.tube([(*point(3592,17039),47),(*point(2926,18157),43),
                 (*point(2188,19263),39),(*point(1558,20376),31),
                 (*point(1056,21500),27),(*point(728,22567),22),(*point(394,23707),17)],
               COPPER if j%2 else BRASS,"metal",4)
        if not far:
            for r,h in [(2926,18156),(1552,20376),(736,22568)]:
                m.gem(point(r,h),(62,62,98),SHINE,"metal",4)
        # Cantilevered lamp cluster under each outer balcony corner.
        if j%2:
            m.tube([(*point(2990,13217),76),(*point(3570,13252),44),
                    (*point(3820,13163),33),(*point(3820,12727),19)],BRASS,"metal",4)
            m.gem(point(3820,12580),(129,129,277),VERDIGRIS,"metal",4)
            m.gem(point(3820,12587),(148,148,164),"ffd07d","lamp",5)
            m.gem(point(3820,12325),(45,45,109),BRASS,"metal",4)
    # Overlapping, sharply bevelled rings. The short repeats of gold separate
    # the roof tiers from below and survive in the far silhouette.
    for r,h in ((1552,20398),(803,22585),(392,23685)):
        m.lathe([(h-58,r-18,r-18),(h-36,r+24,r+24),(h+24,r+24,r+24),(h+58,r-6,r-6)],
                lambda i,j: BRASS if j==1 else VERDIGRIS,"metal",12)
    if far: return
    # Constellation of brass and luminous pins at the third roof tier.
    for j in range(12):
        a=j*tau/12
        def point(r,h,q=0):
            return (r*sin(a+q),-r*cos(a+q),h)
        ring=[point(2086,19368),point(1855,19870,.113),point(1636,20261),
              point(1855,19870,-.113),point(2086,19368)]
        m.tube([(*v,19) for v in ring],BRASS,"metal",4)
        m.gem(point(1855,19870),(92,92,139),"7ad2c6","shine",4)

def leading(m, tower):
    # At the valley's draw distance an unbroken yellow pane becomes a
    # very different colour block from a leaded one. Five flat strips are
    # enough to keep the distinctive diamond on each window at this LOD.
    mesh = tower.data
    count = 0
    for face in mesh.polygons:
        if len(face.vertices) < 5 or mesh.materials[face.material_index].name != 'glow':
            continue
        n = face.normal.copy()
        if abs(n.z) > .02:
            continue
        edge = V((-n.y,n.x,0))
        up = V((0,0,1))
        points = [mesh.vertices[i].co*1000 for i in face.vertices]
        along = [edge.dot(v) for v in points]
        low,high = min(v.z for v in points),max(v.z for v in points)
        if high-low < 470: continue
        c = (max(along)+min(along))/2
        w = (max(along)-min(along))*.46
        origin = n*(n.dot(points[0])+7)+edge*c+up*low
        h=high-low
        def band(a,b):
            side=(b-a).cross(n).normalized()*min(33,w*.16)
            m.polygon([m.vertex(origin+v) for v in [a+side,b+side,b-side,a-side]],'3f2f44','metal')
        band(up*0,up*h*.95)
        for side in (-1,1):
            tip=edge*(side*w)+up*h*.54
            band(up*h*.18,tip)
            band(tip,up*h*.82)
        count+=1
    print("Leaded far panes",count,flush=True)


def restore_tower(far):
    tower=bpy.data.objects["tower"]
    paint(tower,far)
    m=Metal("watch_serpents")
    gate(m,far)
    orbit(m,far)
    if far: leading(m,tower)
    m.finish()
    dial=sky_clock(far)
    pieces=[m,dial]
    verts,faces=[],[]
    bpy.context.view_layer.update()
    for o in [tower,m.obj,dial.obj]:
        n=len(verts)
        verts.extend((o.matrix_world@v.co)*1000 for v in o.data.vertices)
        faces.extend(tuple(n+i for i in p.vertices) for p in o.data.polygons)
    tree=BVHTree.FromPolygons(verts,faces)
    for part in pieces:
        part.light(tree)
