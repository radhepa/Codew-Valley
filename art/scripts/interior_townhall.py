"""The charter hearing, with a place for every citizen and one duck."""
from math import cos, sin, pi
import os
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room, SIDES
from valley_scenery import bract


class Hall(Room):
    def window(self,x,trim):
        with self.at(x,-.073):
            self.block((0,0,1.471),(1.299,.116,1.423),'glass')
            self.poly([(0,-.057,2.166)]+[(.633*cos(i*pi/10),-.057,2.166+.568*sin(i*pi/10))
                                         for i in range(11)],'glass')
            for s in SIDES:
                self.block((s*.606,-.093,1.461),(.089,.107,1.502),'wood_dark')
                for j in range(4):
                    self.block((s*.742,0,.927+j*.352),(.193,.295,.344),
                               'stone_light' if j%2 else 'stone_warm')
            for i in range(9):
                a,b = pi*(i+.016)/9,pi*(i+.984)/9
                ring = [(w*cos(t),2.151+h*sin(t)) for t,w,h in
                        [(a,.579,.52),(a,.856,.771),(b,.856,.771),(b,.579,.52)]]
                depth = .231 if i==4 else .165
                self.loft([[(u,v,z) for u,z in ring] for v in (.096,-depth)],
                          'stone_light' if i%2==0 else 'stone_warm')
            self.block((0,-.105,1.713),(.068,.113,1.974),'wood_dark')
            self.block((0,-.113,2.154),(1.227,.115,.077),'wood_dark')
            self.block((0,-.072,.698),(1.797,.41,.16),'stone_light')
            self.block((0,-.128,.593),(1.623,.301,.068),'roof_mid')


def coil(r,x,y,z,scale=1):
    with r.at(x,y,z,scale=scale):
        path = []
        for i in range(20):
            a,d = .517*i-.81,.424-.0164*i
            path.append((d*cos(a),-.023,d*sin(a)))
        for a,b in zip(path,path[1:]):
            r.timber(a,b,.061,'gold',.047)
        r.gem(path[-1],(.099,.041,.067),'gold',6)
        r.gem((path[-1][0]-.035,-.062,path[-1][2]+.017),(.014,.009,.014),'ink',4)


def insignia(r):
    with r.at(0,3.827,2.092):
        r.block((0,.073,0),(1.646,.208,1.636),'wood_dark')
        r.block((0,-.042,0),(1.549,.058,1.54),'roof_mid')
        for s in SIDES:
            for t in SIDES:
                r.block((.637*s,-.087,.637*t),(.128,.036,.128),'gold',(0,45,0))
        r.beam((0,-.062,0),(0,-.186,0),.708,'brass',n=16,cap='gold')
        r.beam((0,-.176,0),(0,-.208,0),.599,'roof_dark',n=16)
        coil(r,0,-.215,.001,1.24)
    for s in SIDES:
        with r.at(s*1.483,3.884):
            r.block((0,0,2.822),(1.163,.154,.096),'brass')
            for t in SIDES:
                r.block((t*.478,.078,2.846),(.101,.299,.147),'bronze')
                r.block((t*.426,-.102,1.995),(.047,.036,1.604),'gold')
                r.poly([(0,-.076,1.226),(.45*t,-.076,.826),(.45*t,-.076,1.235)][::t],'plum')
            r.block((0,-.044,1.996),(.923,.061,1.625),'plum')
            coil(r,0,-.092,2.129,.794)
            r.block((0,-.092,1.518),(.643,.028,.051),'silk')
            r.block((0,-.092,2.59),(.643,.028,.051),'silk')


