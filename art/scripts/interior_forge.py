"""Ingrid's forge. The other three pegs still belong to her crew."""
from math import sin, cos, pi
from random import Random
import os
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room, SIDES


def hearth(r):
    with r.at(-2.23, 3.58, solid='furnace'):
        r.block((0,-.72,.12),(2.87,1.49,.24),'stone_dark')
        r.block((0,-.62,.48),(2.58,1.26,.57),'stone_mid')
        r.block((0,-.68,.795),(2.74,1.39,.16),'stone_warm')
        r.block((0,-1.265,.462),(1.36,.07,.361),'ink')
        r.block((0,-1.306,.421),(1.21,.032,.238),'glow_fire')
        for i in range(-4,5):
            r.block((i*.141,-1.346,.445),(.061,.07,.348),'iron')
        r.block((0,-.13,1.48),(2.4,.28,1.3),'roof_dark')
        for s in SIDES:
            r.block((1.17*s,-.626,1.436),(.243,1.07,1.15),'brick_dark')
            r.block((1.142*s,-1.238,1.439),(.085,.085,1.18),'iron')
            for z in (.95,1.933):
                r.block((1.142*s,-1.238,z),(.153,.151,.138),'bronze')
        r.loft([[(-w,-d,z),(w,-d,z),(w,0,z),(-w,0,z)]
                for w,d,z in [(1.37,1.46,2),(.74,.83,2.82),(.74,.83,3.24)]],'stone_mid')
        r.block((0,-.74,2.064),(2.86,1.5,.204),'roof_mid')
        r.block((0,-.417,3.232),(1.605,.936,.15),'stone_light')
        for i in range(-5,6):
            r.beam((i*.255,-1.475,2.064),(i*.255,-1.523,2.064),.042,'brass',n=6)
        r.section((0,-.814,.873),[(0,1,.495),(.108,.929,.463)],'iron',10,cap='glow_ember')
        for j in range(3):
            for i in range(-3,4):
                r.gem((i*.236,-.59-.214*j,.991),(.163,.135,.116),
                      ('glow_fire','glow_ember','ink')[(i+2*j)%3],5)
        for i,h in enumerate((.37,.63,.42,.81,.57,.693,.34)):
            r.section(((i-3)*.224,-.851+.08*(-1)**i,1),
                      [(0,.135,.14),(.21,.178,.137),(.7*h,.088,.08,.06,0),
                       (h,.009,.01,-.076,0)],'glow' if i%2 else 'glow_fire',5)
        r.light('hearth',0,-1.43,1.18)
    # Accordion bellows and copper nozzle.
    with r.at(-4.21,2.69,solid='bellows'):
        for s in SIDES:
            r.block((s*.316,0,.39),(.136,.84,.78),'wood_mid')
        r.beam((.244,0,1.125),(.91,0,1.128),.125,'bronze',.066,7)
        r.section((0,0,.747),[(i*.082,.47-.092*(i%2),.64-.127*(i%2)) for i in range(9)],
                  lambda i,j:'wood' if j in (0,7) else 'wood_dark' if j%2 else 'brick_dark',8)
        r.block((0,-.48,1.439),(.149,1.18,.094),'wood_light')
        r.block((0,-.989,1.451),(.507,.125,.116),'iron')


def anvil(r):
    with r.at(-.58,.064,yaw=-23, solid='anvil'):
        r.section((0,0,0),[(0,.468,.42),(.14,.439,.397),(.572,.4,.37)],'bough',10,cap='endgrain')
        for h,w in ((.078,.466),(.412,.431)):
            r.section((0,0,h),[(0,w,w-.034),(.088,w-.006,w-.04)],'iron',10)
        r.loft([[(-a,-b,z),(a,-b,z),(a,b,z),(-a,b,z)]
                for a,b,z in [(.38,.27,.57),(.36,.26,.673),(.194,.145,.78),
                              (.212,.152,.918),(.491,.197,1.073)]],'roof_dark')
        r.block((-.094,0,1.154),(1.214,.413,.18),'roof_mid')
        r.block((-.094,0,1.246),(1.216,.417,.032),'roof')
        r.beam((.49,0,1.115),(1.064,0,1.219),.157,'roof_mid',.024,7)
        r.block((-.538,0,1.265),(.103,.095,.009),'ink')
        with r.at(-.035,0,1.308,yaw=71):
            for x,w,ink in [(-.38,.55,'iron'),(-.028,.156,'glow_ember'),(.164,.228,'glow_fire'),(.356,.156,'glow')]:
                r.block((x,0,0),(w,.122,.092),ink)
        r.light('steel',0,-.19,1.458)


