"""Luciana's drying room, pressed-leaf book and glass lean-to."""
from math import cos, sin, pi
import os
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room, SIDES

from valley_scenery import bract


class Cottage(Room):
    def wall(self, length, style, windows, trim, bays):
        if windows:
            return super().wall(length,style,windows,trim,bays)
        if bays == 4:
            with self.at(-1.467,0):
                self.block((0,.094,1.581),(6.666,.188,3.12),'plaster')
                self.block((0,-.028,.39),(6.674,.148,.78),'stone_warm')
                for x in (-3.331,-1.234,1.103,3.093):
                    self.timber((x,-.046,.028),(x+.236,-.046,3.132),.191)
                    self.timber((x+.187,-.062,2.356),(x-.473 if x>0 else x+.939,-.062,3.044),.12)
                for z,d,h,c in [(.81,.24,.132,'wood'),(2.924,.215,.098,'slate'),(3.102,.292,.251,'wood_dark')]:
                    self.block((0,.013,z),(6.669,d,h),c)
                self.window(-2.165,z=1.853,w=1.24,h=1.458,trim='sage_paint')
            with self.at(3.333,0):
                self.glazing(2.934,3)
        else:
            self.glazing(length,7)

    def glazing(self, w, bays):
        self.block((0,.08,.311),(w,.212,.622),'stone')
        self.block((0,.078,1.858),(w,.073,2.49),'glass')
        for i in range(bays+1):
            self.block(((i/bays-.5)*w,-.002,1.824),(.088,.177,2.524),'wood_light')
        for z,t,ink in [(.598,.162,'slate'),(1.486,.065,'wood_light'),(2.273,.065,'wood_light'),
                        (3.099,.249,'slate_dark')]:
            self.block((0,-.016,z),(w,.213,t),ink)


def flask(r,x,y,z,ink,scale=1):
    with r.at(x,y,z,scale=scale):
        r.section((0,0,0),[(0,.101,.101),(.107,.145,.145),(.232,.119,.119),
                           (.297,.056,.056),(.38,.059,.059),(.397,.083,.083)],ink,7)
        r.beam((0,0,.392),(0,0,.459),.053,'wood_light',.065,6)
        r.block((0,-.129,.154),(.146,.021,.117),'canvas')
        r.block((0,-.145,.156),(.055,.009,.055),'jade',(0,45,0))


def drying(r,n):
    r.beam((-n*.271,-.303,2.643),(n*.271,-.303,2.643),.046,'wood',n=6)
    for s in SIDES:
        r.beam((s*(n*.271-.103),-.329,2.647),(s*(n*.271-.103),.009,2.679),.041,'brass',n=5)
    for i in range(n):
        with r.at((i-(n-1)/2)*.506,-.307,2.655,scale=1-.105*(i%2)):
            r.beam((0,0,0),(0,0,-.248),.022,'rope',n=5)
            for j in (-1,0,1):
                r.beam((-.041*j,0,-.122),(.123*j,-.042,-.647),.026,'oak_shade',n=4)
                r.section((0,0,0),[(-.882+.074*abs(j),.032,.026,.164*j,-.052),
                                  (-.636,.094,.083,.125*j,-.046),(-.438,.04,.041,.083*j,-.03)],
                          ('bluebell','iris','bluebell')[j+1] if i%3!=1 else 'oak_moss',5)
                bract(r,(.064*j,0,-.383),2.21*j-1.56,.165,.075,-.254,'grass_dark')
            r.beam((0,0,-.293),(0,0,-.213),.087,'straw',n=6)


