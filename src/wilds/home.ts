import * as T from "three";
import { Sculpture, type Point } from "../combat/sculpt.ts";
import type { World } from "../game/world.ts";
import { weatherState } from "../game/weather-state.ts";
import { dice } from "./land.ts";

// Asha's Antler House. Switchback leaves an old antler beside the arch when
// the last seal is lit. By morning it has taken root, with a door in it.
export const ASHA_HOME=new T.Vector3(-9.2,0,12.9);
const FACING=.42;
/** The sculpture is drawn at half size: a two metre door under a five metre roof. */
const SCALE=1.9;
const {sin,cos,PI}=Math;
const LAMPS=[0x79d743,0x49d8b1,0xf59342,0xd99af0,0xffd45a];

function build(){
  const g=new Sculpture(),j=g.body,rnd=dice(911);
  // a fieldstone footing, a woven round wall and a cap of leaves
  j.rings(0x9b8a76,[[-120,1330,1260],[90,1310,1240],[150,1230,1165]],"rock",12);
  j.rings(0xe5c48c,[[140,1090,1030],[620,1150,1085],[1180,1090,1030]],"wrap",12);
  j.rings(0x8a4f2c,[[1130,1165,1100],[1230,1190,1125],[1270,1120,1060]],"bark",12);
  j.rings(0x3f7d43,[[1190,1540,1455],[1290,1500,1420],[1820,960,905],[2220,470,440],[2400,150,140]],"leaf",12);
  const eaves:[number,number][]=[[1200,1530],[1290,1500],[1820,960],[2220,470],[2400,150]];
  const slope=(y:number)=>{
    const i=Math.max(1,eaves.findIndex(([h])=>h>=y)),[a,r]=eaves[i-1],[b,q]=eaves[i];
    return r+(q-r)*(y-a)/(b-a);
  };
  for(let row=0;row<13;row++)for(let k=0,n=42-row*3;k<n;k++){
    const a=(k+row*.5+rnd()*.3)/n*2*PI,y=1225+row*92,r=slope(y)+16;
    const c=[0x4f9b46,0x79b743,0x2f7a4c,0xa4c84c][Math.floor(rnd()*4)];
    j.tuft(c,[sin(a)*(r-95),y+110,cos(a)*(r-100)],[sin(a)*(r+62),y-78-45*rnd(),cos(a)*(r+36)],104,30,"leaf");
  }
  // posts between the wattle, each bound with the ribbons Wick used to tie
  for(let k=0;k<9;k++){
    const a=.36+k*(2*PI-.72)/8,x=sin(a),z=cos(a);
    j.rod(0x7a4226,[x*1120,110,z*1060],[x*1150,1190,z*1085],62,54,"bark",6);
    j.rod(k%2?0x12a99d:0xe06a3a,[x*1136,650,z*1072],[x*1140,720,z*1076],74,74,"wrap",6);
  }
  // the door, with a smaller one in it for a fox
  j.rings(0xb9a184,[[0,470,240,1190],[130,455,225,1185]],"rock",8);
  j.rod(0x6d3a22,[-370,130,1040],[-370,930,1080],66,60,"bark",6);
  j.rod(0x6d3a22,[370,130,1040],[370,930,1080],66,60,"bark",6);
  j.rod(0x6d3a22,[-380,920,1080],[0,1125,1105],66,70,"bark",6);
  j.rod(0x6d3a22,[380,920,1080],[0,1125,1105],66,70,"bark",6);
  for(let k=0;k<8;k++){
    const x=-280+k*80,top=1040-Math.abs(x)*.42;
    j.rod([0x12857f,0x149a90,0x0f7a78][k%3],[x,140,1050],[x,top,1078],43,43,"bark",4);
  }
  for(const y of [360,800])j.rod(0x4d2530,[-300,y,1108],[300,y,1108],22,22,"steel",4);
  j.oval(0x6d3a22,[0,235,1112],108,112,20,"bark",10);
  j.oval(0x4d2530,[0,232,1122],86,90,18,"plain",10);
  j.oval(0xffad27,[232,590,1130],20,23,20,"steel",7);
  // windows, a woodpile, pots
  const glass=j.joint("window",[0,0,0]);
  for(const a of [-.86,.86]){
    const x=sin(a),z=cos(a);
    j.rod(0x6d3a22,[x*1000,735,z*945],[x*1190,735,z*1125],218,205,"bark",12);
    glass.rod(0xffd98a,[x*1100,735,z*1040],[x*1202,735,z*1137],158,158,"plain",12);
    j.rod(0x6d3a22,[x*1212,580,z*1146],[x*1212,890,z*1146],15,15,"bark",4);
    j.rod(0x6d3a22,[x*1212-z*155,735,z*1146+x*155],[x*1212+z*155,735,z*1146-x*155],15,15,"bark",4);
  }
  for(let k=0;k<5;k++)j.rod(k%2?0x9a5a33:0x7f4527,[-1250+(k%3)*30,90+Math.floor(k/3)*150,420-(k%3)*150],[-1610+(k%3)*30,90+Math.floor(k/3)*150,300-(k%3)*150],76,76,"bark",7);
  for(const [x,z,c] of [[-560,1330,0xff975a],[590,1330,0xd77ad0],[760,1240,0xffd569]] as const){
    j.rings(0xb8613a,[[-10,58,58,z,x],[100,80,80,z,x],[114,69,69,z,x]],"steel",8);
    for(let k=0;k<9;k++){const a=k*PI/4.5;j.tuft(k%3?0x4f9b46:c,[x,100,z],[x+cos(a)*82,205+60*rnd(),z+sin(a)*82],31,14,"leaf");}
  }
  // the antler holds the whole roof up, one beam each side, with a lamp for each region
  const bone=0xcf8a3c,tip=0xffe0a0;
  const lamps=LAMPS.map((_,i)=>j.joint("lamp_"+i,[0,0,0]));
  let lamp=0;
  for(const s of [-1,1]){
    const beam:Point[]=[[s*1080,-60,-420],[s*1440,640,-470],[s*1560,1330,-300],[s*1330,1960,-120],[s*980,2470,40]];
    const w=[150,130,108,84,56];
    for(let i=1;i<beam.length;i++)j.rod(bone,beam[i-1],beam[i],w[i-1],w[i],"bark",7);
    j.tuft(tip,beam[4],[s*730,2860,150],56,48,"bark");
    const tines:[number,Point][]=[[1,[s*1960,1090,-250]],[2,[s*1990,1860,-120]],[3,[s*1740,2470,60]],[3,[s*860,2230,420]]];
    for(const [i,end] of tines){
      j.rod(bone,beam[i],end,w[i]*.72,w[i]*.36,"bark",6);
      j.oval(tip,end,w[i]*.4,w[i]*.46,w[i]*.4,"bark",6);
      for(let k=0;k<3;k++)j.tuft(k%2?0x79b743:0x3f8f4b,end,[end[0]+(rnd()-.5)*240,end[1]+60+100*rnd(),end[2]+(rnd()-.5)*240],46,20,"leaf");
    }
    for(const [,end] of tines.slice(0,s<0?3:2)){
      const [x,y,z]=end,i=lamp++;
      j.rod(0x4d2530,[x,y,z],[x,y-190,z],8,8,"plain",4);
      j.oval(0xf0b040,[x,y-200,z],38,21,38,"steel",7);
      lamps[i].oval(LAMPS[i],[x,y-272,z],62,74,62,"plain",9);
    }
  }
  g.finish();
  for(const o of [glass,...lamps]){
    o.material=new T.MeshStandardMaterial({vertexColors:true,emissive:new T.Color(0xffb650),emissiveIntensity:0,roughness:.5});
    o.castShadow=false;
  }
  return {g,lit:[glass,...lamps]};
}

const beside=(x:number,z:number)=>new T.Vector3(x,0,z).applyAxisAngle(new T.Vector3(0,1,0),FACING).add(ASHA_HOME);
/** Where Asha stands by day: next to her own front door. */
export const DOORSIDE={pos:beside(1.9,2.3),rot:FACING};
/** She turns in when the village does. */
export const asleep=()=>weatherState.timeOfDay>=.875||weatherState.timeOfDay<.25;

/** Raise it once, wherever the lights are lit from. No seeded scenery moves. */
export function ashaHome(world:World){
  const {g,lit}=build();
  g.position.copy(ASHA_HOME);
  g.rotation.y=FACING;
  g.scale.setScalar(SCALE);
  world.addProp(g,2.45,2.6);
  world.onFrame(()=>{
    if(world.indoors)return;
    const night=Math.abs(.5-weatherState.timeOfDay)>.235;
    for(const o of lit)o.material.emissiveIntensity=night?1.25:.18;
  });
  world.addSpot({id:"asha-home",pos:beside(0,2.95),radius:.6,height:2.3,
    label:()=>asleep()?"Knock at the Antler House":null,use:()=>knock?.()});
}
let knock:(()=>void)|undefined;
export const onKnock=(f:()=>void)=>{knock=f;};
