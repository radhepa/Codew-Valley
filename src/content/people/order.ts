import type { Person } from "../types.ts";

// The seven teachers of the Order of the Venom (src/order/council.ts), as people
// to befriend. Ids are their model names, so portraits, faces and gestures match.
//
// What they share: when the stones began to fail, the Order locked the tower and
// took the road to look for a cure. Their road runs by the sky clock. It was one
// long afternoon for them and three hundred years for Offby. They moved back the
// day the Lanternwild was lit again. Pip has not forgiven them. They think Pip is right.
// What happened that afternoon is told in src/order/story.ts.

const FIG: Person = {
  id: "wizard_briar", name: "Fig", title: "Keeper of the rose",
  traits: ["Green-fingered", "Sly", "Opens other people’s post", "Slow to apologise"],
  voice: "Soft and sideways. Talks about plants when she means people. Notices small wrong things.",
  likes: ["Flowers", "Fresh herbs", "Fruit still warm from the sun"],
  dislikes: ["Anything burnt", "Scrap from the pond"],
  want: "To grow one rose from a cutting somebody in Offby gives her, instead of one she took.",
  talk: [
    [
      "We’ve been here a week and nobody has asked us to leave. I keep checking the gate.",
      "Mind the third step. There’s a snail on it and I’ve promised him the morning.",
      "I found my old trowel exactly where I dropped it. There was a tree through the handle.",
    ],
    [
      "Luciana let me look at her mint. Only look. I thought that was fair.",
      "Do you know what ivy does when nobody’s home? It keeps the walls up. I’ve said thank you to it.",
      "I like your little if statements. You prune them. Most people let them sprawl.",
    ],
    [
      "I walked past the green at supper and somebody moved up on the bench. For me. I sat down before they could think about it.",
      "I used to have a joke for whenever people asked where we’d been. I’ve stopped telling it.",
      "A thorn is only a rose asking you to go slowly. You always have.",
    ],
    [
      "I’ve put your chair by the south window. It gets the good light, and I get the company.",
      "The bush by the door has a bud on it. One. I check it as often as I used to check the road.",
      "If I ever have to go anywhere again, I’ll tell you first. That’s new for me. I wanted you to know I’d thought of it.",
    ],
  ],
  rain: ["Listen to that. Every root in the valley is having a drink and nobody’s paying.", "I don’t mind getting wet. Hats are for people who aren’t trying to grow."],
  evening: ["The petals close first, then the shutters, then me.", "There are more windows lit than when we left. I counted twice. I was so sure I’d be sad."],
  questions: [
    { id: "fig-seed", minHearts: 0, ask: "Somebody hands you a seed and won’t say what it is. What do you do with it?", choices: [
      { label: "Plant it and find out", reply: "Oh, good. The sensible answer is so dull.", points: 40 },
      { label: "Ask them again tomorrow", reply: "Patience and nosiness. That’s most of gardening.", points: 35 },
      { label: "Keep it in a drawer", reply: "It’ll wait. Seeds are better at that than I am.", points: 15 } ] },
    { id: "fig-ivy", minHearts: 2, ask: "The ivy came down when we moved back in. I kept one strand. Where should it go?", choices: [
      { label: "Over the door", reply: "So we have to duck past it every time. Yes. We ought to.", points: 45 },
      { label: "In a pot, inside", reply: "It did look after the place. It should get to see the stove.", points: 35 },
      { label: "On the compost", reply: "Unsentimental. It’ll be roses by June.", points: 20 } ] },
    { id: "fig-sorry", minHearts: 5, ask: "How do you say sorry to a whole village?", choices: [
      { label: "One door at a time", reply: "I was afraid you’d say that. All right. Bram’s first. He’ll feed me.", points: 50 },
      { label: "By staying", reply: "Yes. I think that’s the only version anybody believes.", points: 50 },
      { label: "With flowers", reply: "It’s a start. I’ve got the flowers. It’s the rest of it I’m short of.", points: 25 } ] },
  ],
  milestones: [
    "Here, hold out your hand. A thorn, off the old bush. Blunted, don’t fuss. It’s so you’ll know which door is mine.",
    "I’m the one who locked the tower. I turned the key and thought, a month, perhaps. I’ve been carrying it ever since. It’s heavier than it looks.",
    "Asha gave me a cutting. She didn’t ask what I’d done with the last garden I was trusted with. She only said to water it.",
    "It bloomed. It’s a dreadful colour. I’ve cut you the second flower. The first one I left on Pip’s old stone and ran away.",
    "I had the locksmith in. Well, Ingrid. There isn’t a key any more. There’s only a handle. I wanted you to be the first to come in without knocking.",
  ],
  milestoneAfter: { 4: "drop" },
  sayings: [
    { say: "I opened a letter this morning. It was addressed to me. I hardly knew what to do with it.", max: 3 },
    { say: "The dew’s still on everything. Come and look, before the sun tidies it away.", when: "morning", max: 4 },
    { say: "That hedge by the mill wants cutting back. I’ve told the hedge. I’d never dare tell Daria.", max: 3 },
    { say: "The bees are on the lavender, telling each other about your orchard. I listened in. I’m not proud of it.", when: "clear", max: 5 },
    { say: "Luciana labels everything. I asked about the pot with nothing in it. ‘Patience,’ she said. That was the label.", min: 2, max: 6 },
    { say: "Asha prunes in winter, while the tree’s asleep. I said that seemed sneaky. She said it was manners.", min: 2 },
    { say: "There was post on our step with the flap half up. Not ours. I pressed it down and took it round. It nearly killed me.", min: 2 },
    { say: "The pots go out when it rains. Then I go out to see to the pots. Then I’m wet through, and pleased, and nobody can say I meant to be.", when: "rain", min: 2 },
    { say: "Moonflowers won’t open while you’re watching. So I sit out here with my tea, and I look at the wall.", when: "night", min: 2 },
    { say: "I went to Bram’s to say something. I’d practised it. He put a bowl in front of me before I got to the second word. I’ll try again tomorrow.", min: 3, max: 6 },
    { say: "Dot knocked twice, that morning. I’ve told you she knocked. I don’t think I told you I’d counted.", min: 5 },
    { say: "Luciana’s moved the mint to the front of the shelf, where I can reach it. Neither of us has said a word.", min: 5 },
    { say: "I leave my shutters open in the evenings now. There are moths in absolutely everything. I wouldn’t close them for the world.", when: "evening", min: 5 },
    { say: "Pip asked who was behind the shutters. I said I was. He thought about that for a bit, and then he asked if the tea had been any good.", min: 7 },
    { say: "A little boy asked me on Tuesday what happens to an if when nobody waters it. I’ve thought about nothing else since.", after: "dawn" },
    { say: "There’s a second shoot next to Asha’s cutting. Nobody gave me that one. It simply thought it would.", after: "dawn", min: 7 },
  ],
};

