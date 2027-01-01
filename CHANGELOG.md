# Codew Valley releases

The first number changes for an expansion that changes how you play. The second changes for an individual mechanic or smaller update. The third changes for fixes and content patches. Save format versions are independent of game releases.

## 4.0.0 · One Light After Another

- The story now runs in order. Rebuild Offby, then follow Wick through the Lanternwild, then face the Order of the Venom.
- The stone arch by the green is only an arch until the town is finished. That night Asha sees the Observatory’s light from the other side and comes to ask for help.
- Light the orchard and Asha gets a home. The Antler House grows beside the arch, with a door for her and a smaller one for Wick. She’s out front by day and goes in at night.
- The old tower past the forge starts out boarded up and half ivy. When the orchard’s light reaches it, Pip will notice a lamp in the window. The Order of the Venom has moved back in, and he has opinions about that.
- The Lanternwild’s 25 trails expect everything you learned in town. Write helpers, read ribbons made of words inside words, leave stones where you’ve been and search a maze.
- The Order teaches 35 duels, five with each wizard, and a drop takes three wins. The later ones ask for memory between turns, binary search, flood fill and planning ahead.
- Ten town projects appear as you finish buildings. Mend the bench on the green, hang wind chimes, build a draughts table or put Dot’s telescope back together. Villagers sit, play, read and throw crumbs there, and tell you what they think.
- Every repair letter is a small story in three parts. Mend the program and somebody writes back, usually with a bigger problem.
- Fig, Tonko, Kite, Skim, Io, Docket and Noon now stand outside their tower. Talk to them, answer their questions, bring them gifts and win their duels to become friends. Each has their own sayings, tastes and page in the Friends book.
- The wizards have a full story now: Act V, The Long Afternoon. Each drop you win back brings a new scene about the day every clock in Offby stopped. Find out why they left, where they’ve been for three hundred years and what Pip hasn’t been telling you. It ends with a new last page for the Chronicle. If you’ve already won some drops, open **Memory** in the tower to catch up.
- Friendship takes longer. The first heart costs 120 points and each one after costs 20 more, up to 300 for the tenth. Daily talks, building parts and favours are worth less than before.
- Every second heart is a moment. The heart waits until you go and see that friend in person. They’ll tell you something new and send you off with a parcel. The Friends book shows how close the next heart is, keeps the moments you’ve shared and marks anyone with something to tell you.
- Those moments have been rewritten. Each person now has one real story to tell you, in order, and a few of them belong to each other. Some wait for the right part of the main story.
- Lord Chuck stands by Market Square once he has nailed up his writ. You can talk to him, bring him gifts and befriend him. Until now he could only be met in the story.
- The Order’s duels climb more evenly, with loops before searches and searches before grids. After you win a drop, the tower tells you which ideas on that floor are still new to you.
- The Codex has a new page on searching a map, and there are new lessons on sliding windows and on returning the place where a reader stopped. `KeyError` and `NoneType` errors are explained in plain words. Repair letters say which building’s lessons they lean on.
- Dot’s last page prints your own Great Rune program, signed with the name you put on the tavern door. Open it again from the Observatory whenever you like, and it shows the program as it is now.
- The seven wizards have over a hundred new things to say, about the weather, the neighbours, your code and the day they left. The neighbours have a few things to say about them too.
- Marlo finally finds out what the mark on his gran’s float means, and Pip explains why the pebbles on the north hill were warm.
- The Errata duel hands you Docket’s ledger as a page of text, so you split it into lines and entries before you correct it.
- The Three beds duel no longer starts from a program that can’t run.
- Once Pip rides on your shoulder, people sometimes have a word to say about the pair of you. They use the name you put on the tavern door.
- When you lose a bout, the report says how many stars you had and why it ended.
- Animations are steadier across the valley. Heads no longer jerk when somebody says hello, people stand up before they walk off, hands reach the wind chimes and the telescope, and Wick’s paws keep pace with the path. Your left arm stays clear of Pip while he rides on that shoulder.
- Feet hold the ground on turns, for you, the villagers and Wick. At the draughts table a hand picks up the piece and carries it across, books are the right way up, and people fade in and out at their doors instead of vanishing.
- The valley opens faster and runs lighter, and looks exactly the same. Doors open at once because a room gets ready as you walk up to it, and the picture no longer stops for a moment on your first visits.
- Closing a duel, a trail or a workbench frees its memory, so long sessions stay smooth. If the arena can’t load its picture, the duel plays on without it.
- Resizing the window no longer flashes the duel or the trail dark, and full titles fit on a phone.
- The founder’s legs stay still on the title screen.
- Older saves keep every heart, seal, duel, drop and mended letter. The Lanternwild waits until the town is finished, and the tower until the orchard is lit. Your progress in both will be there when they open.

## 3.3.2 · Check the Edges

