"""Myriam's trading pavilion on the cobbles. Build with art/blender.ps1."""
from math import sin, cos, tau
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room, SIDES, ROOM_COLORS

ROOM_COLORS.update(cloth_berry='ba386a', cloth_plum='782854', cloth_blush='ea6a64')


class Pavilion(Room):
    def wall(self, length, style, windows, trim, bays):
        # Curved flutes growing into a striped, overhanging scalloped valance.
        n = bays*4
        w = length/n
        for i in range(n):
            c = 'cloth_berry' if i%2 else 'canvas'
            with self.at(-length/2+(i+.5)*w,0):
                for j in range(4):
                    a,b = j/4,(j+1)/4
                    def edge(u):
                        x = w*(u-.5)
                        f = 4*u*(1-u)
                        return [(x,-.059*f,.087),(x,.086-.093*f,1.863),(x,-.062*f,3.086),
                                (x,-.441-.086*f,2.821),(x,-.463-.061*f,2.59-.192*f)]
                    l,h = edge(a),edge(b)
                    for k in range(4):
                        face = [l[k],h[k],h[k+1],l[k+1]]
                        self.poly(face[::-1] if k>=2 else face,c)
                        if k==3:
                            x,y,z = l[-1]
                            u,v,t = h[-1]
                            self.poly([(x,y-.008,z),(u,v-.008,t),(u,v-.008,t+.035),
                                       (x,y-.008,z+.035)],'gold')
        self.block((0,.169,1.494),(length,.055,2.933),'cloth_plum')
        self.block((0,0,.181),(length,.231,.27),'wood')
        self.block((0,-.114,.318),(length,.069,.056),'gold')
        self.block((0,0,3.094),(length,.178,.135),'cloth_plum')
        for i in range(bays+1):
            x = length*(i/bays-.5)
            if bays==3 and abs(x+length/2 if self.frame[0][3]<0 else x-length/2)<.001:
                x += .021 if x<0 else -.021
            elif bays==3 and i in (0,bays):
                continue
            self.block((x,-.116,1.568),(.145,.161,3.136),'wood_mid')
            self.block((x,-.224,2.995),(.121,.574,.104),'wood',(31,0,0))
            for z in (.231,2.381,3.142):
                self.beam((x,-.116,z),(x,-.116,z+.084),.14,'brass',n=8)
            self.gem((x,-.116,3.289),(.104,.104,.106),'gold',6)


def bunting(r):
    # Swatches pinned to the line, in the colours of the other four stalls.
    def pin(i):
        return -2.486+.411*i,3.492,2.338-.359*sin(i*tau/12)
    for i in range(6):
        a,b = pin(i),pin(i+1)
        x,y,z = (a[0]+b[0])/2,3.485,min(a[2],b[2])-.452
        r.beam(a,b,.024,'rope',n=5)
        r.poly([a,(x,y,z),b],['teal','shutter','cloth_blush','jade','cloth','teal'][i])
        r.block((x,y-.016,z+.298),(.113,.019,.113),'silk',(0,45,0))
    for i in (0,6):
        x,y,z = pin(i)
        r.beam((x,3.739,z),(x,3.449,z),.062,'wood',n=7,cap='gold')


def paving(r):
    # Two courses of wedges recall the well in the square.
    with r.at(0,-.724,.006):
        for j,(a,b) in enumerate([(1.261,1.583),(.942,1.231),(.328,.929)]):
            for i in range(20):
                start = (i+.5*j)*tau/20
                def p(t,d):
                    return d*cos(start+t*tau/20),d*sin(start+t*tau/20),0
                r.poly([p(.023,a),p(.023,b),p(.977,b),p(.977,a)],
                       [('stone_warm','stone_light'),('rune','slate_dark'),('stone_light','stone')][j][i%2])
        r.beam((0,0,0),(0,0,.012),.324,'bronze',n=12)
        r.block((0,0,.013),(.266,.266,.009),'stone_dark',(0,0,45))


def canopy(r):
    r.bed(-3.918,2.383,quilt='cloth_berry')
    with r.at(-3.918,1.305):
        for s in SIDES:
            r.block((.852*s,0,1.224),(.097,.091,2.448),'wood_mid')
            r.block((.852*s,1.115,2.404),(.115,2.271,.088),'wood')
            for i in range(4):
                off = -.046*(i%2)
                r.section((0,0,0),[(.104,.1,.074,s*(.531+.102*i),-.071+off),
                          (1.219,.063,.05,s*(.699+.046*i),-.076+off),
                          (2.355,.133,.066,s*(.255+.181*i),-.091+off)],
                          'jade' if i%2 else 'teal',6)
            r.block((s*.761,-.166,1.205),(.351,.152,.112),'gold')
            r.gem((s*.761,-.27,1.189),(.084,.068,.133),'brass',6)
        r.beam((-.986,-.071,2.388),(.986,-.071,2.388),.078,'brass',n=8)
    r.collider('drapes',(-4.895,1.073,0),(-2.931,1.434,2.492))
    r.rug(-3.838,.537,1.679,.884,'cloth_plum')


