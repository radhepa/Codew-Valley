import type { Person } from "../types.ts";

export const ASHA: Person = {
  id: "orchard_keeper",
  name: "Asha",
  title: "Keeper of the lost orchard",
  traits: ["Tree climber", "Practical", "Counts everything", "Terrible whistler"],
  voice: "Counts on her fingers, thinks aloud, knows the names of trees she planted as a child.",
  likes: ["Fruit", "Flowers", "Things made with honey"],
  dislikes: ["Scrap from the pond", "Spicy food"],
  want: "To grow an orchard that will feed the valley long after she’s gone.",
  talk: [
    [
      "Hold still. One, two, three… Oh, good. They’re all bees. Yesterday the third one was a wasp.",
      "That bell on Wick’s scarf? I tied it there to catch him in the apple trees. Turns out you can muffle a bell with your chin.",
      "Do you know how to tell when an apple’s ripe? Cup it and turn it once. If you have to pull, give it another day.",
      "The little arch goes to the Lanternwild. I can tell you how to get in. Wick knows how to get back.",
    ],
    [
      "I keep a list of every new flower. Wick walked across it this morning. I’ve decided to count the prints.",
      "We’ve got a plum tree that thinks it’s a pear. Gran grafted the wrong branch on it one spring. Best jam you’ll ever taste.",
      "Two rules for climbing. Keep three points of contact. Never drop your lunch on the person holding the ladder.",
      "I practised that whistle you showed me. A jay came over and took a proper look down my throat.",
    ],
    [
      "I had a very good apology ready for Wick. Then he brought me half an apple. I ate it. I think that did the job.",
      "A path looks different coming back. I put a dab of chalk on the far side of each tree now. Makes the walk home a little kinder.",
      "If you want a quiet afternoon, I can show you a fork in the old pear tree that fits two people and a very small book.",
      "I’ve been teaching the bees your name. You’re supposed to introduce them to anyone who’s likely to stay.",
    ],
    [
      "I planted a row for you today. Put your name on a stake at one end and mine at the other. We’ll have to meet in the middle to pick the fruit.",
      "I took Bram the windfalls, the bruised ones nobody wants. He sent back a crumble and a whole page of questions about Gran. I answered every one. It took till the lamps went out.",
      "The best part of a good harvest? The walk through town with a full apron. You get to knock on everybody’s door.",
      "If you hear a whistle from the top of the hill, it’s me. If it sounds any good, it’s probably a bird.",
    ],
  ],
  rain: [
    "One drop off a leaf, two off the end of my nose. Guess which of us remembered a hat.",
    "I can hear the roots drinking. All right, I can hear the gutters, but a girl can imagine.",
    "I put a dry sack under the arch. Leave your boots on it. Wick will find somewhere else to nap.",
  ],
  evening: [
    "See the light inside that bud? Put your hand behind it. All the little veins show through.",
    "There goes the last bee. She’s always a little late, that one.",
    "We used to sit out till the first star, Gran and me. I suspect she could see perfectly well when it came out.",
  ],
  questions: [
    { id:"asha-apples", minHearts:0,
      ask:"Eight apples, three baskets. I need them as even as I can get them. Where do the last two go?",
      choices:[
        {label:"One in each of two baskets",reply:"Three, three, two. Lovely. You can take the light one.",points:30},
        {label:"One each for us",reply:"Two, two, two. You’re quite right. That’s even better.",points:30},
        {label:"Both in the front basket",reply:"Four, two, two. If we put the pears in the back we might get away with that.",points:15},
      ]},
    { id:"asha-bell", minHearts:1,
      ask:"I can hear a little bell in the long grass. What’s my next move?",
      choices:[
        {label:"Listen for a second ring",reply:"There! Left of the rock. It’s Wick, trying to dig up his own shadow.",points:30},
        {label:"Call his name",reply:"He’s pretending he hasn’t heard us. Watch his ears.",points:20},
        {label:"Fetch the ladder",reply:"Good thinking, if he’s picked up a tree on the way.",points:10},
      ]},
    { id:"asha-row", minHearts:3,
      ask:"Every third tree wants a stake. I lost my place halfway down the row. How do I pick it up again?",
      choices:[
        {label:"Count from the last stake",reply:"Three from there. Oh, that saves me a long walk. Thank you.",points:35},
        {label:"Go back to the first tree",reply:"Good excuse for a stroll. Coming?",points:20},
        {label:"Stake the lot",reply:"I admire your confidence in my supply of sticks.",points:10},
      ]},
    { id:"asha-storm", minHearts:5,
      ask:"We lost a branch to the wind last night. It was Gran’s favourite. What should I do with the wood?",
      choices:[
        {label:"Carve a little fox",reply:"With a bell, of course. I’ll put it on the gate so she can see the orchard.",points:35},
        {label:"Make a bench",reply:"A place for people to sit with her a while. I like that.",points:35},
        {label:"Keep it for winter",reply:"She did love a good fire. Always put her socks too close.",points:20},
      ]},
    { id:"asha-word", minHearts:7,
      ask:"I need a name for a new apple. It’s red, tiny, rather sharp, and it’s ready before any of the others.",
      choices:[
        {label:"Wick’s breakfast",reply:"That’ll be its fate whatever I call it.",points:30},
        {label:"First light",reply:"Oh, say that again. Yes. That sounds like a whole orchard in bloom.",points:35},
        {label:"The little terror",reply:"That’s what Gran called me. I’ll take it.",points:30},
      ]},
  ],
  milestones: [
    "I made you a whistle out of a pear twig. It’s a bit flat. Wick likes it anyway.",
    "Gran could walk the rows with her eyes shut and name every tree. I tried it last night. I said, ‘Evening, Bess,’ to the gatepost. She’d have told that one for a week. I turned round to tell her.",
    "Gran used to say you can’t eat the fruit of half the trees you plant. I thought that was sad. Now I think I’d like to be somebody’s Gran.",
    "I found a pip in the pocket of my old coat. Must be ten years old. I put it in a pot on your windowsill. We’ll see.",
    "Remember that pip? Two leaves this morning. I saved you the job of planting it out. Any spot you like. We’ll be here to watch it grow.",
  ],
};
