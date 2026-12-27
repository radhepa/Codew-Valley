"""Daria's Whistling Mill. Run with art/blender.ps1 in background Blender."""
from math import cos, sin, tau
from pathlib import Path
from random import Random
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room, SIDES


class Tower(Room):
    def window(self, x, **kwargs):
        super().window(x, w=.793 if x < -2 else 1.16, **kwargs)


def drive(r):
    # The brake wheel, its oak cheeks and the descending square shaft.
    with r.at(-.48, 2.85, solid='windshaft'):
        for s in SIDES:
            r.block((1.28*s,.37,1.57),(.22,.29,3.14),'wood_mid')
            r.timber((s*1.28,.18,.96),(s*.68,.18,.18),.15)
            for z in (.35,2.73):
                r.block((s*1.28,.37,z),(.26,.33,.15),'iron')
        r.block((0,.27,1.69),(2.83,.26,.23),'wood_dark')
        r.beam((0,.68,1.74),(0,-.48,1.74),.23,'wood',n=10,cap='endgrain')
        for i in range(24):
            a = tau*i/24
            x,z = sin(a),cos(a)
            r.block((x*1.13,0,1.74+z*1.13),(.155,.29,.226),'wood_light',(0,i*15,0))
            r.block((x,0,1.74+z),(.27,.34,.187),'wood' if i%2 else 'board_honey',(0,i*15,0))
            if i%3==0:
                r.timber((0,0,1.74),(x,0,1.74+z),.135,'wood_light',.154)
                r.beam((x,-.16,1.74+z),(x,-.215,1.74+z),.062,'brass',n=6)
        r.beam((0,-.17,1.74),(0,-.33,1.74),.366,'door',.315,10)
        r.beam((0,-.475,1.74),(0,-.52,1.74),.109,'iron',n=6)
    with r.at(-.48,1.49,solid='runner'):
        r.section((0,0,0),[(0,1.18,1.18),(.17,1.18,1.18),(.25,1.07,1.07),
                  (.48,1.07,1.07),(.49,1.09,1.09),(.58,1.09,1.09)],
                  lambda i,j: ('wood_dark','wood','board_honey','wood_mid','iron')[j],16)
        r.section((0,0,.58),[(0,1.04,1.04),(.236,1.04,1.04),(.29,.985,.985)],
                  'crag_light',16,cap='stone_light')
        for i in range(12):
            with r.at(0,0,.872,i*30):
                r.poly([(-.05,.39,0),(.015,.39,0),(.27,.926,0),(.153,.945,0)],'stone_dark')
                r.poly([(.15,.51,0),(.204,.542,0),(.16,.73,0),(.109,.66,0)],'rune')
        r.beam((0,0,.86),(0,0,.932),.393,'iron',n=12)
        r.block((0,0,1.295),(.205,.206,.76),'wood_mid')
        for z in (.92,1.377):
            r.beam((0,0,z),(0,0,z+.096),.193,'brass',n=8)
        r.block((0,.642,1.554),(.255,1.58,.205),'wood')
        r.block((0,0,1.558),(.3,.318,.26),'iron')
        for s in SIDES:
            r.block((s*.274,-1.181,.493),(.063,.54,.171),'wood_mid',(14,0,0))
        r.block((0,-1.181,.453),(.498,.54,.063),'wood_light',(14,0,0))
    r.pot(-.48,-.118,0,.966,'wood','white')
    r.collider('meal',(-.79,-.38,0),(-.17,.36,.53))


