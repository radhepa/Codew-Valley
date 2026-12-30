import * as T from "three";
import { reserveArea, type Spot, type World } from "../game/world.ts";
import { model } from "../game/models.ts";
import { SPIRE, SPIRE_DOOR } from "../game/layout.ts";
import { floorPlan, section } from "./clockfloor.ts";
import { skyClock } from "./sundial.ts";

const {x,z}=SPIRE;
const scale=.88;
const step=new T.Vector3(x-2.28,0,z+4.98);
reserveArea({x:x-.75,z:z+1,hw:6.55,hd:4.95});
reserveArea({x,z:z+6.81,hw:2.71,hd:2.71});
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;

function furnish(world:World,tower:T.Object3D) {
  tower.scale.setScalar(scale);
  tower.position.copy(SPIRE);
  tower.position.y=-.015;
  // Weather captures the shader cache key, so attach the cutaway first.
  const height=section(tower);
  world.addProp(tower);
  const panes:T.MeshStandardMaterial[]=[];
  tower.traverse(o=>{
    if(o instanceof T.Mesh && o.material.name==="glow"){
      o.material.emissive.set("#ffc457");
      panes.push(o.material);
    }
  });
  const rim=tower.getObjectByName("ecliptic")!,heart=tower.getObjectByName("heart")!;
  const rest=heart.position.y;
  return {tower,height, update(t:number,power:number){
    const a=reduced()?0:t;
    rim.rotation.y=.18*a;
    heart.rotation.y=-.58*a;
    heart.position.y=rest+.155*Math.sin(a*1.63);
    for(const mat of panes)mat.emissiveIntensity=power*(1.02+.08*Math.sin(a*1.6));
  }};
}

/** The road is always open, even if the detailed mesh is still on the wire. */
export function installSpire(world:World,enter:(atDoor:boolean)=>void) {
  for(const [u,v,r] of [
    [0,0,3.91],[-5.93,-.47,1.62],[3.44,-1.72,1.82],
    [-3.46,1.76,1.34],[3.28,1.83,1.33],[-1.57,3.45,.64],[1.57,3.45,.64],
    [0,3.91,.71],
  ])world.block(x+u*scale,z+v*scale,r*scale);
  const door:Spot={id:"order-door",pos:SPIRE_DOOR,radius:.85,height:2.9,
    label:()=>"Enter the Order of the Venom",use:()=>enter(true)};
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
  let far:Model|undefined,close:Model|undefined,loading=false,waiting=false;
  const load=async(detailed:boolean)=>{
    const name=detailed?"wizard_tower":"wizard_tower_far";
    try{
      const replica=furnish(world,await model(name));
      replica.tower.visible=false;
      if(detailed)close=replica;
      else far=replica;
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
    if(clock.root.visible)clock.update(reduced()?0:time,world.lampStrength);
    if(!loading && d<35**2){loading=true;void load(true);}
    if(!waiting && d<29**2){
      waiting=true;
      void world.stand("order_briar","wizard_briar",step,.73).then(actor=>{
        if(actor)world.addSpot({id:"order-briar",pos:step,radius:.45,obj:actor,height:1.91,
          label:()=>"Meet Briar",use:()=>enter(false)});
      });
    }
    const active=close && (!far || d<29**2)?close:far;
    if(far)far.tower.visible=active===far;
    if(close)close.tower.visible=active===close;
    if(!active)return;
    const dx=p.x-x,dz=p.z-z;
    const tower=T.MathUtils.smoothstep(Math.max(dx-5.3,-dx-7.5,dz-.36),0,1.85);
    active.height.value=.068+tower*28;
    floor.visible=tower<.998;
    door.obj=tower>.8?active.tower:undefined;
    active.update(time,world.lampStrength);
    threshold.intensity=d<18**2?world.lampStrength*1.8:0;
  });
}
