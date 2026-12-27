"""Emil's workshop and the clock's lower movement."""
from math import cos, sin, pi, tau
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room, SIDES


class Tower(Room):
    def floor(self, kind):
        # Sixty-four flags, exactly. The lean-to has its own boarded floor.
        self.block((0,0,-.106), (9.6,7.2,.19), 'stone_dark')
        for j in range(8):
            for i in range(8):
                x, y = -1.6+.8*i, -3.6+.9*j
                self.poly([(x+a,y+b,0) for a,b in
                           [(.009,.008),(.791,.008),(.791,.892),(.009,.892)]],
                          ('stone','crag_light','crag_grey','stone_warm','crag_light')[(3*i+j*j+i*j)%5])
        for j in range(20):
            y = -3.6+j*.36
            self.poly([(-4.8,y,0),(-1.6,y,0),(-1.6,y+.35,0),(-4.8,y+.35,0)],
                      ('wood','board_honey','board_russet')[j%3])
        self.layer('floor')
        self.block((-1.61,0,-.019),(.101,7.2,.044),'wood_mid')


def wheel(r, x, y, z, radius, ink='brass', teeth=16, spokes=6, turn=0):
    """Pierced rim, inset spokes and a capped axle. Local axis points out of wall."""
    with r.at(x,y,z,scale=radius):
        n = teeth or 16
        for j in range(n):
            a,b = (turn+tau*i/n for i in (j,j+1))
            rim = [(s*sin(t),s*cos(t)) for s,t in ((.76,a),(.76,b),(1,b),(1,a))]
            r.loft([[(u,d,v) for u,v in rim] for d in (.09,-.09)],ink)
            if teeth:
                t = (a+b)*.5
                r.block((1.04*sin(t),0,1.04*cos(t)), (2.56/n,.166,.16),ink,(0,t*360/tau,0))
        for j in range(spokes):
            a = turn+tau*j/spokes
            r.timber((0,0,0),(.85*sin(a),0,.85*cos(a)),.128,ink,.137)
        r.beam((0,.122,0),(0,-.124,0),.239,'bronze',.207,9)
        r.beam((0,-.124,0),(0,-.177,0),.121,'iron',n=6,cap='gold')


def movement(r):
    with r.at(.38,3.6,solid='movement'):
        r.block((0,-.18,1.55),(3.51,.36,3.1),'slate_dark')
        r.block((0,-.408,.158),(3.65,.832,.316),'stone_mid')
        r.block((0,-.419,.317),(3.72,.85,.112),'stone_light')
        for s in SIDES:
            x = s*1.73
            for j in range(7):
                r.block((x,-.326,.56+j*.356),(.326+.094*(j%2),.64,.345),
                        ('stone','stone_warm','stone_light')[j%3])
            r.block((x,-.339,2.945),(.529,.705,.175),'stone_light')
            r.block((s*1.468,-.41,1.668),(.079,.127,2.597),'brass')
        r.block((0,-.337,3.072),(3.87,.536,.164),'slate')
        r.block((0,-.63,3.083),(3.902,.055,.059),'brass')
        for x,h in [(-1.235,1.11),(-.925,.758),(.985,1.2),(1.279,.903)]:
            r.beam((x,-.509,2.98),(x,-.509,h),.024,'gold',n=5)
            r.section((x,-.509,h),[(-.284,.054,.054),(-.22,.113,.113),
                      (.115,.113,.113),(.165,.054,.054)],'bronze',8)
            for dz in (-.18,.029):
                r.beam((x,-.509,h+dz),(x,-.509,h+dz+.047),.12,'gold',n=8)
        for x,z,size,count,ink in [(-.73,2.28,.581,18,'brass'),(.359,2.171,.431,14,'bronze'),
                                   (1.096,2.495,.301,10,'gold')]:
            r.beam((x,-.349,z),(x,-.597,z),.083,'iron')
            wheel(r,x,-.595 if ink=="bronze" else -.49,z,size,ink,count,6,.1)
        # A long, slightly off-centre swing, with a sunburst hammered into the bob.
        r.beam((0,-.355,2.882),(0,-.722,2.882),.122,'iron',n=10,cap='gold')
        r.timber((0,-.657,2.882),(.3,-.657,.554),.103,'gold',.06)
        with r.at(.246,-.683,.976):
            for y,size,ink in [(0,.467,'bronze'),(-.05,.427,'gold'),(-.092,.357,'brass')]:
                r.beam((0,y,0),(0,y-.051,0),size,ink,n=20)
            for i in range(12):
                a = tau*i/12
                r.poly([(rad*sin(t),-.146,rad*cos(t)) for rad,t in
                        [(.164,a+.226),(.339,a),(.164,a-.226)]],'silk')
            r.gem((0,-.158,0),(.182,.069,.182),'gold',10)
        r.light('sun',-.264,-1.481,1.242)


