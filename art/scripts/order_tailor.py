"""Second pass on the seven travelling robes.

Use the draft body shape and centreline, move each painted shell as a unit,
then cut new pieces around those exact shoulders. Millimetres, -Y forward.
"""
from math import sin, cos, tau, pi, radians
from functools import lru_cache
import bpy
from order_paint import dress
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from valley_mesh import Mesh, tr

# Field, lining, mantle, metal, accent, light, deep. A midnight-blue stripe and
# the Order's serpent buckles tie together quite different trades.
LIVERIES = {
    "briar":   "33806b 205453 90b952 f6bd55 e74752 ffdb8a 173648",
    "flint":   "7b3833 462938 c05432 e98d3a ff5d25 ffd275 242344",
    "kite":    "357db4 18577b 42bfc3 f1b448 3cded9 fff8cb 142c51",
    "maris":   "256c99 224876 2aaba2 e3a356 71eee2 c3ffe5 202657",
    "nix":     "63439b 3c295c b05798 f2b467 ff89b9 ffd9ac 272351",
    "orrin":   "226476 213759 984733 d7a14e da5641 fde0a5 152744",
    "solenne": "35458c 25295b f9df95 f8bc4b 6de1f1 fff5c9 191e47",
}
# Oiled calfskin, with a lighter rubbed toe. The sole stays dark on all seven.
LEATHER = {
    "briar":   ("703632","a35031"),
    "flint":   ("522832","893929"),
    "kite":    ("71372b","a94a25"),
    "maris":   ("472c49","77415a"),
    "nix":     ("492342","863a56"),
    "orrin":   ("512b37","874032"),
    "solenne": ("563344","8c5543"),
}
# Height, lean, brim width, upturn, width of the hat tip, hem lift, outer hem.
CUTS = {
    "briar":   (.78, -74, 1.24, 32, .87, 4, 1.18),
    "flint":   (.68, -52, 1.09, 55, .94, 131, 1.03),
    "kite":    (1.05, 152, 1.04, 38, .81, 151, 1.08),
    "maris":   (.95, -52, 1.27, -26, 1.14, 5, 1.14),
    "nix":     (1.0,   0, 1.17, 14, 1.0, 53, 1.19),
    "orrin":   (1.04, -91, .99, 8, .97, 42, 1.02),
    "solenne": (1.31, -124, 1.23, 61, .81, 0, 1.22),
}


@lru_cache(None)
def rgb(h):
    return tuple((v/255)**2.2 for v in bytes.fromhex(h))


def fade(x):
    x = max(0,min(1,x))
    return x*x*(3-2*x)


def unit(a,b):
    return (V(b)-V(a)).normalized()


def ribbon(m, path, base, trim, edge=4, tile="cloth"):
    """A pressed centre seam and a turned gold hem along either edge."""
    rows = []
    for l,r in path:
        center = (V(l)+V(r))*.5
        center.y -= 5 if center.y < 0 else -5
        rows.append([m.vertex(v) for v in (l, center, r)])
    for j,(one,two) in enumerate(zip(rows,rows[1:])):
        a,b = j/(len(path)-1),(j+1)/(len(path)-1)
        for i in range(2):
            m.polygon([one[i],two[i],two[i+1],one[i+1]],base,tile,
                      [(i*.5,a),(i*.5,b),(.5+i*.5,b),(.5+i*.5,a)])
    if edge:
        for k in (0,1):
            m.tube([(*pair[k],edge) for pair in path],trim,"iron",4)


def plume(m, start, end, width, base, edge, lean=0):
    """A folded quill/leaf with a warm ridge and a split near the tip."""
    a, b = V(start),V(end)
    side = unit(start,end).cross(V((0,-1,0))).normalized()
    if not side.length:
        side = V((1,0,0))
    rise = V((0,-1,0))
    rows = []
    for u,w in [(0,.055),(.32,.88),(.52,1),(.59,.72),(.635,.95),(.84,.62),(1,.018)]:
        mid = a.lerp(b,u) + side * (sin(pi*u)*lean)
        rows.append([mid+side*(w*width),mid+rise*(w*.47*width),mid-side*(w*width),mid-rise*(w*.21*width)])
    m.rings(rows,lambda i,j: edge if i==1 or j==5 else base,"cloth")
    m.tube([(*r[1],3 if i<5 else 1) for i,r in enumerate(rows)],edge,"plain",4)


