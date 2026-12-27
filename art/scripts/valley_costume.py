"""Contoured village clothes, fitted accessories and boots. Dimensions in mm."""
from math import sin, cos, tau, sqrt, pi
from valley_mesh import V, Mesh, tr, BOOT, STEEL, GOLD

SIDES = ((-1,"r"),(1,"l"))
INK = "25192a"
BRASS = "db9f42"
LINEN = "ffedc6"
# Waist, rib cage, upper chest and hip widths, front depth at the fullest
# part of the garment, vertical apex, hem width and height. All are half spans.
CUTS = {
    "player":         (143,156,176,163,140,898,193,486),
    "innkeeper":      (224,242,258,229,195,905,245,505),
    "miller":         (102,114,137,158,149,884,219,343),
    "fisher":         (154,174,193,175,155,895,204,466),
    "merchant":       (103,119,146,174,167,887,204,377),
    "baker":          (118,129,152,177,167,881,219,377),
    "smith":          (116,135,161,175,168,891,210,430),
    "librarian":      (120,132,145,146,127,875,186,365),
    "herbalist":      (105,118,145,162,163,895,223,380),
    "mayor":          (214,235,244,236,188,868,264,371),
    "tinker":         (125,137,146,151,127,894,183,469),
    "captain":        (169,186,215,175,167,911,213,461),
    "lord_vane":      (120,135,155,147,128,901,202,331),
    "orchard_keeper": (109,121,142,167,150,891,202,442),
}
FITTED = {"miller","merchant","baker","smith","herbalist","orchard_keeper"}


class Cut:
    """A continuous cloth surface shared by seams, straps, belts and appliqué."""
    def __init__(self,d):
        waist,rib,bust,hip,front,apex,cut,hem=CUTS[d.id]
        self.hem=hem
        self.cut=cut
        self.waist=waist
        base=round(42+waist*.47)
        self.base=base
        self.depth=round(54+rib*.46)
        fitted=d.id in FITTED
        fullness=(front-self.depth)*.22 if fitted else 0
        # height, width, forward projection, back depth, shaping of the front panel
        self.rows=[
            (hem,cut,max(157,base+43),max(152,base+48),0),
            (hem+42,cut-4,max(152,base+37),max(147,base+43),0),
            (564,hip,base+31,base+34,0),
            (610,hip*(.9 if fitted else .96),base+21,base+29,0),
            (683,waist+3,base+2,base+3,0),
            (730,waist,base,base,0),
            (791,rib,self.depth,self.depth,0),
            (apex-47,bust*.96,front-17,self.depth+3,fullness*.83),
            (apex,bust,front,self.depth+5,fullness),
            (apex+45,bust-4,front-12,self.depth+3,fullness*.66),
            (996,d.w+5,self.depth-2,self.depth-7,0),
            (1036,d.w*(.76 if fitted else .82),88 if fitted else 99,89 if fitted else 100,0),
            (1060,67 if fitted else 87,65 if fitted else 79,67 if fitted else 79,0)]
    def section(self,z):
        for a,b in zip(self.rows,self.rows[1:]):
            if z<=b[0]:
                u=max(0,(z-a[0])/(b[0]-a[0]))
                return [v+(w-v)*u for v,w in zip(a[1:],b[1:])]
        return self.rows[-1][1:]
    def surface(self,u,z,offset=0,back=False):
        w,front,rear,shaping=self.section(z)
        c=sqrt(max(0,1-u*u))
        # Flatten the central span of a fitted bodice slightly. This keeps the
        # fabric continuous across the chest, including the leather cuirass.
        volume=(front-shaping*(max(0,1-abs(u)/.48)**2))*(1+.18*u*u)
        y=(rear if back else -volume)*c
        return (u*(w+offset),y+offset*(c if back else -c),z)
    def point(self,x,z,offset=0):
        w=self.section(z)[0]
        return self.surface(x/w,z,offset)
    def ring(self,z,offset=0):
        return [self.surface(sin(i*tau/16),z,offset,i>4 and i<12) for i in range(16)]
    def panel(self,m,rows,color,tile="cloth",offset=8):
        # Follow the underlying mesh at every height break to prevent clipping.
        pts=[]
        for z,left,right in rows:
            pts.append([m.vertex(self.point(left+(right-left)*j/8,z,offset)) for j in range(9)])
        for j,(a,b) in enumerate(zip(pts,pts[1:])):
            lo=(rows[j][0]-rows[0][0])/(rows[-1][0]-rows[0][0])
            hi=(rows[j+1][0]-rows[0][0])/(rows[-1][0]-rows[0][0])
            for i in range(8):
                m.polygon([a[i],a[i+1],b[i+1],b[i]],color,tile,
                          [(i/8,lo),((i+1)/8,lo),((i+1)/8,hi),(i/8,hi)])
    def seam(self,m,path,r,c,tile="hide",offset=13):
        m.tube([(*self.point(x,z,offset),6,r) for x,z in path],c,tile,5)


