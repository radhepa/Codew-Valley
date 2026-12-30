import { MathUtils, Vector3 } from "three";
import { SPIRE } from "../game/layout.ts";
import { play } from "../game/audio.ts";
import type { World } from "../game/world.ts";
import { ORDER_SIGN } from "./emblems.ts";
import { el } from "../ui/md.ts";
import "./arrival.css";

/** The camera follows the actual sky clock and descends to the same gate
 * the player walked up to. Keep the valley’s current weather and sun. */
export function arrival(world:World,ui:HTMLElement,done:()=>void) {
  const card=el(`<div class="order-film" role="dialog" aria-label="Arriving at the tower">
    <div>${ORDER_SIGN}<span>The north-east road</span><b>Order of the Venom</b></div>
    <button class="btn small line">Skip ›</button>
  </div>`);
  const skip=card.querySelector("button")!;
  const camera=world.camera;
  const normal=camera.fov;
  const {sin,cos}=Math;
  const look=new Vector3(),pos=new Vector3();
  const {lerp,smoothstep}=MathUtils;
  let elapsed=0,ended=false,turn=false;
  const key=(e:KeyboardEvent)=>{
    if(["Escape","Enter"," "].includes(e.key)){
      e.preventDefault();e.stopImmediatePropagation();
      end();
    }
  };
  function end(){
    if(ended)return;
    ended=true;
    window.removeEventListener("keydown",key,true);
    card.remove();
    ui.classList.remove("order-view");
    camera.fov=normal;
    camera.updateProjectionMatrix();
    finish?.();
    done();
  }
  const finish=world.takeStage("idle",(dt,a)=>{
    elapsed+=dt;
    a.update(dt);
    const u=smoothstep(elapsed,0,6.4);
    const fall=smoothstep(elapsed,3.08,6.55);
    const angle=lerp(-.74,.145,u);
    const dist=lerp(42,11.6,fall);
    pos.set(sin(angle)*dist,lerp(19.6,2.26,fall),cos(angle)*dist).add(SPIRE);
    look.set(lerp(-8.4*Math.min(1,camera.aspect/1.7),-.51,fall),lerp(12.17,1.54,fall),4*fall).add(SPIRE);
    camera.position.copy(pos);
    camera.lookAt(look);
    const aspect=Math.min(1,camera.aspect/.9);
    camera.fov=lerp(40,37,fall)+20*(1-aspect);
    camera.updateProjectionMatrix();
    if(elapsed>3.42 && !turn){
      turn=true;
      card.classList.add("arriving");
      play("glass",{rate:1.08,vol:.28});
    }
    if(elapsed>6.8)end();
  });
  if(!finish){done();return;}
  ui.classList.add("order-view");
  ui.append(card);
  window.addEventListener("keydown",key,true);
  skip.onclick=end;
  play("page",{vol:.6,rate:.74});
  skip.focus({preventScroll:true});
}
