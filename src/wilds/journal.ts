import { lifeSave } from "../life/save.ts";
import { store } from "../state.ts";
import { checkJourney, type Journey } from "./model.ts";
import { PATHS, gateAt, isGate, available, PER_REGION } from "./paths.ts";

export function logbook() {
  return lifeSave("lanternwild", () => ({
    current: 0,
    solved: [] as string[],
    best: {} as Record<string,number>,
    witnessed: [] as string[],
  }));
}

export function restored() {
  const solved=logbook().solved;
  return PATHS.filter((p,i)=>isGate(i)&&solved.includes(p.id)).length;
}

export function stamp(index:number,trips:Journey[]) {
  const path=PATHS[index], data=logbook();
  if (!available(index,data.solved) || trips.length!==path.fields.length ||
      !path.fields.every((f,i)=>checkJourney(f,trips[i]))) return null;
  const lines=new Set<number>();
  for(const trip of trips) for(const f of trip.frames.slice(1)) if(f.line>0) lines.add(f.line);
  const before=data.best[path.id]??Infinity;
  const record=lines.size>0 && lines.size<before;
  const first=!data.solved.includes(path.id);
  if(first){
    data.solved.push(path.id);
    store.data.wood+=isGate(index)?5:2;
    store.data.stone+=isGate(index)?5:2;
  }
  if(record) data.best[path.id]=lines.size;
  if(record||first) store.changed();
  return { first, record, lines:lines.size, medal: lines.size>0 && lines.size<=path.par };
}

export function reach(index:number,solved:string[]) {
  const chapter=Math.floor(index/PER_REGION),gate=gateAt(chapter);
  if (available(index,solved)) return "";
  if (chapter && !solved.includes(PATHS[gate-PER_REGION].id)) return "Finish the previous region’s arch.";
  if (!solved.includes("paws")) return "Start with A pair of pawprints.";
  const left=3-PATHS.slice(gate-PER_REGION+1,gate).filter(p=>solved.includes(p.id)).length;
  return `Finish ${left} more ${left===1?"trail":"trails"} here.`;
}

export function suggested(start=0) {
  const {solved}=logbook();
  for(let i=0;i<PATHS.length;i++){
    const index=(i+start)%PATHS.length;
    if(!solved.includes(PATHS[index].id) && available(index,solved)) return index;
  }
  return -1;
}
