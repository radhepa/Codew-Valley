import * as T from "three";
import { reserveArea, type Spot, type World } from "../game/world.ts";
import { model } from "../game/models.ts";
import { SPIRE, SPIRE_DOOR } from "../game/layout.ts";
import { floorPlan, section } from "./clockfloor.ts";
import { skyClock } from "./sundial.ts";
import { overgrow } from "./ruin.ts";
import { COUNCIL, masterModel } from "./council.ts";
import { towerOpen } from "./journal.ts";
import { store } from "../state.ts";

const {x,z}=SPIRE;
const scale=.88;
/** Where each wizard stands once they are home, in council order: x, z, and which way they face. */
const STANDS:[number,number,number][]=[
  [x-2.28,z+4.38,.73],[x+2.4,z+4.95,-.6],[x-4.5,z+6.95,1.2],[x+3.4,z+8.55,-1.3],
  [x+5.7,z+6.95,-1.2],[x+1.3,z+10.25,-2.7],[x-.9,z+10.55,2.8],
];
reserveArea({x:x-.75,z:z+1,hw:6.55,hd:4.95});
reserveArea({x,z:z+6.81,hw:2.71,hd:2.71});
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;

const SHABBY=new T.Color(.5,.51,.46),DARK=new T.Color(.13,.15,.18);

function furnish(world:World,tower:T.Object3D) {
  tower.scale.setScalar(scale);
  tower.position.copy(SPIRE);
  tower.position.y=-.015;
  // Weather captures the shader cache key, so attach the cutaway first.
  const height=section(tower);
  world.addProp(tower);
  const panes:T.MeshStandardMaterial[]=[];
  // Only the towers use these materials, so the years of neglect can be painted on and washed off.
  const paint=new Map<T.MeshStandardMaterial,{color:T.Color;emissive:T.Color;power:number}>();
  tower.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const mat=o.material as T.MeshStandardMaterial;
    if(mat.name==="glow" && !paint.has(mat)){
      mat.emissive.set("#ffc457");
      panes.push(mat);
    }
    if(!paint.has(mat))paint.set(mat,{color:mat.color.clone(),emissive:mat.emissive.clone(),power:mat.emissiveIntensity});
  });
  const rim=tower.getObjectByName("ecliptic")!,heart=tower.getObjectByName("heart")!;
  const rest=heart.position.y;
  const age=(open:boolean)=>{
    heart.visible=open;
    for(const [mat,was] of paint){
      const lit=mat.name.startsWith("glow");
      mat.color.copy(was.color);
      if(!open)mat.color.multiply(lit?DARK:SHABBY);
      mat.emissive.copy(was.emissive).multiplyScalar(open?1:0);
      mat.emissiveIntensity=was.power;
    }
  };
  return {tower,height,age, update(t:number,power:number){
    if(!towerOpen())return;
    const a=reduced()?0:t;
    rim.rotation.y=.18*a;
    heart.rotation.y=-.58*a;
    heart.position.y=rest+.155*Math.sin(a*1.63);
    for(const mat of panes)mat.emissiveIntensity=power*(1.02+.08*Math.sin(a*1.6));
  }};
}

/** The road is always open, even if the detailed mesh is still on the wire. */
export function installSpire(world:World,on:{enter():void;shut():void;talk(master:number):void}) {
  for(const [u,v,r] of [
    [0,0,3.91],[-5.93,-.47,1.62],[3.44,-1.72,1.82],
    [-3.46,1.76,1.34],[3.28,1.83,1.33],[-1.57,3.45,.64],[1.57,3.45,.64],
    [0,3.91,.71],
  ])world.block(x+u*scale,z+v*scale,r*scale);
  const door:Spot={id:"order-door",pos:SPIRE_DOOR,radius:.85,height:2.9,
    label:()=>towerOpen()?"Enter the Order of the Venom":"Try the old tower’s door",use:()=>towerOpen()?on.enter():on.shut()};
  world.addSpot(door);
  const floor=floorPlan();
  floor.position.copy(SPIRE);
  floor.scale.setScalar(scale);
  world.addProp(floor);
  const clock=skyClock();
  clock.root.position.set(x,0,z+6.81);
  world.addProp(clock.root);
  const threshold=new T.PointLight(0xffae45,0,5.1,2);
  threshold.position.set(x,2.27,z+3.85);
  world.addProp(threshold);

  type Model=ReturnType<typeof furnish>;
  let far:Model|undefined,close:Model|undefined,loading=false,home=false,open=towerOpen();
  let ruin:ReturnType<typeof overgrow>|undefined;
  const settle=()=>{
    far?.age(open);
    close?.age(open);
    ruin?.show(!open);
  };
  store.on(()=>{
    if(open===towerOpen())return;
    open=towerOpen();
    settle();
  });
  const load=async(detailed:boolean)=>{
    const name=detailed?"wizard_tower":"wizard_tower_far";
    try{
      const replica=furnish(world,await model(name));
      replica.tower.visible=false;
      if(detailed)close=replica;
      else far=replica;
      if(!open && !ruin)ruin=overgrow(world,replica.tower);
      settle();
    } catch(e) {
      console.warn(`Could not load ${name}`,e);
      if(!detailed && !loading){loading=true;void load(true);}
    }
  };
  void load(false);
  world.onFrame((_,time)=>{
    if(world.indoors)return;
    const p=world.playerPos;
    const d=p.distanceToSquared(SPIRE);
    clock.root.visible=d<43**2;
    if(clock.root.visible)clock.update(reduced() || !open?0:time,open?world.lampStrength:0);
    if(!loading && d<35**2){loading=true;void load(true);}
    if(open && !home && d<29**2){
      home=true;
      STANDS.forEach(([u,v,turn],i)=>{
        const pos=new T.Vector3(u,0,v),{id,name}=COUNCIL[i];
        void world.stand("order_"+id,masterModel(i),pos,turn).then(actor=>{
          if(actor)world.addSpot({id:"order-"+id,pos,radius:.45,obj:actor,height:1.91,
            label:()=>"Talk to "+name,use:()=>on.talk(i)});
        });
      });
    }
    const active=close && (!far || d<29**2)?close:far;
    if(far)far.tower.visible=active===far;
    if(close)close.tower.visible=active===close;
    if(!active)return;
    const dx=p.x-x,dz=p.z-z;
    const tower=T.MathUtils.smoothstep(Math.max(dx-5.3,-dx-7.5,dz-.36),0,1.85);
    active.height.value=.068+tower*28;
    if(ruin)ruin.height.value=active.height.value;
    floor.visible=tower<.998;
    door.obj=tower>.8?active.tower:undefined;
    active.update(time,world.lampStrength);
    threshold.intensity=open && d<18**2?world.lampStrength*1.8:0;
  });
}
