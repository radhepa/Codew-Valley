"""Captain Rook's long hall, with the north road laid out for tomorrow."""
from math import sin, cos, tau, pi
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room, SIDES


class Hall(Room):
    def wall(self, length, style, windows, trim, bays):
        super().wall(length,style,windows,trim,bays)
        # The exterior has vertical planks between oxblood posts.
        n = round(length/.38)
        for i in range(n):
            x = length*((i+.5)/n-.5)
            self.block((x,-.007,1.646),(length/n-.009,.025,2.578),
                       ('wood','board_honey','board_russet','wood')[i%4])
        self.block((0,-.043,2.835),(length,.14,.139),'shingle')
        self.block((0,-.042,.612),(length,.133,.204),'shingle_dark')
        self.block((0,-.051,.742),(length,.143,.065),'shingle')


def coil(r, x, y, z, size):
    with r.at(x,y,z,scale=size):
        pts = [(.157*sin(j*pi/5),-.035*cos(j*pi/5),-.42+.057*j) for j in range(14)]
        for j,(a,b) in enumerate(zip(pts,pts[1:])):
            r.beam(a,b,.015+min(j,5)*.006,'gold',.022+min(j,4)*.007,5)
        r.gem(pts[-1],(.084,.059,.065),'gold',6)


def standard(r):
    r.beam((-.648,-.243,2.757),(.648,-.243,2.757),.047,'brass',n=6)
    for s in SIDES:
        r.beam((s*.443,0,2.757),(s*.443,-.237,2.757),.045,'iron',n=5)
        r.gem((s*.641,-.243,2.757),(.089,.073,.073),'gold',6)
        r.block((s*.407,-.273,1.989),(.042,.037,1.439),'gold')
    r.block((0,-.229,2.004),(.968,.062,1.517),'guild_blue')
    r.block((0,-.269,2.647),(.971,.037,.085),'gold')
    for s in SIDES:
        r.poly([(x,-.252,z) for x,z in [(s*.484,1.25),(0,1.25),(s*.484,.92)]][::s],'guild_blue')
    coil(r,0,-.323,1.927,1.186)


def crest(r):
    r.block((0,-.14,.031),(.527,.273,.408),'wood_dark')
    for s in SIDES:
        r.beam((-s*.909,-.232,-.692),(s*.82,-.232,.588),.05,'wood_light',n=6)
        r.beam((s*.74,-.232,.529),(s*.845,-.232,.607),.063,'brass',n=7)
        r.beam((s*.83,-.232,.596),(s*1.199,-.232,.872),.123,'stone_light',.006,4)
    shape = [(-.513,.558),(-.518,-.067),(-.396,-.376),(0,-.653),(.396,-.376),
             (.518,-.067),(.513,.558)]
    for y,scale,ink in [(-.289,1.118,'gold'),(-.353,1,'guild_blue')]:
        r.loft([[(x*scale,d,z*scale) for x,z in shape] for d in (y+.038,y-.037)],ink)
    r.block((0,-.414,-.038),(.106,.047,.718),'white')
    r.beam((0,-.414,-.391),(0,-.414,-.531),.056,'white',.002,4)
    r.block((0,-.419,.321),(.389,.061,.067),'brass')
    r.block((0,-.42,.448),(.063,.059,.21),'roof')
    r.gem((0,-.419,.536),(.078,.067,.079),'gold',6)
    coil(r,0,-.478,-.014,.929)


