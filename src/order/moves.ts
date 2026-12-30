import { ELEMENTS, type Attack, type Bout, type Element, type Move, type Value, answer } from "./rules.ts";

const signs:Record<string,Attack>={L:"leaf",F:"fire",R:"rain",V:"veil"};
const move=(attack:Attack,...clues:Value[]):Move=>({attack,clues});
const ordinary=(moves:Move[]):Bout=>({moves,target:moves.length});
const response=(a:Element,b:Element)=>answer[a]===b?b:a;

/** The amount of starlight within reach. Used both for the final exam
 * and for rematches, where we generate a new forecast on each shuffle. */
export function best(road:Attack[],charge:number,hearts=3) {
  const cache=new Map<number,number>();
  function value(at:number,m:number,h:number):number{
    if(at>=road.length || h<1)return 0;
    const k=at*32+m*5+h;
    if(cache.has(k))return cache.get(k)!;
    const v=road[at]==="veil";
    let score=v?0:1+value(at+1,Math.min(m+1,3),h);
    if(m===3)score=Math.max(score,(v?3:2)+value(at+1,0,h));
    if(h>1)score=Math.max(score,value(at+1,Math.min(m+2,3),h-1));
    cache.set(k,score);
    return score;
  }
  return value(0,charge,hearts);
}

/** Hand-set boundary cases, then variations to prevent a program from
 * relying on one particular order of questions. A seed reproduces a match. */
