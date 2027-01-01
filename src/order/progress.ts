import { COUNCIL, masterOf, PER_MASTER } from "./council.ts";
import { TRIALS } from "./syllabus.ts";

export interface Ledger {
  arrived:boolean;
  current:number;
  wins:string[];
  perfect:string[];
  tales:string[];
  finale:boolean;
  /** Drops earned when a floor had three duels and asked for two of them. */
  kept:string[];
}
export const newLedger=():Ledger=>({arrived:false,current:0,wins:[],perfect:[],tales:[],finale:false,kept:[]});
/** How many of a floor's duels earn its drop. */
export const FOR_DROP=3;
export const trialKey=(i:number)=>"tower-"+TRIALS[i].id;
export const isWon=(l:Ledger,i:number)=>l.wins.includes(TRIALS[i].id);
export const score=(l:Ledger,m:number)=>TRIALS.slice(m*PER_MASTER,(m+1)*PER_MASTER).filter(t=>l.wins.includes(t.id)).length;
export const restoredDrop=(l:Ledger,m:number)=>l.kept.includes(COUNCIL[m].id) ||
  (score(l,m)>=FOR_DROP && (m<COUNCIL.length-1||isWon(l,TRIALS.length-1)));
export const drops=(l:Ledger)=>COUNCIL.filter((_,m)=>restoredDrop(l,m)).length;
export const canVisit=(l:Ledger,m:number)=>m===0||restoredDrop(l,m-1);
export const canStudy=(l:Ledger,i:number)=>{
  const master=masterOf(i);
  return !!TRIALS[i]&&canVisit(l,master)&&(i%PER_MASTER===0||isWon(l,master*PER_MASTER));
};
export function recommend(l:Ledger){
  for(let m=0;m<COUNCIL.length;m++) {
    if(!canVisit(l,m)||restoredDrop(l,m))continue;
    for(let i=m*PER_MASTER;i<(m+1)*PER_MASTER;i++){
      if(canStudy(l,i)&&!isWon(l,i))return i;
    }
  }
  return TRIALS.findIndex((_,i)=>!isWon(l,i)&&canStudy(l,i));
}
function distinct(list:unknown,check:(s:string)=>boolean):list is string[]{
  return Array.isArray(list)&&new Set(list).size===list.length&&list.every(s=>typeof s==="string"&&check(s));
}
/** The 21 duels before each floor grew to five. A ledger from then has no `kept`. */
const FIRST_EDITION="first-drop briar-patch garland anneal ratchet bellows pennant carousel crosswind undertow pearls tidebook nova reserve parallax accounts footnotes stacks crown tomorrow dawn".split(" ");
/** Bring an older ledger up to date in place. Anything damaged is left for validLedger to refuse. */
export function upgradeLedger(data:unknown){
  const l=data as Ledger|undefined;
  if(!l||typeof l!=="object"||l.kept!==undefined||!Array.isArray(l.wins))return;
  l.kept=COUNCIL.filter((_,m)=>FIRST_EDITION.slice(m*3,m*3+3).filter(id=>l.wins.includes(id)).length>=2 &&
    (m<COUNCIL.length-1||l.wins.includes("dawn"))).map(m=>m.id);
  l.current=TRIALS.findIndex(t=>t.id===FIRST_EDITION[l.current]);
}
export function validLedger(data:unknown):data is Ledger {
  if(!data||typeof data!=="object")return false;
  const l=data as Ledger;
  return typeof l.arrived==="boolean" && typeof l.finale==="boolean" &&
    distinct(l.wins,id=>TRIALS.some(t=>t.id===id)) && distinct(l.perfect,id=>l.wins.includes(id)) &&
    distinct(l.kept,id=>COUNCIL.some(m=>m.id===id)) &&
    distinct(l.tales,id=>COUNCIL.some((m,i)=>m.id===id && restoredDrop(l,i))) &&
    TRIALS.every((_,i)=>!isWon(l,i)||canStudy(l,i)) &&
    Number.isInteger(l.current)&&canStudy(l,l.current) && (!l.finale||drops(l)===COUNCIL.length);
}