def campaign(r):
    r.rug(-.281,.019,5.151,3.271,'shingle','brass')
    with r.at(-.281,.019):
        r.table(0,0,4.41,1.581,.682,ink='wood_mid')
        for s in SIDES:
            r.block((0,.757*s,.681),(4.39,.069,.072),'wood_light')
            r.block((2.163*s,0,.687),(.073,1.449,.068),'brass')
            with r.at(0,1.222*s,solid='bench'):
                for x in (-1.699,0,1.699):
                    r.block((x,0,.201),(.169,.343,.402),'wood_mid')
                    r.block((x,0,.074),(.246,.442,.084),'wood_dark')
                r.block((0,0,.219),(3.723,.107,.096),'wood_dark')
                r.block((0,0,.417),(3.981,.444,.119),'board_honey')
                for x in (-1.361,0,1.361):
                    r.block((x,0,.487),(.723,.428,.048),'roof')
                    for t in SIDES:
                        r.block((x+.272*t,0,.512),(.036,.422,.012),'brass')
        # Rolled ends, hand-drawn river, snowy ridges and tree symbols.
        r.block((0,0,.699),(3.546,1.331,.034),'canvas')
        for s in SIDES:
            r.beam((s*1.789,-.685,.762),(s*1.789,.685,.762),.083,'silk',n=9,cap='wheat_dark')
            for t in SIDES:
                r.gem((1.616*s,.557*t,.728),(.058,.06,.046),'brass',5)
        def mark(points, ink, z=.723):
            r.poly([(x,y,z) for x,y in points],ink)
        path = [(-.719,-.665),(-.571,-.467),(-.609,-.328),(-.348,-.233),(-.105,-.271),
                (.058,-.098),(-.144,.158),(.088,.353),(.15,.662)]
        for (x,y),(u,v) in zip(path,path[1:]):
            mark([(x-.063,y),(x+.063,y),(u+.063,v),(u-.063,v)],'teal')
        for x,y,w in [(-1.375,.218,.251),(-1.122,.204,.193),(-.883,.244,.273),
                      (.535,-.549,.212),(.727,-.542,.318),(.995,-.526,.202)]:
            mark([(x-w,y),(x+w,y),(x,y+w*1.442)],'rune',.725+.01*w)
            mark([(x-w*.392,y+.91*w),(x+w*.392,y+.91*w),(x,y+1.442*w)],'white',.734)
        for x,y in [(-1.462,-.46),(-1.249,-.369),(-1.028,-.48),(.444,.18),(.687,.214),(.557,.357)]:
            mark([(x-.116,y),(x+.116,y),(x,y+.251)],'fir_deep')
            mark([(x-.084,y+.117),(x+.084,y+.117),(x,y+.319)],'shingle_light',.727)
        points = [(-1.472,-.03),(-.953,.058),(-.451,-.117),(-.29,.26),(.287,-.21),
                  (.708,.051),(1.182,.096),(1.381,.414)]
        for (x,y),(u,v) in zip(points,points[1:]):
            for j in range(1,5):
                a,b = x+(u-x)*j/5,y+(v-y)*j/5
                mark([(a-.037,b),(a,b-.031),(a+.037,b),(a,b+.031)],'roof',.738)
        for i,(x,y) in enumerate(points):
            h = .938 if i in (0,4,7) else .858
            r.beam((x,y,.712),(x,y,h),.018,'iron',n=5)
            r.gem((x,y,h),(.057,.057,.061),'cloth' if i!=4 else 'guild_blue',6)
            if h>.9:
                r.poly([(x,y,h-.141),(x+.205,y,h-.082),(x,y,h-.028)],'cloth' if i!=4 else 'guild_blue')
        for j in range(8):
            a = tau*j/8
            mark([(1.391+d*cos(t),-.347+d*sin(t)) for d,t in
                  [(.085,a-.589),(.219 if j%2==0 else .138,a),(.085,a+.589)]],'wood_mid')
        r.beam((1.391,-.347,.72),(1.391,-.347,.738),.079,'bronze',n=8)
        r.lamp(-1.998,.398,.682,.71,'road')
        cup(r,1.998,-.357,.682)
        r.candle(1.987,.354,.682,.224)


def cup(r,x,y,z):
    r.pot(x,y,z,.44,'stone_light','wood_dark')
    r.block((x+.111,y,z+.093),(.068,.042,.088),'stone_light')


