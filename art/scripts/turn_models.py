"""Turnaround-built cast. Draw cross sections in sheet units, with the Y axis
pointing into the drawing. Convert to the armature's millimetres once at bind.
"""
from math import sin,cos,pi,tau,atan2
import bpy
from valley_mesh import Mesh,V,ART,tr
from turn_patterns import patterns

SIDES=((-1,'r'),(1,'l'))
GOLD="e5ab56"
BROWN="74331b"
HONEY="bf723b"
WHITE="ffffff"
FITTED={"miller","merchant","baker","smith","herbalist","orchard_keeper"}


def tone(ink,*channels):
    return bytes(round(a*b) for a,b in zip(bytes.fromhex(ink),channels)).hex()


class Piece(Mesh):
    def __init__(self,k,name,pivot,parent=None):
        self.k=k
        self.p=patterns[k]
        super().__init__(name,pivot,parent)

    def paint(self):
        img=bpy.data.images.load(str(ART/'textures'/(self.k+'.png')))
        img.pack()
        return img

    def polygon(self,idx,ink,tile='plain',coords=None):
        self.polys.append(tuple(idx))
        self.tiles.append('face' if tile=='ink' else tile)
        self.inks.append(ink)
        # Explicit facial UVs are neutral tint on the very same base colour
        # as the ear and neck. Solid-colour parts use the padded white texel.
        if coords is not None and (ink==WHITE or tile=='ink'):
            self.coords.extend(coords)
        else:self.coords.extend([(6/512,1-6/640)]*len(idx))

    def uv(self,x,y,back=False):
        return ((384-.8*x if back else 128+.8*x)/512,(14+.8*(self.p.sole-y))/640)

    def xyz(self,x,depth,y):
        return V((x,depth,self.p.sole-y))

    def shell(self,sections,tile="cloth",*,n=16,wrap=None,ink=WHITE,cap=None,open_top=False):
        # One shared ring per change of silhouette. The front and rear meet
        # along the side seam and can each have a different centre and depth.
        rings=[]
        for j,row in enumerate(sections):
            y,w,f,b,*opt=row
            x=opt[0] if opt else 0
            yc=opt[1] if len(opt)>1 else 0
            rim=[]
            for i in range(n):
                a=tau*i/n
                u,v=sin(a),cos(a)
                q=self.xyz(x+w*u,yc-v*(f if v>=0 else b),y)
                if wrap:q=wrap(q,u,v,j)
                rim.append(self.vertex(q))
            rings.append(rim)
        for j,(hi,lo) in enumerate(zip(rings,rings[1:])):
            for i in range(n):
                r=(i+1)%n
                face=(lo[i],lo[r],hi[r],hi[i])
                back=n//4<=i<3*n//4 and self.k!="player"
                tex=[]
                for a in face:
                    v=self.verts[a]
                    x,y=v.x,self.p.sole-v.z
                    if callable(tile):
                        x,y,b=tile(x,y,back,j,i)
                    else:x,y,b=x*.956,y,back
                    tex.append(self.uv(x,y,b))
                pigment=ink(j) if callable(ink) else ink
                self.polygon(face,pigment,'cloth' if callable(tile) else tile,tex)
        for row,reverse in [(rings[0],False),(rings[-1],True)]:
            if open_top and not reverse:continue
            if cap:self.polygon(row[::-1] if reverse else row,cap)
            else:
                y=self.p.sole-self.verts[row[0]].z
                self.polygon(row[::-1] if reverse else row,ink,'plain',[self.uv(0,y)]*n)

        return rings

    def lock(self,path,col,edges=6):
        self.tube([(*self.xyz(x,d,y),*r) for x,d,y,*r in path],col,"hair",edges)

    def strand(self,ids,a,b,c,d):
        self.polygon(ids,WHITE,'hair',[((297+37*u)/512,1-(33+61*v)/640)
                     for u,v in [(a,d),(b,d),(b,c),(a,c)]])

    def crest(self,path,ink):
        # Longitudinal UVs keep the texture flowing from root to tip.
        start=len(self.polys)
        uv=len(self.coords)
        self.lock(path,ink)
        for n in range(6*(len(path)-1)):
            j,i=divmod(n,6)
            self.inks[start+n]=WHITE
            for a,b in ((0,0),(1,0),(1,1),(0,1)):
                self.coords[uv]=((297+37*(i+a)/6)/512,1-(33+61*(j+b)/(len(path)-1))/640)
                uv+=1

    def stud(self,x,d,y,r,col):
        self.gem(self.xyz(x,d,y),r,col,"plain",7)


def ears(m):
    p=m.p
    eye=p.eyes[0]
    w,_,_,skin,h=p.skull
    for s,_ in SIDES:
        # Sculpt a recessed bowl, folded rim and short, rounded lobule.
        x=w-1
        y=eye+6
        outline=[(-3,-11),(3,-15),(8,-14),(11,-10),(11,-3),(9,4),(7,10),(3,13),(-2,11),(-4,4)]
        rows=[]
        for a,t in [(0,1),(-5,.96),(-7,.72),(-4,.48)]:
            rows.append([m.vertex(m.xyz(s*(x+4+(u-4)*t),a-8+.45*u,y+v*t)) for u,v in outline])
        for j,(o,r) in enumerate(zip(rows,rows[1:])):
            for i in range(len(o)):
                ii=(i+1)%len(o)
                ids=(o[i],o[ii],r[ii],r[i])
                m.polygon(ids[::-1] if s>0 else ids,[skin,skin,tone(skin,.85,.72,.69)][j])
        m.polygon(rows[-1],tone(skin,.79,.6,.58))
        m.polygon(rows[0],skin)
        if m.k in ('smith','herbalist'):
            pts=[(s*(x+5+5*sin(a*pi/6)),-11,y+17+7*cos(a*pi/6),1.5) for a in range(13)]
            m.lock(pts,GOLD,5)
        if m.k=='merchant':
            m.stud(s*(x+5),-10,y+12,(3,3,3),GOLD)
            m.stud(s*(x+5),-10,y+23,(5,5,10),'46bebe')


