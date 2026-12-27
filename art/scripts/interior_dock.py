"""Marlo's hut at Willowmere. Build with art/blender.ps1."""
from math import sin, cos, tau
from pathlib import Path
from random import Random
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room, SIDES, ROOM_COLORS

ROOM_COLORS.update(driftwood='948776', board_salt='b48453', board_tar='7d4d39',
                   board_bleached='cea472', net='d8b878', fish='a0acb0', fish_dark='5e6b72')


class Boathouse(Room):
    def floor(self, kind):
        rng = Random(112)
        w, d = self.width, self.depth
        self.block((0,0,-.105),(w,d,.195),'board_tar')
        for i in range(24):
            x = -w/2+i*w/24+.007
            a,b = rng.uniform(-2,-.61), rng.uniform(.51,2.2)
            for y,h in [(-d/2,a),(a,b),(b,d/2)]:
                end = x+w/24-.014
                self.poly([(x,y+.006,0),(end,y+.006,0),(end,h-.006,0),(x,h-.006,0)],
                          rng.choice(['board_salt','board_bleached','driftwood','board_salt','wood']))
                for u in (x+.065,end-.065):
                    self.poly([(u-.014,y+.065,.0007),(u,y+.049,.0007),(u+.014,y+.065,.0007),
                               (u,y+.082,.0007)],'board_tar')
        self.layer('floor')

    def wall(self, length, style, windows, trim, bays):
        self.block((0,.11,1.54),(length,.195,3.08),'wood_dark')
        n = round(length/.334)
        for i in range(n):
            x = length*((i+.5)/n-.5)
            self.block((x,.049,1.586),(length/n-.013,.101,2.99),
                       ['board_tar','wood','board_salt','board_honey','board_salt'][i%5])
        for z,h,ink in [(.19,.38,'wood_mid'),(.41,.071,'door'),(2.9,.148,'reed'),(3.1,.244,'wood_dark')]:
            self.block((0,.018,z),(length,.273,h),ink)
        for j in range(bays+1):
            x = length*(j/bays-.5)
            if all(abs(x-u)>.85 for u in windows):
                self.block((x,-.012,1.522),(.198,.233,3.044),'wood_dark')
                for h in (2.583,2.68,2.777):
                    self.block((x,-.025,h),(.224,.256,.073),'rope')
        for u in windows:
            self.window(u, trim='shutter')


def cork(r,x,y,z,ink,scale=1):
    with r.at(x,y,z,scale=scale):
        r.section((0,0,0),[(-.221,.042,.042),(-.125,.123,.123),(-.068,.144,.144),
                  (.058,.144,.144),(.155,.105,.105),(.216,.053,.053)],
                  lambda i,j: 'white' if j==2 else ink,7)
        r.beam((0,0,.207),(0,0,.293),.034,'wood_light',n=5)


def net(r):
    # Each course follows the sag of the head rope. Offset alternating knots.
    def knot(i,j):
        t = (i+.5*(j%2))/14
        belly = 4*t*(1-t)
        return -2.67+4.552*t, 3.208-.136*belly-.042*sin(j*.89), 2.806-.557*belly-.192*j
    for j in range(7):
        for i in range(14):
            a = knot(i,j)
            if j in (0,6):
                r.beam(a,knot(i+1,j),.034,'rope',n=5)
            if not j and i%2:
                x,y,z = a
                cork(r,x,y-.053,z,'teal' if i%4==1 else 'cloth',1.027)
            if j<6:
                for d in (0,1):
                    r.beam(knot(i+d,j+j%2),knot(i,j+1-j%2),.015,'net',n=3)
    for i in (0,14):
        x,y,z = knot(i,0)
        r.beam((x,3.53,z),(x,y-.093,z),.083,'iron',n=7,cap='brass')
    # The lead line is weighted with dark stones.
    for i in (1,4,7,10,13):
        r.gem(knot(i,6),(.071,.071,.086),'iron',5)


def coil(r,x,y,z,scale=1):
    with r.at(x,y,z,scale=scale):
        def p(i):
            a = tau*i/15
            b = .089+.0056*i
            return b*cos(a),b*sin(a),.035
        for i in range(45):
            r.beam(p(i),p(i+1),.043,'rope',n=4)


