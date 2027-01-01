import type { LifeRune } from "../context.ts";

// The town projects: small things to mend or build, each opened by a finished building and
// written with the Python taught by then. Plain data; the Node content tests import it.
export interface Project extends LifeRune {
  /** The villager who asks (a person id), and their name. */
  giver: string;
  who: string;
  repair: boolean;
  /** The thing before it's done, named on its spot and the map. */
  before: string;
  /** Said by the giver when the player first looks at it, and once it is finished. */
  greeting: string;
  finished: string;
  /** What the player notices when they look at the finished thing. */
  look: string;
}
const r = String.raw;

// again(("guests = 20", "guests = 13"), ...) -> (variables, printed lines) of the program with
// other starting values, so typed-in answers fail (the same idea as cooking/runes.ts).
const AGAIN = r`def again(*swaps):
    changed = src
    for old, new in swaps:
        check(old in changed, "Keep the line " + old + " exactly as it was in the starter, so the rune can try your program with other values.")
        changed = changed.replace(old, new, 1)
    said = ", ".join(new for old, new in swaps)
    try:
        return rerun(changed)
    except Exception as e:
        check(False, "With " + said + ", your program crashes with " + type(e).__name__ + ": " + str(e) + ". Work from the variables, so it fits any starting values.")

`;

// From the forge on, every project is a function to write. Grade it on fresh inputs; the
// example underneath is the player's to change.
function functionRune(p: { signature: string; example: string; body: string; tests: string; mistakes: [string, string][] }) {
  const name = p.signature.split("(")[0];
  const program = (body: string) => `def ${p.signature}:\n${body}\n\n${p.example}\n`;
  return {
    starter: program("    pass"),
    solution: program(p.body),
    wrong: p.mistakes.map(([from, to]) => {
      if (!p.body.includes(from)) throw new Error(`Missing edit in ${name}: ${from}`);
      return program(p.body.replace(from, to));
    }),
    tests: r`from copy import deepcopy

fn = ns.get("${name}")
check(callable(fn), "Keep the function named ${name}, so the rune can call it.")

def try_it(want, clue, *args, after=None):
    fresh = deepcopy(args)
    call = "${name}(" + ", ".join(repr(v) for v in args) + ")"
    try:
        got = fn(*fresh)
    except Exception as e:
        check(False, call + " raised " + type(e).__name__ + ": " + str(e) + ". " + clue)
    check(want is None or got is not None, call + " gave back None. Use return to send the answer back to the caller.")
    check(type(got) == type(want) and got == want, call + " gave back " + repr(got)[:100] + ". " + clue)
    if after is None:
        check(fresh == args, call + " changed what it was given. Work on a copy and leave the original alone.")
    else:
        check(fresh[0] == after, call + " left " + repr(fresh[0])[:100] + " behind. " + clue)

${p.tests}`,
  };
}