def bin_corner(r, s):
    with r.at(3.94*s,2.83,yaw=-45*s):
        r.block((0,0,1.52),(2.34,.17,3.04),'stone')
        for z,ink in [(.195,'stone_mid'),(2.898,'shingle'),(3.095,'wood_dark')]:
            r.block((0,-.018,z),(2.38,.245,.178),ink)
        for t in SIDES:
            r.block((t*1.026,-.13,1.56),(.128,.16,3.04),'wood_dark')
        r.poly([(-1.145,0,3.141),(1.145,0,3.141),(0,1.144,3.141)],'wood_mid')
        r.block((0,-.518,.5),(1.89,.83,1),'wood_mid')
        for i in range(8):
            r.block(((i-3.5)*.228,-.945,.493),(.219,.065,.92),'wood' if i%3 else 'board_honey')
        for x in (-.57,0,.57):
            r.block((x,-.991,.509),(.393,.065,.393),'shingle',(0,45,0))
            r.block((x,-1.031,.509),(.19,.032,.19),'straw',(0,45,0))
        for h in (.13,.906):
            r.block((0,-.981,h),(1.922,.102,.097),'shingle_dark')
        r.block((0,-.513,1.025),(1.94,.925,.109),'wood_light')
        r.block((0,-.52,1.081),(1.772,.757,.03),'wheat_dark')
        for i in (-1,0,1):
            r.gem((i*.492,-.52,1.1),(.393,.347,.145),'straw' if i else 'wheat',7)
        r.shelf(0,-.08,1.8,1.26,.45)
        r.lamp(0,-.328,1.8,1.19,'bin_'+str(s))
        for u in (-.414,.414):
            r.candle(u,-.304,1.8,.235)
    for i in range(3):
        x = s*(2.927+.68*i)
        r.collider('granary',(x-.353,2.284-.463*i,0),(x+.353,3.7,3.14))


def sheaf(r, x, y, z, scale):
    rng = Random(630)
    with r.at(x,y,z,scale=scale,solid='harvest'):
        r.section((0,0,0),[(0,.317,.31),(.57,.159,.155),(1,.279,.25)],
                  lambda i,j: ('reed','wheat','straw')[i%3],12)
        for i in range(16):
            a = 2.4*i
            u,v = sin(a)*(.162+.017*i),cos(a)*(.162+.017*i)
            h = rng.uniform(1.39,1.68)-i*.021
            r.beam((u*.32,v*.32,.56),(u,v,h),.023,'straw',n=4)
            r.section((u,v,h-.193),[(0,.046,.041),(.177,.087,.079,u*.13,v*.13),
                      (.367,.008,.01,u*.244,v*.244)],'wheat_light' if i%3 else 'wheat',5)
        r.beam((0,0,.514),(0,0,.657),.202,'door',n=10)


def sack(r, x, y, scale):
    with r.at(x,y,scale=scale,solid='sack'):
        r.section((0,0,0),[(0,.3,.266),(.22,.363,.334),(.59,.319,.292),
                  (.771,.09,.091),(.909,.16,.136,.051,0)],'sack',9)
        r.beam((0,0,.718),(0,0,.799),.143,'door',.12,8)


def heirloom(r):
    with r.at(1.808,3.48):
        r.block((0,.045,1.998),(1.217,.204,1.466),'wood_dark')
        for i in range(4):
            r.block(((i-1.5)*.277,-.08,2),(.27,.069,1.35),'shingle')
        for x in (-.266,.272):
            r.beam((x,-.107,2.481),(x,-.272,2.481),.042,'iron',n=6)
        # Gran's blue door key and the long, hollow flour scoop.
        for i in range(10):
            a,b = tau*i/10,tau*(i+1)/10
            r.beam((-.266+.126*sin(a),-.205,2.355+.13*cos(a)),
                   (-.266+.126*sin(b),-.205,2.355+.13*cos(b)),.037,'gold',n=5)
        r.block((-.266,-.207,1.944),(.069,.082,.622),'brass')
        for z in (1.709,1.84,2.168):
            r.block((-.203,-.206,z),(.205,.089,.072),'gold')
        r.beam((.272,-.2,2.524),(.272,-.2,1.896),.061,'wood_light',n=6)
        r.section((.272,-.197,1.507),[(0,.132,.094),(.314,.196,.164),(.39,.183,.151)],
                  'bronze',8,cap='stone_light')
        r.block((.27,-.335,1.746),(.204,.054,.161),'brass')
    r.cupboard(1.791,3.19,1.45,.649,.84,ink='shingle')
    r.lamp(1.314,3.079,.84,.855,'key')
    r.books(1.799,3.12,.84,5)