def dial(r):
    with r.at(.395,-.262):
        for i,(rad,ink) in enumerate([(1.985,'slate_dark'),(1.934,'brass'),(1.866,'jade'),
                                      (1.769,'silk'),(1.737,'slate_dark'),(1.364,'gold'),
                                      (1.316,'door'),(1.19,'jade')]):
            r.poly([(rad*cos(j*tau/48),rad*sin(j*tau/48),.006+.003*i) for j in range(48)],ink)
        for j in range(60):
            a = -j*tau/60
            with r.at(0,0,.026,a*360/tau):
                if j%5:
                    r.poly([(x,y,0) for x,y in [(-.017,1.614),(.017,1.614),(.017,1.69),(-.017,1.69)]],'brass')
                else:
                    r.poly([(-.112,1.548,0),(0,1.376,0),(.112,1.548,0),(0,1.723,0)],
                           'gold' if j%15 else 'white')
        # Sun and moon, copied from the dial above the village.
        for x,y in ((-.635,.47),(.562,.571)):
            r.poly([(x+.189*cos(j*tau/16),y+.189*sin(j*tau/16),.031)
                    for j in range(16)],'silk' if x>0 else 'gold')
            if x>0:
                r.poly([(x+.089+.164*cos(j*tau/16),y+.063+.164*sin(j*tau/16),.034)
                        for j in range(16)],'jade')
            else:
                for j in range(8):
                    a = j*pi/4
                    r.poly([(x+d*cos(t),y+d*sin(t),.03) for d,t in
                            [(.209,a-.231),(.316,a),(.209,a+.231)]],'gold')
        for yaw,length in [(-90,1.253),(-127.5,.868)]:
            with r.at(0,0,.032 if yaw == -90 else .036,yaw):
                r.poly([(x,y,0) for x,y in [(-.043,-.24),(.043,-.24),(.076,length-.212),
                                            (0,length),(-.076,length-.212)]], 'silk')
        r.beam((0,0,.028),(0,0,.04),.147,'bronze',n=10,cap='gold')


