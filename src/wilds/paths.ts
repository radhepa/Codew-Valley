import { field, type Field } from "./model.ts";

export interface Region {
  id: string;
  name: string;
  crest: string;
  subject: string;
  introduction: string;
  restored: string;
  color: string;
}
export const REGIONS: Region[] = [
  { id:"grove", name:"The Matchbox", crest:"Root", subject:"Routes & helpers", color:"#226a51",
    introduction:"A fox stole the last light in my orchard. I followed his muddy little feet here. See those buds? Each one used to hold a whole summer evening.",
    restored:"A green shoot. I’d almost forgotten how loud a seed can be when it splits. Behind us, a path of warm little prints leads back to the valley." },
  { id:"water", name:"Three or Seven", crest:"River", subject:"Loops & measuring", color:"#28607a",
    introduction:"The ford is all wrong. Some days it’s three stones across, some days seven. The old ferryman wrote one set of directions for every crossing.",
    restored:"The ford remembers its banks. Under the water, something very large turned over in its sleep. I think Wick knows what it is." },
  { id:"amber", name:"The Long Shortcut", crest:"Sun", subject:"Decisions & memory", color:"#944323",
    introduction:"The orchard keepers put up brass signs for a traveller who came down from the mountain only once a year. His antlers blotted out the sun.",
    restored:"My grandmother called him Switchback. Birds built whole villages in his crown. They say he could carry an orchard through a hundred winters." },
  { id:"dusk", name:"Loose Ends", crest:"Moon", subject:"Functions & messages", color:"#574277",
    introduction:"A ribbon at the gate! Gran used these to send directions into the fog. Someone’s been tying fresh ones, though. Look at that knot. It’s made by teeth.",
    restored:"Wick is no thief. He’s been bringing our lights here, one by one, to wake the last grove keeper. That was Gran’s job. She did it every winter, and I thought it did itself. She never said. I never asked." },
  { id:"stars", name:"Antler Row", crest:"Star", subject:"Search & retracing", color:"#20536b",
    introduction:"We’re walking on the tips of Switchback’s antlers. Every branch is a choice. If you reach a dead end, remember the way back.",
    restored:"I used to think the keeper made the orchard grow. But every light in that crown came from a different hand. Even the smallest one, carried here between a little fox’s teeth." },
];

