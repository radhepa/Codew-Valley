"""Brocade, brushed cotton and a dark overshot weave for the Order's dyes.

Paint only unused fabric swatches in the supplied atlas. UVs and the precise
face/eye layout stay intact for the village expression renderer.
"""
from math import sin, cos, pi
from pathlib import Path
from random import Random
from array import array
import bpy


def swatches(image):
    assert tuple(image.size) == (512,640)
    px = array('f',[0]) * (512*640*4)
    image.pixels.foreach_get(px)
    rng = Random(3377)
    # Discrete 2x2 texel steps, just visible from the conversation camera.
    for k in range(5):
        flecks={(x,y):rng.uniform(-1,1) for x in range(35) for y in range(35)}
        for y in range(64):
            for x in range(64):
                a,b=x//2,y//2
                speckle=flecks[a,b]
                broad=flecks[a//4,b//3]
                if k==0: # twill
                    tone=.95+.048*speckle+.025*broad-.052*((a+2*b)%7==1)
                elif k==1: # a jacquard of chevrons
                    wave = (min(a%8,8-a%8)+b)%8
                    tone=.928+.043*speckle+.023*broad-.113*(wave==3)+.046*(wave==2)
                elif k==2: # velvet
                    tone=.931+.044*speckle+.034*broad+.033*sin(a*pi/8)+.021*cos(b*pi/4)
                elif k==3: # more broken texture for the oiled leather
                    tone=.90+.073*speckle+.045*broad-.064*(b%6==2 and a%4==0)
                else:
                    tone=.92+.03*speckle+.023*broad+.036*((a+b)%6==0)
                index=4*(y*512+156+k*70+x)
                c=max(.68,min(1,tone))
                px[index:index+4]=array('f',[c,c,c,1])
    image.pixels.foreach_set(px)
    image.update()
    # Re-encode changed pixel data instead of keeping the unchanged packed PNG.
    target = Path(__file__).resolve().parents[1]/"textures"/image.name
    image.filepath_raw=str(target)
    image.file_format='PNG'
    image.save()
    raw=target.read_bytes()
    if image.packed_file:
        image.unpack(method='REMOVE')
    image.pack(data=raw,data_len=len(raw))


def surface(m,face,slot,period,scale):
    """Planar islands on the dominant face axis. Mirrored continuous swatches
    meet at each repeat. No oblique UV stretch at the edge of a sleeve."""
    coords=m.uv_layers.active.data
    normal=face.normal
    ix=max(range(3),key=lambda i:abs(normal[i]))
    i,j=[(1,2),(0,2),(0,1)][ix]
    def ping(u):
        return abs(u%2-1)
    for point in face.loop_indices:
        v=m.vertices[m.loops[point].vertex_index].co
        u,h=ping(v[i]*1000/(period*scale)),ping(v[j]*1000/(period*scale))
        coords[point].uv=((157+slot*70+62*u)/512,(1+62*h)/640)