def cowl(m,d,ink,point,trim=False):
    # The cloth falls into a fold in front, and rolls up at the back of the neck.
    w=d.w
    rows=[]
    for z,width,depth,drop in [(984,w+34,162,point),(1007,w+42,171,point*.87),
                                (1048,w*.91,144,point*.65),(1066,w*.94,151,point*.51),
                                (1112,108,112,point*.34)]:
        rows.append([(width*sin(i*pi/8),-depth*cos(i*pi/8)-14,
                      z-drop*max(0,cos(i*pi/8))**4) for i in range(16)])
    m.rings(rows,lambda i,j:GOLD if trim and j==0 else ink,"cloth")


def wrap_skirt(m,f):
    # Wraparound brocade. The hem rises at the overlap, with a narrow
    # cream underskirt and a separate curved fold stitched in gold.
    def ring(t,offset):
        loop=[]
        for i in range(32):
            a=i*tau/32
            u=sin(a)
            front=cos(a)>0
            vent=max(0,1-abs(u-.19)/.64)**1.6 if front else 0
            z=f.hem+(1-t)*70*vent+t*(680-f.hem)
            loop.append(f.surface(u,z,offset,not front))
        return loop
    m.rings([ring(t,1) for t in (0,.078,.23,.47,.64,.78,1)],
            lambda i,j: "ffc767" if j==0 else "d94056","robe",close=False)
    # The near panel curls over the far panel. Its seam passes through the
    # crest of the slit and follows the front contour back to the belt.
    seam=[(-166,404),(-120,407),(-68,416),(-24,438),(38,460),
          (64,494),(88,536),(101,580),(100,610),(85,646),(73,675)]
    m.tube([(*f.point(x,z,10),5,10) for x,z in seam],"ffc96d","cloth",6)