const TONKO: Person = {
  id: "wizard_flint", name: "Tonko", title: "The bell founder",
  traits: ["Loud", "Counts to three", "Singed", "Good at mending"],
  voice: "Booming, plain, does everything in threes. Goes quiet when something matters.",
  likes: ["Spicy food", "Anything hearty", "Garlic, whole"],
  dislikes: ["Cold suppers", "Fancy little cakes"],
  want: "To cast one bell that Offby asked for.",
  talk: [
    [
      "Three rules in my workshop. Mind the coals. Mind the hammer. I’ve forgotten the third and I’ve a scar to show for it.",
      "Ingrid looked at my anvil and laughed. Then she came back and looked at it again. I’ll take that.",
      "HELLO! Sorry. Hello. I’ve spent my life standing next to bells.",
    ],
    [
      "Heard your bell on the dock. A bit flat. Lovely. Don’t let anybody tune it. Least of all me.",
      "You test your numbers at the edges. I tap a casting at the rim. Same trick. The middle never tells you anything.",
      "Bram’s stew has eleven bulbs of garlic in it. I counted in threes and had two left over. Ate those.",
    ],
    [
      "Ingrid lent me her second-best tongs. Do you know what that means? She does. She pretended it was nothing.",
      "I used to think being loud was the same as being heard. Been here a month. Turns out no.",
      "I sat by your forge last night and didn’t make a thing. First time in years. Nice fire.",
    ],
    [
      "Knock three times and I’ll know it’s you. Knock twice and I’ll know it’s you in a hurry. Come in either way.",
      "I’ve a slab of bell bronze I’ve been saving since before your grandmother’s grandmother. I know what it’s for now.",
      "You can shout for me from anywhere in this valley. I’m deaf as a post. I’d still come.",
    ],
  ],
  rain: ["Rain on hot iron! Tss! Best sound there is. Third best. Bells, supper, that.", "Roof’s leaking in three places. I’ve put three buckets out. They’re in tune."],
  evening: ["Forge is banked. Come and warm your hands. All two of them.", "One bell for supper, two for bed. Nobody’s asked me to ring the third, so I don’t."],
  questions: [
    { id: "tonko-crack", minHearts: 0, ask: "There’s a hairline crack in a good bell. Melt it or mend it?", choices: [
      { label: "Mend it", reply: "And you’ll always hear where. HA! Good. So you should.", points: 45 },
      { label: "Melt it and start again", reply: "Brave. Expensive. I’ve done it three times. Cried twice.", points: 30 },
      { label: "Ring it as it is", reply: "Oh, you’d get on with Marlo.", points: 35 } ] },
    { id: "tonko-loud", minHearts: 2, ask: "Be honest. Three choices. Am I too loud, much too loud, or what?", choices: [
      { label: "What?", reply: "HA! Oh, that’s good. I walked right into the door of that one.", points: 45 },
      { label: "Too loud, but don’t stop", reply: "I’ll aim it at the hills. They can take it.", points: 40 },
      { label: "Much too loud", reply: "...Fair. This is me whispering. How’s this?", points: 25 } ] },
    { id: "tonko-bell", minHearts: 5, ask: "If I cast a bell for Offby, when should it ring?", choices: [
      { label: "When somebody comes home", reply: "...Give me a minute. Spark in my eye. Both of them.", points: 50 },
      { label: "At supper", reply: "Bram will want to pull the rope. Let him. He’ll be terrible at it.", points: 40 },
      { label: "Whenever you like", reply: "Dangerous thing to tell a man with a hammer.", points: 25 } ] },
  ],
  milestones: [
    "Made you something. It’s a clapper. No bell. Give it a shake, see? Nothing. That’s you being polite. Stop it, come round more.",
    "The old forge in the Chronicle, the one that went cold? I had the bench by the window. I left the fire lit. I told myself that was hope. It was just bad manners.",
    "Ingrid let me strike for her. Three blows. She said the second one was good. The SECOND one. I’ve hardly slept.",
    "Got the mould dug. The whole town threw a spoon in the melt. Marlo threw in a hook. Pip threw in a button, from quite a long way off, quite hard.",
    "Three hundred years I’ve owed this valley a bell. It’s cast. It’s yours. I’ve put no maker’s mark on it, only the words round the rim: SOMEBODY CAME HOME. You ring it first.",
  ],
  milestoneAfter: { 4: "drop" },
  sayings: [
    { say: "MORNING! Is it morning? I’ve been under a bell since Thursday.", when: "morning", max: 4 },
    { say: "Three things I like about this town. The roads. The stew. I’m still choosing the third. It’s a strong field.", max: 3 },
    { say: "Dropped a spanner down the tower stairs and listened to it all the way. B flat, B flat, snail. The snail’s fine! I went and asked.", max: 4 },
    { say: "You run your code to see if it’s right. I hit mine. Same idea. Yours leaves fewer dents.", max: 4 },
    { say: "Ingrid hits a thing once and it’s done. I hit it three times and it’s done. She says that’s two too many. I say it’s company.", min: 2, max: 6 },
    { say: "Emil says I put his watches off. So I stood very still and breathed very quietly, and a gear fell off the wall.", min: 2 },
    { say: "Took my loaf to Hazel to ask what went wrong. She turned it over and knocked on the bottom. And LISTENED! Nobody ever told me they were bells.", min: 2 },
    { say: "Hear that on the roof? Good. Hear the bucket? No! That’s because I mended the hole. Two hands and only one bad word.", when: "rain", min: 2 },
    { say: "Shh! Sorry. That was for me. It’s the hour the little ones go down, and I’ve a voice like a landslide.", when: "evening", min: 2 },
    { say: "Loud, your nights. Frogs, owl, mill, frogs. I lie there working out who’s who, and then it’s breakfast.", when: "night", min: 3 },
    { say: "Cast a little one today, no bigger than a thimble. It came out wrong. Rings like somebody clearing their throat. I’m keeping it.", min: 3 },
    { say: "I could file those teeth marks out in a minute. I’ve picked the file up three times. Put it down three times. There. They’re staying.", min: 5 },
    { say: "We all sat waiting for that bell. It never rang, and I was glad. For about as long as it takes to lace a boot. I’ve never said that loud.", min: 5 },
    { say: "Ingrid asked what the bronze is for. A bell, I said, if anybody wants one. She said, ‘Hm.’ Then she went and cleared me a space by the window.", min: 5, max: 7 },
    { say: "Marlo let me ring his bell. Once, he said. So I rang it, and I stood there till it was all the way gone. I’d never heard one finish before.", min: 7 },
    { say: "Tuesday’s lesson was loops! I hit the anvil till they told me to stop. They never said when to stop. That WAS the lesson.", after: "dawn" },
  ],
};

