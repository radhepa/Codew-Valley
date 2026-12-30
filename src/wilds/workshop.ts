import type { Theatre } from "./stage.ts";
import { REGIONS } from "./paths.ts";
import "./workshop.css";
import { store } from "../state.ts";
import { play } from "../game/audio.ts";
import { lifeSave } from "../life/save.ts";
import { crest, FOX_SIGN } from "./emblems.ts";
import { FACES, type Field, tileName } from "./model.ts";
import { nameOf, newFolio, revise, resizeBoard, shareBoard, receiveBoard, type Island } from "./blueprint.ts";

export const folio = () => lifeSave("workshop",newFolio);
const brushNames=[
  [".","Path"], ["*","Bud"], ["#","Rock"], ["~","Water"], ["k","Key"], ["D","Gate"],
  ["L","Left"], ["R","Right"], ["H","Arch"], ["fox","Wick"],
];
// Silhouettes are the same ones as on the teaching board. A letter alone
// is ambiguous when flowers, island signs and the gate all fit one tile.
const paints = [
  '<path fill="#9abc44" d="M3 13 10 7 38 7 45 13V38L39 42H9L3 38Z"/><path fill="#ffdf9d" d="M5 13 11 8H37L43 13V29L37 34H10L5 29Z"/>',
  '<path fill="#278656" d="m24 42-20-15 20 3 20-3Zm0-3-3-16h6Z"/><path fill="#ed376b" d="M15 32 8 19 14 9 18 12 24 3 31 12 35 9 41 18 33 32 25 36Z"/><path fill="#ff94b8" d="M24 33 15 20 24 12 33 20Z"/>',
  '<path fill="#797180" d="m3 34 5-19L21 6 36 9 45 29 35 41 14 41Z"/><path fill="#bbb0a7" d="M8 15 21 6 36 9 31 22 18 25Z"/>',
  '<path fill="#55cad1" d="M4 8H44V40H4Z"/><path stroke="#fff" d="m9 19 15-4 15 4M9 29 24 25 39 29" fill="none"/>',
  '<path fill="#f4b02a" fill-rule="evenodd" d="M21 26A12 12 0 1 1 29 26V42H21V38H13V32H21ZM25 20A5 5 0 1 0 24.99 20Z"/>',
  '<path fill="#98442e" d="M7 41V8H13V15H35V8H41V41Z"/><circle cx="24" cy="26" r="10" fill="#ffbc28"/><path fill="#5e3038" d="M24 20 21 26 26 26 23 32"/>',
  '<path fill="#27669c" d="M3 24 24 7V16H44V32H24V41Z"/>',
  '<path fill="#27669c" d="M45 24 24 7V16H4V32H24V41Z"/>',
  '<path fill="#eaa321" d="M4 41V20L11 9 24 4 37 9 44 20V41H36V21L30 15 24 13 18 15 12 21V41Z"/><path fill="#178973" d="m24 2 5 7-5 8-5-8Z"/>',
];
function brushIcon(i:number) {
  return paints[i]?`<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#4d2a28" stroke-linejoin="round" stroke-width="2.4">${paints[i]}</svg>`:FOX_SIGN;
}

