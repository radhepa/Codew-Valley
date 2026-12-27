"""Build Codew Valley scenery in background Blender, preserving staged construction.

Without --source, read art/blend. Newly drawn nature models use no input file.
A painted file can be reopened and exported without applying the art pass twice.
"""
import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from valley_scenery import wilderness,fixtures,architecture,inn_details
from valley_finish import finishing_work
from world_paint import WORLD,ART

BUILDINGS="tavern mill dock market bakery forge library apothecary townhall clocktower guildhall observatory".split()
NATURE="tree_oak tree_pine tree_stump rock_large rock_small bush flowers grass_tuft rune_stone signpost fence lantern_post log_pile stone_pile".split()
DETAILS="axe pickaxe fishing_rod fishing_bits fishing_catch cook_dishes cook_hearth cook_knife cook_pan cook_peel cook_spoon review_kit squirrel".split()
COLORS=dict(
    shutter_rail="206743",pip_scale="75c947",pip_spot="e5de6a",
    wood="ae6031",wood_light="e89a4a",wood_mid="8d4528",wood_dark="542327",bough="9b5830",
    endgrain="e9b06a",stone="ada9a0",stone_light="e2d5b5",stone_mid="9792a0",stone_warm="cba578",
    stone_dark="665869",crag_grey="9995a5",crag_light="c0bcae",slate_base="675e78",quartz="e4dbd3",
    rune="537483",carving="162638",glow_rune="5afcd3",gemstone="2ab6b0",copper_ore="db8542",
    oak_shade="316533",oak_moss="599637",oak="73af33",oak_bright="98cb3d",
    fir="30854c",fir_deep="215239",fir_sun="5da249",grass="78b831",grass_dark="44812d",
    grass_light="addd4f",leaf_deep="327032",lichen="8bb642",moss="508233",moss_light="95bc39",
    petal_pink="f4596e",petal_white="fff4c9",petal_yellow="ffb31a",bluebell="8574ff",
    dirt="d2a170",soil="95552b",soil_dark="643525",wheat="e29a24",wheat_light="ffdd62",
    wheat_dark="bb7326",straw="efbb52",shutter="206b89",door="198272",plaster="ffe2a4",
    plaster_shade="e3b474",roof="d64329",roof_mid="ac3021",roof_dark="76232b",slate="2f5e91",
    slate_light="4e93ae",slate_dark="25355b",shingle="855535",shingle_light="c07f44",
    shingle_dark="663728",glass="54a6b8",cloth="d92a28",wine="a21e3a",silk="ffe794",
    cobalt="254b93",jade="0c826b",iris="6c3686",vermillion="cb321d",ink="291927",
    bronze="c8752f",brass="e6a539",patina="1b796e",gold="ffc34b",iron="47405a",
    glow="ffb126",apple="e7351d",white="fff4d5",canvas="ffe5a5",rope="c68340",
    verdigris="1e9881",verdigris_dark="1c5e5b",banner="933c8d",reed="e19831",reed_dark="ad5321",
    brick="c4532d",brick_light="ed7c3c",brick_dark="92352d",water="52b6b0",straw_dark="b4823a",
    guild_blue="184e9a",teal="13888c",sage_paint="20936e",sack="e8bd75",plum="9c3f87"
)
# Different roof glaze and shop colours carry the palette of the proprietor.
DISTRICT={
 'tree_oak':dict(oak_shade="34643b",oak_moss="447c30",oak="659a31",oak_bright="89bc37"),
 'tavern':dict(door="147861",cloth="b72030",glass="62a8b2"),
 'townhall':dict(roof="65509c",roof_mid="4d408d",roof_dark="31265a",door="44348e"),
 'forge':dict(roof="485373",roof_dark="252339",roof_mid="313956",plaster="d59b6b",door="a53b23"),
 'mill':dict(shingle="327790",shingle_light="539aac",shingle_dark="233e6a",door="b2332b"),
 'guildhall':dict(shingle="3e7355",shingle_light="699348",shingle_dark="234436",roof="8b2b23"),
 'bakery':dict(roof="da6024",roof_mid="b54626",roof_dark="903323",door="245391"),
 'apothecary':dict(slate="188977",slate_dark="215359",slate_light="42a888",plaster="f8cba2"),
 'clocktower':dict(slate="227785",slate_dark="1d414d",slate_light="54a684"),
 'market':dict(shingle="ba386a",shingle_dark="782854",shingle_light="ea6a64")
}
METER={'grain':1.4,'bark':1.52,'crag':1.75,'earth':3.12,'glass':1.16,'blocks':2.5,'tile':2.17,
       'leaf':1.83,'canopy':2.45,'needles':1.72,'wall':2.3,'metal':.78,'weave':1.2,'wash':1.15,'rings':.8}