const KITE: Person = {
  id: "wizard_kite", name: "Kite", title: "Courier of the high road",
  traits: ["Quick", "Smug about weather", "Always half packed", "Never lost a letter but one"],
  voice: "Brisk, breezy, talks in addresses and distances. Changes the subject when it gets near home.",
  likes: ["Fish he can eat walking", "Bread", "Rare finds from far away"],
  dislikes: ["Mud", "Anything sticky near the satchel"],
  want: "To unpack the satchel, right to the bottom, and hang it on a hook.",
  talk: [
    [
      "Offby, south gate to north hill: four minutes, three with the wind. I’ve measured. I measure when I’m nervous.",
      "I can deliver anything anywhere. Staying put is the bit I haven’t trained for.",
      "Lovely roads. Somebody’s been busy. It wasn’t us, I know. I did look up when I said it.",
    ],
    [
      "Took a parcel to the mill for Hazel. Daria tipped me a bun. Is that how money works here? I approve.",
      "A string’s just a road with the stops written on. You read them in order, or you slice off the bit you need.",
      "Rook asked me what’s past the last pin on the map. I told him. He got out another map.",
    ],
    [
      "I’ve started taking the long way. Past your door. Purely for the scenery.",
      "I slept in the same bed for nine nights. That’s a record. I’ve told no one. I’m telling you.",
      "People wave when I go by now. I used to think that was the wind.",
    ],
    [
      "If you ever need a message to reach somebody and there’s no road, come to me. I’ll find where the road ought to be.",
      "I had a whole speech ready for leaving. I always do. I couldn’t find the place in it where I’d say goodbye to you.",
      "You’re the only address I know by heart. The rest I write down.",
    ],
  ],
  rain: ["Wind’s south-west, rain’s eleven minutes from stopping. Twelve. I’ll wait with you.", "Wet flags fly badly and wet couriers fly worse. Shove over."],
  evening: ["Last post’s gone. Funny hour. I never know what to do with my feet.", "I can name every town by its lights from the high road. This one wasn’t on my list. It’s first now."],
  questions: [
    { id: "kite-letter", minHearts: 0, ask: "You find a letter with no name on it. Quick, what do you do?", choices: [
      { label: "Ask at every door", reply: "Every door! That’s the job. That’s the whole job.", points: 45 },
      { label: "Look for clues outside", reply: "Postmark, paper, handwriting. You’d make a decent courier.", points: 40 },
      { label: "Open it", reply: "Fig, is that you in a hat?", points: 20 } ] },
    { id: "kite-wind", minHearts: 2, ask: "Headwind both ways. It happens. How do you keep going?", choices: [
      { label: "Lean into it", reply: "Chin down, elbows in. You’ve done this.", points: 40 },
      { label: "Stop for soup", reply: "I have been doing this job wrong for three centuries.", points: 45 },
      { label: "Wait for it to turn", reply: "It does, too. Eventually. I’ve got no patience and very strong calves.", points: 30 } ] },
    { id: "kite-late", minHearts: 5, ask: "Suppose a letter’s three hundred years late. Do you still deliver it?", choices: [
      { label: "Yes. And say sorry", reply: "...Right. Yes. I thought you’d say that. I’ve got it here. I’ve always got it here.", points: 50 },
      { label: "Yes, somebody’s waiting", reply: "Somebody was. Every single day, on a stone. You’re right.", points: 50 },
      { label: "It’s kinder not to", reply: "That’s what I’ve been telling myself. It sounds worse when you say it.", points: 20 } ] },
  ],
  milestones: [
    "A stamp, for you. Good for one delivery, anywhere, any weather, no questions. I’ve only ever given out three.",
    "I’ve lost one letter in my life. That’s what I tell people. It isn’t lost. It’s at the bottom of this bag. Dot Quine gave it to me for the speakers in the city, and it says please come back.",
    "I showed it to Pip. I thought there’d be shouting. Pip read it, and read it again, and asked if he could keep it. I’d have given him the satchel.",
    "Emil put up a hook for me at the post counter. It has a little brass plate with my name on it. I’ve walked past it eleven times.",
    "It’s empty. Look, all the way to the lining. There’s a biscuit from another century. The satchel’s on the hook, and I’ve told the high road it can manage without me. First thing I’d like to carry is whatever you’ve got there.",
  ],
  milestoneAfter: { 4: "drop" },
  sayings: [
    { say: "Tower door to well, two hundred and six steps. Well to tavern, ninety. I’m not lost. I’m getting my eye in.", max: 3 },
    { say: "Good visibility today. Clear to the east ridge. There’s washing out at the mill. Two shirts and a flour sack.", when: "clear", max: 4 },
    { say: "Post’s in. Three for the library, and one for Thistle, from Thistle. He likes to check the service.", when: "morning", max: 5 },
    { say: "If a parcel’s too big for the door, you take it round in pieces and number them. You do that with a program and call it functions.", max: 4 },
    { say: "Myriam and I compared boots. Hers have seen more road. Mine saw it faster. We shook on a draw.", min: 2 },
    { say: "Rook walked me up the north road and named every stone that’s ever tripped him. Best tour I’ve had in years.", min: 2 },
    { say: "I race the fox some mornings, old oak to orchard gate. He cheats. He knows a hole in the fence.", min: 2 },
    { say: "Rain gets in at the left shoulder first. Always has. I’ve sheltered in every doorway in this town now. Hazel’s is the warm one.", when: "rain", min: 2 },
    { say: "If you’ve got bad news to deliver, knock, step back, and take your hat off before the door opens. It gives them a second to get ready.", min: 3 },
    { say: "Somebody asked me where I’m from. The high road, I said. No, they said, before that. And I said, goodness, is that the time?", min: 3, max: 6 },
    { say: "You can do the whole street by smell at this hour. Onions, onions, fish, and something Bram’s calling a surprise.", when: "evening", min: 3 },
    { say: "I draw that oak on every map I make now. It isn’t on the way to anywhere. I’d like to know it if I see it again.", min: 5 },
    { say: "Emil weighs every letter, even the ones going next door. I told him it made no odds. He said it did to whoever wrote it.", min: 5 },
    { say: "Can’t sleep? Me neither. I got up to check the satchel was packed. It wasn’t. I stood there being pleased about it.", when: "night", min: 7 },
    { say: "Pip keeps Dot’s letter under a loose bit of the old stone. He goes and checks on it. I take the long way round when he’s doing that.", min: 7 },
    { say: "I took a letter out past the oak this morning and got home the same day. The SAME DAY! I’ve told everyone. They’re being very kind about it.", after: "dawn" },
    { say: "We did slicing on Tuesday, with a map and a pair of scissors. We’re short one map. Rook’s being very decent.", after: "dawn" },
  ],
};

