import * as T from "three";
import { Sculpture, type Joint } from "../combat/sculpt.ts";
import { reserveArea, type World, type Spot } from "../game/world.ts";
import { store } from "../state.ts";
import { wildsOpen, orchardLit } from "../acts.ts";
import { ashaHome, asleep, ASHA_HOME, DOORSIDE } from "./home.ts";
import { Wick } from "./creatures.ts";
import { arch, dice } from "./land.ts";
import { restored } from "./journal.ts";
import { pet } from "./greeting.ts";
import { weatherState } from "../game/weather-state.ts";
import { veer } from "../game/villagers.ts";

const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
export const ORCHARD_GATE=V(-4.9,0,8.14);
const ASHA_PLACE=V(-6.01,0,9.35);
/** By the arch until she has a home, then at her door, and indoors at night. */
export const ashaAt=()=>!orchardLit(store.data)?{pos:ASHA_PLACE,rot:.67,inside:false}:asleep()?{pos:ASHA_HOME,rot:0,inside:true}:{...DOORSIDE,inside:false};
/** Her way in from beside the door, round the flower pots. */
const PORCH=[V(.9,0,3.2),V(0,0,3)].map(p=>p.applyAxisAngle(V(0,1,0),DOORSIDE.rot).add(ASHA_HOME));
const den=V(-3.59,0,8.97);
reserveArea({x:-4.9,z:8.68,hw:2.43,hd:1.46});

const {sin,cos,PI}=Math;
function sapling(j:Joint,i:number,side:number) {
  const crown=[0x79b743,0x49b881,0xf59342,0xc988da,0xffbf28][i];
  const h=1280+i*67, x=side*(660+24*i), y=344+211*i;
  j.rod(0x88502e,[side*544,y-304,10],[x,y,29],28,14,"bark",5);
  for(let k=0;k<4;k++) {
    const a=k*PI/2+i, sway=x+side*cos(a)*106;
    j.tuft(k%2?0x4a9336:0x7ebf3f,[x,y,30],[sway,y-17+k*32,34+sin(a)*155],47,18,"leaf");
    j.tuft(crown,[x,y,32],[x+94*cos(a),y+73,26+114*sin(a)],51,31,"leaf");
  }
  j.oval(0xffec8e,[x,y+68,33],42,58,41,"steel",6);
  const dx=side*(402-i*73);
  j.rod(0x663616,[dx,h-261,73],[dx,h-335,95],6,5,"bark",4);
  j.oval(crown,[dx,h-360,91],45,61,42,"steel",7);
}

/** A sprig and a coloured fruit grow up each side with every seal. */
function gate(){
  const g=new Sculpture(), j=g.body;
  arch(j);
  const rnd=dice(5432);
  for(let i=0;i<4;i++){
    for(const side of [-1,1]) {
      const x=side*(162+17*rnd()), z=35+i*214+side*16;
      const y=25+12*rnd();
      j.rings([0xb39b77,0xb69b86,0xc8ad83,0xa7917e][(2*i+(side>0?1:0))%4],[
        [-83,157,102,z,x],[y-11,163,101,z,x],[y,143,91,z,x],
      ],"rock",7);
      for (let k=0;k<5;k++){
        const px=x+240*side+(68+35*k)*side,zp=z+rnd()*190;
        j.tuft(k%2?0x659a29:0xaac33e,[px,-17,zp],[px+72*side,39+66*rnd(),zp-49],27,17,"leaf");
      }
    }
  }
  for(const side of [-1,1]) {
    for(let i=0;i<8;i++){
      const a=i/6*PI, x=side*(583+cos(a)*117), z=sin(a)*133;
      j.oval(i%2?0x6a963d:0x35865c,[x,31,z],135,117+rnd()*96,138,"leaf",6);
      for(let k=0;k<3;k++){
        const b=a+k*2.1;
        j.tuft(i%3===0?0x91bc3f:0x256e4c,[x,46,z],[x+113*cos(b),237+133*rnd(),z+124*sin(b)],58,28,"leaf");
      }
    }
    j.rod(0x8a4e26,[side*310,1117,33],[side*308,896,60],12,9,"bark",5);
    j.rings(0x804222,[[727,12,12,60,side*308],[796,68,68,60,side*308],[936,48,48,60,side*308]],"bark",6);
    j.oval(0xffda68,[side*308,832,60],64,89,68,"steel",6);
  }
  const stages=Array.from({length:5},(_,i)=>{
    const part=j.joint("orchard_"+i,[0,0,0]);
    for(const side of [-1,1]) sapling(part,i,side);
    return part;
  });
  g.finish();
  g.position.copy(ORCHARD_GATE);
  g.scale.setScalar(1.72);
  return {g,stages};
}

