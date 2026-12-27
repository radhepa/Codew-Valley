"""Draw the valley's seamless pixel tiles. Run with Python or Blender, no dependencies."""
from math import sin,cos,tau,pi,hypot
from pathlib import Path
from random import Random
import struct,zlib

ART=Path(__file__).resolve().parents[1]
WORLD=ART/'textures'/'valley'
LAND=ART.parent/'public'/'textures'
SIZE=64


def rgb(col):
    if isinstance(col,str):return tuple(bytes.fromhex(col))
    if isinstance(col,int):return (col,)*3
    return col


class Tile:
    def __init__(self,base,size=SIZE):
        self.n=size
        self.data=[[rgb(base)]*size for _ in range(size)]
    def dot(self,x,y,c):
        self.data[round(y)%self.n][round(x)%self.n]=rgb(c)
    def line(self,x,y,X,Y,c,w=1):
        n=max(1,round(max(abs(X-x),abs(Y-y))))
        for j in range(n+1):
            for k in range(w):self.dot(x+(X-x)*j/n,y+(Y-y)*j/n+k,c)
    def ellipse(self,x,y,a,b,c):
        for i in range(-b,b+1):
            h=round(a*max(0,1-(i/b)**2)**.5)
            self.line(x-h,y+i,x+h,y+i,c)
    def png(self,path):
        def chunk(kind,b):
            return struct.pack('>I',len(b))+kind+b+struct.pack('>I',zlib.crc32(kind+b))
        path.parent.mkdir(parents=True,exist_ok=True)
        raw=b''.join(b'\0'+bytes(v for pixel in row for v in pixel) for row in self.data)
        path.write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>2I5B',self.n,self.n,8,6 if len(self.data[0][0])==4 else 2,0,0,0))+
                         chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b''))


def field(x,y,n=64):
    # Uneven colour islands with a seamless repeat, quantized to a small palette.
    a,b=tau*x/n,tau*y/n
    return .34*sin(2*a+1.4*sin(3*b))+.29*cos(3*b-2*sin(a))+.22*sin(5*a-3*b)+.15*cos(4*b+5*a)


def grain(p,r,depth,scatter=6):
    for y,row in enumerate(p.data):
        for x,ink in enumerate(row):
            v=round((depth*field(x,y,p.n)+r.uniform(-scatter,scatter))/5)*5
            p.dot(x,y,tuple(min(255,max(0,a+v)) for a in ink))


def timber(p,r,bark):
    # Long grain, jagged breaks and the occasional ring round a knot.
    for x in range(0,64,2):
        tone=r.choice([148,165,173,187,198,202,219,234])
        for y in range(64):
            k=round(1.45*sin(tau*y/32+x*.14)+.72*sin(tau*y/16+x*.4))
            p.dot(x+k,y,tone)
            p.dot(x+k+1,y,tone+10)
    for j in range(56):
        x,y=r.randrange(64),r.randrange(64)
        p.line(x,y,x+r.choice([-2,-1,1,2]),y+r.randint(3,13),r.choice([98,132,149,228,240]))
    for x,y in [(14,19),(41,48)]:
        for i,col in enumerate([145,222,146,100]):
            p.ellipse(x,y,4-i,8-2*i,col)
    if bark:
        for j in range(13):
            x,y=r.randrange(64),r.randrange(64)
            p.line(x,y,x-2,y+7,94,2)
            p.line(x-2,y+7,x,y+17,112)
            p.line(x+1,y+2,x-1,y+7,230)
    grain(p,r,14,9)


