/** A training duel. The opponents announce their spells one turn ahead
 * in a language of their own. Programs get the clue, never its solution. */
export const ELEMENTS=["leaf","fire","rain"] as const;
export type Element=(typeof ELEMENTS)[number];
export type Attack=Element|"veil";
export type Spell=Element|"nova"|"focus";
export type Value=string|number|boolean|Value[]|{[k:string]:Value};
export interface Move {
  attack:Attack;
  clues:Value[];
}
export interface Bout {
  moves:Move[];
  target:number;
  /** Start with this much charge. Omit to use the introductory three spells. */
  charge?:number;
  health?:number;
  /** Final exam strategies can trade their remaining hearts for charge. */
  showHearts?:boolean;
}
export interface State {
  hearts:number;
  charge:number;
  stars:number;
}
export interface Reply {
  spell:string|null;
  returned:string;
  line:number;
  locals:Record<string,string>;
  output:string;
}
export type Impact="counter"|"burst"|"absorb"|"draw"|"miss"|"fizzle";
export interface Turn {
  start:State;
  args:Value[];
  attack:Attack;
  reply:Reply;
  impact:Impact;
  after:State;
  note:string;
}
export interface Fight {
  turns:Turn[];
  won:boolean;
  stopped:string;
}
export const answer:Record<Element,Element>={leaf:"fire",fire:"rain",rain:"leaf"};
export const counterText:Record<Element,string>={
  leaf:"Fire burns leaf.",fire:"Rain puts out fire.",rain:"Leaf drinks rain.",
};
export const initial=(bout:Bout):State=>({hearts:bout.health??3,charge:bout.charge??0,stars:0});
export function argumentsFor(bout:Bout,round:number,start:State) {
  const base=bout.moves[round].clues;
  if(bout.charge===undefined)return base;
  return bout.showHearts?[...base,start.hearts,start.charge]:[...base,start.charge];
}

export function resolve(bout:Bout,round:number,start:State,reply:Reply):Turn {
  const {attack}=bout.moves[round];
  const charged=bout.charge!==undefined;
  const after={...start};
  const {spell}=reply;
  let impact:Impact, note:string;
  if(charged && spell==="focus"){
    after.hearts--;
    after.charge=Math.min(3,after.charge+2);
    impact="absorb";
    note=`Traded one heart for ${after.charge-start.charge} charge.`;
  }else if(charged && spell==="nova" && start.charge===3) {
    const gain=attack==="veil"?3:2;
    after.stars+=gain;
    after.charge=0;
    impact="burst";
    note=attack==="veil"?"Nova pierced the veil. Three stars!":"Nova swept the ring. Two stars!";
  }else if(ELEMENTS.includes(spell as Element)){
    if(attack!=="veil" && attack===spell){
      impact="draw";
      note=`Two ${attack} spells cancel. ${counterText[attack]}`;
    }else if(attack!=="veil" && spell===answer[attack]){
      after.stars++;
      if(charged)after.charge=Math.min(3,after.charge+1);
      impact="counter";
      note=counterText[attack]+" One star!";
    }else{
      after.hearts--;
      impact="miss";
      note=attack==="veil"?"Only a fully charged nova can break a veil.":counterText[attack]+" You lost a heart.";
    }
  }else{
    after.hearts--;
    impact="fizzle";
    note=spell==="nova"&&charged?"Nova needs all three charges.":
      reply.returned==="None"?"cast returned None. Use return to send a spell. A print alone won’t cast it.":
      `Return ${charged?"'fire', 'rain', 'leaf', 'focus' or 'nova'":"'fire', 'rain' or 'leaf'"} in lowercase.`;
  }
  return {start,args:argumentsFor(bout,round,start),attack,reply,impact,after,note};
}
export const over=(b:Bout,s:State,round:number)=>!s.hearts || s.stars>=b.target || round>=b.moves.length;

/** Interpreter boundary. Every exchange is made of primitives. The program
 * can keep its own locals between turns and gets a clean slate next bout. */
export function match(bout:Bout){
  const fight:Fight={turns:[],won:false,stopped:""};
  let state=initial(bout);
  function next(){
    const n=fight.turns.length;
    if(over(bout,state,n)) {
      fight.won=state.stars>=bout.target;
      fight.stopped=fight.won?"Target met":!state.hearts?"Out of hearts":"Out of turns";
      return "";
    }
    return JSON.stringify(argumentsFor(bout,n,state));
  }
  function send(text:string){
    const round=fight.turns.length;
    if(over(bout,state,round))return "";
    const turn=resolve(bout,round,state,JSON.parse(text) as Reply);
    fight.turns.push(turn);
    state=turn.after;
    return next();
  }
  return {fight,first:next(),send};
}

/** Re-score the returned decisions against the original turn sequence. */
export function victory(bout:Bout,fight:Fight) {
  if(!fight?.won || !fight.turns?.length || fight.turns.length>bout.moves.length)return false;
  let state=initial(bout);
  for(const [i,turn] of fight.turns.entries()){
    if(over(bout,state,i)||!turn?.reply)return false;
    state=resolve(bout,i,state,turn.reply).after;
    if(state.hearts!==turn.after?.hearts||state.charge!==turn.after?.charge||state.stars!==turn.after?.stars)return false;
  }
  return state.stars>=bout.target;
}