def flower(m,pos,r,light="ff7378",dark="c2355a"):
    center = V(pos)
    for i in range(5):
        t = tau*i/5+.2
        out = V((cos(t),0,sin(t)))
        a = center+out*r*.18
        b = center+out*r*.74
        m.tube([(*a,r*.12,r*.22),(*b,r*.31,r*.61),(*(center+out*r),r*.13,r*.37)],
               lambda j,k: light if j in (0,4) else dark, "cloth",5)
    m.gem(center+V((0,-r*.36,0)),(r*.42,r*.27,r*.42),"ffca3e","iron",6)


def charm(m,x,y,z,r,c,edge="f5b54b"):
    m.gem((x,y,z),(r,.45*r,r*1.35),edge,"iron",4)
    m.gem((x,y-r*.32,z),(r*.73,.46*r,r*1.05),c,"plain",4)
    m.gem((x-r*.13,y-r*.7,z+r*.25),(r*.13,r*.08,r*.2),"fff4d6","plain",4)


def star(m,x,y,z,r,c="ffda76",core="fffcdf",points=4):
    for i in range(points):
        a = tau*i/points
        v = V((sin(a),0,cos(a)))
        pos = V((x,y,z))
        l = r * (.67 if i%2 else 1)
        m.tube([(*pos,r*.16,r*.2),(*(pos+v*l),.5,1)],c,"iron",4)
    m.gem((x,y-r*.16,z),(r*.2,r*.13,r*.29),core,"plain",4)