def head(k,body):
    p=patterns[k]
    eye,gap,ex,ey,nose,chin=p.eyes
    w,jaw,high,skin,h=p.skull
    m=Piece(k,"head",(0,0,p.sole-chin-5),body)
    old=k in ("innkeeper","mayor")
    deep=1.02 if k=="lord_vane" else .98
    # A continuous skull under the hair. Each course sets the width,
    # the front and back depth, and the smaller angle below the cheek.
    if old:
        crown=[(p.top,.22,.23,.23),(p.top+9,.62,.66,.67),
               (p.top+30,.91,.91,.92)]
    else:
        crown=[(min(high-23,eye-53),.50,.61,.62),
               (min(high-9,eye-38),.72,.79,.79)]
    levels=crown+[(eye-23,.974,.978,1),(eye,1,1,1.02),
           (nose,.954,.988,.935),(nose+(chin-nose)*.50,jaw+.08,.916,.655),
           (chin-7,jaw*.73,.776,.20),(chin,.30 if old else .18,.60,-.16)]
    contour=[(0,-1),(.34,-.976),(.60,-.924),(.78,-.812),(.91,-.61),
             (.984,-.31),(1,.04),(.88,.58),(.48,.89),(0,1)]
    contour+= [(-u,d) for u,d in contour[-2:0:-1]]
    rows=[]
    for j,(y,b,front,rear) in enumerate(levels):
        ring=[]
        for u,d in contour:
            depth=w*(d*deep*front if d<0 else d*rear)
            if j>=6:
                # Pull in the angle of the jaw behind the ear, curving it
                # upward into the nape, without a vertical step at the chin.
                depth-=max(0,1-abs(d))*(j-5)*5
                if j==len(levels)-1:depth=-w*(.37-d*.23)
            lift=(15 if old else 18)*max(0,d+.64)*max(0,(j-5)/3)
            if k=='innkeeper' and j>=6:
                # Continue the cheek surface into a thick tapered beard. By
                # using the same ring, no patches of skin can poke through.
                idx=min(len(ring),18-len(ring))
                by=(264,261,253,249,241,235,237,247,251,251)[idx]
                if j==6:
                    ring.append(m.vertex(m.xyz(u*w*.98,d*(78 if d<0 else 54),by)))
                elif j==7:
                    ring.append(m.vertex(m.xyz(u*w*.87,d*(76 if d<0 else 47),283-16*(1+d))))
                else:
                    ring.append(m.vertex(m.xyz(u*w*.49,-33+d*25,301-12*(1+d))))
            else:
                ring.append(m.vertex(m.xyz(u*w*b,depth,y-lift)))
        rows.append(ring)
    for j,(hi,lo) in enumerate(zip(rows,rows[1:])):
        for i in range(len(contour)):
            t=(i+1)%len(contour)
            ids=[lo[i],lo[t],hi[t],hi[i]]
            tex=[((128+.9*m.verts[v].x)/512,
                  1-max(3,min(125,50+1.15*(p.sole-m.verts[v].z-eye)))/640) for v in ids]
            # Only the ink changes across this island. Its unpainted area
            # multiplies the same vertex pigment as the hands and throat.
            rear=5<=i<=12
            if not old and (j==0 or (j==1 and 2<=i<=15) or (rear and j<=2) or (6<=i<=11 and j<=4)):
                m.polygon(ids,h,"hair")
            elif k=="innkeeper" and (j>=6 or (rear and j>=3) or (j>=4 and i in (4,13))):
                q=i%4/4
                m.strand(ids,q,q+.25,max(0,(j-6)/2),(j-5)/2 if j>=6 else .94)
            else:m.polygon(ids,skin,"ink",None if rear else tex)
    m.polygon(rows[0],skin if old else h,"face")
    m.polygon(rows[-1][::-1],h if k=="innkeeper" else skin,"face")

    def surface(x,y):
        j=next((n for n in range(len(levels)-1) if levels[n+1][0]>=y),len(levels)-2)
        t=max(0,min(1,(y-levels[j][0])/(levels[j+1][0]-levels[j][0])))
        rim=[m.verts[u].lerp(m.verts[v],t) for u,v in zip(rows[j][:7],rows[j+1][:7])]
        for a,b in zip(rim,rim[1:]):
            if abs(x)<=b.x:return a.y+(b.y-a.y)*(abs(x)-a.x)/(b.x-a.x)
        return rim[-1].y
    m.surface=surface
    # Each patch ends at the lash rather than at a rectangle of borrowed
    # cheek colour. Interpolate the arc over both front and temple planes.
    sharp=k in ("captain","lord_vane","smith","merchant")
    if k in ("captain","lord_vane"):
        lids=[(0,.35,.48),(.16,-.28,.66),(.38,-.51,.79),
              (.59,-.66,.69),(.81,-.75,.31),(1,-.83,-.55)]
    elif k=="mayor":
        lids=[(0,-.31,-.01),(.14,-.75,.65),(.38,-.84,.89),
              (.62,-.83,.86),(.84,-.69,.62),(1,-.42,-.22)]
    elif sharp:
        lids=[(0,.14,.41),(.15,-.47,.81),(.39,-.82,.92),
              (.65,-.92,.81),(.85,-.8,.45),(1,-.63,-.39)]
    else:
        lids=[(0,-.05,.3),(.13,-.62,.73),(.36,-.88,.92),
              (.61,-.9,.91),(.84,-.62,.59),(1,-.32,-.1)]
    for s,_ in SIDES:
        stripe=[]
        for u,top,bottom in lids:
            x=s*(gap+(2*u-1)*ex)
            col=(8 if s<0 else 202)+.5+45*(u if s>0 else 1-u)
            edge=[]
            for f,v in [(bottom,625.5),(top,594.6),(top-.085,593.5)]:
                y=eye+f*ey
                edge.append((m.vertex(m.xyz(x,surface(x,y)-1.12,y)),(col/512,1-v/640)))
            stripe.append(edge)
        for a,b in zip(stripe,stripe[1:]):
            for j in range(2):
                ids,uv=zip(a[j],b[j],b[j+1],a[j+1])
                m.polygon(ids if s>0 else ids[::-1],WHITE,"eye",uv if s>0 else uv[::-1])
        if k in ("captain","mayor"):
            arch=[(8,9),(17,13),(30,20),(41,18)] if k=="captain" else [(10,26),(22,26),(34,22),(45,15)]
            m.lock([(s*x,surface(x,eye-a)-1,eye-a,r) for (x,a),r in zip(arch,[1.6,3.6,3.9,.8])],h)
    # The nose shares the skin colour. Only its underside carries a warm
    # occlusion value, leaving the bridge to the scene lights.
    tip={"innkeeper":15,"lord_vane":18,"mayor":15,"captain":12,
         "smith":9,"miller":7,"merchant":8,"player":8}.get(k,8)
    width=11 if old else 8 if k in ('captain','lord_vane') else 5.45
    # Give the bridge and the tip real volume in side view. The two older
    # characters have a broader, downturned tip.
    bridge=[]
    root=eye+1 if old or k in ('captain','lord_vane') else nose-12
    for y,span,relief in [(root,.43,-.3),(nose-4,.63,tip*.58),
                           (nose,1,tip),(nose+(4 if old else 2),.69,tip*.55),
                           (nose+(6 if old else 4),.45,-.7)]:
        line=[]
        for s in [-1,-.54,0,.54,1]:
            x=width*span*s
            d=surface(x,y)-relief*(1-abs(s)**1.38)+abs(s)**3*.9
            line.append(m.vertex(m.xyz(x,d,y-.9*s*s)))
        if bridge:
            for i in range(4):
                m.polygon((line[i],line[i+1],bridge[-1][i+1],bridge[-1][i]),
                          skin if y<=nose else tone(skin,.954,.90,.87),"face")
        bridge.append(line)
    ears(m)
    m.hair_start=len(m.verts)
    hair(m)
    if k=='merchant':
        for q in m.verts:q.z-=4
    return m


