"""Otto's library and the turret reading circle."""
from math import pi, sin, cos, radians
from random import Random
import os
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room, SIDES

rng = Random(31)


class Library(Room):
    def window(self, x, trim):
        # Leaded lancet under a fan of limestone voussoirs.
        with self.at(x,-.105):
            def arc(i, radius):
                a = i*pi/10
                return radius*cos(a), 2.109+radius*sin(a)
            self.poly([(-.585,-.048,.56),(.585,-.048,.56)] +
                      [(u,-.048,h) for u,h in [arc(i,.585) for i in range(11)]],'glass')
            for s in SIDES:
                self.block((s*.659,0,1.349),(.169,.255,1.588),'stone_light')
                self.block((s*.572,-.138,1.347),(.078,.083,1.618),'slate_dark')
            for i in range(10):
                ring = [arc(i,.535),arc(i,.753),arc(i+1,.753),arc(i+1,.535)]
                self.loft([[(u,v,h) for u,h in ring] for v in (.109,-.151)],
                          'stone_light' if i%2 else 'stone_warm')
                a,b = arc(i,.562),arc(i+1,.562)
                self.timber((a[0],-.165,a[1]),(b[0],-.165,b[1]),.072,'slate_dark')
            self.block((0,-.129,1.624),(.072,.093,2.085),'wood_dark')
            self.block((0,-.138,2.098),(1.158,.081,.067),'wood_dark')
            self.block((0,-.123,.524),(1.644,.429,.154),'slate')
            self.block((0,-.214,2.769),(.206,.15,.244),'cobalt')
            self.block((0,-.299,2.759),(.095,.044,.095),'gold',(0,45,0))


def stack(r,x,y,z,n):
    for i in range(n):
        with r.at(x,y,z+i*.108,yaw=rng.uniform(-14,14)):
            r.block((0,0,.054),(.408,.341,.108),rng.choice(('wine','jade','iris','slate')))
            r.block((0,-.008,.054),(.386,.34,.061),'canvas')


def case(r, x, y, yaw=0, w=2.12, rows=5):
    h = rows*.461+.224
    with r.at(x,y,yaw=yaw,solid='stacks'):
        r.block((0,.183,(h-.067)/2),(w-.08,.131,h-.067),'wood_dark')
        for s in SIDES:
            r.block((s*(w/2-.082),0,(h-.05)/2),(.124,.476,h-.05),'wood_mid')
            for z in (.126,h-.13):
                r.block((s*(w/2-.082),-.245,z),(.101,.033,.084),'brass')
        r.block((0,0,.065),(w,.523,.13),'wood_dark')
        r.block((0,0,h-.06),(w+.033,.536,.12),'wood')
        r.block((0,-.264,h-.114),(w+.04,.053,.058),'cobalt')
        for j in range(rows):
            z = .162+j*.461
            r.block((0,-.013,z-.028),(w-.215,.451,.056),'wood')
            # Only show the spines, shoulders and head edges of the close-packed books.
            u = -w/2+.155
            while u < w/2-.26:
                a = min(rng.uniform(.089,.176),w/2-.153-u)
                b = rng.uniform(.265,.399)
                v = rng.uniform(-.228,-.174)
                ink = rng.choice(('iris','jade','wine','roof_dark','slate','brick','cobalt',
                                  'door','wood_mid','shutter','vermillion','wheat_dark'))
                for points in [[(u,v,z),(u+a,v,z),(u+a,v,z+b),(u,v,z+b)],
                               [(u,v,z),(u,v,z+b),(u,.119,z+b),(u,.119,z)],
                               [(u+a,v,z),(u+a,.119,z),(u+a,.119,z+b),(u+a,v,z+b)]]:
                    r.poly(points,ink)
                r.poly([(u,v,z+b),(u+a,v,z+b),(u+a,.119,z+b),(u,.119,z+b)],'sack')
                for k in (.054,b-.061):
                    r.poly([(u+dx,v-.004,z+k+dz) for dx,dz in
                            [(0,0),(a,0),(a,.022),(0,.022)]],'brass' if j%3 else 'canvas')
                u += a+.009


