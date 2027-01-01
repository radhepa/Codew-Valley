import * as T from "three";
import { Joint, Sculpture, type Point } from "../combat/sculpt.ts";
import { type Field } from "./model.ts";

const { sin, cos, PI } = Math;
const TAU = PI * 2;
export const TILE = 1.5;
const step = TILE * 1000;

export const SEASONS = [
  { lake:0x287f85, pool:0x43bcbc, foam:0xb9f9d9, moss:0x7eae42, verge:0x367451, field:0xbfdc6c, road:0xead28d, shade:0x1e5247, tree:0x4c962e, top:0x92c443, flower:0xfffaf1, air:0xb0e7b6, night:false },
  { lake:0x216a90, pool:0x36b7df, foam:0xc5fff5, moss:0x67b763, verge:0x278872, field:0xafe5a3, road:0xf5ddad, shade:0x11514c, tree:0x209576, top:0x85d573, flower:0xff975a, air:0xd4f3e0, night:false },
  { lake:0x2b7877, pool:0x60bcb0, foam:0xdffdd6, moss:0xb7943a, verge:0x967032, field:0xf5c755, road:0xffe6ab, shade:0x783639, tree:0xcf4727, top:0xff9731, flower:0xbb2d5b, air:0xffd89f, night:false },
  { lake:0x403d7b, pool:0x766bc2, foam:0xd8beff, moss:0x3e8774, verge:0x234c67, field:0x89ccad, road:0xbddcd4, shade:0x302557, tree:0x5d3e9f, top:0xb277cd, flower:0xff9bb0, air:0x585390, night:true },
  { lake:0x102e54, pool:0x356ba3, foam:0xb0edfe, moss:0x419992, verge:0x294c71, field:0x8dd5c0, road:0xbce4c5, shade:0x142945, tree:0x195968, top:0x35a698, flower:0xffd569, air:0x346091, night:true },
];
export type Season = (typeof SEASONS)[number];

const bark = 0x743d2a, warm = 0xc27533, honey = 0xffb92a, lemon = 0xffec93;
const bronze = 0xb36b28, charcoal = 0x473245, deep = 0x184b4b;

export function dice(seed: number) {
  let n = seed >>> 0;
  return () => ((n = (Math.imul(1664525,n)+1013904223) >>> 0) / 4294967296);
}
type Dice = ReturnType<typeof dice>;

/** A square course of stone with a clipped corner. Retain the same fabric
 * and baked edge shading as the village's creature and equipment meshes. */
function square(j: Joint,x: number,z: number,c:number,rows:[number,number,number][],surface:"rock"|"leaf"|"bark"|"plain"="rock") {
  j.loft(c,rows.map(([h,d,k])=>[
    [-d+k,-d],[-d,-d+k],[-d,d-k],[-d+k,d],[d-k,d],[d,d-k],[d,-d+k],[d-k,-d],
  ].map(([a,b]) => new T.Vector3(x+a,h,z+b))),surface);
}

function daisy(j:Joint,x:number,y:number,z:number,c:number,size:number) {
  j.rod(0x3d874a,[x,y-8,z],[x,y+size,z],7,4,"leaf",4);
  for (let k=0; k<5; k++) {
    const a=k*TAU/5+x;
    j.tuft(c,[x,y+size,z],[x+cos(a)*size*.53,y+size*1.15,z+sin(a)*size*.53],size*.24,size*.14,"leaf");
  }
  j.oval(0xffc442,[x,y+size+7,z],size*.18,size*.135,size*.18,"plain",5);
}

function fringe(j:Joint,x:number,y:number,z:number,s:Season,d:Dice,h:number) {
  for (let i=0;i<5;i++){
    const a=i*2.4+x;
    j.tuft(i%3===0 ? s.field : s.moss,[x,y-23,z],[x+cos(a)*h*.7,y+(.46+.65*d())*h,z+sin(a)*h*.7],h*.21,h*.1,"leaf");
  }
}

