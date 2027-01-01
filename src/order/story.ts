import type { Chronicle } from "../content/types.ts";

// Act V, "The Long Afternoon" (STORY.md). One scene follows each drop, in council
// order, and the last follows the dawn. "Name: text" is that person; the rest is Pip.
export interface Scene { title: string; lines: string[] }

export const STORY: Scene[] = [
  { title: "Nobody Came", lines: [
    "Fig: So we’ve had today already, and it’s come round again. You can’t feel it yet. The bread goes stale twice.",
    "Fig: The clock caught like this once before. The twenty-first of September, three hundred years ago. The day we left.",
    "I know what day it was.",
    "Fig: Dot Quine came up the road that morning. I saw her from my window, with something small and green in her pocket. She knocked. Noon asked me who it was.",
    "Fig: I closed the shutters. I said, ‘Nobody.’",
    "...I’m not nobody.",
    "Fig: No. You’re not. That’s my memory. It’s a mean little thing, but Old When will want a true one.",
  ] },
  { title: "The Bitten Bell", lines: [
    "Tonko: That bell was set for half past four. That was the signal. Packs on, boots on, off we go.",
    "Tonko: We sat there, waiting for it. The sun stopped on the windowsill. It just STOPPED. In the end Noon stood up and we went without a bell.",
    "Tonko: I told everyone it was a fault in the casting. I said it the whole way down the road. I knew it wasn’t. I was too proud to climb up and look.",
    "Tonko: And now I’ve looked. Teeth marks! About so wide. What’s got teeth that size?",
    "Mice. Big ones. Can we go? My tail’s cold.",
    "Tonko: Mice. Right you are.",
    "Tonko: ...Founder. Your friend’s gone a funny colour.",
  ] },
  { title: "The Same Oak", lines: [
    "Kite: Here’s mine, then. I walked in front that day. We were off to find a cure for the stones. We were going to be quick.",
    "Kite: There’s an oak on that road with a crow in it. We passed it. An hour on, we passed it again. Same oak, same crow, same light. Quarter past four.",
    "Kite: I didn’t tell the others. Who wants a courier who’s lost? So we kept walking. Then somewhere behind us a clock went tick, and there was a light on the north hill, and we ran.",
    "Kite: It was one afternoon. For us.",
    "It was three hundred years for me.",
    "Kite: I know. If I’d said something at the oak, I could have turned us round. That’s the one I’m giving back.",
  ] },
  { title: "The Low Part", lines: [
    "Skim: Old When’s a serpent. Longer than the valley, and mostly asleep. She keeps the hours. That’s all I was ever told.",
    "Skim: I poured the venom that year. I saw the bottle was wrong. I thought, well, somebody will have had a reason. I didn’t ask. That’s mine.",
    "Skim: Come here. Put your ear to the water. She’s humming.",
    "...That’s MY hum! I made that up! I hummed it on the stone, so it wouldn’t be so quiet.",
    "Skim: You hummed it right over her head for three hundred years. Who did you think was doing the low part?",
    "...I thought it was the stone.",
    "Skim: No. That was company.",
  ] },
  { title: "Half Each", lines: [
    "Io: You’ve had my half of it. I overslept, I missed him, and I wanted the morning back. I’ve never understood the rest.",
    "Io: One drop too many should make a day come round again. It shouldn’t stop it dead at a quarter past four.",
    "...That was me.",
    "Io: Pip?",
    "There’s a gap under your door. When nobody answered, I went in. Dot didn’t know. I heard you all packing. I heard somebody say, ‘When the bell goes.’ So I climbed up and I bit it. I thought, if it can’t ring, they can’t leave.",
    "And everything stopped. And Dot wrote down that the stones had done it, and I never told her. I forgot a lot of things on that rock. I never forgot that.",
    "Io: I turned the day back, and you held it still. It took both of us. That’s half each. I’ve done the sum. It comes out even.",
    "...Half is still a lot.",
    "Io: It is. It’s a good deal less than all of it.",
    "Don’t be nice to me. I’m in the middle of being cross with you.",
  ] },
  { title: "Lost and Found", lines: [
    "Docket: One page, in both ledgers. It was lost and found on the same day, you see, and the day was never finished.",
    "Docket: First, a footnote. When the great stone went dark there was one spark left in it. It would have been out by nightfall. There was no nightfall. The day stood still, the spark stood still inside it, and a small serpent sat on top.",
    "So if I hadn’t bitten the bell...",
    "Docket: No spark. No stone. Nobody for our founder to find. I’ve checked it four times.",
    "Don’t you dare say it was all for the best.",
    "Docket: I wouldn’t. It wasn’t. It’s merely also true.",
    "Docket: Now, the page. It’s a note in Dot Quine’s hand. She pushed it under our door that morning, and it slid beneath the mat. I wrote ‘left in good order’ in the book, and I never looked under the mat.",
    "Docket: It’s addressed to Noon. I haven’t read it. I have wanted to, very badly.",
  ] },
  { title: "The Note Under the Door", lines: [
    "Noon: Fig told me it was nobody. I knew whose knock it was. We were all sitting on the stairs, and I told them to keep quiet.",
    "Noon: The stones were failing, and I thought she’d come to ask for a cure. I hadn’t got one. I was ashamed. So I said we’d go and find one. That’s my memory. It’s a memory of leaving.",
    "Noon: I haven’t opened her note. I thought you should both be here.",
    "Noon: ‘Dear Noon. I don’t need a miracle. I need a teacher. There are eleven children on the green and only one of me. One afternoon a week would do it. Bring a cushion, the stone’s cold. Dot.’",
    "One afternoon.",
    "She’d have made you tea.",
    "Noon: Yes. We went to look for a cure, and it was under our own doormat. We had the longest afternoon there’s ever been, Pip. We spent it walking away.",
    "Noon: That’s seven memories. Founder, will you call her? I’d like Offby to have its tomorrow back.",
  ] },
  { title: "One Afternoon a Week", lines: [
    "Tonko: Clock’s clean! Hammer’s mended! I left the teeth marks in. Best part of the whole bell.",
    "Io: The dawn caravan had been going round Kite’s oak as well. He thinks he’s been gone a day. I got to the gate in time. I said goodbye. He told me I had jam on my chin.",
    "Noon: Founder, we’d like to stay. And we’d like to do what she asked. One afternoon a week, on the green, for anybody who wants to learn. We’ll bring our own cushions. And we’d like you to take the first one. None of us remembers what it’s like not to know.",
    "...Which afternoon?",
    "Noon: We hoped you’d choose, Pip.",
    "Tuesday. You moved in on a Tuesday. You can jolly well turn up on one.",
    "I’m not forgiving you. I’m only telling you when it is.",
    "Noon: That’s fair.",
    "...Hello, Noon.",
    "Noon: Hello, Pip.",
    "There. I’ve said it. Nobody make a fuss. Walk on, please, founder. Quickly. There’s something in both my eyes.",
  ] },
];

/** The page after the founder's own, in seven hands and one tail. */
export const LAST_PAGE: Chronicle = { title: "The Long Afternoon", sign: "Fig, Tonko, Kite, Skim, Io, Docket & Noon", text: [
  "On the twenty-first of September, three hundred years ago, Dot Quine knocked on the door of the old tower. There were seven of us inside. We heard her, and we did not answer. We have each written this line in our own hand, so that nobody can say it was one of the others.",
  "We thought she had come for a miracle. She had come for a teacher. We went a long way to look for the first, and in all that time we never once offered to be the second.",
  "One of us turned the day back, for love. Somebody very small held it still, for the same reason. Between them they stopped every clock in the valley, and kept one spark alight until a founder came. It was not a plan. It does not excuse the rest of us.",
  "There are lessons on the green now, every Tuesday afternoon. The stone is still cold. We bring cushions. Whoever knocks, we answer.",
  "*Underneath, in wobbly tail-writing:* I was there. This is all true. They were late. Pip.",
] };