def study(r):
    with r.at(-3.057,.42,yaw=12):
        r.table(0,0,3.012,1.126,.837,ink='board_honey')
        r.block((0,-.501,.644),(2.728,.048,.185),'wood_mid')
        for x in (-.891,0,.891):
            r.block((x,-.532,.641),(.82,.045,.154),'wood')
            r.gem((x,-.563,.644),(.065,.049,.056),'brass',5)
        r.rug(0,0,1.39,.952,'jade','brass',z=.848)
        r.lamp(-1.301,.361,.837,.947,'desk')
        # Nine hundred pages, divided into tied quires.
        for u,v,n in [(.987,.117,9),(-.978,-.228,4)]:
            for i in range(n):
                with r.at(u,v,.837+i*.079,yaw=rng.uniform(-9,9)):
                    r.block((0,0,.038),(.49,.479,.076),'white' if i%2 else 'canvas')
                    if i%3 == 2:
                        r.block((0,0,.079),(.075,.49,.009),'wine')
                        r.block((0,-.242,-.036),(.075,.012,.224),'wine')
        with r.at(-.064,-.031,.866,yaw=-7):
            for s in SIDES:
                r.block((s*.189,0,.016),(.368,.574,.031),'white')
                for i in range(6 if s<0 else 2):
                    r.block((s*.19,.19-.068*i,.034),(.228-.026*(i%3),.014,.006),'iron')
            r.block((-.13,-.25,.041),(.041,.264,.012),'wine')
        r.pot(.508,.247,.864,.553,'slate_dark','ink')
        r.beam((.508,.247,1.08),(.726,.312,1.665),.018,'brass',n=4)
        for i in range(5):
            r.gem((.598+.033*i,.28,1.336+.082*i),(.071-.008*i,.019,.099),'white',4)
        r.beam((-.586,.241,.862),(-.586,.241,.889),.155,'brass',n=9)
        r.pot(-.586,.241,.89,.506,'white','wood_mid')
        r.block((-.713,.242,1.007),(.091,.053,.105),'white')
    r.chair(-3.997,1.628,-18,'cobalt')


def vault(r):
    # Ysolde's coiled serpent on the clasp of the chained primer.
    with r.at(.089,2.995,solid='primer'):
        r.section((0,0,0),[(0,.578,.44),(.173,.572,.43),(.301,.321,.263),
                            (.887,.289,.248),(1,.619,.456)],'wood_mid',8)
        r.block((0,0,1.049),(1.307,.934,.109),'wood')
        r.block((0,0,1.228),(.884,.758,.223),'slate_dark')
        r.block((0,-.017,1.233),(.844,.758,.133),'silk')
        for s in SIDES:
            for t in SIDES:
                r.block((s*.379,t*.318,1.347),(.139,.128,.022),'brass')
        r.block((0,-.235,1.352),(.153,.415,.022),'brass')
        r.block((0,-.431,1.251),(.148,.025,.213),'bronze')
        r.section((0,0,1.359),[(0,.279,.279),(.041,.265,.265)],'brass',14,cap='teal')
        path = []
        for i in range(16):
            a,d = .579*i,.215-i*.01
            path.append((d*cos(a),d*sin(a),1.414))
        for a,b in zip(path,path[1:]):
            r.beam(a,b,.024,'gold',n=4)
        r.gem(path[-1],(.066,.043,.034),'gold',5)
        for s in SIDES:
            r.candle(.535*s,.249,1.104,.354 if s==1 else .251)
        r.light('primer',0,-.426,1.688)


def turret(r):
    with r.at(3.127,-1.697):
        for i,(rad,ink) in enumerate([(1.732,'slate_dark'),(1.674,'silk'),(1.627,'cobalt'),
                                     (1.139,'slate_light'),(1.081,'slate_dark')]):
            r.poly([(rad*cos(j*pi/8),rad*sin(j*pi/8),.01+i*.004) for j in range(16)],ink)
        for i in range(-2,3):
            a = i*pi/4
            case(r,1.51*cos(a),1.51*sin(a),45*i-90,.982,2)
        with r.at(.397,-.052,yaw=-59,solid='seat'):
            r.block((0,0,.253),(1.096,.838,.466),'wood_mid')
            r.block((0,.356,.815),(1.134,.194,.897),'wood_dark')
            r.section((0,0,.465),[(0,.566,.432),(.126,.586,.429),(.186,.506,.376)],'wine',8)
            r.block((0,.254,.956),(.952,.144,.585),'wine')
            for s in SIDES:
                r.block((s*.492,0,.609),(.112,.836,.303),'wood')
                r.gem((s*.497,.348,1.279),(.081,.081,.102),'brass',6)
            r.block((0,.17,1.029),(.248,.057,.248),'silk',(0,45,0))
        r.lamp(.003,1.507,1.146,1,'reading')
        stack(r,0,-1.501,1.146,2)


