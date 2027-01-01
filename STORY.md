# Story bible

## The premise

Three hundred years ago the valley held **Offby**, a village built by
Dot Quine. Its people spoke the Old Tongue (Python) to the rune
stones, and the stones built, lit and fed the village. Then came **the Long
Quiet**: the stones stopped answering, the people left, and the forest took
the valley back.

The village owes its name to a census. Dot forgot to count herself. Pip told
the postman “Off by one” and the first bag arrived tagged **OFFBY, ONE SACK**.
The label survives in the first Chronicle page and a repair letter from Pip.

Only Pip stayed: a small serpent who talks too much, hums when nervous, and
keeps the last rune stone warm. You arrive with a deed to "an empty valley"
and become the first person in three centuries to speak the Old Tongue there.

Three threads run through the whole game:

1. **The mystery of Old Offby.** Ruins turn up as you build: a carved
   millstone in the field, a bell in the pond, a sealed vault under the
   library. Each building gives a **Chronicle page** in Dot Quine's own words,
   and together they explain the Long Quiet.
2. **The Charter.** At the end of Act I, Lord Aldous Chuck of the Chuck
   Trading Company arrives. No royal charter means the land is the Company's,
   and he'd like to drain the pond and quarry the hills. He's pompous rather
   than evil, and the village beats him with the one thing he respects:
   paperwork. In Python. He has no building; from Act II on he stands by Market
   Square (`src/life/chuck.ts`) and can be befriended like anyone else.
3. **Pip's secret.** Pip never leaves the rune stone, flinches at the north
   hill, glows when runes are spoken and grows faint when the Hush comes. At
   the Observatory we learn why. The finale sets Pip free.

The theme, said once and gently near the midpoint: **a language lives only
while it is taught.** The Long Quiet came because a few experts kept the Old
Tongue to themselves. By the end the whole village speaks it, because you
learned it and passed it on.

## Act I: Founding (buildings 1–4)

| # | Building | Villager | Story beat | Chronicle page |
|---|---|---|---|---|
| 1 | Sleepy Serpent tavern | **Bram**, a retired caravan cook who got lost and liked the quiet | A warm place exists. Pip lets slip that "there was a village here once." | I. *The Founding*: Dot Quine's arrival |
| 2 | Whistling Mill | **Daria**, a wandering miller who lost her family's mill to a debt and won't be told no | Bram's stew needs bread. Tilling the field turns up an old millstone carved with the same runes as Pip's stone: Offby was real. First flour, first bread. | II. *The Speaking Stones*: how runes answered the village |
| 3 | Fisher's Dock | **Marlo**, a quiet old fisher raised on his grandmother's stories of a bell under a lake | Marlo fishes up Offby's bell. Rehung on the dock, it rings a soft note whenever you solve a challenge. | III. *The Bell*: it rang every time a new speaker learned a rune |
| 4 | Market Square | **Myriam**, a fast-talking trader who smells opportunity | Traders bring news, and more people come. At the opening, Lord Chuck arrives with a writ: no royal charter by midsummer means the valley belongs to the Company. **End of Act I.** | IV. *The First Silence*: the stones dimming, in Dot Quine's worried hand |

## Act II: The Charter (buildings 5–9)

The King's charter asks for proof of a real town: bread for the royal envoy,
a forge, kept records, a healer and a hall.