export interface Path {
  id: string;
  name: string;
  subject: string;
  task: string;
  tip: string;
  starter: string;
  page: string;
  hints: [string, string, string];
  fields: Field[];
  /** An optional par for the number of distinct lines that issue actions. */
  par: number;
}
const f = field;
const maps = (...a: string[]) => a.map(s => f(s));
const marks = (...a: [string,string][]) => a.map(([s,r]) => f(s,r));
export const PATHS: Path[] = [
  {
    id: "paws", name: "A pair of pawprints", subject: "Calling a function", page:"functions", par:5,
    task:"Take Wick to the golden arch. His nose and the white arrow point the way he’s facing.",
    tip:"`step()` walks one tile and `step(3)` walks three. `left()` and `right()` are Wick’s left and right. They turn him on the spot.",
    starter:"step(2)\n# Now he’s at the bend.\n",
    hints:["Put a finger on the bend and point it the way Wick faces.", "A turn changes where the next step goes. It doesn’t move him.", "Turn right, walk down two tiles, turn left and step under the arch."],
    fields:maps(">..~/~~.~/~~.H"),
  },
  {
    id:"kindle", name:"The wick and the wildflower", subject:"Order of operations", page:"calling-functions", par:6,
    task:"Light both pink buds, clear the gap and finish at the arch. Every flower has to be lit before you go under.",
    tip:"`light()` opens the bud under Wick’s paws. `hop()` clears exactly one tile of water and lands on the tile after it.",
    starter:"step(2)\nlight()\n# There’s water ahead.\n",
    hints:["Say where Wick is after every line.","A hop covers two tiles, the wet one and the dry one behind it.","Hop from the first bud. One step takes you to the second, and one more to the arch."],
    fields:maps(">.*~.*H"),
  },
  {
    id:"elbow", name:"The mossy elbow", subject:"Four of the same", page:"function-patterns", par:6,
    task:"The bank bends the same way four times over, with a bud on every elbow. Get to the bottom without writing the bend out four times.",
    tip:"Work out one elbow, from facing east at the top to facing east on the next bank. Give it a name with `def`, then call it.",
    starter:"def elbow():\n    step(2)\n    # Light, turn, drop down, turn back.\n\nelbow()\n",
    hints:["What has to be true at the end of an elbow so the next one can start?", "Wick must leave the elbow facing the way he came in.", "Step two, light, right, step one, left. Do that four times, and then there’s one last step."],
    fields:maps(">.*~~~~~~~/~~..*~~~~~/~~~~..*~~~/~~~~~~..*~/~~~~~~~~.H"),
  },
  {
    id:"duskbuds", name:"Twin embers", subject:"Choosing a function", page:"conditional-expressions", par:7,
    task:"Two islands, and one is the other’s reflection. Write one program that lights the buds on both.",
    tip:"A function is a value. `turn = left` keeps it for later, and `turn()` calls it. `can_step(\"left\")` tells you if there’s dry land on that side.",
    starter:"step(4)\nlight()\n# Which way does this island bend?\n",
    hints:["Only the turns differ. Every walk is the same length on both islands.","At the first bud exactly one side is dry. Ask before you turn.","Keep two names. One holds the first turn, and the other holds its opposite for the second bud."],
    fields:maps("~~~~*..H/~~##.~~~/~~~~.~~~/>...*~~~",">...*~~~/~~~~.~~~/~~##.~~~/~~~~*..H"),
  },
  {
    id:"return", name:"The root keeper", subject:"There and back", page:"calling-functions", par:8,
    task:"Roots run north off the path, with a bud at the end of each. They’re never the same length twice. Light every one and carry on to the arch.",
    tip:"Count your steps on the way out and you’ll know how many take you home. Two turns the same way face Wick back the way he came.",
    starter:"def root():\n    left()\n    # Out, light, back, face east.\n\nwhile here() != \"arch\":\n    step()\n",
    hints:["The moss carries on south of the path. Walking back until you’re blocked goes too far.", "Count inside a loop that runs while the way is clear. Then `step(count)` brings Wick back.", "After the walk back he faces south. One more left points him east again. Call `root()` only where `can_step(\"left\")` is true."],
    fields:maps("~~~~~*~~/~~~*~.~~/~*~.~.~~/>......H/~.~.~.~~","~*~~~~~~/~.~~~*~~/~.~*~.~~/>......H/~.~.~.~~"),
  },
  {
    id:"bridge", name:"The length of a river", subject:"A loop inside a loop", page:"while", par:3,
    task:"The river coils in on itself, with a bud on every corner. No two coils are the same length. Follow it in to the arch.",
    tip:"`can_step()` is true while there’s dry land ahead. One loop can walk a bank. Another can decide whether there’s a bank left to walk.",
    starter:"while can_step():\n    step()\nlight()\n# That’s one bank.\n",
    hints:["Every bank ends the same way. What do you do at the corner?", "Put the walking loop inside a second loop that runs until Wick is under the arch.", "At the end of a bank, light the bud if there is one and turn right. The outer test is `here() != \"arch\"`."],
    fields:maps(">...*/~~~~./*.H~./.~~~./*...*",">.....*/~~~~~~./*...*~./.~~~.~./.~H.*~./.~~~~~./*.....*",">.......*/~~~~~~~~./*.....H~./.~~~~~~~./*.......*"),
  },
  {
    id:"hops", name:"Skip like a stone", subject:"A verse that repeats", page:"clock-arithmetic", par:5,
    task:"The ribbon is one verse of the ferryman’s song. Sing it over and over until Wick is under the arch. The last verse may stop halfway through.",
    tip:"F is a step and J is a hop. L and R turn. A star lights a bud. `song[n % len(song)]` goes back to the first letter when it runs out.",
    starter:"song = ribbon()\nn = 0\nwhile here() != \"arch\":\n    note = song[n % len(song)]\n    print(note)\n    n += 1\n    break  # Take this out once Wick moves.\n",
    hints:["Going through the ribbon once gets you one verse along.", "Check for the arch after every note, not after every verse.", "Handle one note, add one to `n`, and let the while test look for the arch."],
    fields:marks([">.~.~~~~~~/~~~*.~.~~~/~~~~~~*.~H","FJRF*L"],["~~~~.~H/~~~~.~~/~~.~*~~/~~.~~~~/>~*~~~~","J*LFFR"],["~~~~*H/~~~~~~/~~**.~/~~~~~~/>*.~~~","F*FLJR*"],[">.*/~~H","FF*RFLFFF"]),
  },
  {
    id:"lanes", name:"The open sluice", subject:"Nested ranges", page:"nested-loops", par:7,
    task:"Walk the paddy the way an ox ploughs it, along one row and back along the next. The ribbon gives the rows and the columns. Light every bud. The arch is where the ploughing ends.",
    tip:"Moss grows past the edge of the paddy, so Wick can’t feel where a row ends. Count with `range`. Row 0 goes east, row 1 goes west.",
    starter:"size = [int(n) for n in ribbon().split()]\nrows, cols = size\nfor row in range(rows):\n    print(\"row\", row)\n",
    hints:["A row of six tiles takes five steps.", "The turn at the end of a row depends on whether its number is odd or even.", "Turn, step down one, then turn the same way again. Don’t do it after the last row. Look for a bud after every single step."],
    fields:marks([">.*..*./*....../..*.*H./.......","3 6"],[">..*..~/...*..~/*.....~/H..*..~/.......","4 5"],["......../>.*...*./H...*..*/........","2 8"],[">*..~/*...~/..*.~/.*..~/..H.~/....~","5 3"]),
  },
  {
    id:"zigzag", name:"Stairs of spray", subject:"The three parts of a range", page:"range", par:5,
    task:"Climb the stairs and light every corner. The ribbon holds three numbers for `range`. They give you the width of each tread, from the bottom up. Every riser is one tile.",
    tip:"`range(4, 0, -1)` counts 4, 3, 2, 1. The third number is the stride and it can be negative. The second number is never reached.",
    starter:"nums = [int(n) for n in ribbon().split()]\nstart, stop, stride = nums\nprint(list(range(start, stop, stride)))\n",
    hints:["Print the range for each ribbon and find those numbers on the board.", "The loop variable is the width of the tread, so `step` can use it.", "Walk the tread, light, turn left, climb one, turn right. Finish every stair facing east."],
    fields:marks(["~~~~~~~~~~H/~~~~~~....*/~~~...*~~~~/~..*~~~~~~~/>*~~~~~~~~~","1 5 1"],["~~~~~~~~~~H/~~~~~~~~~.*/~~~~~~~..*~/~~~~...*~~~/>...*~~~~~~","4 0 -1"],["~~~~~~~~~H/~~~~.....*/~...*~~~~~/>*~~~~~~~~","1 6 2"],["~~~~~~~H/~~~~~..*/>....*~~","5 0 -3"]),
  },
  {
    id:"shore", name:"The ferryman’s rule", subject:"Retracing with a list", page:"list-methods", par:8,
    task:"The gate beside Wick is locked, and the key is at the far end of the stones. Fetch it, come back by the same steps, open the gate and light the flower on the way home.",
    tip:"Keep every move in a list as you make it. `reversed(trail)` gives them back from last to first. Walking onto a key picks it up.",
    starter:"trail = []\nwhile can_step() or ahead() == \"water\":\n    move = hop if ahead() == \"water\" else step\n    move()\n    # Remember it.\n",
    hints:["A step undoes a step and a hop undoes a hop, once Wick has turned round.", "The gate is on a different side from island to island. Look when you get back.", "Come back, face the gate and walk until you’re blocked. Light, turn left and walk until you’re blocked again."],
    fields:maps(">..~.~.k/D~~~~~~~/.~~~~~~~/*.H~~~~~","H..*~~~~~~/~~~.~~~~~~/~~~D~~~~~~/~~~>~..~.k",">~.~.~.~..k/D~~~~~~~~~~/*....H~~~~~"),
  },
  {
    id:"orchard", name:"The hidden crop", subject:"Keeping what grew", page:"comprehension-filters", par:3,
    task:"Gran wrote down every spot where she planted a seed. Some of them never came up. Light the ones that did, then go to the last place on her list, which is always the arch.",
    tip:"Each spot is a column and a row, such as `4,1`. `peek(4, 1)` reads that tile from where you stand. `position()` and `heading()` tell you where Wick is.",
    starter:"spots = [s.split(\",\") for s in ribbon().split()]\nspots = [[int(x), int(z)] for x, z in spots]\ngrown = [s for s in spots if True]\nprint(grown)\n",
    hints:["Decide which spots are worth a visit before Wick moves at all.", "Write a function that takes Wick to any column and row. Turn until `heading()` is right, then step the difference.", "Keep a spot if `peek` calls it a bud. Go east or west first, then north or south. The arch comes last."],
    fields:marks(["..*...../>......*/...*..../.....H..","2,0 4,1 7,1 3,2 1,3 5,3"],["H.....*../....v..../.*......./.......*.","6,0 2,1 1,2 5,2 7,3 0,0"],["*...*/..^../..H..","0,0 2,0 4,0 2,2"]),
  },
  {
    id:"shallows", name:"No two fords alike", subject:"Looking two tiles ahead", page:"else-elif", par:6,
    task:"The arch is always east. Step where it’s dry and hop where the landing’s dry. Where the water’s too wide, move across to the next line of stones.",
    tip:"`x, z = position()` gives Wick’s column and row. East is one column more, so a hop from here lands on `peek(x + 2, z)`.",
    starter:"while here() != \"arch\":\n    x, z = position()\n    if can_step():\n        step()\n    else:\n        print(ahead(), peek(x + 2, z))\n        break\n",
    hints:["Water ahead doesn’t always mean hop. What’s behind it?", "There are three cases, and the order matters. Step, then hop, then move across.", "To move across, turn to the dry side, step, and turn back. Wick faces east again and the loop carries on."],
    fields:maps("~~..~.~~~~~/>..~~..~..H","~~~~~~..~.H/~~.~...~~~~/>..~~~~~~~~",">.~.~~~~~~~/~~~..~.~~~~/~~~~~~..~.H",">~..H"),
  },
  {
    id:"windrose", name:"Brass arrows", subject:"Signs that swap", page:"flags", par:6,
    task:"Turn where the brass signs tell you to, and light the buds on the way. Mind the brass. Every flower you light swaps left and right on all the signs still to come.",
    tip:"A sign reads `\"left\"` or `\"right\"` when you stand on it. Keep one True or False value for whether the signs are swapped just now.",
    starter:"swapped = False\nwhile here() != \"arch\":\n    step()\n    mark = here()\n    # Bud, left or right?\n",
    hints:["Two flowers put the signs back the way they were.", "`swapped = not swapped` turns the switch over. Do it each time you light one.", "Work out whether this sign means left: `(mark == \"left\") != swapped`. Then turn once. There’s a gap or two to hop, so look ahead before you move."],
    fields:maps(">.R~~~~/~~*~~~H/~~.~~~./~~R..*L","~>*L/~~~./~~~~/~~~./~~~*/H..R","L.H~/*~~~/R~.L/~~~*/>.*R","~~~H/~~~./~~~~/~~~./~R*R/~.~~/~.~~/>L~~"),
  },
  {
    id:"lock", name:"The locksmith’s pocket", subject:"Checking both sides", page:"logic", par:9,
    task:"Little pockets open off the road, one tile deep. Some have keys in them and some have buds. Fetch what’s worth fetching, and get Wick through every gate.",
    tip:"Walking onto a key picks it up, and each gate keeps one. `ahead(\"left\")` and `ahead(\"right\")` look into the pockets without turning.",
    starter:"def fetch(turn):\n    turn()\n    step()\n    # Light it if it’s a bud, then back out.\n\nwhile here() != \"arch\":\n    step()\n",
    hints:["Look both ways on every tile, before you take the next one.", "Going in and coming out leaves Wick facing the wrong way. The same turn that took him in will put him straight.", "Pass the turn itself to your function, as in `fetch(left)`. Call it when that side holds a key or a bud. Light any bud on the road as well."],
    fields:maps("~k~~~k*~~~/>..D*..D.H/~*~~~~~~~~","~~k~~*~~~~/>..D..D*.H/~k~~~~~*~~","~~k~~~/>.*DDH/~~k~~~"),
  },
  {
    id:"sun", name:"The sun keeper", subject:"A rule with a memory", page:"sets", par:5,
    task:"One program for every island, with signs, buds, gaps, keys and gates. The road crosses itself. Each sign swings round after Wick walks over it, so the second time it means the opposite of what it says.",
    tip:"A sign still reads the same after it swings. You have to remember which ones he’s crossed. `position()` gives you something you can keep in a set.",
    starter:"swung = set()\nwhile here() != \"arch\":\n    if ahead() == \"water\":\n        hop()\n    else:\n        step()\n    # Read the landing.\n",
    hints:["One True or False isn’t enough here. Every sign has its own.", "On a sign, ask whether `position()` is already in the set. Then put it in.", "A sign means left when exactly one thing is true: it says left, or he’s crossed it before. `(mark == \"left\") != (position() in swung)` asks just that."],
    fields:maps("~~~R~R~~~/~~~.~*~~~/>.*L..kDH/~~~~~.~~~/~~~R.R~~~","~~L.~.L~~~~/~~.~~~.~~~~/>.R*.~.~*.H/~~~~~~*~~~~/~~L~..L~~~~",">~*R~~/~~~k~~/~~~LDH"),
  },
  {
    id:"paths", name:"A fogbound post", subject:"What a function gives back", page:"return", par:8,
    task:"Banks lead off the post into the fog. Walk each one, light the bud at the far end and come back to the post. One of them has the arch. Don’t go home until the others are lit.",
    tip:"A function can walk out, do its work, come back and `return` what it found. The post has four sides and Wick can only see one tile into the fog.",
    starter:"def visit():\n    steps = 0\n    while can_step():\n        step()\n        steps += 1\n    # What did he find? Bring him back.\n\nvisit()\n",
    hints:["Finish every visit on the post, facing the way you set out.", "Work out what’s at the far end before you turn round, and return it at the very end of the function.", "Try all four sides, turning right between them. Keep the number of the side with the arch. Turn that many times, then walk."],
    fields:maps("~~*~~~~/~~.~~~~/*.>...H/~~.~~~~","~~~*~~~/~~~.~~~/H..v..*/~~~.~~~/~~~.~~~/~~~*~~~","~~~~H~~~/~~~~.~~~/~~~~.~~~/*...^..*","~*~~~~/~.~~~~/~<...*/~.~~~~/~.~~~~/~H~~~~"),
  },
  {
    id:"thread", name:"A ribbon in the reeds", subject:"Counting on a ribbon", page:"walking-strings", par:4,
    task:"F walks forward, L and R turn, and a star lights the flower. A number in front of a letter means do it that many times. No number means once.",
    tip:"The ribbon comes one character at a time, so `10F` arrives as `1`, then `0`, then `F`. Collect the digits until a letter turns up.",
    starter:"digits = \"\"\nfor c in ribbon():\n    if c.isdigit():\n        digits += c\n    else:\n        print(digits, c)\n",
    hints:["What’s in `digits` when a letter has no number in front of it?", "`int(digits or 1)` gives you 1 when there’s nothing there.", "Do the letter’s action that many times. Then empty `digits`, ready for the next one."],
    fields:marks([">..*~~~~/~~~.~~~~/~~~*...H","3F*R2F*L4F"],["~~~~~~~~~~H/~~~~~~~~~~./>.........*","10F*L2F"],["~~~H/~~~./*.../.~~~/>~~~","L2F*R3FL2F"],[">.*~~~~/~~.~~~~/~~.~~~H/~~....*","2F*R3FL4F*LF"]),
  },
  {
    id:"distances", name:"The ferryman’s shorthand", subject:"Reading a spoiled list", page:"try-except", par:5,
    task:"Each entry is a turn and a distance. `R3` means turn right and walk three. `F` goes straight on. The rain has got at some of them. Leave the spoiled ones out. Light any bud you stop on.",
    tip:"Split on the commas and strip the spaces. `int(\"?\")` raises a ValueError, and you can catch it.",
    starter:"for entry in ribbon().split(\",\"):\n    entry = entry.strip()\n    print(entry[0], entry[1:])\n",
    hints:["If the number is spoiled, the turn is spoiled too.", "Read the distance first. Turn only once you know it’s good.", "Put `int(entry[1:])` in a try, and `continue` in the except. After that comes the turn, then the walk, then the bud."],
    fields:marks([">..*~~~~/~~~.~~~~/~~~*...H","F3, R2, L?, L4"],[">.*/~~./~~./*.*/H~~","F2, smudge, R3, R2, L1"],[">~~H/.~~./*..*","R2, L, L3, 5, L2"]),
  },
  {
    id:"verbs", name:"Knots for commands", subject:"Words made of words", page:"dict-loops", par:2,
    task:"Walk for paw, hop for fish, turn left for fern, right for sun, and light for star. Someone’s been tying new knots as well. `skip:paw fish` says what skip means. The last part of the ribbon is the message.",
    tip:"Semicolons separate the parts. One dictionary can hold the five actions. Another can hold each new word with the list of words it stands for. `split(\";\")` leaves the space after each semicolon, so strip it.",
    starter:"acts = {\"paw\": step, \"fish\": hop,\n        \"fern\": left, \"sun\": right,\n        \"star\": light}\nknots = {}\nparts = ribbon().split(\";\")\nprint(parts)\n",
    hints:["Every part except the last one adds a word. Some ribbons don’t add any.", "A new knot can use an older knot. What do you do with a word that isn’t one of the five?", "Write `do(word)`. If the word is in `acts`, call its action. If it isn’t, call `do` on each word it stands for."],
    fields:marks([">.~*.~*/~~~~~~./~~~~~~H","skip:paw fish star; skip skip sun paw paw"],[">.*/~~./H.*","trot:paw paw; bend:trot star sun; bend bend trot"],["~H/>*","paw star fern paw"],["~~~*~..H/~~~.~~~~/~~~~~~~~/>~..~~~~","hop:fish paw; hook:fern hop star; hop hook sun hop paw"]),
  },
  {
    id:"moon", name:"The moon keeper", subject:"Knots inside knots", page:"recursion-data", par:5,
    task:"F walks, J hops, L and R turn. A number repeats the next letter, or everything in the brackets after it. Brackets can sit inside brackets. Light every bud Wick lands on.",
    tip:"`2(F3J)` is F, J, J, J, and then the same again. Work out the whole message as plain letters first, and let Wick walk it afterwards.",
    starter:"text = ribbon()\n\ndef read(i):\n    \"\"\"Read from i to the closing bracket.\n    Return the letters and where you stopped.\"\"\"\n    letters = \"\"\n    return letters, i\n\nprint(read(0))\n",
    hints:["What’s inside a pair of brackets is a small ribbon of its own.", "At an opening bracket, call `read` on the next place along. It should hand back the letters and the place where it stopped.", "Keep a count that starts at 1. A digit changes it. A letter or a bracketed part gets added that many times, and then the count goes back to 1."],
    fields:marks([">*.~~~~~/~~..*~~~/~~~~*..~/~~~~~~*H","3(2FRFL)F"],["~~~~~~*H/~~~~~~.~/~~~*~..~/~~~.~~~~/>~.*~~~~","2(JFL2FR)F"],[">~*/~~~/~~./~~~/H~*","2(2(JR)L)"],["~~~~>*/~~~~~./H~~~~./.~~.*./*..*~~","2(2(FR2F)L)"]),
  },
  {
    id:"nose", name:"Wick knows the way", subject:"Following his nose", page:"nested-data", par:4,
    task:"No signs and no ribbon. From every tile there’s one way on, ahead or to a side. It may be a step, or it may be a hop. Follow it to the arch and light every bud.",
    tip:"A compass helps: `[(0, -1), (1, 0), (0, 1), (-1, 0)]` is one tile north, east, south and west. Go one place along the list and you’ve turned right.",
    starter:"compass = [(0, -1), (1, 0),\n           (0, 1), (-1, 0)]\nnames = [\"north\", \"east\",\n         \"south\", \"west\"]\nx, z = position()\nface = names.index(heading())\nprint(x, z, compass[face])\n",
    hints:["`can_step` can’t see over water. `peek` can.", "For ahead, left and right, look one tile along. If that’s water, look one further.", "The tile behind you is always dry, so leave it out. Turn to the side that works. Step if the first tile’s dry and hop if only the second is."],
    fields:maps(">.~.*~~~~/~~~~~~~~~/~~~~.~~~~/~~~~.~~~~/~~~~~~..H/~~~~.~~~~/~~~~..*~~","~~~~*~..~~/~~~~.~~.~~/~~~~.~~*../~~~~~~~~~./H.~..~~~~~/~~~~~~>.~*","~~~~*.~*/~~~~.~~./~~~~~~~./~~~~.~~./>.~.*~~H","~~~~*.~..*/...~.~~~~~/.~~~~~~~~./~~~~~~~~~~/.~~~~~~~~./.~~~~~~~>./....H~~~~~"),
  },
  {
    id:"bearings", name:"Names of the wind", subject:"A diary read backwards", page:"indexing", par:3,
    task:"The ribbon is a diary of how Wick got here from the arch, one compass letter for each step. Take him home by the same path. Light every bud.",
    tip:"The diary runs from the arch to here, so its last letter is the step he took most recently. `heading()[0].upper()` gives you a letter to compare.",
    starter:"diary = ribbon()\nprint(diary[-1], heading())\n",
    hints:["If his last step was north, the first step home is south.", "Go through the diary backwards. A small dictionary can hold the opposite of each letter.", "For each letter, turn until the heading matches its opposite. Then step, and check for a bud."],
    fields:marks(["~~.*.~/~~.~.~/<.*~*H","WNNWWSSWW"],["*.^~/.~~~/.~.H/.*.~","WSWWNNNEE"],["~~.../~~*~./H..~*/~~~~>","EENNEESSS"],["~~H~/v~.*/.~~./.*..","SESSWWWNN"]),
  },
  {
    id:"forks", name:"Leave a stone", subject:"Undoing a walk", page:"list-methods", par:10,
    task:"Crooked little paths lead off the bank, and there’s a bud at the end of each. They bend, but they never fork. Light them all. The bank itself runs east to the arch.",
    tip:"Keep the moves in a list, like a trail of stones. To undo them, turn Wick round, take them back from the end, and swap every left for a right.",
    starter:"def explore(turn):\n    \"\"\"Go in, light the bud and come back.\n    Leave Wick facing east on the bank.\"\"\"\n    stones = []\n\nwhile can_step():\n    step()\n    # Look both ways.\n",
    hints:["Follow a path the way you’d follow any corridor. Step if you can, and turn if you can’t.", "`stones.pop()` gives you the latest move. A step undoes a step. The opposite turn undoes a turn.", "When the list is empty Wick’s on the bank with his back to the path. The turn that took him in will face him east."],
    fields:maps("~~..*~~~~~/~~.~~~~*.~/~~.~~~~~.~/>........H/~~~~~.~~~~/~~~~~.~~~~/~~~~*.~~~~","~~~~*~~~~~/~~~..~~~~~/~~~.~~~*~~/>........H/~~~.~~~~~~/~*..~~~~~~",">.......H/~~.~~.~~~/~~.~~..*~/~~*~~~~~~"),
  },
  {
    id:"maze", name:"Rooms without walls", subject:"Search before you walk", page:"map-search", par:3,
    task:"Find the arch in each maze. There are no flowers this time. The rooms open into one another, so keeping a paw on the wall takes Wick round and round for ever.",
    tip:"Plan it before he moves. `peek(x, z)` reads any tile from here. Spread out from the start one ring at a time, and write down where each tile was reached from.",
    starter:"start = position()\ncame_from = {start: None}\nwaiting = [start]\nfor x, z in waiting:\n    print(peek(x + 1, z), peek(x, z - 1))\n    # Two more sides. Which are new and dry?\n",
    hints:["You may add to a list while a for loop is still walking along it.", "Add a spot only if it’s dry and isn’t in `came_from` yet. Store the tile you came from.", "From the arch, follow `came_from` back to the start and reverse it. Then turn Wick towards each tile in turn and step."],
    fields:maps(".#.#..../#....~../#..#H..#/...~~.../#..#..#./.#.#.~.#/~....#../>...#..#",">..#.....#/.....~~.../...#~..#../#..#.#..../#...~...../~#~#..H..#/#..~.....#","......#../>.##....#/.##.###../#..#...../#.~##.H.#/#...~...."),
  },
  {
    id:"crown", name:"The keeper wakes", subject:"Search with a locked door", page:"recursion-data", par:5,
    task:"Light every flower on Switchback’s crown, then find the arch. The branches run in rings now. Somewhere there’s a gate, and somewhere there’s the key.",
    tip:"Ask one small question again and again: what’s the way from here to something I want? Do the asking with `peek`, before Wick moves. A gate only counts as dry land while you’re holding a key. Treat `water`, `rock` and `edge` as closed.",
    starter:"def way(x, z, wanted, seen):\n    \"\"\"Return the tiles from here to a wanted one,\n    or None if there’s no way to it.\"\"\"\n    if peek(x, z) in wanted:\n        return [(x, z)]\n    # Mark this tile. Ask each neighbour.\n\nx, z = position()\nprint(way(x, z, [\"bud\"], set()))\n",
    hints:["Rings mean a search can come back to where it started. Keep a set of every tile it has looked at.", "If a neighbour’s answer isn’t None, the way from here is this tile followed by that answer.", "While `remaining()` isn’t 0, go to any bud or key you can reach. Put `held = []` at the top of your program. Before each step, if `ahead()` is `\"key\"`, append it to `held`. Once Wick stands there the key is gone, so `here()` is too late. What should happen to `held` at a gate? When the flowers are lit, look for the arch."],
    fields:maps(">..~*~~H~/~.~~.~~.~/~....D..~/~.~.~~~*~/~..k~~~~~","~*...~~~~~~/~.~~.~~*~~~/H....v..D.*/~~.~~~~.~~~/~~*.k~~.~~~","*.....*~~~/.~~.~~.~~~/...>...~~~/.~~.~~.~~~/*..k..*D.H"),
  },
];

export const PER_REGION = 5;
export const regionOf = (index: number) => REGIONS[Math.floor(index / PER_REGION)];
export const gateAt = (region: number) => (region + 1) * PER_REGION - 1;
export const isGate = (index: number) => index % PER_REGION === PER_REGION - 1;
export function available(index: number, solved: string[]) {
  if (index < 0 || index >= PATHS.length) return false;
  if (solved.includes(PATHS[index].id)) return true;
  const first = index - index % PER_REGION;
  if (first && !solved.includes(PATHS[first-1].id)) return false;
  if (index && !solved.includes("paws")) return false;
  return !isGate(index) || PATHS.slice(first,index).filter(p => solved.includes(p.id)).length >= 3;
}