def bunk(r):
    with r.at(3.964,3.892,2.026):
        crest(r)
    with r.at(3.976,2.97,solid='bunk'):
        # High legs leave room for the bag. Its bedroll faces the player.
        with r.at(0,0,.291):
            r.bed(0,0,-90,'roof',solid=False)
        for s in SIDES:
            for t in SIDES:
                r.block((s*.952,t*.551,.175),(.126,.116,.35),'wood_dark')
        r.block((.043,-.466,.186),(.753,.772,.372),'shingle_dark')
        r.block((.043,-.782,.229),(.769,.149,.251),'shingle')
        r.beam((-.393,-.936,.271),(.493,-.936,.271),.144,'sack',n=9,cap='endgrain')
        for x in (-.241,.325):
            r.beam((x,-.936,.271),(x+.077,-.936,.271),.152,'wood_mid',n=9)
            r.block((x+.039,-1.085,.272),(.087,.029,.067),'brass')
        for x in (-.207,.363):
            r.block((x,-.502,.378),(.081,.665,.027),'wood_mid')
        r.block((.044,-.711,.381),(.127,.088,.023),'brass')
        cup(r,.634,-.721,0)
        cup(r,.783,-.948,0)
    r.rug(3.859,1.737,2.424,1.092,'roof','brass')


