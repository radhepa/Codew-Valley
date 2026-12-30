import { FACES, GLYPHS, field, type Field } from "./model.ts";
import { REGIONS } from "./paths.ts";

export const SLOT_COUNT = 6;
export type Island = { name:string; season:number; board:Field; tested:boolean };
export type Folio = { active:number; slots:Island[] };
export const customKey=(i:number)=>"island-"+i;
export const nameOf=(island:Island)=>island.name.trim() || "Untitled island";
export function newFolio():Folio {
  return { active:0, slots:[
    {name:"The stepping stones",season:0,board:field(">.*.H/..~../.~~~."),tested:false},
    {name:"Two crossings",season:1,board:field(">~*~H/~~~~~/....."),tested:false},
    {name:"The locksmith",season:2,board:field(">..k./.##.*/..D.H"),tested:false},
    {name:"The ribbon",season:3,board:field(">.../~~#./H.*.","3R2R3"),tested:false},
    {name:"A sky of my own",season:4,board:field(">..../...../...../....H"),tested:false},
    {name:"My first island",season:0,board:field(">..../...../...../....H"),tested:false},
  ]};
}

export function revise(board:Field,x:number,z:number,paint:string) {
  const old=board.rows[z]?.[x];
  if(!old || !(paint in GLYPHS) || paint.length!==1 || paint==="+" || paint===old) return board;
  const rows=board.rows.map(row=>[...row]);
  // Moving either endpoint onto the other swaps the two, so the editor
  // never leaves the fox stranded on an invalid (and unsaveable) board.
  const start=FACES.includes(paint), goal=paint==="H";
  if(start || goal){
    const i=board.rows.join("").split("").findIndex(c=>start?FACES.includes(c):c==="H");
    const other=(start&&old==="H") || (goal&&FACES.includes(old));
    rows[Math.floor(i/rows[0].length)][i%rows[0].length]=other?old:".";
  } else if(old==="H"||FACES.includes(old)) {
    throw new Error("Move Wick or the arch to a new tile before painting over this one.");
  }
  rows[z][x]=paint;
  return field(rows.map(row=>row.join("")),board.ribbon);
}
export function resizeBoard(board:Field,width:number,height:number) {
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>11||height>10||width*height<2)
    throw new Error("Choose up to 11 columns and 10 rows. Wick needs at least two tiles.");
  const rows=Array.from({length:height},(_,z)=>(board.rows[z]??"").slice(0,width).padEnd(width,"."));
  if(!rows.some(row=>row.includes("H")) || !rows.some(row=>[...row].some(c=>FACES.includes(c))))
    throw new Error("Move Wick and the arch inside the smaller island first.");
  return field(rows,board.ribbon);
}
const validText=(x:unknown,limit:number)=>typeof x==="string" && x.length<=limit && !/[\u0000-\u001f\u007f\u2028\u2029]/.test(x);
function validIsland(x:unknown): x is Island {
  if(!x || typeof x!=="object")return false;
  const {name,season,board,tested}=x as Island;
  if(!validText(name,38)||!Number.isInteger(season)||!REGIONS[season]||typeof tested!=="boolean"||!board
    || !Array.isArray(board.rows)||board.rows.length>10||board.rows.some(r=>typeof r!=="string"||r.length>11)
    || !(board.ribbon===undefined || validText(board.ribbon,72)))return false;
  try {field(board.rows,board.ribbon); return true;}catch{return false;}
}
export function validFolio(x:unknown): x is Folio {
  if(!x || typeof x!=="object")return false;
  const {active,slots}=x as Folio;
  return Number.isInteger(active)&&active>=0&&active<SLOT_COUNT&&Array.isArray(slots)&&slots.length===SLOT_COUNT&&slots.every(validIsland);
}

/** Readable as a tiny map in a text message. No program or save data travels with it. */
export function shareBoard(slot:Island) {
  return ["Lanternwild 1",REGIONS[slot.season].id,nameOf(slot),slot.board.ribbon??"",...slot.board.rows].join("\n");
}
export function receiveBoard(text:string):Island {
  if(text.length>512) throw new Error("This is too long for an island.");
  const [header,region,name,ribbon,...rows]=text.trim().replace(/\r\n?/g,"\n").split("\n");
  if(header!=="Lanternwild 1") throw new Error("Paste the whole island, starting with Lanternwild 1.");
  const island={name,season:REGIONS.findIndex(r=>r.id===region),board:{rows,ribbon},tested:false};
  if(!validIsland(island))throw new Error("Use one fox, one arch and equal rows of tiles. Check the region and ribbon too.");
  return island;
}
