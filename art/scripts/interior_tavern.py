"""The Sleepy Serpent. Rebuild with art/blender.ps1 art/scripts/interior_tavern.py."""
from math import sin
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room, SIDES
from valley_scenery import ornament
from valley_finish import star


def mug(r, x, y, z, ink='canvas'):
    with r.at(x,y,z):
        r.section((0,0,0), [(0,.074,.074),(.142,.081,.081),(.181,.074,.074),
                            (.181,.058,.058),(.166,.058,.058)], ink, 7, cap='wood_mid')
        r.block((.093,0,.097), (.077,.041,.112), ink)
        r.block((.101,-.021,.097), (.037,.008,.062), 'wood_dark')


def bottle(r, x, y, z, ink, scale=1):
    with r.at(x,y,z,scale=scale):
        r.section((0,0,0), [(0,.082,.082),(.193,.086,.086),(.251,.043,.043),
                            (.326,.039,.039),(.345,.053,.053)], ink, 7, cap='wood_light')
        r.block((0,-.081,.108), (.107,.019,.098), 'canvas')


def ledger(r, x, y, z):
    with r.at(x,y,z,-11):
        for s in SIDES:
            with r.at(.166*s,0,0):
                r.block((0,0,.024), (.33,.491,.048), 'wine')
                r.block((0,0,.072), (.304,.448,.068), 'white')
                for j in range(6):
                    r.block((-.012,.118-.043*j,.109), (.193+.026*(j%3),.012,.006),
                            'wood_mid' if j else 'cloth')
                r.block((-.072,.006,.117), (.009,.304,.006), 'cloth')
        r.block((.038,-.193,.113), (.036,.229,.009), 'door')
        r.beam((.475,0,0),(.475,0,.116),.083,'ink',.059,6)
        r.beam((.475,0,.084),(.594,.025,.43),.014,'wood_light',n=4)
        r.gem((.558,.013,.305),(.044,.021,.091),'white',5)
        r.gem((.585,.018,.407),(.033,.023,.062),'white',5)


def pip(r):
    """Nightcap and S-shaped coil from the sign outside, eyes closed this time."""
    with r.at(.43,3.584,2.419):
        for s in SIDES:
            r.block((s*.856,.117,0), (.117,.195,1.017), 'wood_dark')
        r.block((0,0,0), (2.106,.126,1.078), 'wood_dark')
        r.block((0,-.073,0), (1.984,.069,.964), 'wood_light')
        r.block((0,-.115,0), (1.904,.031,.888), 'wood_mid')
        path = [(-.709,-.128,.021),(-.559,-.13,-.16),(-.306,-.14,-.23),(-.113,-.14,-.135),
                (-.188,-.14,.004),(-.427,-.14,.094),(-.46,-.14,.208),(-.329,-.14,.29),
                (-.111,-.14,.22),(.094,-.14,.041),(.302,-.14,.058)]
        for i,(a,b) in enumerate(zip(path,path[1:])):
            rad = min(.102,.022+i*.036)
            r.beam(a,b,rad,'pip_scale',min(.102,rad+.036),7)
            r.gem(b,(min(.104,rad+.037),.103,min(.108,rad+.038)),'pip_scale',6)
        for i in (2,4,6,8):
            x,y,z = path[i]
            r.gem((x,y-.1,z),(.038,.02,.031),'pip_spot',4)
        r.gem((.438,-.218,.043),(.342,.156,.208),'pip_scale',10)
        r.gem((.455,-.32,-.046),(.26,.061,.102),'pip_spot',8)
        for x in (.342,.567):
            for s in SIDES:
                r.beam((x,-.369,.055),(x+s*.055,-.362,.094),.017,'ink',n=5)
        r.section((.371,-.226,.203),[(0,.17,.136),(.127,.142,.102,-.056,0),
                                      (.192,.022,.025,-.243,0)],'cloth',7)
        r.beam((.183,-.326,.181),(.55,-.334,.236),.042,'white',n=6)
        r.gem((.122,-.243,.387),(.061,.06,.063),'white',6)
        for x in (-.861,.861):
            for z in (-.348,.348):
                star(r,(x,-.132,z),.077)


