"""New nature meshes and architectural details. Units are metres, facing -Y."""
from math import sin,cos,tau,pi,radians
from random import Random
from mathutils import Vector as V,Euler
import bpy


class Shape:
    def __init__(self):
        self.verts,self.faces,self.paints=[],[],[]
    def poly(self,points,paint):
        i=len(self.verts)
        self.faces.append(tuple(range(i,i+len(points))))
        self.verts.extend(points)
        self.paints.append(paint)
    def loft(self,rows,paint,cap=None):
        n=len(rows[0])
        q=len(self.verts)
        for row in rows:self.verts.extend(row)
        for j in range(len(rows)-1):
            for i in range(n):
                a,b=q+j*n+i,q+j*n+(i+1)%n
                self.faces.append((a,b,b+n,a+n))
                self.paints.append(paint(i,j) if callable(paint) else paint)
        self.faces.append(tuple(range(q,q+n))[::-1])
        self.paints.append(paint(0,0) if callable(paint) else paint)
        a=q+n*(len(rows)-1)
        self.faces.append(tuple(range(a,a+n)))
        self.paints.append(cap or (paint(0,len(rows)-2) if callable(paint) else paint))
    def section(self,p,profile,paint,n=8,turn=0,cap=None):
        rows=[]
        for z,w,d,*offset in profile:
            x,y=offset or (0,0)
            rows.append([V(p)+V((x+w*sin(tau*i/n+turn),y-d*cos(tau*i/n+turn),z)) for i in range(n)])
        self.loft(rows,paint,cap)
    def gem(self,p,r,paint,n=7):
        x,y,z=r
        self.section(p,[(-z,x*.19,y*.18),(-z*.26,x,y),(z*.41,.84*x,.85*y),(z,.22*x,.24*y)],paint,n)
    def beam(self,a,b,r,paint,w=None,n=7,cap=None):
        ax=(V(b)-V(a)).normalized()
        x=ax.orthogonal().normalized()
        y=ax.cross(x)
        self.loft([[V(p)+s*(x*cos(i*tau/n)+y*sin(i*tau/n)) for i in range(n)]
                   for p,s in [(a,r),(b,w or r)]],paint,cap)
    def block(self,p,size,paint,angle=(0,0,0)):
        mat=Euler([radians(x) for x in angle]).to_matrix()
        a,b,c=size
        self.loft([[V(p)+mat@V((a*x/2,b*y/2,c*z/2)) for x,y in [(-1,-1),(1,-1),(1,1),(-1,1)]] for z in (-1,1)],paint)
    def finish(self,name,origin=(0,0,0),parent=None):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata([V(v)-V(origin) for v in self.verts],[],self.faces)
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        bpy.data.collections["MODEL"].objects.link(obj)
        if parent:obj.parent=parent
        obj.location=origin
        inks=list(dict.fromkeys(self.paints))
        for ink in inks:
            mesh.materials.append(bpy.data.materials.get(ink) or bpy.data.materials.new(ink))
        mesh.polygons.foreach_set("material_index",[inks.index(c) for c in self.paints])
        return obj


def bract(s,p,a,l,w,up,ink):
    # A pointed leaf folded along its rib.
    d=V((cos(a),sin(a),0))
    across=V((-sin(a),cos(a),0))*w
    tip=V(p)+d*l+V((0,0,up))
    mid=V(p).lerp(tip,.50)+V((0,0,l*.23))
    ridge=mid+V((0,0,w*.36))
    for i in (1,-1):
        side=mid+across*i
        s.poly([p,ridge,side][::i],ink)
        s.poly([ridge,tip,side][::i],ink)


