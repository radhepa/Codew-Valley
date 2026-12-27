"""Pip, the little river oracle at the rune stone."""
from pathlib import Path
import sys
from math import sin,cos,tau
sys.path.insert(0,str(Path(__file__).resolve().parent))
from valley_cast import Folk, HANDS, leaf
from valley_mesh import Mesh, V, tr, export, GOLD

JADE="219d75"
DEEP="135166"
SUN="ffe08e"
PALE="ffe7a5"
MINT="58de9e"
INK="16283e"


def spine():
    # Head to rising tip. Change curvature slowly through the two moving chains.
    keys=[(0,-25,460,56),(-11,-3,422,54),(-29,16,376,47),(-47,26,325,44),
          (-45,18,280,45),(-21,-8,239,48),(9,-31,201,53),(18,-57,156,58),
          (1,-83,119,62),(-44,-97,91,63),(-115,-81,68,64),(-162,-19,61,61),
          (-148,68,59,59),(-75,120,56,56),(22,131,53,53),(109,108,50,50),
          (155,53,48,48),(158,-22,45,45),(121,-104,43,42),(123,-165,42,38),
          (177,-186,63,32),(235,-161,107,28),(258,-118,171,22),
          (249,-92,221,15),(222,-85,256,4)]
    path=[]
    for i in range(len(keys)-1):
        a,b,c,d=[V(keys[max(0,min(24,k))]) for k in (i-1,i,i+1,i+2)]
        for j in range(8):
            u=j/8
            p=b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(3*b-a-3*c+d)))
            path.append(tuple(p))
    return path+[keys[-1]]


def mantle():
    m=Mesh("pip_head",(0,-25,451))
    # Broad brow contracts into an upturned muzzle. A dark wedge separates the jaws.
    m.lathe([(414,46,54,0,-47),(428,95,88,0,-69),(451,121,113,0,-76)],
            PALE,"cloth",10)
    m.lathe([(448,117,110,0,-76),(455,126,116,0,-77)],INK,"plain",10)
    m.lathe([(454,128,117,0,-77),(475,139,124,0,-73),(498,142,114,0,-58),
             (542,133,102,0,-37),(572,93,81,0,-31),(583,41,43,0,-29)],
            JADE,"scale",10)
    for s,_ in HANDS:
        for j,(a,z,r) in enumerate([(27,530,117),(59,497,145),(94,462,136),(132,440,96)]):
            o=tr((s*(76+j*6),22,z),(0,s*a,0))
            m.tube([(0,0,0,27,43),(0,7,r*.57,22,46),(0,32,r,2,3)],
                   DEEP if j%2==0 else "1e8189","scale",5,T=o)
            m.tube([(0,-23,2,7),(0,-17,r*.57,9),(0,32,r,2)],SUN,"iron",4,T=o)
        # Eye follows the angle of the cheek.
        cols=[(26,-162,499,532),(48,-156,484,548),(79,-143,484,552),(106,-117,502,541)]
        eye=[]
        for x,y,z,w in cols:
            eye.append((m.vertex((s*x,y-21,z)),m.vertex((s*x,y+7,w))))
        for j in range(3):
            lo,hi=eye[j]
            l,h=eye[j+1]
            ids=[lo,l,h,hi]
            uv=[(j/3,0),((j+1)/3,0),((j+1)/3,1),(j/3,1)]
            m.polygon(ids if s==1 else ids[::-1],"ffffff","eye",uv if s==1 else uv[::-1])
        m.tube([(31*s,-152,558,4),(74*s,-134,561,8),(115*s,-85,551,3)],MINT,n=5)
        m.gem((s*29,-193,474),(9,6,5),INK,n=5)
        for j in range(3):
            m.gem((s*(99+12*j),-153+15*j,471+3*j),(7,6,7),PALE,n=4)
        m.tube([(s*65,-61,556,26,27),(s*75,-5,602,19,20),(s*113,54,629,2,2)],SUN,"iron",5)
    m.tube([(0,-42,550,39,56),(0,-35,596,43,53),(0,-20,633,2,3)],MINT,"cloth",5)
    m.gem((0,-138,551),(25,12,32),GOLD,"iron",4)
    m.gem((0,-149,551),(17,8,26),"ff9127","iron",4)
    return m


def serpent():
    d=Folk("pip",JADE,DEEP,"9b663b",MINT,PALE,GOLD,0,0,1,0,2)
    parts=[mantle()]
    path=spine()
    centers=[V(p[:3]) for p in path]
    n=8
    a=V((0,-1,0))
    rows=[]
    for i,p in enumerate(centers):
        t=(centers[min(i+1,192)]-centers[max(0,i-1)]).normalized()
        b=t.cross(a).normalized()
        a=b.cross(t)
        rows.append([p+path[i][3]*(cos(k*tau/n)*a+sin(k*tau/n)*b) for k in range(n)])
    for j in range(8):
        lo=j*24
        m=Mesh("seg_%02d"%(j+1),centers[lo])
        m.row_width=n
        m.path=path
        parts.append(m)
        def ink(i,k):
            p=k+lo
            if p in (156,157,175,176,177):return "ecc675"
            if i in (0,n-1) and p<77:return PALE if p%7 else "e7c880"
            if (p+abs(i-3.5)*3)%21<4:return DEEP
            return MINT if i in (2,5) else JADE
        ids=m.rings(rows[lo:lo+25],ink,"scale",close=False)
        for h in (0,24):
            for i in ids[h]:m.weld[i]=(m.verts[i]-centers[lo+h]).normalized()
        if j==0:
            m.polygon(ids[0][::-1],JADE)
        if j==7:
            m.polygon(ids[-1],SUN)
            leaf(m,centers[-1],54,-40,MINT)
    return d,parts


if __name__=="__main__" or globals().get("RUN_MAIN"):
    export(*serpent())