- An untouched lesson reopens on Story. Pass its quick check or edit your program and the village sign, Logbook and workbench will take you back to the task.
- Daria keeps the drafts and hints for all three of today’s practice questions when you move between them. Catch Me Out remembers when you’ve started testing an input.
- The Town Hall now spells out how to break ties. The Guild Hall checks whether a load fits exactly and what happens when you add one more kilo.
- The rune stone catches more reversed totals, missing reports and off-by-one errors. It also accepts more correct solutions, including loops for market calculations and different ways of importing CSV readers and writers.
- If Python fails to start, try running your code again. The workbench and Codex can recover without a page reload.

## 3.3.1 · Faces of the Order

- Fig, Tonko, Kite, Skim, Io, Docket and Noon now use the same character construction, skeleton and expression system as Offby’s residents. Each teacher has a distinct face, silhouette, prop and set of pixel-painted clothes.
- Teachers gesture with their free hand so their props stay clear of their faces. At the tower gate, Fig waves to passers-by and traces the path of the sun over the dial. Kite keeps a hand clear of his satchel.
- The duel editor keeps indentation visible beside each line number. All 21 starter programs fit at 1280×720 and longer expressions scroll sideways.
- When a model fails to load, requests for the same model share a brief cooldown. Later visits can bring back the missing model without restarting the game.
- The packaged game keeps the course, editor and renderer in separate files so ordinary content updates can reuse the other files in the browser cache.

## 3.3.0 · One Idea at a Time

- Every village lesson after the first links back to an earlier one. Miss a quick check and you can trace the example line by line, then try again with your own draft still in place.
- Code displays keep each operator visible as typed, including `==`, `!=`, `<=` and `>=`.
- There are 54 short lessons for the trails, duels, repair letters, catches, walks and village activities. Predict what a small Python program will print and learn why. A lesson you have completed in one place carries over to the others.
- **N → By skill** gives priority to unfinished work and exercises you already have the tools for. Use **Lesson** to revisit an idea at any time. Going straight to the task leaves skipped ideas unmarked.
- The Codex has working examples of finding text, prefix checks, identity checks and both ways to reverse a list. The course checks compare program features with the lessons available at that point, including the generated questions from Daria and the kitchen and fishing activities.

## 3.2.0 · Catch Me Out

- Every skill in Pip’s Logbook now has a puzzle you can play from day one. Open **N → By skill** or choose **Catch Me Out** for all 17.
- Challenge one of Pip’s claims with a Python value. Compare the return value with the promised result, then edit his function and test the repair against your own example and fresh cases.
- Trace the function with your example, step through its local variables and see the difference between printing an answer and returning it. Counterexamples and drafts travel with your save.
- The first fix on each card earns three wood, three stone and friendship with Pip. All six adventures now contribute to a single total of 251 Python tasks.

## 3.1.0 · Pip’s Logbook

- Press **N** or open the little book hanging from the village sign. Follow five adventures or pick one of 17 practice routes, from first instructions to search and recursion.
- Pin a route for a live objective. Its next lesson follows your progress across the village, the Order, Wick’s trails, repairs and Pip’s walks. Earlier saves already count.
- Open any of 234 activities or its Codex page directly. A locked row explains the prerequisite and leads to a playable step. The fish journal still opens with **J**.
- Added notebook and island workshop shortcuts, expanded the Controls page and prepared shared wooden frames before the first lesson opens.

## 3.0.2 · Seven Coats

- All seven teachers have new pixel-painted clothing, hair, tools, trim, boots and gloves. Each hem carries the wearer’s own mark. The skin keeps its smooth shading.
- The Order now uses the villagers’ expression system. Teachers glance around, smile and speak during introductions and memories. Reduced motion keeps the portraits still.
- Wick and Switchback wear the village’s richer dyes. Old When has a moving coat of overlapping scales.
- Look out across the gallery to see the mill sails turn and the flags flying over Offby.
- Blender exports retain the original file names and skeletons. Run `npm run test:models` to check the exported characters and both versions of the spire.

## 3.0.1 · Postmarked Offby

- Pip has a new Field Desk letter about the mistake that named the town. Repair the postman’s numbering loop and read Dot Quine’s account of the first census.
- Meet Fig, Tonko, Kite, Skim, Io, Docket and Noon in the Order. The town map, journal, charter and lesson examples use the new names. Existing saves keep their original keys.
- Pip joins the player on the title screen. After the Observatory is built, he rides on their shoulders and Wick comes along.
- On a new game, later buildings load as their chapters open. Pip naps on the Codex while the game prepares the valley. A failed start offers a retry.

## 3.0.0 · Order of the Venom