def tree(pine):
    r=Random(71 if pine else 98)
    s=Shape()
    if pine:
        s.section((0,0,0),[(-.12,.48,.43),(.34,.29,.26),(1.45,.23,.21),(3,.155,.15),(5.95,.03,.03)],'bough',8)
    else:
        s.section((0,0,0),[(-.14,.61,.59),(.28,.42,.4),(.9,.34,.32,.045,.025),
                          (1.78,.31,.27,-.11,.04),(2.26,.37,.31,-.17,.0),
                          (3,.25,.21,.26,.03),(4.58,.075,.081,.48,.13)],'bough',9)
    for i in range(7):
        a=i*tau/7+.07
        x,y=cos(a),sin(a)
        am=.79 if pine else 1.04
        s.section((0,0,0),[(-.06,.21,.21,x*am,y*am),(.18,.27,.22,x*.49,y*.49),
                           (.65,.13,.11,x*.21,y*.21)],'bough',5,a)
    if pine:
        trunk=s.finish("trunk")
        m=Shape()
        for j,(z,w,h) in enumerate([(1.52,1.81,1.45),(2.28,1.67,1.73),(3.14,1.41,1.68),(3.99,1.06,1.66),(4.74,.73,1.57)]):
            rows=[]
            n=18
            angles=[i*tau/n+j*.43 for i in range(n)]
            tips=[(1 if i%2 else .73)*r.uniform(.92,1.04) for i in range(n)]
            for k,(scale,lift) in enumerate([(.25,.08),(1,0),(.57,.43),(.09,1)]):
                rows.append([(sin(a)*w*scale*tips[i],-cos(a)*w*scale*tips[i],z+h*lift-(tips[i]-.7)*(.98 if k==1 else .15)) for i,a in enumerate(angles)])
            m.loft(rows,lambda i,k:'fir_deep' if k==0 else ('fir_sun' if j>2 and k==2 else 'fir'))
            for i,a in enumerate(angles):
                if i%2:
                    bract(m,(.54*w*sin(a),-.54*w*cos(a),z+.41),a-pi/2,w*.51,.21*w,-.8,'fir')
        m.finish("leaves",(0,0,1.22),trunk)
        return
    # Tightly overlapping, uneven layers leave a clear gap beneath the crown.
    clusters=[((.34,.06,4.77),1.90,1.28),((-1.19,.24,3.89),1.54,1.2),
              ((1.43,.37,3.54),1.37,1.08),((-.36,-1.05,3.56),1.37,.98),
              ((.19,1.29,3.64),1.37,.99),((-1.63,-.68,3.15),.9,.68)]
    for j,(p,w,h) in enumerate(clusters[1:]):
        x,y,z=p
        p0=(-.12,0,1.64+j*.14)
        joint=(x*.63,y*.63,z-.86)
        s.beam(p0,joint,.206,'bough',.124)
        s.beam(joint,p,.138,'bough',.05)
        s.beam(joint,(x+y*.45,y-x*.3,z-.32),.091,'bough',.038,5)
    trunk=s.finish("trunk")
    for j,(p,w,h) in enumerate(clusters):
        m=Shape()
        rows=[]
        for k,(scale,lift) in enumerate([(.34,-.91),(.95,-.44),(1,.07),(.77,.56),(.36,.97)]):
            row=[]
            for i in range(10):
                a=i*tau/10+j*.4
                d=w*scale*r.uniform(.91,1.10)
                row.append(V(p)+V((cos(a)*d,sin(a)*d*.94,h*(lift+r.uniform(-.12,.12)))))
            rows.append(row)
        # The silhouette is built from fans of leaves, with a separate,
        # darker layer underneath. All fans share the crown's material.
        ink='oak' if j in (0,1,2) else 'oak_moss'
        m.loft(rows,lambda i,k:'oak_shade' if k==0 else ink if k<3 else 'oak_bright')
        for i in range(22):
            a=tau*i/22+j*.4
            side=V((-sin(a),cos(a),0))
            direction=V((cos(a),sin(a),0))
            level=r.uniform(-.5,.42)
            base=V(p)+direction*(w*.82)+V((0,0,level*h))
            fan=w*r.uniform(.27,.45)
            tone='oak_shade' if level<-.29 else 'oak_bright' if level>.19 else ink
            mid=base+direction*fan*.44+V((0,0,fan*.11))
            tips=[]
            for q in range(9):
                depth=.67 + .24*(q%2) - .1*abs(q-4) + r.uniform(-.09,.09)
                tips.append(base+direction*(fan*depth)+side*(q-4)*fan*.126
                            +V((0,0,-fan*(depth*.44+r.uniform(-.13,.1)))))
            for q in range(8):
                m.poly([mid,tips[q],tips[q+1]],tone)
            m.poly([base, tips[0],mid],ink)
            m.poly([base, mid,tips[-1]],ink)
        for i in range(19):
            a=tau*i/19+j*.8
            base=V(p)+V((w*.61*cos(a),w*.61*sin(a),h*r.uniform(.56,.73)))
            bract(m,base,a+.36,w*r.uniform(.3,.43),w*.106,-.35*h,'oak_bright' if i%3 else 'oak')
        m.finish("leaves" if j==0 else "leaves_"+str(j),p,trunk)