const SKIM: Person = {
  id: "wizard_maris", name: "Skim", title: "Reader of shallows",
  traits: ["Dry, for a water wizard", "Patient", "Loses hats", "Terrible singer"],
  voice: "Deadpan, unhurried. Says the kind thing as though it were a weather report.",
  likes: ["Soup", "Fish", "A proper cup of tea"],
  dislikes: ["Junk in the pond", "Anything loud"],
  want: "To be asked to stay for the winter.",
  talk: [
    [
      "The pond says you walk past it a lot. The pond doesn’t say much, so I’d take it as a compliment.",
      "I’ve lost another hat. If you see a mouth the size of a bridge wearing it, be polite.",
      "Marlo and I sat on the pier for two hours. He said ‘mm’. It was the best talk I’ve had in ages.",
    ],
    [
      "A loop’s like a tide. It’s only frightening if you don’t know what turns it round.",
      "I skim off what I don’t want and keep the rest. Works on ponds, lists and dinner invitations.",
      "Myriam tried to sell me a hat with a string on it. I bought two. I’m not proud.",
    ],
    [
      "Marlo saved me the good end of the bench. He’d deny it. There was a cushion.",
      "I told the pond where we’d been. It went very still. Then a fish jumped. I think we’re all right.",
      "You don’t fill the quiet up. It’s a rare thing, that. I’d hold on to it.",
    ],
    [
      "I’ve started leaving my hat at your place. Then I’ve always got a reason.",
      "Still water shows you your own face. I avoided it for years. I had a look this morning. Fine. Bit wet.",
      "If the pond ever freezes, I’ll teach you to read what’s written under the ice. It’s mostly rude.",
    ],
  ],
  rain: ["Oh good. More of it.", "People run from this. I’ve never understood where they think they’re going."],
  evening: ["Look at that. Two moons. The one in the water’s easier to talk to.", "The frogs have started. They’re flat. I’m in no position to say so."],
  questions: [
    { id: "skim-hat", minHearts: 0, ask: "My hat’s in the pond again. What would you do?", choices: [
      { label: "Fish it out", reply: "With what? Never mind. The thought was very dry of you.", points: 35 },
      { label: "Leave it. The pond likes it", reply: "It does, doesn’t it? I’d hate to be the sort who asks for a present back.", points: 45 },
      { label: "Get a hat with a string", reply: "You’ve been talking to Myriam.", points: 30 } ] },
    { id: "skim-song", minHearts: 2, ask: "I’m told I sing. Has anyone complained?", choices: [
      { label: "Only the frogs", reply: "Professional jealousy.", points: 45 },
      { label: "I like it", reply: "You’re either very kind or very far away. Thank you.", points: 40 },
      { label: "Yes. Several times", reply: "Good. I like to know people are listening.", points: 30 } ] },
    { id: "skim-stay", minHearts: 5, ask: "Nobody’s said how long we’re staying. What do people here do when they want to stay?", choices: [
      { label: "They just do", reply: "Is that allowed? How alarming. How nice.", points: 50 },
      { label: "Build something", reply: "I could do a jetty. A small one. For the hats.", points: 45 },
      { label: "Ask Thistle for a form", reply: "There’s a form. Of course there’s a form. I’ll borrow a pen.", points: 30 } ] },
  ],
  milestones: [
    "I found this in the shallows. It’s a button. I think it’s yours. If it isn’t, it is now.",
    "When we left, I looked back once. There was a small green thing on the stone, waving its tail. I waved. I thought that would do. I’ve gone over it a fair bit since.",
    "I went and stood by the old stone this morning. Pip was there. We didn’t say anything for an hour. Then Pip said I was standing on his good patch, so I moved over.",
    "Marlo asked whether I’d be about when the pond freezes. Just like that. Baiting a hook. I said I might be. I had to go and look at some reeds for a while.",
    "I’ve filled in Thistle’s form. ‘Length of stay.’ There was a very small box. I wrote ‘Yes’. He stamped it. Come and have some soup. I live here.",
  ],
  milestoneAfter: { 4: "drop" },
  sayings: [
    { say: "The pond’s up two fingers. It says thank you for asking. You didn’t, but it likes to assume the best.", max: 3 },
    { say: "Mist on the water. It does that when it hasn’t decided what sort of day to have.", when: "morning", max: 5 },
    { say: "That’s a duck. People expect me to say something deeper. But it is a duck.", max: 4 },
    { say: "You had an error earlier. I could tell from the way you walked. Read it again slowly. They’re usually only trying to help.", max: 4 },
    { say: "Marlo handed me a rod. I said I don’t like to bother the fish. He thought about it, and he took the hook off. We were out there all afternoon.", min: 2 },
    { say: "A frog’s got the blue hat. He’s raising a family in it. I’ve decided it was a present.", min: 2 },
    { say: "Bram asked me to sing at the tavern. Then somebody must have had a word. He’s asked me to hold the door.", min: 2 },
    { say: "You can see right to the bottom today. Boot. Boot. Bucket. Somebody’s good spoon. It never throws anything away, this pond. I like that in a pond.", when: "clear", min: 2 },
    { say: "Look at the rings. Each one bumps into the next, and nobody makes a fuss. I’ve been to worse suppers.", when: "rain", min: 3 },
    { say: "Luciana asked me what’s good for a cold. I said, not falling in the pond. She looked at me for some time.", min: 3 },
    { say: "Sit down a minute. Nothing’s going to happen. That’s the best part.", when: "evening", min: 3 },
    { say: "I’d heard her humming down there, years before we left. I never said. I thought somebody cleverer must know already. That’s how most things get missed.", min: 5 },
    { say: "Put your ear to the last plank of the pier and you can hear Old When. Marlo knows. He leaves a folded coat there, for whoever’s next.", when: "night", min: 5 },
    { say: "Thistle asked if I’d want firewood for the winter. I said that depends. He put me down for two loads and didn’t ask what on.", min: 5, max: 7 },
    { say: "I’m down to one hat. I could get more. I thought I’d see what it’s like to look after something.", min: 7 },
    { say: "We did filtering on Tuesday, down in the shallows, with a sieve. One girl kept the mud and threw back the gold. I marked it correct.", after: "dawn" },
  ],
};

