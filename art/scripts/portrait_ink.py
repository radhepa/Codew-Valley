"""Unlit facial detail for the 13 human turnaround meshes.
The complexion is vertex colour on every exposed surface. The face UV
island holds only tint, linework and freckles, with a white perimeter.
"""
from math import pi
import numpy as np

# Iris, brow, brow arch at inner/peak/tail (above eye centre), lip offset,
# half-width and turn. Positive values lift the corners of a smile.
MARKS = {
    'player':         ('46678e','231e29',(17,23,18),30,14,1),
    'innkeeper':      ('61402b','5c2817',(18,23,21),35,21,2),
    'miller':         ('458154','ac7230',(18,22,17),33,13,2),
    'fisher':         ('493428','251323',(15,22,17),32,13,0),
    'merchant':       ('602d24','341725',(17,21,17),33,13,1.5),
    'baker':          ('714322','762117',(19,23,16),32,14,2),
    'smith':          ('744027','ad401b',(11,19,19),34,13,.4),
    'herbalist':      ('4d291e','321629',(20,22,17),33,13,1),
    'mayor':          ('5c5041','eee0ca',(26,24,16),32,19,-1),
    'tinker':         ('43869a','9f3f1e',(19,24,16),32,16,5),
    'captain':        ('535160','afa7a5',(8,20,18),39,18,-4),
    'lord_vane':      ('51434b','140c1c',(10,24,16),45,13,-2),
    'orchard_keeper': ('347356','a9351b',(18,23,15),36,15,4),
}


def rgb(value):
    return np.array(tuple(bytes.fromhex(value)))/255.


def portrait(atlas,k,p):
    iris,ink,arch,level,length,lift=MARKS[k]
    eye,gap,ex,ey,nose,chin=p.eyes
    w,_,_,skin,hair=p.skull
    v,u=np.mgrid[:128,:256]
    # Use a fixed region independent of the height of a character's hat.
    # UVs at the perimeter are clamped to the white gutter.
    x=(u+.5-128)/.9
    y=(v+.5-50)/1.15
    a=abs(x)
    patch=(a<=77)&(y>=-39)&(y<=64)
    face=atlas[:128,:256,:3]
    face[patch]=1
    def wash(mask,col):
        alpha=np.where(patch,np.clip(mask,0,1),0)[...,None]
        face[:]=face*(1-alpha)+alpha*col
    def stroke(points,col,power=1):
        coverage=np.zeros_like(x)
        for (a0,b0,r),(a1,b1,t) in zip(points,points[1:]):
            dx,dy=a1-a0,b1-b0
            u=np.clip(((a-a0)*dx+(y-b0)*dy)/max(.001,dx**2+dy**2),0,1)
            dist=np.hypot(a-a0-dx*u,y-b0-dy*u)
            coverage=np.maximum(coverage,np.clip(r+(t-r)*u+.52-dist,0,1))
        wash(coverage*power,col)

    cheeks=np.clip(1-((a-gap-6)/16)**2-((y-ey-6)/9)**2,0,1)
    wash(cheeks**2,[1,.921,.91])
    shadow=[.78,.59,.57]
    stroke([(0,nose-eye+2,.7),(3,nose-eye+1.6,.8),(5,nose-eye,.1)],shadow,.72)
    # Eyebrows, including the different brow angles of the smith and guard.
    # White brows use a separate mesh over the skin.
    if k not in ('mayor','captain'):
        r={'innkeeper':5,'lord_vane':3.1,'miller':1.8,'smith':2.75}.get(k,2.2)
        brow=np.minimum(1,rgb(ink)/rgb(skin))
        i,j,t=arch
        stroke([(gap-ex+1,-i,r*.62),(gap-1,-(i+j)*.5-(0 if k=='lord_vane' else 2),r),
                (gap+5,-j,r*.78),(gap+ex+2,-t,.5)],brow)
    mouth=np.array([.48,.27,.26]) if k!='captain' else [.34,.15,.13]
    if k in ('orchard_keeper','tinker'):
        stroke([(0,level,2.2),(length*.56,level-1,1.85),(length,level-lift,.8)],[.34,.12,.15])
        stroke([(0,level+1.3,.7),(7,level+1,.5)],[.83,.48,.49])
    else:
        r=1.7 if k in ('lord_vane','captain','innkeeper') else 1.1
        stroke([(0,level,r),(length*.6,level-lift*.14,r),(length,level-lift,.7)],mouth)
        stroke([(0,level+3,.45),(length*.5,level+2,.35)],[.87,.7,.67],.7)
    if k in ('orchard_keeper','tinker','baker'):
        for i,(dx,dy,r) in enumerate([(-7,15,1),(-2,18,1.1),(3,13,1.25),(8,16,.95),(12,12,1),(7,21,.84)]):
            dust=np.hypot(a-gap-dx,y-dy-(i%2)*np.sign(x))
            wash(np.clip(r+.52-dust,0,1)*(.52 if k=='baker' else .89),[.69,.5,.45])
    if k=='mayor':
        for d in [-35,-30]:
            stroke([(0,d,.8),(16,d-.7,.8),(24,d,.3)],[.86,.75,.66],.54)
        for j in [4,9]:
            stroke([(36,j,.7),(46,j+2,.5)],shadow,.61)
    # Draw the sclera, iris, limbal ring, pupil, lashes and two catchlights.
    # The geometry clips the patch to the actual curve of the lids.
    yy,xx=np.mgrid[:32,:46]
    for side,col in [(-1,8),(1,202)]:
        q=(xx+.5-23)/23
        t=(yy+.5-16)/16
        v=t+.10
        rad=np.sqrt(((q+side*.056)*1.48)**2+(v*.84)**2)
        fill=np.broadcast_to(np.array([1.,.964,.88]),(32,46,3)).copy()
        fill*=np.clip(1+(t+.48)*.38,.74,1)[...,None]
        pigment=rgb(iris)
        fill[rad<1.04]=[.16,.083,.07]
        band=rad<.93
        fill[band]=np.clip(pigment*(1.03+v[band,None]*.52),0,1)
        fill[rad<.59]=[.09,.049,.065]
        fill[t<(-.77 if k in ('smith','captain','lord_vane') else -.81)]=[.114,.053,.054]
        fill[((q+.23)**2+((t+.42)*.74)**2)<.030]=[1,.992,.93]
        fill[((q-.32)**2+((t-.43)*.71)**2)<.006]=[.985,.849,.65]
        atlas[594:626,col:col+46,:3]=fill
        atlas[592:594,col:col+46,:3]=[.109,.047,.056]
    # Narrow hand-painted streaks for hair geometry. The centre is brighter
    # and the tips darker, with a broken horizontal band of reflected light.
    j,i=np.mgrid[:64,:40]
    s=.87+.12*np.sin(j*pi/64)+.054*np.cos(i*1.21+j*.052)+.038*np.cos(i*.61-j*.093)
    s+=.14*np.clip(1-abs(j-24-np.sin(i*.79)*3)/7,0,1)
    atlas[32:96,296:336,:3]=np.clip(rgb(hair)*s[...,None],0,1)
    atlas[:12,:12]=1
