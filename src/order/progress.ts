import { COUNCIL, masterOf, PER_MASTER } from "./council.ts";
import { TRIALS } from "./syllabus.ts";

export interface Ledger {
  arrived:boolean;
  current:number;
  wins:string[];
  perfect:string[];
  tales:string[];
  finale:boolean;
}
export const newLedger=():Ledger=>({arrived:false,current:0,wins:[],perfect:[],tales:[],finale:false});
export const trialKey=(i:number)=>"tower-"+TRIALS[i].id;
export const isWon=(l:Ledger,i:number)=>l.wins.includes(TRIALS[i].id);
export const score=(l:Ledger,m:number)=>TRIALS.slice(m*PER_MASTER,(m+1)*PER_MASTER).filter(t=>l.wins.includes(t.id)).length;
export const restoredDrop=(l:Ledger,m:number)=>score(l,m)>=2 && (m<COUNCIL.length-1||isWon(l,TRIALS.length-1));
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
export function validLedger(data:unknown):data is Ledger {
  if(!data||typeof data!=="object")return false;
  const l=data as Ledger;
  return typeof l.arrived==="boolean" && typeof l.finale==="boolean" &&
    distinct(l.wins,id=>TRIALS.some(t=>t.id===id)) && distinct(l.perfect,id=>l.wins.includes(id)) &&
    distinct(l.tales,id=>COUNCIL.some((m,i)=>m.id===id && restoredDrop(l,i))) &&
    TRIALS.every((_,i)=>!isWon(l,i)||canStudy(l,i)) &&
    Number.isInteger(l.current)&&canStudy(l,l.current) && (!l.finale||drops(l)===COUNCIL.length);
}