def style(c):
    if c.startswith('glow') or c in ('soup','review_chalk','farm_soil','farm_clod','farm_soil_dark'):return c
    if c=='shutter_rail':return 'grain'
    if c in ('bough','bark','bark_light'):return 'bark'
    if c=='endgrain':return 'rings'
    if c=='glass':return 'glass'
    if c.startswith(('slate_base','quartz','crag','rune','copper_ore')):return 'crag'
    if c.startswith(('shingle','roof','slate','verdigris','patina')):return 'tile'
    if c.startswith(('wood','ash','plank','reed','driftwood','walnut','board','cane','straw')) or c=='door' or c=='shutter':return 'grain'
    if c.startswith(('stone','brick')):return 'blocks'
    if c.startswith(('oak','lichen','moss','leaf','grass')):return 'leaf'
    if c.startswith('fir'):return 'needles'
    if c.startswith(('cloth','canvas','sack','banner','leather','guild','tunic','silk')) or c in ['jade','wine','cobalt','iris','vermillion']:return 'weave'
    if c.startswith(('iron','brass','gold','steel','nickel','bronze','tool_brass','copper')):return 'metal'
    if c.startswith(('plaster','flour')):return 'wall'
    if c.startswith(('soil','dirt','sand','coal')):return 'earth'
    return 'wash'


def paint_material(key):
    name='Valley_'+key if key in METER else key
    existing=bpy.data.materials.get(name)
    if existing:
        if existing.get('valley_ink'):return existing
        existing.name='source_'+name
    mat=bpy.data.materials.new(name)
    mat['valley_ink']=True
    mat.use_nodes=True
    tree=mat.node_tree
    bsdf=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
    bsdf.inputs['Specular IOR Level'].default_value=.10
    bsdf.inputs['Roughness'].default_value=.94
    col=tree.nodes.new("ShaderNodeVertexColor")
    col.layer_name='Col'
    col.location=(-630,-104)
    if key.startswith('glow'):
        val=COLORS.get(key,'ff8427')
        bsdf.inputs['Emission Color'].default_value=(*(pow(x/255,2.2) for x in bytes.fromhex(val)),1)
        bsdf.inputs['Emission Strength'].default_value=1.25
    kind=key if key in METER else 'wash'
    tex=tree.nodes.new("ShaderNodeTexImage")
    tex.image=bpy.data.images.load(str(WORLD/(kind+'.png')),check_existing=True)
    if not tex.image.packed_file:tex.image.pack()
    tex.interpolation='Closest'
    tex.location=(-630,225)
    mul=tree.nodes.new("ShaderNodeMixRGB")
    mul.blend_type='MULTIPLY'
    mul.inputs[0].default_value=1
    tree.links.new(tex.outputs[0],mul.inputs[1])
    tree.links.new(col.outputs[0],mul.inputs[2])
    tree.links.new(mul.outputs[0],bsdf.inputs['Base Color'])
    mul.location=(-270,110)
    return mat


def simplify(obj,name):
    # Collapse fine subdivisions of hand tools, fish and small kitchen props.
    mesh=obj.data
    if name not in DETAILS or len(mesh.polygons)<170 or obj.name=='slate_face':return
    ratio=.17 if name in ('axe','pickaxe','fishing_catch','squirrel') else .34 if name in ('review_kit','cook_dishes') else .47
    mod=obj.modifiers.new('Carved facets','DECIMATE')
    mod.ratio=max(125/len(mesh.polygons),ratio)
    with bpy.context.temp_override(active_object=obj,object=obj):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def texture(obj,name,palette):
    if obj.data.users>1:obj.data=obj.data.copy()
    simplify(obj,name)
    mesh=obj.data
    count=len(mesh.loops)
    if not count:return
    layer=mesh.color_attributes.get('Col')
    baked=[1.]*(count*4)
    if layer and layer.domain=='CORNER':layer.data.foreach_get("color",baked)
    if not layer:layer=mesh.color_attributes.new(name="Col",type="BYTE_COLOR",domain="CORNER")
    mesh.color_attributes.active_color=layer
    painted=[]
    indices=[]
    coords=[]
    positions=[v.co[:] for v in mesh.vertices]
    attrs=[palette[m.name] for m in mesh.materials]
    keys=list(dict.fromkeys(a[0] for a in attrs))
    for f in mesh.polygons:
        key,rgb=attrs[f.material_index]
        indices.append(keys.index(key))
        # Project the broadest face. Keep wood grain running along each beam.
        normal=f.normal
        major=max(range(3),key=lambda i:abs(normal[i]))
        u,v=((1,2),(0,2),(0,1))[major]
        pts=[positions[i] for i in f.vertices]
        span=METER.get(key,1)
        if name in DETAILS:span*=.33
        if key in ('grain','bark','tile'):
            if max(p[u] for p in pts)-min(p[u] for p in pts)>max(p[v] for p in pts)-min(p[v] for p in pts):
                u,v=v,u
        if key=='rings':
            lo=[min(p[i] for p in pts) for i in range(3)]
            scale=[max(max(p[i] for p in pts)-lo[i],.001) for i in range(3)]
        f.use_smooth=(key in ('leaf','canopy','needles') or (name in DETAILS and f.use_smooth and len(pts)<5))
        for idx,p in zip(f.loop_indices,pts):
            if key=='rings':coords.extend(((p[u]-lo[u])/scale[u],(p[v]-lo[v])/scale[v]))
            else:coords.extend((p[u]/span,p[v]/span))
            shade=max(.2,min(1,baked[idx*4]))
            if key in ('leaf','needles'):shade*=.76+.23*min(1,max(0,p[2]+.4))
            if key=='canopy':shade*=.64+.36*min(1,max(0,p[2]+.53))
            if key=='bark':shade*=.62+.38*min(1,max(0,p[2]*1.5))
            if key=='crag' and name in NATURE:shade*=.65+.35*min(1,max(0,p[2]*2.4))
            if key=='glass':shade=1
            painted.extend((rgb[0]*shade,rgb[1]*shade,rgb[2]*shade,1))
    layer.data.foreach_set('color',painted)
    if obj.name!='slate_face' or not mesh.uv_layers:
        uv=mesh.uv_layers.active or mesh.uv_layers.new(name='UVMap')
        uv.data.foreach_set('uv',coords)
    mesh.materials.clear()
    for key in keys:mesh.materials.append(paint_material(key))
    mesh.polygons.foreach_set('material_index',indices)
    mesh.update()


