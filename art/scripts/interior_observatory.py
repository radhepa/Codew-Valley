"""The room under the Great Rune. The stars on the floor remember Pip."""
from math import sin, cos, pi, tau, sqrt, radians
from pathlib import Path
from random import Random
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from mathutils import Vector as V
from interior_kit import Room, SIDES


def star(r,x,y,z,size,ink='gold',wall=False):
    points = []
    for j in range(10):
        a = pi*.5+pi*j/5
        d = size if j%2==0 else size*.436
        u,v = d*cos(a),d*sin(a)
        points.append((x+u,y,z+v) if wall else (x+u,y+v,z))
    r.poly(points,ink)


def lancet(r,x):
    with r.at(x,0):
        pane = [(-.399,.827),(.399,.827),(.399,2.147),(.292,2.421),
                (0,2.653),(-.292,2.421),(-.399,2.147)]
        r.loft([[(u,d,z) for u,z in pane] for d in (0,-.071)],'glass')
        for i,(a,b) in enumerate(zip(pane,pane[1:]+pane[:1])):
            r.timber((a[0],-.076,a[1]),(b[0],-.076,b[1]),
                     .139,'stone_warm' if i in (3,4) else 'stone_light',.167)
        r.block((0,-.096,1.717),(.037,.046,1.768),'iron')
        r.block((0,-.098,1.526),(.77,.047,.041),'iron')
        r.block((0,-.127,.779),(1.123,.341,.112),'stone_light')
        r.block((0,-.134,.693),(.886,.249,.071),'bronze')
        r.block((0,-.132,2.603),(.164,.114,.164),'brass',(0,45,0))


def rib(r,x):
    with r.at(x,0):
        r.block((0,-.096,1.636),(.179,.261,2.91),'verdigris_dark')
        r.block((0,-.219,1.604),(.058,.06,2.769),'bronze')
        for h in (.542,2.436):
            r.block((0,-.138,h),(.314,.303,.143),'brass')
        r.block((0,-.131,.258),(.419,.35,.515),'stone_warm')
        r.block((0,-.242,2.768),(.218,.235,.881),'verdigris',(-19,0,0))
        r.block((0,-.346,3.119),(.297,.307,.179),'bronze')
        r.block((0,-.301,2.394),(.158,.11,.158),'gold',(0,45,0))


class Drum(Room):
    def wall(self,length,style,windows,trim,bays):
        # Chamfer the two rear corners with window bays tangent to the drum.
        if bays==4:
            self.bay(6.4,(-2.486,2.486),(-3.18,-1.831,1.831,3.18))
            for s in SIDES:
                with self.at(4*s,-.8,yaw=-45*s):
                    self.bay(1.6*sqrt(2),(0,),())
            return
        side = 1 if self.frame.translation.x>0 else -1
        with self.at(.8*side,0):
            self.bay(6,(-side*.54,),(-2.954,-1.514,1.526,2.954))

    def bay(self,length,windows,ribs):
        self.block((0,.102,1.531),(length,.204,3.062),'stone')
        for z,h,d,ink in [(.176,.352,.253,'stone_mid'),(.409,.13,.342,'stone_light'),
                          (2.865,.194,.317,'verdigris'),(2.989,.057,.386,'brass'),
                          (3.122,.21,.447,'verdigris_dark')]:
            self.block((0,.052,z),(length+.013,d,h),ink)
        for x in windows:
            lancet(self,x)
        for x in ribs:
            rib(self,x)