def bar(r):
    r.cupboard(.459,3.387,3.565,.47,.951)
    r.shelf(.425,3.8,1.74,2.303,.646)
    for row,z in enumerate((.951,1.74)):
        for i in range(9 if not row else 2):
            bottle(r,-.509+i*.222,3.274,z,['door','wine','teal','verdigris'][i%4],1+(i%3)*.16)
    for x in (1.61,1.858,-1.042,-.816):
        mug(r,x,3.224,.951)
    for x in (1.239,1.441):
        mug(r,x,3.298,1.74)
    pip(r)
    with r.at(.547,1.57,scale=(.901,1,1),solid='bar'):
        r.block((0,0,.423), (3.632,.669,.846),'wood_mid')
        for i in range(-2,3):
            x = .694*i
            r.block((x,-.341,.453),(.615,.054,.524),'wood')
            r.block((x,-.376,.453),(.519,.031,.442),'door')
            ornament(r,(x,-.409,.452),.121)
        for s in SIDES:
            r.block((s*1.793,0,.415),(.151,.757,.83),'wood_dark')
            r.block((s*1.793,0,.166),(.183,.79,.125),'brass')
        r.block((0,0,.119),(3.81,.786,.172),'wood_dark')
        r.block((0,0,.814),(3.888,.835,.14),'wood_dark')
        for i in (-1,0,1):
            r.block((0,i*.291,.912),(3.932,.284,.108),'board_honey')
        r.block((0,-.434,.853),(3.937,.041,.039),'brass')
    ledger(r,1.48,1.531,.966)
    for i in range(3):
        mug(r,-.474+.225*i,1.416+i*.038,.966)
    r.lamp(-.934,1.598,.966,.87,'bar')
    r.plant(2.158,1.811,.966,.597,'teal','petal_yellow')
    for x in (-.96,1.97):
        r.stool(x,.775, .603, 'wood_light')