def shoe(r,x,y,z,scale=1):
    with r.at(x,y,z,scale=scale):
        path = [(-.183,0,.153)] + [(-.18*cos(i*pi/6),0,-.18*sin(i*pi/6)) for i in range(7)] + [(.183,0,.153)]
        for a,b in zip(path,path[1:]):
            r.timber(a,b,.073,'roof_mid',.046)
        for i in (1,2,4,6,7):
            u,v,h = path[i]
            r.block((u,-.026,h),(.032,.019,.032),'brass')


def crew(r):
    with r.at(.714,3.54):
        r.block((0,0,1.855),(2.69,.229,1.48),'wood_dark')
        for i,ink in enumerate(('door','shutter','jade','wheat')):
            x = (i-1.5)*.631
            r.block((x,-.126,1.855),(.61,.085,1.313),'board_honey')
            r.block((x,-.184,2.358),(.421,.044,.167),ink)
            for j in range(i+1):
                r.block((x+.07*(j-i/2),-.213,2.359),(.04,.019,.085),'silk')
            r.block((x,-.191,2.091),(.181,.072,.252),'iron')
            r.block((x,-.287,1.999),(.089,.251,.078),'roof_mid')
            r.block((x,-.413,2.064),(.094,.085,.198),'iron')
            r.beam((x,-.414,2.144),(x,-.414,2.196),.067,'brass',n=6)
        r.block((-.947,-.312,1.741),(.107,.108,.89),'wood_light')
        r.block((-.947,-.302,2.099),(.503,.186,.186),'roof_dark')
        r.block((-.947,-.315,1.456),(.12,.126,.245),'door')
        r.block((-.947,-.413,2.101),(.149,.04,.196),'bronze')
    r.cupboard(.694,3.105,2.65,.586,.829,ink='roof')
    r.lamp(1.764,3.102,.829,.872,'tools')
    for j in range(2):
        for i in range(3-j):
            r.block((.587+.314*i+.153*j,3.064,.888+.118*j),(.304,.367,.118),'iron')
    r.pot(-.31,3.076,.829,.842,'bronze')
    for i in range(4):
        r.beam((-.303,3.058,1.131),(-.48+.11*i,3.04,1.48-.08*(i%2)),.027,'iron',n=5)


def stores(r):
    rng = Random(144)
    with r.at(-4.257,.088,yaw=90,solid='charcoal'):
        r.block((0,0,.393),(2.44,.967,.757),'wood_dark')
        for s in SIDES:
            for j in range(4):
                r.block((0,s*.493,.11+j*.213),(2.501,.067,.197),'wood')
            for t in SIDES:
                r.block((s*1.156,t*.497,.451),(.136,.122,.903),'wood_mid')
                r.block((s*1.156,t*.497,.789),(.155,.142,.109),'iron')
        for i in range(-4,5):
            for j in range(-1,2):
                r.gem((i*.25,j*.252,.838+rng.random()*.117),
                      (.189,.177,.21),rng.choice(('ink','roof_dark','iron')),5)
        r.block((.536,0,1.334),(.099,.104,1.244),'wood_light',(0,17,0))
        r.block((.689,0,1.89),(.383,.128,.122),'iron',(0,17,0))
    for j in range(4):
        for i in range(5-j):
            x,z = -4.676+.293*i+.146*j,.145+j*.255
            r.beam((x,-1.46,z),(x,-2.33-.08*(i%2),z),.15,'bough',n=8,cap='endgrain')
    r.collider('fuel',(-4.835,-2.41,0),(-3.344,-1.46,1.07))
    r.crate(-4.285,-2.94,size=.807)
    r.lamp(-4.28,-2.947,.807,.922,'fuel')
    r.barrel(-3.409,-3.022,scale=.86)
    with r.at(-5,.261,yaw=90):
        r.shelf(0,0,1.932,2.153,.437)
        for i in range(4):
            r.pot(-.778+i*.51,-.227,1.932,.89+(i%2)*.25,'bronze' if i%2 else 'roof')


