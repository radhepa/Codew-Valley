import { createEditor } from "../ui/editor.ts";
import { warmup } from "../guide/warmup.ts";
import { esc, md } from "../ui/md.ts";
import { friendlyError } from "../ui/errors.ts";
import { sfx, play } from "../game/audio.ts";
import { store } from "../state.ts";
import type { PythonRunner } from "../python/runner.ts";
import type { Arena } from "./arena.ts";
import { emblem } from "./emblems.ts";
import { COUNCIL, masterOf } from "./council.ts";
import { ledger, record } from "./journal.ts";
import { trialKey, isWon } from "./progress.ts";
import { TRIALS } from "./syllabus.ts";
import { boutsFor } from "./moves.ts";
import { argumentsFor, initial, type Fight, type Value, type State } from "./rules.ts";

interface Options {
  i:number;
  root:HTMLElement;
  runner:PythonRunner;
  arena:Arena;
  codex(id:string):void;
  advance():void;
  won(reward:NonNullable<ReturnType<typeof record>>):void;
}
const syntax=(v:Value):string=>{
  if(typeof v==="string")return JSON.stringify(v);
  if(typeof v==="boolean")return v?"True":"False";
  if(typeof v==="number")return String(v);
  if(Array.isArray(v))return "["+v.map(syntax).join(", ")+"]";
  return "{"+Object.entries(v).map(([k,val])=>syntax(k)+": "+syntax(val)).join(", ")+"}";
};
const call=(args:Value[])=>"cast("+args.map(syntax).join(", ")+")";
const rates=[1,2,4,.5];
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const stacked=()=>matchMedia("(max-width:900px),(max-height:538px)").matches;
const units=(n:number,word:string)=>`${n} ${word}${n===1?"":"s"}`;
const badge=(value:number,symbol:"star"|"heart")=>`<span class="order-pips" aria-label="${units(value,symbol)}">${emblem(symbol).repeat(value)}</span>`;