def charter(r):
    with r.at(-.038,-.014,1.017,yaw=-6):
        r.block((0,0,.009),(1.044,.781,.017),'white')
        for s in SIDES:
            r.beam((s*.52,-.445,.061),(s*.52,.446,.061),.06,'sack',n=8,cap='canvas')
            r.block((s*.427,0,.022),(.025,.731,.008),'bronze')
        r.block((-.116,.278,.025),(.425,.034,.011),'roof_dark')
        for j in range(6):
            r.block((-.132,.165-.059*j,.025),(.422+.046*(j%3),.015,.009),'wood_mid')
        r.block((.247,-.336,.027),(.105,.373,.015),'wine')
        r.beam((.247,-.241,.034),(.247,-.241,.071),.117,'cloth',n=9)
        # The heavy stamp rests beside the fresh impression.
        r.section((.261,.127,.018),[(0,.173,.173),(.085,.173,.173),(.132,.083,.083),
                                     (.252,.056,.056),(.326,.144,.144),(.414,.142,.142),
                                     (.46,.079,.079)],lambda i,j:'wood_dark' if j>=3 else 'brass',9)
        r.beam((.261,.127,.478),(.261,.127,.497),.074,'gold',n=7)
    with r.at(.971,-.069,1.014):
        r.section((0,0,0),[(0,.186,.18),(.113,.313,.305),(.143,.3,.293),
                           (.143,.254,.246),(.083,.212,.212)],'brass',10,cap='roof_dark')
        for i in range(6):
            a = i*pi/3
            with r.at(.162*cos(a),.162*sin(a),.183,yaw=60*i):
                for j,ink in enumerate(('white','jade','white','jade','white')):
                    r.beam((0,-.093+j*.037,.0),(0,-.056+j*.037,0),.061,ink,n=6)


def hearing(r):
    with r.at(0,1.941):
        with r.at(0,0,solid='dais'):
            r.block((0,0,.454),(3.817,.864,.891),'wood_dark')
            for i in range(-2,3):
                r.block((.724*i,-.453,.491),(.653,.089,.563),'wood')
                r.block((.724*i,-.502,.491),(.534,.032,.457),'door')
                r.block((.724*i,-.535,.491),(.192,.046,.192),'brass',(0,45,0))
                r.block((.724*i,-.566,.491),(.111,.032,.111),'plum',(0,45,0))
            for s in SIDES:
                r.block((s*1.877,-.451,.481),(.154,.197,.949),'wood_mid')
                for h in (.194,.77):
                    r.block((s*1.877,-.45,h),(.189,.214,.076),'brass')
            r.block((0,0,.097),(3.978,1.024,.19),'wood_mid')
            r.block((0,0,.851),(3.982,1.023,.064),'brass')
            r.block((0,0,.942),(4.14,1.139,.144),'wood')
        charter(r)
        for s in SIDES:
            r.lamp(s*1.776,.062,1.014,.976,'hearing_'+str(s))
        for i in range(3):
            r.block((-1.089,.027,1.073+i*.118),(.571,.587,.118),'wine' if i!=1 else 'jade')
            r.block((-1.089,.012,1.073+i*.118),(.528,.582,.069),'canvas')
        r.section((-1.088,.021,1.368),[(0,.139,.139),(.043,.144,.144),(.082,.1,.1),
                   (.197,.074,.074),(.221,.014,.014)],'gold',8)
        r.beam((-1.088,.021,1.581),(-1.088,.021,1.722),.033,'wood_dark',n=6)