def hearth(r):
    r.fireplace(-3.466,3.625)
    with r.at(-3.466,3.625):
        # A black stewpot on the crane.
        r.pot(0,-.65,.627,1.16,'iron','brick_light')
        r.beam((0,-.65,1.308),(0,-.65,1.569),.027,'iron',n=5)
        for s in SIDES:
            r.beam((0,-.65,1.315),(.274*s,-.65,1.06),.022,'iron',n=5)
            r.gem((s*.267,-.65,1.046),(.054,.042,.04),'bronze',5)
        for x,h in [(-.919,.256),(-.675,.17),(.928,.281)]:
            r.candle(x,-.792,1.89,h)
        for x in (.376,.649):
            r.block((x,-.951,1.699),(.154,.054,.386),'cloth')
            r.block((x,-.955,1.865),(.181,.066,.107),'white')
            r.block((x-.043,-.961,1.534),(.232,.061,.117),'cloth')
        r.beam((0,-.403,2.278),(0,-.752,2.278),.262,'bronze',.316,10)
        r.beam((0,-.761,2.534),(0,-.54,2.865),.056,'iron',n=6)
        r.beam((0,-.53,2.836),(0,-.282,2.836),.043,'brass',n=6)
    r.stool(-3.921,1.618,.474,'door')
    # Split logs, ends facing the door.
    for i in range(5):
        x = -4.753+.213*(i%3)+.109*(i//3)
        z = .111+.19*(i//3)
        r.beam((x,2.438,z),(x,1.959-.054*(i%2),z),.111,'bough',n=7,cap='endgrain')
    r.collider('logs',(-4.87,1.9,0),(-4.197,2.44,.416))
    r.barrel(-4.455,.767)
    r.barrel(-4.441,-.026,scale=.86)


def nook(r):
    r.bed(4.104,2.538,solid=False)
    r.collider('nook',(3.337,1.318,0),(4.89,3.718,2.92))
    with r.at(4.104,1.448,scale=(.895,1,1)):
        r.beam((-.839,0,2.726),(.896,0,2.726),.063,'brass',n=7)
        for s in SIDES:
            for j in range(5):
                r.section((0,0,0),[(.127,.073,.058,s*(.478+.071*j),-.037*(j%2)),
                            (1.163,.058,.047,s*(.61+.04*j),-.036*(j%2)),
                            (2.737,.105,.081,s*(.142+.144*j),-.061*(j%2))],
                          'wine' if j%2 else 'cloth',5)
            r.block((s*.687,-.019,1.163),(.294,.171,.093),'brass')
            r.block((s*.792,1.153,2.805),(.11,2.394,.154),'wood_dark')
            r.block((s*.792,.085,1.37),(.118,.11,2.74),'wood_dark')
        r.block((0,0,2.836),(1.772,.183,.17),'wood')
        ornament(r,(0,-.113,2.816),.127)


def supper(r):
    r.rug(2.79,-1.302,3.721,2.467,'jade','canvas')
    r.table(2.798,-1.319,2.882,1.068)
    for x in (1.69,3.875):
        r.chair(x,-.512,ink='door')
        r.stool(x,-2.184)
    for x in (1.854,2.851,3.798):
        for y in (-1.608,-1.013):
            r.pot(x,y,.76,.491,'canvas','brick_light')
            mug(r,x+.249,y,.76,'wood_light')
    r.candle(2.216,-1.335,.76,.288)
    r.candle(3.446,-1.335,.76,.247)
    for i in range(3):
        r.gem((2.635+.208*i,-1.324,.841),(.112,.123,.084),'wheat',7)
        r.block((2.635+.208*i,-1.351,.91),(.104,.037,.018),'silk',(0,0,47))
    r.light('supper',2.793,-1.326,1.722)
    r.table(-3.55,-1.849,1.481,.897)
    r.chair(-4.122,-1.076,-10)
    r.chair(-3.626,-2.608,172)
    mug(r,-3.937,-1.736,.76)
    r.lamp(-3.418,-1.888,.76,.81,'snug')
    r.crate(-4.392,-3.183)
    r.plant(-4.362,-3.17,.7,.861)
    r.barrel(4.319,-3.128,scale=.968)
    r.crate(3.587,-3.192,size=.598)


def weaving(r):
    # Turned lozenges and a stepped, coiled serpent woven into the runner.
    r.rug(-.31,-1.072,2.282,2.927,'wine','silk')
    with r.at(-.31,-1.072,.022):
        def diamond(x,y,a,b,z,ink):
            r.poly([(x-a,y,z),(x,y-b,z),(x+a,y,z),(x,y+b,z)], ink)
        diamond(0,0,.911,1.207,0,'silk')
        diamond(0,0,.83,1.118,.003,'jade')
        diamond(0,0,.689,.957,.006,'wine')
        for s in SIDES:
            for j in (-1,0,1):
                diamond(.887*s,j*.522,.059,.092,.002,'silk')
            for t in SIDES:
                diamond(.661*s,1.007*t,.209,.257,.002,'gold')
                diamond(.661*s,1.007*t,.107,.151,.005,'wine')
        for j,row in enumerate(['0011100','0100011','0100000','0011100','0000010','0100010','0011100']):
            for i,c in enumerate(row):
                if c=='1':
                    x,y = (i-3)*.109,(3-j)*.147
                    diamond(x,y,.089,.112,.011+.003*((i+j)%2),'silk')


def banner(r):
    # The caravan's tankard badge, repeated from the standard outside.
    r.beam((-.505,-.13,2.754),(.505,-.13,2.754),.043,'brass',n=6)
    for s in SIDES:
        r.beam((.439*s,-.131,2.754),(.439*s,.02,2.754),.052,'wood_mid',n=5)
        r.block((s*.339,-.146,2.226),(.044,.019,1.078),'gold')
    r.block((0,-.112,2.226),(.689,.05,1.064),'wine')
    r.poly([(-.36,-.126,1.697),(0,-.126,1.352),(.36,-.126,1.697)],'wine')
    for j,row in enumerate(['01010','11110','11111','11101','11111','11100']):
        for i,c in enumerate(row):
            if c=='1':
                x,z = (i-2)*.09,2.475-j*.105
                r.poly([(x+dx,-.157,z+dz) for dx,dz in
                        [(-.045,-.0525),(.045,-.0525),(.045,.0525),(-.045,.0525)]],'silk')


def keepsakes(r):
    with r.at(5,-2.684,yaw=-90):
        banner(r)
    with r.at(-5,-3.074,yaw=90):
        banner(r)
    with r.at(-5,.239,yaw=90):
        r.shelf(0,0,1.931,1.572)
        r.books(-.584,-.175,1.931,4)
        r.plant(.386,-.177,1.931,.789,'teal',None)
    # Charcoal route and crumbs of sealing wax on the old map.
    with r.at(-3.068,-1.823,.761,-13):
        r.block((0,0,.009),(.363,.541,.017),'canvas')
        for i in range(6):
            r.block((.066*sin(i*1.157),.177-.068*i,.02),(.047,.026,.009),'wood_mid',(0,0,i*37))
        r.beam((-.136,-.169,.02),(-.136,-.169,.043),.047,'cloth',n=6)
    for u in (-.087,.087):
        for v in (-.078,.078):
            r.gem((3.587+u,-3.192+v,.68),(.092,.092,.092),'apple' if u*v>0 else 'oak_bright',5)
    # A sprig in the window beside Bram.
    r.plant(2.821,3.594,1.0765,.613,'brick','petal_pink')


def build():
    r = Room('tavern',10,7.6)
    r.shell(back=(-1.456,2.777), left=(-1.573,), right=(-.391,))
    hearth(r)
    bar(r)
    nook(r)
    supper(r)
    weaving(r)
    keepsakes(r)
    r.spot('host',.391,2.535)
    r.spot('bed',4.072,.721,180)
    guests = [(.472,.545,180),(-2.659,1.751,-151),(-2.007,.163,36),
              (2.793,-.31,0),(-2.198,-1.784,-83),(2.793,-2.457,180),
              (-.61,-.368,116),(-3.346,.34,171),(1.291,-2.957,138),(-1.36,-2.965,-107)]
    for i,(x,y,yaw) in enumerate(guests,1):
        r.spot(f'guest_{i:02d}',x,y,yaw)
    r.export({'spot_host':'innkeeper','spot_guest_03':'player'}, crowd={
        'spot_guest_01':'miller', 'spot_guest_02':'merchant', 'spot_guest_07':'captain',
        'spot_guest_04':'librarian', 'spot_guest_05':'smith', 'spot_guest_06':'mayor',
        'spot_guest_08':'baker', 'spot_guest_09':'tinker', 'spot_guest_10':'herbalist',
    })


if __name__ == '__main__':
    build()
