// Bram's sayings that remembered the choices made in his heart events. They were in his
// \`sayings\` (src/content/people/innkeeper.ts), each shown only once its flag was set; the
// \`flag\` field and \`store.flagged\` were removed from the game with the scenes.

export const BRAM_FLAG_SAYINGS = [
    { say: "I read the six names to myself again last night. Out loud, the way you had me. Felt less like a list and more like a roll call.", flag: "bram.ledger=names" },
    { say: "Made the Lantern Road stew today. Proper, with the smoked salt. Didn't borrow a thing from a farm stall. Pim would be ashamed of me.", flag: "bram.ledger=recipe" },
    { say: "Caught myself humming Gorran's song over the washing-up. Then I heard you humming it outside. Now Pip's at it too. It's catching, like a cold.", flag: "bram.song=sang" },
    { say: "Bought a new jar of smoked salt from Myriam. Cheap stuff. Tastes of nothing. I'm keeping the old jar on the shelf anyway. You know why.", flag: "bram.song=asked" },
    { say: "Nine letters in a row on my shelf now, first winter to the last. Your rune did that. First tidy thing I've ever owned.", flag: "bram.letters=sorted" },
    { say: "I keep the letters in order now. Did it myself, slow as treacle. You sat there the whole time and never once said 'hurry up'. I noticed.", flag: "bram.letters=by-hand" },
    { say: "\"Very well fed.\" I keep picturing Tamsin reading that. She'll laugh so hard she falls off the wagon seat.", flag: "bram.letter=fed", max: 7 },
    { say: "Every trader up the road, I look at their satchel. Daft. Letters take months. ...I'll keep looking, though.", flag: "bram.letter=home", max: 7 },
    { say: "I'm practising the stew for when the crew comes. Pip's tasted eleven pots. Pip calls it 'research'. Pip is very well fed now too.", flag: "bram.reply=invite", max: 9 },
    { say: "You offered to walk me all the way to Thimble Ford. Nobody's ever offered to walk me anywhere. Still a bit stunned, to be honest.", flag: "bram.reply=walk" },
    { say: "Tamsin writes every month now. Mostly to complain about Gorran's new verses. There are twenty-one. Yours is the longest.", flag: "bram.table" },
    { say: "\"To the cook who got lost.\" I had it painted over the door. Small. Down by the hinge. You'll find it.", flag: "bram.table=toast" },
    { say: "You asked Gorran for the song, at my own table. He's telling all of Thimble Ford you're his greatest admirer. I'll never live it down.", flag: "bram.table=song" },
];
