import { TRIALS } from "./syllabus.ts";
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
  const each=(make:(a:Element,i:number)=>Move)=>[0,1,2].map(i=>
    ordinary(shuffle([...ELEMENTS,pick(ELEMENTS),pick(ELEMENTS)]).map((e,n)=>make(e,n+i))));
  // Deal until the clue fits its answer, with the decoys it needs. Every rule here fits often.
  const search=<T>(make:()=>T,fits:(t:T)=>boolean)=>{
    for(;;){const t=make();if(fits(t))return t;}
  };
  const cycle=(n:number)=>ELEMENTS[(n%3+3)%3];
  const indexOf=(e:Element)=>ELEMENTS.indexOf(e);
  // Keep the veil spacing and charge requirements of each hand-authored
  // riddle. On a rematch vary every ordinary element independently.
  const pack=(s:string)=>[...s].map(c=>seed&&c!=="V"?pick(ELEMENTS):signs[c]);
  const magic=(road:string,charge:number,filter:(sign:Attack,i:number,all:Attack[])=>Value[])=>{
    const attacks=pack(road);
    return {moves:attacks.map((a,i)=>move(a,...filter(a,i,attacks))),charge,target:best(attacks,charge)};
  };
  switch(TRIALS[index]?.id){
    case "first-drop":
      return [ordinary([move("leaf","leaf")]),ordinary([move("leaf","leaf"),move("leaf","leaf")])];
    case "briar-patch":
      return each((a,i)=>{
        const bed:Element[]=[a];
        for(let k=0;k<=i%3+1;k++){const pair=pick(ELEMENTS);bed.push(pair,pair);}
        return move(a,shuffle(bed));
      });
    case "garland":
      return each((a,i)=>{
        const n=5+i%4;
        const ring=search(()=>Array.from({length:n},()=>pick(ELEMENTS)),r=>{
          const twins=r.filter((_,k)=>r[(k+n-1)%n]===r[(k+1)%n]);
          return twins.length===1&&twins[0]===a;
        });
        return move(a,ring);
      });
    case "postmarks":
      return each((a,i)=>{
        const n=5+i%2*2;
        const stamps=shuffle([1,2,3].flatMap(day=>[7,10,13,18].map(hour=>({day,hour})))).slice(0,n);
        const middle=[...stamps].sort((p,q)=>p.day-q.day||p.hour-q.hour)[(n-1)/2];
        return move(a,stamps.map(v=>({...v,sign:v===middle?a:pick(ELEMENTS)})));
      });
    case "three-beds":
      return each((a,i)=>{
        const beds=Array.from({length:3+i%2},():string[]=>[a,"mint"]);
        for(const sign of ELEMENTS)if(sign!==a){
          const bare=roll(beds.length);
          beds.forEach((bed,k)=>k!==bare&&bed.push(sign));
        }
        for(const bed of beds)if(roll(2))bed.push(pick(["sage","thyme"]));
        return move(a,beds.map(bed=>shuffle(bed)));
      });
    case "anneal":
      return each((a,i)=>{
        const goal=a==="rain"?-(i%2)*(1+roll(20)):a==="fire"?60+(i%2)*(1+roll(80)):i%2?59:1;
        const x=roll(9),y=roll(9),middle=[goal-x,goal-y,goal+x+y];
        // One liar tugs the plain average hard towards the wrong spell.
        const [low,high]=a==="fire"?[400+roll(90),1+roll(5)]:[1+roll(5),400+roll(90)];
        return move(a,shuffle([...middle,Math.min(...middle)-low,Math.max(...middle)+high]));
      });
    case "ratchet":
      return each((a,i)=>{
        const clicks=Array.from({length:3+i%3},()=>(1+roll(8))*(roll(2)?1:-1));
        if(i%2)clicks.splice(1+roll(clicks.length-1),0,0);
        const since=clicks.slice(clicks.lastIndexOf(0)+1).reduce((n,k)=>n+k,0);
        // Land on the right tooth from either direction. The last click is never a zero.
        const turn=((indexOf(a)-since)%3+3)%3;
        clicks.push(roll(2)?turn+3:turn-3);
        return move(a,clicks);
      });
    case "bellows":
      return each((a,i)=>{
        const n=3+i%3,blowing=a==="rain"?0:a==="fire"?n:1+roll(n-1);
        return move(a,shuffle(Array.from({length:n},(_,k)=>{
          const left=!!roll(2);
          return [left,k<blowing?!left:left];
        })));
      });
    case "peal":
      return each(a=>{
        const gaps=shuffle([2,3,4,5,7,9]);
        const bells=Object.fromEntries(shuffle(ELEMENTS).map((e,k)=>[e,gaps[k]]));
        const minute=search(()=>bells[a]*(1+roll(30)),
          m=>ELEMENTS.every(e=>bells[e]<=bells[a]||m%bells[e]!==0));
        return move(a,bells,minute);
      });
    case "layers":
      return each((a,i)=>{
        const n=3*roll([5,900,700_000][i%3])+3+indexOf(a);
        // Exactly enough, or one ingot short of another layer.
        return move(a,n*(n+1)/2+(i%2?n:0));
      });
    case "pennant":
      return each((a,i)=>{
        const said:string[]=[...Array.from({length:i%3+1},()=>pick(ELEMENTS)),a];
        said.push(...shuffle(["rest",""]).slice(0,i%3));
        return move(a,said.map((w,k)=>{
          const flag=(i+k)%2?w.toUpperCase():w;
          return k%3===1?` ${flag} `:flag;
        }).join("/"));
      });
    case "carousel":
      return each((a,i)=>{
        const flags=Array.from({length:4+i%3},()=>pick(ELEMENTS)),stride=2+roll(6),turn=1+i+roll(9);
        flags[(turn-1)*stride%flags.length]=a;
        return move(a,flags,stride,turn);
      });
    case "crosswind":
      return each((a,i)=>{
        const lean=(gusts:number[])=>{
          let wind=0,high=0,low=0;
          for(const g of gusts){wind+=g;high=Math.max(high,wind);low=Math.min(low,wind);}
          return high+low;
        };
        return move(a,search(()=>Array.from({length:4+i%4},()=>(1+roll(6))*(roll(2)?1:-1)),
          g=>a==="fire"?lean(g)>0:a==="rain"?lean(g)<0:!lean(g)));
      });
    case "cipher":
      return each(a=>{
        const abc="abcdefghijklmnopqrstuvwxyz",shift=1+roll(25);
        return move(a,[...a].map(c=>abc[(abc.indexOf(c)+shift)%26]).join(""),shift);
      });
    case "echo":
      // n names a spell, s repeats the last one and b goes back one further.
      return ["nnbsnb","nsnbbs","nnbbsnb"].map(road=>{
        const sent:Element[]=[];
        return ordinary([...road].map(c=>{
          const last=sent[sent.length-1];
          const a=c==="s"?last:c==="b"?sent[sent.length-2]:pick(ELEMENTS.filter(e=>e!==last));
          sent.push(a);
          return move(a,c==="s"?"same":c==="b"?"back":a);
        }));
      });
    case "undertow":
      return each((a,i)=>{
        const others=ELEMENTS.filter(v=>v!==a);
        const votes:string[]=i%2?[a,a,a,...others,others[0]]:[a,a,...others];
        return move(a,shuffle([...votes,...Array<string>(i%2?4:3).fill("glub")]));
      });
    case "pearls":
      return each(a=>{
        const {pearls,worth}=search(()=>({
          pearls:Object.fromEntries(shuffle(["blue","red","green","sand"]).map(k=>[k,1+roll(5)])),
          worth:Object.fromEntries(["blue","red","green"].map(k=>[k,(1+roll(4))*(roll(2)?1:-1)])),
        }),n=>{
          const tide=Object.keys(n.worth).reduce((sum,k)=>sum+n.worth[k]*n.pearls[k],0);
          return a==="rain"?tide>0:a==="fire"?tide<0:!tide;
        });
        return move(a,pearls,worth);
      });
    case "tidebook":
      return each((a,i)=>{
        const notes=search(()=>Array.from({length:4+i%3},()=>({mark:pick(ELEMENTS),clear:!!roll(2),tide:1+roll(4)})),all=>{
          const clear=all.filter(n=>n.clear),low=Math.min(...clear.map(n=>n.tide));
          const tied=clear.filter(n=>n.tide===low);
          return tied.length===1+i%2&&tied[tied.length-1].mark===a&&(tied.length<2||tied[0].mark!==a)&&
            all.some(n=>!n.clear&&n.tide<=low&&n.mark!==a);
        });
        return move(a,notes);
      });
    case "calm":
      return each((a,i)=>{
        const waves=search(()=>Array.from({length:5+i%3},()=>({sign:pick(ELEMENTS),height:1+roll(9)})),all=>{
          const sums=all.slice(2).map((w,k)=>w.height+all[k].height+all[k+1].height),low=Math.min(...sums);
          return sums.filter(s=>s===low).length===1&&all[sums.indexOf(low)+1].sign===a;
        });
        return move(a,waves.map(w=>[w.sign,w.height]));
      });
    case "patches":
      return each((a,i)=>{
        const letter:Record<string,Element>={L:"leaf",F:"fire",R:"rain"};
        const pond=search(()=>Array.from({length:4},()=>Array.from({length:6},()=>pick([..."LFR."])).join("")),rows=>{
          const seen=new Set<number>(),best:Record<string,number>={L:0,F:0,R:0},all={...best};
          for(let k=0;k<24;k++){
            const c=rows[Math.floor(k/6)][k%6];
            if(c===".")continue;
            all[c]++;
            const wait=seen.has(k)?[]:[k];
            seen.add(k);
            let size=0;
            for(let at=wait.pop();at!==undefined;at=wait.pop()){
              size++;
              for(const to of [at-6,at+6,...(at%6?[at-1]:[]),...(at%6<5?[at+1]:[])])
                if(to>=0&&to<24&&!seen.has(to)&&rows[Math.floor(to/6)][to%6]===c){seen.add(to);wait.push(to);}
            }
            best[c]=Math.max(best[c],size);
          }
          const rank=(n:Record<string,number>)=>Object.keys(n).sort((p,q)=>n[q]-n[p]);
          const [first,second]=rank(best);
          // Every other pond has a decoy with more pads that never join up.
          return letter[first]===a&&best[first]>best[second]&&(i%2===0||all[rank(all)[0]]>all[first]);
        });
        return move(a,pond);
      });
    case "nova":
      return ["LFRV","FRLVR","RLFVFLRV"].map(s=>magic(s,0,a=>[a]));
    case "reserve":
      return ["VVLR","LVVRF","RVVFLRV"].map(s=>magic(s,1,a=>[a]));
    case "parallax":
      return ["FRLV","RRLFV","RLLVRFFV"].map(s=>magic(s,0,(a,i)=>{
        const turn=(i+roll(3))%3;
        return [a==="veil"?"veil":cycle(indexOf(a)-turn),turn];
      }));
    case "flipside":
      return ["LFRVFRLV","FRLVRLFVLR","RLFVFLRVLRF"].map(s=>magic(s,0,(a,i,all)=>{
        const down=all.slice(0,i).filter(v=>v==="veil").length%2;
        return [a==="veil"||!down?a:cycle(indexOf(a)-1)];
      }));
    case "lullaby":
      return ["LFRV","FRLVR","RLFVFLRV"].map(s=>magic(s,0,a=>{
        if(a==="veil")return [0];
        return [search(()=>1+roll(400),night=>{
          let x=1,y=2;
          for(let n=1;n<night;n++)[x,y]=[y,(x+y)%3];
          return x%3===indexOf(a);
        })];
      }));
    case "accounts":
      return each((a,i)=>{
        const low=cycle(indexOf(a)+1),middle=cycle(indexOf(a)+2);
        const v=3+roll(5)+i;
        const rows=[{ink:a,n:v-2},{ink:a,n:3},{ink:low,n:v},{ink:middle,n:v-1}];
        return move(a,shuffle(rows));
      });
    case "footnotes":
      return each((a,i)=>{
        const route=shuffle(["birch","elm","ash","yew","bay","oak"]);
        const start=route[0],rooms:Record<string,string>={};
        const count=1+i%5;
        for(let k=0;k<route.length;k++)
          rooms[route[k]]=k===count-1?a:k<count?route[k+1]:pick(ELEMENTS);
        return move(a,Object.fromEntries(shuffle(Object.entries(rooms))),start);
      });
    case "stacks":
      return each((a,i)=>{
        function stack(goal:Element,depth:number):string[]{
          if(depth===0)return [goal];
          const loser=cycle(indexOf(goal)-1);
          const order=shuffle([goal,loser]);
          return [...stack(order[0],depth-1),...stack(order[1],depth>1?1:0),"duel"];
        }
        return move(a,stack(a,i%3+1));
      });
    case "errata":
      return each((a,i)=>{
        const entries=search(()=>{
          const shelf=new Map<string,Element>(),lines:string[][]=[];
          const items=shuffle(["hat","bell","key","boot","lamp"]);
          for(let k=0;k<8+i%3;k++){
            const item=k<4?items[k]:pick(items);
            if(k>3&&shelf.has(item)&&roll(2)){shelf.delete(item);lines.push(["void",item]);}
            else{const ink=pick(ELEMENTS);shelf.set(item,ink);lines.push(["write",item,ink]);}
          }
          return {lines,shelf};
        },({lines,shelf})=>{
          const tally=(inks:string[])=>ELEMENTS.map(e=>inks.filter(k=>k===e).length);
          const left=tally([...shelf.values()]),most=Math.max(...left);
          const wrote=tally(lines.map(l=>l[2]));
          return left[indexOf(a)]===most&&left.filter(n=>n===most).length===1&&
            lines.some(l=>l[0]==="void")&&(i%2===0||wrote[indexOf(a)]<Math.max(...wrote));
        }).lines.map(l=>l.join(","));
        // Blank lines trip up a program that takes everything but a write for a void.
        for(let k=0;k<=i%2;k++)entries.splice(1+roll(entries.length),0,"");
        return move(a,entries.join("\n"));
      });
    case "cabinet":
      return each((a,i)=>{
        const names=shuffle(["top","left","blue","tall","thin","back","oak","tin"]);
        let drawer:Record<string,Value>={page:a,[names[0]]:pick(ELEMENTS)};
        for(let k=0;k<=i%4;k++)drawer=Object.fromEntries(shuffle(Object.entries({
          [names[k+1]]:drawer,[names[k+2]]:{note:pick(ELEMENTS)},note:pick(ELEMENTS),
        })));
        return move(a,drawer);
      });
    case "crown":
      return [0,1,2].map(n=>ordinary(Array.from({length:4},(_,k)=>{
        function crown(depth:number):[Value,Element] {
          if(!depth){const x=pick(ELEMENTS);return [x,x];}
          const [l,a]=crown(depth-1),[r,b]=crown(roll(depth));
          return [[l,r],response(a,b)];
        }
        const [tree,a]=crown((n+k)%4+1);
        return move(a,tree);
      })));
    case "tomorrow":
      return ["LFRV","RFLFV","FLRFLRFV"].map(s=>magic(s,3,(_a,i,all)=>[all.slice(i,i+4)]));
    case "stairs":
      return each((a,i)=>{
        const halls=["ash","bay","elm","fir","oak","yew"];
        const flights=(ways:Record<string,string[]>,next:(to:string[])=>string[])=>{
          const seen=new Set(["door"]);
          for(let now=["door"],n=0;now.length;n++){
            if(now.includes("roof"))return n;
            now=[...new Set(now.flatMap(h=>next(ways[h])))].filter(h=>!seen.has(h));
            now.forEach(h=>seen.add(h));
          }
          return 0;
        };
        const ways=search(()=>Object.fromEntries(["door",...shuffle(halls),"roof"].map(h=>
          [h,h==="roof"?[]:shuffle([...halls,"roof"].filter(to=>to!==h)).slice(0,1+roll(3))])),w=>{
          const n=flights(w,to=>to),first=flights(w,to=>to.slice(0,1));
          return n>1&&n%3===indexOf(a)&&(i%2===0||(first>0&&first%3!==n%3));
        });
        return move(a,ways);
      });
    case "lanterns":
      return each((a,i)=>{
        const {oil,night}=search(()=>({oil:Array.from({length:4+i%3},()=>3+roll(12)),night:12+roll(24)}),({oil,night})=>{
          const sums=new Set([0]);
          for(const n of oil)for(const s of [...sums])if(s+n<=night)sums.add(s+n);
          const most=Math.max(...sums);
          const greedy=[...oil].sort((p,q)=>q-p).reduce((s,n)=>s+n<=night?s+n:s,0);
          const plain=oil.reduce((s,n)=>s+n<=night?s+n:s,0);
          return most%3===indexOf(a)&&greedy%3!==most%3&&(i%2===0||plain%3!==most%3);
        });
        return move(a,oil,night);
      });
    case "dawn":
      return ["LVVFRV","FVRVLRRV","LRFVVFFVRV"].map((s,n)=>({
        ...magic(s,n,(_a,i,all)=>[all.slice(i)]),showHearts:true,
      }));
    default:
      throw new RangeError("There is no such tower lesson.");
  }
}
