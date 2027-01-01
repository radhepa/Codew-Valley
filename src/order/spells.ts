import * as T from "three";
import { keyed, registerClip, type Animator } from "../game/anim.ts";
import { Sculpture } from "../combat/sculpt.ts";
import type { Attack, Spell, Turn } from "./rules.ts";
const {PI,sin,cos,min,max}=Math;
const {smoothstep}=T.MathUtils;
const tau=2*PI;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const movement=new WeakMap<Animator,{master:boolean;motion:number;hit:number}>();
const playerPose=keyed([
  [0,{body:[.045,-.21,-.04],head:[0,.19],arm_l:[-.36,0,.28],arm_r:[-.71,0,-.38],
    hand_r:[-294,903,286,-.2,.18,.28],leg_r:[-.05,-.13],leg_l:[.04,.14]}],
  [.18,{body:[.083,-.42,.06,0,-.07],head:[-.046,.43],arm_l:[-1.03,0,.27],arm_r:[-.69,-.22,-.98],
    hand_r:[-414,1175,64,-.43,.06,.38],leg_r:[-.18,-.31],leg_l:[.13,.18]}],
  [.34,{body:[.18,.22,-.045,0,-.036],head:[-.12,-.21],arm_l:[.37,0,.42],arm_r:[-1.52,-.09,-.25],
    hand_r:[-101,1161,752,-1.38,.1,-.12],leg_r:[-.23,-.19],leg_l:[.16,.3]}],
  [.51,{body:[.094,.14,-.065],head:[-.04,-.16],arm_l:[.04,0,.23],arm_r:[-1.2,.1,-.3],
    hand_r:[-146,1098,591,-1.53,.09,-.1],leg_r:[-.1,-.19],leg_l:[.12,.23]}],
  [.83,{body:[.01,-.15],head:[-.08,.19],arm_l:[-.4,0,.19],arm_r:[-1.02,0,-.38],
    hand_r:[-287,962,332,-.52,.15,.18],leg_r:[-.07,-.16],leg_l:[.06,.15]}],
  [1,{body:[.045,-.21,-.04],head:[0,.19],arm_l:[-.36,0,.28],arm_r:[-.71,0,-.38],
    hand_r:[-294,903,286,-.2,.18,.28],leg_r:[-.05,-.13],leg_l:[.04,.14]}],
]);
// Cast with the free hand. This keeps the book, staff or forge hammer in
// the other hand, and the tip of each staff clear of the brim.
// The hand draws back low and wide, under the pearls on Skim's hat.
const mentorPose=keyed([
  [0,{body:[0,.11],head:[-.03,-.11],arm_l:[-.51,.05,.19],hand_l:[248,787,246,-.33,-.2,-.08]}],
  [.19,{body:[.048,.31,0,0,-.051],head:[0,-.23],arm_l:[-1.3,.21,.95],hand_l:[620,1000,300,-1.3,.17,.4]}],
  [.36,{body:[.12,-.27,0,0,-.02],head:[-.13,.21],arm_l:[-1.77,.32,.28],hand_l:[96,1157,653,-1.58,-.16,.48]}],
  [.59,{body:[.014,-.25],head:[.015,.24],arm_l:[-1.45,.04,.27],hand_l:[164,1016,489,-1.18,.1,.07]}],
  [1,{body:[0,.11],head:[-.03,-.11],arm_l:[-.51,.05,.19],hand_l:[248,787,246,-.33,-.2,-.08]}],
]);
for(const master of [true,false]){
  registerClip(master?"order_master":"order_challenger",{
    dur:86400,parts:master?["body","head","arm_l","hand_l"]:["body","head","arm_l","hand_l","arm_r","hand_r","leg_l","leg_r"],
    fadeIn:.12,fadeOut:.18,mood:"stern",
    pose(t,p,a){
      const f=movement.get(a);
      (master?mentorPose:playerPose)(f?.motion??0,p,a.size);
      p.add("body",-.21*(f?.hit??0),.012*sin(t*2),.036*(f?.hit??0),0,.009*sin(t*3.5)-.038*(f?.hit??0));
      p.add("head",-.19*(f?.hit??0)+.018*sin(t*3));
    },
  });
}
export function ready(a:Animator,master:boolean){
  if(movement.has(a))return;
  movement.set(a,{master,motion:0,hit:0});
  a.beginActivity(master?"order_master":"order_challenger");
}
export function pose(a:Animator,value:number,hit:number,dt:number){
  const state=movement.get(a)!;
  state.motion=value;
  state.hit=hit;
  a.update(dt);
}
export function relax(a:Animator){
  if(!movement.has(a))return;
  movement.delete(a);
  a.stop();
}