function island(j:Joint,x:number,z:number,s:Season,d:Dice,rock:boolean) {
  const v=d();
  square(j,x,z,0x815440,[[-900,575,120],[-435,699,102],[-310,710,100]]);
  square(j,x,z,0xb17951,[[-370,690,108],[-296,719,90],[-158,721,78]]);
  square(j,x,z,s.verge,[[-244,726,65],[-144,750,69],[-75,749,85]]);
  square(j,x,z,s.moss,[[-122,740,82],[-66,741,84],[-27,720,116]],"leaf");
  if (!rock) {
    square(j,x,z,s.field,[[-50,685,131],[-23,693,112],[-14,663,110]],"leaf");
    square(j,x,z,s.road,[[-25,605,100],[-11,611,107],[0,574,112]]);
    for(let k=0;k<8;k++){
      const a=d()*TAU, b=386+d()*100, r=14+d()*26;
      j.rings(k%4===0?0xfff0be:0xc19161,[[.7,r,r*.54,z+b*sin(a),x+b*cos(a)],[3,r,r*.54,z+b*sin(a),x+b*cos(a)]],"rock",5);
    }
  }
  for(let k=0;k<(rock?4:2);k++) {
    const side = (k%2 ? -1:1), ox=(.4+.6*d())*600*(k>1?-1:1), oz=(k>1?1:-1)*(620+d()*40);
    fringe(j,x+side*ox,-30,z+oz,s,d,86+78*d());
    if (d()<.4) daisy(j,x+side*(ox-80),-24,z+oz-22,s.flower,90+44*d());
  }
  if (rock) {
    for(let i=0;i<3;i++) {
      const offX=[-91,358,-364][i], offZ=[-70,190,356][i], r=[509,257,214][i];
      const k=i ? .57 : .9+.22*v;
      j.rings(i===1?0x7d747b:0x696270, [[-94,r*.88,r*.78,z+offZ,x+offX],
        [k*r*.46,r,r*.94,z+offZ,x+offX],[k*r*1.18,r*.7,r*.75,z+offZ-52,x+offX+57],
        [k*r*1.43,r*.35,r*.43,z+offZ-64,x+offX+55]],"rock",6);
      if (i===0) {
        j.oval(s.verge,[x-40,k*r*1.42,z-128],243,66,240,"leaf",7);
        fringe(j,x-97,k*r*1.43,z-170,s,d,146);
      }
    }
  }
}

function waterTile(j:Joint,x:number,z:number,s:Season,d:Dice) {
  // Four turquoise corners separate a jumpable gap from open water.
  square(j,x,z,s.pool,[[-444,651,88],[-372,701,116],[-367,682,105]],"plain");
  for(const k of [-1,1]) for(const l of [-1,1]){
    const p:Point=[x+k*592,-352,z+l*592];
    j.rod(s.foam,p,[x+k*447,-362,z+l*592],26,19,"plain",4);
    j.rod(s.foam,p,[x+k*592,-362,z+l*447],26,19,"plain",4);
  }
  for(let i=-1;i<=1;i++){
    const at=x+(d()-.5)*230, h=-350, b=z+i*163;
    j.rod(s.foam,[at-164,h,b],[at,h,b-42],11,25,"plain",4);
    j.rod(s.foam,[at,h,b-42],[at+164,h,b],25,11,"plain",4);
  }
}

function reeds(j:Joint, x:number,z:number,s:Season,d:Dice) {
  const y=-420;
  fringe(j,x,y,z,s,d,425);
  for(let i=0;i<2;i++){
    const a=x-55+109*i, b=z+d()*116, h=80+d()*317;
    j.rod(s.moss,[a,y,b],[a+37,h,b],18,9,"leaf",4);
    j.rod(0x9c4c32,[a+31,h-160,b],[a+36,h-18,b],35,27,"bark",6);
  }
}