const IO: Person = {
  id: "wizard_nix", name: "Io", title: "Steward of the little moon",
  traits: ["Quiet", "Up all night", "Careful with small things", "Hard on themselves"],
  voice: "Hushed, exact, a little rueful. Counts what is left of things. Lets a joke out by accident.",
  likes: ["Tea at midnight", "Sweet things", "Anything shiny and round"],
  dislikes: ["Loud suppers", "Sour fruit"],
  want: "To be up early on a morning they aren’t dreading.",
  talk: [
    [
      "Sorry. Did I wake you? No. It’s the middle of the day. I do that.",
      "I keep the little moon. It’s about so big. It likes to be told goodnight. I realise how that sounds.",
      "I’ve only so many good mornings in me. That was one. You’re welcome to it.",
    ],
    [
      "I budget. Three words before noon, nine after supper. You’re getting the ones I’d saved.",
      "The trick with a small store of anything is to write down what you spent. Magic, coins, patience.",
      "Hazel’s up before dawn and I’m not down till after it. We’ve started leaving each other notes. And, in her case, rolls.",
    ],
    [
      "I wrote to my brother. I crossed out most of it. What’s left says ‘It’s warm here’.",
      "I used to spend everything I had to keep one day from ending. It’s a poor way to keep a day.",
      "I laughed at supper. Out loud. Everyone was very decent about it.",
    ],
    [
      "The moon’s brighter when you visit. I’ve checked it against the log. I’m not being poetic, it’s in the log.",
      "I saw the sunrise. On purpose. It’s a lot, isn’t it? You might have warned me.",
      "I don’t keep count when you’re here. I only noticed that today.",
    ],
  ],
  rain: ["No moon tonight. She’ll be behind that somewhere, being patient.", "I like it when it rains. Everybody else goes as quiet as I am."],
  evening: ["There you are. This is my morning. Tea?", "Look, the little one’s up before the big one. She does it to show off."],
  questions: [
    { id: "io-last", minHearts: 0, ask: "One spoonful of honey left in the jar. What’s to be done?", choices: [
      { label: "Share it", reply: "Half a spoon each. I’ve done the sum. It comes out even.", points: 45 },
      { label: "Save it for a bad day", reply: "I’ve a whole shelf of those. I never open them. Perhaps I should.", points: 35 },
      { label: "Eat it now", reply: "Just like that? ...I’m quite envious.", points: 35 } ] },
    { id: "io-night", minHearts: 2, ask: "Can’t sleep. It happens. What do you do with the hours?", choices: [
      { label: "Go for a walk", reply: "I’ll look out for you. I’ll be the one with the moon.", points: 45 },
      { label: "Write some code", reply: "Does it still make sense in the morning? Mine never does.", points: 40 },
      { label: "Lie there and worry", reply: "Oh. You too. Well, next time come and worry over here. There’s biscuits.", points: 40 } ] },
    { id: "io-again", minHearts: 5, ask: "If you could have one day over again, would you?", choices: [
      { label: "No. I’d miss tomorrow", reply: "Yes. That’s what it costs. I found that out the long way.", points: 50 },
      { label: "Just to say one thing", reply: "Say it now, then. Whoever it is. Go on. I’ll hold your tea.", points: 50 },
      { label: "Every one of them", reply: "I tried that. It’s very crowded, and nobody new ever comes.", points: 25 } ] },
  ],
  milestones: [
    "This is a sliver off the little moon. It fell. I didn’t chip it. It’ll glow if you lose your way, and a bit if you don’t.",
    "You know what I did with the second drop. You’ve never once brought it up. I keep waiting for you to. I think I can stop waiting.",
    "Pip asked why I was always up. I said I’d watched somebody leave once and I didn’t like to miss it again. Pip said, ‘Hm. Same.’ And stayed till it got light.",
    "He wrote back. My brother. It’s nine pages. He’s got a goat. I’ve read the part about the goat to everybody.",
    "I set an alarm. Emil made it, it’s dreadful, it honks. I got up, I opened the shutters, and I thought: oh good, it’s today. I’d forgotten you could think that. I came straight here to tell you.",
  ],
  milestoneAfter: { 4: "drop", 8: "dawn" },
  sayings: [
    { say: "It’s very bright, isn’t it? Does it always go on this long?", when: "day", max: 4 },
    { say: "I haven’t been to bed yet. So it’s still yesterday, if anybody asks.", when: "morning", max: 5 },
    { say: "There’s a lamp by the well that flickers. I say goodnight to that one first. I think it worries.", max: 4 },
    { say: "You keep your numbers in names, so you needn’t hold them all at once. I wish I’d thought of that. I’ve been carrying mine.", max: 4 },
    { say: "Hazel’s note said, ‘Burnt the first tray. Eat the evidence.’ I’ve kept the note. I did eat the evidence.", min: 2 },
    { say: "Emil made me a clock with no hands. For somebody who’d like a rest from them, he said. I hadn’t told him. I hadn’t told anybody.", min: 2 },
    { say: "The little moon’s off its food tonight. I’ve put it by the window, where it can see the big one.", when: "night", min: 2 },
    { say: "I wrote down what I spent today. Two hellos, one joke, a long look at a duck. There was some left over. That’s new.", min: 2 },
    { say: "Nobody expects anything of you when it rains. I get such a lot done.", when: "rain", min: 2 },
    { say: "Come in quietly. Tonko’s asleep on the stairs. He sat down to take his boots off, and that was Wednesday.", when: "evening", min: 3 },
    { say: "You looked at the door. It’s all right, you can go. ...Oh. You were checking it was shut. For the draught. Thank you.", min: 3, max: 7 },
    { say: "I look after the dark for a living, and I sleep with a lamp on. You can tell people that. I’d rather you told them kindly.", min: 5 },
    { say: "My brother and I used to race to the gate. He always let me win. I always let him think I hadn’t noticed.", min: 5 },
    { say: "I’ve borrowed a word from Pip. When something’s too big, he says ‘ssso’, and then he starts in the middle. It works on letters.", min: 5 },
    { say: "I’m up. I’m up on purpose. Don’t say anything about it or I’ll go shy.", when: "morning", min: 8 },
    { say: "A girl asked me on Tuesday where a number goes when you’ve spent it. I’ve wondered that for years. ‘In the log,’ she said. So that’s settled.", after: "dawn" },
    { say: "The dawn caravan comes back at the end of the month. I’ve put it on the calendar. In ink.", after: "dawn", min: 5 },
  ],
};

