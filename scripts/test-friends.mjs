import test from "node:test";
import assert from "node:assert/strict";
import { TRAVELLING_PIP } from "../src/content/people/traveller.ts";
import { CURVE, MAX_HEARTS, heartCost, heartTotal, heartsFilled, rescale } from "../src/heart-curve.ts";
import { founderName } from "../src/founder.ts";
import { store } from "../src/state.ts";
import { ledger } from "../src/order/journal.ts";
import { befriend, bond, early, GAIN, hearts, MOMENTS, shareMoment, shoulderTalk, waiting } from "../src/friends.ts";
import { PEOPLE, personById } from "../src/content/people/index.ts";
import { isWizard, WIZARDS } from "../src/content/people/order.ts";
import { SHOULDER, shoulderLines } from "../src/content/people/shoulder.ts";
import { BUILDINGS } from "../src/content/index.ts";
import { COUNCIL, masterModel } from "../src/order/council.ts";
import { LAST_PAGE, STORY } from "../src/order/story.ts";
import { fresh, packVillage, readVillage } from "../src/save-format.ts";
import { modelOf, toLine } from "../src/ui/speakers.ts";
import { knownLoves } from "../src/life/gifts.ts";

// The store schedules a save on every change; there is nowhere to save to here.
globalThis.window={setTimeout:()=>0};

test("each heart costs more than the last, and the totals add up",()=>{
  let sum=0;
  for(let n=1;n<=MAX_HEARTS;n++){
    sum+=heartCost(n);
    assert.equal(heartTotal(n),sum);
    assert.ok(heartCost(n)>(n>1?heartCost(n-1):100));
    assert.equal(heartsFilled(sum),n);
    assert.equal(heartsFilled(sum-1),n-1);
  }
});

test("old saves keep their hearts and moments, and are rescaled only once",()=>{
  for(let points=0;points<=1000;points+=5){
    assert.equal(heartsFilled(rescale(points)),Math.floor(points/100),points);
    if(points)assert.ok(rescale(points)>=rescale(points-5));
  }
  const old=fresh();
  delete old.curve;
  old.friends={miller:{points:450,met:true,asked:[],talkedOn:"",heard:3,milestones:2}};
  const now=readVillage(packVillage(old,"3.3.2"));
  assert.equal(now.curve,CURVE);
  assert.equal(heartsFilled(now.friends.miller.points),4);
  assert.equal(now.friends.miller.milestones,2);
  assert.deepEqual(readVillage(packVillage(now,"3.4.0")),now);
});

test("no villager reaches ten hearts in under three weeks, even on perfect days",()=>{
  for(const p of PEOPLE.filter(p=>p.id!=="pip")){
    const home=BUILDINGS.find(b=>b.id===p.home);
    const once=(home?home.challenges.length*GAIN.part+GAIN.finished:0)+(isWizard(p.id)?3*GAIN.duel+GAIN.drop:0);
    const asked=p.questions.map(q=>Math.max(...q.choices.map(c=>c.points)));
    let points=once,days=0;
    while(points<heartTotal(MAX_HEARTS)){
      points+=GAIN.talk+40+(asked[days]??0);
      days++;
    }
    assert.ok(days>=21,`${p.name}: ${days}`);
  }
});

test("a moment holds its heart until it is shared, and no points are lost",()=>{
  const p=personById.get("merchant");
  assert.equal(befriend(p.id,heartTotal(1)).after,1);
  const g=befriend(p.id,heartCost(2));
  assert.deepEqual([g.after,g.ready,waiting(p.id)],[1,true,true]);
  assert.equal(befriend(p.id,heartCost(3)).ready,false);
  assert.equal(hearts(p.id),1);
  const m=shareMoment(p);
  assert.deepEqual([m.line,m.n,m.gain.before,m.gain.after],[p.milestones[0],1,1,3]);
  assert.equal(shareMoment(p),null);
  befriend(p.id,1e6);
  for(let n=2;n<=MOMENTS;n++)assert.equal(shareMoment(p).n,n);
  assert.equal(hearts(p.id),MAX_HEARTS);
  assert.equal(shareMoment(p),null);
});