def tailoring(d):
    m=Mesh("body")
    f=Cut(d)
    k,w=d.id,d.w
    hem=f.hem
    m.hem=hem*d.height
    skirt={"lord_vane":"171427","captain":"a42429"}.get(k,d.coat)
    torso={"captain":"a8b2bb","innkeeper":d.skin,"smith":"78402e","baker":"315b88"}.get(k,d.coat)
    edge={"innkeeper":"661d1e","smith":"b87449","player":"f7ce8a","baker":"e2c796",
          "lord_vane":"b42d34","herbalist":"a1d892","captain":"bcc6bf"}.get(k,d.hem)
    # The apron is sewn into the skirts. Shared rim vertices prevent the
    # backing cloth from poking through when the hem rises over a running knee.
    def skirt_color(i,j):
        if k=="baker" and i in (0,1,14,15):return "ffefc6"
        if k=="innkeeper" and 4<=i<=11:return "472927"
        if k=="lord_vane" and i not in (0,15):return d.coat
        return skirt
    if k=="merchant":
        wrap_skirt(m,f)
    else:
        m.rings([f.ring(hem+33)]+[f.ring(row[0]) for row in f.rows[1:5]],skirt_color,"robe",close=False)
        m.rings([f.ring(hem),f.ring(hem+33)],edge,"cloth")
    m.rings([f.ring(row[0]) for row in f.rows[4:]],torso,"iron" if k=="captain" else "cloth")
    neck=.76 if k in FITTED else 1
    m.lathe([(1025,81*neck,76*neck),(1092,72*neck,67*neck),(1152,77*neck,72*neck)],d.skin,"plain",10)
    if k in ("innkeeper","baker","smith"):
        apron={"baker":"ffeac3","innkeeper":"932d2e","smith":"7f4126"}[k]
        # Baker's linen apron and broad canvas bib on Bram. Ingrid's leather
        # breastplate is joined at the shoulder by copper rivets.
        bib=.76 if k=="baker" else .91
        if k!="smith":
            f.panel(m,[(z,-width*bib,width*bib) for z,width,*_ in f.rows[4:10]],apron,"cloth",12)
        for s,_ in SIDES:
            f.seam(m,[(s*w*.58,912),(s*w*.58,946),(s*w*.58,996),(s*w*.57,1036)],
                   18,apron,"cloth",16)
            m.tube([(s*w*.57,-79,1036,12,19),(s*w*.55,0,1053,13,19),
                    (s*w*.52,f.depth-8,955,13,19),(s*w*.6,f.base,705,12,16)],apron,"cloth",5)
            m.coin(f.point(s*w*.58,918,22),13 if k=="baker" else 16,BRASS)
        if k=="smith":
            f.seam(m,[(-105,937),(-60,931),(0,900),(60,931),(105,937)],7,"4b271f")
            for s,_ in SIDES:
                f.seam(m,[(s*27,942),(-s*26,971),(s*26,999),(-s*22,1023)],5,"df9b64",offset=14)
            m.band(1047,87,86,48,"49312b","hide",10)
        if k=="baker":
            for s,_ in SIDES:
                m.tube([(0,126,693,12,15),(s*51,134,682,22,34),
                        (s*93,123,655,14,27)],"fff1c8","cloth",6)
                m.tube([(s*4,143,688,10,16),(s*32,155,615,9,20),
                        (s*59,156,539,6,21)],"f8dfb1","robe",5)
            m.gem((0,145,689),(27,25,23),"fff3d9","cloth",7)
        if k=="innkeeper":
            m.block((144,-168,629),(37,22,93),LINEN,"robe",(0,7,0))
            m.block((144,-195,684),(42,13,29),"9caaa7","iron")
    # Waist belt follows the changing radius of the garment. Hazel's apron
    # covers the middle of her sash.
    belt="52242a" if k=="lord_vane" else "703921"
    if k=="baker":
        m.rings([f.ring(669,8),f.ring(726,8)],lambda i,j: "fff0c9" if i in (0,1,14,15) else "b48a55","cloth")
    else:
        m.rings([f.ring(667,18),f.ring(696,19),f.ring(737,19)],belt,"hide")
        y=-f.base-27
        buckle=STEEL if k in ("smith","lord_vane") else GOLD
        x=129 if k=="innkeeper" else 0
        m.block((x,y,701),(44,11,34),buckle,"iron")
        m.block((x,y-12,701),(28,4,19),belt)
    if k in ("player","fisher","tinker","captain","orchard_keeper"):
        harness(m,d,f)
    if k in ("player","fisher","miller","herbalist","lord_vane","mayor"):
        color={"player":"4cb4b0","fisher":"123552","herbalist":"afda92","lord_vane":"af242e",
               "mayor":"e6b450","miller":"d2362a"}[k]
        cowl(m,d,color,{"fisher":18,"mayor":30,"player":72,"miller":77}.get(k,57),k=="fisher")
    ornaments(m,d,f)
    return m