def boulder(m,p,r,seed,veins=False,moss=True):
    rand=Random(seed)
    x,y,z=r
    n=rand.randint(6,9)
    rows=[]
    a=[(i+rand.uniform(-.15,.15))*tau/n for i in range(n)]
    scales=[rand.uniform(.87,1.08) for _ in a]
    for k,(h,w) in enumerate([(-.07,.84),(.26,1),(.74,.84),(.96,.44)]):
        rows.append([V(p)+V((x*(sin(t)*q*w-.16*h),y*(-cos(t)*q*w+.11*h),
                              z*(h+rand.uniform(-.105,.07)))) for t,q in zip(a,scales)])
    m.loft(rows,lambda i,j:'slate_base' if not j else 'crag_grey' if j==1 else 'crag_light',
           'lichen' if moss else 'crag_light')
    if moss:
        for i in [0,1,3,4]:
            j=(i+1)%n
            a0,b0=rows[3][i],rows[3][j]
            lift=V((0,0,.008))
            m.poly([a0+lift,a0.lerp(rows[2][i],rand.uniform(.36,.86))+lift,
                    b0.lerp(rows[2][j],.49)+lift,b0+lift],'lichen')
    if veins:
        for i in (0,2,4):
            lo=rows[1][i]
            hi=rows[2][i]
            normal=(lo-V(p));normal.z=0;normal.normalize()
            c=lo.lerp(hi,.55)+normal*.025
            m.beam(c+normal*.16+V((0,0,-.11)),c+V((0,0,.22)),.105,'quartz',.045,5)
            m.beam(c+normal*.115+V((.1,0,-.04)),c+V((.2,0,.11)),.064,'copper_ore',.03,5)


def flower(s,x,y,h,color,r=.083):
    s.beam((x-.033,y+.03,-.04),(x,y,h),.013,'grass_dark',.008,4)
    for i in range(5):
        a=i*tau/5
        s.gem((x+cos(a)*r*.68,y+sin(a)*r*.68,h+.016),(r*.53,r*.54,.034),color,4)
    s.gem((x,y,h+.046),(r*.46,r*.46,.045),'petal_yellow',5)
    bract(s,(x,y,h*.34),h*46,.19,.056,.075,'grass')


