import * as T from "three";
import { Animator } from "../game/anim.ts";
import { expression } from "../game/face.ts";
import { characterModel, model } from "../game/models.ts";
import { Traveller } from "../game/traveller.ts";
import { observatory } from "./court.ts";
import { Serein } from "./serein.ts";
import { COUNCIL, masterModel } from "./council.ts";
import { Effects, ready, relax, pose } from "./spells.ts";
import type { Turn } from "./rules.ts";

const {sin,cos,PI,min,max}=Math;
const {smoothstep}=T.MathUtils;
const heights=[1.62,1.6,1.75,1.73,1.59,1.9,2.04];
const memories=["surprised","suspicious","thinking","bashful","sad","worried","content"] as const;
type Actor={model:T.Object3D;anim:Animator;grip:T.Object3D;shade:T.Mesh};
type Mode="hall"|"duel"|"story"|"ending";
function shade(width:number){
  const g=new T.Mesh(new T.CircleGeometry(width,28),
    new T.MeshBasicMaterial({color:0x311f3f,transparent:true,opacity:.35,depthWrite:false}));
  g.scale.y=.62;
  g.rotation.x=-PI/2;
  return g;
}
function motes(){
  const points=new T.BufferGeometry();
  points.setAttribute("position",new T.Float32BufferAttribute(new Float32Array(228),3));
  const p=new T.Points(points,new T.PointsMaterial({color:0xffda67,transparent:true,
    opacity:.74,size:.024,depthWrite:false,blending:T.AdditiveBlending}));
  p.frustumCulled=false;
  return p;
}

/** A visit owns one renderer. Actors copy the valley's geometry and diffuse
 * atlas (one shared image), so closing the visit can free all it used. */