def hair_fall(m,flow,points=0,depth=7):
    # A curved, closed mantle of hair follows the nape. Vary ridge depth
    # across the fall and alternate tip lengths along the lower edge.
    rows=[]
    for j,(y,width,ear,back) in enumerate(flow):
        row=[]
        for i in range(17):
            a=(i-8)*pi/16
            x=width*sin(a)
            f=cos(a)
            drop=points*((i%2)*.79+f*.35) if j==len(flow)-1 else 0
            d=ear+(back-ear)*f + (3.4 if i%2 else -.8)*f
            v=m.xyz(x,d,y+drop)
            row.append((m.vertex(v),m.vertex(v+V((0,-depth,0)))))
        rows.append(row)
    h=m.p.skull[-1]
    for index_row,(a,b) in enumerate(zip(rows,rows[1:])):
        for i in range(16):
            face=(a[i][0],a[i+1][0],b[i+1][0],b[i][0])
            if m.k in ('herbalist','fisher','mayor'):
                uv=[]
                for index in face:
                    v=m.verts[index]
                    last={'herbalist':402-abs(v.x)*.56,'fisher':336-abs(v.x)*.17,'mayor':244}
                    uv.append(m.uv(v.x*.88,min(m.p.sole-v.z,last[m.k]),True))
                m.polygon(face,WHITE,"hair",uv)
            else:
                step=1/(len(rows)-1)
                m.strand(face,(i%4)/4,(i%4+1)/4,(index_row+1)*step,index_row*step)
            m.polygon((b[i][1],b[i+1][1],a[i+1][1],a[i][1]),h,"hair")
        for i in (0,-1):
            m.polygon([*a[i],*b[i][::-1]],h,"hair")
    for row in (rows[0],rows[-1]):
        for i in range(16):m.polygon([*row[i],*row[i+1][::-1]],h,"hair")

