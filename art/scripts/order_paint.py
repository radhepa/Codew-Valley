"""Paint the seven coats on the village's 512 × 640 expression sheets.

The draft kept most of a single sheet for eyes and mapped whole garments to
tiny grey samples. Unroll the large, ring-built garments into their own islands.
Carved details use repeating, grain-aligned scraps at the same real-world scale.
The drawing grid and lash row match drawn_sheets and the in-game face rig.
"""
from math import floor, pi, tau
from pathlib import Path

import bpy
import numpy as np

# Atlas positions in pixels, measured down from the top. Each island has a
# two-pixel bleed. Broad areas have bigger cells than narrow metal trim.
ISLANDS = {
    "locks":   (262,   4, 244, 120),
    "coat":    (  4, 132, 352, 200),
    "hat":     (  4, 336, 352, 188),
    "mantle":  (  4, 528, 352,  68),
    "sleeve":  (364, 132, 144, 120),
    "leather": (364, 256, 144, 104),
    "velvet":  (364, 364, 144,  88),
    "brass":   (364, 456,  68,  68),
    "cut":     (440, 456,  68,  68),
    "wood":    (364, 528,  68,  68),
    "silk":    (440, 528,  68,  68),
}

# A small signature in each teacher's weave. These are stitches, not decals.
MARKS = {
    "briar":   ("...#...", ".#.#.#.", ".#####.", "..###..", "...#...", ".#.#...", "..##..."),
    "flint":   ("...#...", "...##..", ".#.##..", ".####..", "##.###.", ".##.##.", "..###.."),
    "kite":    (".....##", "...###.", "..####.", ".###...", ".###...", ".#.....", "#......"),
    "maris":   (".......", "..###..", ".#...#.", "#...#.#", "#..#..#", ".#...#.", "..###.."),
    "nix":     ("..###..", ".##....", ".#...#.", "##.....", ".##....", "..####.", "...##.."),
    "orrin":   (".......", "##...##", "#.###.#", "#..#..#", "#..#..#", "###.###", "...#..."),
    "solenne": ("...#...", ".#...#.", "..###..", "#.###.#", "..###..", ".#...#.", "...#..."),
}

# Steps of reflected light over the faceted vertex dyes. Deepest ink has a
# violet cast. A warm, broken glint sits at the opposite end of the ramp.
INK = np.array([
    (105, 103, 138), (126, 123, 156), (146, 146, 169), (171, 171, 186),
    (194, 195, 203), (217, 216, 222), (236, 235, 232), (255, 252, 240),
], dtype=np.float32) / 255