const DOCKET: Person = {
  id: "wizard_orrin", name: "Docket", title: "Archivist of lost things",
  traits: ["Precise", "Ink to the elbow", "Loves a footnote", "Hoards buttons"],
  voice: "Fussy, delighted, itemises everything. Hides feelings in subclauses.",
  likes: ["Old things", "Tea", "Bread with something on it"],
  dislikes: ["Damp", "Slimy finds near the paper"],
  want: "To close the ledger of lost things because there’s nothing left to put in it.",
  talk: [
    [
      "Item: one visitor. Condition: excellent. Forgive me, I’ve been cataloguing since breakfast.",
      "I’ve found forty-one single gloves in this tower. I begin to think there was a person with one very cold hand.",
      "Lost things aren’t gone. They’re merely filed somewhere you haven’t looked. I say it often. It helps.",
    ],
    [
      "Otto and I have agreed on a shelving system. It took two days, a chart and a cake. I haven’t enjoyed myself so much in centuries.",
      "A linked list is a treasure hunt in which each clue knows only the next. Lose one and, well. I’ve a ledger for that.",
      "Your town register is superb. Thistle showed me the stamp. I was allowed to hold the stamp.",
    ],
    [
      "I looked for us in Offby’s records. We’re there. One line each. ‘Gone.’ Beautifully written. I had to sit down.",
      "Otto calls me ‘my colleague’. I’ve entered it under acquisitions.",
      "I’ve been returning things. Door to door. Three hundred years late, one thimble. Daria cried. It was her grandmother’s grandmother’s.",
    ],
    [
      "I keep a third ledger now. Things I’d rather not lose. It’s short. You’re item one, and I’m told that’s sentimental.",
      "I’ve cross-referenced it thoroughly and I’m happiest on days you call in. The sample is small. Do help me improve it.",
      "Nobody has asked me for anything lost in a week. I ought to be worried. I’ve had a nap.",
    ],
  ],
  rain: ["Shut the door, shut the door! The paper can hear it.", "Item: one drip. Location: directly over the seventh century."],
  evening: ["By candlelight one makes more mistakes and minds them less.", "Closing time. Item: one day. Condition: used, much loved."],
  questions: [
    { id: "docket-key", minHearts: 0, ask: "Item: one key, no lock. Where do I file it?", choices: [
      { label: "Under ‘not yet’", reply: "There is no such heading. ...There is now.", points: 45 },
      { label: "Under K", reply: "Clean. Classical. Otto would weep.", points: 35 },
      { label: "Try it in every door", reply: "Fieldwork! I’ll fetch my boots. I’ve one boot.", points: 40 } ] },
    { id: "docket-order", minHearts: 2, ask: "A stack of papers falls. Top one first, or dig for the one you need?", choices: [
      { label: "Top one first", reply: "Last in, first out. The stack thanks you for your good manners.", points: 45 },
      { label: "Dig", reply: "Otto digs. It’s why he has that bump.", points: 25 },
      { label: "Leave it as a rug", reply: "I’m going to pretend I didn’t write that down.", points: 30 } ] },
    { id: "docket-line", minHearts: 5, ask: "The town record says ‘Gone’ beside our names. Should I correct it?", choices: [
      { label: "Add a line underneath", reply: "Never erase. Only continue. Yes. That’s the whole of my trade, and you’ve just explained it to me.", points: 50 },
      { label: "Let Pip decide", reply: "...Yes. It’s Pip’s record more than anybody’s. I’ll bring a cushion, and a pen Pip can hold.", points: 50 },
      { label: "Cross it out", reply: "Tempting. But it was true, you see.", points: 25 } ] },
  ],
  milestones: [
    "A library card. For my library. There’s only the one. I wrote it out the week we left, and I’ve never known whose name to put on it.",
    "I kept a list of everything we lost by leaving. I meant it to be a page. It has an index.",
    "I took the ledger to Pip. I said, ‘These are the things you had to look after alone.’ Pip read all of it. Pip corrected two dates.",
    "Pip wrote in the town record today. Under ‘Gone’, seven times, in very wobbly tail-writing: ‘Back.’ And then, ‘Late.’ It’s the finest entry in the book.",
    "I’ve closed the ledger. The lost one. I ruled a line under it and there was nothing left to put below. I didn’t know what to do with my hands. So I put the kettle on and laid two cups. You’re not late. You’re exactly when I filed you.",
  ],
  milestoneAfter: { 4: "drop", 6: "dawn" },
  sayings: [
    { say: "Your post box has a slot at the front and a door at the back. First in, first out. I stood and admired it until somebody asked me to move.", max: 4 },
    { say: "I’ve labelled the stairs. Fig says nobody needs telling which stair they’re on. Fig trips on the ninth.", max: 4 },
    { say: "Item: one umbrella, on our step, no note. I opened a file. Then I looked at the sky, closed the file, and borrowed the umbrella.", when: "rain", max: 5 },
    { say: "A good name saves an hour of looking. I’ve a drawer marked ‘misc’. I haven’t seen the bottom of it since I was young.", max: 4 },
    { say: "Otto has lent me a book. In writing. With a date on it! I’ve never been so trusted, or so frightened.", min: 2 },
    { say: "Thistle and I compared stamps. His says APPROVED. Mine says FOUND. We tried them both on one sheet and had to sit down.", min: 2 },
    { say: "Found, up the chimney: one child’s boot, left, very old. Somebody climbed all that way and came down hopping. I’ve no name for them. I’ve written ‘brave’.", min: 2 },
    { say: "Nine o’clock: tea. Ten past nine: tea, cold. I’d found a drawer.", when: "morning", min: 2 },
    { say: "I’ve the windows open to air the maps. A bee has gone into the west wing of the atlas. I’m waiting for it to come out by itself.", when: "clear", min: 2 },
    { say: "Footnote: I’m fond of this town. I’ve put it in a footnote so that nobody makes a fuss.", min: 3 },
    { say: "I count the books in every night. They’re all there. They’re always all there. I don’t think it’s the books I’m counting.", when: "evening", min: 3 },
    { say: "That note lay under our mat for three hundred years, and I’m the one who writes down what’s lost. I lift every mat now. I’ve lifted yours. Nothing so far.", min: 5 },
    { say: "Rook asked me to look for something and wouldn’t tell me what. I’ve filed it under ‘sleep’, and sent him some of Luciana’s tea.", min: 5 },
    { say: "I sorted the buttons by size, then by colour, then by who I imagine wore them. Otto found me at it at two in the morning. He asked if I’d got to the coats yet.", min: 5 },
    { say: "Somebody lost a pencil in Tuesday’s class. I had it back in four minutes, and they clapped. I’ve found crowns, you know. Nobody clapped.", after: "dawn" },
    { say: "Dot Quine’s note wants dusting, there on the door. I do it on Fridays. I’ve no need to read it again. I generally read it again.", after: "dawn" },
  ],
};

