import { store } from "../state.ts";
import type { PythonRunner } from "../python/runner.ts";
import { play, sfx } from "../game/audio.ts";
import { icon } from "../ui/icons.ts";
import { el, esc } from "../ui/md.ts";
import { COUNCIL, PER_MASTER, masterOf } from "./council.ts";
import { TRIALS } from "./syllabus.ts";
import { canStudy, canVisit, drops, FOR_DROP, isWon, recommend, restoredDrop, score, type Ledger } from "./progress.ts";
import { ledger } from "./journal.ts";
import { STORY } from "./story.ts";
import { ORDER_SIGN, emblem, pin } from "./emblems.ts";
import { Arena } from "./arena.ts";
import { duel } from "./duel.ts";
import "./order.css";

export interface OrderOptions {
  runner:PythonRunner;
  close():void;
  codex(id:string):void;
  keepsakes:(number|null)[]|null;
  /** The teacher to open at. */
  guide?:number;
  talk(master:number):void;
  won(master:number,first:boolean,drop:boolean):void;
  /** Leave the hall for a scene of the story (story.ts). */
  scene(n:number):void;
  trial?:number;
}
/** Where this teacher is in the story. */
export const greeting=(l:Ledger,i:number)=>COUNCIL[i][l.finale?"since":restoredDrop(l,i)?"parting":"intro"];
const short=(i:number)=>["I","II","III","IV","V"][i];
const last=COUNCIL.length-1;

