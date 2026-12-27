"""Low-resolution game meshes assembled from polygon sections and painted UV islands."""
from pathlib import Path
from math import sin,cos,tau,radians
import bpy
from mathutils import Vector,Euler
from mathutils.bvhtree import BVHTree
from weave import uv, sheet, color
from valley_rig import bind

ART=Path(__file__).resolve().parents[1]
V=Vector
GOLD="f4b340"
CREAM="ffefc1"
BOOT="6f3522"
STEEL="a4b7be"

def tr(center,rotation=(0,0,0)):
    q=Euler([radians(a) for a in rotation]).to_matrix()
    return lambda p:V(center)+q@V(p)


class Mesh:
    def __init__(self,name,pivot=(0,0,0),parent=None):
        self.name,self.pivot,self.parent=name,V(pivot),parent
        self.verts,self.polys,self.tiles,self.inks,self.coords=[],[],[],[],[]
        self.weld={}
    def vertex(self,v):
        self.verts.append(V(v))
        return len(self.verts)-1
    def polygon(self,idx,ink,tile="plain",coords=None):
        if coords is None:
            coords=[(.5+.49*sin(tau*i/len(idx)),.5-.49*cos(tau*i/len(idx))) for i in range(len(idx))]
        self.polys.append(tuple(idx))
        self.tiles.append(tile)
        self.inks.append(ink)
        self.coords.extend(uv(tile,*p) for p in coords)
    def patch(self,points,ink,tile="plain",coords=None):
        self.polygon([self.vertex(p) for p in points],ink,tile,coords)
    def rings(self,rows,ink,tile="plain",*,close=True,project=None):
        # Each row starts at the front. Shared positions, separate UV corners.
        n=len(rows[0])
        ids=[[self.vertex(v) for v in row] for row in rows]
        for j,(lo,hi) in enumerate(zip(ids,ids[1:])):
            for i in range(n):
                ii=(i+1)%n
                face=(lo[i],lo[ii],hi[ii],hi[i])
                a,b=i/n,(i+1)/n
                l,r=j/(len(ids)-1),(j+1)/(len(ids)-1)
                coords=[(a,l),(b,l),(b,r),(a,r)]
                if project: coords=[project(self.verts[k]) for k in face]
                self.polygon(face,ink(i,j) if callable(ink) else ink,tile,coords)
        if close:
            self.polygon(ids[0][::-1],ink(0,0) if callable(ink) else ink,tile)
            self.polygon(ids[-1],ink(0,len(ids)-2) if callable(ink) else ink,tile)
        return ids
    def lathe(self,profile,ink,tile="cloth",n=8,T=V,phase=0):
        rows=[]
        for z,w,b,*off in profile:
            x,y=off or (0,0)
            rows.append([T((x+w*sin(tau*(i+phase)/n),y-b*cos(tau*(i+phase)/n),z)) for i in range(n)])
        return self.rings(rows,ink,tile)
    def tube(self,points,ink,tile="plain",n=6,axis=(0,-1,0),T=V):
        path=[V(p[:3]) for p in points]
        rows=[]
        a=V(axis)
        for i,p in enumerate(path):
            t=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
            if abs(a.dot(t))>.985:a=t.orthogonal()
            b=t.cross(a).normalized()
            a=b.cross(t)
            r=points[i][3]
            w=points[i][-1]
            rows.append([T(p+a*(r*cos(tau*j/n))+b*(w*sin(tau*j/n))) for j in range(n)])
        return self.rings(rows,ink,tile)
    def block(self,pos,r,ink,tile="hide",rotation=(0,0,0),T=V):
        f=tr(pos,rotation)
        a,b,c=r
        self.rings([[T(f((s*a,t*b,z))) for s,t in [(-1,-1),(1,-1),(1,1),(-1,1)]] for z in (-c,c)],ink,tile)
    def gem(self,p,r,ink,tile="plain",n=6,T=V):
        x,y,z=r
        self.lathe([(-z,.24*x,.24*y),(-z*.17,x,y),(.43*z,.87*x,.87*y),(z,x*.27,y*.27)],
                   ink,tile,n,T=lambda pt:T(V(pt)+V(p)))
    def coin(self,pos,r,ink=GOLD,T=V):
        f=tr(pos,(90,0,0))
        self.lathe([(-r*.25,r,r),(0,r,r),(r*.19,r*.83,r*.83)],ink,"iron",8,lambda v:T(f(v)))
    def band(self,z,w,b,depth,c,tile="trim",n=10,T=V):
        self.lathe([(z-depth/2,w,b),(z+depth/2,w,b)],c,tile,n,T)
    def build(self,materials):
        data=bpy.data.meshes.new(self.name)
        data.from_pydata([(p-self.pivot)*.001 for p in self.verts],[],self.polys)
        data.update()
        obj=bpy.data.objects.new(self.name,data)
        bpy.context.collection.objects.link(obj)
        obj.location=self.pivot*.001
        self.obj=obj
        slots=[]
        uvs=data.uv_layers.new(name="Paint")
        uvs.data.foreach_set("uv",[a for pair in self.coords for a in pair])
        for f,tile in zip(data.polygons,self.tiles):
            key="eye_dark" if tile=="eye" else "Atlas"
            if key not in slots:
                data.materials.append(materials[key])
                slots.append(key)
            f.material_index=slots.index(key)
            f.use_smooth=tile in ("face","eye","hair","cloth","robe","scale") and len(f.vertices)<=4
        if self.weld:
            data.normals_split_custom_set_from_vertices([self.weld.get(i,(0,0,0)) for i in range(len(data.vertices))])
    def light(self,tree):
        data=self.obj.data
        attr=data.color_attributes.new(name="COLOR_0",type="BYTE_COLOR",domain="CORNER")
        occlusion=[]
        for i,v in enumerate(data.vertices):
            n=self.weld.get(i,v.normal)
            point=self.verts[i]+n*1.2
            q=n.to_track_quat('Z','Y')
            shadow=0
            for k in range(10):
                h=(k+.7)/11
                r=(1-h*h)**.5
                axis=V((r*cos(k*2.4),r*sin(k*2.4),h))
                dist=tree.ray_cast(point,q@axis,80)[3]
                if dist is not None: shadow+=(1-dist/80)*.045
            occlusion.append(1-shadow)
        values=[]
        for f,ink,tile in zip(self.polys,self.inks,self.tiles):
            rgb=[(c/255)**2.2 for c in color(ink)]
            for i in f:
                s=1 if tile=="eye" else occlusion[i]
                if getattr(self,"even",None): s=self.even(ink,self.verts[i],s)
                values.extend((rgb[0]*s,rgb[1]*s**1.2,rgb[2]*s,1))
        attr.data.foreach_set("color",values)
        data.color_attributes.active_color=attr