def float_stand(r):
    with r.at(-3.501,2.935):
        r.cupboard(0,0,1.36,.836,.994,ink='door')
        r.block((0,.328,1.756),(1.199,.131,1.524),'wood_dark')
        r.block((0,.24,1.756),(1.075,.064,1.397),'verdigris_dark')
        for s in SIDES:
            r.block((s*.476,.193,1.785),(.026,.044,1.195),'brass')
            r.timber((s*.437,-.081,1.171),(s*.151,-.081,1.525),.062,'brass')
            r.gem((s*.177,-.081,1.519),(.071,.065,.077),'gold',6)
            r.candle(s*.533,.021,.994,.285)
        r.block((0,-.077,1.085),(1.022,.427,.182),'bronze')
        r.block((0,-.077,1.181),(1.05,.446,.064),'gold')
        r.beam((0,-.081,1.198),(0,-.081,1.521),.057,'brass',n=6)
        r.section((0,-.081,1.744),[(-.343,.059,.061),(-.18,.224,.204),
                  (.101,.24,.214),(.271,.167,.153),(.364,.064,.063)],
                  lambda i,j: ['wood_mid','straw','cloth','wood_light'][j],8)
        r.beam((0,-.081,2.093),(0,-.081,2.242),.044,'wood_light',n=6)
        r.block((0,-.296,1.702),(.162,.03,.162),'wood_dark',(0,45,0))
        r.block((0,-.318,1.702),(.083,.017,.083),'gold',(0,45,0))
        r.light('gran',0,-.961,1.307)


def work(r):
    r.table(-3.819,.355,2.835,1.02,yaw=90,ink='wood_light')
    r.lamp(-3.824,1.469,.76,1.082,'mending')
    r.stool(-2.885,-.732,ink='door')
    coil(r,-3.879,-.613,.76,.933)
    # A patch of net on the bench and a bone shuttle threaded with red yarn.
    for i in range(6):
        x,y = -4.167+.133*i,-.037+.17*i
        r.beam((x,-.093,.784),(x,.94,.784),.014,'wood_dark',n=4)
        r.beam((-4.221,y,.795),(-3.463,y,.795),.014,'board_tar',n=4)
    with r.at(-3.837,.48,.816,32):
        r.block((0,0,.029),(.108,.512,.058),'canvas')
        r.block((0,0,.037),(.141,.253,.077),'cloth')
    # Split cane seat below the drying net.
    with r.at(-.475,2.772,solid='cane'):
        for s in SIDES:
            for t in SIDES:
                r.block((1.44*s,.261*t,.26),(.112,.123,.52),'wood_mid')
            r.block((0,s*.281,.435),(3.489,.112,.147),'wood_dark')
        for i in range(8):
            r.beam((-1.794,(i-3.5)*.105,.561),(1.794,(i-3.5)*.105,.561),
                   .054,'reed' if i%3 else 'straw',n=6,cap='endgrain')
        for x in (-1.556,1.556):
            r.block((x,0,.565),(.088,.843,.124),'door')
    r.lamp(.614,2.708,.615,.919,'bench')
    coil(r,-1.709,2.784,.616)
    r.pot(.083,2.751,.615,.627,'teal','water')


def bunk(r):
    r.bed(3.198,2.134,-90,'teal')
    r.rug(3.171,1.077,2.302,.76,'verdigris_dark','straw')
    with r.at(3.136,3.242):
        for i in range(19):
            h = 2.051+.125*sin(i*1.58)
            x = (i-9)*.124
            r.beam((x,0,.268),(x,0,h),.061,'straw' if i%3 else 'reed',n=6)
        for z in (.61,1.749):
            r.block((0,-.062,z),(2.452,.089,.071),'rope')
        for s in SIDES:
            r.block((1.221*s,.013,1.117),(.102,.159,2.234),'wood_mid')
    r.collider('reeds',(1.848,3.085,0),(4.432,3.48,2.242))
    r.plant(1.727,2.567,0,1.247,'brick','petal_pink',True)


def stove(r):
    with r.at(3.653,-1.699,solid='stove'):
        r.block((0,0,.051),(1.241,1.207,.102),'stone_dark')
        r.section((0,0,.084),[(0,.35,.35),(.226,.485,.467),(.618,.466,.453),
                  (.878,.331,.333),(.963,.413,.413)],'iron',10)
        r.block((0,-.436,.513),(.581,.133,.383),'bronze')
        r.block((0,-.512,.513),(.479,.031,.263),'glow_fire')
        for i in range(4):
            r.block(((i-1.5)*.112,-.54,.51),(.036,.051,.284),'iron')
        r.beam((0,.205,1.024),(0,.205,3.114),.149,'iron',n=9)
        for z in (1.233,2.577,3.053):
            r.beam((0,.205,z),(0,.205,z+.093),.183,'bronze',n=9)
        r.pot(0,-.16,1.047,.704,'verdigris','water')
        r.light('stove',-.481,-.712,.565)