def masonry(p,r):
    for y in range(0,64,16):
        for i in range(3):
            x=(0,23,44,64)[i]+(y//16%2)*11
            w=(22,20,19)[i]
            col=r.choice([176,194,204,208,214])
            for j in range(15):
                d=2 if j in (0,14) else 1 if j in (1,13) else 0
                p.line(x+d,y+j,x+w-d,y+j,col if j in range(2,13) else 237 if j<3 else 123)
            p.line(x+1,y+2,x+1,y+12,215)
            p.line(x+w,y+2,x+w,y+12,148)
            for _ in range(6):
                X,Y=r.randrange(x+2,x+w-3),r.randrange(y+2,y+13)
                p.line(X,Y,X+r.randrange(3),Y,col+r.choice([-38,-20,26]))
    grain(p,r,18,11)


def rock(p,r):
    for y in range(64):
        for x in range(64):
            f=field(x,y)
            band=round((y+.24*sin(tau*x/32)*6+3*f)/5)
            p.dot(x,y,184+round(3*field(x*2,y*2))*7+int(20*f)+[12,-4,-14,6][band%4])
    for i in range(38):
        x,y=r.randrange(64),r.randrange(64)
        for j in range(r.randint(1,4)):
            dx,dy=r.randint(2,5),r.choice([-2,-1,1,2])
            p.line(x,y,x+dx,y+dy,118 if j==1 else 143)
            p.line(x,y+1,x+dx,y+dy+1,222)
            x,y=x+dx,y+dy
    grain(p,r,24,10)


def leaves(p,r,needles):
    for i in range(344):
        x,y=r.randrange(64),r.randrange(64)
        col=r.choice([118,145,170,191,216,228])+round(22*field(x,y))
        s=r.choice([-1,1])
        if needles:
            for k in range(4):
                p.line(x,y,x+k*s,y+6-k,round(col*(.74+.08*k)))
            p.line(x,y,x+4*s,y+3,col)
        else:
            p.line(x,y+1,x+4*s,y-1,round(col*.62),3)
            p.line(x,y,x+4*s,y-2,col,2)
            p.line(x+s,y-1,x+3*s,y-2,min(255,col+24))
    grain(p,r,23)


def canopy(p,r):
    # Broad, overlapping leaf clusters with a few sunlit edges. Keeping
    # the value steps close prevents sparkle as a tree recedes.
    for y in range(64):
        for x in range(64):
            p.dot(x,y,round(149+29*field(x,y)))
    for _ in range(116):
        x,y=r.randrange(64),r.randrange(64)
        light=round(174+40*field(x,y)+r.uniform(-24,24))
        for a in (-1,1):
            u=x+a*r.randint(2,4)
            v=y+r.randint(-2,1)
            shade=light+r.randint(-9,9)
            for i,width in enumerate([1,3,4,3,2,1]):
                center=u+a*round(i*.83)
                p.line(center-width//2,v-i+1,center+width//2,v-i+1,shade-42)
                p.line(center-width//2,v-i,center+width//2,v-i,min(248,shade+i*4))
            p.line(u+2*a,v-4,u+4*a,v-5,min(255,shade+25))


def paint(kind):
    r=Random('Codew Valley / '+kind)
    p=Tile(dict(wall=238,blocks=90,leaf=115,needles=130,metal=202).get(kind,202))
    if kind in ('grain','bark'):timber(p,r,kind=='bark')
    if kind=='blocks':masonry(p,r)
    if kind=='crag':rock(p,r)
    if kind=='canopy':canopy(p,r)
    if kind in ('leaf','needles'):leaves(p,r,kind=='needles')
    if kind=='wall':
        for _ in range(170):
            x,y=r.randrange(64),r.randrange(64)
            p.line(x,y,x+r.randint(1,4),y,r.choice([201,221,243,246]))
        grain(p,r,16,7)
    if kind=='tile':
        for y in range(64):
            for x in range(64):
                g=(x+round(1.1*sin(y*tau/64+x*.1)))%16
                p.dot(x,y,[146,167,186,208,223,225,218,210,202,198,200,198,191,172,158,145][g])
        for j in range(39):
            x,y=r.randrange(64),r.randrange(64)
            p.line(x,y,x,y+r.randint(2,9),r.choice([145,183,234]))
        grain(p,r,17,7)
    if kind=='glass':
        for y in range(64):
            for x in range(64):
                edge=min((x+y)%16,(x-y)%16)
                val=116 if edge<2 else 249 if edge==2 else 207+int(23*cos((x+y)*tau/32))
                p.dot(x,y,val)
                if (x-y)%32 in (4,5,9) and edge>2:p.dot(x,y,255)
    if kind=='metal':
        for y in range(64):
            for x in range(64):
                p.dot(x,y,[135,161,185,225,247,206,172,165,193,205,209,221,231,203,177,159][((x+y//2)//4)%16])
        grain(p,r,8)
    if kind=='weave':
        for y in range(64):
            for x in range(64):p.dot(x,y,209+int(21*sin(tau*x/16+sin(tau*y/32)))+10*((x+y)%2))
        grain(p,r,10,5)
    if kind=='earth':
        grain(p,r,31,12)
        for j in range(74):
            x,y=r.randrange(64),r.randrange(64)
            p.line(x,y,x+2,y,156)
            p.line(x,y-1,x+1,y-1,235)
    if kind=='wash':grain(p,r,20,6)
    if kind=='rings':
        for y in range(64):
            for x in range(64):
                d=hypot(x-31,y-33)+.92*field(x,y)
                p.dot(x,y,129 if d%6<1.3 else 239 if d%6<2.1 else 200)
    p.png(WORLD/(kind+'.png'))


def terrain():
    for name in ('turf','trail','lake'):
        r=Random(name)
        p=Tile(195,128)
        for y in range(p.n):
            for x in range(p.n):
                n=field(x,y,128)*.48+field(x*2,y*2,128)*.26+field(x*5,y*5,128)*.26
                if name=='turf':
                    c=round(n*5)+3
                    p.dot(x,y,['768459','889560','9aaa72','abb679','b5bf7f','bcc781','c7ce93','dad596'][max(0,min(7,c))])
                elif name=='trail':
                    p.dot(x,y,('a16f47','b58455','bf915d','c89a69','d1a978','d9b483','ddb98b')[min(6,max(0,3+round(n*4)))])
                else:
                    n=field(x,y*3,128)+.24*field(3*x,9*y,128)
                    p.dot(x,y,('336e87','387e97','458ea1','4898a3','57acac','82c7c2','bfe0cc')[max(0,min(6,2+round(n*3.5)))])
        if name=='turf':
            for j in range(1260):
                x,y=r.randrange(128),r.randrange(128)
                s=r.choice([-1,1])
                p.line(x,y,x+s*2,y-r.randint(0,2),r.choice(['80955d','8b9e60','a7af6e']))
                if j%3==1:p.line(x,y-1,x+s*2,y-3,r.choice(['c8ce80','d8d88f','bfcb79']))
                if j%5==0:p.line(x,y,x-2*s,y-2,'909e57')
        elif name=='trail':
            for i in range(285):
                x,y=r.randrange(128),r.randrange(128)
                w=r.choice([0,0,1,1,1,2,3,4])
                h=max(1,w-1)
                p.ellipse(x,y,w,h,'906848')
                p.ellipse(x,y-1,w,h,r.choice(['ac8051','c79660','cba26e','d8af79','d7ba89']))
                p.line(x-w//2,y-h-1,x+w//2,y-h-1,'e7c593')
        else:
            for i in range(82):
                x,y=r.randrange(128),r.randrange(128)
                p.line(x,y,x+r.randint(1,7),y,r.choice(['81bfbb','afd9c5','e9f2dc']))
        grain(p,r,7,11 if name!='lake' else 3)
        p.png(LAND/(name+'.png'))


def herbs():
    r=Random(781)
    p=Tile((44,66,20,0),32)
    for j in range(13):
        x=7+j*1.48
        ht=r.randrange(10,24)+(7 if 3<j<9 else 0)
        lean=(x-16)*.74+r.uniform(-4,4)
        for y in range(ht):
            t=y/ht
            q=max(1,min(30,x+lean*t*t))
            k=round(min(252,(123+116*t)*(1+.095*(j%3-1))))
            if t<.85:p.dot(q-1,31-y,(k-24,k-14,k-33,255))
            if t<.52:p.dot(q+1,31-y,(k-8,k-5,k-9,255))
            p.dot(q,31-y,(k,k,k,255))
    p.png(LAND/'meadow.png')
    p=Tile((51,65,26,0),32)
    for i in range(7):
        a=tau*i/7
        for j in range(6,14):
            v=198+(j-6)*8
            q=round(2.85*sin(pi*(j-5)/10))
            p.ellipse(16+j*cos(a),16+j*sin(a),q,q,(v,v,v,255))
    p.ellipse(16,16,6,6,(168,87,28,255))
    p.ellipse(16,15,5,5,(255,189,41,255))
    p.ellipse(15,13,2,1,(255,243,136,255))
    p.png(LAND/'petal.png')
    p=Tile(220)
    grain(p,r,31,10)
    p.png(LAND/'ridge.png')


if __name__=="__main__":
    for kind in "grain bark tile wall blocks crag leaf canopy needles glass metal weave earth wash rings".split():paint(kind)
    terrain()
    herbs()
