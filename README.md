<p align="center">
  <img src="art/logo/codew-valley-logo.png" alt="Codew Valley" width="460">
</p>

<p align="center"><b>Build a town, befriend a python and learn to program.</b><br>
Desktop · Python 3.14 · <a href="CHANGELOG.md">Release notes</a></p>

<p align="center">
  <img src="art/screens/title.jpg" alt="The title screen over the valley" width="820">
</p>

Your first line of Python marks out the Sleepy Serpent. The last building
overlooks the rooftops of Offby. Along the way you can take a detour with a
fox, duel [seven teachers](art/screens/order-cast.jpg) or find a bug that
slipped past Pip. Finish the Observatory and [Pip the Python](art/screens/pip.jpg)
will leave his stone, curl around your neck and come along on your walks.

## Where to start

Press **V** for your next building lesson. Run your program and check it even
if your pack is empty. A passed plan waits for you while you gather supplies.

Press **N** for Pip’s Logbook. Pick one of **17 Python skills** or follow any
of the six adventures below. Pin a route to your village sign to see the next
step. The little books beside each task open the relevant Codex lesson.

| Adventure | Tasks | What you do |
| --- | ---: | --- |
| Rebuild Offby | 169 | Write Python to raise twelve buildings. |
| The Lanternwild | 25 | Finish the town and Asha comes asking for help. Program Wick the fox across 78 island layouts. Build and share your own from the workshop. |
| Order of the Venom | 35 | Finish the town, light the orchard, and the wizards move back in. Write a spell function, watch the fight, then inspect which line chose each spell. |
| Repair letters | 13 | Follow a villager’s small story over three letters. Mend the program, then keep up with what happens next. |
| Catch Me Out | 17 | Give Pip a counterexample, then repair his function and trace your test. |
| Pip’s Firsts | 6 | Follow the golden moths after finishing the Observatory and collect six keepsakes. |

Ten **town projects** wait around Offby as well: a broken bench, a swing with one rope,
a plot for a book box. Mend or build them with Python and the villagers start using them.

The logbook counts each of the **265 tasks** once, even when it belongs to several skills.

## Learning Python

If you’re starting from scratch, follow **Rebuild Offby**. Read a short lesson,
predict the output of a program, then write something of your own. You can
trace a missed prediction line by line without losing the draft in your editor.
From the second lesson on, a book link takes you back to a related idea.

For a change of pace, open a side activity. Its first visit teaches any
missing concepts with a small example, a prediction and an explanation.
The 57 short lessons share one record with all the activities. A concept
you’ve already practised in the village can be reviewed on demand. You can
also go straight to a task without receiving credit for the skipped lessons.

Once the mill is built, Daria gives you a different review each valley day.
Open **K** to see what needs practice. Later chapters cover files, classes,
search, sorting, recursion and generators. The final walks and duels put
ideas like queues, memoization and planning several moves ahead to work.

<p align="center">
  <img src="art/screens/logbook.jpg" alt="Pip’s Logbook and the available Python lessons" width="405">
  <img src="art/screens/counterexample.jpg" alt="Testing Pip’s promise with a Python value" width="405">
</p>

## Life in Offby

- **A complete Python course.** Visit the tavern (strings and variables), the mill
  (if/else), the dock (while loops), the market (lists), the bakery (for loops),
  the forge (functions), the library (dictionaries), the apothecary (text,
  tuples, sets and errors), the town hall (files and CSV), the clock tower
  (modules and comprehensions), the guild hall (classes) and the observatory
  (the capstone).
- **Real Python.** CPython 3.14 runs locally in your browser through a Pyodide
  worker. Open the Field Desk to write your own programs with queued input,
  step through calls and local variables, or download a `.py` file.
- **Village life.** Fishing, cooking and baking, a bag of gathered things, and
  Daria's daily practice that keeps old topics fresh. Python questions turn up
  at the pond and the kitchen too.
- **Villagers to befriend.** About a hundred everyday sayings each, gifts,
  questions and ten slow hearts. Every second heart brings a moment and a parcel.
  Asha joins in once the town is finished, and the seven wizards once the orchard is lit.