def windrose(r):
    with r.at(.085,-1.344,.009):
        for i,(radius,ink) in enumerate([(1.139,'shingle_dark'),(1.092,'silk'),(1.057,'shingle')]):
            r.poly([(radius*cos(j*tau/16),radius*sin(j*tau/16),i*.004) for j in range(16)],ink)
        for i in range(8):
            with r.at(0,0,.013,i*45):
                h = 1.044 if i%2==0 else .708
                r.poly([(0,0,0),(.132,.34,0),(0,h,0)],'straw')
                r.poly([(0,0,0),(0,h,0),(-.132,.34,0)],'white')
        r.beam((0,0,.014),(0,0,.023),.217,'door',n=8)


def build():
    r = Tower('mill',9.5,7.3)
    r.shell('flagstones','stone',back=(-2.438,),left=(.34,),right=(-.924,),trim='shingle',mat='door')
    for s in SIDES:
        bin_corner(r,s)
    drive(r)
    heirloom(r)
    windrose(r)
    r.bed(3.819,-.055,quilt='shingle')
    r.rug(2.713,-.188,.833,2.276,'door')
    r.crate(4.076,-1.606,size=.692)
    r.lamp(4.08,-1.61,.692,.929,'bunk')
    r.barrel(4.031,-2.855)
    r.crate(3.228,-2.986,size=.734)
    r.plant(3.242,-2.995,.734,.875,'shingle','petal_pink')
    sack(r,2.361,-2.973,1.084)
    sack(r,1.72,-3.086,.774)
    r.table(-4.093,.023,1.889,.832,yaw=90)
    r.pot(-4.107,.213,.76,1.29,'shingle','white')
    r.pot(-4.081,-.39,.76,.861,'brick','wheat')
    r.candle(-4.112,.75,.76,.245)
    r.stool(-3.355,-.674,ink='door')
    r.barrel(-4.082,-1.477)
    sheaf(r,-4.017,-2.848,0,1.11)
    sheaf(r,-3.096,-2.97,0,.837)
    sack(r,-2.311,-2.971,1.148)
    sack(r,-1.631,-3.114,.854)
    sack(r,-3.396,-2.155,.887)
    # Stitched wheat standard, just like the one on the tower gallery.
    with r.at(-4.75,-2.352,yaw=90):
        r.beam((-.669,-.174,2.767),(.669,-.174,2.767),.041,'brass',n=7)
        for s in SIDES:
            r.block((s*.531,-.091,2.768),(.081,.22,.092),'wood')
            r.block((s*.482,-.196,2.177),(.034,.022,1.13),'gold')
        r.block((0,-.162,2.177),(.994,.044,1.172),'cobalt')
        r.poly([(-.497,-.17,1.596),(0,-.17,1.218),(.497,-.17,1.596)],'cobalt')
        r.block((0,-.217,2.166),(.057,.027,.746),'silk')
        for s in SIDES:
            for z in (2.133,2.383):
                r.block((s*.153,-.211,z),(.137,.041,.261),'straw',(0,46*s,0))
    for i in range(3):
        a = i*tau/3
        r.gem((4.031+.141*sin(a),-2.855+.14*cos(a),1.024),(.123,.119,.125),
              'apple' if i else 'oak_bright',6)
    r.spot('host',-2.431,1.119,52)
    r.spot('bed',2.71,.408,-120)
    for i,p in enumerate([(1.572,1.968,-77),(-2.241,-1.321,118),
                          (1.911,-1.61,-116),(.722,-.673,-122)],1):
        r.spot(f'guest_{i:02d}',*p)
    r.export({'spot_host':'miller','spot_guest_03':'player'})


if __name__ == '__main__':
    build()