def tray(r,x,y,w,depth,yaw):
    with r.at(x,y,yaw=yaw,solid='samples'):
        r.block((0,0,.316),(w-.108,depth-.112,.618),'wood_mid')
        r.block((0,0,.095),(w,depth,.117),'wood_dark')
        r.block((0,0,.595),(w,depth,.106),'wood_light')
        r.block((0,0,.657),(w-.065,depth-.064,.041),'cloth_plum')
        for s in SIDES:
            r.block((0,s*(depth/2-.029),.701),(w,.056,.097),'brass')
            r.block((s*(w/2-.03),0,.701),(.055,depth-.114,.097),'wood_light')
            r.block((0,s*(depth/2-.047),.365),(w-.209,.028,.317),'cloth_berry')
            n = round(w/.49)
            for i in range(n):
                r.block((w*((i+.5)/n-.5),s*(depth/2-.023),.364),(.151,.031,.151),
                        'silk',(0,45,0))


def scales(r):
    with r.at(1.02,1.465,.679):
        r.beam((0,0,0),(0,0,.105),.314,'bronze',.248,10)
        r.beam((0,0,.09),(0,0,1.279),.084,'brass',.059,8)
        r.block((0,-.095,1.095),(1.593,.091,.082),'gold',(0,7,0))
        r.beam((0,.031,1.096),(0,-.207,1.096),.127,'bronze',n=9,cap='gold')
        r.gem((0,0,1.355),(.102,.104,.171),'jade',6)
        for s in SIDES:
            x,z = .727*s,1.095-s*.089
            r.gem((x,-.098,z),(.088,.067,.085),'brass',6)
            for j in range(3):
                a = tau*j/3
                r.beam((x,-.099,z),(x+.248*sin(a),-.099-.248*cos(a),z-.591),.014,'silk',n=4)
            r.section((x,-.099,z-.694),[(0,.148,.148),(.102,.278,.278),(.149,.28,.28)],
                      'brass',9,cap='bronze')
            if s==1:
                for j in range(3):
                    r.beam((x+.075*(j-1),-.102,z-.55),(x+.075*(j-1),-.102,z-.471+.144*(j%2)),
                           .073,'gold',n=7)


def ledger(r,x,y,z,yaw):
    with r.at(x,y,z,yaw):
        for h in (.02,.117):
            r.block((0,0,h),(.52,.627,.04),'cloth')
        r.block((0,0,.071),(.489,.595,.09),'white')
        r.block((-.221,0,.079),(.069,.636,.129),'wine')
        r.block((0,.066,.143),(.286,.144,.018),'canvas')
        for u in (-.182,.182):
            r.block((u,-.261,.142),(.078,.084,.012),'gold')


def wares(r):
    tray(r,0,1.478,4.262,.961,0)
    for s in SIDES:
        tray(r,2.176*s,-.607,2.963,.875,90)
        with r.at(2.176*s,-.607,.679):
            for y in (-.464,.49):
                r.block((0,y,.049),(.774,.041,.098),'wood_light')
    scales(r)
    ledger(r,-1.054,1.414,.678,7)
    ledger(r,-1.069,1.404,.828,-4)
    r.lamp(-1.879,1.478,.678,1.071,'trade')
    r.pot(-.429,1.539,.678,.728,'teal','ink')
    r.beam((-.426,1.521,.868),(-.207,1.575,1.289),.018,'wood_light',n=4)
    r.gem((-.243,1.574,1.207),(.062,.04,.158),'canvas',5)
    # Shiny two-hole buttons, honey cakes and spools of coloured ribbon.
    for i in range(3):
        for j in range(3):
            x,y = -2.177+.248*(i-1),-1.563+.271*(j-1)
            r.beam((x,y,.678),(x,y,.754),.117,['gold','jade','cloth_blush'][(i+j)%3],n=8)
            for s in SIDES:
                r.beam((x+.039*s,y,.751),(x+.039*s,y,.762),.021,'ink',n=5)
    for i in range(2):
        for j in range(3):
            x,y = -2.335+.316*i,-.91+.312*j
            r.section((x,y,.678),[(0,.109,.109),(.121,.146,.146),(.168,.129,.129)],
                      'wheat_dark',8,cap='straw')
            r.gem((x,y,.863),(.051,.055,.047),'apple',5)
            x,y = -2.34+.312*i,.033+.313*j
            r.section((x,y,.678),[(0,.129,.129),(.041,.127,.127),(.045,.094,.094),
                      (.259,.094,.094),(.262,.123,.123),(.297,.124,.124)],
                      lambda k,h: ['teal','cloth','iris'][j] if h==2 else 'wood_light',7)
    for i in range(4):
        r.block((2.172,.327,.739+.113*i),(.629-.034*i,.688,.115),
                ['jade','silk','cloth','teal'][i],(0,0,(-1)**i*4))
        r.block((2.172,-.021,.746+.113*i),(.096,.064,.105),'brass')
    for i in range(2):
        for j in range(3):
            x,y = 2.017+.317*i,-.903+.307*j
            r.section((x,y,.678),[(0,.111,.111),(.189,.127,.127),(.274,.066,.066),
                      (.338,.063,.063),(.368,.084,.084)],['jade','iris','cloth_blush'][j],7,cap='sack')
    for j in range(2):
        y = -1.777+.407*j
        r.block((2.176,y,.784),(.578,.334,.206),'wood')
        r.block((2.176,y,.934),(.611,.359,.11),'shingle' if j else 'teal')
        r.block((2.176,y,.996),(.172,.172,.028),'gold',(0,0,45))