def wilderness(name):
    if name in ('tree_oak','tree_pine'):return tree(name=='tree_pine')
    s=Shape()
    if name=='tree_stump':
        s.section((0,0,0),[(-.08,.54,.48),(.12,.42,.404),(.4,.37,.35)],"bough",9,cap="endgrain")
        s.section((0,0,0),[(.396,.31,.29),(.404,.31,.29)],"endgrain",9)
        for i in range(6):bract(s,(-.31,0,.21),i,.28,.084,.13,'grass')
        for x,h in [(.39,.19),(.49,.14)]:
            s.beam((x,-.11,0),(x,-.11,h),.04,'white')
            s.section((x,-.11,h),[(0,.104,.097),(.069,.09,.08),(.093,.041,.041)],'cloth',7)
    if name.startswith("rock_"):
        large=name=="rock_large"
        boulder(s,(0,0,0),(1.23,.99,1.48) if large else (.47,.425,.59),10 if large else 323,True)
        if large:
            boulder(s,(.69,-.51,0),(.54,.46,.61),42,False,False)
            boulder(s,(-.76,.19,0),(.6,.59,.82),17)
    if name=="stone_pile":
        for j in range(7):
            a=j*2.4
            boulder(s,(.48*sin(a),.44*cos(a),0),(.32,.31,.39),j,False,False)
        boulder(s,(0,0,.12),(.51,.45,.54),22,False,False)
    if name in ("grass_tuft","flowers","bush"):
        rnd=Random(45)
        if name=="bush":
            for j in range(4):
                x,y=.5*sin(j*2),.33*cos(j*2)
                s.gem((x,y,.42),(.61,.5,.61),['oak_moss','oak','oak_bright','oak'][j],7)
                for i in range(9):
                    a=i*tau/9
                    bract(s,(x+.27*cos(a),y+.23*sin(a),rnd.uniform(.39,.74)),a,.43,.16,.07,'oak_bright')
                    if i%2:s.gem((x+.57*cos(a),y+.49*sin(a),.56),(.061,.062,.078),'apple',5)
        for i in range(11):
            a=i*2.42
            bract(s,(0,0,.022),a,rnd.uniform(.22,.48),rnd.uniform(.052,.086),rnd.uniform(.18,.43),'grass_light' if i%3 else 'grass')
        if name=='flowers':
            for i in range(5):flower(s,.33*sin(i*2.4),.35*cos(i*2.4),rnd.uniform(.28,.6),['petal_white','bluebell','petal_pink'][i%3])
    if name=='log_pile':
        for i,(x,z) in enumerate([(-.51,.19),(-.17,.2),(.17,.19),(.51,.2),(-.34,.49),(0,.5),(.34,.5),(-.16,.78),(.16,.79)]):
            s.beam((x,.74-.07*(i%3),z),(x,-.73+.039*(i%4),z),.18,'bough',.169,8,'endgrain')
            for side in (-1,1):s.beam((x,.63*side,z),(x,.66*side,z),.183,'wood_light',n=8)
    s.finish('leaves' if name=='bush' else name)


def ornament(s,p,w,ink='gold'):
    x,y,z=p
    s.section(p,[(-w, .12*w,.10*w),(0,w,.52*w),(1.3*w,.16*w,.09*w)],ink,5)
    s.gem((x,y-w*.43,z),(.44*w,.21*w,.63*w),'gemstone',5)