def hair(m):
    k,p=m.k,m.p
    eye,_,_,_,_,chin=p.eyes
    w,_,high,skin,h=p.skull
    if k in ('innkeeper','mayor'):
        for s,_ in SIDES:
            # Receding temples, clear of the oval shell of the ear.
            m.lock([(s*w*.83,9,eye-39,4),(s*w*.94,10,eye-26,10),
                    (s*w*.99,9,eye+1,10),(s*w*.92,6,eye+30,4)],h)
            if k=="innkeeper":
                m.crest([(s*63,-19,eye-39,8),(s*68,-27,eye-17,12),
                         (s*67,-28,eye+16,11),(s*54,-43,eye+38,9)],h)
                m.crest([(s*.4,-78,eye+20,6),(s*16,-78,eye+21,9.5),
                         (s*33,-74,eye+27,9),(s*52,-61,eye+39,2)],h)
            else:
                m.lock([(s*.5,-73,eye+21,4),(s*22,-70,eye+25,7),
                        (s*46,-57,eye+34,1)],h)
        if k=='innkeeper':
            hair_fall(m,[(170,42,9,58),(190,71,1,78),(218,79,-1,86),
                         (248,72,4,79),(272,53,6,54),(284,24,8,31)],3,12)
        else:
            hair_fall(m,[(159,42,10,55),(177,74,0,69),(206,80,0,79),
                         (225,72,1,70),(243,75,4,58)],11,12)
        return
    # Crown and hairline share a curved surface over the scalp. Vary the
    # part, side locks and nape contour in the character's own drawing units.
    part={
        'player':(-33,-43,-33,-27,-13,-5,-2),
        'miller':(-45,-40,-34,-26,-14,-7,-1),
        'fisher':(-43,-40,-33,-26,-19,-8,-3),
        'merchant':(-37,-38,-30,-23,-17,-12,-4),
        'baker':(-33,-35,-29,-26,-15,-8,-2),
        'smith':(-39,-45,-42,-32,-24,-13,-6),
        'herbalist':(-47,-40,-29,-23,-12,-9,-2),
        'tinker':(-40,-31,-26,-23,-16,-8,-3),
        'captain':(-32,-38,-43,-40,-27,-14,-6),
        'lord_vane':(-34,-41,-49,-46,-30,-11,-3),
        'orchard_keeper':(-44,-42,-33,-27,-18,-7,-1)
    }[k]
    peak={'player':119,'miller':174,'fisher':197,'merchant':170,
          'baker':190,'smith':185,'herbalist':157,'tinker':141,
          'captain':125,'lord_vane':118,'orchard_keeper':118}[k]
    rows=[]
    for j,(span,frac) in enumerate([(.16,0),(.54,.115),(.83,.29),(1,.55),(1.07,.8),(1,1)]):
        row=[]
        for i in range(24):
            a=i*tau/24
            u,v=sin(a),cos(a)
            t=min(i,24-i)
            edge=eye+part[t] if t<=6 else eye+(-4,21,33,39,42,44,45)[t-6]
            y=peak+(edge-peak)*frac
            if t>=6:
                y=peak+(eye-peak)*(0,.1,.24,.52,.91,1)[j]+(edge-eye)*(0,0,0,0,.18,1)[j]
            x=w*span*u
            depth=-w*span*v*(1.065 if v>0 else 1.14)
            if j>=3 and v>0:
                depth=min(depth,m.surface(min(w*.95,abs(x)),y)-2.6)
                if t==6:depth=-3
            if j==5 and v<=0:
                x*=.94
                depth*=.73
            if t in (4,5) and j in (3,4):
                x*=1.025
                depth-=4
            row.append(m.vertex(m.xyz(x,depth,y)))
        rows.append(row)
    for j,(a,b) in enumerate(zip(rows,rows[1:])):
        for i in range(24):
            t=(i+1)%24
            u=(i%4)/4
            m.strand((b[i],b[t],a[t],a[i]),u,u+.25,j/5,(j+1)/5)
    m.polygon(rows[0],h)
    # Return the front fringe into the skull instead of closing the entire
    # cap across the face with a flat polygon.
    end=rows[-1]
    inner=[]
    for i in end:
        v=m.verts[i]
        inner.append(m.vertex((v.x*.84,v.y*.80,v.z+4)))
    for i in range(24):
        t=(i+1)%24
        m.polygon((end[i],inner[i],inner[t],end[t]),h,"hair")
    # Swept locks pin the fringe to the temple. Each has a different root
    # and curve so the tips frame the eyes from oblique views too.
    tips={
      'player':[(-43,-8,-32),(-26,-27,-37),(-8,-28,-24),(13,-39,-3),(38,-13,28)],
      'miller':[(-45,-5,-20),(-28,-28,1),(27,-30,6),(45,-10,22)],
      'fisher':[(-42,-18,-14),(43,-15,19)],
      'merchant':[(-45,-8,-31),(43,-13,13)],
      'baker':[(-43,-15,-23),(-25,-28,-9),(-4,-23,16),(14,-29,24),(44,-18,27)],
      'smith':[(-37,-15,-8),(-15,-20,17),(13,-36,32),(39,-19,33)],
      'herbalist':[(-40,-14,-8),(39,-16,8)],
      'tinker':[(-41,-1,-29),(-27,-19,-18),(7,-35,-8),(32,-18,14),(45,-7,37)],
      'orchard_keeper':[(-44,-1,-22),(-9,-14,-19),(20,-33,5),(44,-10,22)]
    }
    for x,dy,root in tips.get(k,[]):
        tip=eye+dy
        base=eye-47
        mid=(base+tip)*.5
        mx=(x+root)*.5
        width=14 if k in ("herbalist","orchard_keeper","miller","tinker","baker") else 10
        m.crest([(root,m.surface(root,base)+2,base,width,9),
                 (mx,m.surface(mx,mid)-2,mid,width,9),
                 (x,m.surface(x,tip)-1,tip,.6,.55)],h)
    for s,_ in SIDES:
        x=w*s
        bottom={'baker':29,'herbalist':39,'miller':42,'smith':43,'tinker':22,'lord_vane':24}.get(k,17)
        m.crest([(.78*x,-27,eye-37,9,13),(.9*x,-30,eye-15,10,11),
                 (.93*x,-27,eye+bottom,1,1)],h)
    # Short, swept locks close the hairline behind each ear. Staggering
    # the tips keeps the nape from forming a straight painted rectangle.
    for s,_ in SIDES:
        for i in range(3):
            m.crest([(s*w*(.85-.10*i),w*(.23+.19*i),eye-28,12),
                     (s*w*(.92-.12*i),w*(.22+.21*i),eye+5,10),
                     (s*w*(.84-.15*i),w*(.16+.17*i),eye+30+6*i,1)],h)
    if k in ("player","lord_vane","captain","smith"):
        points={
            "captain":[(-67,133),(-44,124),(20,87),(50,109),(82,131)],
            "lord_vane":[(-69,138),(-35,124),(20,82),(56,103),(85,125)],
            "player":[(-64,147),(-43,136),(24,99),(56,119),(77,143)],
            "smith":[(-63,186),(-32,177),(10,158),(44,177),(73,193)]
        }[k]
        for i,(tx,ty) in enumerate(points):
            x=(i-2)*w*.37
            m.crest([(x,-33,high+2,12),(x,-21,high-16,20),
                    (tx*.62,6,ty+24,17),(tx,61,ty,1)],h)
        for i in range(-2,3):
            d=w-abs(i)*7
            m.crest([(i*22,d*.64,eye+21,15),(i*23,d,eye-7,19),
                    (i*29,d+31,eye-28-abs(i)*3,1)],h)
            m.crest([(i*21,d*.61,eye-12,18),(i*23,d,eye-41,18),
                    (i*26+10,d+16,eye-66,1)],h)
        if k=="smith":
            m.lock([(-47,-36,233,2),(-12,-47,203,15),(29,-28,190,2)],h)
            m.lock([(0,42,287,13),(0,64,300,11)],"64352a")
            for i in (-1,0,1):
                m.lock([(0,62,301,9),(i*6,78,316,12),(i*12,89,349-abs(i)*7,1)],h)
        if k=="lord_vane":
            m.lock([(0,-41,137,12),(0,-54,151,13),(0,-57,171,1)],h)
            for s,_ in SIDES:
                m.lock([(s,-56,235,2.2),(s*18,-55,238,3.8),
                        (s*30,-50,236,2.6),(s*40,-42,227,.45)],"110c1b")
    if k=="baker":
        for s,_ in SIDES:
            m.lock([(s*47,-11,232,11),(s*54,-13,266,12),(s*55,-11,286,11),
                    (s*43,-14,301,1)],h)
        hair_fall(m,[(218,51,0,54),(231,59,-5,61),(261,69,-11,79),
                     (284,77,-12,80),(300,55,-6,67)],7,16)
    if k=="fisher":
        hair_fall(m,[(208,49,4,55),(238,66,3,72),(266,68,6,80),
                     (302,67,10,85),(337,65,31,94)],17,10)
    if k in ("orchard_keeper","tinker","miller"):
        hair_fall(m,[(high-10,w*.64,5,w*.8),(high+10,w,1,w*1.07),
                     (eye,w*1.09,-1,w*1.2),(chin-30,w*.99,1,w*.99),
                     (chin-13,w*.71,8,w*.66)],9,10)
    # Tuck roots under each brim using the hat's depth at that height.
    if k in ('miller','baker','merchant','tinker','fisher'):
        start,ry,rx={'miller':(212,46,51),'baker':(237,53,55),'merchant':(227,53,58),
                     'tinker':(185,53,60),'fisher':(238,55,60)}[k]
        for q in m.verts[m.hair_start:]:
            y=p.sole-q.z
            v=max(0,min(1,(start-y+7)/9))
            r=((q.x/rx)**2+(q.y/ry)**2)**.5
            if v>0 and r>1:
                a=1-v*(1-1/r)
                q.x*=a
                q.y*=a
    if k=="miller":
        m.shell([(139,39,9,16,-35),(152,47,32,40,-14),
                 (174,56,66,60,-4),(196,66,72,65),(212,68,70,70),(223,66,67,67)],
                lambda x,y,b,j,i:(x*.46,max(167,min(190,y-9)),b),wrap=lambda q,u,v,j:q+V((0,(5-j)**2*1.38,16*max(0,v)**2*(j/5)**3-22*min(0,v)**2*(j/5)**3)),cap="b73322")
        m.shell([(209,68,69,71),(214,69,70,72),(223,67,68,68)],
                ink=lambda j:("a82516","bb301f")[j],
                wrap=lambda q,u,v,j:q+V((0,0,16*max(0,v)**2-22*min(0,v)**2)),cap="ad2b19")
        m.lock([(-21,40,157,13),(-40,67,167,23),(-27,103,209,2)],'c03924')
        for i in range(5):
            m.lock([(55+i*5,-6,194-i*6,4),(68+i*6,-4,186-i*7,7),(79+i*5,-5,178-i*8,1)],'e5b54e',4)
        m.lock([(55,-8,194,2),(99,-7,145,1)],'d89d38')
        path=[(-46,-21,278),(-49,-39,300),(-47,-53,321),(-41,-64,340),
              (-35,-70,359),(-31,-70,378),(-29,-66,395)]
        m.lock([(-44,-18,263,8),(-48,-24,283,10),(-48,-39,301,10)],h)
        for j,(x,d,y) in enumerate(path):
            a=4*(-1)**j
            m.lock([(x-a,d,y-15,7),(x+a*.74,d,y,12-j*.55),(x,d,y+14,7)],
                   'f0be5d' if j%2 else 'dea044')
        m.stud(-28,-66,405,(10,9,4),'bf3721')
        m.lock([(-28,-66,404,5),(-26,-66,415,8),(-25,-64,429,1)],'eab457')
    if k=="fisher":
        m.shell([(157,4,4,4),(185,55,51,51),(226,125,116,116),
                 (232,129,119,119),(240,111,105,105)],
                 lambda x,y,b,j,i:(x*.85,min(max(y,179),228),b),wrap=lambda q,u,v,j:q+V((0,0,12*v*j/4)),cap="9e5526")
    if k=="merchant":
        # Build the wrap and all three woven borders on the same surface.
        # Each row specifies height, span, depth, offset, bias and front lift.
        folds=[(137,18,16,20,-1,0),(142,39,36,16,-5,0),(152,59,56,6,-9,0),
               (164,68,65,1,-11,0),(168,67,64,0,-10,0),(174,71,67,-1,-9,0),
               (184,74,69,-2,-5,1),(190,71,68,-1,-1,3),(195,73,70,-1,1,5),
               (206,73,70,0,2,6),(216,69,67,0,0,7),(224,65,64,0,-3,10),
               (226,60,59,0,-3,10)]
        n=32
        def surface(i,t,lift=0):
            a=tau*i/n
            u,v=sin(a),cos(a)
            def pt(row):
                y,w,d,x,tilt,bias=row
                return m.xyz(x+u*(w+lift),-v*(d+lift),y+tilt*u-bias*v)
            j=min(len(folds)-2,int(t))
            return pt(folds[j]).lerp(pt(folds[j+1]),t-j)
        def strip(levels,colors,relief):
            rings=[]
            for j,t in enumerate(levels):
                ring=[m.vertex(surface(i,t(tau*i/n) if callable(t) else t,relief[j])) for i in range(n)]
                if rings:
                    for i in range(n):
                        r=(i+1)%n
                        m.polygon((ring[i],ring[r],rings[-1][r],rings[-1][i]),colors[j-1],"cloth")
                rings.append(ring)
            return rings
        cloth=strip(range(len(folds)),["be394e","c63a50","bc2a44","8f1c37","a3253d",
                        "bf3045","9e1c32","ab1d35","c02d45","ae203b","991836","73152e"],[0]*len(folds))
        m.polygon(cloth[0],"c4394e")
        m.polygon(cloth[-1][::-1],"77132e")
        for mid,slope,hump,thickness in [(5.55,2.25,.25,.34),(6.7,-1.86,.68,.35),(10.5,-.55,-.92,.31)]:
            strip([lambda a,d=d:mid+slope*sin(a)+hump*cos(a)+d*thickness for d in (-1,0,1)],
                  ["f2af54","cd772f"],[.6,2.2,1.3])
        # Setting, bevel and cut turquoise stone.
        def bezel(r,h,d,color,shine):
            front=m.vertex(m.xyz(0,d-3,201))
            rim=[m.vertex(m.xyz(r*u,d,201+v*h)) for u,v in [(0,-1),(-1,-.38),(-1,.4),(0,1),(1,.4),(1,-.38)]]
            for i in range(6):
                a,b=rim[i],rim[(i+1)%6]
                m.polygon((a,b,front),shine if i in (0,1,5) else color)
                m.polygon((a,b,m.vertex(m.verts[b]+V((0,6,0))),m.vertex(m.verts[a]+V((0,6,0)))),color)
        bezel(12,19,-74,"dc9440","ffd275")
        bezel(8.6,13.5,-77.3,"299688","62d9bf")
        m.stud(-2,-80,197,(2,1,2),"85edcd")
        m.shell([(218,38,4,5,0,37),(249,46,6,7,0,64),(281,51,5,6,0,67),
                 (366,57,5,6,0,77),(387,5,4,3,0,79)],
                lambda x,y,b,j,i:(x*.82,max(250,y),True),cap="a62540")
    if k=="baker":
        def pleat(q,u,v,j):
            seam=sin(9*atan2(u,v))
            q.z-=2*seam+u*3
            q.x+=u*seam*(1,3,4,5,3,0)[j]
            q.y-=v*seam*(1,3,4,5,3,0)[j]
            return q
        m.shell([(159,21,24,24),(169,56,53,58),(186,78,68,71),
                 (202,80,72,72),(214,72,67,68),(222,62,60,63)],n=36,wrap=pleat,
                ink=lambda j:('fff5d7','f9ebcd','f2ddbe','e4c8a1','c4a279')[j],cap='f9ebcd')
        m.shell([(216,63,61,64),(220,66,64,66),(234,67,65,67),(237,66,64,65)],
                ink=lambda j:("d5b18b","f6e1bd","d5b991")[j],
                wrap=lambda q,u,v,j:q+V((0,0,5*max(0,v)-u*3)),cap='d8b98e')
    if k=="herbalist":
        hair_fall(m,[(178,38,14,51),(201,59,4,71),(237,65,1,78),
                     (290,69,11,86),(325,78,29,106),(354,73,46,99),
                     (378,67,51,101),(399,58,68,110)],22,14)
        for i,(a,b) in enumerate([(-14,-42),(0,-51),(23,-41),(44,-20),(48,4),(34,15)]):
            m.lock([(47,-37,207,3),(47+a*.56,-41,207+b*.56,9),(47+a,-38,207+b,1)],
                   'a6b261' if i%2==0 else 'bc95d2',5)
        m.stud(49,-44,205,(9,6,9),'fcdd73')
    if k=="tinker":
        m.shell([(109,31,29,35,-24),(119,67,58,63,-13),(144,80,66,70,-6),
                 (165,86,70,72),(174,76,67,67),(182,73,64,63)],
                lambda x,y,b,j,i:(x*.70,min(176,max(134,y)),True),cap="535728")
        m.stud(14,-69,162,(17,5,17),GOLD)
        m.stud(14,-74,162,(12,4,12),"399888")
    if k=="orchard_keeper":
        for s,_ in SIDES:
            m.crest([(s*50,11,174,14),(s*75,22,162,19),(s*97,28,188,23),
                    (s*91,32,215,17),(s*85,39,247,1)],h)
            for j in (-1,1):
                m.lock([(s*59,-8,174,6),(s*66,-11,175+j*10,6),
                        (s*74,-10,175+j*18,1)],"75a328",5)