type Magic=Attack|Spell;
export const hue:Record<Magic,number>={
  leaf:0x99fb5a,fire:0xff7d30,rain:0x51d8ff,veil:0xde69ff,nova:0xffdf44,focus:0x76fbe7,
};
function spell(sign:Magic) {
  const g=new Sculpture(),j=g.body;
  const ink=hue[sign];
  if(sign==="leaf"){
    j.rod(0xfdeca2,[-220,-156,0],[134,116,0],17,7,"bark");
    for(let i=0;i<3;i++){
      const a=i*tau/3+1.23;
      j.tuft([0x3ec34d,0x9fd52a,0x08835b][i],[0,0,0],[285*sin(a),316*cos(a),34],124,72,"leaf");
      j.rod(ink,[0,0,76],[257*sin(a),291*cos(a),39],13,4,"leaf");
    }
  }else if(sign==="fire"){
    for(let i=0;i<6;i++){
      const a=i*tau/6;
      j.tuft(i%2?0xff4223:0xff890c,[148*cos(a),-155,113*sin(a)],[140*cos(a)+36,192+88*sin(11*a),133*sin(a)],94,87,"husk");
    }
    j.oval(0xffbf28,[0,-39,0],182,206,163,"husk");
    j.tuft(0xffff82,[-36,-128,145],[27,170,178],93,45);
  }else if(sign==="rain"){
    j.rings(0x2390ed,[[-260,34,33],[-209,142,142],[-98,202,190],[18,194,182],[258,24,24],[340,5,5]],"steel",8);
    j.tuft(0x79f8ff,[-121,-89,140],[-30,183,67],59,29,"steel");
    j.oval(0xf1ffd5,[-68,-65,169],32,68,21);
  }else {
    const n=sign==="nova"?8:6;
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      const r=(i%2?.77:1)*(sign==="nova"?411:303);
      j.tuft(i%2?ink:0xffeebb,[0,0,0],[r*sin(a),r*cos(a),31],61,46,"steel");
    }
    j.oval(ink,[0,0,0],156,167,138,"steel",6);
    j.oval(0xfff5d7,[0,0,132],73,73,41,"steel",6);
  }
  g.finish();
  g.material.emissive.set(ink);
  g.material.emissiveIntensity=.26;
  g.body.castShadow=false;
  g.body.receiveShadow=false;
  return g;
}