def cloth(key, name, w, h):
    """Lay in the folds, thread direction, selvage, then choose flat inks."""
    y, x = np.mgrid[:h, :w]
    u, v = (x + .5) / w, (y + .5) / h

    def band(t, centre, width):
        return np.exp(-((t - centre) / width) ** 2)

    def weave(step=8):
        return ((y + abs(x % (step * 2) - step)) % step)

    check = (x + y) % 2 - .5
    if name == "coat":
        # Grazing light along the pleats, fading to a narrow double border.
        pleat = tau * (12*u + .06*np.sin(6*v) + .11*np.cos(6*tau*u))
        value = 5 + .84*np.cos(pleat) + .47*np.cos(2*pleat + .6)
        value += .8*band(v, .46, .28) - 1.65*band(v, .32, .07)
        value -= .85*band(v, .955, .10) + .46*band(v, .12, .08)
        value += .48*check - .95*(weave(11)==1) + .42*(weave(11)==0)
        value -= .55*((x*2 + y) % 22 == 3) * ((x + y) % 2)
        value[y==h-6] = 3
        value[y==h-7] = 6
        value[y==h-15] = 4
        value[(y==h-16) & (x%2==0)] = 6
        for row, line in enumerate(MARKS[key]):
            for col, symbol in enumerate(line):
                if symbol == "#":
                    a = h-15+row
                    b = (7+col)%22
                    value[a+1,b::22] = 2
                    value[a,b::22] = 7
    elif name == "hat":
        # The first half is the bent cone, the second travels over and under
        # the brim. A small herringbone binding follows the rim.
        ridge = tau*(10*u + .18*np.sin(9*v))
        value = 5.25 + .68*np.sin(ridge) + .42*np.sin(ridge*2+1)
        value += .68*band(v,.37,.24) - 1.4*band(v,.64,.075) + .45*check
        value += .71*(weave(11)==1) - 1.26*(weave(11)==2)
        value -= (y%5==1)*.4
        value += (v>.65)*(.78*np.sin(v*26*pi)-.4)
    elif name == "mantle":
        ridge = .53*np.sin(tau*(8*u+.21*v)) + .61*np.sin(tau*2*v)
        value = 5.28 + ridge + .48*check + .84*(weave(11)==6) - 1.47*(weave(11)==5)
        value += .64*band(v,.42,.18) - 1.8*band(v,.08,.095)
        value -= 1.1*((weave(11)==0) & (y%3==0))
        value[y==h-5] = 6
        value[y==h-6] = 2.5
        value[(y==h-7) & (x%3==0)] = 7
    elif name == "locks":
        # Broken bars of reflected light interrupted by individual locks.
        strand = u*9 + .19*np.sin(tau*v + .32*np.cos(u*6*tau))
        shine = (v+.038*np.sin(tau*u*8)+.036*np.sin(tau*u*4))%1
        value = 4.29 + 1.26*np.sin(tau*strand) + .82*np.sin(tau*(strand*2+.27))
        value += .68*np.sin(3*tau*strand) + 2.2*band(shine,.435,.113)
        value += 1.03*band(shine,.415,.026) - .57*band(shine,.71,.108)
        value += .36*(x%2) + .98*band(shine,.79,.062)
    elif name == "sleeve":
        wave = tau*(u*6+.15*np.cos(tau*v))
        value = 5.15+.98*np.sin(wave)+.55*check+.44*np.sin(v*6*tau)
        value += .71*(weave(6)==0)-1.33*(weave(6)==1)
    elif name == "leather":
        # Soft rubbing, short scratches along the grain and saddle stitches.
        patch = (np.cos(6*tau*v)+np.sin(tau*(u*2+v*3))+.58*np.cos(tau*(u*5-v*8)))
        value = 4.8+.72*patch+.51*np.sin(tau*u*6)+.4*check
        value -= 1.26*((y==1)|(y==h//2+1))
        value += 1.58*((y%(h//2)==2)&(x%4<2))
        value += 1.3*((patch>1.07)&(y%3==0)&(x%5<3))
    elif name == "velvet":
        ribs = tau*(u*6+.05*np.sin(tau*v))
        value = 4.88 + np.sin(ribs) + .6*np.sin(3*ribs) + .5*check
        value += .57*(weave(4)==1) - .88*(weave(4)==2)
    elif name == "brass":
        # Interrupted highlights at opposing angles, a dark rolled edge.
        stripe = (x+2*y)%17
        value = 5 + 1.17*np.sin(tau*stripe/17)
        value += 1.55*(stripe<3) - 1.84*(stripe==12) + .75*(y%4==0)
    elif name == "cut":
        pane = (x-y)%17
        value = 4.9 + 1.8*(pane<5) - 1.61*(pane>12) + .67*(x%3==0)
        value += .88*(np.abs(x%9-4)+np.abs(y%9-4)<2)
    elif name == "wood":
        grain = x+np.round(1.2*np.sin(tau*(v*2+u)))
        value = 5.1+1.38*np.sin(4*tau*grain/17)+.56*check-.94*(grain%6==1)
    elif name == "silk":
        value = 5.25+.84*np.cos(tau*(u*3+v))+.41*check
        value += .7*(weave(4)==0)-1.13*(weave(4)==1)
    else:
        raise KeyError(name)
    return INK[np.clip(np.rint(value).astype(int), 0, len(INK)-1)]


def features(target, source):
    """Keep the supplied freckles, skin and lip strokes. Layer each iris under
    its own moving lid. The house renderer reads the middle two eye patches
    for glances and uses the little clean chin patch when drawing speech."""
    # Half size across, 5:2 down. Oversample the lip, which can be a fine line.
    target[:128,:256] = (source[:320].reshape(64,5,256,2,3)
                          .repeat(2,1).reshape(128,5,256,2,3).mean(axis=(1,3)))
    # Keep every corner of the original grin inside the replaceable patch
    # used by the animated mouth. Otherwise a wider grin survives at the sides.
    lip = target[88:128,92:164].copy()
    target[88:128,92:164] = 1
    target[88:128,101:155] = lip[:,np.round(np.linspace(0,71,54)).astype(int)]

    # Use the original eye colour. The dark rim and a single warm spot of
    # reflected sky keep a small iris legible even at the top of the tower.
    color = source[422,88]
    y, x = (np.mgrid[:128,:184]+.5) / 4
    y -= 15.8
    x -= 24
    iris = np.ones((*x.shape, 3), dtype=np.float32)
    def disk(cx, cy, rx, ry, rgb):
        iris[((x-cx)/rx)**2 + ((y-cy)/ry)**2 <= 1] = rgb
    disk(0, 0, 14.4, 15.25, color*.43)
    disk(0, -.1, 13.1, 14.2, color*.94)
    disk(0, 3.3, 11.6, 10, np.minimum(1, color*1.16 + .055))
    disk(0, -.2, 8.4, 10.5, (.057,.061,.113))
    disk(-7.9, -7.2, 4.4, 4.5, 1)
    disk(5.8, 7.5, 1.44, 1.44, (.95,.89,.72))
    lids = np.full_like(iris,(.988,.975,.942))
    curve = -14.1 + .015*x*x
    lids[y<curve+2.8] = (.822,.828,.875)
    lids[y<curve] = (.16,.09,.134)

    def down(a):
        return a.reshape(32,4,46,4,3).mean(axis=(1,3))
    for left, value in [(8,lids*iris), (58,lids), (108,iris), (202,lids[:,::-1]*iris)]:
        target[600:632,left:left+46] = down(value)
        if left in (8,202):
            target[632:,left-4:left+50] = (.188,.092,.131)


def swatches(key, image):
    assert tuple(image.size)==(512,640)
    storage = np.empty(512*640*4, dtype=np.float32)
    image.pixels.foreach_get(storage)
    source = storage.reshape(640,512,4)[::-1,:,:3]
    out = np.ones((640,512,3), dtype=np.float32)
    features(out,source)
    for name,(x,y,w,h) in ISLANDS.items():
        cell = 4 if name in ("coat","mantle","hat","sleeve") else 2
        cells = cloth(key,name,w//cell,h//cell)
        dyed = cells.repeat(cell,axis=1).repeat(cell,axis=0)
        out[y-2:y+h+2,x-2:x+w+2] = np.pad(dyed, ((2,2),(2,2),(0,0)), "edge")
    storage.reshape(640,512,4)[::-1,:,:3] = out
    image.pixels.foreach_set(storage)
    image.update()
    # Re-encode changed pixel data instead of keeping the unchanged packed PNG.
    target = Path(__file__).resolve().parents[1]/"textures"/image.name
    image.filepath_raw = str(target)
    image.file_format = 'PNG'
    image.save()
    raw = target.read_bytes()
    if image.packed_file:
        image.unpack(method='REMOVE')
    image.pack(data=raw,data_len=len(raw))


def sheet(x, y):
    return x/512, 1-y/640


def portrait(mesh, face, index):
    """Each eye has nineteen short cross-sections. Let the longest middle
    section touch the dark bottom row so Blinker has a clean closed lash."""
    coords = mesh.uv_layers.active.data
    for i in face.loop_indices:
        u, v = coords[i].uv
        x, y = u*512, (1-v)*640
        if index<198 and y<320:
            coords[i].uv = sheet(x*.5,y*.4)
        elif 218<=index<332:
            side = x>256
            col = 202 if side else 8
            a = (x-(280 if side else 24))/208
            b = (y-348)/124.4
            coords[i].uv = sheet(col+.5+a*45,600.5+min(33,max(0,b*33)))
        else:
            # Unpainted skin, including the bridge of the nose, ears and neck.
            coords[i].uv = sheet(255,67)


def rings(geo, start, count, cols):
    """Cumulative arc length prevents bunching at close-set piping rings."""
    p = np.array([tuple(v.co) for v in geo.vertices[start:start+count*cols]])
    p = p.reshape(count,cols,3)
    along = np.linalg.norm(p[1:] - p[:-1], axis=2).mean(axis=1)
    lengths = np.cumsum([0,*along])
    return (start,cols,1-lengths/lengths[-1])


def whole_garment(mesh, face, name, rows):
    x, y, w, h = ISLANDS[name]
    start, cols, path = rows
    angles = [(v-start)%cols for v in face.vertices]
    if max(angles)-min(angles)>1 and len(angles)>4:
        return False  # the small end cap
    coords = mesh.uv_layers.active.data
    for i in face.loop_indices:
        index = mesh.loops[i].vertex_index - start
        ring, a = divmod(index, cols)
        if a==0 and cols-1 in angles:
            a = cols
        coords[i].uv = sheet(x+.5+(w-1)*a/cols, y+.5+(h-1)*path[ring])
    return True


# Millimetres per painted square. Small carved details take finer strokes.
STEP = {"locks":13.8,"sleeve":13,"velvet":13.5,"leather":12,
        "silk":10,"brass":7.8,"cut":6.8,"wood":9.6}


def scrap(mesh, face, name, scale):
    """Project onto the broad face of the piece. Each triangle stays whole
    when it crosses the end of a swatch, including long straps and shafts."""
    coords = mesh.uv_layers.active.data
    axis = max(range(3), key=lambda a:abs(face.normal[a]))
    i, j = [(1,2),(0,2),(0,1)][axis]
    pts = [mesh.vertices[v].co*(1000/scale) for v in face.vertices]
    x, y, w, h = ISLANDS[name]

    def line(dim, room, reverse=False):
        step = STEP[name]
        values = [p[dim] for p in pts]
        low, high = min(values), max(values)
        # Select the copy of the repeating weave that contains the full face.
        # For a long piece, fit to the nearest full period on its long axis.
        period = (room//4-1)*step
        start = floor(low/period)*period
        if high-start>period*2:
            start = low
            step = (high-low)/(room*.5-2)
        line = [1 + (v-start)*2/step for v in values]
        return [room-t for t in line] if reverse else line
    for idx, u, v in zip(face.loop_indices,line(i,w),line(j,h,True)):
        coords[idx].uv = sheet(x+u,y+v)


def material(obj, face, index, crown, tags):
    """Distinguish the draft's pieces before replacing their tiny UV stamps."""
    mesh = obj.data
    n = obj.name
    if n=="regalia":
        return {"iron":"brass","cloth":"silk","hide":"leather","trim":"silk",
                "robe":"velvet","wood":"wood"}.get(tags[face.index],"cut")
    if n=="head":
        if index<614:
            return "face"
        if index<crown:
            # Metal ties in the braids and the archivist's glasses.
            mark = mesh.uv_layers.active.data[face.loop_start].uv.x
            return "locks" if mark*512<104 else "brass"
        if index<crown+360:
            return "hat"
        if index<crown+405:
            return "velvet"
    elif n=="body":
        if index<240:
            return "coat"
        if 724<=index<754:
            return "face"
        if 754<=index<786:
            return "leather"
        if 978<=index<1118:
            return "mantle"
        if 1118<=index<1174:
            return "velvet"
    elif n.startswith("arm_"):
        if index<90:
            return "sleeve"
        return "brass" if index>=len(mesh.vertices)-16 else "leather"
    elif n.startswith("leg_"):
        return "velvet" if index<36 else "leather" if index<136 else "brass"
    else:
        if n=="folio":
            if index<8: return "silk"
            if index<32 or 112<=index<120: return "leather"
        if index<32 or (n=="kiln" and 136<=index<152): return "wood"
        if n=="rosewood" and 136<=index<506: return "silk"
    r,g,b = mesh.color_attributes.active_color.data[face.loop_start].color_srgb[:3]
    if b>r*1.05 or g>r*1.1:
        return "cut"
    return "brass"


def dress(key, scale, crown, tags):
    swatches(key,bpy.data.images["wizard_"+key+".png"])
    for obj in bpy.context.scene.objects:
        if obj.type!='MESH': continue
        m=obj.data
        m.update()
        channel=m.color_attributes.active_color
        cut={}
        if obj.name=="head":
            cut["hat"]=rings(m,crown,18,20)
        elif obj.name=="body":
            cut["coat"]=rings(m,0,12,20)
            cut["mantle"]=rings(m,978,7,20)
        elif obj.name.startswith("arm_"):
            cut["sleeve"]=rings(m,0,9,10)
        for f in m.polygons:
            index=min(f.vertices)
            name=material(obj,f,index,crown,tags)
            if name=="face":
                portrait(m,f,index)
                continue
            if name in cut and whole_garment(m,f,name,cut[name]):
                pass
            else:
                scrap(m,f,name if name in STEP else "velvet",scale)
            # The model contains the pigment and hand-painted occlusion.
            # Account for the ink's median value without lifting skin or eyes.
            gain = 1.73 if name=="locks" else 1.27 if name in ("brass","cut") else 1.4
            if name=="leather":
                gain = 1.58
            for i in f.loop_indices:
                q=channel.data[i]
                # Preserve visible locks in the shadow cast by a wide brim.
                lift=.008 if name=="locks" and max(q.color_srgb[:3])<.39 else 0
                q.color=(*[min(1,v*gain+lift) for v in q.color[:3]],1)
        m.update()