- Follow the road beyond the forge, find the tower on the map or press **O**. Fig and six other teachers have a small problem with tomorrow.
- Write the Python function `cast` for 21 duels. Meet fire with rain, read flags and tide charts, balance hearts against charge, then teach the sky clock to choose between possible futures.
- Run a strategy against several bouts. Use **Inspect** to replay a turn, read the arguments and local variables, see printed output and jump to the exact return line. Open the spellbook, Codex or three levels of hints as needed.
- Earn a drop for each teacher, plus wood and stone for first wins. A gold star marks a strategy that clears every bout without a miss or draw. Remix a solved strategy against new inputs after the first lesson.
- Seven memories open a replayable meeting with Old When. Look for the light returning to the inlaid clock at the foot of the tower. Pip joins the player in the ring once Offby is rebuilt.
- Reworked the seven supplied teacher designs, their staff grips, clothing, headwear and the two tower models. The Order shares the valley’s lighting, weather, hand-painted fabric and stone.

## 2.1.0 · The Island Workshop

- Open the Lanternwild with L and choose Workshop. Paint islands for Wick, write instructions on the ribbon and solve them in Python. Six workbenches remember your maps and code separately.
- Choose five landscapes, place locks, buds and signs, rotate Wick and undo a paint stroke. Arrow keys and Space work when the board has focus.
- Exchange a plain text map with a friend. Read and preview it before replacing a slot. The map leaves your code and village save behind.

## 2.0.1 · Between the ears

- Wick trots the last few steps for a scratch between his ears. He settles under your hand and wags his tail before returning to the arch.
- The orchard path has separate paving stones and little lights after dusk. Foreground lanterns fade all the way out when they obscure you.

## 2.0.0 · The Lanternwild

- Meet Asha and a small fox called Wick by the orchard arch. Pet Wick in the village, make friends with Asha and help her bring the light back to five regions. Press L or use the fox sign to play.
- Write real Python to walk, turn, hop, gather keys and light flowers. There are 25 trails across 71 islands, from a first function call to a recursive search. Later trails need one program that works in several places.
- Pause, rewind and step through the path with the source line, direction, variables, position and flower count in view. Inspect individual tiles or switch to a text description. Drafts, hints and personal records travel with your save.
- Each new trail earns supplies and friendship. Gold leaves reward short solutions. Restore all five seals to wake Switchback and bring the orchard to life at home.
- The village pauses behind the trail editor to leave more time for Python and the island scene. Reduced motion starts at the result and leaves replay controls available.

## 1.6.0 · Pip’s Firsts

- After the Observatory, follow six golden moths with Pip. Walk up to any one or press H to pick a place on the map. Each stop offers a new Python problem and a memory you can revisit.
- Collect six enamel keepsakes on the scarf in any order. The moths change colour as you help Pip, from the pond bank to the north hill.
- Marlo and Daria wait until you arrive at your destination before starting a conversation.

## 1.5.0 · A Shoulder for Pip

- Light the Great Rune to set Pip free. He curls around your scarf for the next journey. His head and leaf-tipped tail move as you travel, work and fight.
- Press Q, pick Talk to Pip on the chapter sign or choose him on the map to talk on the road or indoors. He joins you automatically on a finished village save.

## 1.4.0 · The Wayfinder

- Press G or read the sign at the crossroads for an illustrated map of the real roads, homes, work sites and landmarks. The map fills in as roofs go up.
- Pick a destination for a route and walking distance. Walk there with one click, or steer to take over. The People tab checks where villagers are, including indoors.

## 1.3.0 · The Caravan Chest

- Download the village as a versioned JSON file in Saves on the title or pause menu. Review progress before loading a file. Old local village records are still readable.
- A restart or replacement keeps one previous village to restore. If storage is blocked, full or damaged, the game explains how to keep a copy. Showcase mode stays separate.

## 1.2.0 · The Field Desk

- Open the Field Desk from the menu or with P. Keep up to 18 independent Python notebooks with input lines, try a snapshot of your real inventory, and download any program as a Python file. Open a copy of a Codex example for editing.
- Trace notebooks and campaign lessons one line at a time. Inspect changing variables, calls, return values and printed text. Step either way through up to 320 events without rerunning the code.
- Repair twelve faulty programs sent by villagers. Each letter has a different bug, three hints and multiple test cases. Earn four wood and four stone on the first successful repair of each.

## 1.1.0 · Open Stone

- Start or resume the current Python lesson from the chapter sign with V. The rune stone still holds every building’s plans.
- Check code with an empty pack. A passed plan stays ready between sessions until you edit it. Materials are spent once, when you build outdoors.
- Choose Find wood or Find stone to walk to an available tree or rock and take a swing. Steer to cancel. Tools yield two pieces at first, three after the tavern and five after the forge.
- Stop runaway programs, close an editor with Escape and use reduced motion to skip construction camera travel.

## 1.0.0 · Codew Valley

The founding campaign, from the first survey stakes to the Observatory.