def dispensary(r):
    r.cupboard(-.356,3.163,3.979,.715,1.011,ink='sage_paint')
    for x in (-1.251,.539):
        for j in range(4):
            u = x+(j-1.5)*.39
            for z in (.331,.687):
                r.block((u,2.739,z),(.37,.085,.316),'sage_paint')
                r.block((u,2.691,z),(.198,.02,.108),'silk')
                r.gem((u,2.656,z),(.048,.053,.049),'bronze',4)
    with r.at(-.326,3.694):
        drying(r,7)
    for i in range(5):
        flask(r,-2+i*.294,3.182,1.011,('iris','teal','plum','cobalt','jade')[i],.811+.163*(i%2))
    r.lamp(-.414,3.048,1.011,.933,'shop')
    r.pot(.309,3.089,1.011,1.2,'stone_light','moss')
    r.beam((.318,3.094,1.447),(.62,3.178,1.789),.063,'stone_mid',.087,6)
    r.plant(1.133,3.128,1.011,.86,'brick','petal_white')
    with r.at(-4.8,-1.742,yaw=90):
        r.shelf(0,0,1.282,2.935,.445)
        for i in range(8):
            flask(r,-1.254+.351*i,-.235,1.282,('vermillion','teal','iris','jade')[i%4],.834)
        with r.at(0,0,.172):
            drying(r,5)
    r.cupboard(-4.196,-1.779,2.974,.762,.802,90,'sage_paint')
    for i in range(3):
        r.pot(-4.15,-2.872+.476*i,.802,.881,'brick',('oak','petal_yellow','plum')[i])
    r.lamp(-4.165,-.665,.802,.923,'alcove')
    r.rug(-3.584,2.067,2.129,2.58,'iris','silk')
    r.bed(-3.808,2.33,quilt='jade')
    r.stool(-2.885,.548,ink='sage_paint')


def greenhouse(r):
    # Wooden duckboards between the rain butt and bench.
    for i in range(16):
        r.block((2.981,-3.307+.39*i,.012),(1.365,.361,.022),'board_honey' if i%3 else 'wood')
    for u in (2.344,3.607):
        r.block((u,-.377,.025),(.057,6.196,.014),'slate_dark')
    r.table(4.155,-.518,4.283,.869,.748,-90)
    for i in range(6):
        r.plant(4.175,.982-i*.541,.748,.806,'brick' if i%2 else 'teal',
                ('petal_yellow',None,None,None,'bluebell',None)[i])
    r.lamp(4.14,-2.297,.748,.995,'nursery')
    with r.at(3.826,2.637,solid='lemon'):
        r.pot(0,0,0,1.659,'brick')
        r.beam((0,0,.612),(-.063,0,1.918),.099,'bough',.058,6)
        for i,(u,v,z) in enumerate([(-.407,-.033,1.648),(.318,-.138,1.762),(.092,.238,1.967),(-.076,0,2.27)]):
            r.beam((-.036,0,1.142),(u,v,z),.046,'wood_mid',n=5)
            r.gem((u,v,z),(.478,.436,.494),('oak_moss','oak','oak_shade','oak_bright')[i],7)
            for j in range(9):
                a = j*2.401
                bract(r,(u,v,z-.141+j*.04),a,.597,.116,.123-.22*(j%2),'grass_dark' if j%2 else 'oak')
            for j in SIDES:
                r.gem((u+j*.157,v-.383,z+j*.119),(.087,.092,.134),'wheat_light',6)
    with r.at(2.132,2.93,solid='water'):
        r.section((0,0,0),[(0,.429,.429),(.578,.507,.507),(1.147,.455,.455),
                            (1.147,.406,.406),(.984,.392,.392)],
                  lambda i,j:'wood' if i%2 else 'board_honey',12,cap='water')
        for z,d in [(.117,.464),(.851,.496)]:
            r.section((0,0,z),[(0,d,d),(.082,d+.005,d+.005)],'iron',12)
        r.beam((0,.524,2.74),(0,.524,1.537),.076,'bronze',n=6)
        r.beam((0,.524,1.568),(0,.114,1.412),.074,'bronze',.093,6)
        r.block((0,.505,2.716),(.249,.403,.122),'slate_dark')
    with r.at(2.114,-3.079,yaw=28,solid='can'):
        r.section((0,0,0),[(0,.211,.211),(.42,.246,.246),(.498,.178,.178)],'teal',9,cap='slate_dark')
        r.beam((.132,0,.091),(.575,0,.469),.087,'teal',.047,7)
        r.beam((.561,0,.457),(.65,0,.529),.051,'brass',.131,7)
        for i in range(7):
            a,b = i*pi/7,(i+1)*pi/7
            r.beam((.205*cos(a),0,.442+.292*sin(a)),(.205*cos(b),0,.442+.292*sin(b)),.029,'slate_dark',n=4)
    r.plant(4.128,-3.159,scale=1.13,ink='teal',flowers='petal_white',solid=True)


