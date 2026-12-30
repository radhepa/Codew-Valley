import type { PythonRunner } from "../python/runner.ts";
import { sfx, play } from "../game/audio.ts";
import { store } from "../state.ts";
import { el, esc } from "../ui/md.ts";
import { icon } from "../ui/icons.ts";
import { logbook, reach, suggested } from "./journal.ts";
import { PATHS, PER_REGION, REGIONS, gateAt, isGate, available } from "./paths.ts";
import { field, firstFrame, type Footprint } from "./model.ts";
import { crest, FOX_SIGN } from "./emblems.ts";
import { lesson } from "./lesson.ts";
import { Theatre } from "./stage.ts";
import "./wilds.css";
import { folio, workshop } from "./workshop.ts";
import { customKey, nameOf } from "./blueprint.ts";

interface WildOptions {
  runner:PythonRunner;
  close:()=>void;
  codex:(page:string)=>void;
  onSolve:(index:number)=>string;
  withPip:boolean;
  trail?:number|"workshop";
}

const cards=[
  field(">.*H"),
  field(">.~.H"),
  field(">k.DH"),
  field(">.*.H"),
  field(">*~.H"),
];

export function lanternwild(o:WildOptions) {
  const root=el(`<div class="sheet modal wilds" role="dialog" aria-label="The Lanternwild">
    <div class="modal-head">
      <span class="mark">${FOX_SIGN}</span>
      <div class="titles"><h2></h2><div class="eyebrow"></div></div>
      <button class="btn small gold wild-workshop">Workshop</button>
      <button class="btn small line wild-back" hidden>‹ Trails</button>
      <button class="close" aria-label="Close">${icon("close")}</button>
    </div>
    <div class="wild-body">
      <div class="wild-view"><div class="wild-stage"></div><div class="wild-horizon"></div></div>
      <div class="wild-watch"></div>
      <div class="wild-page"></div>
    </div>
  </div>`);
  const find=<E extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<E>(s)!;
  const back=find<HTMLButtonElement>(".wild-back");
  const stage=new Theatre(find(".wild-stage"));
  const plate=find(".wild-horizon"), watch=find(".wild-watch"), page=find(".wild-page");
  const book=logbook();
  let region=Math.floor(book.current/PER_REGION);
  let leavePage:(()=>void)|undefined;

  function show(view:string,name:string,sub:string) {
    leavePage?.();
    leavePage=undefined;
    stage.advance=undefined;
    root.dataset.mode=view;
    find(".titles h2").textContent=name;
    find(".titles .eyebrow").textContent=sub;
    find(".wild-body").scrollTop=0;
    back.hidden=view==="map";
    find(".wild-workshop").hidden=view!=="map";
    back.textContent="‹ Trails";
    back.onclick=()=>map(region);
    plate.replaceChildren();
    watch.replaceChildren();
    page.replaceChildren();
    page.scrollTop=0;
    root.style.setProperty("--season",REGIONS[region].color);
  }

  function map(r:number){
    region=r;
    const ch=REGIONS[r];
    const gate=gateAt(r), seen=book.solved.includes(PATHS[gate].id);
    const count=PATHS.filter(p=>book.best[p.id] && book.best[p.id]<=p.par).length;
    const first=gate-PER_REGION+1;
    const sealed=first>0&&!book.solved.includes(PATHS[first-1].id);
    const story=seen?ch.restored:ch.introduction;
    show("map","The Lanternwild",`${book.solved.length} / ${PATHS.length} trails  ·  ${count} gold ${count===1?"leaf":"leaves"}`);
    if(seen && r===4) stage.sunCourt(1);
    else stage.setBoard(cards[r],r);
    plate.innerHTML=`<div class="wild-callout"><span>Region ${r+1} · ${ch.subject}</span><b>${ch.name}</b></div>`;
    watch.innerHTML=`<div class="wild-quote">
      <div><span class="wild-kicker">${seen?"Asha’s journal":"Asha · Orchard keeper"}</span>
      <p>${sealed?`Finish the arch in ${REGIONS[r-1].name} to follow Wick here.`:esc(story)}</p></div>
      ${seen?`<button class="btn small line wild-revisit">Replay scene</button>`:""}
      </div>`;
    if(seen) find(".wild-revisit").onclick=()=>scene(r);
    page.innerHTML=`<div class="wild-tabs" aria-label="Regions">
      ${REGIONS.map((reg,i)=>`<button class="btn ${i===r?"gold":"line"}" title="${reg.name}" aria-label="${reg.name}" aria-pressed="${i===r}">${crest(i)}<span>${i+1}</span></button>`).join("")}
      </div>
      <div class="wild-list"></div>
      <div class="wild-caption">${seen?"Seal restored · Replay any trail":sealed?"Preview · This region is still asleep":!book.solved.length?"Begin with A pair of pawprints to unlock the other trails.":reach(gate,book.solved)?"Finish any three trails to open the region’s arch.":"The arch is open. Finish the last trail to light the seal."}</div>`;
    page.querySelectorAll<HTMLButtonElement>(".wild-tabs button").forEach((btn,i)=>btn.onclick=()=>{play("page",{vol:.48});map(i);});
    const list=find(".wild-list");
    const next=suggested(first);
    for(let i=first;i<=gate;i++){
      const p=PATHS[i], note=reach(i,book.solved), done=book.solved.includes(p.id);
      const gold=book.best[p.id] && book.best[p.id]<=p.par;
      const status=done?(gold?"Gold leaf":"Complete"):i===next?"Next trail":note?"Locked":"";
      const entry=el<HTMLButtonElement>(`<button class="wild-entry ${done?"done":""} ${i===next?"suggested":""} ${isGate(i)?"gate":""}"
        ${note?"disabled":""}>
        <span class="wild-number">${isGate(i)?crest(r):i-first+1}</span>
        <span><b>${esc(p.name)}</b><small>${note && isGate(i) && !sealed && book.solved.length ? note : esc(p.subject)}</small></span>
        <span class="wild-tick" title="${status}" aria-label="${status}">${note?icon("lock"):gold?crest(0):done?"✓":"›"}</span>
      </button>`);
      entry.onclick=()=>open(i);
      list.append(entry);
    }
  }
  function open(index:number){
    if(!available(index,book.solved)) return;
    region=Math.floor(index/PER_REGION);
    const path=PATHS[index];
    book.current=index;
    store.changed();
    show("code",path.name,`${REGIONS[region].name} · Trail ${index+1} of ${PATHS.length}`);
    play("page",{vol:.54});
    leavePage=lesson({
      stage, root, path, runner:o.runner, key:"wild-"+path.id, index, region, codex:o.codex,
      completed:()=>o.onSolve(index),
      next:()=>{
        if(isGate(index)) scene(region);
        else {
          const next=suggested(index+1);
          if(next>=0 && Math.floor(next/PER_REGION)===region)open(next);
          else map(region);
        }
      },
    });
  }

  function craft(){
    show("craft","Island workshop","Paint your own trail · Saved as you go");
    leavePage=workshop(root,stage,testIsland);
  }
  function testIsland(){
    const data=folio(),i=data.active,slot=data.slots[i];
    const name=nameOf(slot),key=customKey(i);
    show("code",name,`Island workshop · ${REGIONS[slot.season].name}`);
    root.style.setProperty("--season",REGIONS[slot.season].color);
    back.textContent="‹ Workshop";
    back.onclick=craft;
    leavePage=lesson({
      stage,root,runner:o.runner,key,index:-1,region:slot.season,codex:o.codex,
      path:{ id:key,name,subject:"Test your route",page:"functions",par:0,
        task:"Light every bud and reach the arch. If a tile is out of reach, change the layout in the workshop.",
        tip:"Open Commands to see what Wick can do. Use `ribbon()` to read your instructions.",
        starter:"# Guide Wick to the arch\n",fields:[slot.board],hints:["","",""] },
      completed:()=>{slot.tested=true;store.changed();return "";},
      edited:()=>{slot.tested=false;},
      next:craft,
    });
  }
  find(".wild-workshop").onclick=craft;
  function scene(r:number){
    const ch=REGIONS[r], finale=r===REGIONS.length-1;
    show("story",finale?"The orchard in the sky":ch.name,ch.crest+" seal restored");
    if(!book.witnessed.includes(ch.id)) {
      book.witnessed.push(ch.id);
      if(!finale) book.current=(r+1)*PER_REGION;
      store.changed();
    }
    sfx.pass();
    const line=o.withPip?
      ["A path of our own. And I don’t have to ask anyone to carry me. Well. Except you.",
       "Three stones. Seven stones. Same river, same rule. Do you suppose that works for stairs?",
       "If birds can live in those antlers, do you think there’s a nice warm spot for a snake?",
       "All that way with a light between his teeth. And I thought I was good at keeping my mouth shut.",
       "We can tell them what we saw up here. Or we can take them up the hill at dusk and let them see it."][r]
      :"";
    const family=finale?"The keeper wakes":ch.crest+" seal";
    const copy=finale?"You can visit Switchback again from Antler Row.":"Next · "+REGIONS[r+1].name;
    plate.innerHTML=`<div class="wild-cinema"><button class="btn small line wild-skip">Skip</button></div>`;
    watch.innerHTML=`<div class="wild-quote"><div><span class="wild-kicker">Asha</span><p>${esc(ch.restored)}</p>
      ${line?`<p><b>Pip</b> · ${esc(line)}</p>`:""}</div></div>`;
    page.innerHTML=`<div class="wild-award">${crest(r)}<h3>${family}</h3><p>${copy}</p>
      <button class="btn rune wild-next">${finale?"Back to the valley":"Follow Wick →"}</button></div>`;
    find(".wild-next").onclick=()=>finale?o.close():map(r+1);
    const diorama=field(">.*H");
    const initial=firstFrame(diorama);
    const film:Footprint[]=[initial,{...initial,action:"step",x:1},{...initial,action:"step",x:2},
      {...initial,action:"light",x:2,left:0,change:"+"},{...initial,action:"step",x:3,left:0}];
    if(!finale)stage.setBoard(diorama,r);
    let u=0;
    const skip=find<HTMLButtonElement>(".wild-skip");
    function draw(){
      if(finale) stage.sunCourt(u);
      else stage.show(film,Math.min(4,u*4.7),true);
      if(u===1) {
        stage.advance=undefined;
        skip.hidden=true;
      }
    }
    skip.onclick=()=>{u=1;draw();};
    stage.advance=dt=>{u=Math.min(1,u+dt/(finale?8.4:4.7));draw();};
    if(matchMedia("(prefers-reduced-motion: reduce)").matches) u=1;
    draw();
  }
  find(".close").onclick=o.close;
  root.addEventListener("sheet:close",()=>{
    leavePage?.();
    stage.destroy();
  },{once:true});
  if(o.trail==="workshop")craft();
  else if(o.trail!==undefined && available(o.trail,book.solved)) open(o.trail);
  else map(region);
  return root;
}