def fixtures(name):
    s=Shape()
    if name=='fence':
        for x in (-.97,.97):
            s.section((x,0,0),[(-.08,.132,.13),(.78,.123,.125),(.92,.143,.14),(1.05,.056,.057)],'wood',5)
            for z in (.35,.73):
                s.beam((x,-.15,z),(x,-.2,z),.041,'iron',n=5)
                s.section((x,0,z-.047),[(0,.139,.139),(.092,.14,.14)],'rope',6)
        for z in (.32,.72):s.block((0,-.07,z),(2.12,.115,.146),'wood_light',(0,1 if z>.5 else -1,0))
        s.block((.34,.05,.53),(1.02,.09,.113),'wood',(0,28,0))
        for i in range(9):bract(s,(-.9,-.2,.02),i*2.41,.29,.06,.23,'grass')
    elif name=='rune_stone':
        s.section((0,0,0),[(-.06,.72,.53),(.1,.72,.52),(.22,.55,.44)],'crag_grey',8,pi/8)
        s.section((0,0,0),[(.16,.51,.36),(.49,.45,.31),(1.22,.46,.31),(1.38,.47,.35),
                            (1.7,.24,.23),(1.85,.04,.04)],'rune',8,pi/8)
        for z in (.31,1.31):
            s.section((0,0,z),[(-.061,.482,.37),(.022,.5,.38),(.052,.463,.355)],'brass',8,pi/8)
        s.block((0,-.302,.82),(.48,.035,.86),'carving')
        def line(a,b,ink='glow_rune',w=.017):
            s.beam((a[0],-.347,a[1]),(b[0],-.347,b[1]),w,ink,n=5)
        for side in (-1,1):
            lines=[(0,1.19),(.15,1.0),(0,.8),(.155,.59),(0,.45)]
            for a,b in zip(lines,lines[1:]):line((side*a[0],a[1]),(side*b[0],b[1]))
            line((side*.21,.5),(side*.21,1.15),'gold',.009)
            line((0,1.0),(.21*side,.8))
            line((0,.61),(.21*side,.8))
        # Faceted setting around the crown crystal.
        s.gem((0,-.322,1.51),(.123,.078,.144),'rune',6)
        s.gem((0,-.357,1.51),(.094,.081,.119),'glow_rune',6)
        for i in range(9):bract(s,(-.51,-.31,.12),i*1.92,.32,.086,.24,'oak_bright')
    elif name in ('signpost','lantern_post'):
        lantern=name=='lantern_post'
        top=2.68 if lantern else 1.62
        s.section((0,0,0),[(-.045,.255,.25),(.14,.23,.228),(.34,.16,.16)],'crag_grey',6)
        s.section((0,0,0),[(.23,.13,.125),(top-.22,.094,.09),(top,.14,.14),(top+.21,.02,.02)],'wood_mid',7)
        for z in (.33,top-.19,top):
            s.section((0,0,z),[(-.047,.15,.15),(.042,.15,.15)],'brass',7)
        if lantern:
            s.block((.35,0,top-.12),(1.17,.17,.145),'wood')
            s.beam((.02,0,top-.65),(.49,0,top-.12),.071,'wood_dark')
            s.beam((.73,0,top-.12),(.73,0,2.23),.035,'iron')
            s.section((.73,0,0),[(1.59,.194,.194),(1.66,.239,.239),(2.07,.239,.239)],'glow',6)
            for i in range(6):
                a=i*tau/6
                s.beam((.73+.244*sin(a),-.244*cos(a),1.645),(.73+.244*sin(a),-.244*cos(a),2.1),.024,'wood_dark',n=5)
            s.section((.73,0,0),[(2.06,.349,.349),(2.11,.35,.35),(2.29,.107,.107),(2.37,.05,.05)],'patina',6)
            s.section((.73,0,0),[(1.43,.045,.045),(1.55,.22,.22),(1.65,.254,.254)],'brass',6)
            s.gem((.73,0,1.38),(.051,.051,.088),'gold')
        else:
            for i in (-1,1):
                h=1.12+.186*i
                s.block((.157*i,-.11,h),(1.16,.12,.278),'wood_light')
                s.beam((0,-.17,h),(0,-.21,h),.038,'iron',n=6)
                s.poly([(i*.72,-.168,h-.165),(i*1,-.168,h),(i*.72,-.168,h+.165)],'wood')
                for j in (.31,.48,.65):
                    for d in (-1,1):s.beam((j*i,-.178,h+.08*d),((j+.09)*i,-.178,h),.019,'carving',n=4)
    s.finish(name)


# Roof wings, ridge finials and attic windows follow construction visibility.
def dormer(s,x,y,z,w,hue):
    a=w*.5
    s.block((x,y+.25,z+.32*w),(w,.55,.72*w),'plaster')
    for side in (-1,1):
        s.block((x+a*.85*side,y-.04,z+.34*w),(.105,.14,.83*w),'wood_dark')
        s.block((x+a*.58*side,y+.22,z+.851*w),(.84*w,1.12*w,.12*w),hue,(0,side*40,0))
        s.block((x+a*.58*side,y-.35*w,z+.85*w),(.86*w,.08,.09*w),'wood_light',(0,side*40,0))
    s.poly([(x-a,y-.035,z+.65*w),(x+a,y-.035,z+.65*w),(x,y-.035,z+1.11*w)],'plaster')
    s.block((x,y-.076,z+.358*w),(w*.55,.05,w*.54),'glass')
    for rot in (0,90):s.block((x,y-.116,z+.36*w),(.049,.052,w*.56),'wood_mid',(0,rot,0))
    s.block((x,y-.07,z+.03*w),(w*1.08,.28,.1),'wood_dark')
    ornament(s,(x,y-.36*w,z+1.15*w),.12*w)


def tower(s,x,y,z,r,h,paint):
    s.section((x,y,z),[(0,r,r),(.115*h,r*1.08,r*1.08),(.58*h,r*.44,r*.44),(h,.047,.047)],paint,8,pi/8)
    for t,w in ((.09,1.11),(.57,.47)):
        s.section((x,y,z+h*t),[(-.045,r*w,r*w),(.04,r*w,r*w)],'brass',8,pi/8)
    s.beam((x,y,z+h-.15),(x,y,z+h+.41),.041,'gold')
    ornament(s,(x,y,z+h+.21),.152)