def harness(m,d,f):
    w,k=d.w,d.id
    ys=[z for z,*_ in f.rows if 730<=z<=1036]
    path=[((z-858)*.004*w,z) for z in ys]
    f.seam(m,path,28,"884522",offset=18)
    m.coin(f.point(0,858,27),23 if k=="player" else 16,GOLD)
    if k=="player":m.coin(f.point(0,858,33),15,"42bfbe")
    if k in ("player","tinker","orchard_keeper","captain"):
        m.block((-w*.73,-f.base*.99,646),(46,26,48),"9f4f29","hide",(0,8,-20))
        m.coin((-w*.76,-f.base-29,645),12)
    back=[(w*.69,-66,1034,11,28),(w*.66,4,1050,13,27)]
    for z in reversed(ys):
        u=((z-858)*.004*w)/f.section(z)[0]
        back.append((*f.surface(u,z,15,True),10,27))
    m.tube(back,"884522","hide",6)
    if k=="player":
        m.block((0,f.depth+21,842),(113,59,126),BOOT)
        m.block((0,f.depth+78,901),(116,21,66),"ac5c2d")
        for s,_ in SIDES:
            m.block((s*74,f.depth+94,855),(12,8,97),"51242a")
            m.block((s*74,f.depth+101,833),(17,6,16),GOLD,"iron")
    if k in ("player","orchard_keeper"):
        length,top,r=(232,1012,73) if k=="orchard_keeper" else (157,981,46)
        y=f.depth+62
        m.tube([(-length,y,top,r+5),(-105,y,top,r-4),(0,y,top,r),
                (105,y,top,r-4),(length,y,top,r+5)],"ddae6a","cloth",10)
        for s,_ in SIDES:
            m.tube([(s*92,y,top,r+3),(s*126,y,top,r+3)],BOOT,"hide",10)
            if k=="orchard_keeper":
                m.block((s*109,y+r,top),(18,6,16),GOLD,"iron")
                m.block((s*109,y+r+6,top),(9,2,8),BOOT)
                m.tube([(s*(length+2),y+cos(i*.75)*(r-2.8*i),top+sin(i*.75)*(r-2.8*i),5)
                        for i in range(24)],"865533","plank",4)


def jewel(m,center,size,stone):
    x,y,z=center
    for delta,r,c in [(0,size,GOLD),(-9,size*.68,stone)]:
        m.gem((x,y+delta,z),(r*.76,12,r),c,"iron",4)


def ornaments(m,d,f):
    w,k=d.w,d.id
    if k=="player":
        m.tube([(-68,95,1051,22,42),(-177,190,1041,20,43),
                (-239,264,951,14,42),(-300,325,964,1,3)],"44afa9","cloth",5)
    if k=="miller":
        jewel(m,f.point(0,882,7),31,"85dcde")
    if k in ("tinker","orchard_keeper","librarian"):
        m.lathe([(1002,107,102),(1041,88,89),(1075,75,73)],d.coat,"cloth",10)
        f.panel(m,[(952,-4,4),(996,-40,40),(1036,-57,57),(1060,-51,51)],"6e5034" if k=="tinker" else d.skin,"plain",19)
        if k=="tinker":f.seam(m,[(-52,967),(-37,978),(-26,966)],6,"f5d298",offset=20)
    if k in ("mayor","merchant"):
        if k=="merchant":
            m.band(1061,68,67,19,GOLD,"iron",10)
            f.panel(m,[(908,-6,6),(937,-51,51),(996,-86,86),(1036,-76,76),(1060,-57,57)],d.skin,"plain",12)
        for j in range(-7,8):
            x=j*(21 if k=="mayor" else 13)
            z=807+j*j*3.7
            m.coin(f.point(x,z,29),16 if k=="mayor" else 12,"ffd173")
        m.coin(f.point(0,798,35),53,GOLD)
        m.coin(f.point(0,798,48),35,"662153")
        if k=="mayor":jewel(m,(0,-198,964),35,"af1942")
        else:
            for s,_ in SIDES:
                f.seam(m,[(0,861),(s*53,936),(s*86,996)],8,"ffe0ac","iron",28)
    if k=="herbalist":
        # Cut glass flasks suspended from three loops under the belt.
        for i,c in enumerate(("da2035","39b433","2556c6")):
            x=78*(i-1)
            y=-f.base-44+abs(i-1)*11
            g=tr((x,y,0))
            m.tube([(x,y+16,698,9),(x,y-3,677,8),(x,y,648,7)],BOOT,"hide",5)
            m.lathe([(561,20,20),(580,39,39),(610,39,39),(626,26,26)],
                    c,"iron",7,g)
            m.lathe([(626,26,26),(638,14,14),(654,14,14),(657,19,19)],"b7e0f3","iron",7,g)
            m.band(662,16,16,15,"9f6435","plank",7,g)
            m.band(649,19,19,8,GOLD,"iron",7,g)
            m.gem((-12,-35,610),(8,5,9),"fff9e7",n=4,T=g)
        jewel(m,f.point(0,929,7),36,"905680")
    if k=="librarian":
        for s,_ in SIDES:
            f.seam(m,[(s*43,370),(s*31,462),(s*13,564),(s*11,670)],11,d.hem,"cloth",14)
            f.seam(m,[(s*11,736),(s*22,812),(s*41,902),(s*75,997),(s*95,1032)],16,d.hem,"cloth",14)
        f.panel(m,[(373,-33,33),(407,-31,31),(564,-3,3),(590,-1,1)],"2a211c","cloth",10)
    if k=="captain":
        for s,_ in SIDES:
            m.coin(f.point(s*138,844,18),10,"78808b")
            m.coin(f.point(s*98,978,17),9,"edf1e9")
        m.band(1034,131,116,79,"851d25","cloth",10)
        f.seam(m,[(-148,827),(-81,805),(0,776),(81,805),(148,827)],11,"6c737e","iron",11)
        m.rings([f.ring(745,11),f.ring(777,14)],"55596a","iron")
    if k=="lord_vane":
        # Deep navy coat with two separately edged skirts over the black trousers.
        for s,_ in SIDES:
            # A short red-edged vent in the back of the coat.
            m.tube([(*f.surface(s*max(.01,(495-z)*.00175),z,9,True),6,8)
                    for z in (332,375,418,457,495)],d.hem,"cloth",5)
            q=[]
            for z,width,*_ in f.rows[:5]:
                a=10+(681-z)*.19
                b=width*.92
                q.append((z,a if s>0 else -b,b if s>0 else -a))
            f.panel(m,q,d.coat,"robe",8)
            f.seam(m,[(s*(10+(681-z)*.19),z) for z,*_ in q],9,d.hem,"cloth",19)
            f.seam(m,[(s*x,341) for x in (79,110,136,164)],10,d.hem,"cloth",20)
            f.seam(m,[(0,762),(s*53,871),(s*102,977)],8,"a42c3f","cloth",10)
            f.seam(m,[(s*9,783),(s*44,870),(s*81,957)],5,"b0b0c3","iron",17)
        jewel(m,f.point(0,882,8),27,"882335")