function shoreline(j:Joint, x:number,z:number, s:Season,d:Dice, canGrow:boolean){
  const r=910+d()*1110;
  j.rings(s.shade,[[-1100,r,r,z,x],[-414,r,r*.89,z,x],[-138,r*.89,r*.77,z,x]],"rock",9);
  j.oval(s.verge,[x,-167,z],r*.91,282,r*.8,"leaf",9);
  for(let i=0;i<5;i++){
    const a=i*2.4+x, b=x+sin(a)*r*.69, l=z+cos(a)*r*.66;
    const u=170+d()*235;
    j.oval(i%2?s.moss:s.tree,[b,-28,l],u*1.45,u,u*1.3,"leaf",7);
    fringe(j,b,-200,l,s,d,u*1.3);
    if (i%2===0) daisy(j,b+u*.35,u*.71,l+u*.38,s.flower,120);
  }
  if (!canGrow) return;
  const tall=1780+2350*d();
  j.rod(bark,[x,-132,z],[x-47,tall*.77,z],253,110,"bark",7);
  for(let i=0;i<3;i++) {
    const a=i*TAU/3+x;
    j.rod(warm,[x,310,z],[x+sin(a)*470,-29,z+cos(a)*490],85,126,"bark",4);
    const px=x+cos(a)*tall*.19, pz=z+sin(a)*tall*.19;
    j.rod(bark,[x,tall*.32,z],[px,tall*(.57+i*.06),pz],103,60,"bark",5);
    j.oval(s.tree,[px,tall*(.68+i*.086),pz],tall*.32,tall*.276,tall*.3,"leaf",7);
    j.oval(s.top,[px,tall*(.76+i*.086),pz-50],tall*.296,tall*.238,tall*.28,"leaf",6);
  }
}

function orchard(j:Joint,s:Season,d:Dice,width:number,height:number) {
  // Open water is animated separately. Keep silhouettes off the teaching
  // grid even on a tall, narrow field viewed from a phone.
  const far=width+7800, back=height+5600;
  for(let i=-5200;i<far;i+=2280){
    shoreline(j,i,-3890-d()*1250,s,d,true);
    shoreline(j,i+1120,height+2650+d()*1140,s,d,false);
  }
  for(let i=-1940;i<back;i+=2710) {
    shoreline(j,-4640-d()*890,i,s,d,true);
    shoreline(j,width+3650+d()*990,i,s,d,i<height*.76);
  }
  for(let i=0;i<63;i++){
    const x=-4560+(width+8900)*d(), z=-3390+(height+6200)*d();
    if (x>-1330 && x<width+1330 && z>-1360 && z<height+1280) continue;
    if (i%3===2) {reeds(j,x,z,s,d); continue;}
    if (i%4===1) {
      j.oval(s.shade,[x,-427,z],320,170,275,"rock",7);
      continue;
    }
    const radius=125+d()*216;
    j.rings(s.tree,[[-441,radius,radius*.78,z,x],[-402,radius,radius*.78,z,x]],"leaf",7);
    if (i%3===0) daisy(j,x,-400,z,s.flower,168);
  }
}

/** In the village this arch is a full-size gateway. On a trail the same
 * carved branches frame a small target, with the centre left clear. */
