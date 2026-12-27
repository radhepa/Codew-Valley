"""Bind the cast to deforming skeletons. Motion lives in src/game/rig.ts."""
from collections import defaultdict
from math import floor
import bpy
from mathutils import Matrix, Vector


def ramp(a,b,x):
    t = max(0,min(1,(x-a)/(b-a)))
    return round(t*t*(3-2*t)*64)/64


def between(a,b,t):
    return {a:1-t,b:t}


def stiff(part,size=120):
    """Small things on the costume (buckles, vials, pouches, studs) keep their shape: every vertex of one takes the weights of its
    centre. Pieces that touch move as one, as long as together they stay small. Returns {vertex: centre}; size is in millimetres."""
    home=list(range(len(part.verts)))
    def root(i):
        while home[i]!=i:
            home[i]=home[home[i]]
            i=home[i]
        return i
    for f in part.polys:
        for i in f[1:]: home[root(i)]=root(f[0])
    islands=defaultdict(list)
    for i in range(len(home)): islands[root(i)].append(i)
    def box(ids):
        cols=list(zip(*(part.verts[i] for i in ids)))
        return [min(c) for c in cols],[max(c) for c in cols]
    def small(lo,hi): return max(b-a for a,b in zip(lo,hi))<size
    groups=[]
    for ids in islands.values():
        lo,hi=box(ids)
        if not small(lo,hi): continue
        ids=list(ids)
        for g in groups[:]:
            both=[min(a,b) for a,b in zip(lo,g[1])],[max(a,b) for a,b in zip(hi,g[2])]
            if all(a<=d+1 and c<=b+1 for a,b,c,d in zip(lo,hi,g[1],g[2])) and small(*both):
                groups.remove(g)
                ids+=g[0]
                lo,hi=both
        groups.append((ids,lo,hi))
    return {i:Vector([(a+b)/2 for a,b in zip(lo,hi)]) for ids,lo,hi in groups for i in ids}


def biped(bone,parts):
    table={part.name:part for part in parts}
    hip = table["leg_l"].pivot.z
    neck = table["head"].pivot.z
    shoulder = table["arm_l"].pivot.z
    mid = hip+(shoulder-hip)*.44
    chest = hip+(shoulder-hip)*.78
    bone("hips",(0,0,hip),(0,0,mid),"root")
    bone("spine",(0,0,mid),(0,0,chest),"hips")
    bone("chest",(0,0,chest),(0,0,shoulder),"spine")
    bone("neck",(0,0,shoulder),(0,0,neck),"chest")
    bone("skull",(0,0,neck),(0,0,neck*1.42),"neck")
    scale=neck/960
    for side in ("l","r"):
        arm=table["arm_"+side]
        hem=table["body"].hem
        hx=table["leg_"+side].pivot.x
        bone("hem_"+side,(hx,-hip*.24,hem),(hx,-hip*.24,hem-80),"hips")
        bone("trail_"+side,(hx,hip*.24,hem),(hx,hip*.24,hem-80),"hips")
        palm=arm.palm
        elbow=arm.pivot.lerp(palm,.50)
        elbow.y-=palm.y*.5-7*scale
        wrist=elbow.lerp(palm,.71)
        bone("collar_"+side,(0,0,chest),arm.pivot,"chest")
        bone("upper_"+side,arm.pivot,elbow,"collar_"+side)
        bone("fore_"+side,elbow,wrist,"upper_"+side)
        bone("hand_"+side,wrist,palm,"fore_"+side)
        bone("grip_"+side,palm,palm+Vector((0,-45*scale,0)),"hand_"+side)
        thigh=table["leg_"+side].pivot
        ankle=Vector((thigh.x,0,hip*.21))
        knee=ankle.lerp(thigh,.5)
        toe=Vector((thigh.x,-84*scale,38*scale))
        bone("thigh_"+side,thigh,knee,"hips")
        bone("shin_"+side,knee,ankle,"thigh_"+side)
        bone("foot_"+side,ankle,toe,"shin_"+side)
        bone("toe_"+side,toe,toe+Vector((0,-46*scale,0)),"foot_"+side)

    centres=stiff(table["body"])

    def weights(p,i,v):
        if p.name=="body": v=centres.get(i,v)
        z=v.z
        s=p.name[-1]
        if p.name=="head":
            # Keep long hair, braids and the veil draped over the shoulders.
            return between("chest","skull",ramp(.885,1.08,z/neck))
        if p.name.startswith("leg_"):
            if z<hip*.21:
                return between("foot_"+s,"toe_"+s,ramp(62,113,-v.y/scale))
            if z<hip*.39:
                return between("foot_"+s,"shin_"+s,ramp(.21,.39,z/hip))
            return between("shin_"+s,"thigh_"+s,ramp(.49,.71,z/hip))
        if p.name.startswith("arm_"):
            u=(shoulder-z)/(shoulder-p.palm.z)
            if u<.26:
                return between("collar_"+s,"upper_"+s,.68+.32*ramp(-.18,.16,u))
            if u<.725:
                return between("upper_"+s,"fore_"+s,ramp(.34,.65,u))
            return between("fore_"+s,"hand_"+s,ramp(.725,.92,u))
        if p.parent and p.parent.name.startswith("arm_"):
            return {"hand_"+p.parent.name[-1]:1}
        # Drape across each knee. Use the same falloff for piping and fabric.
        if z<hip*1.14 and p.name=="body":
            weight=ramp(hip*1.14,p.hem+55,z)*ramp(0,.157,abs(v.y)/hip)
            left=.14+.72*ramp(-.155,.155,v.x/hip)
            edge="trail_" if v.y>0 else "hem_"
            if v.y>0 and i in getattr(p,"seat",()):   # the seat of trousers follows the thighs, not a skirt
                edge="thigh_"
                weight*=.5
            return {"hips":1-weight,edge+"l":weight*left,edge+"r":weight*(1-left)}
        if z<mid:
            return between("hips","spine",ramp(hip,mid,z))
        if z<shoulder:
            return between("spine","chest",ramp(mid,chest,z))
        return between("chest","neck",.35*ramp(shoulder,neck,z))
    return weights