def benches(r):
    for s in SIDES:
        with r.at(s*2.468,-1.197,yaw=-s*90,solid='bench'):
            for x in (-1.417,0,1.417):
                r.block((x,0,.217),(.127,.568,.434),'wood_mid')
                r.block((x,0,.066),(.198,.661,.131),'wood_dark')
                r.block((x,.253,.521),(.135,.137,.969),'wood_dark')
                r.gem((x,.253,1.009),(.091,.089,.098),'brass',6)
            r.block((0,0,.424),(3.165,.664,.114),'wood')
            r.block((0,.254,.821),(2.89,.092,.253),'wood_mid')
            r.block((0,.259,.95),(3.116,.128,.079),'wood')
            for t in SIDES:
                r.block((t*.694,.22,.801),(1.224,.063,.162),'plum')
                r.block((t*1.42,.016,.631),(.128,.612,.09),'wood')
                r.block((t*1.42,-.235,.551),(.099,.098,.173),'wood_dark')
                for j in (.368,1.021):
                    r.block((j*t,-.068,.514),(.632,.485,.082),'roof_mid')
                    r.block((j*t,-.286,.559),(.603,.03,.009),'straw')
    r.rug(0,-.59,2.717,4.324,'door','gold')
    with r.at(0,-.59,.024):
        for s in SIDES:
            r.block((s*1.156,0,0),(.033,4.073,.007),'plum')
            for j in range(-5,6):
                r.block((s*1.057,j*.367,0),(.089,.089,.009),'silk',(0,0,45))
        for j in (-1,0,1):
            for w,h,z,ink in [(.836,.629,0,'brass'),(.765,.577,.004,'plum'),(.544,.421,.008,'door')]:
                r.poly([(w*u,h*v+1.305*j,z) for u,v in ((1,0),(0,1),(-1,0),(0,-1))],ink)
            for i in range(8):
                a = i*pi/4
                r.block((.274*cos(a),1.305*j+.244*sin(a),.014),(.105,.105,.009),
                        'gold' if i!=4 else 'white',(0,0,45))


def tower(r):
    r.bed(4.484,2.605,quilt='plum')
    r.rug(4.278,2.318,1.833,2.954,'roof_dark','brass')
    with r.at(3.615,2.854,solid='screen'):
        r.block((0,0,1.163),(.144,2.044,2.326),'wood_dark')
        for i in (-1,0,1):
            r.block((0,i*.623,1.152),(.185,.551,1.983),'plum')
        r.block((0,0,2.304),(.232,2.106,.138),'roof_mid')
        for s in SIDES:
            r.gem((0,s*.976,2.406),(.109,.112,.129),'brass',6)
    with r.at(4.477,3.852):
        r.block((0,-.056,1.978),(1.464,.162,1.452),'wood_mid')
        r.block((0,-.148,1.978),(1.316,.055,1.306),'plum')
        r.block((0,-.191,1.978),(.738,.051,.738),'brass',(0,45,0))
        r.block((0,-.225,1.978),(.566,.044,.566),'roof_mid',(0,45,0))
        coil(r,0,-.254,1.978,.696)


