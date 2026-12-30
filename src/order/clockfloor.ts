import * as T from "three";
import { Sculpture, type Joint, type Point } from "../combat/sculpt.ts";

const {sin,cos,PI}=Math;
const brass=0xd1933d,light=0xffcb5a,slate=0x30425a;
const tau=2*PI;
function dial(j:Joint,x:number,z:number,size:number){
  const polar=(r:number,a:number,h=193):Point=>[x+r*sin(a),h,z+r*cos(a)];
  j.rings(0xa99075,[[2,size,size,z,x],[164,size,size,z,x],[180,size-38,size-38,z,x]],"rock",24);
  j.rings(slate,[[180,size-169,size-169,z,x],[185,size-169,size-169,z,x]],"rock",24);
  const radius=size-236;
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    j.rod(brass,polar(radius,a),polar(radius,a+tau/24),20,20,"steel",4);
    j.rod(i%3?brass:light,polar(radius*.97,a),polar(radius*(i%3?.90:.82),a),i%3?11:21,9,"steel",4);
    if(i%3===0){
      j.tuft(0x25878c,polar(radius*.13,a),polar(radius*.78,a),size*.12,10,"steel");
      j.rod(light,polar(radius*.2,a,207),polar(radius*.78,a,207),11,2,"steel",4);
      j.oval(light,polar(radius*.62,a+tau/16),size*.045,26,size*.045,"steel",6);
    }
  }
  j.rings(light,[[186,size*.188,size*.188,z,x],[214,size*.188,size*.188,z,x]],"steel",12);
  j.rings(0x239384,[[214,size*.147,size*.147,z,x],[229,size*.147,size*.147,z,x]],"steel",12);
  j.oval(0x6bd4c0,[x,234,z],size*.089,26,size*.089,"steel",8);
}

/** When the camera is north of the spire the cut plane passes through
 * the tiled floor, complete with the two winding wheels in the turrets. */
export function floorPlan(){
  const g=new Sculpture();
  dial(g.body,0,0,3820);
  dial(g.body,-5930,-450,1550);
  const east=g.body.joint("upper-wheel",[0,0,0]);
  dial(east,3470,-1730,1630);
  east.position.y=.085;
  return g.finish();
}

export function section(root:T.Object3D){
  const eaves=new T.Uniform(40);
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    for(const m of [o.material].flat() as T.Material[]){
      if(m.userData.spire)continue;
      m.userData.spire=true;
      const before=m.onBeforeCompile;
      m.onBeforeCompile=(shader,r)=>{
        before.call(m,shader,r);
        shader.uniforms.spireCeiling=eaves;
        shader.fragmentShader="uniform float spireCeiling;\n"+shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
           vec3 spirePoint=cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition;
           if(spirePoint.y>spireCeiling)discard;`);
      };
    }
  });
  return eaves;
}