def inn_details():
    """The Sleepy Serpent's finishing work, attached to its construction steps."""
    import bmesh

    # The original wooden sign, plank and bracket stay. Lift out the old
    # relief and the old metal roof tips as complete connected components.
    def remove_parts(name, select):
        obj=bpy.data.objects[name]
        mesh=bmesh.new()
        mesh.from_mesh(obj.data)
        left=set(mesh.verts)
        discard=[]
        while left:
            stack=[left.pop()]
            part=[]
            while stack:
                v=stack.pop()
                part.append(v)
                for edge in v.link_edges:
                    q=edge.other_vert(v)
                    if q in left:
                        left.remove(q)
                        stack.append(q)
            if select([v.co for v in part]):discard.extend(part)
        bmesh.ops.delete(mesh,geom=discard,context='VERTS')
        mesh.to_mesh(obj.data)
        mesh.free()

    remove_parts('stage_12_mesh',lambda pts:all(p.x<-4.13 and p.z>2.22 for p in pts)
                 and min(p.y for p in pts)<-2.925)
    remove_parts('attic',lambda pts:all(abs(p.x)>4.3 and p.z>8 for p in pts))

    remove_parts('stage_09_mesh',lambda pts:all(abs(p.x)>4.1 and abs(p.y)<.18 and p.z>8.08 for p in pts)
                 and max(p.z for p in pts)>8.57)

    # Strap rails sit on the outer face of each 18-degree open shutter.
    fixtures=[]
    windows=Shape()
    rng=Random(116)
    for side in (-1,1):
        cx=side*2.2
        for height,opening in [(2.05,1.1),(4.275,1.05)]:
            for d in (-1,1):
                x=cx+d*(.66+.284*cos(radians(18))+.015)
                y=-3.02+.284*sin(radians(18))-.041
                for k in (-1,1):
                    z=height+k*opening*.34
                    windows.block((x,y,z),(.566,.051,.083),'shutter_rail',(0,0,d*18))
                    for dx in (-1,1):
                        windows.gem((x+.203*dx,y-.027+.066*dx*d,z),(.015,.012,.015),'bronze',4)
        # Full geranium boxes. The leaves overlap and support even the
        # flowers at the far corners instead of exposing their undersides.
        for i in range(15):
            x=cx+(i-7)*.087
            z=1.456+rng.uniform(-.01,.042)
            windows.gem((x,-3.115,z),(.113,.114,.102),'grass_dark' if i%3 else 'grass',5)
            if i%3==1:continue
            flower=rng.choice(['petal_pink','petal_white','petal_yellow','cloth'])
            for k in range(5):
                a=k*tau/5
                windows.gem((x+.038*sin(a),-3.211,z+.049+.031*cos(a)),(.032,.02,.032),flower,4)
            windows.gem((x,-3.233,z+.05),(.022,.017,.022),'petal_yellow',4)
    fixtures.append(windows.finish("inn_shutters",(0,0,0),bpy.data.objects['stage_08']))

    # Carved timber scrolls follow the ridge cap at both gables.
    crest=Shape()
    for d in (-1,1):
        crest.beam((4.22*d,0,8.16),(4.77*d,0,8.21),.178,'wood_mid',.202,7)
        crest.beam((4.77*d,0,8.21),(4.68*d,0,8.47),.202,'wood_mid',.159,7)
        crest.beam((4.74*d,-.143,8.28),(4.74*d,-.218,8.28),.158,'wood_light',.157,8,'endgrain')
    fixtures.append(crest.finish("inn_ridge",(0,0,0),bpy.data.objects['stage_09']))

    # Carved likeness of Pip on a painted board. Outline and highlights
    # are geometry so they also read from an oblique angle on the road.
    sign=Shape()
    x=-4.88
    path=[(-.43,2.582,.008),(-.289,2.547,.038),(-.222,2.475,.055),
          (-.262,2.389,.061),(-.101,2.411,.072),(-.004,2.54,.093),
          (-.146,2.691,.092),(-.329,2.723,.08),(-.425,2.815,.078),
          (-.303,2.919,.076),(-.151,2.883,.072),(.061,2.783,.085),(.29,2.807,.102)]
    # Cut the corners once, then loft one continuous carved ribbon. A
    # single ring at each bend avoids the gaps left by short cylinders.
    spine=[path[0]]
    for a,b in zip(path,path[1:]):
        for w in (.25,.75):
            spine.append(tuple(u+(v-u)*w for u,v in zip(a,b)))
    spine.append(path[-1])
    rings=[]
    front=V((0,-1,0))
    for i,(u,z,r) in enumerate(spine):
        a=spine[max(0,i-1)]
        b=spine[min(len(spine)-1,i+1)]
        edge=V((b[0]-a[0],0,b[1]-a[1])).normalized().cross(front)
        rings.append([V((x+u,-2.933,z))+r*(edge*sin(j*tau/8)+front*.72*cos(j*tau/8))
                      for j in range(8)])
        if i in (7,10,14,17,20):
            sign.gem((x+u,-2.932-r*.72,z),(.021,.01,.019),'pip_spot',5)
    sign.loft(rings,'pip_scale')
    # The face is rounded towards the viewer with raised catchlights.
    sign.loft([[(x+.345+.228*k*cos(tau*j/12),y,2.816+.152*k*sin(tau*j/12))
                for j in range(12)] for y,k in [(-2.906,.81),(-2.964,1),(-3.053,.84),(-3.077,.39)]],'pip_scale')
    for u in (.274,.426):
        sign.beam((x+u,-3.059,2.846),(x+u,-3.089,2.846),.041,'ink',.039,8)
        sign.gem((x+u-.012,-3.092,2.86),(.011,.009,.012),'white',5)
    for u in (-1,1):
        sign.beam((x+.35,-3.078,2.758),(x+.35+u*.047,-3.068,2.769),.009,'wood_dark',n=5)
    sign.section((x+.203,-2.981,2.958),[(0,.101,.06),(.088,.084,.068,-.016,0),
                  (.151,.02,.024,-.109,0)],'cloth',8)
    sign.beam((x+.107,-3.036,2.949),(x+.309,-3.048,2.979),.031,'cloth',n=6)
    sign.gem((x+.092,-2.981,3.107),(.033,.031,.034),'petal_white',6)
    for u,z in [(-.592,3.071),(.583,3.071),(-.592,2.321),(.583,2.321)]:
        sign.gem((x+u,-2.928,z),(.033,.023,.033),'brass',5)
    fixtures.append(sign.finish("inn_pip",(0,0,0),bpy.data.objects['stage_12']))
    return fixtures


