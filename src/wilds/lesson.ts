import { createEditor } from "../ui/editor.ts";
import { warmup } from "../guide/warmup.ts";
import { friendlyError } from "../ui/errors.ts";
import { esc, md } from "../ui/md.ts";
import type { PythonRunner } from "../python/runner.ts";
import { sfx, play } from "../game/audio.ts";
import { store } from "../state.ts";
import { DELTA, HEADINGS, GLYPHS, firstFrame, readTiles, checkJourney, type Footprint, type Journey } from "./model.ts";
import { type Path, isGate } from "./paths.ts";
import { stamp } from "./journal.ts";
import type { Theatre } from "./stage.ts";

interface Lesson {
  stage:Theatre;
  root:HTMLElement;
  runner:PythonRunner;
  index:number;
  region:number;
  path:Path;
  key:string;
  codex:(page:string)=>void;
  next:()=>void;
  completed:()=>string;
  edited?:()=>void;
}

const calls=[
  ["step()","Walk one tile. A count such as step(3) walks three."],
  ["left()","Turn a quarter turn left. Stay on this tile."],
  ["right()","Turn a quarter turn right. Stay on this tile."],
  ["light()","Open the pink bud under Wick’s paws."],
  ["hop()","Jump over one water tile onto dry ground."],
  ["ahead()","Name the tile in front. Also try ahead(\"right\"), ahead(\"left\") or ahead(\"back\")."],
  ["can_step()","True if you can walk forward. Takes the same sides as ahead()."],
  ["here()","Name the tile Wick is standing on."],
  ["remaining()","Count the unopened flowers."],
  ["heading()","One of \"north\", \"east\", \"south\", \"west\"."],
  ["position()","A pair (x, z). The top left is (0, 0). Move east to increase x and south to increase z."],
  ["peek(0, 0)","Read the tile at (x, z) without moving."],
  ["ribbon()","Read the text tied to this island, or an empty string."],
];
const speeds=[1,2,4,8];
const titles:Record<Footprint["action"],string>={
  start:"Start",step:"Step",left:"Left",right:"Right",light:"Light",hop:"Hop",blocked:"Blocked",
};
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;