- **A living valley.** Day and night, weather, wind in the grass, music and
  sound.
- **[Sword trials](COMBAT.md).** Twenty nonhuman opponents in twelve optional
  bouts. Earn wood and stone for a first clear and a bonus for keeping all five hearts.

<p align="center">
  <img src="art/screens/lanternwild.jpg" alt="Wick on a river island" width="405">
  <img src="art/screens/order.jpg" alt="A teacher waiting on the Order’s rooftop court" width="405">
</p>
<p align="center">
  <img src="art/screens/valley.jpg" alt="The valley at noon" width="808">
</p>

## Play it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev      # then open http://localhost:5190
```

On Windows, after `npm install`, double-click `Launch Codew Valley.cmd` to start
the local server and open the game in your default browser.

`Launch Test Village.cmd` (or `http://localhost:5190/?showcase`) opens a finished
village with every character out. It never touches your save.

Walk with **WASD** or click a destination. Hold **Shift** to run and use **E**
to talk or gather. Your game saves in this browser. Choose **Esc → Saves**
to export your village and Python drafts or restore a previous save.

| Key | Action | Key | Action |
| --- | --- | --- | --- |
| **N** | Pip’s Logbook | **V** | Building lesson |
| **P** | Field Desk | **C** | Codex |
| **G** | Valley map and walking directions | **Q** | Find or talk to Pip |
| **L** | Lanternwild and island workshop | **O** | Order of the Venom |
| **H** | Pip’s Firsts after the Observatory | **J** | Fish journal after obtaining the rod |
| **B** | Bag | **F** | Friends |
| **K** | Sharpness practice | **R** | Recipes |
| **M** | Mute | **Esc** | Back or menu |

Press **T** for the sword trials and **Enter** to fight. Move with **WASD**,
tap **J** to cut and tap again on the gold glint for a return cut. Hold and
release **J** to spin, guard with **K** and quickstep with **Space**.
**Esc** pauses the bout.

```bash
npm test         # checks every Codex example, quiz and challenge with real Python
npm run test:study   # Python tracing and repair letters
npm run test:guide   # practice routes and unlocks
npm run test:course  # lesson order, prediction answers and review prerequisites
npm run test:catches # counterexamples and Python fixes
npm run test:wilds   # all authored island layouts
npm run test:order   # spell strategies and rematches
npm run test:models  # wizard rigs and tower exports
npm run test:friends # hearts, moments, wizards and shoulder talk
npm run test:saves   # save compatibility, import and recovery
npm run test:village # walks, doors, routines and gatherings
npm run test:combat  # checks sword timing, encounters and enemy geometry
npm run build    # a static build in dist/
```

## How it's made

- `src/content/` contains the Codex, all twelve building chapters, the villagers and their scenes.
- `src/python/` runs Python on a worker and supplies the graders shared by the game and the tests.
- `src/game/` renders the Three.js world, models, weather and effects.
- `src/life/` handles fishing, cooking, practice, the bag and friendship.
- `src/guide/` holds Pip’s Logbook, the skill routes and Catch Me Out.
- `src/wilds/` contains Wick’s trail simulator, the island workshop and the forest cast.
- `src/order/` contains the spire, the teachers, the spell rules and the animated court.
- `src/ui/` handles the HUD, dialogue, rune stone, workbench and Codex. `UI.md` describes the pixel look.
- `public/models/` holds the exported models. See [the Blender workflow](art/README.md) for their sources.
  The logo and icons come from `art/ui/make_logo.py`.

The campaign checks run the lesson examples, starters, reference programs
and deliberately wrong answers in Python. The course checks also inspect
syntax and calls in each exercise against the concepts available at that point.
Separate suites exercise the map layouts, duels, letters and counterexamples.

## Credits

The game combines original instrumental themes and village sounds made with
OpenAI Sound with licensed recordings from the artists listed in
`public/audio/CREDITS.md`. The CC BY pieces are also credited in the game.
The game interface uses Alegreya, Alegreya Sans and JetBrains Mono (SIL Open Font License).

## Coming next

More languages. Python is the first tongue the valley speaks.

Made by Radhe Patel.