def workshop(r):
    with r.at(-3.237,3.6):
        for i in range(9):
            r.block(((i-4)*.327,-.123,1.565),(.322,.225,2.863),
                    ['board_russet','wood','wood_mid'][i%3])
        for s in SIDES:
            r.block((1.398*s,-.254,1.494),(.159,.217,2.988),'wood_dark')
            r.timber((1.393*s,-.275,2.281),(.674*s,-.275,2.976),.124,'wood_mid')
        r.block((0,-.254,2.91),(2.82,.209,.129),'wood_dark')
        r.block((0,-.276,1.803),(2.504,.109,1.01),'wood_dark')
        for i in range(2):
            with r.at(-.635+1.27*i,-.34,1.497,scale=1-.13*i):
                r.block((0,-.018,.073),(1.019,.104,.119),'wood_light')
                for j in range(5):
                    x,h = (j-2)*.183,.318+.065*j
                    r.beam((x,-.064,-.081),(x,-.064,h),.023,'stone_light',n=5)
                    r.beam((x,-.064,h-.194),(x,-.064,h+.068),.058,
                           'cloth' if not i else 'verdigris',.069,7,cap='brass')
                    r.beam((x,-.064,h-.215),(x,-.064,h-.15),.064,'gold',n=6)
        r.shelf(0,-.233,2.434,2.317,.391)
        r.books(-.957,-.429,2.434,5)
        for j in range(3):
            r.block((.343+j*.316,-.421,2.57),(.299,.331,.272),'wood_light')
            r.block((.343+j*.316,-.593,2.57),(.163,.026,.069),'iron')
        r.table(0,-.83,2.761,1.046,.827,ink='board_honey')
        for x in (-.995,.995):
            r.stool(x*.773,-1.817,.499,'door' if x>0 else 'wood_light')
            for j in range(3):
                r.block((x,-.993,.204+.188*j),(.614,.553,.174),'wood')
                r.block((x,-1.287,.204+.188*j),(.22,.046,.05),'brass')
        r.lamp(-1.098,-.963,.827,.924,'bench')
        r.block((-.488,-.926,.836),(.668,.626,.018),'canvas',(0,0,8))
        r.beam((-.482,-.941,.846),(-.482,-.941,.903),.221,'brass',n=12,cap='white')
        r.block((-.418,-.939,.912),(.162,.03,.014),'iron')
        r.block((-.495,-.872,.913),(.029,.169,.017),'iron')
        for x in (.164,.444,.724):
            r.beam((x,-.9,.827),(x,-.9,.868),.118,'bronze',n=10,cap='gold')
            r.beam((x,-.9,.867),(x,-.9,.893),.044,'iron',n=6)
        r.pot(1.074,-.822,.827,.736,'slate')
        for j in range(3):
            r.beam((1.074,-.822,1.062),(.943+.134*j,-.817,1.383-.042*j),.027,'wood_light',n=5)
    r.rug(-3.204,1.546,2.677,1.378,'wine','brass')


def stove(r):
    with r.at(-4.148,-.56,yaw=72,solid='stove'):
        r.block((0,0,.066),(1.036,.983,.132),'stone_dark')
        r.section((0,0,0),[(.132,.407,.407),(.225,.338,.338),(.328,.435,.435),
                  (.851,.418,.418),(.957,.293,.293),(1.033,.364,.364)],'iron',8,pi/8)
        for h in (.298,.849):
            r.beam((0,0,h),(0,0,h+.047),.444,'bronze',n=8)
        r.block((0,-.389,.599),(.509,.063,.414),'ink')
        r.block((0,-.429,.584),(.419,.037,.303),'glow_fire')
        for x in (-.148,0,.148):
            r.block((x,-.451,.578),(.042,.05,.362),'iron')
        r.beam((0,.129,1.03),(0,.129,2.619),.147,'iron',n=9)
        r.beam((0,.129,2.568),(0,.741,2.568),.149,'iron',n=9)
        for h in (1.035,1.726,2.404):
            r.beam((0,.129,h),(0,.129,h+.087),.173,'bronze',n=9)
        r.light('stove',0,-.712,.58)