def outfit(k):
    p=patterns[k]
    shoulder,span,belt,waist,hem,flare=p.dress
    chin=p.eyes[-1]
    m=Piece(k,"body",(0,0,p.sole-belt-26))
    neck=19 if k in FITTED else 23
    m.hem=p.sole-hem
    open_neck=k in ('merchant','orchard_keeper','innkeeper')
    if not open_neck:
        m.lathe([(p.sole-shoulder-6,neck+3,neck),(p.sole-chin+19,neck-1,neck)],p.skull[3],"face",12)
    front={"baker":56,"herbalist":58,"miller":51,"smith":60,"merchant":54,
           "fisher":61,"innkeeper":83,"mayor":85,"captain":71}.get(k,49)
    center=waist*.67+11
    top=shoulder-(30 if k in ("baker","orchard_keeper","merchant","smith","tinker") else 24)
    hip=waist+(flare-waist)*.39
    broad=k in ("innkeeper","mayor","captain")
    chest=span+10 if broad else waist+12
    bottom=max(60,flare*.83,center+11)
    if k=="lord_vane":bottom=88
    # One continuous surface through the shoulders, bodice and skirt. The
    # shaping is cut into the panels themselves rather than layered over them.
    profile=[(top,neck+7,26,26),(shoulder-12,span*.97,34,36),
             (shoulder+3,span+2,front*.76,center),(shoulder+25,chest,front*.95,center+5),
             (shoulder+43,chest,front,center+2),
             (belt-25,waist+3,center+6,center),(belt-12,waist,center,center),
             (belt-10,waist+2,center+2,center+2),(belt+10,waist+2,center+2,center+2),
             (belt+12,waist+1,center+1,center+2),(belt+32,hip,center+9,center+10),
             ((belt+hem)*.5+14,(hip+flare)*.5,center*.44+bottom*.56,center*.46+bottom*.57),
             (hem-11,flare-2,bottom-1,bottom-1),(hem,flare,bottom,bottom)]
    def cut(v,u,c,j):
        if k=='merchant' and j<3:
            v=m.xyz(u*(30,47,49)[j],-c*((45,49,51)[j] if c>0 else (28,36,38)[j]),
                    (324,339,354)[j]+(36,27,18)[j]*max(c,0)**(2.6,3,3)[j])
        if k=='orchard_keeper' and j<3:
            v=m.xyz(u*(27,46,51)[j],-c*((37,42,44)[j] if c>0 else (25,36,38)[j]),
                    (294,307,322)[j]+(32,23,14)[j]*max(0,c)**5)
        if j in (3,4) and k in FITTED and c>0:
            v.y-=3*c*(1-abs(2*abs(u)-.7))
        if j>=11 and k=="merchant":
            v.z+=max(0,1-abs(u)*1.05)**1.65*(10,22,27)[j-11]
        if k=="lord_vane" and j>=11 and c<0:
            v.x*=1+.035*(j-10)
            v.y*=1+.12*(j-10)
        if k=='innkeeper' and j>=10 and c<0:v.z+=max(0,j-10)*8
        return v
    def uv(x,y,b,j,i):
        if k=="player" and b:return 0,389,False
        start={"baker":347,"smith":332,"tinker":295,"captain":290,"orchard_keeper":295}.get(k,top)
        t=max(start,min(y,hem-3))
        if k=="innkeeper" and b:t=min(472,t)
        if k=="merchant" and j==6:t=max(t,416)
        if k=="merchant" and j>=10:t=min(t,508+abs(x)*.48)
        limit=waist+max(0,min(1,(t-belt-12)/(hem-belt-12)))*(flare-waist)
        u=x if t<belt else max(-limit,min(limit,x))
        if k=="herbalist":
            if j>=9 and t>belt+10:b=True
            if b and t<410:return 1,417,True
        if k=="baker":
            # Place the seam on shared edges of the front panels. Keep
            # separate UVs for the linen and the blue underdress so the
            # nearest texel cannot jump between them at oblique angles.
            front=min(i,19-i)
            if 9<=j<12 and not b:
                if front<2:return x*.81,max(458,min(540,t)),False
                return x*.24,509+(t-457)*.35,True
            if j==12:return x*.7,max(547,t),False
            if j in (6,7,8) and not b:return x*.62,441+(t-433)*.37,False
            if 2<=j<6 and not b:
                if front<=2:return x*.70,t,False
                return x*.28,max(376,min(434,t)),True
            if t<belt-5:return max(-41,min(41,u*.87)),t,b
        if k=="captain" and t<belt-10:
            u=max(-69,min(69,u))
        return u*.907,t,b
    cloth=lambda j:"90203f" if k=="merchant" and j<=5 else WHITE
    lining={'merchant':'87223a','lord_vane':'0b0a1b','innkeeper':'3b2020'}.get(k,'472324')
    rings=m.shell(profile,uv,n=20,wrap=cut,cap=lining,ink=cloth,open_top=open_neck)
    if open_neck:
        # The bodice starts at the actual neckline. Continue those vertices
        # through the clavicle and throat, without a dark end cap at the join.
        prev=rings[0]
        necklines={
            'merchant':[(319,23,23,8),(313,19,19,2),(305,18,18,0),(285,17,18,0)],
            'orchard_keeper':[(291,22,22,10),(281,18,18,1),(261,18,18,0)],
            'innkeeper':[(304,25,24,0),(285,23,23,0),(268,23,22,0)]}
        for y,r,d,dip in necklines[k]:
            row=[]
            for i in range(20):
                a=i*tau/20
                row.append(m.vertex(m.xyz(r*sin(a),-d*cos(a),y+dip*max(0,cos(a))**3)))
            for i in range(20):
                t=(i+1)%20
                m.polygon((prev[i],prev[t],row[t],row[i]),p.skull[3],'face')
            prev=row
    if k in ('miller','fisher','herbalist','lord_vane','player','mayor'):
        # Raised fold around the neck, swept down to a centre point.
        z,r,tip={'miller':(301,57,372),'herbalist':(300,55,362),
            'lord_vane':(271,62,343),'fisher':(319,68,369),
            'player':(273,60,340),'mayor':(271,86,328)}[k]
        mat={'miller':'b32b1c','herbalist':'b3c985','lord_vane':'b02426',
             'fisher':'153f53','player':'388e92','mayor':'c09135'}[k]
        m.shell([(z,34,34,35),(z+9,38,38,38),(z+21,r*.7,43,45),
                 (z+30,r*.83,50,49),(tip-27,r,58,52),(tip-20,r-2,56,52)],
                lambda x,y,b,j,i:((abs(x) if k=="miller" else x)*.85,max(z+14 if k!='lord_vane' else 290,y-2),b),
                wrap=lambda q,u,v,j:q+V((0,0,-20*abs(v)**3*max(0,j-3)/2)),cap=mat)
    if k=='merchant':
        m.band(p.sole-313,20.4,20.6,3.6,GOLD,'iron',16)
        # Inset V and the separate necklace follow the bust in depth.
        for s,_ in SIDES:
            m.lock([(s*30,-1,325,2),(s*29,-20,330,2),(s*24,-36,341,2),
                    (s*18,-47,358,2),(0,-55,382,2)],"efb576",5)
            cord=[(s*x,d,y,1.15) for x,d,y in [(33,-24,334),(33,-34,346),
                    (30,-41,356),(26,-47,367),(21,-51,377),(15,-56,387),(10,-58,394)]]
            m.lock(cord,GOLD,5)
            for x,d,y,_ in cord[1:]:m.stud(x,d,y,(3.6,3.6,3.6),"eca955")
        m.lock([(14.4*sin(i*pi/10),-55+8*cos(i*pi/10),408+14.4*cos(i*pi/10),2.8)
                for i in range(21)],"e9a74b",6)
    if k=='baker':
        for s,_ in SIDES:
            m.lock([(0,49,belt,5),(s*15,52,belt+2,11),(s*26,54,belt+12,6)],'ffe6c1')
            m.lock([(0,49,belt,4),(s*8,59,belt+23,6),(s*19,64,belt+57,6)],'f0dcbd')
        m.stud(0,57,belt+1,(8,7,8),'eed9b0')
    if k=='herbalist':
        for i,tint in enumerate(('c42d2a','49ab36','254dc2')):
            x=(i-1)*33
            d=-64+abs(i-1)*7
            m.lock([(x,d+31,440,4),(x,d+13,447,5),(x,d,456,5),(x,d-2,469,6)],"dce4d4",7)
            m.stud(x,d-2,481,(14,13,14),tint)
            m.stud(x-4,d-11,476,(3,2,3),'f3edd9')
            m.stud(x,d+3,451,(7,6,4),'926a41')
    if k=='orchard_keeper':
        # A rolled mat spans the shoulder blades. Its end grain is a spiral.
        m.lock([(-88,72,305,34),(-41,72,305,30),(41,72,305,30),(88,72,305,34)],'cead65',10)
        for s,_ in SIDES:
            x=39*s
            m.lock([(x-7,72,305,33),(x+7,72,305,33)],BROWN,10)
            m.block(m.xyz(x,105,304),(6,2,7),GOLD)
            m.block(m.xyz(x,107,304),(3,1,4),BROWN)
            m.lock([(s*89,72+(3+j*.85)*cos(j*.54),305+(3+j*.85)*sin(j*.54),1.8) for j in range(32)],'865129',4)
    return m