def catch(r):
    with r.at(-2.512,-2.54,yaw=-11,solid='catch'):
        r.block((0,0,.203),(1.79,.908,.406),'wood')
        r.block((0,0,.411),(1.717,.849,.037),'board_tar')
        for s in SIDES:
            r.block((0,s*.454,.392),(1.861,.068,.27),'board_honey')
            r.block((s*.891,0,.393),(.078,.884,.262),'wood_light')
            r.block((0,s*.458,.12),(1.824,.079,.08),'wood_dark')
        for i in range(5):
            with r.at((i-2)*.324,0,.513,12+180*(i%2)):
                r.gem((0,.054,0),(.131,.304,.094),'fish' if i%2 else 'water',7)
                r.gem((0,.078,.064),(.074,.243,.046),'fish_dark',6)
                r.poly([(-.148,-.376,.004),(.139,-.376,.004),(0,-.143,.023)],'teal')
                r.gem((.038,.189,.123),(.029,.031,.026),'ink',4)
    r.barrel(-3.946,-2.339)
    r.barrel(-3.94,-1.544,scale=.812)
    for i in (-1,0,1):
        x = -3.941+i*.127
        r.beam((x,-2.333,.914),(x+i*.434,-2.323,2.547+.37*i),.042,'reed',.019,6)
        cork(r,x+i*.302,-2.333,1.831+i*.234,'cloth' if i else 'teal',.68)
    r.barrel(2.274,-2.869,scale=.847)
    r.plant(2.274,-2.864,.779,.88,'teal','petal_white')
    with r.at(3.741,-2.906,solid='firewood'):
        for i in range(9):
            x = (i%5-2)*.221+.106*(i//5)
            z = .114+.184*(i//5)
            r.beam((x,.328,z),(x,-.311+.061*(i%3),z),.112,'bough',n=7,cap='endgrain')
    with r.at(4.5,-2.483,yaw=-90):
        r.block((0,-.121,1.742),(1.578,.113,.118),'wood_dark')
        for i,s in enumerate(SIDES):
            v = -.204-.107*i
            r.timber((-.564*s,v,2.603),(.579*s,v,1.044),.083,'wood_light')
            r.timber((.227*s,v,1.523),(.694*s,v,.89),.252,'teal',.089)
            r.timber((.495*s,v,1.16),(.57*s,v,1.062),.264,'canvas',.097)
            r.timber((-.62*s,v,2.684),(-.49*s,v,2.503),.137,'cloth')
    with r.at(-4.5,-1.362,yaw=90):
        r.shelf(0,0,1.696,1.401,.414)
        r.books(.026,-.237,1.696,5)
        r.plant(-.359,-.193,1.696,.757,'teal','petal_pink')


def mat(r):
    r.rug(-.202,.094,3.544,2.326,'teal','silk')
    with r.at(-.202,.094,.021):
        for s in SIDES:
            for i in range(12):
                x = (i-6)*.24
                r.poly([(x,.758*s,0),(x+.119,.902*s,0),(x+.231,.758*s,0),
                        (x+.119,.813*s,0)][::-s],'straw')
        r.poly([(-.804,0,0),(.007,-.463,0),(.787,-.34,0),(1.138,0,0),
                (.787,.34,0),(.007,.463,0)],'canvas')
        r.poly([(-1.153,-.437,.003),(-.584,0,.003),(-1.153,.437,.003)],'straw')
        r.block((.674,0,.006),(.151,.149,.008),'verdigris_dark',(0,0,45))
        for x in (-.269,.039,.347):
            r.block((x,0,.009),(.155,.155,.01),'cloth',(0,0,45))


def build():
    r = Boathouse('dock',9,7)
    r.shell(left=(.434,),right=(.145,),trim='door',mat='verdigris_dark')
    net(r)
    float_stand(r)
    work(r)
    bunk(r)
    stove(r)
    catch(r)
    mat(r)
    r.spot('host',-2.595,.572,-55)
    r.spot('bed',2.315,.882,148)
    for i,p in enumerate([(-1.367,1.598,28),(.367,1.594,-32),
                          (1.901,-1.184,-91),(-1.463,-.941,104)],1):
        r.spot(f'guest_{i:02d}',*p)
    r.export({'spot_host':'fisher','spot_guest_03':'player'})


if __name__ == '__main__':
    build()
