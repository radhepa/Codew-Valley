import { lifeSave } from "../life/save.ts";
import { store } from "../state.ts";
import { masterOf } from "./council.ts";
import { TRIALS } from "./syllabus.ts";
import { victory, type Bout, type Fight } from "./rules.ts";
import { canStudy, restoredDrop, newLedger } from "./progress.ts";

/** The tower stands shut until the orchard is lit (src/acts.ts) and Pip has told you who moved in. */
export const towerOpen=()=>store.data.opened.includes("order");
export const ledger=()=>lifeSave("order",newLedger);
export function record(index:number,bouts:Bout[],fights:Fight[]) {
  const l=ledger(),m=masterOf(index);
  if(!canStudy(l,index) || !bouts.length || bouts.length!==fights.length ||
     !bouts.every((b,i)=>victory(b,fights[i]))) return;
  const id=TRIALS[index].id,first=!l.wins.includes(id);
  // A deliberate sacrifice to focus is part of a perfect strategy.
  const perfect=fights.every(f=>f.turns.every(t=>["counter","burst","absorb"].includes(t.impact)));
  const clear=perfect&&!l.perfect.includes(id);
  const hadDrop=restoredDrop(l,m);
  if(first)l.wins.push(id);
  if(clear)l.perfect.push(id);
  const drop=!hadDrop&&restoredDrop(l,m);
  const qty=first?drop?6:3:0;
  if(first){
    store.data.wood+=qty;
    store.data.stone+=qty;
  }
  if(first||clear)store.changed();
  return {first,drop,perfect,qty};
}