def stock(r):
    # Rolled carpets, and a chest of coins beneath the round trading sign.
    for s in SIDES:
        with r.at(4.413*s,-2.832,solid='carpets'):
            for i in range(4):
                x,y = (i%2-.5)*.414,(i//2-.5)*.438
                h = [.883,1.124,1.553,1.322][i]
                r.beam((x,y,0),(x,y,h),.207,['teal','cloth_berry','iris','shutter'][i],n=9,cap='canvas')
                r.beam((x,y,h),(x,y,h+.014),.12,'wood_dark',n=9)
                for z in (.211,h-.214):
                    r.beam((x,y,z),(x,y,z+.079),.211,'gold',n=9)
        r.crate(3.557*s,-3.261,size=.696)
        r.plant(3.557*s,-3.261,.696,.96,'teal','petal_yellow')
        r.cupboard(4.496*s,-.923,1.611,.742,.936,-s*90,'teal')
        r.lamp(4.432*s,-1.392,.936,1.133,'aisle_'+str(s))
        for y in (-.953,-.565):
            r.pot(4.477*s,y,.936,.8,'cloth_berry' if y<-.7 else 'jade','straw')
    with r.at(3.972,3.014,solid='strongbox'):
        r.block((0,0,.455),(1.673,.878,.897),'wood')
        r.block((0,.387,1.323),(1.669,.123,.891),'wood_mid')
        for x in (-.637,.637):
            r.block((x,-.452,.448),(.111,.059,.853),'iron')
            r.block((x,.313,1.312),(.119,.043,.881),'brass')
        r.block((0,-.475,.673),(.234,.082,.285),'brass')
        r.block((0,0,.872),(1.734,.915,.107),'iron')
        r.block((0,0,.927),(1.581,.744,.036),'wheat_dark')
        for j in range(15):
            x,y = (j%5-2)*.271,(j//5-1)*.219
            r.beam((x,y,.942),(x,y,1.029+.073*(j%4)),.111,'gold' if j%2 else 'brass',n=8)
    r.barrel(4.376,1.553)
    r.barrel(4.386,.741,scale=.893)
    with r.at(1.161,3.426):
        r.block((0,.159,1.601),(2.215,.089,2.018),'cloth_plum')
        for i in range(3):
            r.block((0,.101,2.278-i*.611),(2.178,.034,.029),'gold')
        r.beam((0,.067,1.668),(0,-.116,1.668),.757,'bronze',n=16)
        r.beam((0,-.121,1.668),(0,-.173,1.668),.637,'gold',n=16)
        r.block((0,-.185,1.668),(.539,.062,.539),'cloth_plum',(0,45,0))
        r.block((0,-.222,1.668),(.301,.031,.301),'silk',(0,45,0))
    r.light('coin',1.939,2.817,2.038)


def build():
    r = Pavilion('market',10,7.6)
    r.shell('flagstones',trim='brass',mat='cloth_berry',gap=2.171)
    bunting(r)
    paving(r)
    canopy(r)
    wares(r)
    stock(r)
    r.spot('host',-.41,2.633)
    r.spot('bed',-3.854,.556,171)
    for i,p in enumerate([(-1.022,.29,142),(.964,.196,-158),(-3.296,-1.382,88),
                          (3.308,-1.151,-91)],1):
        r.spot(f'guest_{i:02d}',*p)
    r.export({'spot_host':'merchant','spot_guest_01':'player'})


if __name__ == '__main__':
    build()