def serpent(bone,parts):
    # Two chains grow out of the planted coil. A single parameter across section
    # boundaries gives each coincident pair of rim vertices identical weights.
    guide=parts[1].path
    def at(i): return Vector(guide[i][:3])
    bone("coil",at(72),at(80),"root")
    for j in range(1,7):
        bone("rise_%d"%j,at(72-12*(j-1)),at(72-12*j),"coil" if j==1 else "rise_%d"%(j-1))
    bone("skull",parts[0].pivot,(0,-27,580),"rise_6")
    bone("crest",(0,-27,580),(0,-10,651),"skull")
    for j in range(1,7):
        bone("curl_%d"%j,at(144+8*(j-1)),at(144+8*j),"coil" if j==1 else "curl_%d"%(j-1))
    def chain(prefix,u):
        k=min(5,max(0,floor(u)))
        return between("coil" if not k else prefix+str(k),prefix+str(k+1),min(1,max(0,u-k)))
    def weights(p,i,v):
        if p.name=="pip_head":
            return between("skull","crest",ramp(595,631,v.z))
        seg=int(p.name[-2:])-1
        if i<25*p.row_width:
            row=seg*24+i//p.row_width
        elif seg==0:
            return {"rise_5":1}
        elif seg==7: return {"curl_6":1}
        else:
            row=min(range(40,168),key=lambda j:(v-at(j)).length_squared)
        if row<=72: return chain("rise_",(72-row)/12+.5)
        if row>=144: return chain("curl_",(row-144)/8+.5)
        return {"coil":1}
    return weights


def bind(name,parts):
    data=bpy.data.armatures.new("Valley skeleton")
    rig=bpy.data.objects.new("ValleyRig",data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    data.display_type="OCTAHEDRAL"
    bpy.ops.object.mode_set(mode="EDIT")
    def bone(key,start,end,parent=None):
        b=data.edit_bones.new(key)
        b.head=Vector(start)*.001
        b.tail=Vector(end)*.001
        if parent: b.parent=data.edit_bones[parent]
    bone("root",(0,0,0),(0,0,80))
    weights=(serpent if name=="pip" else biped)(bone,parts)
    bpy.ops.object.mode_set(mode="OBJECT")
    for part in parts:
        o=part.obj
        # Bake offsets only. Mesh and bind matrices now share the same model space.
        o.parent=rig
        o.location=(0,0,0)
        o.data.transform(Matrix.Translation(part.pivot*.001))
        batches=defaultdict(list)
        for i,v in enumerate(part.verts):
            factors=weights(part,i,v)
            assert abs(sum(factors.values())-1)<.0001
            for joint,value in factors.items():
                if value>0: batches[joint,value].append(i)
        for (joint,value),indices in batches.items():
            assert joint in data.bones
            group=o.vertex_groups.get(joint) or o.vertex_groups.new(name=joint)
            group.add(indices,value,'REPLACE')
        o.modifiers.new("Skin","ARMATURE").object=rig
    rig.select_set(False)
    rig.hide_render=False
    bpy.context.view_layer.update()
    return rig