def henrietta(r):
    r.cupboard(-3.547,-2.781,1.883,.839,.702,ink='door')
    with r.at(-3.824,-2.781,.702,33):
        for s in SIDES:
            r.beam((.105*s,0,0),(.105*s,0,.278),.038,'bronze',n=5)
            r.block((.105*s,-.059,.031),(.098,.207,.062),'iron')
        r.gem((0,0,.399),(.309,.369,.25),'brass',8)
        r.gem((0,-.228,.638),(.202,.192,.201),'gold',7)
        for s in SIDES:
            r.gem((s*.119,-.367,.663),(.034,.034,.039),'ink',5)
            r.gem((s*.255,.03,.388),(.085,.226,.159),'bronze',6)
        for j in range(3):
            r.gem((0,-.297+.093*j,.819),(.053,.061,.102-j*.013),'cloth',5)
            r.beam((0,.23,.425),((j-1)*.116,.438,.789-.08*abs(j-1)),.087,'slate',.047,5)
        r.beam((0,-.378,.589),(0,-.544,.574),.072,'bronze',.006,5)
        r.gem((0,-.39,.51),(.058,.056,.086),'cloth',5)
    r.pot(-3.029,-2.77,.702,.802,'slate','straw')
    r.gem((-3.029,-2.77,1.124),(.104,.104,.161),'white',7)
    r.crate(-2.127,-2.978,size=.73)
    r.plant(-2.127,-2.978,.73,.819,'brick','petal_yellow')


def nook(r):
    r.bed(3.844,2.302,quilt='door')
    r.rug(2.779,1.937,1.127,2.243,'wine')
    r.cupboard(2.69,2.99,.758,.618,.691)
    r.lamp(2.684,2.954,.691,.862,'bedside')
    r.plant(3.989,3.391,1.0765,.571,'brick','petal_pink')
    with r.at(3.819,1.041,solid='rims'):
        for s in SIDES:
            r.block((.814*s,0,1.072),(.097,.136,2.144),'wood_mid')
            r.gem((.814*s,0,2.144),(.089,.091,.108),'gold',6)
        r.block((0,0,.204),(1.71,.178,.282),'wood')
        r.block((0,.036,.849),(1.647,.092,.091),'wood_dark')
        wheel(r,-.208,-.057,.845,.604,'bronze',0,5)
        r.block((.622,.035,1.54),(.371,.083,.077),'wood_dark')
        wheel(r,.476,-.028,1.539,.352,'brass',0,5)
    with r.at(4.8,-1.742,yaw=-90):
        r.shelf(0,0,1.896,1.852,.429)
        r.books(-.746,-.239,1.896,6)
        r.plant(.44,-.235,1.896,.758,'teal',None)
    r.cupboard(4.234,-1.654,2.149,.766,.89,-90,'slate')
    with r.at(4.232,-1.755,.89,-67):
        r.block((0,0,.259),(.577,.275,.513),'wood_mid')
        r.beam((0,.133,.477),(0,-.134,.477),.291,'wood_mid',n=12)
        r.beam((0,-.131,.477),(0,-.183,.477),.254,'brass',n=12,cap='canvas')
        r.timber((0,-.197,.477),(.135,-.197,.573),.031,'ink')
        r.timber((0,-.199,.477),(-.062,-.199,.611),.028,'ink')
        for i in range(12):
            a = tau*i/12
            r.block((.205*sin(a),-.189,.477+.205*cos(a)),(.018,.015,.052),'wood_dark',(0,i*30,0))
    r.books(4.302,-1.124,.89,4,-90)
    r.candle(4.121,-2.433,.89)
    r.barrel(3.283,-2.908,scale=.922)
    r.plant(3.278,-2.906,.848,.802,'teal','petal_pink')


def build():
    r = Tower('clocktower',9.6,7.2)
    r.shell(walls='stone',back=(3.682,),left=(1.353,),right=(-.137,),trim='slate',mat='door')
    movement(r)
    dial(r)
    workshop(r)
    stove(r)
    henrietta(r)
    nook(r)
    r.spot('host',-2.651,.743,36)
    r.spot('bed',2.551,1.695,-44)
    for i,p in enumerate([(-1.429,1.914,-34),(-1.753,-1.032,-148),(1.554,.599,-73),
                          (2.241,-1.61,-122)],1):
        r.spot(f'guest_{i:02d}',*p)
    r.export({'spot_host':'tinker','spot_guest_04':'player'})


if __name__ == '__main__':
    build()