# Shoulder radius, sleeve depth, elbow thickness and cuff height.
SLEEVES={
    "miller":(55,59,39,862), "merchant":(54,59,40,823),
    "baker":(60,66,43,865), "smith":(56,63,43,869),
    "herbalist":(51,56,38,828), "orchard_keeper":(54,59,40,864),
}


def sleeve(arm,d,x,s,upper,lower):
    # The shoulder slopes down from the collar into an inset sleeve. Flare
    # only the cloth at the lower edge, leaving the deltoid and wrist slim.
    r,depth,elbow,h=SLEEVES[d.id]
    flare=10 if d.id in ("baker","miller") else 2
    rows=[(619,30,32,x+78*s,-49),(701,elbow-1,elbow,x+71*s,-25),
          (757,elbow+2,elbow+2,x+65*s,-10),(795,elbow,elbow+2,x+60*s,-5),
          (h,elbow+4,elbow+6,x+52*s,-3),
          (h+10,r+flare-6,depth+flare-6,x+51*s,-3),
          (918,r+flare*.4,depth+flare*.4,x+37*s,0),
          (966,r,depth,x+21*s,0),(996,r*.84,depth*.88,x+4*s,0),
          (1019,r*.58,depth*.66,x-19*s,0),(1030,17,25,x-38*s,0)]
    arm.lathe(rows,lambda i,j:lower if j<4 else upper,"cloth",10)
    trim={"miller":"b9382a","orchard_keeper":"c1c86a","baker":"e8bd81","smith":"c57c40"}.get(d.id,d.hem)
    arm.lathe([(h-13,r-5,depth-4,x+55*s,-3),(h+14,r+flare-1,depth+flare,x+51*s,-3)],
              trim,"iron" if d.id=="smith" else "cloth",10)
    if d.id=="smith":
        arm.lathe([(h+18,r+2,depth+3,x+48*s,-2),(927,r+4,depth+4,x+34*s,0),
                   (967,r+3,depth+3,x+21*s,0),(997,49,60,x+4*s,0),
                   (1020,37,46,x-19*s,0),(1034,19,28,x-38*s,0)],"693427","hide",10)