test("a moment that belongs later in the story waits for it, and keeps its points",()=>{
  const p=personById.get("innkeeper"),{done}=store.data;
  befriend(p.id,1e6);
  for(let n=1;n<MOMENTS;n++)assert.equal(shareMoment(p).n,n);
  assert.deepEqual([waiting(p.id),early(p.id),hearts(p.id),shareMoment(p)],[false,true,9,null]);
  store.data.done=BUILDINGS.flatMap(b=>b.challenges.map(c=>c.id));
  assert.deepEqual([waiting(p.id),early(p.id)],[true,false]);
  assert.equal(shareMoment(p).gain.after,MAX_HEARTS);
  // Lord Chuck stays at arm's length until he has lost the hearing.
  const chuck=personById.get("lord_vane");
  befriend(chuck.id,1e6);
  assert.equal(shareMoment(chuck).n,1);
  store.data.done=[];
  assert.deepEqual([early(chuck.id),hearts(chuck.id),shareMoment(chuck)],[true,3,null]);
  // A teacher keeps the second moment until their drop is back; Noon's fourth waits for the dawn.
  const kite=personById.get("wizard_kite"),noon=personById.get(masterModel(COUNCIL.length-1)),l=ledger();
  for(const w of [kite,noon])befriend(w.id,1e6);
  assert.equal(shareMoment(kite).n,1);
  assert.ok(early(kite.id));
  l.kept.push(kite.id.slice(7));
  assert.equal(shareMoment(kite).n,2);
  for(let n=1;n<=3;n++)assert.equal(shareMoment(noon).n,n);
  assert.ok(early(noon.id));
  l.finale=true;
  assert.equal(shareMoment(noon).n,4);
  l.kept=[];l.finale=false;store.data.done=done;
});

test("everyone has five moments",()=>{
  for(const p of PEOPLE)assert.equal(p.milestones.length,MOMENTS,p.id);
});

test("the seven wizards are the council, and each is a whole friend",()=>{
  assert.deepEqual(WIZARDS.map(w=>w.id).sort(),COUNCIL.map((_,i)=>masterModel(i)).sort());
  COUNCIL.forEach((m,i)=>{
    const p=personById.get(masterModel(i));
    assert.equal(p.name,m.name);
    assert.equal(modelOf(m.name),p.id);
    assert.ok(m.hello && p.talk.length===4 && p.talk.every(t=>t.length) && p.questions.length);
    assert.doesNotThrow(()=>knownLoves(p.id));
  });
});

test("Act V has a scene for every drop and one for the dawn, told by the council and Pip",()=>{
  assert.equal(STORY.length,COUNCIL.length+1);
  assert.equal(new Set(STORY.map(s=>s.title)).size,STORY.length);
  const names=[...COUNCIL.map(m=>m.name),"Pip"];
  STORY.forEach((s,i)=>{
    const lines=s.lines.map(toLine);
    assert.ok(lines.every(l=>names.includes(l.who) && !/^[A-Z][a-z]+: /.test(l.text)),s.title);
    assert.ok(lines.some(l=>l.who==="Pip") && lines.some(l=>l.who!=="Pip"),s.title);
    if(i<COUNCIL.length)assert.ok(lines.some(l=>l.who===COUNCIL[i].name),s.title);
  });
  assert.ok(COUNCIL.every(m=>m.since) && LAST_PAGE.text.length>=3);
});

test("the name on the tavern door is the player's name",()=>{
  assert.equal(founderName('founder = "Ada"\nprint(founder)'),"Ada");
  assert.equal(founderName("tavern='The Coil'\nfounder  =  'Zoë O-Brien'"),"Zoë O-Brien");
  for(const s of ["",'# founder = "Ada"','founder = "your name here"','founder = ""','founder = input()',
    'founder = "<img src=x>"','founder = "**Bob**"',`founder = "${"a".repeat(40)}"`])
    assert.equal(founderName(s),undefined,s);
});

test("everyone but Pip has something to say about Pip on your shoulder",()=>{
  for(const p of PEOPLE.filter(p=>p.id!=="pip")){
    assert.ok(SHOULDER[p.id]?.length>=2,p.id);
    SHOULDER[p.id].forEach((_,n)=>{
      for(const name of [undefined,"Ada"]){
        const lines=shoulderLines(p.id,n,name).map(toLine);
        assert.equal(lines[0].who,p.name);
        for(const l of lines){
          assert.ok(l.who===p.name || l.who==="Pip",l.text);
          assert.ok(!/[{}]|^Pip:/.test(l.text),l.text);
        }
      }
    });
    const heard=new Set(SHOULDER[p.id].map(()=>shoulderTalk(p.id,0).join()));
    assert.equal(heard.size,SHOULDER[p.id].length);
    assert.ok(shoulderTalk(p.id,0));
    assert.equal(shoulderTalk(p.id,.3),null);
  }
  assert.ok(bond("miller").seen.some(k=>k.startsWith("shoulder:")));
});

test("Pip never mentions the wizards before they come back",()=>{
  const about = TRAVELLING_PIP.sayings.filter(s=>/wizard|tower|Kite|\bdrops\b/i.test([s.say].flat().join(" ")));
  assert.ok(about.length>=5);
  assert.deepEqual(about.filter(s=>s.after!=="order"),[]);
});