def paint(name,objects):
    palette={}
    for obj in objects:
        if obj.type!='MESH':continue
        for mat in obj.data.materials:
            c=mat.name
            if c in palette:continue
            shade=DISTRICT.get(name,{}).get(c,COLORS.get(c))
            rgb=[pow(ch/255,2.2) for ch in bytes.fromhex(shade)] if shade else list(mat.diffuse_color[:3])
            key='canopy' if name=='tree_oak' and c.startswith('oak') else style(c)
            if key not in ('wall','glass') and not key.startswith('glow'):
                rgb=[min(1,a*1.48) for a in rgb]
            palette[c]=key,rgb
    # Preserve animated material names while consolidating decorative pigments.
    for c in list(palette):
        if palette[c][0] not in METER:
            bpy.data.materials[c].name='source_'+c
            palette['source_'+c]=palette[c]
    for obj in objects:
        if obj.type=='MESH':texture(obj,name,palette)


def build(name,source):
    if name in NATURE:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.scene.collection.children.link(bpy.data.collections.new("MODEL"))
        if name in ('signpost','fence','lantern_post','rune_stone'):fixtures(name)
        else:wilderness(name)
    else:
        bpy.ops.wm.open_mainfile(filepath=str(source/(name+'.blend')),load_ui=False)
    sc=bpy.context.scene
    if not sc.get('valley_world'):
        if name in BUILDINGS:architecture(name)
        paint(name,list(bpy.data.collections['MODEL'].all_objects))
        sc['valley_world']=1
    if name=='tavern' and not sc.get('inn_finished'):
        paint(name,inn_details())
        sc['inn_finished']=1
    if name in BUILDINGS and not sc.get('street_finished'):
        last=max((o for o in bpy.data.collections["MODEL"].objects
                  if o.type=='EMPTY' and o.name.startswith('stage_')), key=lambda o:o.name)
        paint(name,[finishing_work(name,last)])
        sc['street_finished']=1
    objects=list(bpy.data.collections['MODEL'].all_objects)
    if name in ('axe','pickaxe'):objects[0].location=(0,0,0)   # saved standing on the grass, but held at the origin
    for o in bpy.context.scene.objects:
        o.select_set(False)
        if o.name not in bpy.data.collections['MODEL'].all_objects:
            o.hide_render=True
            o.hide_set(True)
    for o in objects:
        o.hide_set(False)
        o.hide_render=False
        o.select_set(True)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=str(ART.parent/'public'/'models'/(name+'.glb')),
        export_format='GLB',use_selection=True,export_yup=True,export_vertex_color='ACTIVE',
        export_animations=False,export_cameras=False,export_lights=False,export_texcoords=True)
    bpy.context.preferences.filepaths.save_version=0
    for o in objects:o.select_set(False)
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/'blend'/(name+'.blend')),compress=True)
    print('Built',name,len(objects),flush=True)


if __name__=='__main__':
    if not bpy.app.background:raise RuntimeError('Use Blender in background mode')
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    source=ART/'blend'
    if args and args[0]=='--source':
        source=Path(args[1]).resolve()
        args=args[2:]
    for name in args or NATURE+BUILDINGS+DETAILS:
        build(name,source)