export function lesson(o:Lesson){
  const {stage,root,path,runner,index,region,key}=o;
  const custom=index<0;
  let fieldIndex=0, cursor=0, last=-1, speed=0, ticket=0;
  let destroyed=false, busy=false, playing=false, won=false;
  let trips:Journey[]=[], frames=[firstFrame(path.fields[0])];
  const query=<E extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<E>(s)!;
  const btn=(s:string)=>query<HTMLButtonElement>(s);
  const plate=query(".wild-horizon");
  const watch=query(".wild-watch"), pane=query(".wild-page");
  const islands=path.fields.length;
  const hasMany=islands>1;
  const title=hasMany?`One program must work on all ${islands} islands.`:"";
  plate.innerHTML=`<div class="wild-switch" aria-label="Islands">${hasMany?path.fields.map((_,i)=>
    `<button data-island="${i}" aria-label="Island ${i+1}">${i+1}</button>`).join(""):""}</div>
    <button class="wild-orient" title="Read the tiles as text" aria-pressed="false">Tile list</button>
    <div class="wild-ribbon"></div><div class="wild-tile" hidden></div><div class="wild-text" hidden></div>`;
  watch.innerHTML=`<div class="wild-track">
      <button class="wild-play" aria-label="Play" title="Play or pause">▶</button>
      <button class="wild-prev" aria-label="Previous move" title="Previous move">‹</button>
      <input type="range" min="0" max="0" value="0" step="1" aria-label="Move in the replay">
      <button class="wild-fwd" aria-label="Next move" title="Next move">›</button>
      <button class="wild-speed" aria-label="Change replay speed">1×</button>
      <span class="wild-counter"></span></div>
    <div class="wild-readings"></div>
    <div class="wild-bottom">
      <div class="wild-note" role="status"></div>
      <button class="wild-continue btn rune" hidden></button>
    </div>`;
  pane.innerHTML=`<div class="wild-task"><div class="wild-kicker">${esc(path.subject)}</div>
      <div>${md(path.task)} ${hasMany?`<strong>${title}</strong>`:""}</div>
      <div class="wild-tip">${md(path.tip)}</div></div>
    <div class="wild-tools">
      <button class="wild-ref">Commands</button>
      ${custom?"":'<button class="wild-hint">Hint</button>'}
      <button class="wild-codebook">Codex</button>
      <button class="wild-reset">Reset</button>
    </div>
    <div class="wild-edit"></div><div class="wild-actions">
      <small class="wild-par"></small><button class="btn rune wild-run">Run Python</button>
    </div>
    <div class="wild-help" hidden><div><h3></h3><button class="btn small line">Back to code</button></div><section></section></div>`;
  const run=btn(".wild-run"), range=query<HTMLInputElement>(".wild-track input");
  const go=btn(".wild-continue"), start=btn(".wild-play"), help=query(".wild-help");
  const readings=query(".wild-readings"), info=query(".wild-note"), tile=query(".wild-tile");
  const editor=createEditor(query(".wild-edit"),store.data.drafts[key]??path.starter,changed,execute);
  const islandButtons=Array.from(plate.querySelectorAll<HTMLButtonElement>("[data-island]"));
  const grid=query(".wild-text"),par=query(".wild-par");
  const current=()=>path.fields[fieldIndex];

  function changed(source:string){
    if(destroyed) return;
    store.data.drafts[key]=source;
    o.edited?.();
    store.changed();
    if(busy){ticket++; runner.stop(); setBusy(false);}
    if(trips.length || won || info.classList.contains("error")){
      trips=[];
      won=false;
      select(fieldIndex);
      message("Draft saved","Run again to see your changes.");
    }
  }
  function message(head:string,body:string,tone="",output="") {
    info.className="wild-note "+tone;
    info.replaceChildren();
    const h=document.createElement("strong");
    h.textContent=head;
    info.append(h,document.createTextNode(body));
    if(output){
      const pre=document.createElement("pre");
      pre.textContent=output;
      info.append(pre);
    }
    info.scrollTop=0;
  }
  function setBusy(value:boolean) {
    busy=value;
    run.textContent=value?"Stop":"Run Python";
    run.classList.toggle("red",busy);
    run.classList.toggle("rune",!busy);
    run.setAttribute("aria-label",value?"Stop":"Run Python (Ctrl + Enter)");
    run.title=value?"Stop this program":"Ctrl + Enter";
  }

  function actions(f:Footprint){
    const state=readTiles(current(),frames,Math.floor(cursor));
    const width=current().rows[0].length;
    const [dx,dz]=DELTA[f.dir];
    const x=f.x+dx,z=f.z+dz;
    const char=x>=0&&x<width?state[z*width+x]:undefined;
    const next=char?GLYPHS[char]:"edge";
    const place=GLYPHS[state[f.z*width+f.x]];
    const vars=Object.entries(f.values).map(([k,v])=>`<code>${esc(k)} = ${esc(v)}</code>`);
    readings.innerHTML=`<strong>${f.line?`L${f.line} · `:""}${titles[f.action]}</strong>
      <span>(${f.x}, ${f.z}) ${HEADINGS[f.dir]}</span><span>Here · ${place}</span>
      <span>Ahead · ${next}</span><span>Buds · ${f.left}</span>${f.keys?`<span>Keys · ${f.keys}</span>`:""}${vars.join("")}`;
    if(!grid.hidden){
      grid.innerHTML=current().rows.map((r,k)=>`<div><b>Row ${k}</b> ${[...r].map((_,i)=>{
        const place=GLYPHS[state[k*width+i]];
        return k===f.z&&i===f.x?`<strong>Wick · ${place} (${HEADINGS[f.dir]})</strong>`:place;
      }).join(" · ")}</div>`).join("");
    }
  }

  function draw(animate=false) {
    const length=frames.length-1, at=Math.floor(cursor);
    stage.show(frames,cursor,won || !!trips[fieldIndex]?.passed);
    if(at===last) return;
    last=at;
    const f=frames[at];
    range.value=String(at);
    query(".wild-counter").textContent=`${at}/${length}`;
    btn(".wild-prev").disabled=!at;
    btn(".wild-fwd").disabled=at===length;
    start.disabled=!length;
    range.disabled=!length;
    if(!destroyed) editor.markStep(f.line || null);
    actions(f);
    if(animate && speed<3 && at) {
      if(f.action==="light"||f.change==="."||f.action==="hop") play("wet",{rate:1.53,vol:.33});
      else if(f.action==="step") play("grass",{rate:1.32,vol:.36});
      else if(f.action==="blocked") sfx.fail();
    }
  }
  function pause() {
    playing=false;
    start.textContent="▶";
    start.setAttribute("aria-label","Play");
  }
  function seek(to:number){
    pause();
    cursor=Math.max(0,Math.min(frames.length-1,to));
    draw();
  }
  function toggle() {
    if(playing) {pause();return;}
    if(cursor>=frames.length-1) seek(0);
    playing=true;
    start.textContent="Ⅱ";
    start.setAttribute("aria-label","Pause");
  }
  function select(id:number,replay=false,clear=true) {
    fieldIndex=id;
    const trip=trips[id], board=current();
    stage.setBoard(board,region);
    frames=trip?.frames.length?trip.frames:[firstFrame(board)];
    range.max=String(frames.length-1);
    last=-1;
    cursor=0;
    pause();
    tile.hidden=true;
    const ribbon=query(".wild-ribbon");
    ribbon.hidden=!board.ribbon;
    ribbon.textContent="Ribbon · "+(board.ribbon??"");
    islandButtons.forEach((b,i)=>{
      b.setAttribute("aria-pressed",String(id===i));
      b.classList.toggle("lit",!!trips[i]?.passed);
      b.classList.toggle("miss",!!trips[i]&&!trips[i].passed);
      b.title=`Island ${i+1}${trips[i]?(trips[i].passed?" · passed":" · try again"):""}`;
      b.setAttribute("aria-label",b.title);
    });
    if(clear) {
      go.hidden=!won;
      if(trip) {
        const tag=hasMany?`Island ${id+1} · `:"";
        message(tag+(trip.passed?"Arch reached":"Try again"),trip.reason,trip.passed?"good":"error",trip.output);
      } else if(trips.length) message("No replay","An earlier island stopped the program. Fix the error and run again.");
    }
    // CodeMirror's change callback runs inside its own dispatch.
    if(!replay && !trips.length) {
      const stamp=ticket;
      queueMicrotask(()=>{if(!destroyed&&stamp===ticket)draw();});
    } else {
      if(replay && reduced()) cursor=frames.length-1;
      draw();
      if(replay && !reduced() && frames.length>1) toggle();
    }
  }

  async function execute() {
    if(busy){ runner.stop();return; }
    if(destroyed || runner.isRunning) return;
    const source=editor.get(), id=++ticket;
    pause();
    editor.markError(null);
    editor.markStep(null);
    go.hidden=true;
    won=false;
    setBusy(true);
    message("Running…",hasMany?`Checking all ${islands} islands.`:"Wick is listening.");
    try {
      const result=await runner.run(source,[],{trails:path.fields,timeoutMs:6000});
      if(destroyed||id!==ticket) return;
      const timed=result.status==="timeout";
      if(timed||result.status==="interrupted") {
        trips=[];
        select(fieldIndex);
        message(timed?"Time limit reached":"Stopped","Your draft is safe. Check that your loop makes progress on every turn.","error");
        return;
      }
      trips=result.trips??[];
      const pass=trips.length===islands && trips.every((trip,i)=>checkJourney(path.fields[i],trip));
      const firstError=trips.findIndex(trip=>!trip.passed);
      const hasError=result.error && !trips.at(-1)?.frames.some(f=>f.action==="blocked");
      won=pass && !hasError && result.status==="ok";
      const chosen=hasError?Math.max(0,trips.length-1):firstError>=0?firstError:fieldIndex;
      select(chosen,true);
      if(hasError && result.error) {
        const f=friendlyError(result.error,source);
        editor.markError(result.error.line);
        message(f.title,f.explain.replaceAll("`",""),"error",trips.at(-1)?.output);
      } else if(won){
        const reward=custom?null:stamp(index,trips);
        const gained=reward?.first;
        const thanks=custom || gained?o.completed():"";
        const tag=hasMany?`All ${islands} islands passed`:"Arch reached";
        const qty=isGate(index)?5:2;
        const prize=gained?`+${qty} wood and +${qty} stone. `:"";
        const feedback=reward?`${reward.medal?"Gold leaf! ":""}${reward.lines} action ${reward.lines===1?"line":"lines"}.`:"This route works.";
        message(tag,prize+feedback+(thanks?` Asha said “${thanks}”`:""),"good",trips[chosen].output);
        if(gained) sfx.solved();else sfx.pass();
        go.hidden=false;
        go.textContent=custom?"Back to workshop":isGate(index)?"Light the seal":"Continue →";
      } else if(!trips.length) {
        message("No trail to follow",result.output||"Check your program and try again.","error");
      } else if(!trips[chosen].frames.length || reduced()) sfx.fail();
    } catch (e) {
      if(!destroyed && id===ticket) message("Python paused",e instanceof Error?e.message:"Please try again.","error");
    } finally {if(!destroyed&&id===ticket) setBusy(false);}
  }

  const dismiss=()=>{
    help.hidden=true;
    editor.focus();
  };
  function reveal(title:string,html:string) {
    pause();
    help.hidden=false;
    query(".wild-help h3").textContent=title;
    const area=query(".wild-help section");
    area.innerHTML=html;
    area.scrollTop=0;
    btn(".wild-help button").focus({preventScroll:true});
  }
  function guide(){
    reveal("Wick’s commands",`<p>Choose a call to insert it at your cursor. Python checks every island from the beginning.</p>
      ${calls.map(([code,desc],i)=>`<button data-call="${i}"><code>${esc(code)}</code> ${esc(desc)}</button>`).join("")}
      <h4>What Wick can see</h4>
      <p>Tiles are named <code>path</code>, <code>bud</code>, <code>lit</code>, <code>arch</code>, <code>water</code>, <code>rock</code>, <code>key</code>, <code>gate</code>, <code>left</code> or <code>right</code>. Off the island is <code>edge</code>.</p>
      <p>Touch a key to pick it up. A locked gate uses one key. You can take up to 256 actions and look around 2,400 times per island.</p>
      <h4>Gold leaves</h4><p>Try using fewer lines to call the actions. A move in a loop counts as one line however often it runs. This is optional. Prefer a program that’s easy to read.</p>`);
    help.querySelectorAll<HTMLButtonElement>("[data-call]").forEach((b,i)=>b.onclick=()=>{
      const v=editor.view;
      const {from,to}=v.state.selection.main;
      const line=v.state.doc.lineAt(from);
      let insert=calls[i][0];
      if(i<5 && from===to && from===line.to && line.text.trim()) insert="\n"+(line.text.match(/^\s*/)?.[0]??"")+insert;
      v.dispatch({changes:{from,to,insert},selection:{anchor:from+insert.length},scrollIntoView:true});
      dismiss();
    });
  }
  function hint(increment:boolean) {
    let n=store.data.hints[key]??0;
    if(!n||increment) {
      n=Math.min(3,n+1);
      store.data.hints[key]=n;
      store.changed();
    }
    reveal(`Hints · ${n} of 3`,path.hints.slice(0,n).map((h,i)=>`<p><b>${i+1}. </b>${md(h)}</p>`).join("")+
      (n<3?`<button class="btn gold wild-more">Another hint</button>`:""));
    const more=query(".wild-more");
    if(more)more.onclick=()=>hint(true);
  }
  function reset(){
    reveal("Start this trail over?",`<p>This replaces the draft with the first few lines. You keep all your leaves. Use Undo to get your last draft back.</p>
      <button class="btn red wild-confirm">Use starter code</button>`);
    btn(".wild-confirm").onclick=()=>{
      editor.set(path.starter);
      dismiss();
    };
  }
  function closeHelp(e:KeyboardEvent){
    if(e.key==="Escape"&&!help.hidden) {
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    }
  }
  function inspect(e:MouseEvent) {
    const pos=stage.square(e.clientX,e.clientY);
    if(!pos){ tile.hidden=true; return; }
    const {x,z}=pos, at=z*current().rows[0].length+x;
    const name=GLYPHS[readTiles(current(),frames,Math.floor(cursor))[at]];
    tile.textContent=`(${x}, ${z}) · ${name}`;
    tile.hidden=false;
  }
  const hide=()=>tile.hidden=true;
  stage.canvas.addEventListener("pointermove",inspect);
  stage.canvas.addEventListener("click",inspect);
  stage.canvas.addEventListener("pointerleave",hide);
  root.addEventListener("keydown",closeHelp);
  go.onclick=o.next;
  run.onclick=execute;
  start.onclick=toggle;
  btn(".wild-prev").onclick=()=>seek(Math.floor(cursor)-1);
  btn(".wild-fwd").onclick=()=>seek(Math.floor(cursor)+1);
  btn(".wild-speed").onclick=()=>{
    speed=(speed+1)%speeds.length;
    btn(".wild-speed").textContent=speeds[speed]+"×";
  };
  range.oninput=()=>seek(Number(range.value));
  islandButtons.forEach((b,id)=>b.onclick=()=>select(id));
  btn(".wild-codebook").onclick=()=>{pause();o.codex(path.page);};
  btn(".wild-ref").onclick=guide;
  btn(".wild-orient").onclick=()=>{
    grid.hidden=!grid.hidden;
    btn(".wild-orient").textContent=grid.hidden?"Tile list":"3D view";
    btn(".wild-orient").setAttribute("aria-pressed",String(!grid.hidden));
    actions(frames[Math.floor(cursor)]);
  };
  btn(".wild-reset").onclick=reset;
  btn(".wild-help button").onclick=dismiss;
  if(!custom)btn(".wild-hint").onclick=()=>hint(false);
  par.textContent=custom?"Ctrl + Enter to run":`Gold leaf · ${path.par} action ${path.par===1?"line":"lines"} or fewer`;
  stage.advance=dt=>{
    if(!playing || destroyed || document.hidden) return;
    const next=frames[Math.floor(cursor)+1];
    if(!next) { pause(); return; }
    const span=next.action==="step"?.42:next.action==="hop"?.68:next.action==="light"?.57:.33;
    cursor=Math.min(frames.length-1,cursor+dt*speeds[speed]/span);
    draw(true);
    if(cursor>=frames.length-1) pause();
  };
  setBusy(false);
  select(0);
  message(index===0?"Take your first step":"Ready when you are",index===0
    ?"Run the starter code. Watch where Wick stops, then change the program."
    :hasMany?"Select an island above to inspect it. Run once to check all of them.":"Run your code to follow Wick. Select any tile to read its name.");
  const log=store.data.life.lanternwild as {solved:string[]}|undefined;
  const leaveLesson=warmup({root,key,codex:o.codex,pause,
    fresh:!custom&&!log?.solved.includes(path.id)&&!Object.hasOwn(store.data.drafts,key)});
  return ()=>{
    leaveLesson();
    destroyed=true;
    ticket++;
    if(busy) runner.stop();
    stage.advance=undefined;
    root.removeEventListener("keydown",closeHelp);
    stage.canvas.removeEventListener("pointermove",inspect);
    stage.canvas.removeEventListener("click",inspect);
    stage.canvas.removeEventListener("pointerleave",hide);
    editor.view.destroy();
  };
}