export function order(o:OrderOptions) {
  const root=el(`<div class="sheet modal order" role="dialog" aria-label="Order of the Venom">
    <div class="modal-head">
      <span class="mark">${ORDER_SIGN}</span><div class="titles"><h2></h2><div class="eyebrow"></div></div>
      <button class="btn small line order-back" aria-label="Back to the council" title="Council" hidden>‹<span> Council</span></button>
      <button class="close" aria-label="Close">${icon("close")}</button>
    </div>
    <div class="order-body">
      <div class="order-picture">
        <div class="order-arena"></div>
        <div class="order-plate"></div>
      </div>
      <div class="order-caption"></div>
      <div class="order-leaf"></div>
    </div>
  </div>`);
  const find=<E extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<E>(s)!;
  const back=find<HTMLButtonElement>(".order-back");
  const arena=new Arena(find(".order-arena"),o.keepsakes);
  const leaf=find(".order-leaf"),glass=find(".order-plate"),caption=find(".order-caption");
  const log=ledger();
  let guide=o.guide??masterOf(log.current);
  let cleanup:(()=>void)|undefined;
  let retired=false;

  function reset(view:"hall"|"duel"|"story"|"ending",name:string,description:string) {
    cleanup?.();
    cleanup=undefined;
    arena.advance=undefined;
    root.dataset.view=view;
    const m=COUNCIL[guide];
    root.style.setProperty("--order-ink",m.ink);
    find(".titles h2").textContent=name;
    find(".eyebrow").textContent=description;
    find(".order-body").scrollTop=0;
    leaf.replaceChildren();
    leaf.scrollTop=0;
    caption.replaceChildren();
    glass.replaceChildren();
    back.hidden=view==="hall";
    back.onclick=()=>hall(guide);
    const words=view==="story"?m.secret:view==="hall"?greeting(log,guide):"";
    void arena.show(guide,view,words).catch(err=>{
      if(retired)return;
      console.warn("Could not prepare the tower gallery",err);
      find(".order-arena").classList.remove("casting");
      glass.append(el('<p class="order-fallback">The gallery could not load. The spellbook and turn records are still available.</p>'));
    });
  }
  function hall(index:number){
    guide=index;
    const m=COUNCIL[guide],got=restoredDrop(log,guide),n=drops(log);
    const open=canVisit(log,guide);
    reset("hall","Order of the Venom",`Act V · The Long Afternoon  ·  ${n} / 7 drops  ·  ${log.wins.length} / ${TRIALS.length} duels`);
    const first=index*PER_MASTER;
    const fresh=TRIALS.filter((_,i)=>masterOf(i)===index&&!isWon(log,i));
    const next=recommend(log);
    const nextTeacher=next>=0?masterOf(next):-1;
    const finale=n===COUNCIL.length;
    caption.innerHTML=`<div class="order-speaker">
        <b>${m.name}</b><span>${m.title}</span></div>
      <p class="order-line">${esc(greeting(log,guide))}</p>`;
    leaf.innerHTML=`<div class="order-roll" role="group" aria-label="Teachers">${COUNCIL.map((c,i)=>`
      <button class="teacher" data-teacher="${i}" aria-label="${c.name}${restoredDrop(log,i)?", drop earned":""}"
        title="${c.name} · ${c.focus}" aria-pressed="${i===guide}">${pin(i,restoredDrop(log,i))}<span>${c.name}</span></button>`).join("")}</div>
      <div class="order-topic">
        <div class="order-overline">Floor ${index+1} · ${m.art}</div>
        <h3>${m.focus}</h3>
        <p>${!open?`Earn ${COUNCIL[index-1].name}’s drop to duel ${m.name}.`:got?
          `${m.art} drop restored. `+(fresh.length?`Still new here: ${fresh.map(t=>t.topic.toLowerCase()).join(", ")}.`:"You’ve won all five."):
          index===last?"Win three duels, with The price of dawn among them, to free the clock. Enough light is the same idea, smaller.":
          "Win three duels for a drop. The first win opens the other four."}</p>
      </div>
      <div class="order-trials">${TRIALS.slice(first,first+PER_MASTER).map((t,i)=>{
        const id=first+i,won=isWon(log,id),available=canStudy(log,id);
        const perfect=log.perfect.includes(t.id);
        return `<button class="order-trial" data-trial="${id}" ${available?"":"disabled"}
          data-state="${won?"done":available?"open":"closed"}">
          <span class="ordinal" ${perfect?'title="Perfect strategy" aria-label="Perfect strategy"':""}>${perfect?emblem("star"):won?"✓":short(i)}</span><span><b>${t.name}</b><small>${t.topic}</small></span>
          <span class="order-arrow">${available?"›":icon("lock")}</span></button>`;
      }).join("")}</div>
      <div class="order-footer">
        <button class="btn line small order-chat">Talk to ${m.name}</button>
        ${got?'<button class="btn line small order-tale">Memory</button>':`<span>${open?`${Math.min(score(log,index),FOR_DROP)} / ${FOR_DROP} to a drop`:"Floor locked"}</span>`}
        ${finale?`<button class="btn rune order-finale">${log.finale?"Replay the dawn":"Call Old When"} ›</button>`:
          nextTeacher>=0&&nextTeacher!==guide?`<button class="btn rune order-recommend">Go to ${COUNCIL[nextTeacher].name} ›</button>`:
          next!==-1?`<button class="btn rune order-recommend">${log.wins.length?"Next duel":"First duel"} ›</button>`:""}
      </div>`;
    for(const b of leaf.querySelectorAll<HTMLButtonElement>(".teacher"))b.onclick=()=>{
      const i=Number(b.dataset.teacher);
      if(i!==guide){play("page",{vol:.43});hall(i);}
    };
    for(const b of leaf.querySelectorAll<HTMLButtonElement>(".order-trial"))b.onclick=()=>openTrial(Number(b.dataset.trial));
    const go=find(".order-recommend");
    if(go)go.onclick=()=>nextTeacher===guide?openTrial(next):hall(nextTeacher);
    find(".order-chat").onclick=()=>o.talk(guide);
    if(got)find(".order-tale").onclick=()=>memory(guide);
    if(finale)find(".order-finale").onclick=()=>ending();
  }
  function openTrial(i:number){
    if(!canStudy(log,i))return;
    guide=masterOf(i);
    log.current=i;
    store.changed();
    play("page",{vol:.47});
    reset("duel",TRIALS[i].name,`${COUNCIL[guide].name} · Duel ${short(i%PER_MASTER)} · ${TRIALS[i].topic}`);
    cleanup=duel({i,root,arena,runner:o.runner,codex:o.codex,won:r=>o.won(masterOf(i),r.first,r.drop),advance:()=>{
      if(restoredDrop(log,guide)&&!log.tales.includes(COUNCIL[guide].id)){memory(guide);return;}
      const next=recommend(log);
      if(next>=0 && masterOf(next)===guide)openTrial(next);
      else hall(next<0?guide:masterOf(next));
    }});
  }
  function memory(index:number){
    guide=index;
    const m=COUNCIL[guide];
    reset("story",m.art+" drop","A memory of the Order · "+m.name);
    log.tales=[...new Set([...log.tales,m.id])];
    store.changed();
    sfx.solved();
    caption.innerHTML=`<div class="order-speaker"><b>${m.name}</b><span>${m.title}</span></div>
      <p class="order-line">${esc(m.secret)}</p>`;
    leaf.innerHTML=`<div class="order-inscription">${pin(guide,true)}
      <div class="order-overline">${drops(log)} / 7 memories</div>
      <h3>${m.art} drop</h3>
      <p>${esc(m.parting)}</p></div>
      <div class="order-path">${COUNCIL.map((_,i)=>`<span class="${restoredDrop(log,i)?"found":""}">${pin(i,true)}</span>`).join("")}</div>
      <button class="btn rune order-next">Scene ${guide+1} · ${STORY[guide].title} ›</button>`;
    find(".order-next").onclick=()=>o.scene(guide);
  }
  function ending(){
    guide=last;
    reset("ending","The first tomorrow","Order of the Venom · The sky clock");
    log.finale=true;
    store.changed();
    let u=matchMedia("(prefers-reduced-motion: reduce)").matches?1:0;
    glass.innerHTML=`<div class="order-the-end"><span>The hands move again</span><b>Tomorrow</b></div>
      <button class="btn line small order-skip">Skip ›</button>`;
    caption.innerHTML=`<div class="order-speaker"><b>${o.keepsakes?"Pip":"Noon"}</b><span>First light</span></div><p class="order-line"></p>`;
    leaf.innerHTML=`<button class="btn small line order-rewatch">Watch again</button>
      <button class="btn rune order-return">Back to Offby</button>`;
    function draw(){
      arena.dawn(u);
      const finished=u>=1;
      find(".order-the-end").classList.toggle("appear",u>.77);
      find(".order-skip").hidden=finished;
      find(".order-rewatch").hidden=!finished;
      find(".order-line").textContent=o.keepsakes?
        u<.34?"Wait. That sound. I know that sound.":u<.74?"Old When! She’s carrying seven whole mornings on her back!":
        "I was thinking we might go for a walk tomorrow. Just because we can.":
        u<.34?"Listen. One turn of the wheel.":u<.74?"There she is. Old When, mother of the little hours.":
        "That’s the morning bell. I haven’t heard the second note in a very long time.";
    }
    find(".order-skip").onclick=()=>{u=1;draw();};
    find(".order-rewatch").onclick=()=>{u=0;draw();};
    find(".order-return").onclick=()=>o.scene(STORY.length-1);
    arena.advance=dt=>{
      if(u>=1)return;
      const old=u;u=Math.min(1,u+dt/10.35);
      if(old<.34&&u>=.34)play("glass",{vol:.51,rate:.82});
      if(old<.77&&u>=.77)sfx.solved();
      draw();
    };
    draw();
  }
  find(".close").onclick=o.close;
  root.addEventListener("sheet:close",()=>{
    retired=true;
    cleanup?.();
    arena.destroy();
  },{once:true});
  if(o.trial!==undefined && canStudy(log,o.trial))openTrial(o.trial);
  else hall(guide);
  return root;
}