def yard(r):
    with r.at(3.499,-.469,yaw=-13,solid='water'):
        r.block((0,0,.268),(2.34,.869,.53),'stone_mid')
        for s in SIDES:
            r.block((0,s*.428,.589),(2.352,.133,.277),'stone_light')
            r.block((s*1.115,0,.591),(.131,.716,.273),'stone')
            r.block((s*.792,-.477,.394),(.114,.056,.609),'iron')
        r.block((0,0,.549),(2.112,.74,.067),'water')
        for i in range(5):
            r.block((-.891+.311*i,.189*(-1)**i,.586),(.188,.032,.006),'white')
        for s in SIDES:
            r.beam((.644+s*.082,0,.537),(.986-s*.094,-.639,.872),.029,'iron',n=5)
    with r.at(5,-.515,yaw=-90):
        r.block((0,-.106,1.688),(2.099,.193,.564),'wood')
        for i in (-1,0,1):
            shoe(r,i*.671,-.23,1.693,1.27)
    r.barrel(4.317,-2.948)
    for i in range(5):
        r.beam((4.317,-2.948,.905),(4.042+i*.132,-2.95+.11*(-1)**i,1.49+.147*(i%3)),.047,'wood_light',n=6)
    with r.at(3.059,-2.839,solid='wheel'):
        r.block((0,0,.282),(1.286,.704,.536),'wood_mid')
        r.block((0,0,.552),(1.319,.788,.089),'wood')
        for s in SIDES:
            r.block((0,s*.299,.733),(.158,.137,.481),'wood_dark')
        r.beam((0,.173,.912),(0,-.177,.912),.485,'stone_mid',n=12,cap='crag_light')
        r.beam((0,.397,.912),(0,-.431,.912),.084,'iron',n=6)
        r.timber((0,-.431,.912),(.243,-.431,.733),.088,'bronze')
        r.beam((.243,-.431,.733),(.243,-.634,.733),.054,'wood_light')


def ironwork(r):
    # A hot-work circle with brass studs let flush into the flags.
    with r.at(-.58,.064):
        for i in range(16):
            a, b = i*pi/8+.008, (i+1)*pi/8-.008
            for w,d,ink in [(1.09,1.21,'stone_dark'),(1.21,1.258,'bronze'),(.54,1.09,'crag_grey')]:
                r.poly([(t*cos(u),t*sin(u),.006) for t,u in [(w,a),(d,a),(d,b),(w,b)]],ink)
            u = (a+b)/2
            r.block((1.15*cos(u),1.15*sin(u),.01),(.06,.06,.008),'brass',(0,0,i*22.5))
    with r.at(5,-2.637,yaw=-90):
        r.block((0,-.11,2.736),(1.55,.17,.103),'bronze')
        r.block((0,-.162,2.178),(1.223,.076,1.153),'door')
        r.poly([(-.612,-.192,1.604),(0,-.192,1.198),(.612,-.192,1.604)],'door')
        for s in SIDES:
            r.block((.543*s,-.206,2.166),(.049,.023,1.11),'gold')
        r.block((0,-.209,2.197),(.107,.028,.993),'silk')
        r.block((0,-.231,2.461),(.769,.034,.223),'silk')
        r.block((0,-.228,1.634),(.355,.028,.071),'gold')
    r.plant(2.214,-3.219,scale=.82,ink='roof',flowers='petal_yellow',solid=True)
    # The spare blanks sit below the quench bench.
    with r.at(-2.414,-2.589,yaw=-9,solid='stock'):
        for i in range(3):
            r.block((0,.122*i,.068),(.974,.117,.136),'roof_mid')
        for i in SIDES:
            r.block((i*.273,.122,.072),(.059,.382,.142),'bronze')


def build():
    r = Room('forge',10,7.6)
    r.shell('flagstones','stone',back=(3.614,),left=(-2.15,),right=(2.09,),
            trim='shutter',mat='door',gap=3.94)
    hearth(r)
    crew(r)
    stores(r)
    ironwork(r)
    anvil(r)
    yard(r)
    r.rug(3.57,2.16,2.379,2.698,'roof','wheat')
    r.bed(4.037,2.503,quilt='door')
    r.stool(2.839,2.978,ink='shutter')
    r.stool(-2.828,1.226,ink='door')
    r.spot('host',-1.622,1.435,33)
    r.spot('bed',2.801,1.854,85)
    guests = [(-2.719,-.908,64),(.849,-1.447,-134),(.647,1.695,-18),(2.2,-1.935,170)]
    for i, (x, y, yaw) in enumerate(guests, 1):
        r.spot(f'guest_{i:02d}', x, y, yaw)
    cast = {'spot_host': 'smith', 'spot_guest_02': 'player'}
    if os.getenv('ROOM_DRAFT'):
        cast.update(spot_guest_01='merchant', spot_guest_03='captain',
                    spot_guest_04='miller', spot_bed='baker')
    r.export(cast)


if __name__ == '__main__':
    build()
