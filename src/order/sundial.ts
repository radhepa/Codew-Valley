import * as T from "three";
import { Sculpture, type Point } from "../combat/sculpt.ts";
import { weatherState } from "../game/weather-state.ts";
import { store } from "../state.ts";
import { COUNCIL } from "./council.ts";
import { restoredDrop, type Ledger } from "./progress.ts";

const {sin,cos,PI}=Math;
const tau=PI*2;
const bronze=0x8e5530,gilt=0xf2b34b,cream=0xffda82,slate=0x354554;
const ray=(a:number,r:number,y:number):Point=>[sin(a)*r,y,-cos(a)*r];

/** An inlay at the foot of the outside stair. Its seven empty settings
 * fill one by one. The two hands only come to life after the last memory. */
export function skyClock(){
  const g=new Sculpture(),j=g.body;
  const band=(r:number,w:number,h:number,c:number,n=56)=>{
    for(let i=0;i<n;i++)j.rod(c,ray(i*tau/n,r,h),ray((i+1)*tau/n,r,h),w,w,"steel",6);
  };
  // Outer curb, two courses of stone, and a narrow strip of green tile.
  j.rings(0x674739,[[-59,2514,2514],[13,2498,2498]],"rock",42);
  const stone=[0xbb926c,0xc69768,0xc79877,0xcaa580,0xcfaa7c,0xb88d68];
  for(const [r,R,n,h] of [[2109,2490,42,27],[1400,2098,28,24],[979,1400,21,23]]){
    for(let i=0;i<n;i++){
      const a=(i-.5)*tau/n+.003,b=(i+.5)*tau/n-.003;
      const panel=(y:number)=>[ray(a,r,y),ray(b,r,y),ray(b,R,y),ray(a,R,y)].map(p=>new T.Vector3(...p));
      const c=R===2098?(i%2?0x237773:0x216969):stone[(i+Math.floor(i/3))%6];
      j.loft(c,[panel(11),panel(h)],"rock");
    }
  }
  band(1429,17,24,bronze);
  band(1464,12,24,gilt);
  band(2064,19,24,gilt);
  for(let i=0;i<28;i++){
    const a=i*tau/28;
    j.tuft(cream,ray(a,2120,28),ray(a,2350,28),47,9,"rock");
    if(i%4!==0){
      j.tuft(i%2?0xc09450:gilt,ray(a,1480,27),ray(a,1990,27),81,8,"steel");
      j.oval(cream,ray(a,1834,35),32,14,32,"steel",5);
    }
  }
  const gems=COUNCIL.map((teacher,i)=>{
    const [x,,z]=ray((i-3)*tau/7,1760,0);
    j.rings(bronze,[[22,301,301,z,x],[43,278,278,z,x]],"steel",10);
    j.rings(gilt,[[42,255,255,z,x],[55,236,236,z,x]],"steel",10);
    j.rings(slate,[[55,203,203,z,x],[57,203,203,z,x]],"rock",10);
    j.oval(0x5c7782,[x,55,z],115,17,115,"steel",7);
    const light=new T.MeshStandardMaterial({
      color:teacher.light,emissive:teacher.light,flatShading:true,roughness:.38,
    });
    const gem=new T.Mesh(new T.OctahedronGeometry(.173),light);
    gem.scale.set(1,.345,1.12);
    gem.position.set(x*.001,.074,z*.001);
    gem.visible=false;
    g.add(gem);
    return gem;
  });
  j.rings(0x896145,[[9,1095,1095],[27,1095,1095]],"rock",36);
  j.rings(slate,[[27,1039,1039],[28,1039,1039]],"rock",36);
  band(1049,26,26,gilt,36);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    j.rod(i%3===0?cream:gilt,ray(a,i%3?813:736,31),ray(a,968,31),i%3?21:42,17,"steel",5);
    j.tuft(i%3===0?0x318983:0x236065,ray(a,190,31),ray(a,674,31),94,7,"steel");
  }
  const hour=j.joint("sun-hand",[0,0,0]),minute=j.joint("moon-hand",[0,0,0]);
  hour.tuft(gilt,[0,47,165],[0,47,-677],89,14,"steel");
  minute.tuft(cream,[0,65,238],[0,65,-883],53,12,"steel");
  j.oval(bronze,[0,42,0],183,41,183,"steel",12);
  j.oval(gilt,[0,65,0],159,35,159,"steel",12);
  j.oval(0x5ac9a4,[0,82,0],98,32,98,"steel",9);
  let live=false,count=-1;
  const sync=()=>{
    const page=store.data.life.order as Ledger|undefined;
    live=!!page?.finale;
    if(count===(page?.wins.length??0))return;
    count=page?.wins.length??0;
    gems.forEach((gem,i)=>gem.visible=!!page&&restoredDrop(page,i));
  };
  store.on(sync);
  sync();
  g.finish();
  return {
    root:g,
    update(t:number,lamps:number){
      const time=live?weatherState.timeOfDay:5.75/24;
      hour.rotation.y=-time*tau*2;
      minute.rotation.y=-time*tau*24;
      for(const [i,gem] of gems.entries()){
        if(!gem.visible)continue;
        gem.material.emissiveIntensity=.235+lamps*.76+.093*cos(t*2+i);
      }
    }
  };
}