def architecture(name):
    # Attach detail to the stage that actually builds the structure.
    def place(s,n,label):
        s.finish(label,parent=bpy.data.objects['stage_%02d'%n])
    s=Shape()
    if name=='tavern':
        for side in (-1,1):
            dormer(s,2.29*side,-2.45,6.16,1.28,'roof_dark')
            s.beam((4.53*side,0,8.14),(4.84*side,0,8.65),.17,'brass',.062)
            ornament(s,(4.84*side,0,8.72),.157)
        # Timber porch with a peaked copper canopy.
        for side in (-1,1):
            s.block((side*.697,-3.62,3.43),(1.64,1.36,.138),'patina',(0,side*21,0))
            s.block((side*.697,-4.31,3.42),(1.65,.125,.132),'wood_light',(0,side*21,0))
            s.beam((side*1.16,-3,2.45),(side*1.16,-4.13,3.21),.081,'wood_dark')
        s.poly([(-1.28,-4.24,3.2),(1.28,-4.24,3.2),(0,-4.24,3.72)],'wood')
        ornament(s,(0,-4.35,3.59),.256)
        place(s,9,'attic')
    if name=='mill':
        tower(s,0,0,8.44,.74,1.59,'roof')
        place(s,8,'mill_crown')
    if name=='bakery':
        dormer(s,.54,-1.85,3.72,1.04,'roof_mid')
        place(s,9,'bakery_loft')
    if name=='library':
        for i in (-1,1):dormer(s,i*1.47,-2.32,7.27,1.18,'slate_dark')
        place(s,11,'stacks_loft')
    if name=='apothecary':
        tower(s,.12,.02,5.34,.67,1.53,'slate')
        place(s,6,'herb_spire')
    # Town hall already builds its own pair of dormers with the chimney in stage 10.
    if name=='observatory':
        for i in range(8):
            a=i*pi/4
            x,y=2.36*sin(a),2.36*cos(a)
            s.beam((x,y,6.46),(x,y,6.94),.043,'brass')
            ornament(s,(x,y,6.99),.117)
        place(s,10,'star_points')
    if name=='market':
        tower(s,0,0,2.89,.53,.94,'shingle')
        place(s,5,'well_cap')
    # Guild colours on a roadside standard. Each crest is a small cut-gold pictogram.
    x,y,z,ink={
      'tavern':(3.9,-3.38,.06,'wine'), 'mill':(2.17,-2.32,0,'cobalt'),
      'dock':(-2.22,-1.95,.02,'jade'), 'market':(-1.17,-5.75,.04,'wine'),
      'bakery':(-3.29,-2.71,.04,'cobalt'), 'forge':(3.02,-2.8,.02,'vermillion'),
      'library':(-3.44,-3.48,0,'cobalt'), 'apothecary':(2.98,-2.5,0,'iris'),
      'townhall':(5.33,-3.75,.04,'iris'), 'clocktower':(-1.82,-1.94,0,'jade'),
      'guildhall':(5.85,-2.38,0,'vermillion'), 'observatory':(2.24,-3.61,.06,'cobalt')}[name]
    s=Shape()
    side=1 if x>0 else -1
    s.section((x,y,z),[(0,.233,.233),(.25,.176,.176),(.33,.12,.12)],'crag_light',7)
    s.beam((x,y,z+.19),(x,y,z+3.46),.069,'wood_dark')
    for h in (.31,2.01,3.25):s.beam((x,y,z+h),(x,y,z+h+.11),.098,'brass')
    ornament(s,(x,y,z+3.56),.123)
    X=x+side*.52
    s.block((X,y,z+3.24),(1.41,.094,.086),'gold')
    place(s, len([o for o in bpy.data.collections["MODEL"].objects if o.name.startswith('stage_') and o.type=='EMPTY']),'standard')
    s=Shape()
    for i in (-1,1):
        s.block((X+i*.27,y,3.19+z),(.103,.102,.17),ink)
    s.block((X,y,z+2.6),(.799,.038,1.107),ink)
    for i in (-1,1):
        s.block((X+i*.355,y-.022,z+2.6),(.038,.018,1.109),'gold')
    s.poly([(X-.4,y,z+2.05),(X,y,z+1.74),(X+.4,y,z+2.05)],ink)
    for h in (2.14,3.052):s.block((X,y-.031,z+h),(.7,.012,.028),'gold')
    patterns={
     'tavern':'00000 01010 11110 11111 11101 11111 11100',
     'mill':'00100 10101 01110 10101 01110 00100 00100',
     'dock':'00000 10010 11101 11111 10010 00000 00000',
     'market':'00100 01110 10001 11111 10001 10001 01110',
     'bakery':'00000 01110 11011 10111 11111 01110 00000',
     'forge':'01111 11111 01111 00100 00100 00100 00100',
     'library':'11011 10101 10101 10101 10101 11011 00100',
     'apothecary':'01110 01010 01010 10001 11111 11111 01110',
     'townhall':'10101 11111 01110 00100 01110 00100 11111',
     'clocktower':'01110 10101 10101 10011 10001 01110 00000',
     'guildhall':'00100 01110 01110 00100 11111 00100 00100',
     'observatory':'00100 00100 01110 11011 01110 00100 00100'
    }
    for j,row in enumerate(patterns[name].split()):
        for i,c in enumerate(row):
            if c=='1':s.block((X+(i-2)*.094,y-.031,z+2.6+(3-j)*.095),(.096,.018,.097),'silk')
    stage=len([o for o in bpy.data.collections['MODEL'].objects if o.name.startswith('stage_') and o.type=='EMPTY'])
    s.finish('banner_crest',(X,y,z+3.23),bpy.data.objects['stage_%02d'%stage])