export function arch(j:Joint,x=0,z=0) {
  for (const sign of [-1,1]) {
    const post=x+484*sign;
    j.rings(deep,[[0,181,162,z,post],[90,169,150,z,post],[245,128,109,z,post]],"rock",7);
    j.rod(honey,[post,130,z],[post,202,z],143,141,"steel",7);
    j.rod(warm,[post,185,z],[post,840,z],97,111,"bark");
    j.rod(honey,[post,193,z+60],[post,838,z+71],45,49,"steel",5);
    j.rod(deep,[post,716,z],[post,838,z],143,177,"steel",6);
    j.rod(honey,[post,844,z],[x+305*sign,1154,z],126,95,"steel");
    j.rod(honey,[x+326*sign,1123,z],[x,1263,z],95,87,"steel");
    j.rod(lemon,[post,861,z+86],[x+301*sign,1145,z+82],40,32,"steel");
    j.rod(lemon,[x+301*sign,1145,z+82],[x,1259,z+90],32,28,"steel");
    for (let n=0;n<3;n++){
      j.tuft(n===1?0x3a9472:deep,[post,698+n*55,z],[post+(223-n*46)*sign,830+n*153,z-61],75,49,"leaf");
    }
    j.oval(0x59f3d9,[post,777,z+123],54,68,42,"steel",5);
  }
  j.rings(bronze,[[1026,4,4,z,x],[1271,182,123,z,x],[1518,8,8,z,x]],"steel",4);
  j.rings(lemon,[[1109,5,4,z+86,x],[1270,121,88,z+86,x],[1458,3,4,z+86,x]],"steel",4);
  j.rings(0x47e4cf,[[1185,3,3,z+154,x],[1270,76,61,z+154,x],[1388,3,3,z+154,x]],"steel",4);
}

function signpost(j:Joint,x:number,z:number,side:number){
  const lead=x+side*115;
  j.rod(bark,[x,-17,z],[x,583,z],64,51,"bark",6);
  j.rod(honey,[x,523,z],[x,618,z],65,42,"steel",6);
  const blue=0x24568a;
  j.rod(blue,[lead-side*380,387,z],[lead+56*side,387,z],169,169,"rock",6);
  j.rod(blue,[lead+12*side,387,z],[lead+377*side,387,z],301,6,"rock",6);
  j.rod(lemon,[lead-346*side,385,z+104],[lead+119*side,385,z+104],77,74,"plain",5);
  j.rod(lemon,[lead+12*side,387,z+129],[lead+293*side,387,z+129],155,9,"plain",5);
}

function flower(j:Joint,lit:boolean){
  const stalk=0x168863;
  j.rod(stalk,[0,0,0],[0,365,0],49,40,"bark");
  for(let n=0;n<6;n++) {
    const a=n*TAU/6;
    j.tuft(n%2?stalk:0x6cbe36,[0,65,0],[375*cos(a),143+48*sin(3*a+.1),375*sin(a)],134,67,"leaf");
    const spread=lit?437:193;
    j.sweep(lit?(n%2?0xffaf24:0xffd349):(n%2?0xed245e:0xff6696),
      [0,232,0],[cos(a)*spread,lit?402:736,sin(a)*spread],
      [[0,73,63],[.44,146,143],[.75,127,85],[1,11,9]],"leaf",6);
  }
  j.oval(lit?0xfff8a8:0xffb599,[0,lit?441:641,0],127,131,127,"plain");
}

function key(j:Joint) {
  function p(a:number):Point {return [cos(a)*174,sin(a)*174+372,0];}
  for(let i=0;i<8;i++) j.rod(honey,p(i*TAU/8),p((i+1)*TAU/8),59,61,"steel",6);
  j.rod(bronze,[0,-216,0],[0,226,0],67,72,"steel");
  j.rod(lemon,[0,-203,48],[0,214,48],28,37,"steel");
  for (const y of [-143,-49]) j.rod(honey,[0,y,0],[133,y,0],46,43,"steel",4);
}

function lock(j:Joint){
  for(const l of [-1,1]) {
    const x=482*l;
    j.rod(charcoal,[x,0,0],[x,824,0],129,103,"bark");
    j.rod(honey,[x,797,0],[x,945,0],117,17,"steel");
  }
  for(let i=0;i<3;i++) j.rod(i===2?0x914435:0x73352f,[-490,217+i*198,0],[490,217+i*198,0],115,115,"bark",6);
  j.oval(honey,[0,466,107],272,265,119,"steel",8);
  j.oval(charcoal,[0,510,212],81,87,47,"rock",7);
  j.rod(charcoal,[0,331,214],[0,510,214],70,23,"rock",6);
}

