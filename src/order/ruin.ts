import * as T from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { model } from "../game/models.ts";
import type { World } from "../game/world.ts";
import { section } from "./clockfloor.ts";

const LEAVES=4600;
/** The great tower and its two turrets: middle and radius, in the model's own metres. */
const DRUMS=[[0,0,3.9],[-5.93,-.47,1.6],[3.44,-1.72,1.8]];
/** Where the garden has got to, in metres from the tower's middle: model, x, z, size. */
const GARDEN:[string,number,number,number][]=[
  ["bush",-3.05,2.95,.95],["bush",3.35,2.6,.8],["bush",-5.6,1.5,1.05],["bush",5.2,-.9,.9],
  ["grass_tuft",-1.15,4.05,1.5],["grass_tuft",1.2,4.15,1.3],["grass_tuft",-1.7,5.2,1.2],
  ["grass_tuft",1.55,5.7,1.45],["grass_tuft",-.55,6.5,1.1],["grass_tuft",.7,7.6,1.3],
  ["grass_tuft",-1.9,7.5,1.5],["grass_tuft",2.05,8.1,1.1],["grass_tuft",-.35,8.9,1.35],
  ["grass_tuft",-2.35,3.6,1.6],["grass_tuft",2.4,3.7,1.6],["grass_tuft",.25,5.15,.95],
];

/** The years nobody lived here: ivy up the walls, planks over the door and weeds through the clock. */
export function overgrow(world:World,tower:T.Object3D) {
  let seed=7;
  const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  tower.updateMatrixWorld(true);
  const toLocal=tower.matrixWorld.clone().invert();
  const walls:{sampler:MeshSurfaceSampler;to:T.Matrix4;area:number}[]=[];
  tower.traverse(o=>{
    if(!(o instanceof T.Mesh) || !/wall|blocks|tile/.test(o.material.name))return;
    const to=toLocal.clone().multiply(o.matrixWorld);
    const sampler=Object.assign(new MeshSurfaceSampler(o),{randomFunction:rnd}).build();
    walls.push({sampler,to,area:sampler.distribution!.at(-1)!});
  });
  const total=walls.reduce((n,w)=>n+w.area,0);

  const ruin=new T.Group();
  ruin.position.copy(tower.position);
  ruin.scale.copy(tower.scale);
  const blade=new T.Shape([[0,0],[.42,.3],[.34,.68],[0,1],[-.34,.68],[-.42,.3]].map(([a,b])=>new T.Vector2(a,b)));
  const ivy=new T.InstancedMesh(new T.ShapeGeometry(blade),
    new T.MeshStandardMaterial({name:"ivy",roughness:.9,side:T.DoubleSide,flatShading:true}),LEAVES);
  const greens=["#3f6b34","#527d3a","#2f5a35","#6b8a42","#8a7a3c"].map(c=>new T.Color(c));
  const at=new T.Vector3(),n=new T.Vector3(),down=new T.Vector3(),side=new T.Vector3(),m=new T.Matrix4();
  let placed=0;
  for(let tries=0;tries<LEAVES*30 && placed<LEAVES && total;tries++){
    let pick=rnd()*total;
    const wall=walls.find(w=>(pick-=w.area)<=0)??walls[0];
    wall.sampler.sample(at,n);
    at.applyMatrix4(wall.to);
    n.transformDirection(wall.to);
    // It climbs in streams: how high depends on which side of the tower it started.
    const [cx,cz,r]=DRUMS.reduce((a,b)=>Math.hypot(at.x-a[0],at.z-a[1])-a[2]<Math.hypot(at.x-b[0],at.z-b[1])-b[2]?a:b);
    const u=at.x-cx,v=at.z-cz,d=Math.hypot(u,v);
    // Only the faces you can see from outside: not the backs of the stones, nor the rooms.
    if(d<r-.75 || (n.x*u+n.z*v)/d<.3 && n.y<.5)continue;
    const a=Math.atan2(u,v);
    const stream=Math.sin(9*a+.8*Math.sin(at.y*1.3))+.7*Math.sin(17*a+at.y*.6);
    const top=5.2+3*Math.sin(3*a+1)+2.2*Math.sin(7*a+.4);
    if(stream<.05-.6*Math.max(0,1.6-at.y))continue;
    if(at.y<.05 || at.y>top || n.y<-.35 || (Math.abs(at.x)<.95 && at.z>2.5 && at.y<2.9 && rnd()<.9))continue;
    down.set((rnd()-.5)*.9,-1,(rnd()-.5)*.9).addScaledVector(n,.35);
    side.crossVectors(down,n).normalize();
    down.crossVectors(n,side).normalize();
    const size=.24+.22*rnd();
    m.makeBasis(side,down,n).scale(new T.Vector3(size,size,size)).setPosition(at.addScaledVector(n,.03+.05*rnd()));
    ivy.setMatrixAt(placed,m);
    ivy.setColorAt(placed++,greens[Math.floor(rnd()*rnd()*greens.length)]);
  }
  ivy.count=placed;
  ivy.castShadow=ivy.receiveShadow=true;
  ruin.add(ivy);

  const hit=new T.Raycaster(tower.localToWorld(new T.Vector3(0,1.4,8)),new T.Vector3(0,0,-1)).intersectObject(tower,true)[0];
  if(hit){
    const face=tower.worldToLocal(hit.point.clone()).z;
    const wood=new T.MeshStandardMaterial({name:"planks",color:"#5d4636",roughness:1});
    for(const [y,tilt,w] of [[.72,.09,1.75],[1.35,-.13,1.9],[1.98,.06,1.7]]){
      const plank=new T.Mesh(new T.BoxGeometry(w,.25,.07),wood);
      plank.position.set(0,y,face+.11);
      plank.rotation.z=tilt;
      plank.castShadow=plank.receiveShadow=true;
      ruin.add(plank);
    }
  }
  const height=section(ruin);
  world.addProp(ruin);

  const garden=new T.Group();
  garden.position.copy(tower.position);
  void Promise.all(GARDEN.map(async([name,u,v,size],i)=>{
    const plant=await model(name,i+1);
    plant.position.set(u,0,v);
    plant.rotation.y=i*2.4;
    plant.scale.multiplyScalar(size);
    garden.add(plant);
  })).then(()=>world.addProp(garden)).catch(e=>console.warn("Could not grow the tower's garden",e));

  return {height,show(on:boolean){ruin.visible=garden.visible=on;}};
}