def hand(arm,d,x,s,ink,glove,scale):
    # Use a slightly curled, tapering hand when empty. A grip has a wider
    # palm, curled knuckles on the front of the shaft, and an opposing thumb.
    k=d.id
    grip=(s<0 and k in ("baker","smith","mayor")) or (s>0 and k=="lord_vane") or k=="fisher"
    slim=k in FITTED
    u=x+(80 if slim else 71)*s
    g=scale if not slim else .79 if grip else .73
    mat="hide" if glove else "plain"
    if grip:
        arm.palm=V((u,-118 if k=="mayor" else -101,576))
        arm.lathe([(524,31*g,29*g,u,-101),(541,52*g,49*g,u,-102),
                   (603,55*g,54*g,u,-94),(632,43*g,48*g,u,-66),
                   (653,37*g,37*g,u-5*s,-47)],ink,mat,8)
        for z in (550,571,592):
            arm.tube([(u+30*g*s,-120,z,13*g),(u+9*s,-145*g-125*(1-g),z,14*g),
                      (u-21*g*s,-136*g-121*(1-g),z,12*g)],ink,mat,5)
        arm.tube([(u-25*g*s,-84,619,19*g),(u-43*g*s,-109,595,20*g),
                  (u-27*g*s,-133,584,15*g)],ink,mat,6)
    else:
        arm.palm=V((u,-64,587))
        # The fingers share a palm but each has its own taper and curl.
        g=.89 if slim else scale
        fingerless=k in ("player","tinker","captain","lord_vane")
        closed=k in ("smith","player","tinker","captain","lord_vane","innkeeper")
        fingers=d.skin if fingerless else ink
        arm.lathe([(548,36*g,31*g,u,-79),(568,48*g,38*g,u,-76),
                   (602,43*g,38*g,u,-64),(640,36*g,39*g,u-4*s,-47)],ink,mat,8)
        for i in range(4):
            dx=(i-1.5)*19*g
            length=(36,47,43,32)[i]*g
            arm.tube([(u+dx*s,-76,570,25*g,12*g),(u+dx*s,-83,547,26*g,12*g),
                      (u+(dx-4)*s,-97 if closed else -87,547-length*.57,21*g,11*g),
                      (u+(dx-12)*s,-113 if closed else -97,547-length*(.76 if closed else 1),12*g,8*g)],
                     fingers,"plain" if fingerless else mat,6)
        arm.tube([(u-24*g*s,-79,608,17*g),(u-43*g*s,-100,585,21*g),
                  (u-52*g*s,-110,558,12*g)],fingers,n=6)



