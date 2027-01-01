import * as T from "three";
import { keyed, registerClip } from "../game/anim.ts";
import { play } from "../game/audio.ts";
import type { World } from "../game/world.ts";
import type { Wick } from "./creatures.ts";

const SECONDS=2.34;
const lean={body:[.42,.06,0,0,-.134],head:[.23,-.08,.09],arm_l:[-.06,-.17,.18],
  arm_r:[-.6,.15,-.07],leg_l:[-.19,.15],leg_r:[.13,-.17]};
const stroke=(y:number,z:number)=>({...lean,hand_r:[-146,y,z,-.22,.02,.03]});
const movement=keyed([
  [0,{}],[.23,{head:[.24,0,-.08],arm_r:[-.28,0,-.08]}],
  [.42,stroke(1005,333)],[.61,stroke(966,349)],[.92,stroke(981,481)],
  [1.1,stroke(999,349)],[1.23,stroke(966,353)],[1.56,stroke(977,496)],
  [1.73,stroke(1023,353)],[1.98,{head:[.25],body:[.09],arm_r:[-.44,.03,-.08]}],[SECONDS,{}],
]);
registerClip("pet_wick",{
  dur:SECONDS,parts:["body","head","arm_l","arm_r","hand_r","leg_l","leg_r"],
  fadeIn:.09,fadeOut:.16,
  pose(t,p,a){movement(t,p,a.size);},
});
const smooth=(t:number)=>T.MathUtils.smoothstep(t,0,1);
const turn=(n:number)=>Math.atan2(Math.sin(n),Math.cos(n));

/** Wick takes the last few steps so his head is under the player's hand
 * regardless of which side of the road the greeting starts on. */
export function pet(world:World,wick:Wick,den:T.Vector3) {
  const player=world.playerObject;
  const start=player.rotation.y, facing=world.playerFacing;
  const stride=turn(facing-start);
  const away=wick.root.rotation.y, sweep=turn(facing+Math.PI-away);
  const under=player.position.clone().add(new T.Vector3(-.146,0,.762).applyAxisAngle(new T.Vector3(0,1,0),facing));
  const distance=under.distanceTo(den), way=under.clone().sub(den);
  const steps=Math.max(2,Math.ceil(distance/.2));
  let time=0,played=false;
  const release=world.takeStage("pet_wick",(dt,a)=>{
    time+=dt;
    player.rotation.y=start+stride*smooth(time/.38);
    const approach=smooth(Math.min(time/.535,(SECONDS-time)/.68));
    wick.root.position.lerpVectors(den,under,approach);
    // He turns as he comes, and backs off without turning round.
    const back=time>1, yaw=wick.root.rotation.y=away+sweep*(back?1:approach);
    const each=1000/steps;
    const affection=smooth((time-.38)*4)*smooth((1.83-time)*4);
    wick.update(world.now,Math.sin(Math.PI*approach)*Math.min(1,distance*2),0,0,affection,{
      at:approach*steps,last:steps,turn:back?0:sweep/steps,
      length:way.dot(new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)))*each,
      side:way.dot(new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)))*each});
    a.update(dt);
    if(!played && time>.91) {
      played=true;
      const glow=wick.root.position.clone();
      glow.y=.68;
      world.fx.sparkles(glow,9,.29);
      play("glass",{vol:.22,rate:1.6});
    }
    if(time>=SECONDS) {
      wick.root.position.copy(den);
      release?.();
      player.rotation.y=facing;
    }
  });
  return !!release;
}
