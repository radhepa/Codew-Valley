"""Optional texture source import for the game meshes. Pass a folder of
<model id>.png turnaround drawings after --. The resulting UV atlases are
versioned as art/textures, so a model rebuild does not require the drawings.
"""
import sys
from pathlib import Path
import bpy
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
from turn_patterns import patterns


def bake(name,source):
    layout=patterns[name]
    src=bpy.data.images.load(str(source))
    w,h=src.size
    colors=np.empty(w*h*4,dtype=np.float32)
    src.pixels.foreach_get(colors)
    colors=colors.reshape(h,w,4)[::-1]
    atlas=np.zeros((512,512,4),np.float32)
    atlas[:]=1
    def sample(x,y):
        if name=="player":
            x=(x-112)/2.6+112
            y=(y-640)/2.6+232
        x=np.clip(x-.5,0,w-2); y=np.clip(y-.5,0,h-2)
        i=x.astype(int); j=y.astype(int)
        u=(x-i)[...,None];v=(y-j)[...,None]
        return ((colors[j,i]*(1-u)+colors[j,i+1]*u)*(1-v)
                +(colors[j+1,i]*(1-u)+colors[j+1,i+1]*u)*v)
    # Front and reverse islands share an exact scale of four texels per five
    # drawing units. Only the model is sampled, with margins for the seam.
    v,u=np.mgrid[:512,:256]
    x=(u+.5-128)/.8
    y=(v+.5-498)/.8+layout.sole
    for b,center in enumerate([layout.front,layout.rear]):
        dest=atlas[:,256*b:256*b+256]
        use=(y>layout.top-3)&(y<layout.sole)&(abs(x)<142)
        dest[use]=sample(center+x[use],y[use])
        # Extrude island borders across the matte so side faces and smaller
        # mip levels never pick up the green background or the guides.
        r,g,blue=dest[:,:,:3].transpose(2,0,1)
        blank=(~use)|((g-r>.025)&(g-r<.115)&(g-blue>.004)&(g-blue<.066)&(g<.52))
        if blank.any():
            line=np.arange(256)[None,:]
            low=np.maximum.accumulate(np.where(blank,-512,line),axis=1)
            high=np.minimum.accumulate(np.where(blank,1024,line)[:,::-1],axis=1)[:,::-1]
            edge=np.where(line-low<high-line,low,high)
            fill=blank & (edge>=0)&(edge<256)
            dest[fill]=dest[v[fill],edge[fill]]
            blank[fill]=False
            valid=np.flatnonzero(~blank[:,128])
            dest[:valid[0]]=dest[valid[0]]
            dest[valid[-1]+1:]=dest[valid[-1]]
    # Discard the drawing's entire face and neck after extracting the
    # costume. The real head never samples a shaded portrait, even at a mip.
    start,stop={
        "player":(132,284),"innkeeper":(154,300),"miller":(196,310),
        "fisher":(234,324),"merchant":(154,416),"baker":(236,337),
        "smith":(180,325),"herbalist":(170,310),"mayor":(143,278),
        "tinker":(184,284),"captain":(134,282),"lord_vane":(138,285),
        "orchard_keeper":(135,290)
    }[name]
    swatch=np.array(tuple(bytes.fromhex(layout.skull[3])))/255
    for b in range(2 if name=="player" else 1):
        panel=atlas[:,256*b:256*b+256,:3]
        panel[(y>start)&(y<stop)]=1
    # Remove exposed chest/back skin from the apron and tunic. Replace
    # only those texels with the same base pigment as the arms and neck.
    if name=="innkeeper":
        for b in range(2):
            panel=atlas[:,256*b:256*b+256,:3]
            r,g,blue=panel.transpose(2,0,1)
            bare=(y>=300)&(y<(417 if b else 342))&((g>.38)|(abs(x)>62)|(abs(x)<29))
            panel[bare]=swatch
            panel[(y>=300)&(y<313)&(abs(x)<33)]=swatch
    if name=="orchard_keeper":
        front=atlas[:,:256,:3]
        r,g,blue=front.transpose(2,0,1)
        front[(y>=290)&(y<331)&(abs(x)<29)&(r>.62)&(g>.42)]=[.5,.58,.18]
    if name=="miller":
        # Her actual plait drapes across the left panel. Carry unobstructed
        # cloth under it without duplicating the enamel pin on the chest.
        cloth=(x<-14)&(x>-57)&(y>315)&(y<429)
        left=atlas[:,:256]
        left[cloth]=left[v[cloth],255-u[cloth]]
    if name=="lord_vane":
        back=atlas[:,256:,:3]
        # The coat vent has a dark lining behind the red piping.
        vent=(y>479)&(y<567)&(abs(x)<(y-479)*.25)
        back[vent]=[.047,.029,.076]
        back[vent & (abs(x)>(y-479)*.25-3)]=[.74,.17,.21]
    if name in ("baker","miller","fisher","herbalist"):
        for panel in (atlas[:,:256,:3],atlas[:,256:,:3]):
            r,g,blue=panel.transpose(2,0,1)
            if name=="herbalist":
                lavender=(y>=357)&(y<553)&(blue>g)&(blue>.39)
                panel[lavender]*=[.96,.94,1.13]
            else:
                linen=(y>=318)&(y<550)&(blue>r)&(r<.45)
                panel[linen]*=[.86,.88,1.04]
    from portrait_ink import portrait
    # Separate painted cloth and the new feature islands. Keep the lower
    # 512 rows in drawing space, leaving room above for the neutral skin.
    sheet=np.ones((640,512,4),np.float32)
    sheet[128:]=atlas
    portrait(sheet,name,layout)
    atlas=sheet
    atlas[:,:,3]=1
    out=bpy.data.images.new("Paint",width=512,height=640,alpha=False)
    out.pixels.foreach_set(atlas[::-1].copy().ravel())
    out.filepath_raw=str(Path(__file__).resolve().parents[1]/"textures"/(name+".png"))
    out.file_format="PNG"
    out.save()
    bpy.data.images.remove(out)
    bpy.data.images.remove(src)


if __name__=="__main__":
    folder=Path(sys.argv[sys.argv.index("--")+1])
    for name in patterns:bake(name,folder/(name+".png"))
