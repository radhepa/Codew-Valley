"""Original 128 x 128 texel sheet for one character. Coordinates start at the top left."""
from functools import lru_cache
from math import sin,cos,pi,sqrt
from pathlib import Path
import struct
import zlib
import bpy

# Atlas cells. Inset texture coordinates keep the neighbours out of the filter footprint.
CELLS = {"face":(0,0,64,64),"eye":(64,0,24,24),"scale":(88,0,40,32),
         "hair":(64,32,32,32),"cloth":(96,32,32,32),"hide":(0,64,32,32),
         "shirt":(32,64,32,32),"trim":(64,64,32,32),"iron":(96,64,32,32),
         "robe":(0,96,32,32),"plank":(32,96,32,32),"pages":(64,96,32,32),
         "plain":(96,96,32,32)}

@lru_cache(None)
def color(c):
    return tuple(bytes.fromhex(c))

def tint(c,v):
    return tuple(min(255,max(0,int(x*v))) for x in c)

def blend(a,b,f):
    return tuple(round(x+(y-x)*f) for x,y in zip(a,b))

def uv(cell,u,v):
    x,y,w,h=CELLS[cell]
    return ((x+1+(w-2)*u)/128,1-(y+1+(h-2)*(1-v))/128)


class Canvas:
    def __init__(self):
        self.px=[[(255,255,255)]*128 for _ in range(128)]
    def cell(self,name):
        self.x,self.y,self.w,self.h=CELLS[name]
        return self
    def dot(self,x,y,c):
        if 0<=x<self.w and 0<=y<self.h:
            self.px[self.y+y][self.x+x]=color(c) if isinstance(c,str) else c
    def stroke(self,pts,c,w=1):
        for (x,y),(u,v) in zip(pts,pts[1:]):
            n=max(1,abs(u-x),abs(v-y))
            for j in range(n+1):
                a,b=round(x+(u-x)*j/n),round(y+(v-y)*j/n)
                for k in range(w):self.dot(a,b+k,c)
    def fill(self,pts,c):
        for y in range(self.h):
            xs=[]
            for (x0,y0),(x1,y1) in zip(pts,pts[1:]+pts[:1]):
                if min(y0,y1)<=y<max(y0,y1):
                    xs.append(round(x0+(x1-x0)*(y-y0)/(y1-y0)))
            xs.sort()
            for a,b in zip(xs[::2],xs[1::2]):
                for x in range(a,b+1):self.dot(x,y,c)
    def save(self,path):
        def chunk(k,b):
            return struct.pack(">I",len(b))+k+b+struct.pack(">I",zlib.crc32(k+b))
        body=b''.join(b'\0'+bytes(ch for col in row for ch in col) for row in self.px)
        path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack(">2I5B",128,128,8,2,0,0,0))+
                         chunk(b'IDAT',zlib.compress(body,9))+chunk(b'IEND',b''))


def portrait(c,d):
    skin=color(d.skin)
    c.cell("face")
    rosy=blend(skin,(193,55,41),.42)
    for y in range(64):
        for x in range(64):
            a=abs(x-31.5)
            s=1-.19*max(0,(24-y)/24)-.22*(a/32)**3-.09*max(0,y-45)/18
            blush=max(0,1-((a-19)/11)**2-((y-41)/5.5)**2)
            c.dot(x,y,tint(blend(skin,rosy,.64*blush),s))
    brow=blend(color(d.hair),(56,25,31),.58)
    fine=d.id in ("miller","baker","merchant","herbalist","smith","orchard_keeper")
    for side in (-1,1):
        def line(points,ink,width=1):
            c.stroke([(32+side*x,y) for x,y in points],ink,width)
        lift=d.arch+(side==1 and d.id in ('merchant','lord_vane','tinker'))*2
        if d.id=="lord_vane":
            line([(5,29),(10,25),(16,21),(20,24)],"180e24",3)
        elif not fine and d.id not in ("innkeeper","mayor","librarian"):
            line([(5,28),(11,26-lift),(17,26-lift),(21,28-lift)],brow,2)
            line([(6,28),(12,27-lift)],brow,2)
        line([(7,38),(12,40),(17,39)],tint(skin,.91))
        if d.id in ("baker","orchard_keeper","tinker"):
            for x,y in ((16,41),(19,40),(22,42),(18,43)):line([(x,y),(x,y)],tint(skin,.83))
        if d.id in ("mayor","librarian"):
            line([(18,38),(22,37)],tint(skin,.78))
            line([(19,40),(23,39)],tint(skin,.87))
            line([(2,15),(7,15),(12,14)],tint(skin,.92))
            line([(1,18),(8,18),(12,17)],tint(skin,.91))
            if d.id=="librarian":
                line([(6,44),(10,48),(11,52)],tint(skin,.77))
    # Distinct mouth lines. Half-smiles and small arcs stay readable in a
    # 64-texel portrait and change how the lower face reads at game scale.
    mouths={
        "miller":[(27,48),(30,50),(34,50),(37,48)],
        "baker":[(25,47),(30,49),(34,49),(38,47)],
        "merchant":[(25,49),(29,50),(33,50),(37,49),(39,47)],
        "herbalist":[(27,49),(30,50),(34,50),(37,49)],
        "smith":[(25,48),(28,50),(34,50),(38,49)],
        "orchard_keeper":[(25,46),(27,48),(30,49),(34,49),(38,47)],
        "captain":[(24,51),(28,50),(37,50),(40,51)],
        "lord_vane":[(26,52),(29,51),(34,51),(38,52)],
        "librarian":[(25,50),(30,51),(34,51),(39,50)],
        "mayor":[(25,50),(29,49),(35,49),(39,50)],
        "tinker":[(24,47),(28,49),(35,49),(40,46)],
        "fisher":[(25,49),(28,50),(35,50),(37,49)],
    }
    points=mouths.get(d.id,[(26,49-d.smile),(29,49),(35,49),(38,49-d.smile)])
    if d.id in ("librarian","mayor"):
        c.stroke(points,"9c6546",1)
    elif d.id in ("orchard_keeper","tinker"):
        c.fill([(24,47),(30,48),(36,48),(40,46),(38,50),(34,52),(29,52),(26,50)],"56232b")
        c.stroke([(27,48),(36,48)],"ffeec9")
        c.stroke([(30,51),(34,51)],"de775b")
    elif fine:
        # A softly painted lip blends into the adjacent cheek pixels.
        lip="893530" if d.id in ("merchant","herbalist") else "944036"
        middle={"miller":49,"baker":49,"merchant":50,"herbalist":50,"smith":50}[d.id]
        smile={"miller":2,"baker":2,"merchant":1,"herbalist":1,"smith":1}[d.id]
        points=[(25,middle-smile),(29,middle),(34,middle),(38,middle-smile)]
        c.stroke([(28,middle),(35,middle)],blend(skin,color(lip),.37),3)
        c.stroke(points,blend(skin,color(lip),.36),2)
        c.stroke(points,"63252d")
        c.stroke([(30,middle+3),(33,middle+3)],tint(skin,1.15))
        if d.id=="merchant":c.dot(51,42,"682d32")
    else:
        c.stroke(points,"54252a",2)
        c.stroke([(30,max(y for x,y in points)+3),(33,max(y for x,y in points)+3)],tint(skin,1.12))
    # Eyeliner, sclera, iris, pupil and a small square of reflected sky.
    c.cell("eye")
    iris=color(d.iris)
    for y in range(24):
        for x in range(24):
            r=((x-11)/7.2)**2+((y-11)/12.3)**2
            col=(255,249,229) if y>=7 else (213,201,193)
            if r<=1.10:col=(50,27,34)
            if r<=.87:col=tint(iris,.58+max(0,y-5)*.055)
            if ((x-11)/3.6)**2+((y-10)/7.7)**2<1:col=(24,19,33)
            lash=2+abs(11-x)*.15
            if fine:lash+=1+max(0,x-15)*.4
            if y<=lash:col=(47,23,30)
            if y>=22:col=(115,72,55)
            if (x-8)**2+(y-6)**2<=5 or (x-14)**2+(y-16)**2<=1:col=(255,255,244)
            c.dot(x,y,col)