export function duel({i,root,arena,runner,codex,advance,won}:Options) {
  const trial=TRIALS[i],key=trialKey(i),master=COUNCIL[masterOf(i)];
  const log=ledger(),repeat=isWon(log,i);
  let bouts=boutsFor(i),fights:Fight[]=[],bout=0,rate=0;
  let done=false,busy=false,playing=false,retired=false,job=0,attempts=0;
  let time=0,last=-1,oldHit=false;
  let reward:ReturnType<typeof record>;
  const find=<E extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<E>(s)!;
  const btn=(s:string)=>find<HTMLButtonElement>(s);
  const paper=find(".order-leaf"),plate=find(".order-plate"),caption=find(".order-caption");
  const charged=bouts[0].charge!==undefined;
  plate.innerHTML=`<div class="order-standings">
    <div><span>You</span><span class="order-health"></span></div>
    <div class="order-meter" ${charged?"":"hidden"}></div>
    <div><span>${master.name}</span><span class="order-points"></span></div>
    </div>`;
  caption.innerHTML=`<div class="order-timeline">
      <button class="order-play" aria-label="Play" title="Play or pause" disabled>▶</button>
      <button class="order-prev" title="Previous turn" aria-label="Previous turn" disabled>‹</button>
      <input class="order-clock" type="range" step="0.01" min="0" max="1" value="0" aria-label="Turn replay" disabled>
      <button class="order-step" title="Next turn" aria-label="Next turn" disabled>›</button>
      <button class="order-speed" title="Replay speed">1×</button>
      <button class="order-inspect">Inspect</button>
    </div>
    <div class="order-output">
      <div class="order-report" aria-live="polite"></div>
      <button class="btn rune order-continue" hidden>Continue ›</button>
    </div>`;
  paper.innerHTML=`<div class="order-task">${md(trial.task)}</div>
    <div class="order-tools">
      <button class="order-book">Spells</button>
      <button class="order-hint">Hint</button>
      <button class="order-codex">Codex</button>
      <button class="order-reset">Reset</button></div>
    <div class="order-editor"></div>
    <div class="order-controls">
      <div class="order-tabs" role="group" aria-label="Choose a bout">${bouts.map((_,n)=>`<button data-bout="${n}">${n+1}</button>`).join("")}</div>
      <button class="order-deal" title="Practise a fresh deal" ${repeat&&i>0?"":"hidden"}>Remix</button>
      <button class="btn rune order-run" title="Run all bouts (Ctrl + Enter)">Cast spell</button>
    </div>
    <div class="order-overlay" hidden>
      <div class="order-overlay-head"><h3></h3><button class="btn line small order-dismiss">Back</button></div>
      <section></section>
    </div>`;
  const overlay=find(".order-overlay"),article=find(".order-overlay section");
  const clock=find<HTMLInputElement>(".order-clock"),report=find(".order-report");
  const toggles=Array.from(paper.querySelectorAll<HTMLButtonElement>("[data-bout]"));
  const go=btn(".order-continue"),run=btn(".order-run"),start=btn(".order-play");
  const prev=btn(".order-prev"),step=btn(".order-step");
  // Match the Workbench. Keep the first token on its numbered line, even
  // when a deeply indented expression is wider than the editor.
  const editor=createEditor(find(".order-editor"),store.data.drafts[key]??trial.starter,edit,execute);
  const battle=()=>bouts[bout],history=()=>fights[bout]?.turns??[];
  function message(title:string,body:string,tone="",clue?:string){
    report.className="order-report "+tone;
    report.innerHTML=`<strong>${esc(title)}</strong><div>${esc(body)}</div>`+
      (clue===undefined?"":`<div class="order-clue">${esc(clue)}</div>`);
    report.scrollTop=0;
  }
  function showScore(s:State){
    find(".order-health").innerHTML=badge(s.hearts,"heart")+
      `<span class="order-spent">${emblem("heart").repeat(3-s.hearts)}</span>`;
    find(".order-points").innerHTML=`${emblem("star")} ${s.stars} / ${battle().target}`;
    if(charged)find(".order-meter").innerHTML=`Charge ${[0,1,2].map(n=>`<span class="${n<s.charge?"full":""}"></span>`).join("")}`;
  }
  function pause(){
    playing=false;
    start.textContent="▶";
    start.setAttribute("aria-label","Play");
  }
  function playFrom(){
    if(!history().length)return;
    if(time>=history().length-.001)seek(0);
    playing=true;
    start.textContent="Ⅱ";
    start.setAttribute("aria-label","Pause");
  }
  function seek(t:number,force=false){
    const turns=history();
    const n=turns.length;
    time=Math.max(0,Math.min(t,n));
    const at=n?Math.min(Math.floor(time),n-1):0;
    const u=time-at;
    const turn=turns[at];
    const hit=u>=.565;
    arena.paint(turn,u);
    clock.value=String(time);
    prev.disabled=!n||time<=.001;
    step.disabled=!n||time>=n-1+.68;
    if(!force&&last===at&&oldHit===hit)return;
    last=at;oldHit=hit;
    const state=turn?(hit?turn.after:turn.start):initial(battle());
    showScore(state);
    if(!turn){
      editor.markStep(null);
      message(`Bout ${bout+1} · ${units(battle().target,"star")} to win`,
        `First call  ${call(argumentsFor(battle(),0,state))}`);
      return;
    }
    editor.markStep(turn.reply.line||null,stacked());
    const {won,stopped}=fights[bout],{stars}=turn.after;
    const lost=hit&&at===n-1&&stopped&&!won;
    message(`${at+1}/${n} · cast(…) → ${turn.reply.returned}`,
      turn.note+(lost?`\nBout lost: ${stars} of ${units(battle().target,"star")}. ${stopped}. Look for a turn that could have gone better.`:""),
      lost||["fizzle","miss","draw"].includes(turn.impact)?"error":"good",lost?"":call(turn.args));
    if(playing&&hit) {
      if(turn.impact==="counter"||turn.impact==="burst")play("glass",{vol:.23,rate:turn.impact==="burst"?.91:1.38});
      else play("cloth",{vol:.52,rate:.67});
    }
    if(done&&hit&&at===n-1&&reward){
      message(reward.drop?master.art+" drop earned":reward.first?"All bouts won":"Strategy verified",
        trial.praise+(reward.qty?` +${reward.qty} wood and +${reward.qty} stone.`:""),"good");
    }
  }
  function select(n:number,auto=false){
    pause();
    bout=n;
    const turns=history();
    clock.max=String(turns.length||1);
    clock.disabled=start.disabled=!turns.length;
    toggles.forEach((b,k)=>{
      b.dataset.outcome=!fights[k]?"":fights[k].won?"passed":"missed";
      b.setAttribute("aria-pressed",String(k===n));
      const result=!fights[k]?"":fights[k].won?" · Won":" · Review";
      b.title="Bout "+(k+1)+result;
      b.setAttribute("aria-label",b.title);
      b.textContent=String(k+1);
    });
    if(auto&&reduced()&&turns.length){
      const bad=turns.findIndex(t=>["miss","draw","fizzle"].includes(t.impact));
      seek(!done&&bad>=0?bad+.68:turns.length,true);
    }else {
      seek(0,true);
      if(auto&&turns.length)playFrom();
    }
  }
  function setBusy(value:boolean){
    busy=value;
    run.textContent=value?"Stop":"Cast spell";
    run.classList.toggle("red",value);
    run.classList.toggle("rune",!value);
    const remix=btn(".order-deal");
    if(remix)remix.disabled=value;
  }
  function reset(){
    fights=[];done=false;reward=undefined;
    editor.markError(null);
    go.hidden=true;
    select(bout);
  }
  function edit(source:string){
    if(retired)return;
    store.data.drafts[key]=source;
    store.changed();
    const interrupted=busy;
    if(interrupted){job++;runner.stop();setBusy(false);}
    if(interrupted||fights.length||report.classList.contains("error")){
      // CodeMirror cannot dispatch a mark change inside its own edit.
      const request=job;
      queueMicrotask(()=>{if(!retired&&job===request)reset();});
    }
  }
  async function execute(){
    if(busy){runner.stop();return;}
    if(retired||runner.isRunning||!overlay.hidden)return;
    const request=++job;
    reset();
    setBusy(true);
    message("Reading your spell","The same function will play every bout.");
    const code=editor.get();
    try{
      const r=await runner.run(code,[],{duels:bouts,timeoutMs:7000});
      if(retired||request!==job)return;
      fights=r.fights??[];
      if(r.status==="interrupted"||r.status==="timeout"||r.status==="crashed"){
        message("Duel stopped",r.status==="timeout"?"The strategy took too long. Check whether each loop or recursive call moves closer to a stopping point.":"Your draft is safe. Cast again when you’re ready.","error");
        return;
      }
      const failed=fights.findIndex(f=>!f.won);
      if(r.status==="ok")reward=record(i,bouts,fights);
      done=!!reward;
      if(reward)won(reward);
      const incomplete=fights.length!==bouts.length || fights.some(f=>!f.stopped);
      const which=r.error||incomplete?Math.max(0,fights.length-1):failed>=0?failed:bout;
      select(which,!r.error&&!incomplete);
      if(r.error){
        const err=friendlyError(r.error,code);
        editor.markError(r.error.line);
        const turn=history().length;
        const clue=turn<battle().moves.length?call(argumentsFor(battle(),turn,history().at(-1)?.after??initial(battle()))):"";
        message(r.error.line?`${err.title} · line ${r.error.line}`:err.title,
          (r.error.line?err.explain.replaceAll("`",""):r.error.message)+(clue?`  Call  ${clue}`:""),"error");
        sfx.fail();
      }else if(incomplete){
        message("The spell ended early","Keep cast running until it returns a spell. Check any exit() calls.","error");
      }else if(reward){
        go.hidden=false;
        if(i>0)btn(".order-deal").hidden=false;
        go.textContent=reward.drop?"Memory ›":"Continue ›";
        if(reward.first)sfx.solved();else sfx.pass();
      }else sfx.fail();
      if(stacked())find(".order-body").scrollTop=0;
    }catch(e){
      if(!retired&&request===job)message("Python paused",e instanceof Error?e.message:"Try casting again.","error");
    }finally{if(!retired&&request===job)setBusy(false);}
  }
  function reveal(title:string,html:string){
    pause();
    overlay.hidden=false;
    find(".order-overlay-head h3").textContent=title;
    article.innerHTML=html;
    article.scrollTop=0;
    btn(".order-dismiss").focus({preventScroll:true});
    if(stacked())overlay.scrollIntoView({block:"nearest"});
  }
  function dismiss(){
    overlay.hidden=true;
    editor.focus();
  }
  function hint(next=false){
    const n=Math.min(3,Math.max(1,(store.data.hints[key]??0)+(next?1:0)));
    store.data.hints[key]=n;
    store.changed();
    reveal(`Hints · ${n} of 3`,trial.hints.slice(0,n).map((s,i)=>`<p><b>${i+1}. </b>${md(s)}</p>`).join("")+
      (n<3?'<button class="btn gold order-more">Another hint</button>':""));
    if(n<3)find(".order-more").onclick=()=>hint(true);
  }
  const inspect=()=>{
    const turns=history(),n=turns.length;
    const count=battle().moves.length;
    const index=n?Math.min(last,n-1):0;
    reveal(`Bout ${bout+1} · Turn record`,
      `<p>Reach ${units(battle().target,"star")} in ${units(count,"turn")}. ${!n?"Cast your spell to see its decisions.":esc(fights[bout].stopped)}</p>`+
      battle().moves.map(({attack},k)=>{
        const f=turns[k];
        const clues=f?.args??argumentsFor(battle(),k,turns[k-1]?.after??initial(battle()));
        if(!f&&k>n&&charged)return "";
        return `<section class="order-log" data-log="${k}" ${k===index?'aria-current="step"':""}>
          <button class="order-jump" ${f?"":"disabled"}>
          <b>${k+1}. </b><code>${esc(call(clues))}</code>
          ${f?`<span>Line ${f.reply.line} → ${esc(f.reply.returned)}</span>`:""}</button>
          ${!f?"":`<div class="order-log-body">${emblem(attack)} ${master.name} sent ${attack}. ${esc(f.note)}
            <div>${units(f.after.stars,"star")} · ${units(f.after.hearts,"heart")}${charged?` · ${f.after.charge} charge`:""}</div>
            <dl>${Object.entries(f.reply.locals).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
            ${f.reply.output?`<pre>${esc(f.reply.output)}</pre>`:""}</div>`}
        </section>`;
      }).join(""));
    for(const b of article.querySelectorAll<HTMLButtonElement>(".order-jump")){
      b.onclick=()=>{
        const k=Number(b.parentElement!.dataset.log);
        dismiss();seek(k+.68,true);
        if(stacked())find(".order-body").scrollTop=0;
      };
    }
    const now=article.querySelector<HTMLElement>("[aria-current]");
    if(now&&index>0)article.scrollTop=now.offsetTop-article.offsetTop-8;
  };
  btn(".order-book").onclick=()=>{
    const rows:[string,string,string][]=[
      ["leaf","fire","Fire burns leaf."],["fire","rain","Rain puts out fire."],["rain","leaf","Leaf drinks rain."],
    ];
    reveal("The spellbook",`<p>Return a spell as lowercase text. The tower calls your function once per turn and starts your program fresh for each bout.</p>
      <table><thead><tr><th>Incoming</th><th>Return</th></tr></thead><tbody>${rows.map(([a,b,tip])=>
        `<tr title="${tip}"><td>${emblem(a as "leaf")} ${a}</td><td>${emblem(b as "leaf")} <code>"${b}"</code></td></tr>`).join("")}
      </tbody></table>
      <p>A counter earns one star. Equal elements cancel. A losing spell costs one heart. You need a heart left to win.</p>
      ${charged?`<h4>Charge</h4><p>Start each turn with the charge shown above the ring. A counter adds 1, up to 3.</p>
        <p>${emblem("nova")} <code>"nova"</code> spends all 3 charge to earn 2 stars, or 3 against a veil. Only nova can beat a veil.</p>
        <p>${emblem("focus")} <code>"focus"</code> trades a heart for 2 charge, up to 3. You score no stars that turn.</p>`:""}
      <h4>Try a thought out loud</h4>
      <p>Use <code>print()</code> inside your function. Inspect shows the result for each turn alongside its variables. Keep your <code>return</code> too.</p>`);
  };
  btn(".order-hint").onclick=()=>hint();
  btn(".order-inspect").onclick=inspect;
  btn(".order-codex").onclick=()=>{pause();codex(trial.page);};
  btn(".order-dismiss").onclick=dismiss;
  btn(".order-reset").onclick=()=>{
    reveal("Return to the starter?",`<p>This replaces this duel’s code. Your victories stay in the book. Undo in the editor restores your last draft.</p>
      <button class="btn red order-replace">Use starter</button>`);
    btn(".order-replace").onclick=()=>{editor.set(trial.starter);dismiss();};
  };
  function keydown(e:KeyboardEvent){
    if(e.key==="Escape"&&!overlay.hidden){
      e.preventDefault();e.stopPropagation();dismiss();
    }
  }
  root.addEventListener("keydown",keydown);
  const deal=btn(".order-deal");
  if(i>0)deal.onclick=()=>{
    const n=++attempts;
    let seed=Date.now()%100000+n;
    const previous=JSON.stringify(bouts);
    do{bouts=boutsFor(i,seed++);}while(JSON.stringify(bouts)===previous);
    reset();
    play("page",{vol:.45});
    message("Remix "+n,"Play another deal with the same rules. First call  "+call(argumentsFor(battle(),0,initial(battle()))));
  };
  run.onclick=execute;
  go.onclick=advance;
  start.onclick=()=>playing?pause():playFrom();
  prev.onclick=()=>{
    pause();
    const current=Math.min(Math.floor(time),history().length-1);
    seek(current<1?0:current-1+.68);
  };
  step.onclick=()=>{
    pause();
    const current=Math.floor(time);
    seek(current+(time-current<.679?.68:1.68));
  };
  clock.oninput=()=>{pause();seek(Number(clock.value));};
  btn(".order-speed").onclick=()=>{
    rate=(rate+1)%rates.length;
    btn(".order-speed").textContent=rates[rate]+"×";
  };
  toggles.forEach((b,k)=>b.onclick=()=>select(k));
  arena.advance=dt=>{
    if(!playing||retired)return;
    seek(time+dt*rates[rate]/1.26);
    if(time>=history().length)pause();
  };
  select(0);
  const leaveLesson=warmup({root,key,codex,pause,fresh:!repeat&&!Object.hasOwn(store.data.drafts,key)});
  return ()=>{
    leaveLesson();
    retired=true;
    root.removeEventListener("keydown",keydown);
    if(busy)runner.stop();
    editor.view.destroy();
  };
}