function aura(){
  const glow=new T.Mesh(new T.PlaneGeometry(1.63,1.63),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{ink:{value:new T.Color()}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform vec3 ink;void main(){float a=max(0.,1.-2.*length(v-.5));gl_FragColor=vec4(ink,a*a*.96);}`,
  }));
  return glow;
}
class Bolt {
  root=new T.Group();
  private glow=aura();
  private bolts=new Map<Magic,Sculpture>();
  private light=new T.PointLight(0xffffff,0,2.9);
  private active?:Sculpture;
  constructor(){
    this.root.add(this.glow,this.light);
    this.root.visible=false;
  }
  draw(sign:Magic|null,point:T.Vector3,size:number,u:number,side:number) {
    this.root.visible=sign!==null&&size>.01;
    if(!this.root.visible||!sign)return;
    if(this.active)this.active.visible=false;
    if(!this.bolts.has(sign)){
      const orb=spell(sign);
      this.bolts.set(sign,orb);
      this.root.add(orb);
    }
    const ball=this.active=this.bolts.get(sign)!;
    ball.visible=true;
    this.light.color.set(hue[sign]);
    this.light.intensity=1.24*max(0,size);
    this.glow.material.uniforms.ink.value.set(hue[sign]);
    ball.rotation.z=side*(-.22+u*(sign==="rain"?.81:sign==="fire"?.75:5.86));
    ball.rotation.y=sin(u*PI)*.53;
    this.root.position.copy(point);
    this.root.scale.setScalar(size);
  }
}

export class Effects {
  root=new T.Group();
  private left=new Bolt();
  private right=new Bolt();
  private motes=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),76);
  private pose=new T.Object3D();
  private tint=new T.Color();
  private clash=V(0,1.23,.46);
  private ring=new T.Mesh(new T.RingGeometry(.92,1,32),new T.MeshBasicMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  }));
  constructor(){
    this.motes.frustumCulled=false;
    this.root.add(this.left.root,this.right.root,this.motes,this.ring);
    this.root.visible=false;
  }
  draw(turn:Turn|undefined,u:number,a:T.Object3D,b:T.Object3D){
    this.root.visible=!!turn && u>.032 && u<.997;
    if(!turn||!this.root.visible)return;
    const win=turn.impact==="counter"||turn.impact==="burst";
    const lose=turn.impact!=="draw"&&!win;
    const absorb=turn.impact==="absorb";
    const theirs=turn.attack;
    const ours=turn.impact==="fizzle"?null:turn.reply.spell as Spell;
    const start=a.getWorldPosition(V()),end=b.getWorldPosition(V());
    const meet=this.clash;
    const travel=smoothstep(u,.31,.546);
    const hit=smoothstep(u,.546,.794);
    const force=smoothstep(u,.12,.303);
    const fade=1-smoothstep(u,.747,.812);
    const vanish=1-smoothstep(u,.516,.583);
    const shot=(p:T.Vector3,side:number,won:boolean)=>{
      p.y+=.128;
      p.lerp(meet,travel);
      p.y+=sin(PI*travel)*.31;
      if(won){
        p.x+=side*hit*1.51;p.y-=.31*hit;p.z-=.34*hit;
      }
      return p;
    };
    const s=shot(start,1,win),t=shot(end,-1,lose);
    this.left.draw(ours,s,force*(win?fade:vanish)*(ours==="nova"?1.21:.88),u,1);
    this.right.draw(theirs,t,force*(lose?fade:vanish)*.88,u,-1);
    let n=0;
    const add=(p:T.Vector3,size:number,ink:number,angle:number)=>{
      if(size<=.002)return;
      this.pose.position.copy(p);this.pose.rotation.set(0,angle*.3,angle);
      this.pose.scale.set(size,.58*size,.58*size);
      this.pose.updateMatrix();
      this.motes.setMatrixAt(n,this.pose.matrix);
      this.motes.setColorAt(n++,this.tint.set(ink));
    };
    for(const side of [-1,1]){
      const m=side===-1?ours:theirs,p=side===-1?s:t;
      if(!m)continue;
      for(let i=0;i<13;i++){
        const a=i*2.4+u*9,r=.18+.064*(i%4);
        const f=force*(.55+.4*cos(i*4.15+u*15))*(1-smoothstep(u,.46,.605));
        add(V(p.x+side*i*.041,p.y+r*cos(a),p.z+r*sin(a)),f*.083,i%3===0?0xfffeac:hue[m],a);
      }
    }
    const ink=hue[win&&ours?ours:absorb?"focus":theirs];
    const boom=smoothstep(u,.516,.79);
    this.ring.visible=boom>0&&boom<1;
    this.ring.material.color.set(ink);
    this.ring.material.opacity=.86*(1-boom);
    this.ring.position.copy(meet);
    this.ring.scale.setScalar(.09+boom*1.29);
    for(let i=0;i<48;i++){
      const second=i>28;
      if(second&&!win&&!lose)continue;
      const q=second?smoothstep(u,.728,.994):boom;
      if(q<=0||q>=1)continue;
      const center=second?V(win?1.54:-1.54,.97,.25):meet;
      const a=i*2.4;
      const r=(.53+(i%7)/7)*q*(second?.72:1);
      add(V(center.x+r*cos(a),center.y+r*sin(a)-q*q*.43,center.z+sin(4*a)*q*.47),
        (.056+(i%4)*.021)*(1-q*q),i%3?ink:0xfff6c9,a);
    }
    this.motes.count=min(n,76);
    this.motes.instanceMatrix.needsUpdate=true;
    if(this.motes.instanceColor)this.motes.instanceColor.needsUpdate=true;
  }
}