const NOON: Person = {
  id: "wizard_solenne", name: "Noon", title: "First light of the Order",
  traits: ["Calm", "Early", "Takes the blame", "Secretly funny"],
  voice: "Measured and warm, short sentences. Never makes an excuse. Jokes arrive a beat late.",
  likes: ["Honey", "Fancy cakes, privately", "Bread at sunrise"],
  dislikes: ["Rot", "Cold leftovers"],
  want: "To hear Pip laugh at one of their jokes.",
  talk: [
    [
      "It was one long afternoon on our road. It was three hundred years on yours. I won’t call that a reason. It’s only what happened.",
      "You built all this without us. I walk round it each morning and I don’t say anything clever.",
      "Your small friend doesn’t like me. Your small friend has excellent judgement.",
    ],
    [
      "Big problems are only small ones standing on each other’s shoulders. Find the one at the bottom.",
      "Hazel sells me a honey bun at dawn and says nothing about it. That is discretion. That is also my third this week.",
      "I led six people out of this valley. I should like to be known for something else. I’m working on it.",
    ],
    [
      "Thistle asked me to speak at the meeting. I said thank you, and sat down. He says it was the best speech he’s heard.",
      "I used to think a leader goes first. I’ve been watching you. You go back for people.",
      "I told Pip a joke. It took me a week to write. Pip said, ‘Is that the joke?’ We’re making progress.",
    ],
    [
      "I’ve kept every dawn since the world was young, and I’ve started looking forward to them. That’s your doing.",
      "If you’re ever at a fork and can’t choose, come and stand by me. I won’t tell you. I’ll just stand there.",
      "You’ve made an old light feel like morning. Don’t tell the others. They’ll want it on a banner.",
    ],
  ],
  rain: ["I’m still up here behind it, you know. People forget.", "A grey day is just a shy one."],
  evening: ["This is the hour I’m no use to anybody. I rather like it.", "I hand over to Io about now. We don’t speak. We nod. It’s a very good nod."],
  questions: [
    { id: "noon-wake", minHearts: 0, ask: "What gets you out of bed?", choices: [
      { label: "The smell of bread", reply: "We have the same religion.", points: 45 },
      { label: "Something to finish", reply: "Good. But leave a little undone. It gives tomorrow a handle.", points: 40 },
      { label: "Pip", reply: "Yes. I imagine there’s singing.", points: 40 } ] },
    { id: "noon-joke", minHearts: 2, ask: "I’ve been practising. Why did the wizard bring a ladder to the library?", choices: [
      { label: "I don’t know. Why?", reply: "To reach a higher understanding. ...You may laugh whenever you’re ready. I’ll be here all day. That’s my job.", points: 50 },
      { label: "For the top shelf?", reply: "That’s... yes. That’s also correct. Oh dear.", points: 35 },
      { label: "Please don’t", reply: "Pip said that too. In fewer words.", points: 25 } ] },
    { id: "noon-blame", minHearts: 5, ask: "Pip says we left when we were needed most. What would you have me say to that?", choices: [
      { label: "‘You’re right’", reply: "Nothing after it. No ‘but’. Yes. Thank you. That’s the hard part, isn’t it? The full stop.", points: 50 },
      { label: "Ask what Pip needed", reply: "I never have. In all this time. I’ll go today.", points: 50 },
      { label: "Explain about the road", reply: "I’d feel better. I don’t think Pip would.", points: 20 } ] },
  ],
  milestones: [
    "Here. A bit of morning, in a jar. Open it when you’ve had a bad night. It only works once, so I’ve labelled it.",
    "It was my decision. The others will each tell you it was theirs. It wasn’t. I said, ‘We’ll be quick.’ I’d like one person to know that who isn’t going to forgive me on the spot.",
    "I asked Pip what he’d needed. Pip thought for a long time and said, ‘Somebody to say goodnight to.’ I’ve been going over every evening. Pip pretends to be asleep.",
    "Pip said goodnight back. I walked home and the sun came up two hours early. I’ve apologised to Emil.",
    "I told Pip the one about the ladder. Pip laughed so hard he fell off your shoulder. I’ve lit ten thousand mornings, my friend, and I’d trade the lot for that one. We’re home. I didn’t think I’d get to say it. Thank you for leaving a light on.",
  ],
  milestoneAfter: { 8: "dawn" },
  sayings: [
    { say: "Good morning. I can say that with some authority.", when: "morning", max: 4 },
    { say: "This is the busy part of my day. You wouldn’t know it to look at me.", when: "day", max: 4 },
    { say: "The tavern goes quiet when I come in. That’s all right. I sit near the door, to make it easier for them.", max: 3 },
    { say: "You changed one thing and ran it again. Then one more thing. I’ve known kings who couldn’t manage that.", max: 4 },
    { say: "Bram put me by the fire last night. I said I was warm enough. He said that wasn’t what the chair was for.", min: 2 },
    { say: "Emil asked me what time it was. We both enjoyed that.", min: 2 },
    { say: "I’ve a new joke. Two suns walk into a tavern. That’s all I have. I can’t think what the second one would order.", min: 2 },
    { say: "Break a big thing in two. Do the same to each half, until it’s too small to frighten anybody. That’s recursion. It’s also how I tidy a room.", min: 2, max: 6 },
    { say: "I worked very hard on today, and somebody’s put a cloud in front of it. It’s good for me.", when: "rain", min: 2 },
    { say: "A shadow is only the shape of something I couldn’t get past. I’ve grown rather fond of them.", when: "clear", min: 3 },
    { say: "I used to think the day was over when I stopped. Then I stayed up once, and there you all were, carrying on. I’ve seldom been so pleased to be wrong.", when: "evening", min: 3 },
    { say: "Nobody chose me to lead the Order. I stood up first, and people will follow whoever’s standing. I sit down a good deal more now.", min: 5 },
    { say: "Rook asked how many I’d led out. Six, I said. How many came home? Six. ‘Then it’s some other number keeping you up,’ Rook said. It is. It’s one.", min: 5 },
    { say: "Lord Chuck and I had tea. Each of us once signed something we hadn’t thought through. It didn’t come up. We talked about ducks.", min: 5 },
    { say: "Pip would like me to come round ten minutes earlier in the evenings. It’s so that he can be asleep on time. He had a list of things to tell me.", min: 7 },
    { say: "I let them out early on Tuesday. Somebody had asked a question I couldn’t answer, and I wanted to go home and find out.", after: "dawn" },
    { say: "One afternoon a week. That was all she’d asked. I carried the wrong question such a long way.", after: "dawn", min: 5 },
  ],
};

export const WIZARDS: Person[] = [FIG, TONKO, KITE, SKIM, IO, DOCKET, NOON];
export const isWizard = (id: string) => id.startsWith("wizard_");