export function workshop(root:HTMLElement,stage:Theatre,test:()=>void) {
  const data=folio(),find=<E extends HTMLElement=HTMLElement>(s:string)=>root.querySelector<E>(s)!;
  const button=(s:string)=>find<HTMLButtonElement>(s);
  const slot=()=>data.slots[data.active];
  const work=find(".wild-page"), watch=find(".wild-watch");
  const undo:Island[]=[],redo:Island[]=[];
  let brush=1,direction=1,px=0,pz=0;
  let dragging=false,started=false;
  work.innerHTML=`<div class="craft-top">
    <label>Island <select class="craft-select"></select></label>
    <button class="btn small line craft-share">Exchange</button></div>
    <label class="craft-row">Name <input class="craft-title" maxlength="38" spellcheck="false"></label>
    <div class="craft-seasons" aria-label="Landscape">
      ${REGIONS.map((r,i)=>`<button class="btn small line" title="${r.name}" aria-label="${r.name}">${crest(i)}</button>`).join("")}
    </div>
    <div class="craft-dimensions">${["Columns","Rows"].map((label,i)=>`<div>
      <span>${label}</span><button data-size="${i}" aria-label="Remove one ${i?"row":"column"}">−</button>
      <b></b><button data-size="${i}" aria-label="Add one ${i?"row":"column"}">+</button></div>`).join("")}</div>
    <div class="craft-paints" aria-label="Tile to paint">${brushNames.map(([,name],i)=>`<button data-paint="${i}">
      ${brushIcon(i)}<span>${name}</span></button>`).join("")}</div>
    <label class="craft-row">Ribbon <input class="craft-ribbon" placeholder="Optional instructions" maxlength="72" spellcheck="false"></label>
    <div class="craft-bottom"><button class="btn small line craft-undo">Undo</button>
    <button class="btn small line craft-redo">Redo</button><button class="btn rune craft-test">Test in Python →</button></div>
    <div class="wild-help craft-help" hidden>
      <div><h3>Island exchange</h3><button class="btn small line craft-exit">Back</button></div>
      <section><p>Copy this map to give a friend a puzzle. Your Python stays in your notebook.</p>
      <textarea class="craft-text" spellcheck="false" maxlength="550" aria-label="Island map"></textarea>
      <div class="craft-links">
        <button class="btn small gold craft-copy">Copy island</button><button class="btn small line craft-read">Read a map</button>
      </div>
      <div role="status" class="craft-result"></div>
      <button class="btn rune craft-replace" hidden>Use this island</button></section>
    </div>`;
  watch.innerHTML=`<div class="craft-status"><div>
    <b class="craft-coords">Choose a tile and paint on the island.</b> <span class="craft-status-badge"></span>
    <span class="craft-note" role="status"></span></div>
    <button class="btn line craft-turn">Face east ↻</button></div>`;
  const select=find<HTMLSelectElement>(".craft-select"),name=find<HTMLInputElement>(".craft-title");
  const ribbon=find<HTMLInputElement>(".craft-ribbon"),status=find(".craft-note");
  const help=find(".craft-help"),text=find<HTMLTextAreaElement>(".craft-text");
  const area=find(".craft-result"),confirm=button(".craft-replace");
  const seasons=Array.from(work.querySelectorAll<HTMLButtonElement>(".craft-seasons button"));
  const brushes=Array.from(work.querySelectorAll<HTMLButtonElement>("[data-paint]"));

  function save(){
    select.replaceChildren(...data.slots.map((s,i)=>new Option(`${i+1} · ${nameOf(s)}`,String(i),false,i===data.active)));
    store.changed();
    find(".craft-status-badge").textContent=slot().tested?"Route tested ✓":"Draft island";
  }
  function message(body:string,error=false){
    status.classList.toggle("error",error);
    status.textContent=body;
  }
  function choose(i:number) {
    brush=i;
    brushes.forEach((b,n)=>b.setAttribute("aria-pressed",String(i===n)));
    const labels=["north","east","south","west"];
    button(".craft-turn").textContent=`Face ${labels[direction]} ↻`;
    message(i===9?"Place Wick on any tile. Turn him with the direction button.":i===8?"Place the arch on its new tile.":`${brushNames[i][1]} selected. Click a tile or use the arrow keys and Space.`);
  }
  function point(x:number,z:number) {
    const f=slot().board;
    px=Math.min(f.rows[0].length-1,Math.max(0,x));
    pz=Math.min(f.rows.length-1,Math.max(0,z));
    stage.highlight(px,pz);
    find(".craft-coords").textContent=`(${px}, ${pz}) · ${tileName(f,px,pz)}`;
  }
  function draw(){
    const {board,season}=slot();
    direction=FACES.indexOf([...board.rows.join("")].find(c=>FACES.includes(c))!);
    root.style.setProperty("--season",REGIONS[season].color);
    stage.setBoard(board,season);
    seasons.forEach((b,i)=>{
      b.classList.toggle("line",season!==i);b.classList.toggle("gold",season===i);
      b.setAttribute("aria-pressed",String(i===season));
    });
    name.value=slot().name;
    ribbon.value=board.ribbon??"";
    find(".craft-dimensions div:first-child b").textContent=String(board.rows[0].length);
    find(".craft-dimensions div:last-child b").textContent=String(board.rows.length);
    button(".craft-undo").disabled=!undo.length;
    button(".craft-redo").disabled=!redo.length;
    point(px,pz);
    choose(brush);
    save();
  }
  function apply(next:Island) {
    if(!dragging || !started) undo.push(structuredClone(slot()));
    if(dragging)started=true;
    if(undo.length>80) undo.shift();
    redo.length=0;
    data.slots[data.active]=next;
    draw();
  }
  function modify(edit:(board:Field)=>Field) {
    try {
      const board=edit(slot().board);
      if(board===slot().board) return;
      apply({...slot(),board,tested:false});
      play("place",{vol:.28,rate:1.45});
    } catch(e) {
      message(e instanceof Error?e.message:"Choose a different tile.",true);
    }
  }
  function paint(x=px,z=pz){
    const glyph=brush===9?FACES[direction]:brushNames[brush][0];
    // A fast drag may skip several frames. Fill the line in one redraw
    // and treat an entire brush stroke as one Undo.
    const length=Math.max(1,Math.abs(px-x),Math.abs(pz-z));
    modify(board=>{
      for(let i=1;i<=length;i++){
        const a=x+Math.round((px-x)*i/length),b=z+Math.round((pz-z)*i/length);
        const c=board.rows[b][a];
        if(length>1 && (c==="H"||FACES.includes(c)))continue;
        board=revise(board,a,b,glyph);
      }
      return board;
    });
  }
  function history(from:Island[],to:Island[]){
    if(!from.length)return;
    to.push(structuredClone(slot()));
    data.slots[data.active]=from.pop()!;
    draw();
  }

  function turn(){
    const board=slot().board;
    const at=board.rows.join("").split("").findIndex(c=>FACES.includes(c)),width=board.rows[0].length;
    modify(f=>revise(f,at%width,Math.floor(at/width),FACES[(direction+1)%4]));
  }
  function click(e:MouseEvent){
    if((e as PointerEvent).pointerType==="mouse")return;
    const at=stage.square(e.clientX,e.clientY);
    if(at) {point(at.x,at.z);paint();}
  }
  function down(e:PointerEvent){
    if(e.button!==0||e.pointerType!=="mouse")return;
    const at=stage.square(e.clientX,e.clientY);
    if(!at)return;
    stage.canvas.setPointerCapture(e.pointerId);
    dragging=brush<8;
    started=false;
    point(at.x,at.z);
    paint();
  }
  function finish(){dragging=false;}
  function hover(e:PointerEvent) {
    const at=stage.square(e.clientX,e.clientY);
    if(!at || e.pointerType!=="mouse" || (px===at.x && pz===at.z))return;
    const x=px,z=pz;
    point(at.x,at.z);
    if(dragging && (e.buttons&1))paint(x,z);
  }
  function key(e:KeyboardEvent){
    if(!help.hidden && e.key==="Escape"){
      e.preventDefault();e.stopPropagation();
      button(".craft-exit").click();return;
    }
    if(!help.hidden || (e.target as HTMLElement).matches("input,select,textarea"))return;
    if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==="z"){
      e.preventDefault();
      if(e.shiftKey)history(redo,undo);else history(undo,redo);
      return;
    }
    if(e.target!==stage.canvas)return;
    const moves:Record<string,[number,number]>={ ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1] };
    if(e.key in moves){
      const [x,z]=moves[e.key];point(px+x,pz+z);
    }else if(e.key===" "||e.key==="Enter") paint();
    else if(e.key.toLowerCase()==="r") turn();
    else return;
    e.preventDefault();
  }
  const typing=(input:HTMLInputElement)=>{
    let editing=false;
    input.onfocus=()=>{editing=false;};
    return ()=>{
      if(!editing){
        undo.push(structuredClone(slot()));
        if(undo.length>80)undo.shift();
        redo.length=0;
        editing=true;
        button(".craft-undo").disabled=false;
        button(".craft-redo").disabled=true;
      }
      const clean=input.value.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g,"");
      if(clean!==input.value)input.value=clean;
    };
  };
  const rename=typing(name),writeRibbon=typing(ribbon);
  name.oninput=()=>{
    rename();
    slot().name=name.value;
    save();
  };
  ribbon.oninput=()=>{
    writeRibbon();
    slot().board.ribbon=ribbon.value;
    slot().tested=false;
    save();
  };
  select.onchange=()=>{
    undo.length=redo.length=0;
    px=pz=0;
    data.active=Number(select.value);
    draw();
  };
  button(".craft-turn").onclick=turn;
  button(".craft-redo").onclick=()=>history(redo,undo);
  button(".craft-undo").onclick=()=>history(undo,redo);
  work.querySelectorAll<HTMLButtonElement>("[data-size]").forEach((b,i)=>b.onclick=()=>modify(f=>{
    const n=i%2===0?-1:1;
    return resizeBoard(f,f.rows[0].length+(i<2?n:0),f.rows.length+(i>1?n:0));
  }));
  brushes.forEach((b,i)=>b.onclick=()=>choose(i));
  seasons.forEach((b,i)=>b.onclick=()=>{
    if(slot().season!==i)apply({...slot(),season:i});
  });
  button(".craft-test").onclick=test;

  let read:Island|undefined;
  function clear(){
    confirm.hidden=true;
    area.textContent="";
    read=undefined;
  }
  text.oninput=clear;
  button(".craft-share").onclick=()=>{
    help.hidden=false;
    text.value=shareBoard(slot());
    clear();
    text.focus();
    text.select();
  };
  button(".craft-exit").onclick=()=>{
    help.hidden=true;
    button(".craft-share").focus();
  };
  button(".craft-copy").onclick=async()=>{
    try {
      await navigator.clipboard.writeText(text.value);
      area.textContent="Island copied.";
    } catch {
      text.focus();text.select();
      area.textContent="Select Copy to take the highlighted map.";
    }
  };
  button(".craft-read").onclick=()=>{
    clear();
    try {
      read=receiveBoard(text.value);
      area.textContent=`${nameOf(read)} · ${read.board.rows[0].length} × ${read.board.rows.length} in ${REGIONS[read.season].name}. This replaces “${nameOf(slot())}”. Your draft stays here. Use Undo to restore the old map.`;
      confirm.hidden=false;
    } catch(e) { area.textContent=e instanceof Error?e.message:"Check the map."; }
  };
  confirm.onclick=()=>{
    if(read)apply(read);
    button(".craft-exit").click();
  };
  stage.canvas.removeAttribute("aria-hidden");
  stage.canvas.setAttribute("aria-label","Island painter. Move with the arrow keys, paint with Space and turn Wick with R.");
  stage.canvas.tabIndex=0;
  stage.canvas.addEventListener("click",click);
  stage.canvas.addEventListener("pointerdown",down);
  stage.canvas.addEventListener("lostpointercapture",finish);
  stage.canvas.addEventListener("pointermove",hover);
  root.addEventListener("keydown",key);
  draw();
  return ()=>{
    stage.canvas.removeEventListener("click",click);
    stage.canvas.removeEventListener("pointerdown",down);
    stage.canvas.removeEventListener("lostpointercapture",finish);
    stage.canvas.removeEventListener("pointermove",hover);
    stage.canvas.removeAttribute("aria-label");
    stage.canvas.setAttribute("aria-hidden","true");
    stage.canvas.removeAttribute("tabindex");
    root.removeEventListener("keydown",key);
    stage.highlight();
  };
}