| # | Building | Villager | Story beat | Chronicle page |
|---|---|---|---|---|
| 5 | Hearth Bakery | **Hazel**, Bram's younger sister; they haven't spoken in ten years | The envoy's feast. Bram and Hazel's quarrel thaws over a loaf. | V. *Bread and Runes*: the old harvest festival |
| 6 | Forge | **Ingrid**, a smith who quit the Chuck Company in disgust | She knows Chuck's plan: drain the pond, quarry the hills. Tools for the town. | VI. *The Speakers Leave*: the experts take their knowledge to the cities |
| 7 | Scribe's Library | **Otto**, an absent-minded scholar with ink on everything | Under the library: Dot Quine's sealed vault and journal. **Midpoint reveal:** the Long Quiet happened because only a few spoke the Old Tongue, and when they left nobody could teach it. Pip goes very quiet. | VII. *A Language Lives While It Is Taught* |
| 8 | Apothecary | **Luciana**, a herbalist who talks to plants (and they listen) | **The Hush**, a grey hush-fog from the north hill, starts dimming runes. Pip grows faint. Luciana's tonic and your code keep the stone lit. | VIII. *The Hush*: what grows where no one speaks |
| 9 | Town Hall | **Mayor Thistle**, elected by the villagers (it's a landslide, there are 8) | The charter hearing. Chuck against the village; you prepare the town's records as files and win. The village becomes a **Town**. **End of Act II.** | IX. *The Charter of Offby*: the old charter, signed by Dot Quine |

## Act III: The Great Rune (buildings 10–12)

| # | Building | Villager | Story beat | Chronicle page |
|---|---|---|---|---|
| 10 | Clock Tower | **Emil**, a tinkerer who fixes things that aren't broken yet | The valley's clock stopped at the moment of the Long Quiet. Restarting it brings back days, nights and seasons. | X. *The Binding*: Dot Quine bound her familiar to the last stone, to wait for a new speaker |
| 11 | Guild Hall | **Captain Rook**, a retired adventurer, with a humbled **Chuck** returning to help | The Hush gathers into a storm on the north hill. Chuck's grandfather was one of the speakers who left; Chuck wants to make it right. The guild clears the road up the hill. | XI. *The Last Speaker*: who left, and who stayed |
| 12 | Observatory | **Pip** (the secret) | Pip is Dot Quine's familiar, bound to the stone for 300 years to keep the Old Tongue alive. The Great Rune, the observatory lens, can be relit only by a program the founder writes alone: the capstone. The valley lights up, the Hush lifts, and **Pip is free to roam**, following you, napping on the tavern bar, teaching the village children. | XII. *Written by You*: the learner's own capstone program, signed with the name on their tavern door |

**Epilogue:** a festival with every villager, Pip's first walk through the
town, and the Rune Workshop opens: code that runs the village.

## Act IV: The Lanternwild (post-game, the stone arch)

Until now the arch by the green has been two posts and a keystone. The night the
Observatory lights up, **Asha** sees it from the far side and comes looking for
whoever mends things (`src/content/interludes.ts`). Her orchard once had a light
in every bud. They have gone out, her house went dark with them, and a small fox
called **Wick** has run off with the last one.

| # | Region | What we learn (`src/wilds/paths.ts`) |
|---|---|---|
| 1 | **The Matchbox** | Asha has followed Wick's muddy feet here. A dead bud splits and shoots. |
| 2 | **Three or Seven** | The ford changes width every day, and something very large is asleep under it. |
| 3 | **The Long Shortcut** | Her gran's stories of Switchback, a stag who could carry an orchard through a hundred winters. |
| 4 | **Loose Ends** | Wick is no thief. He has been bringing the lights here one at a time to wake Switchback. |
| 5 | **Antler Row** | Every light in the keeper's crown came from a different hand, even the smallest. |

**The orchard lit:** Asha gets her evening to herself, and the news about the
tower comes a few minutes later or on the next visit. Switchback sheds an antler beside the arch on his way past.
It takes root and grows into the **Antler House**, so Asha has a home in Offby.

## Act V: The Long Afternoon (post-game, the old tower)

The orchard's light reaches the boarded-up tower past the forge, and the wizards
of the Order of the Venom come home to it like moths. Pip can't stand them. They left when Offby
needed them most, and now they are living off the founder's hard work. One scene
follows each drop you win back (`src/order/story.ts`), and each is that wizard's
memory of the same day: the twenty-first of September, when every clock stopped.

| # | Wizard | What they remember |
|---|---|---|
| 1 | **Fig** | Dot Quine knocked that morning, with Pip in her pocket. Fig closed the shutters and said, "Nobody." |
| 2 | **Tonko** | The bell that was their signal to leave never rang. There are small teeth marks in the hammer. Pip changes the subject. |
| 3 | **Kite** | Their road went round and round one afternoon while three hundred years passed in Offby. Kite knew they were lost and didn't say so. |
| 4 | **Skim** | Old When, the serpent who keeps the hours, sleeps under the pond. She has been humming along with Pip the whole time. He was never quite alone. |
| 5 | **Io** | Io spilled a second drop of venom in the clock to get one morning back. Pip confesses that he bit the bell so they couldn't leave. One turned the day back and the other held it still. |
| 6 | **Docket** | The stopped day kept the last spark in the stone alight. Dot's note has been under the doormat ever since. |
| 7 | **Noon** | Noon thought Dot wanted a miracle and was ashamed not to have one. The note asks for a teacher, one afternoon a week. |

**The dawn:** you call Old When, she takes back the spilled drop, and the clock
can reach tomorrow. The Order stays to teach on the green, every Tuesday. Pip
picks the day. He doesn't forgive them, but he does say hello. Chronicle page
XIII, *The Long Afternoon*, is written in seven hands and one tail.

The act pays off the theme from the other side: the cure was never a great spell.
It was somebody turning up to teach. It is seeded in Chronicle X (Dot knocks and
nobody answers), Pip's nerves in the Clock Tower chapter, and the gap under the
tower's boarded door.

## Why it feels rewarding

- **Every challenge:** a piece of the building pops into place with a camera
  move, plus a Pip or villager line that moves the story along.
- **Mid-building:** a short villager scene, usually where a ruin or keepsake
  turns up.
- **Every building:** a new villager moves in, a Chronicle page, a
  celebration where everyone gathers, a keepsake for the Founder's Journal,
  and a change you can see in the valley (the bell rings, the sails turn,
  stalls fill, the clock ticks).
- **Ranks:** Camp → **Hamlet** (2 buildings) → **Village** (4) → **Town**
  (charter, 9) → **Rune Town** (12), with the sign at the valley entrance
  changing each time.
- **Act endings are cliffhangers:** Chuck's writ (Act I), the Hush and Pip's
  fading (Act II).
- **Foreshadowing to reread:** Pip's odd lines, the north hill, glowing
  scales. Every hint pays off in Act III.

## Writing rules

- Cozy first: gentle humour, no real villains. Chuck is redeemable.
- Nobody you can befriend ever dies. A villager may miss somebody who was gone
  before you came, like Marlo's grandmother or Luciana's mother.
- Pip is warm, a little dramatic, and gives hints, never answers.
- Every villager gets one personal want, which is where Phase 2's heart
  events start: Bram's lost caravan friends, Daria's family mill, Marlo's
  grandmother, Myriam's rival, Hazel and Bram, Ingrid's old crew, Otto's
  unfinished book, Luciana's garden, Thistle's re-election, Emil's
  apprentice, Rook's last adventure, Chuck's grandfather.
- The five heart moments tell one small true story per person, a step at a time. They
  say what happened and leave the feeling to the player: Bram saw the smoke and
  didn't walk, Emil fixed the hinge, Chuck signed the page. Marlo's last one answers
  Act I: the mark on his gran's float is the name of old Ama, who taught the bell to
  ring and promised to come back. A moment that belongs
  later in the story waits for it (`milestoneAfter` in `src/content/types.ts`).
- Story lines live in the content (`opening`, `intro`, `done`, `finale`,
  `chatDuring`, `chatAfter`); "Name: text" lines are spoken by that villager.