def material(name,image):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.use_backface_culling=False
    tree=m.node_tree
    tex=tree.nodes.new("ShaderNodeTexImage")
    tex.image=image
    tex.interpolation="Closest"
    tex.location=(-660,210)
    col=tree.nodes.new("ShaderNodeVertexColor")
    col.layer_name="COLOR_0"
    col.location=(-660,-140)
    mul=tree.nodes.new("ShaderNodeMixRGB")
    mul.blend_type="MULTIPLY"
    mul.inputs[0].default_value=1
    mul.location=(-230,120)
    bsdf=next(n for n in tree.nodes if n.type=="BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value=.98
    bsdf.inputs["Specular IOR Level"].default_value=.12
    tree.links.new(tex.outputs[0],mul.inputs[1])
    tree.links.new(col.outputs[0],mul.inputs[2])
    tree.links.new(mul.outputs[0],bsdf.inputs["Base Color"])
    return m


def assemble(d,parts,rigged):
    image=parts[0].paint() if hasattr(parts[0],'paint') else sheet(d)
    materials={k:material(k,image) for k in ("Atlas","eye_dark")}
    verts,faces=[],[]
    for p in parts:
        p.build(materials)
        n=len(verts)
        faces.extend(tuple(i+n for i in f) for f,t in zip(p.polys,p.tiles) if t!="eye")
        verts.extend(p.verts)
    tree=BVHTree.FromPolygons(verts,faces)
    for p in parts: p.light(tree)
    if rigged:bind(d.id,parts)
    print(d.id,len(verts),"verts",sum(len(f)-2 for p in parts for f in p.polys),"triangles",flush=True)


def export(d,parts):
    if not bpy.app.background: raise RuntimeError("Use Blender background mode for cast generation")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assemble(d,parts,True)
    bpy.ops.export_scene.gltf(filepath=str(ART.parent/"public"/"models"/(d.id+".glb")),
                              export_format="GLB",export_vertex_color="ACTIVE",export_yup=True,
                              export_animations=False,export_skins=True)
    bpy.context.preferences.filepaths.save_version=0
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=="VIEW_3D":
                space=area.spaces.active
                space.shading.type="MATERIAL"
                space.overlay.show_overlays=False
                h=max(v.z for p in parts for v in p.verts)*.001
                space.region_3d.view_location=(0,0,h*.49)
                space.region_3d.view_distance=h*1.6
                space.region_3d.view_rotation=V((-.27,1,-.15)).to_track_quat('-Z','Y')
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/"blend"/(d.id+".blend")),compress=True)