export class Arena {
  private scene=new T.Scene();
  private mist=new T.FogExp2(0xe3a38b,.036);
  private camera=new T.PerspectiveCamera(30,1,.075,94);
  private sun=new T.DirectionalLight(0xffe4bd,2.18);
  private rim=new T.DirectionalLight(0xffba55,1.88);
  private sky=new T.HemisphereLight(0xfff6fa,0xe3babb,1.74);
  private effects=new Effects();
  private hall=observatory();
  private serein?:Serein;
  private lens=motes();
  private renderer:T.WebGLRenderer;
  private size:ResizeObserver;
  private reduced=matchMedia("(prefers-reduced-motion: reduce)");
  private lastW=0;
  private lastH=0;
  private tick=0;
  private then=0;
  private time=0;
  private active=false;
  private dirty=true;
  private mode:Mode="hall";
  private visitor?:Actor;
  private guide?:Actor;
  private pip?:Traveller;
  private master=-1;
  private masters=new Map<number,Promise<Actor>>();
  private hero?:Promise<Actor>;
  private fraction=0;
  private turn?:Turn;
  private entry=0;
  private ticket=0;
  private ready=false;
  /** A duel's replay waits until then for the picture, and runs without it after. */
  private patience=0;
  private cancelled=false;
  advance?:(dt:number)=>void;
  constructor(private mount:HTMLElement,private keepsakes:(number|null)[]|null){
    this.renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=T.PCFShadowMap;
    this.renderer.domElement.setAttribute("aria-hidden","true");
    this.mount.append(this.renderer.domElement);
    this.sun.position.set(-4,7,5);
    this.rim.position.set(4,4,-7);
    this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(1024,1024);
    this.sun.shadow.normalBias=.0125;
    this.sun.shadow.bias=-.00046;
    Object.assign(this.sun.shadow.camera,{left:-4.2,right:4.2,top:4.2,bottom:-4.2,near:1,far:22});
    this.sun.shadow.camera.updateProjectionMatrix();
    this.scene.fog=this.mist;
    this.scene.background=new T.Color(0x8cb5d9);
    this.scene.add(this.hall.root,this.lens,this.sun,this.rim,this.sky,this.effects.root);
    this.size=new ResizeObserver(()=>this.fit());
    this.size.observe(mount);
    this.tick=requestAnimationFrame(this.draw);
  }
  get canvas(){return this.renderer.domElement;}
  private local(o:T.Object3D){
    const copies=new Map<T.Material,T.Material>();
    o.traverse(m=>{
      if(!(m instanceof T.Mesh))return;
      m.geometry=m.geometry.clone();
      const original=m.material as T.MeshStandardMaterial;
      if(!copies.has(original)){
        const own=original.clone();
        own.userData={};
        if(own.map)own.map=own.map.clone();
        copies.set(original,own);
      }
      m.material=copies.get(original)!;
    });
  }
  private async actor(master:number):Promise<Actor>{
    const guest=master<0,id=guest?"player":masterModel(master);
    const [body,snake]=await Promise.all([characterModel(id),guest && this.keepsakes?model("pip"):null]);
    this.local(body);
    const anim=new Animator(body,id);
    const base=shade(guest?.365:.419);
    if(snake&&this.keepsakes) {
      this.local(snake);
      this.pip=new Traveller(body,snake);
      anim.riding=true;
      this.pip.arrive(false);
      this.pip.keepsakes(this.keepsakes);
    }
    const hand=body.getObjectByName(guest?"grip_r":"grip_l")??body;
    body.visible=base.visible=false;
    if(!this.cancelled)this.scene.add(body,base);
    return {model:body,anim,grip:hand,shade:base};
  }
  async show(index:number,mode:Mode,words=""){
    const id=++this.ticket;
    this.ready=false;
    this.patience=mode==="duel"?performance.now()+5000:Infinity;
    this.turn=undefined;
    this.fraction=0;
    this.entry=0;
    this.effects.root.visible=false;
    this.mount.classList.add("casting");
    if(!this.masters.has(index))this.masters.set(index,this.actor(index));
    const duel=mode==="duel";
    const [npc,hero]=await Promise.all([this.masters.get(index)!,duel?(this.hero??=this.actor(-1)):null]).catch(e=>{
      // Ask for them again next time.
      this.masters.delete(index);
      this.hero=undefined;
      if(id===this.ticket)this.patience=0;
      throw e;
    });
    if(this.cancelled||id!==this.ticket)return;
    const moved=this.guide!==npc || this.mode!==mode;
    for(const m of [this.guide,this.visitor]){
      if(!m)continue;
      m.anim.speak(null);
      m.model.visible=m.shade.visible=false;
    }
    this.master=index;
    this.mode=mode;
    this.guide=npc;
    this.visitor=hero??undefined;
    this.place(npc,duel?1.66:0,duel?-.838:-.188);
    const ending=mode==="ending";
    if(ending&&!this.serein) {
      this.serein=new Serein();
      this.scene.add(this.serein.root);
    }
    if(this.serein)this.serein.root.visible=ending;
    this.hall.deck.visible=npc.model.visible=npc.shade.visible=!ending;
    this.hall.dawn.value=0;
    this.mist.density=ending?.021:.029;
    this.camera.fov=30;
    this.sun.castShadow=!ending;
    this.rim.color.setHex(COUNCIL[index].light).lerp(new T.Color(0xffecd7),.51);
    if(hero){
      this.place(hero,-1.66,.881);
      npc.anim.lookAt(-.17);
      hero.anim.lookAt(.19);
      ready(npc.anim,true);ready(hero.anim,false);
    }else{
      relax(npc.anim);npc.anim.lookAt(.19);
      npc.anim.setLoop("idle");
    }
    if(words){
      const mood=mode==="story"?memories[index]:expression(masterModel(index),words);
      const still=this.reduced.matches;
      npc.anim.speak(mood,still?0:Math.min(6.4,words.length*.047),!still);
    }
    if(moved){
      // Settle arm spring and ground contact before revealing a new actor.
      for(let i=0;i<18;i++){
        npc.anim.update(.033);
        hero?.anim.update(.033);
      }
    }
    this.ready=this.dirty=true;
    this.active=true;
    this.fit();
  }
  private place(a:Actor,x:number,yaw:number){
    a.model.visible=a.shade.visible=true;
    a.model.position.set(x,.032,0);
    a.model.rotation.y=yaw;
    a.shade.position.copy(a.model.position);
    a.shade.position.y=.037;
  }
  paint(turn?:Turn,fraction=0){
    this.turn=turn;
    this.fraction=fraction;
    this.dirty=true;
  }
  dawn(u:number){
    this.fraction=u;
    this.dirty=true;
  }
  private fit(){
    if(this.cancelled)return;
    const w=this.mount.clientWidth,h=this.mount.clientHeight;
    if(!w||!h)return;
    if(this.lastW!==w||this.lastH!==h){
      this.renderer.setPixelRatio(min(devicePixelRatio,1.72,Math.sqrt(1200000/(w*h))));
      this.renderer.setSize(w,h,false);
      this.lastW=w;
      this.lastH=h;
      this.camera.aspect=w/h;
      // Resizing clears the canvas after this frame has already drawn.
      if(this.ready){this.look(0);this.renderer.render(this.scene,this.camera);}
    }
    this.dirty=true;
  }
  private look(dt:number){
    this.hall.wheel.rotation.z=.53-this.time*.244;
    const u=this.fraction,wide=this.mode==="duel";
    if(this.mode==="ending"){
      this.hall.dawn.value=smoothstep(u,.23,.87);
      this.serein!.update(u,this.time,this.camera);
      return;
    }
    const story=this.mode==="story";
    const actor=heights[this.master];
    const drift=this.reduced.matches?0:1-smoothstep(this.entry,0,1.27);
    const turn=this.turn;
    const impact=turn&&wide&&!this.reduced.matches?sin(PI*smoothstep(u,.71,.923)):0;
    const push=turn&&wide&&!this.reduced.matches?sin(u*PI):0;
    const height=wide?max(2.83,6.28/this.camera.aspect):
      story?max(actor*.735,1.56/this.camera.aspect):max(actor*1.31,2.04/this.camera.aspect);
    const distance=(height+drift*.305-.13*push)/(.5359);
    const aim=wide?1.035:story?actor*.721:actor*.497;
    const angle=wide?.17:story?.085:.097;
    this.camera.position.set(wide?.11+push*.174:.22+drift*.72,
       aim+distance*sin(angle)+.039*impact,distance*cos(angle));
    this.camera.lookAt(wide?.041*impact:0,aim+.008*impact,0);
    this.camera.updateProjectionMatrix();
    if(wide&&this.visitor&&this.guide){
      const a=this.visitor,b=this.guide;
      const taking=!!turn&&["miss","fizzle"].includes(turn.impact);
      const giving=!!turn&&["counter","burst"].includes(turn.impact);
      const flinch=sin(PI*smoothstep(u,.71,.987));
      const advance=sin(PI*smoothstep(u,.17,.763));
      a.model.position.x=-1.66+advance*.123-(taking?flinch*.18:0);
      b.model.position.x=1.66-advance*.068+(giving?flinch*.146:0);
      a.shade.position.x=a.model.position.x;
      b.shade.position.x=b.model.position.x;
      pose(a.anim,u,taking?flinch:0,dt);
      pose(b.anim,u,giving?flinch:0,dt);
      this.pip?.update(this.time+4.3,dt,0);
      this.effects.draw(turn,u,a.grip,b.grip);
    }else{
      const a=this.guide!;
      a.model.rotation.y=-.18+.103*sin(this.time*.73);
      a.anim.update(dt);
    }
  }
  private draw=(now:number)=>{
    if(this.cancelled)return;
    this.tick=requestAnimationFrame(this.draw);
    const elapsed=now-this.then;
    if(document.hidden || elapsed<16 || !this.lastW || (!this.ready&&now<this.patience))return;
    this.then=now;
    const dt=min(elapsed*.001,.1);
    this.advance?.(dt);
    if(!this.ready||this.cancelled||(this.reduced.matches&&!this.dirty))return;
    if(!this.reduced.matches)this.time+=dt;
    this.entry+=dt;
    // A still has no later frames for the arm springs to settle in.
    const steps=this.reduced.matches&&this.mode==="duel"?6:1;
    for(let i=0;i<steps;i++)this.look(steps>1?.1:dt);
    if(this.reduced.matches){
      this.guide?.anim.eyes?.openForStill();
      this.visitor?.anim.eyes?.openForStill();
    }
    const dust=this.lens.geometry.attributes.position;
    for(let i=0;i<dust.count;i++){
      const x=i*1.764,t=(this.time*.069+i*.179)%1;
      dust.setXYZ(i,3.68*sin(x)+.14*cos(this.time+x),4.5*t,-3.7+3.2*cos(x)+.314*sin(x+t*PI));
    }
    dust.needsUpdate=true;
    this.renderer.render(this.scene,this.camera);
    if(this.active){ this.mount.classList.remove("casting");this.active=false; }
    this.dirty=false;
  };
  destroy(){
    if(this.cancelled)return;
    this.cancelled=true;
    this.size.disconnect();
    cancelAnimationFrame(this.tick);
    this.sun.shadow.dispose();
    const retired=new Set<T.Material|T.Texture|T.BufferGeometry>();
    this.scene.traverse(o=>{
      if(!(o instanceof T.Mesh||o instanceof T.Points))return;
      if(o instanceof T.InstancedMesh)o.dispose();
      if(o instanceof T.SkinnedMesh)o.skeleton.dispose();
      retired.add(o.geometry);
      for(const m of [o.material].flat()){
        retired.add(m);
        if(m.map)retired.add(m.map);
      }
    });
    for(const asset of retired)asset.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