def leg(k,s,side,body):
    p=patterns[k]
    _,_,_,half,cuff=p.joints
    x=half*s
    length=p.sole-cuff
    r=half*.41+9
    m=Piece(k,'leg_'+side,(x,0,body.pivot.z),body)
    hem=p.dress[-2]
    thigh={'merchant':'e2cc9e','player':'b1824b','captain':'39343f','lord_vane':'191121',
           'tinker':'584827','orchard_keeper':'594a23','innkeeper':'47272a'}.get(k,'42282a')
    m.lathe([(length-6,r*.91,r*.96,x,0),(length+24,r*.85,r*.94,x,-3),
             (length+43,r*.94,r,x,-5),(body.pivot.z-56,r*.99,r*1.06,x*.94,0),
             (body.pivot.z+4,r*.85,r*.88,x*.76,0)],thigh,'cloth',10)
    boot=min(half-.75,r+7)
    # Build around a heel, instep, forward toe and outsole. Break the cuff
    # into its own flared course and fold it down toward the front.
    f=p.sole
    rows=[(cuff,boot+1,boot+2,boot+1,x),(cuff+17,boot,boot+1,boot,x),
          (cuff+20,boot-3,boot-2,boot-2,x),(f-41,boot-6,boot-6,boot-5,x),
          (f-30,boot-5,boot+7,boot-4,x),(f-18,boot-2,boot+38,boot-3,x+s),
          (f-8,boot,boot+44,boot-2,x+2*s),(f,boot,boot+44,boot-2,x+2*s)]
    def shoe(q,u,v,j):
        if j<2:q.z-=5*max(v,0)**3
        return q
    def leather(u,y,b,j,i):
        return x*.98+(u-x)*.82,min(f-3,max(y,cuff+4)),b
    m.shell(rows,leather,n=12,wrap=shoe,cap='391922')
    if k=='captain':
        # Fold a ridged guard around the knee and seat it in the boot cuff.
        rows=[]
        for dy,span,depth in [(-32,2,32),(-10,22,39),(7,25,40),(12,25,40),(21,19,36)]:
            row=[]
            for t in (-1,-.72,0,.72,1):
                row.append(m.vertex(m.xyz(x+t*span,-depth+(span*.68)*abs(t)**1.4,
                                           cuff+dy-(5 if dy>=7 else 0)*abs(t))))
            if rows:
                colors=('8a8f9a','aaaeb5','c9cdd2','8b929e') if dy!=12 else ('c5c8cd',)*4
                for i in range(4):
                    m.polygon((row[i],row[i+1],rows[-1][i+1],rows[-1][i]),colors[i])
            rows.append(row)
        for j in (0,1,2,3):
            for i in (0,4):
                a,b=rows[j][i],rows[j+1][i]
                m.polygon((a,b,m.vertex(m.verts[b]+V((0,13,0))),m.vertex(m.verts[a]+V((0,13,0)))),'777782')
    return m


