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
  { id:"grove", name:"The Matchbox", crest:"Root", subject:"Calls & sequence", color:"#226a51",
    introduction:"A fox stole the last light in my orchard. I followed his muddy little feet here. See those buds? Each one used to hold a whole summer evening.",
    restored:"A green shoot. I’d almost forgotten how loud a seed can be when it splits. Behind us, a path of warm little prints leads back to the valley." },
  { id:"water", name:"Three or Seven", crest:"River", subject:"Loops & patterns", color:"#28607a",
    introduction:"The ford is all wrong. Some days it’s three stones across, some days seven. The old ferryman wrote one set of directions for every crossing.",
    restored:"The ford remembers its banks. Under the water, something very large turned over in its sleep. I think Wick knows what it is." },
  { id:"amber", name:"The Long Shortcut", crest:"Sun", subject:"Decisions & state", color:"#944323",
    introduction:"The orchard keepers put up brass signs for a traveller who came down from the mountain only once a year. His antlers blotted out the sun.",
    restored:"My grandmother called him Switchback. Birds built whole villages in his crown. They say he could carry an orchard through a hundred winters." },
  { id:"dusk", name:"Loose Ends", crest:"Moon", subject:"Functions & data", color:"#574277",
    introduction:"A ribbon at the gate! Gran used these to send directions into the fog. Someone’s been tying fresh ones, though. Look at that knot. It’s made by teeth.",
    restored:"Wick is no thief. He’s been bringing our lights here, one by one, to wake the last grove keeper. We’ve carried half his load for him." },
  { id:"stars", name:"Antler Row", crest:"Star", subject:"Memory & search", color:"#20536b",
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
    id: "paws", name: "A pair of pawprints", subject: "Calling a function", page:"functions", par:1,
    task:"Take Wick to the golden arch. His nose and the white arrow point the way.",
    tip:"Python reads down the page. Each `step()` walks one tile. A number in the parentheses repeats it, so `step(3)` walks three tiles. Try editing the number or adding a line.",
    starter:"step()\n# Keep going from here.\n",
    hints:["Count the tiles after Wick, including the arch.", "A function can be called again. Two calls belong on two lines.", "The first step is written. How many more does Wick need?"],
    fields:maps(">.H"),
  },
  {
    id:"kindle", name:"The wick and the wildflower", subject:"Order of operations", page:"calling-functions", par:3,
    task:"Light the closed pink bud, then finish at the arch. Every island needs all its flowers lit.",
    tip:"Use `light()` while standing on a bud. Its petals open and glow gold. Wick stays where he is until the next step.",
    starter:"step(2)\n# Wick pauses here.\n",
    hints:["Watch where the first call leaves Wick.","Calling a function needs parentheses even if it takes no arguments.","Place the light call between the two walks. Count the last stretch separately."],
    fields:maps(">.*..H"),
  },
  {
    id:"elbow", name:"The mossy elbow", subject:"Relative direction", page:"functions", par:4,
    task:"Round the corner, light the bud and reach the arch. Keep Wick’s feet dry.",
    tip:"`left()` and `right()` turn a quarter circle in place. They mean Wick’s left and right. If he faces north, his right is east. The board’s far edge is north.",
    starter:"# Turn at the bend, not before it.\n",
    hints:["Put a finger on the starting tile and point it the way Wick faces.", "A turn changes where the next step goes, without changing the current tile.", "The bend is on the bud. From east, which turn points down the map?"],
    fields:maps(">*~/~.~/~H~"),
  },
  {
    id:"duskbuds", name:"Twin embers", subject:"Planning a route", page:"variables", par:7,
    task:"Visit both flowers in order along the winding bank. Pass the boulder on dry ground.",
    tip:"Plan in stretches. You can name a length, for example `pace = 4`, then use `step(pace)` wherever that length returns.",
    starter:"# Sketch the turns in comments first.\n",
    hints:["The second bud is north of the first.","Wick starts facing east. Turn left to go north, then right to go east again.","The first two stretches have the same length. The last is a single step."],
    fields:maps("~~*H/~#.~/>.*~"),
  },
  {
    id:"return", name:"The root keeper", subject:"Turning around", page:"calling-functions", par:5,
    task:"Visit the flower behind Wick before you go home. The arch can wait.",
    tip:"Wick has no reverse gear. Turn twice in the same direction to face the way you came. A lit flower can be crossed again.",
    starter:"# First find the bud behind you.\n",
    hints:["Which way is Wick’s nose pointing at the start?","Two quarter turns make a half turn. Wick stays on his tile.","After lighting the bud, face east again and count all the tiles to the arch."],
    fields:maps("*.>.H"),
  },
  {
    id:"bridge", name:"The length of a river", subject:"A while loop", page:"while", par:1,
    task:"Use the same program to reach the arch on every crossing. Change layouts using the numbered tabs.",
    tip:"`can_step()` returns True over walkable ground. A loop repeats its indented lines while its test is true. Try `while can_step():` with one action indented four spaces below it.",
    starter:"# Keep going while there’s dry land ahead.\n",
    hints:["The crossings differ in length. What stays the same at the end?", "Python tests a while condition before every pass.", "Put a single forward step inside the loop. Don’t put the step after it."],
    fields:maps(">.H",">....H",">......H"),
  },
  {
    id:"hops", name:"Skip like a stone", subject:"Repeating a pattern", page:"for-loops", par:3,
    task:"Light all three buds. A ribbon above each board tells you how many gaps lie ahead as a string of dots.",
    tip:"`hop()` jumps exactly one tile of water. `for dot in ribbon():` runs its indented block once for every dot. Check what sits one step past each landing.",
    starter:"# Try one hop, then trace the pattern.\n",
    hints:["After each landing, what two things have to happen before the next hop?","A loop can hold several lines at the same indentation.","The final step onto the arch belongs inside the pattern. Hop, light, then walk one."],
    fields:marks([">~*.~*.~*H","..."], [">~*.~*H",".."], [">~*H","."]),
  },
  {
    id:"lanes", name:"The open sluice", subject:"Counted loops", page:"range", par:4,
    task:"Light alternating buds along the bank. Each ribbon is a number telling you how many buds are growing.",
    tip:"`int(ribbon())` turns a digit string into a number. `for i in range(4):` repeats four times. A loop ends when you stop indenting.",
    starter:"buds = int(ribbon())\n",
    hints:["Measure the gap from one bud to the next.", "You can use a variable for the end of range. Indent the repeated actions beneath the loop.", "Move two tiles and light each time through. How far is the arch from the last bud?"],
    fields:marks([">.*.*.*H","3"],[">.*H","1"],[">.*.*.*.*H","4"]),
  },
  {
    id:"zigzag", name:"Stairs of spray", subject:"Loop bodies", page:"range", par:5,
    task:"Climb the staircase, lighting each corner. The ribbons name the number of stairs. Wick must finish on the last landing.",
    tip:"Finish one stair facing the same way you started it. To leave a repeatable block, put the next line back against the left edge.",
    starter:"stairs = int(ribbon())\n# One stair ends facing east again.\n",
    hints:["Each stair has one step east, then one north.", "Keep the turns inside the repeated block. You can turn while on the arch.", "The bud lies between the eastward step and the northward one."],
    fields:marks(["~~H/~.*/>*~","2"],["~~~H/~~.*/~.*~/>*~~","3"],["~~~~H/~~~.*/~~.*~/~.*~~/>*~~~","4"]),
  },
  {
    id:"shore", name:"The ferryman’s rule", subject:"Loop until blocked", page:"while", par:5,
    task:"Travel east to the flower, turn south and make for the arch. The river changes length in both directions.",
    tip:"You can put one loop after another. When a condition becomes false, Python runs the next unindented instruction.",
    starter:"# Two stretches. One flower at the corner.\n",
    hints:["Why does each stretch stop by itself?", "A while loop can have a different length on each visit.","Walk until blocked. Then light, turn and repeat the walk in the new direction."],
    fields:maps(">..*/~~~./~~~H",">*/~./~./~H",">....*/~~~~~H"),
  },
  {
    id:"orchard", name:"The hidden crop", subject:"An if inside a loop", page:"if", par:2,
    task:"Light every bud. Their positions change each time. Finish at the end of the row.",
    tip:"`here()` names the tile under Wick. Test equality with two equals signs. Try `if here() == \"bud\":` and indent the action again. Always keep moving, even across bare tiles.",
    starter:"while can_step():\n    step()\n    # What is under Wick’s paws now?\n",
    hints:["Which part happens every time? Which depends on the ground?", "In a loop, an if block goes one level deeper. Use four more spaces for its action.", "Only call light when the value returned by here is the word bud."],
    fields:maps(">.*.**H",">*...*..H",">.H",">***H"),
  },
  {
    id:"shallows", name:"No two fords alike", subject:"Choosing an action", page:"else-elif", par:3,
    task:"Reach the arch by stepping or hopping as the river requires. Don’t walk into water.",
    tip:"`ahead()` names the next tile. The arch is always the end, so `while here() != \"arch\":` is a useful test. An `else:` at the same indentation as `if` covers the other case.",
    starter:"# Travel until you’re standing on the arch.\n",
    hints:["Some walkable paths have no water at all.", "Looking ahead does not move Wick. Take exactly one action in each branch.", "If the tile ahead is water, hop. Otherwise take a normal step."],
    fields:maps(">.~..~H",">~.~.H",">...H",">~H"),
  },
  {
    id:"windrose", name:"Brass arrows", subject:"Branching", page:"else-elif", par:4,
    task:"Turn where the coloured signs tell you to. Light pink buds on the way. Stop at the arch.",
    tip:"The signs read `\"left\"` and `\"right\"` when you stand on them. Use `if`, `elif` and `elif` to choose one response to each tile. Turn only once before moving on.",
    starter:"while here() != \"arch\":\n    step()\n    mark = here()\n",
    hints:["A sign names a turn relative to Wick, just like the action.", "Store here() once after the step. Compare that name with each sign and the bud.", "The first branch could read if mark == \"left\": followed by an indented turn. Add the other two cases."],
    fields:maps(">.*R~~/~~~.~~/~~~L*H", "~~R*H/~~.~~/>.L~~", ">R~~/~*~~/~L*H"),
  },
  {
    id:"lock", name:"The locksmith’s pocket", subject:"Checking both sides", page:"logic", par:9,
    task:"Fetch the key from the short side path. Then go through the gate, light the flower and finish.",
    tip:"Step onto a key to pick it up. A gate uses one key when you enter. `ahead(\"left\")` and `ahead(\"right\")` look sideways. Turning around after the key lets you retrace your steps.",
    starter:"step()\n# Which side holds the key?\n",
    hints:["The gate is straight ahead at the junction. Don’t try it yet.", "On returning, the side of the last turn depends on the first choice. Store the answer to the side test.", "Two turns bring Wick back. If the key was left of the eastbound path, Wick faces south on return."],
    fields:maps("~k~~~/>.D*H/~~~~~", "~~~~~/>.D*H/~k~~~"),
  },
  {
    id:"sun", name:"The sun keeper", subject:"A general rule", page:"flags", par:6,
    task:"Get through every island with one program. React to arrows, buds and single gaps. Collect keys just by walking.",
    tip:"Decide how to move by looking ahead. Then read the tile where Wick actually landed. Try separate decisions for travelling and for handling a landing.",
    starter:"# 1. Move or hop\n# 2. Read the landing\n",
    hints:["A hop can land on something important, too.", "Look ahead for water before moving. Then check the current tile for a sign or bud.", "Use a loop that ends on the arch. Handle left, right and bud once each, after the step or hop."],
    fields:maps(">~*R~~/~~~k~~/~~~LDH", "~~R~*H/~~*~~~/>kL~~~", ">*~*kDH", ">R~~/~.~~/~~~~/~L*H"),
  },
  {
    id:"paths", name:"A fogbound post", subject:"Defining a function", page:"functions", par:3,
    task:"Visit each straight stretch, light the flower at the far end, then turn right. After three such turns, follow the last bank home.",
    tip:"A function gives several actions a name. Define one with `def stretch():` and indent its instructions. Call it later as `stretch()`. Only the first three stretches end in a bud.",
    starter:"# Give the walk a name here.\n\n# Use it on all four sides.\n",
    hints:["There are three flower corners and a fourth stretch with no flower.", "Define a function that walks while it can. At the bottom of each stretch, light and turn if there’s a bud.", "Call the helper inside a loop. The arch is on the last side, just before the gap."],
    fields:maps(">...*/~~~~./H~~~./.~~~./*...*", ">..*/~~~./H~~./*..*", ">.....*/~~~~~~./H~~~~~./.~~~~~./.~~~~~./*.....*"),
  },
  {
    id:"thread", name:"A ribbon in the reeds", subject:"Iterating a string", page:"walking-strings", par:4,
    task:"Read the ribbon one letter at a time. F walks forward, L and R turn, and a star lights the current flower.",
    tip:"Use `for letter in ribbon():`. A letter is a string, so put it in quotes in a comparison. Each symbol stands for one action.",
    starter:"for letter in ribbon():\n    # Read a letter. Choose an action.\n    print(letter)\n",
    hints:["Check the ribbon against the first map by hand.", "A chain of if and elif conditions can handle one symbol at a time.", "F means a single step. A star means the flower is already under Wick’s paws."],
    fields:marks([">.*~/~~.~/~~.H","FF*RFFLF"], ["~*H/>.~","FLFR*F"], [">*./~~H","F*FRF"]),
  },
  {
    id:"distances", name:"The ferryman’s shorthand", subject:"Parameters & parsing", page:"split-join", par:4,
    task:"The ribbon gives the length of each stretch, separated by spaces. Light a bud and turn right after every stretch except the last.",
    tip:"`ribbon().split()` makes a list of strings. Use `int(text)` for a step count. You can feed each length to a function such as `def cross(distance):`.",
    starter:"# Each number describes one straight stretch.\n",
    hints:["How can Wick tell that the last stretch has ended without counting the stretches?","Pass each converted number to step. The flower tells you whether to light and turn.", "Check here() after moving. The arch has no bud."],
    fields:marks([">..*/~~~./~~~H","3 2"], [">..*/~~~./H..*","3 2 3"],[">..H","3"], [">*/~./~./~H","1 3"]),
  },
  {
    id:"verbs", name:"Knots for commands", subject:"Dispatch with a dictionary", page:"dictionaries", par:2,
    task:"The ribbon is written in words. Walk for paw, hop for fish, turn left for fern, right for sun, and light for star.",
    tip:"A dictionary can hold functions. `acts = {\"wave\": left}` stores the function without calling it. `acts[\"wave\"]()` calls it. Split the ribbon into words.",
    starter:"# Put the five actions in a dictionary.\n",
    hints:["Keep the action for later instead of running it while creating the dictionary.", "Access the function by its word. Use parentheses on the result of looking it up.", "For each word in ribbon().split(), call the corresponding action."],
    fields:marks([">~*./~~~H","fish star paw sun paw"],["~*H/>.~","paw fern paw star sun paw"],[">~*~H","fish star fish"]),
  },
  {
    id:"moon", name:"The moon keeper", subject:"Reusable instructions", page:"calling-functions", par:5,
    task:"Follow the ribbon. A digit means walk that many tiles. L and R turn. J hops a gap. Light every bud you pass, even in the middle of a long walk.",
    tip:"Use a helper for a single landing so both kinds of movement share the same check. `symbol.isdigit()` says whether a character is a digit.",
    starter:"# Handle landings in one place.\n\n# Read the ribbon here.\n",
    hints:["Which flower would you miss if you looked only after a whole number of steps?", "Loop over the individual steps of a digit. After each step or hop, inspect the ground.", "Use one branch for each letter and a small range loop for a digit. Call your landing helper inside that loop."],
    fields:marks([">*.*/~~~./~~~*/~~~H","3R3"], ["~~*~H/~~.~~/>**~~","2L2RJ"],[">~*.*~*H","J2J1"], [">.~~/~*~~/~..H","1R2L2"]),
  },
  {
    id:"nose", name:"Wick knows the way", subject:"Path following", page:"logic", par:5,
    task:"Follow corridors without any signs. At a corner the path turns either left or right. Keep going to the arch and light every bud.",
    tip:"`can_step(\"left\")` and `can_step(\"right\")` test the next tile on that side without turning. No corridor branches here. Choose a turn only when forward is blocked.",
    starter:"# What if the way forward is blocked?\n",
    hints:["There’s only one way out besides the one you came in.", "Use a nested if. Look left and right when you can’t go forward.", "After choosing your direction, walk one step. Check for a bud before the next pass."],
    fields:maps(">...*/~~~~./H.*..", "~~..*/~~.~./>*.~H", ">*H", "~~H~~/~~.~~/>..##"),
  },
  {
    id:"bearings", name:"Names of the wind", subject:"Compass letters", page:"indexing", par:4,
    task:"Read a compass ribbon. Each letter N, E, S or W is one step in that direction. Wick may start facing any way. Light every bud.",
    tip:"`heading()` gives a full word such as `\"north\"`. Match the first letter in uppercase to the ribbon. Turn right until the heading matches the next letter.",
    starter:"# The top of the map is north.\n",
    hints:["The ribbon uses absolute directions. Turning is relative.", "The expression word[0].upper() extracts a capital initial.", "For each letter, turn in a while loop until the initials match. Then step and check the landing."],
    fields:marks(["<.*~/~~.~/~~.H","EESSE"], ["~.H/~*~/~v~","NNE"],["~.v/H*~","WSW"],["^*./~~H","EES"]),
  },
  {
    id:"forks", name:"Leave a stone", subject:"Reusing a turn", page:"calling-functions", par:7,
    task:"Light the bud in every side pocket and reach the arch on the eastern bank. Side pockets are one tile deep. Each crossing starts facing east.",
    tip:"Survey the left and right at each step. A pocket you already lit changes from `\"bud\"` to `\"lit\"`. Try a function that leaves Wick facing the same direction as before.",
    starter:"# Visit the north and south pockets before moving on.\n",
    hints:["Try a turn, one step out, light, and retrace. What direction do you face then?", "After turning around and stepping back, repeat the original turn to restore your heading.", "Write a helper that takes a turn function. Call it for each side where ahead(side) equals bud."],
    fields:maps("~*~*~~/>....H/~~**~~","~~*~~/>...H/~~*~~", "~~~~~*~/>.....H/~**~~~~"),
  },
  {
    id:"maze", name:"Rooms without walls", subject:"Following a wall", page:"while", par:8,
    task:"Find the arch in each branching maze. There are no flowers this time. Use the same rule in all three.",
    tip:"Try a wall follower. With these islands, always take an open right turn first. Otherwise keep straight if possible. If neither works, look left or turn around.",
    starter:"# Check the right side before each step.\n",
    hints:["Imagine keeping your right paw on the wall as you walk.", "At a dead end turn twice. Do not move into a wall between turns.", "Try right first. If you can’t move forward, turn left until you can. Step once and repeat until the arch."],
    fields:maps(">..#H/#.#../#...#/..#.#", "H#.../.#.#./...#./##.##/>...#", ">...H/.#.#~/..#~~"),
  },
  {
    id:"crown", name:"The keeper wakes", subject:"Backtracking", page:"recursion-data", par:8,
    task:"Light every flower in a branching forest and return to the arch. The islands have no cycles. The arch is always the first tile east of the start.",
    tip:"A function can explore a branch and come back facing the way it started. Walk to the arch first. Explore all other branches from there. Skip already visited positions using a set, or avoid the way back in a tree.",
    starter:"# Give each branch the same promise:\n# I will return to this tile, facing this way.\n",
    hints:["Stand in one place. Turn four times to examine the four neighbouring tiles. How can you remember where you have been?", "position() gives a pair you can add to a set. After a recursive visit, turn twice, step back and turn twice again.", "In your search, stop if already visited. Otherwise mark this position, light a bud if present, then explore all four directions, undoing each outward step."],
    fields:maps("~*~~~/>H..*/~.~#~/~*~~~", "~~*~~/~~.~~/>H..*/~.~#~/~..*~", "~*~*~~/~.~.~~/>H...*/~~~.~~/~~~*~~"),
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