def carpet(r):
    r.rug(-.355,-.353,3.245,4.336,'cobalt','silk')
    with r.at(-.355,-.353,.026):
        for s in SIDES:
            r.block((0,s*1.854,0),(2.802,.07,.008),'slate_light')
            for i in range(-3,4):
                r.block((s*1.338,.453*i,0),(.113,.113,.008),'gold',(0,0,45))
            # The open book from the blue standard.
            r.poly([(s*x,y,0) for x,y in [(.024,-.671),(.984,-.431),(.984,.832),(.024,.596)]][::s],'silk')
            r.poly([(s*x,y,.004) for x,y in [(.128,-.49),(.87,-.332),(.87,.662),(.128,.497)]][::s],'cobalt')
            for j in range(3):
                r.block((s*.484,.34-.209*j,.009),(.515,.046,.006),'silk',(0,0,13*s))
        r.block((.347,-.367,.017),(.112,1.349,.009),'vermillion',(0,0,0))


def build():
    r = Library('library',10.6,7.8)
    r.shell('planks','stone',back=(-3.716,.089,3.894),left=(1.641,),right=(-1.497,),
            mat='slate_dark',trim='cobalt')
    for x in (-1.846,1.974):
        case(r,x,3.459,w=1.942)
    case(r,-4.885,-1.758,90,w=2.567)
    case(r,3.889,.484,w=2.09,rows=2)
    r.bed(4.348,2.349,quilt='cobalt')
    study(r)
    vault(r)
    turret(r)
    carpet(r)
    r.crate(-4.436,-3.247,size=.814)
    stack(r,-4.436,-3.245,.814,3)
    r.cupboard(-3.103,-3.207,1.597,.681,.676,ink='cobalt')
    r.books(-3.172,-3.215,.676,7)
    r.lamp(-3.646,-3.216,.676,.904,'returns')
    r.stool(-3.206,-1.414,ink='jade')
    r.plant(-4.521,3.111,scale=1.356,flowers='petal_pink',solid=True)
    r.plant(4.527,.497,1.146,.826,'brick',None)
    # Rolling ladder on the high stacks, with a brass running rail.
    with r.at(2.298,3.135,solid='ladder'):
        for s in SIDES:
            r.block((s*.267,-.319,1.271),(.077,.098,2.60),'board_honey',(-13,0,0))
            r.beam((s*.267,-.676,.087),(s*.267,-.544,.087),.087,'iron',n=8,cap='brass')
        for j in range(7):
            r.block((0,-.556+j*.077,.269+j*.333),(.576,.11,.068),'wood_light')
        r.beam((-1.199,-.086,2.422),(.62,-.086,2.422),.038,'brass',n=6)
        for u in (-1.168,.572):
            r.block((u,-.009,2.422),(.078,.222,.123),'bronze')
    with r.at(5.3,2.26,yaw=-90):
        r.block((0,-.156,2.707),(1.346,.178,.087),'brass')
        r.block((0,-.181,2.106),(1.091,.063,1.22),'cobalt')
        r.poly([(-.547,-.196,1.496),(0,-.196,1.199),(.547,-.196,1.496)],'cobalt')
        for s in SIDES:
            r.block((s*.337,-.231,2.124),(.064,.03,.613),'silk')
            for z in (1.808,2.413):
                r.block((s*.171,-.236,z),(.37,.035,.065),'silk',(0,-13*s,0))
        r.block((0,-.241,2.072),(.072,.044,.749),'silk')
    r.plant(-4.855,-2.486,2.529,.937,'teal',None)
    stack(r,-4.87,-1.373,2.529,2)
    r.spot('host',-3.174,1.853,9)
    r.spot('bed',3.096,1.942,91)
    guests = [(-2.503,-1.557,176),(-.83,-.456,-95),(1.345,1.497,-138),(2.126,-1.627,93)]
    for i, (x, y, yaw) in enumerate(guests, 1):
        r.spot(f'guest_{i:02d}', x, y, yaw)
    cast = {'spot_host': 'librarian', 'spot_guest_02': 'player'}
    if os.getenv('ROOM_DRAFT'):
        cast.update(spot_guest_01='merchant', spot_guest_03='captain',
                    spot_guest_04='miller', spot_bed='baker')
    r.export(cast)


if __name__ == '__main__':
    build()