def limbs(d,body):
    k=d.id
    fitted=k in FITTED
    scale=1.16 if k in ("innkeeper","captain") else .76 if fitted else 1
    arms=[]
    legs=[]
    for s,side in SIDES:
        x=(d.w+11)*s
        arm=Mesh("arm_"+side,(x,0,968 if fitted else 994),body)
        arms.append(arm)
        shoulder=90*scale
        bare=k in ("innkeeper","smith")
        upper=d.skin if bare else d.under
        exposed=bare or k in ("baker","orchard_keeper","miller","player","tinker")
        lower=d.skin if exposed else d.under
        if fitted:
            sleeve(arm,d,x,s,upper,lower)
        else:
            arm.lathe([(623,42*scale,44*scale,x+68*s,-48),(710,56*scale,55*scale,x+62*s,-24),
                       (767,61*scale,60*scale,x+54*s,-10),(807,60*scale,63*scale,x+51*s,-4),
                       (859,66*scale,67*scale,x+43*s,0),(913,shoulder*.94,shoulder*.89,x+32*s,0),
                       (968,shoulder,shoulder,x+15*s,0),(1020,shoulder*.81,shoulder*.83,x,0),
                       (1044,40,39,x-9*s,0)],lambda i,j: lower if j<3 else upper,
                      "plain" if bare else "cloth",8)
        if k=="captain":
            arm.lathe([(894,105,111,x+32*s,0),(937,116,125,x+27*s,0),
                       (1024,104,112,x+12*s,0),(1056,73,78,x-18*s,0),
                       (1069,29,35,x-30*s,0)],"b4bcc6","iron",8)
            arm.band(912,116,120,25,"6a7184","iron",8,tr((x+30*s,0,0)))
        edge={"player":LINEN,"miller":"b9382a","orchard_keeper":"c1c86a","baker":"e8bd81",
                  "captain":"521b1f","tinker":"a78944","lord_vane":"a9282a"}.get(k,d.hem)
        if k=="librarian":
            arm.band(641,54,55,30,edge,"cloth",8,tr((x+67*s,-45,0)))
        elif not bare and not fitted:
            arm.band(818,74*scale,75*scale,44,edge,"cloth",8,tr((x+50*s,-4,0)))
        if k=="captain":
            arm.coin((x+68*s,-106,956),13,"848995")
            arm.coin((x+89*s,-94,704),10,"c4c8c3")
            arm.coin((x+89*s,-106,637),9,"707884")
        if k=="merchant":
            arm.band(642,36,38,18,GOLD,"iron",9,tr((x+76*s,-45,0)))
        if k=="smith" and s<0:
            arm.band(657,39,40,49,"38282c","hide",8,tr((x+76*s,-40,0)))
        if k=="smith" and s>0:
            for z in (664,689,714):
                arm.tube([(x+51,-82+(z-664)*.22,z,4),(x+84,-80+(z-664)*.22,z+8,4)],"f7b581","hide",4)
        glove=k in ("captain","player","fisher","tinker","lord_vane") or k=="smith" and s>0
        if glove or k=="innkeeper":
            ink={"captain":"a0aab6","lord_vane":"18111f","smith":"422223"}.get(k,BOOT)
            shift=9 if k=="smith" else 0
            arm.lathe([(608,57*scale,56*scale,x+(69+shift)*s,-54),(674,63*scale,67*scale,x+(65+shift)*s,-33),
                       (739,70*scale,73*scale,x+(60+shift)*s,-17)],ink,"iron" if k=="captain" else "hide",8)
            arm.band(727,70*scale,72*scale,20,STEEL if k=="captain" else edge if not bare else "af7146",
                     "iron",8,tr((x+(60+shift)*s,-18,0)))
        ink=("211724" if k=="lord_vane" else "563023" if k in ("smith","captain") else BOOT) if glove else d.skin
        hand(arm,d,x,s,ink,glove,scale)
        hip=s*max(82,min(103,d.w*.49))
        leg=Mesh("leg_"+side,(hip,0,557),body)
        legs.append(leg)
        long=body.hem/d.height<=420
        profile=[(174,58,60),(248,62,65),(292,56,59),(328,58,66)]
        profile.extend([(366,50,51),(454,35,38),(553,21,25)] if long else
                       [(368,62,62),(450,60,64),(548,38,42)])
        cloth={"player":"b99a68","merchant":"f7dfb9","captain":"303039","tinker":"514728",
               "orchard_keeper":"58522e","lord_vane":"1a1423"}.get(k,"40313d")
        leg.lathe(profile,cloth,"cloth",8,tr((hip,0,0)))
        g=tr((hip,0,0),(0,0,6*s))
        steel=k=="captain"
        leather={"fisher":"c87b36","lord_vane":"1e1421","captain":"99a3ad"}.get(k,"5c2c23")
        trim={"captain":"606574","player":"ae6836","lord_vane":"a12627","fisher":"ae5528"}.get(k,"95522b")
        leg.lathe([(0,77,124,0,-42),(27,79,125,0,-43),(69,75,112,0,-38),
                   (105,64,84,0,-14),(139,60,65),(211,69,71),(247,75,77)],
                  lambda i,j:INK if j==0 else leather,"iron" if steel else "hide",8,g,phase=.5)
        leg.lathe([(207,75,77),(222,86,83),(263,84,84)],trim,"iron" if steel else "hide",8,g,phase=.5)
        if steel:
            leg.gem((0,-56,255),(77,46,94),"b9c3c5","iron",6,g)
            leg.band(96,75,94,26,"cbd2d2","iron",8,T=tr((hip,-20,0)))
        else:leg.coin((s*35,-69,208),11,trim if k=="lord_vane" else BRASS,T=g)
        for point in leg.verts:
            if fitted:
                point.x=hip+(point.x-hip)*.94
                point.y*=.95
            if point.z<265:
                point.z*=1.095
                toe=max(0,-point.y-62)
                point.x+=s*toe*.16
                point.y-=toe*.14
    return arms,legs
