export interface Master {
  id:string;
  name:string;
  title:string;
  art:string;
  focus:string;
  ink:string;
  light:number;
  /** The first thing they say to you, outside the tower. */
  hello:string;
  intro:string;
  secret:string;
  parting:string;
  /** What they open with once the clock is mended. */
  since:string;
}

/** Each teacher carries one of the seven drops on the clock. Their
 * testimony is deliberately a little different from the schoolbook. */
export const COUNCIL:Master[]=[
  {id:"briar",name:"Fig",title:"Keeper of the rose",art:"Thorn",focus:"Pairs, rings & sets",
    ink:"#205b42",light:0x85df6b,
    hello:"Oh. You’re the one who built it all. I’m Fig. We moved in on Tuesday. I’ve been meaning to come and say hello, and then I kept finding reasons to water things.",
    intro:"I put a leaf in an envelope the day we moved back in. This morning the same envelope came back, still warm, with a scorch mark shaped like a little snake. Have a look at the postmark.",
    secret:"It says tomorrow. The clock on our roof is sending the whole valley the same day twice. The first time around, nobody thought to write anything down.",
    parting:"Keep this rose. If you see it on the bush again tomorrow, we’ve got work to do.",
    since:"A snail ate the rose. Overnight, while it was a different day. It’s the best news I’ve had in years."},
  {id:"flint",name:"Tonko",title:"The bell founder",art:"Cinder",focus:"Averages, cycles & halving",
    ink:"#903726",light:0xff7846,
    hello:"HELLO! Tonko. Bells, mostly. You’ll be the founder. I’ve been round the whole town tapping things. It’s good work. All of it. I looked for something wrong three times.",
    intro:"I cast the clock’s bell in the old forge. Three teeth on the hammer, three kinds of weather. Today it rang four times. I’ve spent the last six hours counting to three.",
    secret:"There. The little brass tooth with the bite taken out of it. That’s no fault in the casting. Something tried to stop the bell.",
    parting:"I can mend a tooth. I’d rather know who was brave enough to bite it.",
    since:"Took a lesson on the green! Eleven came. I was only asked to whisper twice. Three times."},
  {id:"kite",name:"Kite",title:"Courier of the high road",art:"Quill",focus:"Messages & memory",
    ink:"#266380",light:0x68deec,
    hello:"Kite. Courier. We’ve not met, though I’ve walked your roads all week. Very good roads. They weren’t here when I left. Nothing was, by the end, I’m told.",
    intro:"See this flag? It flew up from the valley floor just now. Except the wind’s blowing down the hill. Whichever way the weather goes, a message knows its own address.",
    secret:"The flags spell a name. Old When. Old maps have it under the pond, in the space where cartographers like to draw monsters.",
    parting:"Ask Skim about the monster. Ask nicely. She owes it a hat.",
    since:"I walked out past the old oak today. There’s a different crow in it. I took my hat off to him."},
  {id:"maris",name:"Skim",title:"Reader of shallows",art:"Pearl",focus:"Filters, windows & maps",
    ink:"#215d69",light:0x4bd9c0,
    hello:"Skim. I read water. You’ve a nice pond. I’m told somebody wanted to drain it and you wouldn’t have it. So. Thank you for that.",
    intro:"My hat went in off the end of Marlo’s pier. A mouth as wide as the bridge handed it back, with a great deal more care than I’d ever shown it.",
    secret:"Old When sleeps under the pond. Each September we put one drop of her venom in the clock. It eats the rust that grows between yesterday and tomorrow.",
    parting:"The bottle that year was full. Too full. A second drop fell in.",
    since:"Old When’s asleep again. She still hums, if you know where to stand. Pip does the top line."},
  {id:"nix",name:"Io",title:"Steward of the little moon",art:"Crescent",focus:"Resources & state",
    ink:"#67417f",light:0xd381fa,
    hello:"Oh. Hello. I’m Io. I’m usually up when nobody’s about. I did wonder if you’d rather we hadn’t come back. You can say. I’d understand it.",
    intro:"Yes, it was me. A drop for the clock, and one for my own small wish. I thought if the day came round again, I might get to say a proper goodbye.",
    secret:"My brother left with the dawn caravan. Every time I get to the gate, it’s morning again. The cart is there. He’s just about to climb aboard.",
    parting:"I’ll write him a letter. I know someone with a very fast flag.",
    since:"I was up for the dawn caravan. I waved it off. Then I went back to bed, like anybody would."},
  {id:"orrin",name:"Docket",title:"Archivist of lost things",art:"Ink",focus:"Ledgers, links & drawers",
    ink:"#76412a",light:0xffbc63,
    hello:"Docket. Archivist. Item: one founder, long overdue an introduction. I’ve read your town’s records cover to cover. We come out of them rather badly, and quite rightly.",
    intro:"I keep two ledgers. One for things we’ve lost, one for things we’ve found. The same page has been turning up in both. Give me a hand with the footnotes.",
    secret:"I found Old When’s original bargain. If the hands turn back, seven keepers must lend her one memory each. The last has to be a memory of leaving.",
    parting:"I’ve left a space on the shelf for Io’s letter. I’d be delighted to keep it empty.",
    since:"Dot’s note hangs on the inside of our front door now. We’ll see it whenever somebody knocks."},
  {id:"solenne",name:"Noon",title:"First light of the Order",art:"Halo",focus:"Recursion & strategy",
    ink:"#835220",light:0xffdb65,
    hello:"You’ll be the one who relit the stone. I’m Noon. I took the Order away when Offby needed it. You did what we should have stayed to do. I wanted to say that before anything else.",
    intro:"The sky clock can show all the paths a day might take. It cannot tell me which one to keep. Walk a few of them with me before the bell rings.",
    secret:"Do you hear the wheels? The caravan has gone. At last, it has gone. Seven drops for seven memories, and the serpent is stirring.",
    parting:"Tomorrow is a brave little word. I think we can say it again.",
    since:"It’s nearly Tuesday. I’ve been practising on the stairs. I’m told I explain too much."},
];
export const PER_MASTER=5;
export const masterOf=(index:number)=>Math.floor(index/PER_MASTER);
export const masterModel=(index:number)=>"wizard_"+COUNCIL[index].id;