export function boutsFor(index:number,seed=0):Bout[] {
  let state=(seed*1597+index*127+4731)>>>0;
  const roll=(size:number)=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return Math.floor((state/4294967296)*size);
  };
  const shuffle=<T>(input:readonly T[])=>{
    const out=[...input];
    for(let i=out.length-1;i>0;i--){
      const j=roll(i+1);
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  };
  const pick=<T>(set:readonly T[])=>set[roll(set.length)];
  const deal=(moves:Move[])=>[ordinary(seed?shuffle(moves):moves),ordinary(shuffle(moves)),ordinary(shuffle(moves).reverse())];
  const each=(make:(a:Element,i:number)=>Move)=>[0,1,2].map(i=>
    ordinary(shuffle([...ELEMENTS,pick(ELEMENTS),pick(ELEMENTS)]).map((e,n)=>make(e,n+i))));
  const cycle=(n:number)=>ELEMENTS[(n%3+3)%3];
  const indexOf=(e:Element)=>ELEMENTS.indexOf(e);
  // Keep the veil spacing and charge requirements of each hand-authored
  // riddle. On a rematch vary every ordinary element independently.
  const pack=(s:string)=>[...s].map(c=>seed&&c!=="V"?pick(ELEMENTS):signs[c]);
  const magic=(road:string,charge:number,filter:(sign:Attack,i:number,all:Attack[])=>Value[])=>{
    const attacks=pack(road);
    return {moves:attacks.map((a,i)=>move(a,...filter(a,i,attacks))),charge,target:best(attacks,charge)};
  };
  switch(index){
    case 0:
      return [ordinary([move("leaf","leaf")]),ordinary([move("leaf","leaf"),move("leaf","leaf")])];
    case 1:
      return deal(["leaf","fire","fire","leaf"].map(a=>move(a as Attack,a)));
    case 2:
      return each(a=>move(a,a));
    case 3:
      return [ [0,1,59,60,61], [-5,0,60,47,119], shuffle([-1,1+roll(59),60,61+roll(212),-roll(64)]) ]
        .map(ns=>seed?shuffle(ns):ns)
        .map(numbers=>ordinary(numbers.map(n=>move(n<=0?"rain":n>=60?"fire":"leaf",n))));
    case 4:
      return [[0,1,2,7,9],[23,51,46,303,8],shuffle([9,7,14,30+roll(332),117+roll(1000)])]
        .map(ns=>seed?shuffle(ns):ns)
        .map(ns=>ordinary(ns.map(n=>move(cycle(n),n))));
    case 5:
      return deal([0,1,2,3].map(i=>move(i===3?"fire":i===0?"rain":"leaf",!!(i&1),!!(i&2))));
    case 6:
      return each((a,i)=>{
        const signals=Array.from({length:i%3+1},()=>pick(ELEMENTS));
        signals.push(a);
        return move(a,signals.map((s,j)=>((i+j)%2?s.toUpperCase():s)).join("/"));
      });
    case 7:
      return each((a,i)=>{
        const flags=shuffle(ELEMENTS).concat(pick(ELEMENTS));
        const turn=flags.indexOf(a)+1+flags.length*(i%4);
        return move(a,flags,turn);
      });
    case 8:
      return each((a,i)=>{
        const gusts=Array.from({length:2+i%5},()=>roll(13)-6);
        const tide=a==="rain"?-1-roll(8):a==="fire"?1+roll(8):0;
        gusts.push(tide-gusts.reduce((s,n)=>s+n,0));
        return move(a,shuffle(gusts));
      });
    case 9:
      return each((a,i)=>{
        const others=ELEMENTS.filter(v=>v!==a);
        return move(a,shuffle(i%2?[a,a,a,...others,others[0]]:[a,a,...others]));
      });
    case 10:
      return each((a,i)=>{
        const count=i%2+1;
        const pearls=[...Array<string>(2*count).fill("blue"),...Array<string>(3*count).fill("red"),"sand"];
        if(a==="rain")pearls.push("blue");
        if(a==="fire")pearls.push("red");
        return move(a,shuffle(pearls));
      });
    case 11:
      return each((a,i)=>{
        const notes:Value[]=[];
        for(let k=0;k<i%3;k++) notes.push({mark:pick(ELEMENTS),clear:true});
        notes.push({mark:a,clear:true});
        for(let k=0;k<(i+1)%3;k++)notes.push({mark:pick(ELEMENTS),clear:false});
        return move(a,notes);
      });
    case 12:
      return ["LFRV","FRLVR","RLFVFLRV"].map(s=>magic(s,0,a=>[a]));
    case 13:
      return ["VVLR","LVVRF","RVVFLRV"].map(s=>magic(s,1,a=>[a]));
    case 14:
      return ["FRLV","RRLFV","RLLVRFFV"].map(s=>magic(s,0,(a,i)=>{
        const turn=(i+roll(3))%3;
        return [a==="veil"?"veil":cycle(indexOf(a)-turn),turn];
      }));
    case 15:
      return each((a,i)=>{
        const low=cycle(indexOf(a)+1),middle=cycle(indexOf(a)+2);
        const v=3+roll(5)+i;
        const rows=[{ink:a,n:v-2},{ink:a,n:3},{ink:low,n:v},{ink:middle,n:v-1}];
        return move(a,shuffle(rows));
      });
    case 16:
      return each((a,i)=>{
        const route=shuffle(["birch","elm","ash","yew","bay","oak"]);
        const start=route[0],rooms:Record<string,string>={};
        const count=1+i%5;
        for(let k=0;k<route.length;k++)
          rooms[route[k]]=k===count-1?a:k<count?route[k+1]:pick(ELEMENTS);
        return move(a,Object.fromEntries(shuffle(Object.entries(rooms))),start);
      });
    case 17:
      return each((a,i)=>{
        function stack(goal:Element,depth:number):string[]{
          if(depth===0)return [goal];
          const loser=cycle(indexOf(goal)-1);
          const order=shuffle([goal,loser]);
          return [...stack(order[0],depth-1),...stack(order[1],depth>1?1:0),"duel"];
        }
        return move(a,stack(a,i%3+1));
      });
    case 18:
      return [0,1,2].map(n=>ordinary(Array.from({length:4},(_,k)=>{
        function crown(depth:number):[Value,Element] {
          if(!depth){const x=pick(ELEMENTS);return [x,x];}
          const [l,a]=crown(depth-1),[r,b]=crown(roll(depth));
          return [[l,r],response(a,b)];
        }
        const [tree,a]=crown((n+k)%4+1);
        return move(a,tree);
      })));
    case 19:
      return ["LFRV","RFLFV","FLRFLRFV"].map(s=>magic(s,3,(_a,i,all)=>[all.slice(i,i+4)]));
    case 20:
      return ["LVVFRV","FVRVLRRV","LRFVVFFVRV"].map((s,n)=>({
        ...magic(s,n,(_a,i,all)=>[all.slice(i)]),showHearts:true,
      }));
    default:
      throw new RangeError("There is no such tower lesson.");
  }
}