export interface Trinket {
  at:number;
  type:string;
  solid:Joint;
  glow?:Joint;
}
/** Keep the distant banks when the player paints over one square. */
export function banks(width:number,height:number,s:Season){
  const g=new Sculpture();
  orchard(g.body,s,dice(width*1031+height*103+63),(width-1)*step,(height-1)*step);
  return g.finish();
}
export function carve(field: Field, s:Season){
  const height=field.rows.length, width=field.rows[0].length;
  const g=new Sculpture();
  const j=g.body;
  const items:Trinket[]=[];
  for(let z=0;z<height;z++) for(let x=0;x<width;x++){
    const d=dice(1743+x*1031+z*71);
    const type=field.rows[z][x];
    const X=x*step,Z=z*step;
    if (type==="~") {
      waterTile(j,X,Z,s,d);
      continue;
    }
    island(j,X,Z,s,d,type==="#");
    if (type==="H") arch(j,X,Z-376);
    if (type==="L"||type==="R") signpost(j,X,Z-262,type==="L"?-1:1);
    if (type==="*" || type==="D" || type==="k") {
      const at=z*width+x;
      const solid=j.joint(type+at,[0,0,0]);
      const trinket:Trinket={at,type,solid};
      if(type==="*") {
        flower(solid,false);
        trinket.glow=j.joint("bloom"+at,[0,0,0]);
        flower(trinket.glow,true);
        // Wick crosses the middle of the tile, whichever way he comes.
        trinket.glow.position.set(X/1000-.36,0,Z/1000+.32);
      } else if(type==="k") key(solid);
      else lock(solid);
      solid.position.set(X/1000,0,Z/1000);
      if(trinket.glow){
        solid.position.copy(trinket.glow.position);
        solid.scale.setScalar(.8);
      }
      items.push(trinket);
    }
  }
  return {group:g.finish(),items};
}

/** The moon pool on the far side of the final arch. */
export function clearing(){
  const s=SEASONS[4],d=dice(1756),g=new Sculpture(),j=g.body;
  for(let i=0;i<26;i++){
    const a=i*TAU/26,r=8630+d()*2350;
    shoreline(j,3000+r*cos(a),3000+r*sin(a),s,d,sin(a)<.3);
  }
  const disc=(r:number,y:number,c:number,h=36)=>{
    j.rings(c,[[y-h,r-10,r-10,3000,3000],[y-13,r+14,r+14,3000,3000],
      [y,r,r,3000,3000]],"rock",24);
  };
  disc(4010,-190,s.shade,600);
  disc(3880,-100,s.tree,120);
  disc(3790,-76,s.moss);
  disc(3270,-56,bronze);
  disc(3190,-31,s.shade);
  disc(3060,-24,lemon);
  disc(3030,-10,0x397073);
  for(let i=0;i<30;i++){
    const a=i*TAU/30;
    const x=3000+3540*cos(a), z=3000+3540*sin(a);
    const h=151+328*d();
    if(i%3===0 && sin(a)<.68){
      const post=980+409*d();
      j.rings(deep,[[-147,250,250,z,x],[post-118,154,154,z,x],[post,206,206,z,x]],"rock",6);
      j.rod(honey,[x,post-126,z],[x,post-70,z],205,202,"steel",6);
      j.oval(lemon,[x,post+180,z],156,236,156,"steel",6);
      j.rod(bronze,[x,post+383,z],[x,post+579,z],155,16,"steel",6);
    } else {
      fringe(j,x,-138,z,s,d,h);
      daisy(j,x+63,h*.38,z+76,s.flower,152);
    }
    j.tuft(i%3===0?honey:0x83caae,[3000+3060*cos(a),-14,3000+3060*sin(a)],
      [3000+2430*cos(a),-7,3000+2430*sin(a)],105,16,"rock");
  }
  return g.finish();
}
