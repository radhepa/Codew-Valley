// What people say about the two of you once Pip rides on your shoulder. Each
// exchange opens with that person; "Pip: ..." lines are Pip answering back.
// {name} is the name the player put on the tavern door (src/founder.ts), or
// what this person calls them.

export const CALLS: Record<string, string> = {
  orchard_keeper: "friend", innkeeper: "founder", miller: "founder", fisher: "friend", merchant: "partner",
  lord_vane: "founder", baker: "neighbour", smith: "founder", librarian: "my friend", herbalist: "dear",
  mayor: "citizen", tinker: "friend", captain: "recruit",
};

export const SHOULDER: Record<string, string[][]> = {
  innkeeper: [
    ["Bram: So, {name}... will Pip always be with you now?", "Pip: Always is a very long time. I’ve done one already. This one has a better view.", "Bram: Right you are. That’s two bowls, then. One of them for smelling."],
    ["Bram: Took me a second, {name}. I thought you’d bought a very fancy scarf.", "Pip: I AM a very fancy scarf."],
    ["Bram: I used to carry supper out to that stone. Now supper walks in on your shoulders, {name}. Saves my knees.", "Pip: You only ever brought the smell, Bram. It was wonderful."],
  ],
  miller: [
    ["Daria: Doesn’t your neck ache, {name}? Pip’s got to weigh as much as a sack of flour.", "Pip: HALF a sack. I’ve been on your scales. When you weren’t looking."],
    ["Daria: Look at the pair of you! Do you take turns deciding where to go?", "Pip: We vote. It’s always one all. Then we go where the feet are going."],
    ["Daria: If Pip ever wants a proper view, {name}, there’s a free sail on the mill.", "Pip: Pip thanks you for your offer and is going to hold on very tightly now."],
  ],
  fisher: [
    ["Marlo: ...Pip. On your shoulder. ...Suits you both, {name}.", "Pip: That’s the longest speech he’s ever given!"],
    ["Marlo: Gran’s stories had a little green snake in them. Always sat on a stone. ...Never had one where it got to leave.", "Pip: Tell that one next, Marlo. I’ll help with the ending."],
    ["Marlo: Mind Pip near the edge, {name}. ...Fish are curious.", "Pip: Curious HOW? Marlo. Curious how?"],
  ],
  merchant: [
    ["Myriam: {name}! Name your price. The hat with the live snake. I’ve three buyers already.", "Pip: I’m not a hat! ...How much, though?"],
    ["Myriam: So is it a permanent arrangement, you and Pip? Or can I get in on the lease?", "Pip: No lease. No deposit. No returns. Pip read the small print. There wasn’t any."],
    ["Myriam: Since you two started strolling past together, everyone wants a green scarf. I’ve sold nine. You’re welcome to none of the profit, {name}."],
  ],
  lord_vane: [
    ["Chuck: {name}. Is the serpent... residing there? Officially? There is a form for change of address.", "Pip: Old address, one stone. New address, one shoulder. Left-hand side.", "Chuck: I shall file it myself."],
    ["Chuck: I notice Pip no longer hisses when I approach. I had grown rather used to it.", "Pip: Hsss. There. For old times’ sake."],
    ["Chuck: My grandfather’s letters mention a small green companion on Miss Quine’s sleeve. I had thought it a figure of speech, {name}. I’m glad it wasn’t."],
  ],
  baker: [
    ["Hazel: {name}. Is Pip going to be up there every morning now? I only ask because I’ve started making a very small roll.", "Pip: Every. Single. Morning."],
    ["Hazel: No scales over the dough, please. Stand there. No. There. Good. Good morning to both of you."],
    ["Hazel: You walk differently with Pip up there. Slower. About four steps in ten.", "Pip: That’s for looking at things. We’ve a lot to look at."],
  ],
  smith: [
    ["Ingrid: Snake on your shoulder, {name}. Permanent?", "Pip: Permanent.", "Ingrid: Hm. I’ll make you a pauldron. With a groove."],
    ["Ingrid: Pip. Tail. Away from the sparks.", "Pip: It likes the sparks! They’re like tiny runes!", "Ingrid: Away."],
    ["Ingrid: Three hundred years on a rock and you picked that shoulder. Good choice. Solid."],
  ],
  librarian: [
    ["Otto: Forgive me, {name}, I was about to shelve you. From behind, with Pip, you look exactly like a scroll case.", "Pip: File us under P! For both of us! No. Only me."],
    ["Otto: I’ve read of familiars riding with their speakers. I never thought I’d have to dodge one’s tail in the reading room. Footnote: I’m delighted."],
    ["Otto: Does Pip read over your shoulder, {name}? I should find it quite impossible to concentrate.", "Pip: Pip reads faster. Pip WAITS. Politely. With sighing."],
  ],
  herbalist: [
    ["Luciana: Oh, look at you both. You’ve grown round each other like beans on a pole. Will Pip be staying up there, {name}?", "Pip: I’ve put down roots. Don’t tell the actual roots."],
    ["Luciana: The ivy is terribly jealous of Pip. It’s wanted a shoulder for years, dear."],
    ["Luciana: Pip’s colour is so much better since the hill. It’s the company, {name}. I couldn’t have bottled that."],
  ],
  mayor: [
    ["Thistle: {name}! And Pip! That’s two citizens at one door. It does wonders for my attendance figures.", "Pip: Do I count as a whole one now?", "Thistle: You always did, my dear serpent. I’ve corrected the minutes."],
    ["Thistle: A question of protocol, {name}. When I shake your hand, must I also shake Pip’s tail?", "Pip: Yes. Firmly."],
    ["Thistle: Will Pip be with you at every meeting from now on? Only somebody up there hummed all the way through item four.", "Pip: Item four was very long."],
  ],
  tinker: [
    ["Emil: Pip on your left. Forty-one paces, and you’re tilting two degrees, {name}. I could make a counterweight.", "Pip: The counterweight is snacks."],
    ["Emil: Is Pip up there for good? I only ask because I’ve built a very small saddle. No reason. I’ve built four.", "Pip: Is there one with a bell?"],
    ["Emil: You two tick together now. Step, hum, step, hum. Best timepiece in the valley. Don’t tell the tower."],
  ],
  captain: [
    ["Rook: Lookout in position, I see. Is that a standing order, {name}, or is Pip stationed there for good?", "Pip: For good, sir! Nothing to report! There’s a duck!"],
    ["Rook: Never go anywhere without somebody to watch your back. Rule four. Never seen anyone take it so literally."],
    ["Rook: I’ve marched with worse packs than that, {name}. None that sang.", "Pip: I can do a marching song. It’s about grass."],
  ],
  orchard_keeper: [
    ["Asha: One founder, one snake, one shoulder. I make that a full set. Is Pip up there for keeps, {name}?", "Pip: For keeps! We counted. Twice."],
    ["Asha: Wick’s jealous. He tried my shoulder this morning. We both fell in the compost.", "Pip: It’s all in the tail. He’s got the wrong sort of tail."],
    ["Asha: Tall enough for the top branch now, are you, {name}? Pip can pick, you can carry.", "Pip: Pip can POINT."],
  ],
  wizard_briar: [
    ["Fig: Good morning. And good morning, Pip. I do like how you two have grafted.", "Pip: We were doing very nicely before anyone came to look at it, thank you."],
    ["Fig: Is Pip always with you now? I left a saucer of warm water out, in case.", "Pip: ...How warm?"],
  ],
  wizard_flint: [
    ["Tonko: HELLO, YOU TWO! Three of us, that makes!", "Pip: It made one, for three hundred years. I’ve got good at counting to it."],
    ["Tonko: Does Pip ever come down off there?", "Pip: Yes. When there’s nobody about who leaves."],
  ],
  wizard_kite: [
    ["Kite: Small green parcel, left shoulder, no stamp. Is that one staying with you?", "Pip: This one STAYS. Some of us do."],
    ["Kite: You’ve got the best seat in the valley up there, Pip. I’ve only ever seen it going past.", "Pip: Yes, well. That’s what comes of going past."],
  ],
  wizard_maris: [
    ["Skim: You and Pip share a shadow now. It’s got two heads. The pond’s very taken with it.", "Pip: The pond and I are old friends. The pond never went anywhere."],
    ["Skim: Does Pip hum the whole time?", "Pip: Only near wizards. It keeps them off the soup."],
  ],
  wizard_nix: [
    ["Io: It must be nice, having somebody along the whole way. ...Is it?", "Pip: It is. It really is. ...You could walk with us a bit. A BIT."],
    ["Io: I’ll keep my voice down. Pip’s asleep.", "Pip: Pip is not asleep. Pip is ignoring you with both eyes shut."],
  ],
  wizard_orrin: [
    ["Docket: Item: one familiar, one shoulder. Will this be a permanent loan?", "Pip: It’s not a loan. Nobody’s giving me back. Write THAT down."],
    ["Docket: I’ve a page for the two of you. I haven’t decided on the heading.", "Pip: Try ‘People Who Were Here’. It’ll be a short page."],
  ],
  wizard_solenne: [
    ["Noon: Pip. You look well up there.", "Pip: I looked well on the stone, too. You’d have seen, if you’d looked."],
    ["Noon: Will Pip always travel with you now? Good. Somebody should have thought of it sooner. I should have.", "Pip: ...Hm. Yes. You should. Walk on, please, before I have to be nice about it."],
  ],
};

/** The nth exchange for this person, with the player's name filled in. */
export function shoulderLines(id: string, n: number, name?: string): string[] {
  const call = name ?? CALLS[id] ?? "founder";
  // "So, {name}" takes a nickname as it is; a line that opens with it needs a capital.
  return SHOULDER[id][n].map((s) => s.replace(/(: |[.!?] )\{name\}/g, (_, lead) => lead + call[0].toUpperCase() + call.slice(1)).replaceAll("{name}", call));
}