def chart(r):
    def ring(inner,outer,h,ink,n=48,gap=0):
        for j in range(n):
            a,b = tau*(j+gap)/n,tau*(j+1-gap)/n
            r.poly([(d*cos(t),d*sin(t),h) for t,d in
                    [(a,inner),(a,outer),(b,outer),(b,inner)]],ink[j%len(ink)] if type(ink)==tuple else ink)

    def stroke(x,y,u,v,h,width,ink):
        n = V((v-y,x-u)).normalized()*width/2
        r.poly([(x+n.x,y+n.y,h),(u+n.x,v+n.y,h),(u-n.x,v-n.y,h),(x-n.x,y-n.y,h)],ink)

    with r.at(0,-.139,scale=(.928,.928,1)):
        r.poly([(2.534*cos(j*tau/48),2.534*sin(j*tau/48),.005) for j in range(48)],'carving')
        ring(2.442,2.537,.008,'bronze')
        ring(1.899,2.447,.009,('slate_base','rune','stone_dark','rune'),24,.018)
        ring(2.391,2.423,.013,'silk')
        ring(1.881,1.934,.014,'brass')
        ring(1.711,1.741,.011,'brass')
        ring(1.658,1.686,.012,'gold')
        ring(1.134,1.158,.013,'bronze')
        # The six glyph shapes from the terrace in alternating stone settings.
        glyphs = [
            [(0,-1,0,1),(0,0,.73,.77)],
            [(-.57,-1,-.57,1),(.57,-1,.57,1),(-.57,0,.57,0)],
            [(-.4,-1,-.4,1),(-.4,0,.54,.94),(-.4,0,.54,-.94)],
            [(-.65,-1,.65,1),(-.65,1,.65,-1)],
            [(0,-1,0,1),(-.63,.94,.63,.94),(-.63,-.94,.63,-.94)],
            [(-.73,-1,-.32,1),(.73,-1,.32,1),(-.42,.51,.42,.51)],
        ]
        for j in range(24):
            with r.at(0,0,0,j*15+7.5):
                for i,(x,y,u,v) in enumerate(glyphs[(j*5+j//6)%6]):
                    stroke(.139*x,2.162+.139*y,.139*u,2.162+.139*v,.016+.002*i,
                           .039,'glow_rune' if j%3==1 else 'silk')
                r.poly([(-.025,1.793,.016),(.025,1.793,.016),(.025,1.853,.016),(-.025,1.853,.016)],'brass')
        # A little serpent drawn between the stars.
        chain = [(-1.397,-.221),(-1.066,-.633),(-.617,-.877),(-.041,-.829),
                 (.296,-.506),(.045,-.176),(-.383,-.057),(-.756,.212),(-.59,.627),
                 (-.159,.826),(.273,.648),(.544,.291),(.93,.229),(1.231,.449)]
        for a,b in zip(chain,chain[1:]):
            stroke(*a,*b,.018,.069,'brass')
        for j,(x,y) in enumerate(chain):
            star(r,x,y,.022,.124 if j%3 else .171,'silk')
        star(r,1.231,.449,.026,.217,'gold')
        star(r,1.231,.449,.029,.124,'glow_rune')
        rng = Random(231)
        for j in range(57):
            a,d = rng.random()*tau,rng.uniform(.324,1.579)
            x,y = cos(a)*d,sin(a)*d
            if all((x-u)**2+(y-v)**2>.061 for u,v in chain):
                star(r,x,y,.016,rng.uniform(.027,.073),'silk' if j%2 else 'brass')


def sight(r):
    with r.at(-.193,2.948):
        r.section((0,0,0),[(0,.739,.739),(.192,.739,.739),(.284,.598,.598),
                  (.327,.465,.465),(.927,.371,.371),(1.027,.618,.618),(1.158,.618,.618)],
                  lambda i,j: ('stone_mid','stone_light','bronze','stone','gold','verdigris_dark')[j],12)
        r.beam((0,0,1.156),(0,0,1.237),.57,'bronze',n=12,cap='brass')
        r.collider('pier',(-1.006,2.131,0),(.634,3.734,1.738))
        with r.at(0,0,1.754,-24):
            for s in SIDES:
                r.timber((0,s*.438,-.529),(0,s*.438,0),.194,'brass',.117)
                r.beam((0,s*.241,0),(0,s*.553,0),.137,'bronze',n=10,cap='gold')
                r.beam((0,s*.552,0),(0,s*.611,0),.077,'iron',n=8,cap='gemstone')
            # Parallel sight and finder, clamped to a fork. Looking up through the dome.
            def axis(t,h=0):
                a = radians(33)
                return (t*cos(a)-h*sin(a),0,t*sin(a)+h*cos(a))
            def tube(t,u,d,ink,d2=None,h=0):
                r.beam(axis(t,h),axis(u,h),d,ink,d2,14)
            tube(-1.537,-.989,.117,'iron')
            tube(-1.601,-1.485,.162,'brass')
            tube(-1.195,-.239,.198,'verdigris',.277)
            tube(-.373,1.583,.318,'brass',.394)
            for t,d in [(-1.191,.228),(-.781,.267),(-.362,.357),(.318,.389),(.893,.412),(1.389,.452)]:
                tube(t,t+.099,d,'bronze')
            tube(1.439,1.901,.478,'verdigris_dark')
            tube(1.553,1.626,.492,'brass')
            tube(1.842,1.937,.519,'gold')
            tube(1.926,1.98,.439,'glow_rune',.373)
            tube(1.978,2.011,.376,'glow_rune',.196)
            for i in range(6):
                a = i*pi/3
                def claw(t,rad):
                    return V(axis(t,rad*cos(a)))+V((0,rad*sin(a),0))
                r.beam(claw(1.839,.495),claw(1.965,.51),.051,'bronze',n=5)
                r.beam(claw(1.961,.51),claw(1.998,.363),.052,'gold',.037,5)
            for t in (-.378,.447):
                r.beam(axis(t,.292),axis(t,.569),.051,'bronze',n=6)
            tube(-.641,.721,.082,'slate_dark',.113,.557)
            for t in (-.666,.612):
                tube(t,t+.117,.134,'gold',h=.557)
    # A dark sky panel keeps the brass silhouette clear.
    r.block((0,3.744,1.667),(3.463,.139,2.414),'carving')
    for s in SIDES:
        r.block((0,3.648,1.661+s*1.167),(3.486,.079,.065),'brass')
    for x,z,size in [(-1.437,2.532,.156),(-1.213,2.046,.077),(-.863,2.267,.101),
                     (-.558,2.656,.072),(1.226,1.089,.132),(1.551,1.557,.086),(.975,.802,.059)]:
        star(r,x,3.663,z,size,'silk',True)


def alcoves(r):
    for s in SIDES:
        # Two low wedges under the diagonal lancets. Small stepped boxes
        # keep the corners off the walking grid without squaring off the drum.
        x = 4*s
        r.collider('bay',(x-.85,2.309,0),(x+.85,3.8,.79))
        with r.at(x,3,yaw=-45*s):
            r.block((0,-.265,.322),(1.633,.666,.644),'verdigris_dark')
            r.block((0,-.266,.662),(1.741,.712,.106),'board_honey')
            for j in (-1,0,1):
                r.block((j*.514,-.61,.326),(.425,.043,.467),'wood')
                r.block((j*.514,-.649,.392),(.073,.056,.073),'brass',(0,45,0))
            r.lamp(.571*s,-.397,.715,.859,'west' if s<0 else 'east')
            r.books(-.14-.072*s,-.403,.715,4)
            if s<0:
                r.plant(.571,-.389,.715,.709,'teal','petal_yellow')
            else:
                r.pot(-.566,-.359,.715,.802,'slate_dark')
                for i in range(3):
                    r.beam((-.562,-.371,.961),(-.694+i*.134,-.379,1.501-i*.092),
                           .055,'canvas',n=7,cap='wood_mid')
        with r.at(2.48*s,3.587,solid='pillar'):
            r.section((0,0,0),[(0,.379,.281),(.16,.379,.281),(.637,.278,.249),
                      (.69,.369,.284),(.746,.369,.284)],'stone_warm',8,cap='stone_light')
            r.plant(0,-.087,.746,.829,'brick','petal_pink' if s<0 else 'petal_yellow')


def rest(r):
    # A window seat long enough for a visiting scholar to sleep on.
    with r.at(-4.048,.047,yaw=90,solid='couch'):
        r.block((0,0,.267),(2.357,.961,.456),'wood_dark')
        r.block((0,0,.501),(2.451,.99,.138),'wood')
        for j in (-1,0,1):
            r.block((j*.756,-.477,.276),(.647,.068,.298),'verdigris_dark')
            star(r,j*.756,-.521,.277,.118,'gold',True)
        for s in SIDES:
            r.block((s*1.189,0,.512),(.117,.996,.629),'wood_mid')
            for t in SIDES:
                r.gem((1.193*s,.432*t,.832),(.068,.068,.096),'brass',6)
        r.section((0,0,.561),[(0,1.099,.472),(.136,1.109,.467),(.167,1.016,.421)],'cobalt',10)
        r.block((-.284,-.049,.746),(.847,.961,.062),'wine')
        r.block((-.284,-.511,.566),(.847,.052,.396),'wine')
        for dx in (-.317,.317):
            r.block((-.284+dx,-.045,.782),(.041,.947,.014),'brass')
        r.block((-.284,-.542,.564),(.222,.012,.222),'silk',(0,45,0))
        r.section((.731,0,.678),[(0,.308,.353),(.134,.354,.431),(.212,.193,.284)],'silk',7)
    with r.at(4.021,-.158,solid='sun'):
        r.section((0,0,0),[(0,.649,.933),(.132,.649,.933),(.241,.611,.871),
                  (.349,.671,.942)],'stone_warm',10,cap='stone_light')
        r.section((0,0,.347),[(0,.516,.751),(.106,.631,.864),(.169,.614,.839),
                  (.257,.495,.671),(.267,.35,.545)],
                  lambda i,j: ('roof','gold','wheat','straw')[j],12)
        # The tiny coil stitched into Pip's sun pillow.
        pts = [(-.21,-.212),(-.066,-.323),(.121,-.28),(.175,-.133),(.083,-.041),
               (-.088,.01),(-.163,.142),(-.106,.291),(.084,.344),(.184,.241)]
        for a,b in zip(pts,pts[1:]):
            r.beam((*a,.621),(*b,.621),.041,'fir',n=5)
        r.gem((.179,.238,.629),(.079,.091,.041),'fir',7)
        for s in SIDES:
            r.gem((.177+s*.039,.223,.669),(.012,.013,.009),'ink',4)
        r.light('sun',.328,-.147,1.142)
    r.rug(3.735,-.107,1.353,2.412,'cobalt','brass')
    r.plant(4.195,1.58,scale=1.33,ink='teal',flowers=None,solid=True)


def orrery(r):
    with r.at(-3.609,-2.631,solid='orrery'):
        r.section((0,0,0),[(0,.526,.526),(.114,.526,.526),(.239,.364,.364),
                  (.669,.284,.284),(.795,.546,.546),(.884,.546,.546)],
                  lambda i,j: ['stone_mid','stone_light','verdigris_dark','bronze','brass'][j],10)
        r.beam((0,0,.886),(0,0,1.492),.048,'bronze',n=7)
        r.gem((0,0,1.414),(.213,.213,.211),'gold',9)
        for i,(rad,phi,ink) in enumerate([(.409,2.56,'petal_pink'),(.626,-.617,'teal'),(.815,3.525,'slate_light')]):
            def pos(a):
                return (rad*cos(a),rad*sin(a),1.241+rad*.263*sin(a+.364))
            for j in range(20):
                r.beam(pos(j*pi/10),pos((j+1)*pi/10),.019,'brass',n=4)
            r.beam((0,0,1.241),pos(phi),.027,'bronze',n=5)
            r.gem(pos(phi),(.093+i*.024,)*3,ink,7)
    r.rug(-3.609,-2.631,1.646,1.761,'cobalt','gold')
    r.plant(-4.137,1.81,scale=1.186,ink='brick',flowers=None,solid=True)


def calendars(r):
    # Mirror the waxing and waning moons over the two front bays.
    for side in SIDES:
        with r.at(side*4.8,-3.023,yaw=-side*90):
            r.block((0,-.094,1.803),(.976,.129,1.627),'verdigris_dark')
            r.block((0,-.183,1.803),(.873,.059,1.511),'slate_dark')
            for s in SIDES:
                r.block((0,-.169,1.803+s*.795),(1.043,.162,.062),'brass')
                star(r,.289*s,-.223,1.803+s*.592,.097,'gold',True)
                star(r,.233*s,-.224,1.803-s*.421,.053,'silk',True)
            r.beam((0,-.195,1.839),(0,-.232,1.839),.313,'gold',n=16,cap='silk')
            r.beam((.107*side,-.233,1.898),(.107*side,-.243,1.898),.282,'slate_dark',n=16)
            for j in range(5):
                r.block(((j-2)*.094,-.235,1.239),(.044,.018,.044),'gold',(0,45,0))
        # The wooden gallery's copper corner plates bridge the angled stone bays.
        for x,y in [(3.202,3.797),(4.791,2.201)]:
            r.beam((x*side,y,2.855),(x*side,y,3.241),.243,'verdigris_dark',n=8,cap='bronze')
            r.beam((x*side,y,3.238),(x*side,y,3.27),.087,'brass',n=6)


def charts(r):
    with r.at(3.53,-2.573,yaw=13):
        r.table(0,0,2.043,1.034,.768)
        r.lamp(.771,.164,.768,.881,'charts')
        r.block((-.19,0,.782),(1.078,.772,.028),'canvas')
        for s in SIDES:
            r.beam((-.183+.541*s,-.421,.837),(-.183+.541*s,.421,.837),.072,'silk',n=8,cap='wood_mid')
        pts = [(-.571,.139),(-.302,.179),(-.17,.052),(-.048,-.177),(.154,-.136),(.22,.193),(-.097,.166),(-.17,.052)]
        for a,b in zip(pts,pts[1:]):
            r.beam((*a,.806),(*b,.806),.009,'rune',n=4)
            star(r,*a,.821,.057,'cobalt')
        r.beam((.678,-.274,.77),(.678,-.274,.937),.096,'ink',.055,7)
        r.beam((.678,-.274,.918),(.84,-.268,1.196),.015,'wood_light',n=4)
        r.gem((.849,-.267,1.202),(.057,.024,.115),'white',5)
        r.beam((-.448,-.191,.797),(-.448,-.191,.831),.091,'cloth',n=8)
    r.stool(2.105,-2.308,.49,'verdigris')


def build():
    r = Drum('observatory',9.6,7.6)
    r.shell(floor='flagstones',walls='stone',trim='verdigris_dark',mat='cobalt')
    chart(r)
    sight(r)
    alcoves(r)
    rest(r)
    orrery(r)
    calendars(r)
    charts(r)
    r.spot('host',-1.438,1.766,37)
    r.spot('bed',-2.992,.394,-84)
    for i,p in enumerate([(1.369,1.756,-39),(2.562,-.61,-95),
                          (-1.951,-1.522,133),(1.406,-1.258,145)],1):
        r.spot(f'guest_{i:02d}',*p)
    r.export({'spot_host':'lord_vane','spot_guest_04':'player'})


if __name__ == '__main__':
    build()