class Tailor:
    def __init__(self,key):
        self.key = key
        self.field,self.lining,self.mantle,self.gold,self.accent,self.light,self.deep = LIVERIES[key].split()
        self.rig = bpy.data.objects["ValleyRig"]
        self.body = bpy.data.objects["body"]
        self.head = bpy.data.objects["head"]
        self.s = self.rig.data.bones["hips"].head_local.z / .591
        self.w = max(v.co.x for v in self.body.data.vertices[978:1118])/(.288*self.s)
        self.hat_w = self.head.dimensions.x/(.622*self.s)
        self.cut = CUTS[key]
        self.buttons = Mesh("regalia")
        self.groups = []

    def sew(self,bone):
        n = len(self.buttons.verts)
        a = self.groups[-1][1] if self.groups else 0
        if a<n:
            self.groups.append((a,n,bone))

    def bent(self,p):
        x,y,z = p
        height,lean,width,turn,cone = self.cut[:5]
        u = fade((z-1560)/300)
        # Use the radius for the brim only, excluding the suspended crystal.
        flare = fade(((x/self.hat_w)**2+y*y)**.5/90-2.45)*fade((1525-z)/45)
        x *= 1+(width-1)*flare+(cone-1)*u
        y *= 1+(width-1)*flare
        z += (height-1)*max(0,z-1550) + turn*flare*(.55-y/600) + x*.065*flare
        x += lean*u
        y += (92 if self.key=="kite" else 31)*u
        return V((x,y,z))

    def moon(self,cap,first):
        # Io's cone hooks back to the left. Turn cross-sections around the
        # curve rather than shearing them. The narrow end turns down at the
        # last two stations, leaving space for the pendant to hang freely.
        def sweep(index,count,sections):
            for row,(x,y,z,w,d,angle) in enumerate(sections):
                right=V((cos(angle),0,sin(angle)))
                for i in range(count):
                    a=tau*i/count
                    p=V((x,y-d*cos(a),z))+right*w*sin(a)
                    cap.vertices[first+index+row*count+i].co=p*(.001*self.s)
        sweep(260,20,[
            (-6,0,1648,182,177,.10),(-41,6,1747,137,132,.39),
            (-96,13,1828,95,94,.72),(-169,17,1871,62,56,1.08),
            (-226,18,1885,24,23,1.37),
        ])
        sweep(360,9,[
            (-106,14,1829,74,74,.83),(-175,17,1862,61,56,1.14),
            (-236,18,1871,38,37,1.58),(-291,16,1850,23,22,2.21),
            (-332,11,1794,3,4,2.74),
        ])
        return V((-332,11,1794))

    def hat(self):
        # The body/head meshes were built in independent connected islands.
        # First vertex of the 18x20 crown is after the individual hair tufts.
        cap = self.head.data
        # Walk to the start of that connected component. No facial vertex moves.
        linked = [[] for _ in cap.vertices]
        for a,b in (e.vertices[:] for e in cap.edges):
            linked[a].append(b)
            linked[b].append(a)
        seen=set()
        for i in range(len(linked)):
            if i in seen: continue
            stack=[i]
            indices=[]
            while stack:
                j=stack.pop()
                if j in seen: continue
                seen.add(j)
                indices.append(j)
                stack.extend(linked[j])
            if len(indices)==360:
                first=min(indices)
                break
        else:
            raise ValueError("Cannot identify the crown mesh")
        # Let the little crystal hang vertically even under a bent hat.
        chain = len(cap.vertices)-54
        peg = max((v.co for v in cap.vertices[chain:]), key=lambda p:p.z).copy()*(1000/self.s)
        stars = [v.co.copy() for v in cap.vertices[chain-120:chain]]
        for v in cap.vertices[first:chain]:
            v.co=self.bent(v.co*(1000/self.s))*(.001*self.s)
        end = self.moon(cap,first) if self.key=="nix" else self.bent(peg)
        delta=(end-peg)*(.001*self.s)
        for v in cap.vertices[chain:]:
            v.co+=delta
        # The draft's three stars were drawn on a straight cone. Seat each
        # one on the bent crown, with its stone just above the points.
        panels = [tuple(f.vertices) for f in cap.polygons
                  if first+240 <= min(f.vertices) and max(f.vertices)<first+360]
        crown = BVHTree.FromPolygons([v.co for v in cap.vertices],panels)
        for index in range(chain-120,chain,40):
            facets = cap.vertices[index:index+24]
            centre = sum((v.co for v in facets),V())/len(facets)
            offset = index-chain+120
            base = sum(stars[offset:offset+24],V())/24
            if self.key=="nix":
                sites = [(-99,-154,1683),(33,-105,1737),(-141,-84,1816)]
                centre = V(sites[offset//40])*(.001*self.s)
            at,normal,_,_ = crown.find_nearest(centre)
            if normal.y>0: normal.negate()
            right = V((0,0,1)).cross(normal).normalized()
            up = normal.cross(right)
            for k,v in enumerate(cap.vertices[index:index+40]):
                d=stars[offset+k]-base
                point=at+right*d.x+up*d.z
                site,n,_,_=crown.find_nearest(point)
                if n.dot(normal)<0: n.negate()
                raised=0 if k<24 else .0045*self.s-d.y
                v.co=site+n*(.0035*self.s+raised)
        cap.update()
        return first

    def palette(self,obj,hat_start=None):
        geom=obj.data
        channel=geom.color_attributes.active_color
        field,lining,mantle,gold,accent,light,deep = LIVERIES[self.key].split()
        for face in geom.polygons:
            index=face.vertices[0]
            if hat_start is not None and index < hat_start:
                continue
            i0 = face.loop_start
            x,y,z = face.center*(1000/self.s)
            color = channel.data[i0].color_srgb
            r,g,b = color[:3]
            # Match pigment by hue. Preserve painted corner occlusion and folds.
            pigment=None
            paint=None
            leather,tip=LEATHER[self.key]
            if obj.name.startswith("leg") and 36<=min(face.vertices)<116:
                first=min(face.vertices)
                pigment="382030" if first<46 else tip if first<66 else leather
                paint=.2
            elif obj.name.startswith("arm") and 90<=min(face.vertices)<len(geom.vertices)-16:
                pigment=leather
                paint=.211
            elif r > g*1.08 and g>b*1.85 and r>.47:
                pigment=gold
                if obj==self.body and 978<=index<1118:
                    pigment=mantle
                if obj==self.body and index<240 and z<420:
                    pigment=gold
                if hat_start is not None and 1502 < z < 1614 and index<hat_start+360:
                    pigment="dea348" if self.key!="nix" else "cb80ba"
                paint=.98
            elif b>g*1.16 and g>r*1.38:
                bright = b>.47
                if hat_start is not None:
                    pigment=(field if bright else deep) if index<hat_start+405 else lining
                elif obj==self.body:
                    pigment=field if bright else lining if b>.34 else deep
                    if 978<=index<1194: pigment=deep
                elif obj.name.startswith("arm"):
                    pigment=field if bright else lining
                else:
                    pigment=lining if bright else deep
                paint=.665 if bright else .48 if b>.34 else .31
            elif g>r*1.18 and b>r*1.2 and g>.44:
                pigment=accent
                paint=.94
            if pigment is None:
                continue
            target=rgb(pigment)
            for idx in face.loop_indices:
                datum=channel.data[idx]
                ratio=min(1.24,(max(datum.color_srgb[:3])/paint)**1.8)
                # Modulate the fabric so broad plateaus don't wash out in sun.
                if obj==self.body and index<240:
                    ratio *= .78+.19*fade((z-230)/310) + .055*cos(x*.087+z*.008)
                if hat_start is not None and z>1550:
                    ratio *= .81+.25*fade((z-1560)/280)
                datum.color=(*[min(1,c*ratio) for c in target],1)

    def tailoring(self):
        hat_start = self.hat()
        self.palette(self.head,hat_start)
        self.palette(self.body)
        for s in ("l","r"):
            self.palette(bpy.data.objects["arm_"+s])
            self.palette(bpy.data.objects["leg_"+s])
        # Move the embroidered motifs with the skirt, including the buckle.
        for v in self.body.data.vertices[:724]:
            x,y,z = v.co*(1000/self.s)
            low = fade((732-z)/565)
            size = 1+(self.cut[6]-1)*low
            lift = self.cut[5]
            if self.key=="kite":
                lift = 96+(.48-y/560)*78+27*x/250
            if self.key=="nix":
                lift += 18*cos(5*x/212)
            if self.key=="maris":
                lift += 18*sin(x/76+y/108)
            v.co = V((x*size,y*size,z+lift*low))*(.001*self.s)
        # Shoulder ornaments are shaped around each character's own collar.
        self.costume()
        self.sew("chest")
        self.headwear()
        self.sew("skull")
        self.satchel()
        self.sew("spine")
        self.shoes()
        self.tools()
        self.sew("grip_r")
        return hat_start

    def refit(self):
        hat_start=self.tailoring()
        m=self.buttons
        # Draft atlases use the 128px village fabric sheet at bottom left,
        # with the rest of the 512x640 canvas reserved for eyes and mouth.
        m.coords=[(u*.25,v*.2) for u,v in m.coords]
        m.verts=[v*self.s for v in m.verts]
        m.build({"Atlas":bpy.data.materials["Atlas"]})
        verts,faces=[],[]
        for obj in bpy.context.scene.objects:
            if obj.type!='MESH': continue
            offset=len(verts)
            verts.extend(v.co*1000 for v in obj.data.vertices)
            faces.extend(tuple(i+offset for i in p.vertices) for p in obj.data.polygons)
        m.light(BVHTree.FromPolygons(verts,faces))
        m.obj.parent=self.rig
        arm=m.obj.modifiers.new("Order • hand stitching",'ARMATURE')
        arm.object=self.rig
        nearest=KDTree(len(self.body.data.vertices))
        for v in self.body.data.vertices:
            nearest.insert(v.co,v.index)
        nearest.balance()
        groups={}
        def group(key):
            if key not in groups:
                groups[key]=m.obj.vertex_groups.new(name=key)
            return groups[key]
        for start,end,bone in self.groups:
            if bone.startswith("welt_"):
                # A foot can flex at the toe, so copy the nearest boot ring's
                # weights onto its edging. Do this in the same posed space.
                leg=bpy.data.objects["leg_"+bone[-1]]
                ring=leg.data.vertices[36:116]
                for i in range(start,end):
                    p=m.obj.data.vertices[i].co
                    v=min(ring,key=lambda v:(v.co-p).length_squared)
                    for g in v.groups:
                        group(leg.vertex_groups[g.group].name).add([i],g.weight,'REPLACE')
            elif bone=="cloth":
                for i in range(start,end):
                    _,index,_=nearest.find(m.obj.data.vertices[i].co)
                    for g in self.body.data.vertices[index].groups:
                        group(self.body.vertex_groups[g.group].name).add([i],g.weight,'REPLACE')
            else:
                group(bone).add(list(range(start,end)),1.0,'REPLACE')
        m.obj.data.update()
        dress(self.key,self.s,hat_start,m.tiles)

    def costume(self):
        m=self.buttons
        field,lining,mantle,gold,accent,light,deep=LIVERIES[self.key].split()
        # Draped back panel. A point, a split tail, a scalloped edge, or
        # an asymmetric lining define the silhouette at walking distance.
        w=self.w
        length={"briar":444,"flint":561,"kite":485,"maris":387,
                "nix":330,"orrin":439,"solenne":218}[self.key]
        width={"briar":267,"flint":231,"kite":252,"maris":257,
               "nix":276,"orrin":230,"solenne":318}[self.key]
        rows=[]
        for t in (0,.1,.28,.57,.82,.91,.985,1):
            row=[]
            for i in range(13):
                u=(i-6)/6
                side=abs(u)
                scallop={
                    "briar":sin(2.5*pi*u)**2*80+55*side,
                    "flint":35*u+20*side,
                    "kite":165*max(0,1-abs(u)*4)+62*side+60*u,
                    "maris":sin(1.5*pi*u)**2*51+100*side**2,
                    "nix":sin(2*pi*u)**2*86+80*side,
                    "orrin":125*u+72,
                    "solenne":138*side+sin(3*pi*u)**2*37,
                }[self.key]
                z=981-t*(981-length-scallop)+side*42*(1-t)
                x=(167*w*(1-t)+width*t)*u
                y=146+172*t+48*t*t+sin(u*pi*3+.4)*t*22-(96+t*46)*u*u
                if self.key=="kite":
                    x+=95*t*t
                    y+=64*t*t
                if self.key=="solenne": y+=74*t
                row.append(m.vertex((x,y,z)))
            rows.append(row)
        for j,(a,b) in enumerate(zip(rows,rows[1:])):
            for i in range(12):
                c=(gold if j==5 else deep if j==6 or i in (0,11) else
                   mantle if i in (1,10) or j==4 else (lining if i in (2,9) else field))
                # Rear face points away from the spine.
                m.polygon([a[i],a[i+1],b[i+1],b[i]],c,"robe",[(i/12,1-j/7),((i+1)/12,1-j/7),
                          ((i+1)/12,1-(j+1)/7),(i/12,1-(j+1)/7)])
        for k in (0,12):
            m.tube([(*m.verts[r[k]],5) for r in rows],gold,"iron",4)
        m.tube([(-120*w,159,931,5),(0,202,853,5),(120*w,159,931,5)],gold,"iron",5)
        m.gem((0,218,851),(30,16,48),gold,"iron",4)
        m.gem((0,229,851),(19,13,34),accent,"plain",4)
        self.sew("cloth")
        # Shaded suede gaiters cover the shin on the two cropped coats.
        if self.key in ("kite","flint","orrin","nix"):
            for side in (-1,1):
                x=87*side
                h=315 if self.key in ("flint","kite") else 244
                m.lathe([(128,63,77,x,-6),(180,59,57,x,0),(h-24,60,62,x,0),
                         (h-19,74,73,x,0),(h,70,72,x,0)],"613441","hide",8)
                m.band(h-8,76,74,9,gold,"iron",8,tr((x,0,0)))
                charm(m,x+20*side,-73,h-26,13,accent,gold)
                self.sew("shin_l" if side>0 else "shin_r")
        # Overlapping shoulder tabs, echoing the shield shape at the back.
        for side in (-1,1):
            def pt(x,y,z): return (side*x*w,y*self.w**.48,z)
            if self.key=="briar":
                for i in range(3):
                    plume(m,pt(97+29*i,-90+i*28,1095),
                          pt(164+67*i,-160+i*36,893+37*i),40,
                          ["428543","196048","377e4f"][i],["aec850","7fc75f","9ec652"][i],side*15)
                if side==1:flower(m,pt(171,-151,1026),42)
            if self.key=="flint":
                # A pair of hammered, three-layer smith's pauldrons.
                for j in range(3):
                    x=side*(213+21*j)*w
                    z=994+35*j
                    m.lathe([(z-50,83,136,x,0),(z-36,87,139,x,0),
                             (z,79,121,x-side*12,0),(z+19,33,76,x-side*35,0)],
                             lambda i,k:gold if k==0 else "61323b" if j==1 else "974330","iron",7)
                    m.gem((x,-134,z-23),(11,8,11),light,"iron",5)
            if self.key=="kite":
                for j in range(3):
                    plume(m,pt(130+40*j,-124+j*14,987+14*j),
                        pt(282+44*j,-115+j*24,1060+44*j),24,["49bdbe","b9e9cf","74ced9"][j],
                        ["8be4df","fff1cb","dbfcff"][j],side*13)
            if self.key=="maris":
                for j in range(4):
                    a=pt(115+35*j,-122+j*19,1064+8*j)
                    plume(m,a,pt(162+52*j,-148+j*34,903+20*j),29,
                        ["2a718e","298da2","267597","225b89"][j],["85ede1","64cab6","63c4d1","49bbba"][j],side*12)
                for j in range(5):
                    m.gem(pt(64+32*j,-189+17*j,958+12*j),(10,10,10),light,"plain",5)
            if self.key=="nix":
                for j in range(2):
                    plume(m,pt(113,-104+j*47,988),pt(310+39*j,-47+j*50,931+162*j),
                          46,"633873" if j==0 else "724699",accent,16*side)
                m.gem(pt(244,-101,1041),(24,11,31),"fff2be","plain",5)
            if self.key=="orrin":
                m.tube([(*pt(57,-176,967),5),(*pt(117,-174,960),5),
                        (*pt(187,-141,1012),6),(*pt(228,-94,1043),5)],gold,"iron",5)
                m.coin(pt(193,-139,1024),21,gold)
                m.coin(pt(193,-146,1024),14,deep)
            if self.key=="solenne":
                for j in range(4):
                    plume(m,pt(123+39*j,-129+j*29,990+21*j),
                          pt(248+44*j,-124+j*41,1020+51*j),28,gold,
                          "fff4c5" if j<3 else "f5be44",-17*side)
                charm(m,*pt(172,-164,992),26,accent)
        # Signature collar pins stay above the line of the central stamp.
        c=accent if self.key not in ("briar","kite") else light
        garment=self.body.data
        collar=BVHTree.FromPolygons([v.co*(1000/self.s) for v in garment.vertices],
            [tuple(f.vertices) for f in garment.polygons if 978<=min(f.vertices) and max(f.vertices)<1174])
        def throat(x,z):
            hit,_,_,_=collar.ray_cast(V((x,-410,z)),V((0,1,0)))
            return hit.y-6 if hit is not None else -160
        m.tube([(x,throat(x,z),z,5) for x,z in [
            (-106,1113),(-72,1104),(-39,1096),(0,1093),(39,1096),(72,1104),(106,1113)
        ]],gold,"iron",5)
        charm(m,0,throat(0,1079)-3,1079,18,c,gold)
        # A personal tool carrier, not a uniform row of tiny decorative buckles.
        if self.key in ("orrin","flint","briar"):
            depth=162*w**.86
            ribbon(m,[((-104*w,-.69*depth,946),(-74*w,-.8*depth,959)),
                      ((-63*w,-.96*depth,893),(-28*w,-depth,909)),
                      ((-12,-depth,835),(24,-depth,856)),
                      ((56*w,-depth,786),(87*w,-.99*depth,805)),
                      ((116*w,-138,728),(149*w,-131,758))],
                      "6e3a2c" if self.key!="orrin" else "442841",gold,3,"hide")
        if self.key=="kite":
            # A fluttering wind ribbon behind the left shoulder.
            for j in range(2):
                ribbon(m,[((106,75,1108),(87,137,1115)),
                    ((242,145,1130-j*97),(247,186,1182-j*108)),
                    ((365,220,1092-j*103),(381,264,1150-j*120)),
                    ((464-j*89,341,1141-j*156),(446-j*83,350,1168-j*149))],
                    "f2d474" if j else "1bafad",light,3)
        if self.key=="solenne":
            for side in (-1,1):
                ribbon(m,[((122*side,-167,1013),(151*side,-162,1030)),
                    ((97*side,-159,830),(133*side,-128,846)),
                    ((127*side,-159,614),(174*side,-128,621)),
                    ((169*side,-195,350),(220*side,-160,369)),
                    ((186*side,-204,252),(225*side,-182,310))],light,gold,4,"trim")
                charm(m,172*side,-195,361,21,accent,gold)

    def satchel(self):
        m=self.buttons
        gold,accent,light,deep=self.gold,self.accent,self.light,self.deep
        if self.key in ("briar","flint","orrin"):
            x=144*self.w
            m.block((x,-133,700),(59,33,55),"612f2b","hide",(0,8,13))
            m.block((x,-158,722),(62,15,32),"974932","hide",(0,8,13))
            m.coin((x,-181,695),14,gold)
            if self.key=="briar":
                for j in range(3):
                    plume(m,(x,-135,744),(x+53*(j-1),-147,821+14*j),16,"499253","91cf58",11)
            if self.key=="flint":
                for j in range(2):
                    m.tube([(x-24+j*50,-141,753,9),(x-32+j*69,-141,828,9)],deep,"iron",5)
                    m.block((x-32+j*69,-141,832),(18,13,10),gold,"iron")
            if self.key=="orrin":
                m.tube([(x+8,-104,613,22),(x+48,-91,851,22)],light,"pages",8)
                m.tube([(x+35,-95,788,25),(x+39,-99,804,25)],accent,"trim",8)
        elif self.key=="kite":
            m.coin((121,-109,703),52,gold)
            m.coin((121,-122,703),44,deep)
            star(m,121,-137,703,40,light,accent)
        elif self.key in ("maris","nix","solenne"):
            for i in range(7):
                a=i/6*pi
                m.gem((134*cos(a),-71-110*sin(a),746-79*sin(a)),(10,10,10),light if i%2 else gold,"plain",5)
            charm(m,0,-187,647,24,accent,gold)

    def headwear(self):
        m=self.buttons
        gold,accent,light,deep=self.gold,self.accent,self.light,self.deep
        # New ornaments use the same local coordinates as the original hat
        # band, so the snake seal stays exposed after reshaping each crown.
        w=self.hat_w
        def at(x,y,z):return (x*w,y,z)
        if self.key=="briar":
            # The rose at the hat echoes the unopened one on her staff.
            for j in range(4):
                plume(m,at(-137,-179,1543),at(-353+j*59,-139+16*j,1591+76*j),
                      33,"25634b" if j%2 else "4c913b","9fc34b",21)
            flower(m,at(-149,-209,1550),76,"ff7660","ba2145")
            flower(m,at(-75,-215,1607),34,"ffdb77","f19231")
            m.tube([(*at(-209,-139,1516),5),(*at(-250,-147,1409),5),
                    (*at(-202,-147,1314),4),(*at(-224,-122,1212),2)],"638b36","plain",5)
            for j in range(4):
                s=(-1)**j
                plume(m,at(-224,-142,1451-62*j),at(-226+69*s,-136,1402-62*j),
                    22,"49833c","9bbf43",11)
        elif self.key=="flint":
            # Copper goggles above the brim, with dark blue shaded glass.
            for side in (-1,1):
                x=side*104*w
                m.coin((x,-173,1636),74,deep)
                m.coin((x,-190,1636),68,"e68638")
                m.coin((x,-203,1636),54,"4b2128")
                m.coin((x,-215,1636),46,"225067")
                m.tube([(x-32,-225,1635,4),(x-4,-227,1665,6)],"98e8dc","plain",4)
                m.block((side*183*w,-124,1627),(19,16,39),gold,"iron",(0,0,side*20))
            m.tube([(-55,-184,1636,12),(0,-207,1653,14),(55,-184,1636,12)],gold,"iron",6)
            for i in range(3):
                plume(m,at(139,-60,1539),at(240+i*38,8,1710-i*41),19,
                      "c34829",["ffb42f","ff8931","ff6f2c"][i],-18)
        elif self.key=="kite":
            for i in range(3):
                plume(m,at(-137,-175,1534),at(-405+80*i,18*i,1725+i*72),35+5*i,
                      ["baced7","75c2d0","ecb247"][i],["fff7de","c5eee6","ffe390"][i],-23)
            m.coin(at(-154,-176,1559),40,gold)
            m.coin(at(-154,-192,1559),28,deep)
            star(m,*at(-154,-207,1559),27,light,accent)
        elif self.key=="maris":
            # A coral comb with little blunt split tines.
            for side in [-1,1]:
                m.tube([(*at(125*side,-190,1528),13),(*at(191*side,-139,1583),15),
                        (*at(222*side,-109,1664),11),(*at(215*side,-93,1767),4)],"e46d49","cloth",6)
                for j in range(3):
                    x=side*(175+21*j)
                    z=1572+49*j
                    m.tube([(*at(x,-133+15*j,z),11),(*at(x+66*side,-108+14*j,z+27),8),
                            (*at(x+72*side,-98+10*j,z+76),3)],"ff9a64","cloth",5)
                m.gem(at(147*side,-193,1547),(39,31,43),"ffe6a7","iron",8)
                m.gem(at(146*side,-211,1555),(21,21,21),light,"plain",6)
            for i in range(6):
                x=201+12*i
                z=1467-i*21
                m.gem(at(x,-153,z),(13,12,13),light if i%2 else gold,"iron",5)
            charm(m,*at(271,-152,1325),22,accent,gold)
        elif self.key=="nix":
            # Two jewel-like moth wings and a silver crescent, open centre.
            for j in range(2):
                plume(m,at(121,-193,1543),at(269+47*j,-103,1751-125*j),47,
                      "a54487","ffafbd",18)
            arc=[]
            for i in range(12):
                a=.69+(tau-1.38)*i/11
                arc.append((157+73*cos(a),-195,1617+73*sin(a),3+16*sin(pi*i/11)))
            m.tube(arc,"ffde76","iron",5)
            star(m,179,-206,1619,34,"fff7c9")
            for x,y in [(-236,-159),(253,-149)]:
                m.tube([(x,y,1464,4),(x,y,1369,3)],gold,"iron",4)
                star(m,x,y,1348,37,light)
        elif self.key=="orrin":
            # A goose quill, rolled note and wax seal.
            plume(m,at(-119,-174,1540),at(-362,57,1952),53,
                  "dfb175","fff0ba",-52)
            m.tube([(*at(151,-142,1525),22),(*at(232,-85,1710),23)],light,"pages",7)
            m.tube([(*at(176,-115,1585),26),(*at(185,-107,1604),25)],deep,"trim",7)
            m.coin(at(140,-196,1542),43,"a73331")
            star(m,*at(140,-209,1542),30,gold)
            # A fine safety cord falls away from the spectacles.
            for side in (-1,1):
                m.tube([(*at(side*132,-159,1347),3),(*at(side*191,-45,1287),3),
                        (*at(side*153,10,1218),3),(*at(side*94,38,1147),2)],gold,"plain",4)
        elif self.key=="solenne":
            # The high meridian crown echoes the tower's armillary sphere.
            m.tube([(303*cos(tau*i/36),182,1702+260*sin(tau*i/36),9) for i in range(37)],gold,"iron",5)
            for j in range(11):
                a = pi*j/10
                x,z=303*cos(a),1702+260*sin(a)
                r = 101 if not j%2 else 55
                plume(m,(x,182,z),(x+r*cos(a),182,z+r*sin(a)),12 if j%2 else 19,gold,light)
                m.gem((x,176,z),(15,12,20),accent if j%2 else light,"plain",5)
            for side in [-1,1]:
                for j in range(3):
                    plume(m,at(101*side,-185,1541),at((310-54*j)*side,-90,1605+j*87),
                          22,gold,light,side*15)
                charm(m,*at(143*side,-191,1552),24,accent,gold)

    def shoes(self):
        # A burnished welt and two short rows of saddle stitches. Trace the
        # actual shape of the asymmetric last, including the toes turned out.
        m=self.buttons
        for side in ("l","r"):
            leg=bpy.data.objects["leg_"+side].data
            ring=[v.co*(1000/self.s) for v in leg.vertices[46:56]]
            centre=sum(ring,V())/10
            rows=[]
            for lift,size in [(-5,1.008),(-2,1.045),(4,1.032),(8,.998)]:
                rows.append([centre+(v-centre)*size+V((0,0,lift)) for v in ring])
            m.rings(rows,lambda i,j:("512639","b16331","77362b")[j],"hide",close=False)
            edge=[v.co*(1000/self.s) for v in leg.vertices[56:66]]
            for i in (-2,-1,0,1):
                a,b=edge[i],edge[i+1]
                a,b=a.lerp(b,.23),a.lerp(b,.71)
                m.tube([(*(q+V((0,-2,2))),2.6) for q in (a,b)],"e49752","iron",4)
            self.sew("welt_"+side)

    def tools(self):
        # Small additions to the original rosewood, kiln, tuning fork,
        # weather vane, lamp, folio and meridian. Preserve the gripping hand.
        m = self.buttons
        first = len(m.verts)
        gold,light=self.gold,self.light
        if self.key=="briar":
            for i in range(3):
                side=1 if i==1 else -1
                plume(m,(-327,-270,952),(-340+154*side,-303,1017+54*i),
                      36,"2f8145","96c33c",19*side)
            m.tube([(-322,-266,928,8),(-286,-215,834,7),(-402,-256,808,6),(-380,-295,879,2)],"599637","plain",5)
            flower(m,(-366,-398,1023),41,"ff9180","d13752")
        if self.key=="flint":
            for x in (-465,-294):
                m.tube([(-376,-276,752,10),(x,-278,812,9),(x-17,-270,891,3)],"571f30","iron",5)
            for j in range(5):
                m.gem((-445+j*37,-328+abs(j-2)*3,1027+sin(j*1.7)*50),
                      (7,6,9),"ffb12e","plain",5)
        if self.key=="kite":
            for j in range(2):
                ribbon(m, [((-339,-273,944),(-366,-316,928)),
                  ((-491+j*69,-296,921),(-492+j*69,-313,874-j*42)),
                  ((-543+j*80,-265,857-63*j),(-549+j*70,-258,826-65*j))],
                  "39aeb9" if j else "f0ac39",light,2.5)
        if self.key=="maris":
            m.tube([(-420,-308,953,5),(-524,-330,1039,5),(-500,-340,1177,3)],
                   "76e4de","plain",5)
            for j in range(4):
                m.gem((-506+45*j,-357,970+13*j),(11,10,12),light,"plain",6)
        if self.key=="nix":
            m.tube([(-290,-257,704,8),(-436,-252,847,6),(-311,-250,1022,5),
                    (-144,-249,854,5),(-290,-257,704,8)],gold,"iron",5)
            star(m,-312,-262,1029,35,"f9d875")
        if self.key=="orrin":
            ribbon(m, [((-375,-232,467),(-371,-204,453)),
                       ((-377,-197,275),(-362,-168,282)),
                       ((-402,-186,232),(-377,-159,243))],"b04026",gold,2)
        if self.key=="solenne":
            m.tube([(-585+150*cos(tau*i/18),-429+93*sin(tau*i/18),1654+44*cos(tau*i/18),6) for i in range(19)],light,"iron",4)
            for j in range(3):
                star(m,-722+j*143,-442,1653+166*(j==1),28,light)
        for i in range(first,len(m.verts)):
            m.verts[i] /= self.s
