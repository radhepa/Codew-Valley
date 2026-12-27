"""The Hearth Bakery. Build in background Blender with art/blender.ps1."""
from math import cos, sin, tau, pi
from pathlib import Path
from random import Random
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room, SIDES, ROOM_COLORS

ROOM_COLORS.update(flour='fff2d7', crust='c76a20', crust_light='e78f32', crumb='ffc560')


def hearth(r):
    rng = Random(43)
    with r.at(3.493,2.011,solid='oven'):
        r.block((0,1.113,1.527),(1.203,.802,3.054),'stone')
        for h in (2.53,2.934,3.134):
            r.block((0,1.113,h),(1.387,.906,.137),'stone_light' if h>3 else 'brick')
        r.section((0,0,0),[(0,1.392,1.392),(.722,1.392,1.392),
                  (.765,1.476,1.476),(.87,1.476,1.476)],'stone_dark',18,cap='stone_light')
        # Courses of stretcher bond over a bed of dark mortar.
        def course(h1,h2,a,b,n,start,inks):
            for i in range(n):
                t = (i+start)*tau/n
                r.poly([(d*sin(t+v*tau/n),-d*cos(t+v*tau/n),z)
                        for v,d,z in [(.015,a,h1),(.985,a,h1),(.985,b,h2),(.015,b,h2)]],
                       rng.choice(inks))
        for i in range(3):
            course(.018+i*.239,.243+i*.239,1.411,1.411,18,.5*(i%2),
                   ('stone','stone_warm','stone_mid','crag_light'))
        rings = [(.87,1.324),(1.119,1.318),(1.354,1.279),(1.576,1.214),
                 (1.798,1.118),(2.015,.982),(2.211,.817),(2.37,.614),(2.488,.348),(2.536,.087)]
        r.section((0,0,0),[(z,a-.036,a-.036) for z,a in rings],'brick_dark',24)
        for j,((h,a),(k,b)) in enumerate(zip(rings,rings[1:])):
            course(h+.009,k-.009,a,b,20 if j<6 else 14,.5*(j%2),
                   ('brick','roof','brick_light','roof_mid','brick'))
        r.beam((0,0,2.477),(0,0,2.562),.192,'brick',n=9)
        # Project the dark mouth beyond the curve of the oven.
        r.block((0,-1.323,.769),(2.039,.871,.227),'stone_light')
        r.block((0,-1.441,.918),(1.754,.685,.09),'stone_dark')
        r.block((0,-1.31,1.114),(1.289,.135,.436),'ink')
        for i in range(13):
            a,b = i*pi/13,(i+1)*pi/13
            r.poly([(0,-1.378,1.326),(.641*cos(a),-1.378,1.326+.51*sin(a)),
                    (.641*cos(b),-1.378,1.326+.51*sin(b))],'ink')
        for s in SIDES:
            for j in range(2):
                r.block((.759*s,-1.292,1.048+.19*j),(.292,.737,.186),'brick_light' if j else 'brick')
        for i in range(11):
            a,b = (i+.021)*pi/11,(i+.979)*pi/11
            ring = [(.609*cos(t),1.326+(.457 if i==5 else .509)*sin(t)) for t in (a,b)]
            ring += [(.927*cos(t),1.326+.822*sin(t)) for t in (b,a)]
            r.loft([[(x,y,z) for x,z in ring[::-1]] for y in (-.754,-1.662-.056*(i==5))],
                   'stone_light' if i==5 else ('brick' if i%2 else 'brick_light'))
        for i in range(5):
            x = (i-2)*.203
            h = [.281,.476,.594,.313,.428][i]
            r.section((x,-1.48,.992),[(0,.098,.071),(.31*h,.119,.083),
                      (.73*h,.074,.041,-.036,0),(h,.009,.008,.031,0)],
                      'glow' if i%2 else 'glow_fire',6)
        r.beam((-.496,-1.589,1.007),(.477,-1.611,1.007),.063,'glow_ember',n=7)
        r.light('hearth',0,-1.972,1.233)
        for i in range(9):
            x = (i%5-2)*.239+.113*(i//5)
            h = .128+(i//5)*.211
            r.beam((x,-1.119,h),(x,-1.764-.064*(i%3),h),.119,'wood_mid',n=7,cap='endgrain')


def loaf(r,x,y,z,scale=1,yaw=0):
    with r.at(x,y,z,yaw,scale):
        r.section((0,0,0),[(0,.29,.174),(.113,.357,.207),(.201,.276,.166),
                  (.239,.171,.105)],'crust_light',9,cap='crumb')
        for i in (-1,0,1):
            r.block((.131*i,0,.239),(.041,.171,.012),'canvas',(0,0,-28))


def peel(r):
    # A flattened three-strand plait. Strand height alternates at each crossing.
    with r.at(-.543,-.17,.824,6):
        r.block((0,0,.032),(1.883,.638,.064),'wood_mid')
        r.beam((.867,0,.048),(2.085,0,.052),.064,'wood_mid',.052,8)
        r.beam((1.789,0,.052),(2.068,0,.052),.067,'door',n=8)
        for k in range(3):
            rows = []
            for i in range(41):
                t = i/40
                a = 2.25*tau*t+k*tau/3
                envelope = min(1,.215+9*min(t,1-t))
                x = 1.732*(t-.5)
                y = .149*sin(a)*envelope
                z = .183+.056*sin(2*a)*envelope
                rows.append([(x,y+.104*cos(j*tau/7)*envelope,z+.089*sin(j*tau/7)*envelope)
                             for j in range(7)])
            r.loft(rows,['crust','crust_light','wheat'][k])


def worktop(r):
    r.table(-.102,.016,4.068,1.446,.818,ink='board_honey')
    r.block((-.102,-.611,.622),(3.725,.109,.239),'door')
    for i in range(3):
        x = (i-1)*1.21-.102
        r.block((x,-.683,.624),(1.108,.051,.19),'shutter')
        r.beam((x,-.714,.623),(x,-.77,.623),.058,'brass',n=7)
    rng = Random(65)
    for j in range(2):
        with r.at(-.31+j*.341,.056,.82+j*.002):
            r.poly([(a*cos(i*tau/27),a*.317*sin(i*tau/27),0)
                    for i,a in enumerate(rng.uniform(1.18,1.66) for _ in range(27))],'flour')
    for i in range(44):
        x,y = rng.uniform(-1.847,1.359),rng.uniform(-.637,.621)
        a = rng.uniform(.017,.049)
        r.poly([(x-a,y,.8231),(x,y-a,.8231),(x+a,y,.8231),(x,y+a,.8231)],'white')
    peel(r)
    r.pot(-1.79,.181,.818,1.165,'door','flour')
    r.beam((-1.79,.232,1.211),(-1.684,.453,1.635),.045,'wood_light',n=6)
    r.lamp(1.683,.329,.818,.872,'counter')
    with r.at(.3,.452,.931,-6):
        r.beam((-.627,0,0),(.627,0,0),.043,'wood_mid',n=7)
        r.beam((-.398,0,0),(.398,0,0),.107,'wood_light',n=9,cap='wood')
    for i in range(3):
        r.gem((-.574-.293*i,.372,.931),(.148,.144,.118),'canvas',7)


def stripes(r,x,y,z,w,d,n,sloped=False):
    with r.at(x,y,z):
        for i in range(n):
            ink = 'brick_light' if i%2==0 else 'white'
            u = w*((i+.5)/n-.5)
            if sloped:
                r.block((u,-d/2,-.157),(w/n-.003,d+.061,.066),ink,(21,0,0))
                r.block((u,-d,-.377),(w/n-.002,.047,.159),ink)
                r.poly([(u-w/n/2,-d-.021,-.453),(u,-d-.021,-.539),
                        (u+w/n/2,-d-.021,-.453)],ink)
            else:
                r.block((u,0,.012),(w/n-.002,d,.024),ink)
                r.block((u,-d/2,-.138),(w/n-.005,.028,.307),ink)


def shop(r):
    r.cupboard(-.367,3.288,4.083,.744,.911,ink='door')
    r.shelf(-.352,3.8,1.558,4.132,.676)
    stripes(r,-.351,3.77,2.808,4.292,.811,13,True)
    for i in range(5):
        loaf(r,-1.932+i*.788,3.365,1.558,.988,-4+i*2)
    for i in range(3):
        loaf(r,-.973+i*.764,3.219,.911,.926,5-i*6)
    r.lamp(-1.997,3.197,.911,.853,'shop')
    r.plant(1.291,3.264,.911,.689,'brick','petal_pink')
    for x in (-2.376,1.661):
        r.block((x,3.498,1.693),(.081,.081,1.603),'wood_mid')
        r.timber((x,3.498,2.328),(x,3.498,2.674),.092,'door')
    r.table(-2.888,-2.743,2.572,1.095,.646,ink='wood_light')
    stripes(r,-2.888,-2.743,.646,2.412,1.111,9)
    for i in range(3):
        for j in range(2):
            loaf(r,-3.658+.778*i,-2.981+j*.486,.67,.933,4-6*j)
    # Upright baguettes in the iron-bound willow hamper.
    with r.at(-4.43,-1.517,solid='basket'):
        r.section((0,0,0),[(0,.278,.278),(.624,.386,.386),(.706,.391,.391)],
                  lambda i,j: 'wood_mid' if j else 'reed',10,cap='wood_dark')
        for i in range(6):
            a = i*tau/6
            h = 1.264+.14*(i%3)
            x,y = .297*cos(a),.297*sin(a)
            r.beam((x*.59,y*.59,.668),(x,y,h),.119,'crust_light',.101,7)
            r.gem((x,y,h),(.104,.104,.141),'crust_light',6)
            for z in (h-.29,h-.161):
                r.block((x*.905,y*.903-.095,z),(.128,.027,.042),'crumb',(0,27,0))


def provisions(r):
    r.bed(-4.098,2.415,quilt='door')
    r.rug(-2.983,2.336,.825,2.179,'brick')
    with r.at(-4.096,.832,solid='flour'):
        for s in SIDES:
            r.block((s*.759,0,.555),(.096,.688,1.11),'wood_mid')
        for z in (.136,1.067):
            r.block((0,0,z),(1.641,.716,.108),'wood')
            r.block((0,-.358,z),(1.605,.036,.063),'door')
        for i in range(3):
            with r.at((i-1)*.472,0,.19):
                r.section((0,0,0),[(0,.196,.219),(.199,.239,.265),(.508,.223,.222),
                          (.676,.071,.076),(.793,.117,.141)],'sack',8)
                r.beam((0,0,.629),(0,0,.7),.104,'cloth',n=7)
                r.block((0,-.254,.328),(.143,.026,.167),'door',(0,45,0))
        r.pot(.373,0,1.121,.884,'brick','flour')
        r.lamp(-.343,0,1.121,.941,'sacks')
    r.shelf(-4.998,2.086,1.877,1.817,.369,90)
    r.books(-4.816,1.496,1.877,6,90)
    r.plant(-4.82,2.491,1.877,.795,'door','petal_pink')


def supper(r):
    r.rug(3.366,-2.094,2.817,2.329,'door','canvas')
    r.table(3.437,-2.197,1.862,.854)
    r.chair(3.434,-1.307,ink='door')
    r.stool(3.408,-2.944,ink='brick')
    for i in SIDES:
        r.pot(3.422,-2.183+i*.209,.76,.818,'canvas','brick_light')
        r.pot(3.852,-2.183+i*.206,.76,.468,'teal','wood_mid')
    loaf(r,2.877,-2.211,.76,.674,63)
    r.candle(4.164,-2.174,.76,.273)
    r.barrel(4.404,-.408)
    r.plant(4.411,-.411,.92,.847,'door','petal_yellow')
    # A spare apron and a pair of measuring cups on pegs by the shop door.
    with r.at(-5,-2.809,yaw=90):
        r.block((0,-.084,2.363),(1.459,.141,.146),'wood')
        for x in (-.457,.191,.501):
            r.beam((x,-.111,2.359),(x,-.308,2.359),.047,'brass',n=6)
        for s in SIDES:
            r.timber((-.457,-.211,2.373),(-.457+s*.17,-.211,2.093),.052,'white')
        r.block((-.457,-.202,1.866),(.423,.059,.478),'door')
        r.block((-.457,-.21,1.232),(.731,.072,.839),'door')
        for z in (.924,1.622):
            r.block((-.457,-.257,z),(.76,.035,.058),'white')
        r.block((-.457,-.262,1.305),(.296,.042,.225),'shutter')
        for i in range(2):
            x = .191+.31*i
            r.block((x,-.21,2.163),(.057,.048,.421+.166*i),'wood_mid')
            r.beam((x,-.211,1.889-.113*i),(x,-.36,1.889-.113*i),.134,'bronze',.15,8,cap='wood_dark')
    # A sheaf wreath tied with the same scarlet ribbon as the shop door.
    with r.at(5,-2.485,1.906,-90):
        r.beam((0,.017,.554),(0,-.236,.554),.041,'iron',n=6)
        for i in range(16):
            a,b = tau*i/16,tau*(i+1)/16
            r.beam((.553*cos(a),-.161,.553*sin(a)),(.553*cos(b),-.161,.553*sin(b)),.069,'reed',n=5)
            r.beam((.549*cos(a),-.17,.549*sin(a)),(.677*cos(b),-.17,.677*sin(b)),
                   .123,'wheat' if i%2 else 'straw',.014,6)
        for s in SIDES:
            r.block((s*.167,-.279,-.568),(.247,.109,.212),'cloth',(0,25*s,0))
            r.block((s*.108,-.272,-.833),(.116,.065,.503),'cloth',(0,-22*s,0))
        r.gem((0,-.321,-.576),(.146,.085,.138),'wine',6)


def build():
    r = Room('bakery',10,7.6)
    r.shell('tiles',back=(-3.806,),left=(-.988,),right=(-.756,),trim='door',mat='door')
    hearth(r)
    shop(r)
    worktop(r)
    provisions(r)
    supper(r)
    r.spot('host',.633,1.816,-20)
    r.spot('bed',-2.956,2.198,-88)
    for i,p in enumerate([(-1.598,1.758,24),(-3.097,-.886,64),
                          (-.914,-1.505,151),(2.942,-.372,-88)],1):
        r.spot(f'guest_{i:02d}',*p)
    r.export({'spot_host':'baker','spot_guest_03':'player'})


if __name__ == '__main__':
    build()