def arm(k,s,side,body):
    p=patterns[k]
    y,x,belt,waist,hem,flare=p.dress
    r,t,cuff,_,_=p.joints
    skin=p.skull[3]
    m=Piece(k,'arm_'+side,(s*x,0,p.sole-y),body)
    grip=(side=='r' and k in ("baker","smith","fisher","mayor")) or (side=='l' and k in ("lord_vane","fisher"))
    glove=k in ("tinker","captain","player","lord_vane") or (k=="smith" and s>0)
    cover={"herbalist":"86549c","merchant":"d4514b","mayor":"4d1c72","fisher":"183f59",
          "lord_vane":"15142e","captain":"98182a"}.get(k,skin)
    fab={"miller":"f6e7c7","baker":"fff0cf","merchant":"dd6352","mayor":"562277",
         "smith":"813b22","lord_vane":"101632","captain":"b7bec3","fisher":"103859",
         "herbalist":"855697","player":"176379","tinker":"e1bf82","orchard_keeper":"73902e"}.get(k,skin)
    tape={"miller":"c83623","baker":"ddc298","captain":"6d6870","lord_vane":"bd2d32",
          "smith":"bc7140","herbalist":"d4b5d2","orchard_keeper":"bac358"}.get(k,"e6ac58")
    handcolor="431d16" if glove else skin
    if k=="lord_vane":handcolor="211325"
    wrist_y=y+121
    hand_y=wrist_y+15
    palm=max(flare+21,x+r+13)
    if k in ("merchant","miller","baker","herbalist","orchard_keeper"):palm-=5
    if k in ("mayor","innkeeper","captain"):palm+=9
    m.palm=m.xyz(s*palm,-16,hand_y)
    def pos(u,d,z,r):return (s*(x+(palm-x)*u),d,y+z,r)
    braced=k in ('innkeeper','smith','captain','lord_vane','player','tinker','fisher')
    a=102 if k=='smith' and s<0 else 79
    # The skin or undersleeve terminates inside the cuff. A single continuous
    # axis prevents a spike of skin coming through the back of the bracer.
    path=[pos(.14,0,18,t*1.08),pos(.41,-1,54,t*1.08)]
    if braced:
        if a>=79:path.append(pos(.49,-1,66,t*.95))
        path.append(pos((a+8)/136,-5,a+8,t*.93))
    else:
        path.extend([pos(.49,-1,66,t*.95),pos(.61,-2,81,t*1.05),
                     pos(.86,-11,113,t*.75),pos(.96,-14,127,t*.67)])
    m.lock(path,cover,10)
    if k=="innkeeper":
        m.lock([pos(-.48,0,-19,16),pos(-.23,0,-10,27),pos(.07,0,2,31),
                pos(.32,0,17,26),pos(.42,0,33,27),pos(.53,0,55,20)],skin,9)
    else:
        extent=cuff-y
        length=extent/136
        pauldron=k=='captain'
        edge=1.32 if pauldron else 1.04
        m.lock([pos(-.38,0,-10,7),pos(-.17,0,-4,r*.86),
                pos(.115,0,2,r*1.04),pos(length*.84,0,extent-9,r*edge),
                pos(length,0,extent-1,r*(edge if pauldron else .88))],fab,9)
        m.lock([pos(length*.95,0,extent-5,r*(edge+.035)),pos(length+.02,0,extent+3,r*(edge+.02))],tape,9)
        if pauldron:
            m.lock([pos(length,0,extent+3,r*1.345),pos(length+.03,0,extent+6,r*1.34)],"dbdce0",9)
            m.stud(s*(x+8),-36,cuff-10,(4,3,4),"e6e8ea")
    if braced:
        col={'captain':'9195a2','lord_vane':'211525','smith':'401e1b' if s<0 else '5c2315'}.get(k,"702d18")
        end=117 if k=='smith' and s<0 else 124
        edge=1.12 if k=='innkeeper' else 1.32
        band=[pos(a/136,-5,a,t*(edge-.06)),pos((a+4)/136,-6,a+4,t*edge),
              pos((end-4)/136,-11,end-4,t*1.06),pos(end/136,-13,end,t*.98)]
        m.lock(band,col,10)
        m.lock([pos(a/136,-5,a,t*(edge+.01)),pos((a+4)/136,-6,a+4,t*(edge+.03))],
               'd4d5dc' if k=='captain' else tone(col,1.16,1.13,1.07),10)
        if end<124:
            m.lock([pos(.83,-10,113,t*.84),pos(.96,-14,127,t*.68)],skin,9)
    # Separate knuckles and a hooked thumb leave a channel for the tool.
    size=max(1.02 if grip else 1.115,min(1.25,t*.077))
    def finger(path,col):
        m.tube([(s*(palm+(.78*dx+.62*depth)*size),-16+(.78*depth-.62*dx)*size,p.sole-hand_y-dy*size,r*size)
                for dx,depth,dy,r in path],col,"face",6)
    finger([(-3,2,-19,8),(1,0,-10,12),(3,0,2,13),(4,0,6,11)],handcolor)
    if k=='captain':
        for j in (89,110):
            m.stud(s*(x+(palm-x)*(j/136)),-35,y+j,(3,2,3),'e7e9f0')
    for j in range(4):
        u=(j-1.5)*6
        v=15+[3,6,4,1][j]
        if grip or glove:path=[(7,u,0,4.7),(7,u,9,4.2),(0,u,13,3.8),(-6,u,10,3)]
        else:path=[(5,u,2,4.4),(7,u,10,4.2),(6,u,v,4.1),(4,u,v+2,2.9)]
        finger(path,skin if glove and k!='smith' else handcolor)
    finger([(-5,-4,-9,6),(-11,-7,-2,5),(-12,-10,6,3)],skin if glove else handcolor)
    return m