def fibers(c):
    # Value maps are tinted by vertex paint. Large shapes survive mipmapping.
    for name in ('hair','cloth','hide','shirt','trim','iron','robe','plank','pages','scale'):
        c.cell(name)
        for y in range(c.h):
            for x in range(c.w):
                a=(x+y*2)%8
                if name=="hair":
                    k=(x+round(1.2*sin(y*.18+x*.08)))%9
                    v=[.76,.81,.87,.92,.97,1,.95,.88,.84][k]*(.88+.12*sin(y*pi/25))
                    if y in (9+(x%5)//2,10+(x%5)//2):v=min(1,v*1.17)
                elif name=="cloth":
                    v=.91+.025*sin(.58*x+.13*y)+.018*cos(.69*y-.24*x)-.014*((x+y)%2)
                elif name=="hide":
                    v=.93-.21*(y<3 or y>28)-.08*(x%13==0)-.07*(a<2)
                    if y in (4,26) and x%6<4:v=1
                elif name=="trim":
                    v=.55 if (y<3 or y>28 or 6<y<25) else 1
                    k=abs(x%15-7)+abs(y-16)
                    if 5<=k<=7 or k<=1:v=1
                elif name=="iron":
                    v=[.69,.73,.8,.96,1,.87,.84,.78,.72,.78,.84,.89,.95,.97,1,.91][((x+y//3)//2)%16]
                elif name=="shirt":
                    v=.97-.07*abs(sin(x*.5))-.16*(x<2 or x>29)-.2*(y%20==5 and x<6)
                    if 13<=x<=18 and y<19:v=.5
                    if y<19 and (x+y)%7==0 and 12<=x<=19:v=1
                elif name=="robe":
                    v=.92+.065*sin(.7*x+.4*cos(.13*y))-.06*(y<5)
                    if y in (27,29):v=.75
                elif name=="pages":
                    v=.98-.23*(y%4==2)-.11*(a==2)
                elif name=="plank":
                    v=.92-.21*((x+int(sin(y*.23)))%8==0)-.13*(x%7==3)
                else:
                    v=.94-.26*((y+abs((x+4*(y//7))%8-4))%7<2)
                c.dot(x,y,tint((255,255,255),round(v*18)/18))


def sheet(d):
    c=Canvas()
    portrait(c,d)
    fibers(c)
    if d.id=="merchant":
        # Diamond brocade across the merchant's skirt.
        c.cell("robe")
        for y in range(32):
            for x in range(32):
                i=(x+int(y/6)*4)%8
                motif=abs(i-4)+abs(y%6-3)
                c.dot(x,y,tint((255,250,240),1 if motif in (0,3) else .82))
    folder=Path(__file__).resolve().parents[1]/"textures"
    folder.mkdir(exist_ok=True)
    path=folder/(d.id+".png")
    c.save(path)
    image=bpy.data.images.load(str(path))
    image.pack()
    return image