export function installShrine(world:World,enter:()=>void,chat:()=>void,shut:()=>void){
  const {g,stages}=gate();
  world.addProp(g,0,.35);
  world.block(ORCHARD_GATE.x-.83,ORCHARD_GATE.z,.31);
  world.block(ORCHARD_GATE.x+.83,ORCHARD_GATE.z,.31);
  const archSpot:Spot={
    id:"orchard-gate",pos:ORCHARD_GATE,radius:.93,height:2.48,obj:g,
    label:()=>wildsOpen(store.data)?"Enter the Lanternwild":"Look through the old arch",
    use:()=>wildsOpen(store.data)?enter():shut(),
  };
  world.addSpot(archSpot);

  const wick=new Wick();
  wick.root.position.copy(den);
  wick.root.rotation.y=.51;
  const shade=new T.Mesh(new T.CircleGeometry(.35,13),new T.MeshBasicMaterial({
    color:0x33212b,opacity:.34,transparent:true,depthWrite:false,
  }));
  shade.rotation.x=-PI/2;
  shade.scale.y=.73;
  shade.position.y=.014;
  wick.root.add(shade);
  let petting=false;
  // Asha and Wick only turn up once the town they were looking for exists.
  let here=false,home=false;
  const seen=(p:T.Vector3)=>world.sees(p);
  /** Wick's own way in, a few steps ahead of her. */
  const chase:T.Vector3[]=[];
  function arrive(loading:boolean){
    here=true;
    const trail=loading||orchardLit(store.data)?[]:world.wayIn(ASHA_PLACE);
    if(trail.length) {
      chase.push(...trail.slice(1,-1),den);
      wick.root.position.copy(trail[0]);
    }
    world.addProp(wick.root,.27);
    world.addSpot({id:"orchard-fox",pos:den,radius:.37,obj:wick.root,height:1.06,
      label:()=>chase.length?null:"Pet Wick", use:()=>{
        if(!petting) petting=pet(world,wick,den);
      },
    });
    let now=ashaAt();
    void world.stand("orchard_keeper","orchard_keeper",now.pos,now.rot).then(actor=>{
      if(!actor)return;
      actor.visible=!now.inside;
      let coming=trail.length>0;
      world.addSpot({id:"orchard-asha",pos:actor.position,obj:actor,radius:.51,
        label:()=>now.inside||coming?null:"Talk to Asha",use:chat});
      const houseOpen=()=>seen(ASHA_HOME)&&world.seesInto(ASHA_HOME);
      // Nobody should see her come or go. If they keep watching, she walks.
      let watched=0;
      const route=trail.slice(1);
      if(coming)actor.position.copy(trail[0]);
      world.onFrame(dt=>{
        actor.userData.pace=0;
        // Her first scene plays while she is on her way.
        if((world.hold||world.paused)&&!coming||!dt)return;
        const to=route[0];
        if(to) {
          const p=actor.position, d=p.distanceTo(to);
          const step=1.3*dt*veer(actor,Math.atan2(to.x-p.x,to.z-p.z),dt);
          if(d>step) {
            actor.userData.pace=Math.max(.01,step/dt);
            p.lerp(to,step/d);
            return;
          }
          p.copy(to);
          if(to===ASHA_HOME&&houseOpen())return;
          route.shift();
          if(route.length)return;
          coming=false;
          actor.visible=!now.inside;
          actor.userData.rot=now.rot;
          return;
        }
        const next=ashaAt();
        if(next.pos.equals(now.pos))return;
        const inView=(!now.inside&&seen(now.pos))||(!next.inside&&seen(next.pos));
        if(inView && ((watched+=dt)<8 || ((now.inside||next.inside)&&houseOpen())))return;
        watched=0;
        const from=now.pos, yaw=actor.rotation.y;
        world.relocate("orchard_keeper",next.pos,next.rot);
        actor.visible=inView||!next.inside;
        if(inView) {
          route.push(...next.inside?PORCH:now.inside?[...PORCH].reverse():[],next.pos);
          actor.position.copy(from);
          actor.rotation.y=actor.userData.heading.x=yaw;
        }
        now=next;
      });
    });
  }

  function update(loading=false){
    const n=restored();
    stages.forEach((s,i)=>s.visible=i<n);
    if(!here && wildsOpen(store.data))arrive(loading);
    if(!home && orchardLit(store.data)){home=true;ashaHome(world);}
  }
  store.on(()=>update());
  update(true);
  let through=false, last=0;
  const light = new T.MeshBasicMaterial({color:0xffd472});
  const lamps = new T.InstancedMesh(new T.SphereGeometry(1,6,4),light,2);
  for(const side of [-1,1]) {
    lamps.setMatrixAt(side<0?0:1,new T.Matrix4().makeScale(.07,.09,.072)
      .setPosition(.308*side,.832,.06));
  }
  g.add(lamps);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let flicker=1;
  world.onFrame((dt,t)=>{
    if(world.indoors) return;
    const night=Math.abs(.5-weatherState.timeOfDay)>.255;
    lamps.visible=here && night && g.body.material.opacity>.94;
    if(night&&!reduced.matches&&(flicker-=dt)<0) {
      flicker=.83+Math.random()*1.85;
      world.fx.sparkles(ORCHARD_GATE.clone().add(V(Math.random()-.5,1.21,0)),4,.24);
    }
    if(petting && world.hold)return;
    petting=false;
    const p=world.playerPos;
    const near=p.distanceToSquared(den)<15;
    const inside=Math.abs(p.x-ORCHARD_GATE.x)<.48 && Math.abs(p.z-ORCHARD_GATE.z)<.32;
    if(here && inside && !through && !world.enRoute && !world.hold && !world.paused)enter();
    through=inside;
    const lead=chase[0], fox=wick.root.position;
    if(lead) {
      const d=fox.distanceTo(lead), step=2.1*dt, turn=Math.atan2(lead.x-fox.x,lead.z-fox.z)-wick.root.rotation.y;
      wick.root.rotation.y+=Math.atan2(sin(turn),cos(turn))*Math.min(1,dt*9);
      if(d>step)fox.lerp(lead,step/d);
      else fox.copy(chase.shift()!);
      wick.update(t,1,0,0);
      return;
    }
    if(!near && t-last<.08)return;
    last=t;
    const target=near?Math.atan2(p.x-den.x,p.z-den.z):.42+sin(t*.79)*.65;
    const angle=target-wick.root.rotation.y;
    wick.root.rotation.y+=Math.atan2(sin(angle),cos(angle))*Math.min(1,dt*(near?5:3));
    wick.update(t,0,0,0);
  });
}