def herbarium(r):
    with r.at(-.184,.276,yaw=-11):
        r.table(0,0,2.867,1.447,.823)
        r.rug(0,0,2.659,1.279,'iris','straw',z=.837)
        r.lamp(-1.084,.306,.853,.811,'book')
        flask(r,1.045,.279,.854,'glow',1.219)
        r.pot(.987,-.248,.854,.721,'teal','plum')
        with r.at(-.046,-.006,.855,3):
            for s in SIDES:
                r.block((s*.388,0,.037),(.779,1.069,.074),'slate_dark')
                r.block((s*.374,0,.109),(.733,1.004,.092),'white')
                r.block((s*.391,.415,.164),(.418,.023,.011),'bronze')
            r.block((.035,-.345,.164),(.056,.641,.011),'wine')
            # Three blank mounts for feverfew, betony and valerian.
            for j in range(3):
                y = .228-.251*j
                for s in SIDES:
                    r.block((.398+s*.226,y,.164),(.077,.061,.011),'sack')
                r.block((.398,y-.085,.164),(.227,.017,.01),'wood_light')
            r.block((-.398,-.022,.168),(.023,.791,.014),'leaf_deep',(0,0,-9))
            for j in range(6):
                s = (-1)**j
                y = -.317+j*.103
                x = -.398+y*.158
                r.poly([(x,y,.181),(x+s*.152,y+.013,.182),(x+s*.242,y+.141,.182),
                        (x+s*.109,y+.134,.181)][::s],'leaf_deep' if j%2 else 'oak_moss')
            for i in range(5):
                a = 2*pi*i/5
                r.gem((-.351+.064*cos(a),.288+.064*sin(a),.193),(.055,.052,.014),'plum',4)
            r.gem((-.351,.288,.209),(.045,.041,.012),'gold',4)


def build():
    r = Cottage('apothecary',9.6,7.4)
    r.shell('flagstones',left=(1.768,),trim='sage_paint',mat='jade')
    dispensary(r)
    greenhouse(r)
    herbarium(r)
    r.plant(-2.901,-2.958,scale=1.426,flowers='bluebell',solid=True)
    # A chain of flowers stitched into the mat where visitors wait.
    with r.at(-.186,-1.786,yaw=-7):
        r.rug(0,0,3.052,1.323,'jade','silk')
        for i in (-1,0,1):
            with r.at(i*.902,0,.023,scale=.83 if i else 1):
                for j in range(6):
                    with r.at(0,0,yaw=60*j):
                        r.poly([(.058,0,0),(.239,-.097,0),(.413,0,0),(.239,.097,0)],
                               'silk' if i else 'petal_white')
                r.poly([(.121*cos(j*pi/4),.121*sin(j*pi/4),.004) for j in range(8)],'gold')
    r.spot('host',-.424,1.935,-7)
    r.spot('bed',-2.543,1.85,-86)
    guests = [(-2.49,-.637,69),(-.946,-1.388,152),(2.921,-1.673,75),(2.654,1.154,-62)]
    for i, (x, y, yaw) in enumerate(guests, 1):
        r.spot(f'guest_{i:02d}', x, y, yaw)
    cast = {'spot_host': 'herbalist', 'spot_guest_02': 'player'}
    if os.getenv('ROOM_DRAFT'):
        cast.update(spot_guest_01='merchant', spot_guest_03='captain',
                    spot_guest_04='miller', spot_bed='baker')
    r.export(cast)


if __name__ == '__main__':
    build()