export const PROJECTS: Project[] = [
  {
    id: "project-bench", requires: "tavern", giver: "innkeeper", who: "Bram", repair: true,
    before: "Broken bench",
    greeting: "That bench has been down on one knee since before I came, friend. Two good legs, one good plank, and nobody to do the measuring.",
    part: "The green bench", reward: "Somewhere to sit on the green, for you and everyone else.",
    title: "Measure Twice", topic: "turning text into numbers",
    cost: { wood: 6, stone: 0 },
    intro: [
      "Bram: I chalked the numbers on the plank myself. Trouble is, chalk's just writing. I read them out and my rune stone stuck them together. Fifteen and a hundred ninety-nine made fifteen thousand!",
      "Bram: Turn my chalk into proper numbers, friend. Then tell me how long the seat is, where the middle leg goes, and how many screws to bring.",
    ],
    codex: ["types", "math", "fstrings"],
    quiz: {
      code: r`print("4" + "2", int("4") + 2)`,
      question: "What does this program show?",
      options: ["6 6", "42 6", "42 42", "6 42"],
      answer: 1,
      why: "Between two strings, + joins them, so \"4\" + \"2\" is \"42\". int(\"4\") is the number 4, so the second sum really adds.",
    },
    task: [
      "`left_end` and `right_end` are chalk marks: they are text, so turn them into numbers before you do any maths.",
      "`length`: how far it is from the left mark to the right mark.",
      "`middle`: the whole-number mark halfway along the seat, measured on the same scale as the chalk marks. Drop any half.",
      "`screws`: enough for every slat.",
      "Print one line for Bram in the shape `<length> cm seat, middle leg at <middle>, <screws> screws`.",
    ],
    starter: r`left_end = "15"
right_end = "199"
slats = 4
screws_per_slat = 6

# length =
# middle =
# screws =

`,
    tests: AGAIN + r`for name in ["length", "middle", "screws"]:
    check(name in ns, "Make a variable called " + name + ".")
    check(type(ns[name]) == int, name + " should be a whole number, not " + repr(ns[name]) + ".")
check(ns["length"] == 184, "From mark 15 to mark 199 is 184 cm. Your length is " + str(ns["length"]) + ".")
check(ns["middle"] == 107, "The middle leg goes 92 cm along from the left mark, and the left mark is at 15, so it belongs at 107. You have " + str(ns["middle"]) + ".")
check(ns["screws"] == 24, "Four slats with six screws each need 24 screws. You have " + str(ns["screws"]) + ".")
expect_lines(["184 cm seat, middle leg at 107, 24 screws"])
v, l = again(('left_end = "15"', 'left_end = "8"'), ('right_end = "199"', 'right_end = "131"'), ("slats = 4", "slats = 3"), ("screws_per_slat = 6", "screws_per_slat = 5"))
check(l == ["123 cm seat, middle leg at 69, 15 screws"], "For chalk marks 8 and 131 with 3 slats of 5 screws, the line should be: 123 cm seat, middle leg at 69, 15 screws. Yours says: " + (l[0] if l else "nothing") + ".")`,
    hints: [
      "Text can't be subtracted. Turn both chalk marks into numbers first, then work with those.",
      "`int(\"30\")` gives the number 30. Half of a length only tells you how far to walk from the left end, so where do you start walking?",
      "`length = int(right_end) - int(left_end)`. The middle is the left mark as a number, plus `length // 2`.",
    ],
    solution: r`left_end = "15"
right_end = "199"
slats = 4
screws_per_slat = 6

start = int(left_end)
length = int(right_end) - start
middle = start + length // 2
screws = slats * screws_per_slat
print(f"{length} cm seat, middle leg at {middle}, {screws} screws")
`,
    wrong: [r`left_end = "15"
right_end = "199"
slats = 4
screws_per_slat = 6
length = right_end - left_end
middle = length // 2
screws = slats * screws_per_slat
print(f"{length} cm seat, middle leg at {middle}, {screws} screws")
`, r`left_end = "15"
right_end = "199"
slats = 4
screws_per_slat = 6
length = int(right_end) - int(left_end)
middle = length // 2
screws = slats * screws_per_slat
print(f"{length} cm seat, middle leg at {middle}, {screws} screws")
`, r`left_end = "15"
right_end = "199"
slats = 4
screws_per_slat = 6
length = int(right_end) - int(left_end)
middle = int(left_end) + length / 2
screws = slats * screws_per_slat
print(f"{length} cm seat, middle leg at {middle}, {screws} screws")
`, r`left_end = "15"
right_end = "199"
slats = 4
screws_per_slat = 6
length = 184
middle = 107
screws = 24
print("184 cm seat, middle leg at 107, 24 screws")
`],
    done: "The plank goes on straight, the third leg takes the weight, and the green has a bench again.",
    finished: "Ha! Not a wobble. Try it, friend, go on. That's what a village is, you know. Somewhere to sit down next to somebody.",
    look: "The slats are still warm from the sun.",
  },
  {
    id: "project-birds", requires: "mill", giver: "miller", who: "Daria", repair: false,
    before: "Plot for a bird table",
    greeting: "The birds knew when the wind was changing before I did. That's worth breakfast. I've marked out a spot by the path. Help me build them a table?",
    part: "The bird table", reward: "Crumbs for the birds, and birds for the green.",
    title: "Who's for Breakfast", topic: "if, elif and else in the right order",
    cost: { wood: 5, stone: 1 },
    intro: [
      "Daria: If the box is empty, somebody fills it. Elif it's the magpie, shoo it. It had my good spoon. Elif it's winter, a big scoop. Else, a small one. See? Birds are easy.",
      "Daria: The order matters. No sense shooing a magpie off an empty table. Check them top to bottom, the way I said them.",
    ],
    codex: ["else-elif", "logic", "comparisons"],
    quiz: {
      code: r`wind = 9
if wind > 3:
    print("breezy")
elif wind > 8:
    print("gale")
else:
    print("still")`,
      question: "What does this program show?",
      options: ["gale", "breezy", "breezy, then gale", "still"],
      answer: 1,
      why: "Python takes the first branch that's true and skips the rest. 9 > 3 is already true, so the gale test is never reached.",
    },
    task: [
      "Set `answer` with Daria's rules, checked in this order:",
      "If `seeds` is 0, it's `\"refill\"`. If the bird is a `\"magpie\"`, it's `\"shoo\"`.",
      "In the winter months (12, 1 and 2) it's `\"big scoop\"`. In any other month it's `\"small scoop\"`.",
      "Then print the bird and the answer, like `robin: big scoop`.",
    ],
    starter: r`bird = "robin"
month = 1
seeds = 40

`,
    tests: AGAIN + r`check("answer" in ns, "Put the result in a variable called answer.")
check(ns["answer"] == "big scoop", "A robin in January with seeds in the box gets a big scoop. Your answer is " + repr(ns["answer"]) + ".")
expect_lines(["robin: big scoop"])
for bird, month, seeds, want, why in [
    ("wren", 12, 9, "big scoop", "December is winter too."),
    ("wren", 2, 9, "big scoop", "February is still winter."),
    ("wren", 3, 9, "small scoop", "March isn't winter any more."),
    ("wren", 11, 9, "small scoop", "November isn't winter yet."),
    ("magpie", 1, 9, "shoo", "A magpie is shooed in any month, winter included."),
    ("magpie", 7, 0, "refill", "The empty box comes first, even for a magpie."),
    ("robin", 7, 0, "refill", "With no seeds left, the box needs filling."),
    ("robin", 7, 1, "small scoop", "One seed is not an empty box."),
]:
    v, l = again(('bird = "robin"', "bird = " + repr(bird).replace("'", '"')), ("month = 1", "month = " + str(month)), ("seeds = 40", "seeds = " + str(seeds)))
    check(l == [bird + ": " + want], "For a " + bird + " in month " + str(month) + " with " + str(seeds) + " seeds, print " + bird + ": " + want + ". " + why)`,
    hints: [
      "Four outcomes, one after another. Only one of them should ever happen, so they belong in one chain.",
      "Begin with the empty box, then use `elif` for each rule after it and `else` for whatever is left. Three winter months can share one test.",
      "`elif month == 12 or month <= 2:` covers the winter. Every branch sets `answer`; a single print at the end does the rest.",
    ],
    solution: r`bird = "robin"
month = 1
seeds = 40

if seeds == 0:
    answer = "refill"
elif bird == "magpie":
    answer = "shoo"
elif month == 12 or month <= 2:
    answer = "big scoop"
else:
    answer = "small scoop"
print(f"{bird}: {answer}")
`,
    wrong: [r`bird = "robin"
month = 1
seeds = 40
if bird == "magpie":
    answer = "shoo"
elif seeds == 0:
    answer = "refill"
elif month == 12 or month <= 2:
    answer = "big scoop"
else:
    answer = "small scoop"
print(f"{bird}: {answer}")
`, r`bird = "robin"
month = 1
seeds = 40
if seeds == 0:
    answer = "refill"
elif bird == "magpie":
    answer = "shoo"
elif month <= 2:
    answer = "big scoop"
else:
    answer = "small scoop"
print(f"{bird}: {answer}")
`, r`bird = "robin"
month = 1
seeds = 40
if seeds == 0:
    answer = "refill"
if bird == "magpie":
    answer = "shoo"
elif month == 12 or month <= 2:
    answer = "big scoop"
else:
    answer = "small scoop"
print(f"{bird}: {answer}")
`, r`bird = "robin"
month = 1
seeds = 40
answer = "big scoop"
print("robin: big scoop")
`],
    done: "The post is barely level before the first wren lands on it.",
    finished: "Look at that. Two already, and they're facing west. Told you the wind would turn.",
    look: "A wren looks you over, decides you're furniture, and goes back to its crumbs.",
  },
  {
    id: "project-cart", requires: "market", giver: "merchant", who: "Myriam", repair: false,
    before: "Plot for a flower cart",
    greeting: "Partner, look at this corner, everybody walks past it and nobody stops, and what makes people stop? Flowers! I've got wheels, I've got paint, I need a system.",
    part: "The flower cart", reward: "Flowers by the market road.",
    title: "Weeds Out, Roses In", topic: "tidying a list with while",
    cost: { wood: 8, stone: 0 },
    intro: [
      "Myriam: I bought a whole barrow, sight unseen, and half of it's weeds, partner. Weeds! Rule one, never buy a barrow from a man in a hurry.",
      "Myriam: Pull every weed, put the rest in alphabetical order, and give me a numbered list, one flower to a line, starting from one, because customers don't count from zero, I've tried.",
    ],
    codex: ["lists-while", "list-methods", "sorting"],
    quiz: {
      code: r`box = ["fern", "moss", "fern"]
box.remove("fern")
print(box)`,
      question: "What does this program show?",
      options: ["['moss']", "['fern', 'moss', 'fern']", "['moss', 'fern']", "['fern', 'moss']"],
      answer: 2,
      why: ".remove() takes out the first match and stops there. The second fern is still in the box.",
    },
    task: [
      "Take every `\"weed\"` out of `flowers`, however many there are.",
      "Put the flowers that are left in alphabetical order, still in `flowers`.",
      "Print them one to a line with numbers from 1, like `1. daisy`.",
      "It has to work for any barrow, even one with no weeds in it, or with nothing else.",
    ],
    starter: r`flowers = ["tulip", "weed", "daisy", "weed", "weed", "rose"]

`,
    tests: AGAIN + r`check(type(ns.get("flowers")) == list, "Keep the tidy flowers in the list called flowers.")
check("weed" not in ns["flowers"], "There's still a weed in flowers. .remove() only takes out one at a time, so keep going while there are any left.")
check(ns["flowers"] == ["daisy", "rose", "tulip"], "flowers should end up as daisy, rose, tulip. Yours is " + repr(ns["flowers"]) + ".")
expect_lines(["1. daisy", "2. rose", "3. tulip"])
start = 'flowers = ["tulip", "weed", "daisy", "weed", "weed", "rose"]'
for barrow, want in [
    (["poppy", "aster"], ["1. aster", "2. poppy"]),
    (["weed", "weed"], []),
    (["lily", "weed", "iris", "lily", "weed", "weed", "weed"], ["1. iris", "2. lily", "3. lily"]),
]:
    v, l = again((start, "flowers = " + repr(barrow)))
    got = [x for x in l if x.strip()]
    check(got == want, "For the barrow " + repr(barrow) + " the list should be " + (" / ".join(want) or "empty") + ". Yours is " + (" / ".join(got) or "empty") + ".")`,
    hints: [
      "Three small jobs, one after another: weed, sort, then print with a counter.",
      "`while \"moss\" in box:` keeps going for as long as there is any moss. For the printing, an index starts at 0, but the number you show doesn't have to.",
      "After the weeding, call `flowers.sort()`. Then use `i = 0`, `while i < len(flowers):`, and print `i + 1` next to `flowers[i]`.",
    ],
    solution: r`flowers = ["tulip", "weed", "daisy", "weed", "weed", "rose"]

while "weed" in flowers:
    flowers.remove("weed")
flowers.sort()
i = 0
while i < len(flowers):
    print(f"{i + 1}. {flowers[i]}")
    i += 1
`,
    wrong: [r`flowers = ["tulip", "weed", "daisy", "weed", "weed", "rose"]
flowers.remove("weed")
flowers.sort()
i = 0
while i < len(flowers):
    print(f"{i + 1}. {flowers[i]}")
    i += 1
`, r`flowers = ["tulip", "weed", "daisy", "weed", "weed", "rose"]
while "weed" in flowers:
    flowers.remove("weed")
i = 0
while i < len(flowers):
    print(f"{i + 1}. {flowers[i]}")
    i += 1
`, r`flowers = ["tulip", "weed", "daisy", "weed", "weed", "rose"]
while "weed" in flowers:
    flowers.remove("weed")
flowers.sort()
i = 0
while i < len(flowers):
    print(f"{i}. {flowers[i]}")
    i += 1
`, r`flowers = ["tulip", "weed", "daisy", "weed", "weed", "rose"]
flowers.remove("weed")
flowers.remove("weed")
flowers.remove("weed")
flowers.sort()
print(f"1. {flowers[0]}")
print(f"2. {flowers[1]}")
print(f"3. {flowers[2]}")
`],
    done: "Two wheels, a striped roof, and more colour than the corner has seen in years.",
    finished: "Would you look at that! First one's free, partner, second one's free too, don't tell my ledger.",
    look: "Roses, tulips and one very smug daisy. No weeds.",
  },
  {
    id: "project-draughts", requires: "bakery", giver: "baker", who: "Hazel", repair: false,
    before: "Plot for a draughts table",
    greeting: "Bread proves for forty minutes. A good game of draughts takes thirty-five. I have measured. All we need is a table.",
    part: "The draughts table", reward: "A table, two stools and a very long argument about the rules.",
    title: "Light Square, Dark Square", topic: "nested loops and a pattern",
    cost: { wood: 7, stone: 3 },
    intro: [
      "Hazel: The board goes on the table top. Light square in the top left corner, then dark, then light. The next row starts on dark. It is exactly like a lattice crust.",
      "Hazel: Marlo wants a big board. I want a small one. So write it for any size, please. And count the dark squares, because that is how many tiles I'll need to stain.",
    ],
    codex: ["nested-loops", "string-building", "accumulators"],
    quiz: {
      code: r`for row in range(2):
    line = ""
    for col in range(3):
        line += str(row + col)
print(line)`,
      question: "What does this program show?",
      options: ["123", "012", "012123", "234"],
      answer: 0,
      why: "The inner loop runs all the way through for each row. line starts empty again for row 1, where the sums are 1, 2 and 3, and that is the row still in it at the end.",
    },
    task: [
      "Draw a board of `size` rows with `size` squares in each. Use `.` for a light square and `#` for a dark one.",
      "The top left square is light, and no two squares of the same colour ever share a side.",
      "Count the dark squares in `dark`, and print that last, like `8 dark squares`.",
      "The board must come out right for odd sizes too.",
    ],
    starter: r`size = 4

`,
    tests: AGAIN + r`expect_lines([".#.#", "#.#.", ".#.#", "#.#.", "8 dark squares"])
check(ns.get("dark") == 8, "Keep the number of dark squares in a variable called dark. On a board of 4 it's 8.")
for size in [1, 3, 5, 8]:
    board = ["".join("#" if (a + b) % 2 else "." for b in range(size)) for a in range(size)]
    dark = sum(row.count("#") for row in board)
    v, l = again(("size = 4", "size = " + str(size)))
    check(l[:-1] == board, "With size = " + str(size) + " the board should be " + " / ".join(board) + ". Yours is " + " / ".join(l[:-1]) + ".")
    check(l[-1] == str(dark) + " dark squares", "With size = " + str(size) + " there are " + str(dark) + " dark squares. Your last line says: " + l[-1] + ".")`,
    hints: [
      "One loop for the rows, and inside it one loop for the squares in that row. Build each row as a string and print it when it's full.",
      "What do the light squares have in common? Add the row number to the column number for a few of them and look at whether the sum is odd or even.",
      "Start `dark = 0`. Inside both loops, `if (row + col) % 2 == 1:` means a dark square: add `\"#\"` to the row and 1 to `dark`. Otherwise add `\".\"`.",
    ],
    solution: r`size = 4

dark = 0
for row in range(size):
    line = ""
    for col in range(size):
        if (row + col) % 2 == 1:
            line += "#"
            dark += 1
        else:
            line += "."
    print(line)
print(f"{dark} dark squares")
`,
    wrong: [r`size = 4
dark = 0
for row in range(size):
    line = ""
    for col in range(size):
        if col % 2 == 1:
            line += "#"
            dark += 1
        else:
            line += "."
    print(line)
print(f"{dark} dark squares")
`, r`size = 4
dark = 0
for row in range(size):
    line = ""
    for col in range(size):
        if (row + col) % 2 == 0:
            line += "#"
            dark += 1
        else:
            line += "."
    print(line)
print(f"{dark} dark squares")
`, r`size = 4
for row in range(size):
    line = ""
    dark = 0
    for col in range(size):
        if (row + col) % 2 == 1:
            line += "#"
            dark += 1
        else:
            line += "."
    print(line)
print(f"{dark} dark squares")
`, r`size = 4
for row in range(size // 2):
    print(".#" * (size // 2))
    print("#." * (size // 2))
dark = size * size // 2
print(f"{dark} dark squares")
`],
    done: "Two stools, one table, and a board without a single square out of place.",
    finished: "Level to the millimetre. Thank you. Marlo has already lost twice, and he says it's the stool.",
    look: "Somebody has left a game half played. Light is winning, just.",
  },
  {
    id: "project-swing", requires: "forge", giver: "smith", who: "Ingrid", repair: true,
    before: "Broken swing",
    greeting: "Rope snapped. Frame's sound. Somebody hung this with the first rope they picked up. That's how people get hurt.",
    part: "The swing", reward: "A swing that will hold. Everyone gets a turn.",
    title: "The Right Rope", topic: "functions, defaults and None",
    cost: { wood: 5, stone: 2 },
    intro: [
      "Ingrid: Ropes have a number. That's the weight they'll take. You want one that holds twice the rider. Not the biggest. That's waste. The smallest that's strong enough.",
      "Ingrid: And if none of them will do, say so. Say None. Don't hand me the best of a bad lot.",
    ],
    codex: ["defaults-keywords", "list-functions", "none-guards"],
    quiz: {
      code: r`def heat(iron, minutes=5):
    return iron * minutes

print(heat(3), heat(3, 2))`,
      question: "What does this program show?",
      options: ["15 6", "15 15", "6 6", "3 5"],
      answer: 0,
      why: "The first call gives no minutes, so it uses the default, 5. The second call passes 2, and that replaces the default.",
    },
    task: [
      "Finish `pick_rope(ropes, rider, times=2)`. `ropes` is a list of the weights the ropes can hold.",
      "A rope is safe if it holds at least `rider` multiplied by `times`.",
      "Return the smallest safe rope. If none of them is safe, return `None`.",
      "Leave the list in the order Ingrid laid it out.",
    ],
    ...functionRune({
      signature: "pick_rope(ropes, rider, times=2)",
      example: "print(pick_rope([300, 90, 160, 140], 70))",
      body: r`    best = None
    for rope in ropes:
        if rope >= rider * times:
            if best is None or rope < best:
                best = rope
    return best`,
      tests: r`try_it(140, "70 times 2 is 140, and a rope that holds exactly that much is safe.", [300, 90, 160, 140], 70)
try_it(160, "Take the smallest rope that is strong enough, not the first or the biggest.", [300, 160, 90], 70)
try_it(None, "No rope there holds twice the rider, so the answer is None.", [90, 100], 70)
try_it(None, "With no ropes at all, the answer is None.", [], 70)
try_it(300, "Here times is 4, so the rope has to hold 280.", [300, 90, 160, 280 - 1], 70, 4)
try_it(90, "Here times is 1, so the rope only has to hold the rider.", [300, 90, 160], 70, 1)`,
      mistakes: [[">=", ">"], ["rope < best", "rope > best"], ["best = None", "best = 0"], ["rider * times", "rider * 2"], ["    best = None\n", "    ropes.sort()\n    best = None\n"]],
    }),
    hints: [
      "Go through the ropes one at a time and remember the best safe one so far. Before you've found any, what should you be remembering?",
      "Start with `best = None`. A safe rope replaces it if there is no best yet, or if this one is smaller.",
      "Inside the loop: `if rope >= rider * times:`, and inside that, `if best is None or rope < best:`. Return `best` after the loop.",
    ],
    done: "New rope, whipped at both ends. The seat hangs dead level.",
    finished: "Holds. I tested it. ...Yes, I sat on it. Yes, I swung. Twice. It's called testing.",
    look: "The rope creaks once and then goes quiet. Good work, not scrap.",
  },
  {
    id: "project-books", requires: "library", giver: "librarian", who: "Otto", repair: false,
    before: "Plot for a book box",
    greeting: "Ah! Yes! I had a thought about this very spot. A little house, with a little door, and inside it, er, books! Take one, leave one. Footnote: I have rather a lot to leave.",
    part: "The book swap", reward: "Take a book, leave a book.",
    title: "Take One, Leave One", topic: "changing a dictionary safely",
    cost: { wood: 6, stone: 1 },
    intro: [
      "Otto: The shelf is a dictionary, you see: the title, and how many copies are in the box. Somebody takes one, somebody gives one, and the numbers, er, where was I? The numbers follow along.",
      "Otto: If the book they want isn't there, no swap! Nothing changes. And do take a title off the shelf when its last copy goes. An empty label is a very sad thing.",
    ],
    codex: ["dict-safe", "dict-changes", "counting"],
    quiz: {
      code: r`ink = {"blue": 2}
ink["red"] = ink.get("red", 0) + 1
ink["blue"] = ink.get("blue", 0) + 1
print(ink)`,
      question: "What does this program show?",
      options: ["{'blue': 3}", "{'blue': 2, 'red': 1}", "{'blue': 3, 'red': 1}", "{'red': 1, 'blue': 1}"],
      answer: 2,
      why: ".get() gives 0 for a colour that isn't there yet, so red becomes 1. Blue is there with 2, so it becomes 3.",
    },
    task: [
      "Finish `swap(shelf, takes, gives)`. `shelf` maps each title to how many copies are in the box.",
      "If the title in `takes` isn't on the shelf, change nothing and return `False`.",
      "Otherwise take one copy of `takes` off, and remove the title altogether if that was the last one.",
      "Then add one copy of `gives`, which may be new to the shelf, and return `True`.",
    ],
    ...functionRune({
      signature: "swap(shelf, takes, gives)",
      example: `box = {"Owls": 1, "Tides": 2}
print(swap(box, "Owls", "Bread"))
print(box)`,
      body: r`    if takes not in shelf:
        return False
    shelf[takes] -= 1
    if shelf[takes] == 0:
        del shelf[takes]
    shelf[gives] = shelf.get(gives, 0) + 1
    return True`,
      tests: r`try_it(True, "The last copy of Owls goes, so its title goes too, and Bread arrives.", {"Owls": 1, "Tides": 2}, "Owls", "Bread", after={"Tides": 2, "Bread": 1})
try_it(True, "One Tides leaves and one is still there. Owls goes up to 2.", {"Owls": 1, "Tides": 2}, "Tides", "Owls", after={"Owls": 2, "Tides": 1})
try_it(False, "Kites isn't on the shelf, so there is no swap and nothing changes.", {"Owls": 1}, "Kites", "Bread", after={"Owls": 1})
try_it(False, "They can't take the very book they're bringing if it isn't there yet.", {"Owls": 1}, "Kites", "Kites", after={"Owls": 1})
try_it(True, "Swapping a title for another copy of itself leaves the shelf as it was.", {"Owls": 1}, "Owls", "Owls", after={"Owls": 1})
try_it(False, "Nothing can be taken from an empty box.", {}, "Owls", "Bread", after={})`,
      mistakes: [
        ["    if shelf[takes] == 0:\n        del shelf[takes]\n", ""],
        ["shelf.get(gives, 0) + 1", "1"],
        ["shelf[takes] -= 1", "shelf[takes] = 0"],
        ["        return False\n", "        shelf[gives] = shelf.get(gives, 0) + 1\n        return False\n"],
        ["    return True", "    return False"],
      ],
    }),
    hints: [
      "Deal with the swap that can't happen first, and leave the function straight away. Everything after that can count on the book being there.",
      "Lower the count, then look at it. `del pets[\"cat\"]` removes a key. For the book coming in, `.get(title, 0)` copes with a title the shelf has never seen.",
      "`if takes not in shelf: return False`. Then `shelf[takes] -= 1`, delete the title if it's now 0, and `shelf[gives] = shelf.get(gives, 0) + 1`.",
    ],
    done: "A tiny house on a post, with a tiny roof, full of other people's favourite books.",
    finished: "Oh, it's perfect! I put in eleven books and took out, er, eleven. Different ones! Mostly.",
    look: "Someone has left A Short History of Ferns, with a pressed fern on every page.",
  },
  {
    id: "project-board", requires: "townhall", giver: "mayor", who: "Thistle", repair: true,
    before: "Broken notice board",
    greeting: "Ahem! Citizen! A town without a notice board is a town that has to be shouted at. I have been shouting. My voice is not what it was.",
    part: "The notice board", reward: "News, minutes and a great many exclamation marks.",
    title: "Old News, New News", topic: "from one file to another",
    cost: { wood: 8, stone: 0 },
    intro: [
      "Thistle: I had the clerk write every notice in one file. I am the clerk. Unfortunately some of them are for last week's meetings, which were very well attended, by me.",
      "Thistle: Kindly copy out the ones that are still to come, and leave the old ones off. Then tell me how many are going up. I shall bring that many pins.",
    ],
    codex: ["csv-dicts", "files-writing", "parsing"],
    quiz: {
      code: r`with open("minutes.txt", "w") as page:
    page.write("tea")
    page.write("cake")
with open("minutes.txt") as page:
    print(page.read())`,
      question: "What does this program show?",
      options: ["tea cake", "teacake", "cake", "tea, then cake on a new line"],
      answer: 1,
      why: ".write() adds exactly the text you give it. There's no space and no new line unless you write one yourself.",
    },
    task: [
      "`notices.csv` has the columns `day`, `title` and `by`. Read it.",
      "Keep each notice whose day is `today` or later, in the order they come in the file.",
      "Write those to `board.txt`, one to a line, like `Day 14: Choir practice (Hazel)`.",
      "Print how many went up, like `3 notices up`.",
    ],
    starter: r`import csv

today = 12

`,
    files: { "notices.csv": "day,title,by\n9,Lost: one left boot,Marlo\n14,Choir practice,Hazel\n12,Mayor's surgery,Thistle\n3,Spoon amnesty,Daria\n120,Harvest supper,Bram\n" },
    tests: r`def board(result):
    try:
        with open("board.txt") as f:
            text = f.read()
    except FileNotFoundError:
        check(False, "There's no file called board.txt. Open it with \"w\" and write the notices into it.")
    return [l.rstrip() for l in as_output(text).splitlines() if l.strip()]

want = ["Day 14: Choir practice (Hazel)", "Day 12: Mayor's surgery (Thistle)", "Day 120: Harvest supper (Bram)"]
got = board(None)
check("Day 12: Mayor's surgery (Thistle)" in got, "The mayor's surgery is today, day 12. That one still counts.")
check("Day 120: Harvest supper (Bram)" in got, "Harvest supper on day 120 is missing. What comes out of a file is text, and as text \"120\" and \"12\" are compared letter by letter. Turn the day into a number first.")
check(got == want, "board.txt should hold " + " / ".join(want) + ". Yours holds " + (" / ".join(got) or "nothing") + ".")
expect_lines(["3 notices up"])

def another(records, day):
    check("today = 12" in src, "Keep the line today = 12 exactly as it was in the starter, so the rune can try your program on another day.")
    setup = "with open('notices.csv', 'w') as _f:\n    _f.write(" + repr(records) + ")\n"
    try:
        return rerun(setup + src.replace("today = 12", "today = " + str(day), 1))
    except Exception as e:
        check(False, "With other notices in the file, your program crashes with " + type(e).__name__ + ": " + str(e) + ".")

v, l = another("day,title,by\n5,Duck race,Marlo\n30,\"Tea, cake and minutes\",Thistle\n7,Kite day,Emil\n", 7)
got = board(None)
check(got == ["Day 30: Tea, cake and minutes (Thistle)", "Day 7: Kite day (Emil)"], "With other notices and today = 7, the board should show Tea, cake and minutes, then Kite day. Yours shows " + (" / ".join(got) or "nothing") + ". A title can have a comma in it, which the csv module knows how to read.")
check(l == ["2 notices up"], "On that day, 2 notices go up. You printed " + (" / ".join(l) or "nothing") + ".")
v, l = another("day,title,by\n5,Duck race,Marlo\n", 7)
check(board(None) == [], "When every notice is old, board.txt should be empty.")
check(l == ["0 notices up"], "When every notice is old, print 0 notices up.")`,
    hints: [
      "Two files: one to read, one to write. Go through the notices once, and decide for each whether it goes on the board.",
      "`csv.DictReader(f)` gives each row as a dictionary with the column names as keys. Every value in it is text, including the day.",
      "Open `board.txt` with `\"w\"`. For each row, `if int(row[\"day\"]) >= today:`, write the line with `\\n` at the end and add 1 to your count.",
    ],
    solution: r`import csv

today = 12

count = 0
with open("notices.csv", newline="") as notices:
    with open("board.txt", "w") as board:
        for row in csv.DictReader(notices):
            if int(row["day"]) >= today:
                board.write(f"Day {row['day']}: {row['title']} ({row['by']})\n")
                count += 1
print(f"{count} notices up")
`,
    wrong: [r`import csv

today = 12

count = 0
with open("notices.csv", newline="") as notices:
    with open("board.txt", "w") as board:
        for row in csv.DictReader(notices):
            if row["day"] > str(today):
                board.write(f"Day {row['day']}: {row['title']} ({row['by']})\n")
                count += 1
print(f"{count} notices up")
`, r`import csv

today = 12

count = 0
with open("notices.csv", newline="") as notices:
    with open("board.txt", "w") as board:
        for row in csv.DictReader(notices):
            if int(row["day"]) >= today:
                board.write(f"Day {row['day']}: {row['title']} ({row['by']})")
                count += 1
print(f"{count} notices up")
`, r`today = 12

count = 0
with open("notices.csv") as notices:
    with open("board.txt", "w") as board:
        for line in notices.readlines()[1:]:
            day, title, by = line.strip().split(",")[:3]
            if int(day) >= today:
                board.write(f"Day {day}: {title} ({by})\n")
                count += 1
print(f"{count} notices up")
`, r`import csv

today = 12

count = 0
with open("notices.csv", newline="") as notices:
    for row in csv.DictReader(notices):
        if int(row["day"]) >= today:
            with open("board.txt", "w") as board:
                board.write(f"Day {row['day']}: {row['title']} ({row['by']})\n")
            count += 1
print(f"{count} notices up")
`],
    done: "Straight posts, a dry roof, and the first notice is about the notice board.",
    finished: "Splendid! I have pinned up the minutes of our conversation. All those in favour? Carried.",
    look: "The biggest notice says: THIS BOARD IS NOW OPEN. Underneath, in the same hand: Hear, hear!",
  },
  {
    id: "project-chimes", requires: "clocktower", giver: "tinker", who: "Emil", repair: false,
    before: "Plot for wind chimes",
    greeting: "Listen. Hear that? No. Exactly! Forty-one seconds of nothing. This corner gets the best wind in the valley and nobody's given it anything to ring. Hold this post.",
    part: "The wind chimes", reward: "A tune whenever the wind feels like it.",
    title: "Waste Not a Millimetre", topic: "comprehensions and divmod",
    cost: { wood: 4, stone: 4 },
    intro: [
      "Emil: Ah! Pipes. I have offcuts. Eleven offcuts, all different. Each chime needs the same length, so: how many from each one, and how much is left over? Two answers, one tool. Lovely tool.",
      "Emil: Skip any that are too short to make even one. Those go in my pocket. This pocket. No, that one's springs.",
    ],
    codex: ["comprehension-filters", "clock-arithmetic", "comprehensions"],
    quiz: {
      code: r`cogs = [3, 8, 5, 10]
print([c // 2 for c in cogs if c > 4])`,
      question: "What does this program show?",
      options: ["[1, 4, 2, 5]", "[8, 5, 10]", "[4, 2, 5]", "[4, 2.5, 5]"],
      answer: 2,
      why: "The filter looks at the original cog, so 3 is dropped. What's left is halved with //, which throws the half away.",
    },
    task: [
      "Finish `cut_list(offcuts, size)`. `offcuts` is a list of pipe lengths in millimetres, and every chime is `size` long.",
      "Return a list of `(chimes, left_over)` pairs, one for each offcut that makes at least one chime, in the same order.",
      "Leave out any offcut that is too short.",
    ],
    ...functionRune({
      signature: "cut_list(offcuts, size)",
      example: "print(cut_list([500, 90, 240, 120], 120))",
      body: r`    return [divmod(pipe, size) for pipe in offcuts if pipe >= size]`,
      tests: r`try_it([(4, 20), (2, 0), (1, 0)], "500 makes four chimes of 120 with 20 left. 90 is too short. 120 makes exactly one.", [500, 90, 240, 120], 120)
try_it([(1, 0), (3, 1)], "Keep the pairs in the order of the offcuts, chimes first and what's left over second.", [100, 301, 99], 100)
try_it([], "When everything is too short, the list is empty.", [10, 20], 30)
try_it([], "With no offcuts there is nothing to cut.", [], 30)
try_it([(7, 0), (7, 0)], "Two offcuts of the same length each get their own pair.", [7, 7], 1)`,
      mistakes: [
        [" if pipe >= size", ""],
        ["pipe >= size", "pipe > size"],
        ["divmod(pipe, size)", "(pipe % size, pipe // size)"],
        ["divmod(pipe, size)", "pipe // size"],
        ["[divmod(pipe, size) for pipe in offcuts if pipe >= size]", "sorted([divmod(pipe, size) for pipe in offcuts if pipe >= size])"],
      ],
    }),
    hints: [
      "One new list, built from an old one, with some left out. You know a one-line shape for that.",
      "`divmod(17, 5)` gives `(3, 2)`: three whole fives, two left over. The part after `if` in a comprehension decides who gets in.",
      "The shape is `[divmod(pipe, size) for pipe in offcuts if ...]`. The test is whether the pipe is at least as long as one chime.",
    ],
    done: "Five pipes on a beam. The first breeze plays them out of order, and it's still a tune.",
    finished: "Ah! Hear it? That's a G. Nearly a G. I'll come back with a file. Don't let anyone touch the wind.",
    look: "You give the longest pipe a tap. Somewhere on the green, Pip hums it back.",
  },
  {
    id: "project-rings", requires: "guildhall", giver: "captain", who: "Rook", repair: false,
    before: "Plot for a ring toss",
    greeting: "Recruit. Rule nine of the road: keep your throwing arm warm. We had a game for it on the Ashfen Pass. Pegs, rings, and a tin cup for the winner.",
    part: "The ring toss", reward: "Three pegs, a pile of rings and Rook's tin cup.",
    title: "Rook's Tin Cup", topic: "a class that keeps score",
    cost: { wood: 5, stone: 5 },
    intro: [
      "Rook: Problem was always the score. Marlo rounds up. Myriam sells hers. I want a scorekeeper that can't be bribed.",
      "Rook: Every game keeps its own scores. Tell it who threw and what for. It tells me when somebody's won, and who's in front. Seen worse jobs.",
    ],
    codex: ["classes", "init", "methods"],
    quiz: {
      code: r`class Pack:
    def __init__(self):
        self.socks = 0

    def add(self, n):
        self.socks += n

mine = Pack()
yours = Pack()
mine.add(3)
yours.add(1)
print(mine.socks, yours.socks)`,
      question: "What does this program show?",
      options: ["4 4", "3 1", "3 4", "0 0"],
      answer: 1,
      why: "Each object has its own socks, set up in __init__. Adding to one pack doesn't touch the other.",
    },
    task: [
      "Write a class `RingToss`. `RingToss(goal)` starts a game played up to `goal` points, with nobody on the board.",
      "`.throw(name, points)` adds the points to that player's score. It returns `True` if that player has now reached the goal, and `False` if not.",
      "`.score(name)` returns a player's points, or 0 for somebody who hasn't thrown yet.",
      "`.leader()` returns the name with the most points. If two are level, it's the one who threw first. If nobody has thrown, return `None`.",
    ],
    starter: r`class RingToss:
    pass

`,
    tests: r`Game = ns.get("RingToss")
check(isinstance(Game, type), "Write a class called RingToss.")

def play(what, call):
    try:
        return call()
    except Exception as e:
        check(False, what + " raised " + type(e).__name__ + ": " + str(e) + ".")

g = play("RingToss(10)", lambda: Game(10))
for name in ["throw", "score", "leader"]:
    check(callable(getattr(g, name, None)), "RingToss needs a method called " + name + ".")
check(play("leader()", g.leader) is None, "Before anybody throws, leader() should return None.")
check(play('score("Io")', lambda: g.score("Io")) == 0, "Somebody who hasn't thrown has 0 points.")
check(play("leader()", g.leader) is None, "Asking for a score shouldn't put that person on the board. After score(\"Io\"), leader() should still be None.")
check(play('throw("Hazel", 4)', lambda: g.throw("Hazel", 4)) is False, "Hazel has 4 of 10 points, so throw should return False.")
check(play('throw("Marlo", 6)', lambda: g.throw("Marlo", 6)) is False, "Marlo has 6 of 10 points, so throw should return False.")
check(g.score("Marlo") == 6 and g.score("Hazel") == 4, "After those two throws, Hazel has 4 and Marlo has 6.")
check(g.leader() == "Marlo", "Marlo has 6 and Hazel has 4, so Marlo leads. Your leader() gave " + repr(g.leader()) + ".")
check(g.throw("Hazel", 2) is False, "Points add up: 4 and 2 make 6, which is still short of 10.")
check(g.score("Hazel") == 6, "Hazel threw 4 and then 2, which makes 6. You have " + repr(g.score("Hazel")) + ".")
check(g.leader() == "Hazel", "Hazel and Marlo are level on 6. Hazel threw first, so Hazel leads.")
check(g.throw("Marlo", 4) is True, "Marlo has exactly 10, and the goal is 10. That wins, so throw should return True.")
check(g.throw("Hazel", 1) is False, "Marlo won, but this throw was Hazel's, and she has 7. Return whether the one who threw has reached the goal.")
h = Game(3)
check(h.leader() is None and h.score("Marlo") == 0, "A new game should start with an empty board. Give each game its own scores in __init__.")
check(h.throw("Emil", 0) is False and h.leader() == "Emil", "Emil threw and missed: 0 points. He's still the only one on the board, so he leads.")
check(h.throw("Emil", 3) is True, "This game is played to 3, so 3 points win it.")`,
    hints: [
      "What does a game need to remember between throws? Two things: the goal, and everybody's points. Both belong to the object, so set them up when it's made.",
      "A dictionary from name to points does the job, and `.get(name, 0)` covers newcomers. A dictionary also remembers who was added first.",
      "In `__init__`, set `self.goal = goal` and `self.points = {}`. For the leader, loop over the names and replace your best only when the next one has more, not the same.",
    ],
    solution: r`class RingToss:
    def __init__(self, goal):
        self.goal = goal
        self.points = {}

    def throw(self, name, points):
        self.points[name] = self.score(name) + points
        return self.points[name] >= self.goal

    def score(self, name):
        return self.points.get(name, 0)

    def leader(self):
        best = None
        for name in self.points:
            if best is None or self.points[name] > self.points[best]:
                best = name
        return best

`,
    wrong: [r`class RingToss:
    points = {}

    def __init__(self, goal):
        self.goal = goal

    def throw(self, name, points):
        self.points[name] = self.score(name) + points
        return self.points[name] >= self.goal

    def score(self, name):
        return self.points.get(name, 0)

    def leader(self):
        best = None
        for name in self.points:
            if best is None or self.points[name] > self.points[best]:
                best = name
        return best
`, r`class RingToss:
    def __init__(self, goal):
        self.goal = goal
        self.points = {}

    def throw(self, name, points):
        self.points[name] = points
        return self.points[name] >= self.goal

    def score(self, name):
        return self.points.get(name, 0)

    def leader(self):
        best = None
        for name in self.points:
            if best is None or self.points[name] > self.points[best]:
                best = name
        return best
`, r`class RingToss:
    def __init__(self, goal):
        self.goal = goal
        self.points = {}

    def throw(self, name, points):
        self.points[name] = self.score(name) + points
        return self.points[name] >= self.goal

    def score(self, name):
        return self.points.get(name, 0)

    def leader(self):
        best = None
        for name in self.points:
            if best is None or self.points[name] >= self.points[best]:
                best = name
        return best
`, r`class RingToss:
    def __init__(self, goal):
        self.goal = goal
        self.points = {}

    def throw(self, name, points):
        self.points[name] = self.score(name) + points
        return self.points[name] > self.goal

    def score(self, name):
        return self.points.get(name, 0)

    def leader(self):
        best = None
        for name in self.points:
            if best is None or self.points[name] > self.points[best]:
                best = name
        return best
`],
    done: "Three pegs in the ground and a tin cup on the post. Somebody has already started polishing it.",
    finished: "Good pegs. That dent in the cup? Troll. Bit it to see if it was gold. It isn't. We don't talk about it.",
    look: "The cup says ASHFEN PASS on one side and THIRD PLACE on the other.",
  },
  {
    id: "project-telescope", requires: "observatory", giver: "librarian", who: "Otto", repair: true,
    before: "Dot’s old telescope",
    greeting: "Is that? It is! It's on Dot's star chart, in the corner. She carried it up this hill to look for a light in every window. The lens is cracked, and the star chart is, er, folded inside another star chart.",
    part: "Dot’s telescope", reward: "The evening sky, from Dot's own hill.",
    title: "The Folded Sky", topic: "recursion and sorting by a key",
    cost: { wood: 3, stone: 8 },
    intro: [
      "Otto: It's a chart with charts tucked into it, and charts in those, all the way down! Footnote: I unfolded six and then I needed a sit-down. A function that calls itself wouldn't need a sit-down.",
      "Otto: Dot wanted the brightest first, so you'd know where to look as it gets dark. And leave out anything too faint. She underlined that. Twice.",
    ],
    codex: ["recursion-data", "sort-keys", "recursion"],
    quiz: {
      code: r`owls = [("Ash", 2), ("Bo", 5), ("Cy", 2)]
owls.sort(key=lambda owl: (-owl[1], owl[0]))
print([name for name, age in owls])`,
      question: "What does this program show?",
      options: ["['Ash', 'Cy', 'Bo']", "['Bo', 'Cy', 'Ash']", "['Bo', 'Ash', 'Cy']", "['Ash', 'Bo', 'Cy']"],
      answer: 2,
      why: "The key compares minus the age first, so the biggest age comes first. Ash and Cy are level, so their names decide.",
    },
    task: [
      "Finish `tonight(chart, faintest)`. A `chart` is a list. Each thing in it is a star, `(name, brightness)`, or another chart, folded as deep as you like.",
      "Return a flat list of the names of all stars whose brightness is at least `faintest`.",
      "Put the brightest first. Stars that are equally bright go in alphabetical order.",
    ],
    ...functionRune({
      signature: "tonight(chart, faintest)",
      example: `sky = [("Wren", 3), [("Ladle", 9), [("Boot", 3)]], ("Moth", 1)]
print(tonight(sky, 2))`,
      body: r`    def unfold(part):
        stars = []
        for item in part:
            if isinstance(item, list):
                stars += unfold(item)
            elif item[1] >= faintest:
                stars.append(item)
        return stars
    found = unfold(chart)
    found.sort(key=lambda star: (-star[1], star[0]))
    return [name for name, brightness in found]`,
      tests: r`try_it(["Ladle", "Boot", "Wren"], "Ladle is brightest. Boot and Wren are level, so they go by name. Moth is too faint.", [("Wren", 3), [("Ladle", 9), [("Boot", 3)]], ("Moth", 1)], 2)
try_it(["Kite"], "A star exactly as bright as faintest still counts.", [("Kite", 4), ("Pin", 3)], 4)
try_it(["Deep"], "Keep unfolding, however many charts are inside each other.", [[[[[("Deep", 7)]]]]], 1)
try_it([], "A chart can be empty, and so can a chart inside it.", [[], [[]]], 0)
try_it(["C", "B", "A", "D"], "Sort all the stars together, not each folded chart on its own.", [("A", 2), [("B", 5), ("D", 1)], [("C", 8)]], 0)
try_it(["Ash", "Ash"], "Two stars can share a name. Keep them both.", [("Ash", 2), [("Ash", 6)]], 0)`,
      mistakes: [
        [">= faintest", "> faintest"],
        ["(-star[1], star[0])", "-star[1]"],
        ["(-star[1], star[0])", "(star[1], star[0])"],
        ["stars += unfold(item)", "stars += [star for star in item if not isinstance(star, list)]"],
        ["    found.sort(key=lambda star: (-star[1], star[0]))\n", ""],
      ],
    }),
    hints: [
      "Split it in two. First get every star out of the folds into one flat list. Then sort that list once, at the end.",
      "`isinstance(item, list)` tells a folded chart from a star. For a folded chart, call the same unfolding function on it and add what comes back. A small helper inside your function keeps the sorting out of the recursion.",
      "Collect the stars themselves, not only their names, because the sort needs the brightness. `key=lambda star: (-star[1], star[0])` puts bright before faint and breaks ties by name.",
    ],
    done: "A new lens, a clean brass tube, and the whole sky folded flat.",
    finished: "I looked, and there it was, just where she wrote it down. Three hundred years, and it hasn't moved. I may have, er, there's something in my eye. Probably the eyepiece.",
    look: "Dot scratched a note into the brass: Look down as well. Tonight there's a lamp in every window.",
  },
];