def yard(r):
    with r.at(-5.458,.14,yaw=90,solid='boots'):
        for s in SIDES:
            r.block((s*1.19,-.402,.439),(.107,.672,.878),'wood_dark')
        for j,z in enumerate((.136,.568)):
            r.block((0,-.404,z-.048),(2.44,.678,.096),'wood_light')
            for i in range(8 if j==0 else 6):
                x = -1.008+.286*i
                leather = ['wood_mid','roof','iron','wood_dark'][(i//2+j)%4]
                r.block((x,-.49,z+.043),(.223,.458,.073),'ink')
                r.block((x,-.492,z+.111),(.217,.43,.108),leather)
                r.section((x,-.389,z+.106),[(0,.111,.132),(.208,.109,.126),
                          (.263,.134,.134),(.265,.086,.086),(.218,.078,.08)],leather,6,cap='ink')
                r.block((x,-.513,z+.194),(.121,.039,.043),'brass')
    r.rug(-3.92,.146,1.138,2.423,'roof','brass')
    # Two rows of muddy prints leading from the training yard.
    for j in range(5):
        with r.at(-3.943+(-1)**j*.126,.92-j*.366,.018,11*(-1)**j):
            r.block((0,-.053,0),(.129,.156,.006),'wood_dark')
            r.block((0,.086,0),(.12,.066,.006),'wood_dark')
    with r.at(-3.817,3.894,solid='arms'):
        # Practice blades and butt caps below the archery rings.
        r.block((0,-.385,.132),(2.372,.759,.261),'wood_dark')
        r.block((0,-.481,1.109),(2.352,.226,.144),'shingle')
        for s in SIDES:
            r.block((1.074*s,-.353,.709),(.126,.279,1.325),'wood_mid')
            for j in range(3):
                x = s*(.273+.292*j)
                r.block((x,-.444,.767),(.118,.087,1.023),'stone' if j==1 else 'wood_light')
                r.block((x,-.447,1.28),(.271,.116,.083),'brass')
                r.block((x,-.443,1.449),(.081,.083,.282),'roof')
                r.gem((x,-.443,1.594),(.068,.067,.071),'gold',5)
        r.block((0,-.088,2.187),(.479,.159,.43),'wood_dark')
        for i,(radius,ink) in enumerate([(.672,'wood_mid'),(.583,'white'),(.454,'guild_blue'),
                                        (.332,'white'),(.214,'guild_blue'),(.118,'cloth')]):
            y = -.064*i-.086
            r.beam((0,y,2.187),(0,y-.084,2.187),radius,ink,n=16)
        for x,z in [(.091,2.189),(-.204,2.343)]:
            r.beam((x,-.412,z),(x-.305,-.961,z+.233),.018,'wood_light',n=5)
            r.beam((x-.266,-.894,z+.199),(x-.326,-.996,z+.251),.056,'cloth',.031,4)
    r.barrel(-4.953,2.359,scale=.875)
    for i in range(4):
        x = -5.171+.139*i
        r.beam((x,2.372,.794),(x+.084*i,2.39,1.64+.224*(i%3)),.042,'wood_light',n=5)
    r.cupboard(-1.478,3.455,1.901,.644,.911,ink='shingle')
    r.books(-2.227,3.465,.911,5)
    r.lamp(-.798,3.434,.911,.88,'roll')
    r.plant(-1.305,3.456,.911,.69,'brick','petal_yellow')


def watch(r):
    r.fireplace(1.237,3.763)
    for x in (.379,.667,2.123):
        r.candle(x,3.067,1.89,.218 if x!=.667 else .312)
    # Old campaign sword above the fire, with its scabbard.
    for x in (.839,1.613):
        r.block((x,3.303,2.339),(.079,.583,.102),'iron')
    r.block((1.387,2.998,2.395),(1.153,.097,.148),'roof')
    for x in (.859,1.783,1.966):
        r.block((x,2.993,2.395),(.07,.115,.163),'brass')
    r.block((.787,2.994,2.395),(.075,.144,.416),'gold')
    r.block((.552,2.994,2.395),(.421,.073,.086),'wood_mid')
    r.gem((.328,2.994,2.395),(.106,.092,.096),'gold',6)
    with r.at(4.016,-2.378,yaw=9):
        r.table(0,0,1.815,1.061,.708)
        r.block((-.234,0,.714),(.833,1.072,.012),'shingle')
        for x in (-.562,.085):
            r.block((x,0,.724),(.043,1.074,.01),'brass')
        r.pot(-.224,0,.72,1.127,'iron','brass')
        r.beam((-.218,-.001,1.165),(-.218,-.001,1.253),.065,'wood_light')
        r.beam((-.421,0,.913),(-.699,0,1.173),.112,'iron',.056,7,cap='ink')
        for s in SIDES:
            r.beam((-.224,.239*s,1.064),(-.224,.18*s,1.413),.028,'bronze',n=5)
        r.beam((-.224,-.183,1.413),(-.224,.183,1.413),.045,'wood_mid',n=6)
        for j in range(3):
            cup(r,.379+.144*(j%2),-.327+.295*j,.708)
        r.lamp(-.717,.319,.708,.769,'tea')
    r.chair(4.175,-1.268,-17,'shingle')
    r.stool(2.762,-2.226,ink='roof')
    r.plant(4.87,-3.323,scale=1.129,solid=True)
    with r.at(5.5,.302,yaw=-90,solid='sill'):
        r.shelf(0,0,.817,1.84,.518)
        for x in (-.811,.811):
            r.block((x,-.389,.376),(.119,.111,.752),'wood_dark')
        r.books(-.752,-.339,.817,4)
        r.plant(.565,-.329,.817,.739,'brick','petal_pink')
    # Maps in a travelling case and the recruit sign-in chest by the door.
    r.barrel(-4.762,-2.683,scale=1.075)
    for i in range(4):
        x = -4.944+.126*i
        r.beam((x,-2.686,.976),(x+.023*i,-2.746,1.375+.084*(i%3)),.061,'canvas',n=7,cap='wood_mid')
    r.cupboard(-3.477,-2.925,1.697,.886,.731,ink='shingle')
    for j in range(2):
        r.block((-3.805,-2.878,.791+.098*j),(.629,.513,.092),'roof' if j else 'guild_blue',(0,0,j*13))
    r.block((-3.809,-2.878,.941),(.117,.481,.015),'gold',(0,0,13))
    r.pot(-3.019,-2.965,.731,.688,'brass')
    for i in range(3):
        r.beam((-3.011,-2.97,.928),(-3.191+i*.155,-2.965,1.363-.084*i),.021,'wood_light',n=5)


def build():
    r = Hall('guildhall',11,7.8)
    r.shell(back=(-1.482,),left=(.174,),right=(.208,),trim='shingle',mat='roof',gap=2.04)
    for s in SIDES:
        with r.at(5.5*s,-2.53,yaw=-90*s):
            standard(r)
    bunk(r)
    watch(r)
    yard(r)
    campaign(r)
    r.spot('host',2.717,.261,-57)
    r.spot('bed',3.923,1.107,155)
    for i,p in enumerate([(-3.254,-.406,73),(-1.683,2.167,27),
                          (-1.878,-1.971,134),(1.623,-2.234,-135)],1):
        r.spot(f'guest_{i:02d}',*p)
    r.export({'spot_host':'captain','spot_guest_01':'player'})


if __name__ == '__main__':
    build()