def tools(k,arms):
    items=[]
    def item(name,left=False,angles=(0,0,0),offset=(0,0,0)):
        hand=arms[int(left)]
        obj=Piece(k,name,hand.palm,hand)
        items.append(obj)
        return obj,tr(hand.palm+V(offset),angles)
    if k=="baker":
        m,g=item("rolling_pin",angles=(-24,18,0))
        m.lathe([(z,r,r) for z,r in [(-127,3),(-124,6),(-118,6),(-110,4),(-105,5),
            (-102,11),(-99,13),(-22,13),(-19,11),(-16,5),(-12,4),(-4,6),(4,6),(7,3)]],
            lambda i,j:("ba702f","dc9748","eba859","cf8a43")[i%4],"hide",12,g)
    if k=="smith":
        m,g=item("hammer",angles=(49,-22,-14),offset=(0,-4,0))
        m.lathe([(z,r,r) for z,r in [(-47,6),(-44,7),(-22,7),(20,6),(62,8),(96,7),(99,6)]],
                lambda i,j:"754325" if j<3 else "b17035","hide",9,g)
        for z in range(-40,19,10):m.band(z,7.2,7.2,3,"492317","hide",8,g)
        def axle(pt):return g((pt[2],pt[1],pt[0]+77))
        m.lathe([(x,r,r*.92) for x,r in [(-35,14),(-33,18),(-24,18),(-21,14),(-11,17),
                (11,17),(21,14),(24,18),(33,18),(35,14)]],
                lambda i,j:("bab4a9","8f8b84","4d4749","696465","807975","696465","4d4749","8f8b84","bab4a9")[j],
                "iron",8,axle,phase=.5)
    if k=="mayor":
        m,g=item('cane',offset=(-3,-6,-18))
        m.lathe([(-m.pivot.z+18,4,4),(-m.pivot.z+24,4,4),(-19,4.5,4.5),(17,6,6)],
                lambda i,j:GOLD if j==0 else "77351c","hide",8,g)
        for z in range(-32,10,7):m.band(z,5,5,6,"d18a4a","hide",8,g)
        m.lathe([(z,r,r) for z,r in [(10,6),(14,8),(17,6),(20,7),(23,11),
                (28,12),(34,8),(39,2)]],lambda i,j:"a86724" if (i+j)%4==0 else GOLD,"iron",8,g)
        m.band(28,13,13,2,"ffe491","iron",8,g)
    if k=="lord_vane":
        m,g=item("ledger",True,(-6,-8,-8),(0,-3,-50))
        m.block((0,0,0),(7,31,42),'ebc998',T=g)
        m.block((0,-30,0),(10,4,45),"81292b",T=g)
        for s,_ in SIDES:
            m.block((s*9,0,0),(1.5,33,45),"701d29",T=g)
            m.block((s*11,0,0),(1,28,40),HONEY,T=g)
            m.block((s*12,0,0),(1,26,38),"842333",T=g)
            for t,_ in SIDES:
                m.block((s*10,28*t,39),(3,6,6),"2a233a",T=g)
                m.block((s*10,28*t,-39),(3,6,6),"2a233a",T=g)
                m.block((0,-32,32*t),(11,3,2),GOLD,T=g)
                m.tube([(14*s,0,-19,1.6),(14*s,t*11,-4,1.7),(14*s,t*12,9,1.7),
                        (14*s,t*17,14,1.5)],GOLD,n=5,axis=(1,0,0),T=g)
            m.gem((s*14,0,8),(2,6,10),GOLD,n=4,T=g)
    if k=="fisher":
        m,g=item("rod",angles=(26,-22,0))
        m.tube([(0,0,-61,6),(0,0,112,5),(0,-11,193,4),(0,-28,259,3),(0,-53,307,2)],
               "c28543","hide",7,T=g)
        for z,dy in [(-40,0),(28,0),(82,0),(190,-11),(254,-27),(305,-52)]:
            m.tube([(0,dy,z-3,6),(0,dy,z+3,6)],"714021",n=6,T=g)
        m.gem((-8,-8,42),(8,15,15),"a6987e","iron",8,T=g)
        m.tube([(0,-54,308,.63),(0,-97,168,.7),(0,-100,148,.8)],"f4e9bb",n=4,T=g)
        m.gem((0,-97,169),(5,5,7),"e16b32",T=g)
        m,g=item("tackle_box",True,offset=(4,0,-51))
        m.tube([(0,-21,33,3),(0,-17,50,3),(0,17,50,3),(0,21,33,3)],BROWN,n=6,T=g)
        for j in range(4):
            m.block((0,0,j*15-21),(27,43,7.6),"ad602d" if j%2 else "9a4f29",T=g)
        m.block((0,0,21),(28,44,10),"80401f",T=g)
        for s,_ in SIDES:
            for t,_ in SIDES:
                for u,_ in SIDES:m.block((s*24,t*39,u*26),(5,6,6),GOLD,T=g)
        m.block((0,-45,6),(6,2,11),GOLD,T=g)
        m.block((0,-48,4),(2,1,4),BROWN,T=g)
    return items


def sculpt(d):
    k=d.id
    p=patterns[k]
    body=outfit(k)
    arms=[arm(k,s,side,body) for s,side in SIDES]
    legs=[leg(k,s,side,body) for s,side in SIDES]
    parts=[body,head(k,body),*arms,*legs,*tools(k,arms)]
    scale=p.stature/(p.sole-p.top)
    for part in parts:
        part.verts=[q*scale for q in part.verts]
        part.pivot*=scale
        if hasattr(part,'palm'):part.palm*=scale
    body.hem*=scale
    return parts