def records(r):
    r.cupboard(-4.386,3.324,1.742,.823,1.061,ink='roof_mid')
    r.books(-5.041,3.255,1.061,7)
    for i in range(5):
        x = -.185*(i%3)-.091*(i//3)
        z = 1.156+.163*(i//3)
        r.beam((-3.82+x,3.613,z),(-3.82+x,2.996,z),.091,'sack',n=8,cap='white')
        r.beam((-3.82+x,3.263,z),(-3.82+x,3.197,z),.095,'wine',n=8)
    # The election result, seven gilt studs and a single dissent.
    with r.at(-4.384,3.832,2.288):
        r.block((0,.094,0),(1.59,.221,.943),'wood_dark')
        r.block((0,-.031,0),(1.476,.052,.836),'roof_mid')
        for i in range(8):
            x,z = (i%4-1.5)*.341,.171-(i//4)*.342
            r.block((x,-.077,z),(.205,.056,.205),'gold' if i!=7 else 'white',(0,45,0))
            r.block((x,-.115,z),(.093,.041,.093),'plum',(0,45,0))
    with r.at(-5.45,2.27,yaw=90):
        r.block((0,-.162,1.986),(2.506,.184,1.602),'wood_dark')
        r.block((0,-.256,1.986),(2.299,.062,1.417),'wood')
        for i in range(6):
            with r.at(-.734+.73*(i%3),-.296,1.694+.619*(i//3)):
                r.block((0,0,0),(.538,.022,.507),'canvas' if i%2 else 'white',(0,-6+i*3,0))
                r.gem((0,-.024,.197),(.048,.025,.043),'wine',4)
                for j in range(3):
                    r.block((0,-.021,.074-.086*j),(.217+.052*j,.016,.022),'wood_mid')
    with r.at(-4.551,1.665,solid='duck'):
        r.section((0,0,0),[(0,.489,.428),(.137,.471,.422),(.209,.337,.282),
                            (.73,.314,.264),(.817,.48,.411)],'stone_warm',8)
        r.block((0,0,.844),(1.009,.883,.098),'roof_mid')
        # A painted decoy for Thistle's most reliable constituent.
        r.gem((-.044,0,1.082),(.403,.213,.228),'white',8)
        r.gem((-.1,-.137,1.103),(.232,.104,.154),'sack',6)
        r.gem((.198,-.012,1.306),(.191,.18,.19),'jade',8)
        r.gem((.349,-.088,1.266),(.156,.124,.061),'gold',6)
        r.gem((.227,-.179,1.346),(.035,.033,.042),'ink',5)
        r.block((0,-.302,.545),(.425,.143,.189),'brass')


def build():
    r = Hall('townhall',10.9,8.2)
    r.shell('tiles','stone',back=(-2.683,2.683),left=(-.496,),right=(-.496,),
            trim='roof_mid',mat='plum',gap=2.614)
    insignia(r)
    hearing(r)
    benches(r)
    records(r)
    tower(r)
    for s in SIDES:
        with r.at(s*4.316,-3.208,solid='bay'):
            r.pot(0,0,0,1.428,'roof')
            r.beam((0,0,.546),(0,0,1.052),.077,'bough',n=6)
            r.gem((0,0,1.259),(.459,.437,.554),'oak_moss',9)
            r.gem((0,0,1.619),(.31,.294,.332),'oak',8)
            for i in range(24):
                a = i*2.398
                h = 1.033+.031*i
                d = .484-.119*abs(h-1.301)-.118*(h>1.496)
                bract(r,(.19*cos(a),.19*sin(a),h),a,d-.134,.111,-.192,
                      ('oak','oak_moss','grass_dark','oak_bright')[i%4])
        with r.at(s*5.45,-2.291,yaw=-s*90):
            r.shelf(0,0,1.694,.791,.463)
            r.lamp(0,-.246,1.694,1.12,'gate_'+str(s))
    # Brass ballot chest, with one folded paper still in the slot.
    with r.at(-2.547,-3.488,yaw=-6,solid='ballots'):
        r.block((0,0,.367),(1.059,.681,.734),'wood_mid')
        r.block((0,-.338,.376),(.903,.054,.483),'roof_mid')
        for s in SIDES:
            r.block((s*.387,0,.395),(.079,.743,.784),'brass')
        r.block((0,0,.779),(1.136,.78,.104),'wood')
        r.block((0,0,.837),(.49,.11,.018),'ink')
        r.block((0,.008,.907),(.341,.018,.148),'canvas',(-13,0,0))
        r.block((0,-.392,.551),(.153,.068,.303),'brass')
        r.gem((0,-.433,.538),(.04,.017,.043),'ink',5)
    # An arrangement from Luciana at the end of the pews.
    with r.at(2.511,-3.473,yaw=4):
        r.cupboard(0,0,1.134,.665,.624,ink='plum')
        r.plant(.136,0,.624,.961,'roof','petal_pink')
    r.spot('host',-.077,3.135)
    r.spot('bed',4.351,.723,174)
    guests = [(-3.709,-.914,77),(-.826,.356,146),(.796,-1.585,-163),(3.737,-1.641,-83)]
    for i, (x, y, yaw) in enumerate(guests, 1):
        r.spot(f'guest_{i:02d}', x, y, yaw)
    cast = {'spot_host': 'mayor', 'spot_guest_02': 'player'}
    if os.getenv('ROOM_DRAFT'):
        cast.update(spot_guest_01='merchant', spot_guest_03='captain',
                    spot_guest_04='miller', spot_bed='baker')
    r.export(cast)


if __name__ == '__main__':
    build()
