export interface Master {
  id:string;
  name:string;
  title:string;
  art:string;
  focus:string;
  ink:string;
  light:number;
  intro:string;
  secret:string;
  parting:string;
}

/** Each teacher carries one of the seven drops on the clock. Their
 * testimony is deliberately a little different from the schoolbook. */
export const COUNCIL:Master[]=[
  {id:"briar",name:"Briar",title:"Keeper of the rose",art:"Thorn",focus:"Return values & branches",
    ink:"#205b42",light:0x85df6b,
    intro:"I put a leaf in an envelope last spring. Today the same envelope came back, still warm, with a scorch mark shaped like a little snake. Have a look at the postmark.",
    secret:"It says tomorrow. The clock on our roof is sending the whole valley the same day twice. The first time around, nobody thought to write anything down.",
    parting:"Keep this rose. If you see it on the bush again tomorrow, we’ve got work to do."},
  {id:"flint",name:"Flint",title:"The bell founder",art:"Cinder",focus:"Numbers & Boolean logic",
    ink:"#903726",light:0xff7846,
    intro:"I cast the clock’s bell in the old forge. Three teeth on the hammer, three kinds of weather. Today it rang four times. I’ve spent the last six hours counting to three.",
    secret:"There. The little brass tooth with the bite taken out of it. That’s no fault in the casting. Something tried to stop the bell.",
    parting:"I can mend a tooth. I’d rather know who was brave enough to bite it."},
  {id:"kite",name:"Kite",title:"Courier of the high road",art:"Quill",focus:"Strings & sequences",
    ink:"#266380",light:0x68deec,
    intro:"See this flag? It flew up from the valley floor just now. Except the wind’s blowing down the hill. Whichever way the weather goes, a message knows its own address.",
    secret:"The flags spell a name. Serein. Old maps have it under the pond, in the space where cartographers like to draw monsters.",
    parting:"Ask Maris about the monster. Ask nicely. She owes it a hat."},
  {id:"maris",name:"Maris",title:"Reader of shallows",art:"Pearl",focus:"Loops & filtering",
    ink:"#215d69",light:0x4bd9c0,
    intro:"My hat went in off the end of Bellwater Dock. A mouth as wide as the bridge handed it back, with a great deal more care than I’d ever shown it.",
    secret:"Serein sleeps under the pond. Each spring we put one drop of her venom in the clock. It eats the rust that grows between yesterday and tomorrow.",
    parting:"The bottle this year was full. Too full. A second drop fell in."},
  {id:"nix",name:"Nix",title:"Steward of the little moon",art:"Crescent",focus:"Resources & state",
    ink:"#67417f",light:0xd381fa,
    intro:"Yes, it was me. A drop for the clock, and one for my own small wish. I thought if the day came round again, I might get to say a proper goodbye.",
    secret:"My brother left with the dawn caravan. Every time I get to the gate, it’s morning again. The cart is there. He’s just about to climb aboard.",
    parting:"I’ll write him a letter. I know someone with a very fast flag."},
  {id:"orrin",name:"Orrin",title:"Archivist of lost things",art:"Ink",focus:"Records, links & stacks",
    ink:"#76412a",light:0xffbc63,
    intro:"I keep two ledgers. One for things we’ve lost, one for things we’ve found. The same page has been turning up in both. Give me a hand with the footnotes.",
    secret:"I found Serein’s original bargain. If the hands turn back, seven keepers must lend her one memory each. The last has to be a memory of leaving.",
    parting:"I’ve left a space on the shelf for Nix’s letter. I’d be delighted to keep it empty."},
  {id:"solenne",name:"Solenne",title:"First light of the Order",art:"Halo",focus:"Recursion & strategy",
    ink:"#835220",light:0xffdb65,
    intro:"The sky clock can show all the paths a day might take. It cannot tell me which one to keep. Walk a few of them with me before the bell rings.",
    secret:"Do you hear the wheels? The caravan has gone. At last, it has gone. Seven drops for seven memories, and the serpent is stirring.",
    parting:"Tomorrow is a brave little word. I think we can say it again."},
];
export const PER_MASTER=3;
export const masterOf=(index:number)=>Math.floor(index/PER_MASTER);
export const masterModel=(index:number)=>"wizard_"+COUNCIL[index].id;
