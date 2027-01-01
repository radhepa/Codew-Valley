import type { Building } from "./types.ts";

// The Whistling Mill: the second building, taught with conditionals. Each
// challenge adds one stage of the mill model (ART.md, stage_01 … stage_14).
// Daria the miller arrives when the chapter opens and speaks lines that start
// with "Daria: ".
const r = String.raw;

// Shared check helpers, put in front of every challenge's checks. Conditionals
// are tested by running the program again with other starting values:
//   again(("wind = 14", "wind = 30"))  -> (variables, printed lines)
//   expect_when([("wind = 14", "wind = 30")], [lines...], "extra advice")
// A variant that crashes (say, a variable only made inside one branch) gives
// friendly feedback instead of tripping the checker.
const PRE = r`def again(*swaps):
    v = src
    for old, new in swaps:
        check(old in v, "Keep the line " + old + " exactly as it was in the starter, so the rune can try your program with other values.")
        v = v.replace(old, new, 1)
    try:
        return rerun(v)
    except Exception as e:
        when = " and ".join(new for old, new in swaps)
        check(False, "When " + when + ", your program crashes with " + type(e).__name__ + ": " + str(e) + ". Every path through your ifs has to work, not just today's.")

def expect_when(swaps, want, advice=""):
    vns, got = again(*swaps)
    nl = chr(10) + "  "
    when = " and ".join(new for old, new in swaps)
    msg = "If " + when + ", the rune expects:" + nl + nl.join(want) + chr(10) + "but your program printed:" + nl + (nl.join(got) if got else "(nothing)")
    if advice:
        msg = msg + chr(10) + advice
    check(got == want, msg)
    return vns

`;

export const MILL: Building = {
  id: "mill",
  name: "The Whistling Mill",
  blurb: "Bread needs flour, flour needs a mill, and a mill needs someone who can read the wind.",
  villager: { name: "Daria", model: "miller", arrives: "start" },
  opening: [
    "Daria: Hello there! Is this the tavern Bram won't stop talking about? He told everyone on the road his stew is wonderful.",
    "Daria: He also says it's lonely. Stew wants bread, bread wants flour, and flour wants a mill. I'm Daria. I'm a miller.",
    "Daria: Well. I had a mill. My family's, four generations of it, until a debt took it. Never mind that. I don't stay sad, I stay busy.",
    "Ssso you want to build a new one? Here? On our empty hill?",
    "Daria: Everyone on the road said one stubborn miller can't raise a mill alone. Good thing I'm not alone, then.",
    "Daria: A mill makes choices all day long. Too windy? Too wet? Enough grain? I can read the wind, but I can't read runes.",
    "Then we'll teach the rune stone to decide things. In Python that's called a **conditional**: *if* this, do that. Let's build The Whistling Mill!",
  ],
  finale: [
    "Daria: Listen... hear that? The sails are whistling. Oh, I've missed that sound.",
    "Daria: First flour of the valley! Bram! BRAM! Light the oven!",
    "Bram: Real flour? Give it here before you change your mind.",
    "Bram: ...There. The first loaf this valley has smelled in a very long time. Bit lopsided.",
    "Daria: It's lopsided because you kneaded it like it owed you money.",
    "Bram: And it'll taste all the better for it. Stew and bread on one table, founder. That's a proper supper.",
    "A tavern, a mill, two neighbours and warm bread. Do you know what that makes us? A **Hamlet**! Pip is very proud. Pip may be crying a little. It's the onions in the stew.",
  ],
  chatDuring: [
    "Daria: Wind's from the west today. Good milling wind. Not that I have a mill yet. Soon!",
    "Daria: Pip says Python reads the indents, like a recipe. The stirring goes under the step it belongs to.",
    "Daria: Bram told me to take a day off. I said if the sails aren't up, I'm not resting. He said what if you fall over? I said that's an else, and I don't plan on it.",
  ],
  chatAfter: [
    "Daria: Every morning I check the weather report your rune writes. It's never wrong. Well, unless the sky is.",
    "Daria: I set the old millstone by the door, runes facing out. Pip knew an awful lot about it, didn't Pip? And then suddenly had to go and check on the wheat.",
    "Daria: My family's mill had a blue door. This one's green. I think I like green. Don't tell my grandmother.",
    "Daria: If the wind's up, the sails go round. Else, I nap. Elif it's raining, I nap indoors.",
  ],
  chronicle: {
    title: "The Speaking Stones",
    text: [
      "By our second summer there were eleven of us, and the stones had learned to choose. *If* the wind was up, the mill turned. *Else* it rested, and so did the miller.",
      "The newcomers think the stones are magic. They are not. A stone does exactly what it is told, no more and no less, which is rarer than magic. All of the cleverness is in the telling, and the telling can be learned by anyone patient enough to be wrong a few times first.",
      "I carved the miller's questions into the millstone myself, so they would outlast the people who first asked them. Stone keeps a promise longer than we can.",
    ],
  },
  challenges: [
    {
      id: "m01-reading-the-wind",
      part: "Survey stakes",
      title: "Reading the Wind",
      topic: "comparisons",
      cost: { wood: 3, stone: 0 },
      intro: [
        "Daria: Before a single stone goes down, I read the wind. A mill on a still hill is just a very tall shed.",
        "Let's ask the rune stone some questions. A **comparison** like `wind < 5` answers with `True` or `False`.",
        "And remember: one `=` stores a value, two `==` asks \"are these equal?\".",
      ],
      codex: ["comparisons", "booleans"],
      quiz: {
        code: r`stakes = 8
print(stakes != 8)`,
        question: "What does this program show?",
        options: ["False", "True", "8", "SyntaxError"],
        answer: 0,
        why: "!= means \"is not equal to\". stakes IS equal to 8, so the answer is False.",
      },
      task: [
        "`good_wind`: True when `wind` is 10 or more.",
        "`ring_done`: True when `stakes_placed` equals `stakes_needed`.",
        "`too_strong`: True when `wind` is more than 25.",
        "Use comparisons, not the words True and False.",
      ],
      starter: r`wind = 14            # wind speed on the hill today
stakes_placed = 8
stakes_needed = 8

# good_wind =
# ring_done =
# too_strong =

print(f"Good wind: {good_wind}")
print(f"Ring done: {ring_done}")
print(f"Too strong: {too_strong}")
`,
      tests: PRE + r`for name in ["good_wind", "ring_done", "too_strong"]:
    check(name in ns, "Create the variable " + name + " before the print lines use it.")
    check(isinstance(ns[name], bool), name + " holds " + repr(ns[name]) + ", not True or False. Put a comparison on the right of the =. Remember: a single = stores a value, but == compares two values.")
check(ns["good_wind"] is True, "With wind 14, good_wind should be True. Which comparison means \"10 or more\"?")
check(ns["ring_done"] is True, "8 stakes placed and 8 needed, so ring_done should be True. Ask whether the two are equal.")
check(ns["too_strong"] is False, "Wind 14 is not more than 25, so too_strong should be False.")
expect_lines(["Good wind: True", "Ring done: True", "Too strong: False"])
expect_when([("wind = 14", "wind = 10")], ["Good wind: True", "Ring done: True", "Too strong: False"], "10 counts as good wind: \"10 or more\" is >=.")
expect_when([("wind = 14", "wind = 6")], ["Good wind: False", "Ring done: True", "Too strong: False"], "Compare wind with 10 instead of typing True.")
expect_when([("wind = 14", "wind = 30")], ["Good wind: True", "Ring done: True", "Too strong: True"], "Compare wind with 25 instead of typing False.")
expect_when([("wind = 14", "wind = 25")], ["Good wind: True", "Ring done: True", "Too strong: False"], "\"More than 25\" doesn't include 25 itself.")
expect_when([("stakes_placed = 8", "stakes_placed = 7")], ["Good wind: True", "Ring done: False", "Too strong: False"], "Compare stakes_placed with stakes_needed instead of typing True.")`,
      hints: [
        "Each variable stores the answer to a yes/no question. Write the question as a comparison on the right of `=`, and Python stores True or False.",
        "Translate the words: \"10 or more\" is `>= 10`, \"more than 25\" is `> 25`, and \"equals\" is `==` (two signs, because one `=` stores).",
        "`good_wind = wind >= 10`, `ring_done = stakes_placed == stakes_needed`, `too_strong = wind > 25`",
      ],
      solution: r`wind = 14
stakes_placed = 8
stakes_needed = 8
good_wind = wind >= 10
ring_done = stakes_placed == stakes_needed
too_strong = wind > 25
print(f"Good wind: {good_wind}")
print(f"Ring done: {ring_done}")
print(f"Too strong: {too_strong}")`,
      wrong: [r`wind = 14
stakes_placed = 8
stakes_needed = 8
good_wind = wind >= 10
ring_done = stakes_placed = stakes_needed
too_strong = wind > 25
print(f"Good wind: {good_wind}")
print(f"Ring done: {ring_done}")
print(f"Too strong: {too_strong}")`, r`wind = 14
stakes_placed = 8
stakes_needed = 8
good_wind = True
ring_done = True
too_strong = False
print(f"Good wind: {good_wind}")
print(f"Ring done: {ring_done}")
print(f"Too strong: {too_strong}")`, r`wind = 14
stakes_placed = 8
stakes_needed = 8
good_wind = wind > 10
ring_done = stakes_placed == stakes_needed
too_strong = wind > 25
print(f"Good wind: {good_wind}")
print(f"Ring done: {ring_done}")
print(f"Too strong: {too_strong}")`, r`wind = 14
stakes_placed = 8
stakes_needed = 8
good_wind = wind >= 10
ring_done = stakes_placed == stakes_needed
too_strong = wind > 25
print("Good wind: True")
print("Ring done: True")
print("Too strong: False")`],
      done: "Daria: Fourteen and steady from the west. Perfect! Stakes in, string pulled tight. That's a mill-shaped circle if ever I saw one.",
    },
    {
      id: "m02-first-stones",
      part: "Stone foundation",
      title: "If There's Enough Stone",
      topic: "if",
      cost: { wood: 0, stone: 5 },
      intro: [
        "Daria: The plinth is one big ring of stone. Half a plinth is worse than none, so we only start if the cart has enough.",
        "That's an **if**! `if` checks a condition. When it's True, Python runs the indented lines under it. When it's False, it skips them.",
        "The colon `:` at the end and the four spaces at the start of the inside lines are both important.",
      ],
      codex: ["if", "indentation"],
      quiz: {
        code: r`logs = 3
if logs > 5:
    print("Big pile")
print("Done")`,
        question: "What does this program show?",
        options: ["Done", "Big pile\nDone", "Big pile", "(nothing)"],
        answer: 0,
        why: "3 > 5 is False, so the indented line is skipped. print(\"Done\") isn't indented, so it always runs.",
      },
      task: [
        "If `stone` is at least `needed`:",
        "  print `Laying the plinth.` and take `needed` away from `stone`.",
        "Both of those lines go inside the if (indented).",
        "The last line, `Stone left: ...`, always prints.",
      ],
      starter: r`stone = 12      # stone in the cart
needed = 10     # stone the plinth needs

# If stone is at least needed:
#     print: Laying the plinth.
#     and take needed away from stone

print(f"Stone left: {stone}")
`,
      tests: PRE + r`expect_lines(["Laying the plinth.", "Stone left: 2"])
expect_when([("stone = 12", "stone = 7")], ["Stone left: 7"], "With too little stone nothing should be laid, and all 7 stone should still be left. Put both the print and the subtraction inside the if, indented under it, and print the stone variable at the end.")
expect_when([("stone = 12", "stone = 10")], ["Laying the plinth.", "Stone left: 0"], "Exactly enough is enough: \"at least\" is >=.")
expect_when([("needed = 10", "needed = 4")], ["Laying the plinth.", "Stone left: 8"], "Use the variable needed instead of typing 10.")`,
      hints: [
        "Read the task as a sentence: *if* there is at least as much stone as the plinth needs, *then* do two things. Only those two things depend on the answer.",
        "An if line is `if`, a comparison, then a colon: \"at least\" is `>=`. Every line that belongs to it is indented four spaces, and the subtraction works like `wood = wood - 8` did at the tavern.",
        "`if stone >= needed:` then, indented, `print(\"Laying the plinth.\")` and `stone = stone - needed`. The last print stays at the edge.",
      ],
      solution: r`stone = 12
needed = 10
if stone >= needed:
    print("Laying the plinth.")
    stone = stone - needed
print(f"Stone left: {stone}")`,
      wrong: [r`stone = 12
needed = 10
print("Laying the plinth.")
stone = stone - needed
print(f"Stone left: {stone}")`, r`stone = 12
needed = 10
if stone >= needed
    print("Laying the plinth.")
    stone = stone - needed
print(f"Stone left: {stone}")`, r`stone = 12
needed = 10
if stone >= needed:
    print("Laying the plinth.")
stone = stone - needed
print(f"Stone left: {stone}")`, r`stone = 12
needed = 10
if stone > needed:
    print("Laying the plinth.")
    stone = stone - needed
print(f"Stone left: {stone}")`, r`stone = 12
needed = 10
if stone >= needed:
    print("Laying the plinth.")
print("Stone left: 2")`],
      done: "Daria: A full ring, not a pebble short. You know, I've never seen stone lay itself before. I could get used to it.",
    },
    {
      id: "m03-wall-or-wait",
      part: "Lower tower",
      title: "Stack or Wait",
      topic: "if / else",
      cost: { wood: 0, stone: 6 },
      intro: [
        "Daria: The tower goes up one ring of stone at a time. But stack on wet mortar and the whole lot slumps like a sad pudding.",
        "When there are two choices, use **if / else**. `else:` has no condition; it runs whenever the `if` was False.",
      ],
      codex: ["else-elif", "if"],
      quiz: {
        code: r`rain = True
if rain:
    print("Cover the stones")
else:
    print("Keep building")`,
        question: "What does this program show?",
        options: ["Cover the stones", "Keep building", "Cover the stones\nKeep building", "(nothing)"],
        answer: 0,
        why: "rain is True, so the if block runs. The else block only runs when the if was False.",
      },
      task: [
        "If the mortar has dried for **4 hours or more**: print `Stack the next course.` and add 1 to `wall_height`.",
        "Otherwise (`else`): print `Wait for the mortar to dry.`",
        "The height line always prints at the end.",
      ],
      starter: r`wall_height = 2     # metres of wall so far
hours_dried = 5     # how long the mortar has been drying

# If the mortar has dried for 4 hours or more:
#     print: Stack the next course.
#     and add 1 to wall_height
# Otherwise:
#     print: Wait for the mortar to dry.

print(f"Wall height: {wall_height} m")
`,
      tests: PRE + r`expect_lines(["Stack the next course.", "Wall height: 3 m"])
expect_when([("hours_dried = 5", "hours_dried = 2")], ["Wait for the mortar to dry.", "Wall height: 2 m"], "When the mortar is still wet, only the else part should run.")
expect_when([("hours_dried = 5", "hours_dried = 4")], ["Stack the next course.", "Wall height: 3 m"], "4 hours is enough: \"4 or more\" is >= 4.")
expect_when([("wall_height = 2", "wall_height = 1")], ["Stack the next course.", "Wall height: 2 m"], "Add 1 to wall_height (wall_height = wall_height + 1) instead of setting it to 3.")
check("else" in src, "Use else: for the \"otherwise\" part.")`,
      hints: [
        "Two paths, and exactly one of them runs: dry enough, or not yet. The question to ask is about `hours_dried` and the number 4.",
        "`if hours_dried >= 4:` with its two indented lines. Then `else:` lines up with the `if` (no spaces before it) and has no condition. Its own line is indented under it.",
        "`if hours_dried >= 4:` / `    print(\"Stack the next course.\")` / `    wall_height = wall_height + 1` / `else:` / `    print(\"Wait for the mortar to dry.\")`",
      ],
      solution: r`wall_height = 2
hours_dried = 5
if hours_dried >= 4:
    print("Stack the next course.")
    wall_height = wall_height + 1
else:
    print("Wait for the mortar to dry.")
print(f"Wall height: {wall_height} m")`,
      wrong: [r`wall_height = 2
hours_dried = 5
if hours_dried >= 4:
    print("Stack the next course.")
    wall_height = wall_height + 1
print(f"Wall height: {wall_height} m")`, r`wall_height = 2
hours_dried = 5
if hours_dried >= 4:
    print("Stack the next course.")
    wall_height = wall_height + 1
else hours_dried < 4:
    print("Wait for the mortar to dry.")
print(f"Wall height: {wall_height} m")`, r`wall_height = 2
hours_dried = 5
if hours_dried > 4:
    print("Stack the next course.")
    wall_height = wall_height + 1
else:
    print("Wait for the mortar to dry.")
print(f"Wall height: {wall_height} m")`, r`wall_height = 2
hours_dried = 5
if hours_dried >= 4:
    print("Stack the next course.")
    wall_height = 3
else:
    print("Wait for the mortar to dry.")
print(f"Wall height: {wall_height} m")`, r`wall_height = 2
hours_dried = 5
if hours_dried >= 4:
    print("Stack the next course.")
    wall_height = wall_height + 1
print("Wait for the mortar to dry.")
print(f"Wall height: {wall_height} m")`],
      done: "Daria: Three metres of good grey stone, and not one slump. My old mill leaned. This one won't.",
    },
    {
      id: "m04-tower-weather",
      part: "Upper tower",
      title: "Three Kinds of Wind",
      topic: "elif",
      cost: { wood: 2, stone: 6 },
      intro: [
        "Up top, the wind matters even more. Daria has three rules for the scaffold, and only **one** should ever be followed.",
        "For more than two choices, use **elif** (\"else if\"). Python checks each condition from the top and runs only the **first** one that's True.",
        "Daria: So put the scariest wind first. Trust me.",
      ],
      codex: ["else-elif"],
      quiz: {
        code: r`score = 7
if score > 5:
    print("A")
elif score > 3:
    print("B")
else:
    print("C")`,
        question: "What does this program show?",
        options: ["A", "A\nB", "B", "C"],
        answer: 0,
        why: "7 > 3 is True too, but in an if / elif / else chain only the first True branch runs. The rest are skipped.",
      },
      task: [
        "If `wind` is 30 or more: print `Too windy. Everyone off the tower!`",
        "Else, if `wind` is 15 or more: print `Lay stones from the inside.`",
        "Otherwise: print `Raise the timber band.`",
      ],
      starter: r`wind = 18    # wind speed up on the scaffold

# If wind is 30 or more:          print Too windy. Everyone off the tower!
# Else, if wind is 15 or more:    print Lay stones from the inside.
# Otherwise:                      print Raise the timber band.
`,
      tests: PRE + r`expect_lines(["Lay stones from the inside."])
expect_when([("wind = 18", "wind = 35")], ["Too windy. Everyone off the tower!"], "Exactly one line should print, and it should change with the wind. Check the strongest wind first: an elif is only tried when everything above it was False.")
expect_when([("wind = 18", "wind = 30")], ["Too windy. Everyone off the tower!"], "30 is already too windy: \"30 or more\" is >= 30.")
expect_when([("wind = 18", "wind = 15")], ["Lay stones from the inside."], "15 counts: \"15 or more\" is >= 15.")
expect_when([("wind = 18", "wind = 5")], ["Raise the timber band."], "A gentle wind should reach the else.")
check("elif" in src, "Use elif for the middle case.")`,
      hints: [
        "Only one rule may ever be followed, so this is one chain, not three separate ifs. Which wind is the scariest? Python tries the branches top to bottom.",
        "`if ...:`, `elif ...:`, `else:`, each ending with a colon and each with its print indented. Put `wind >= 30` first: if `wind >= 15` came first, a gale of 35 would stop there.",
        "`if wind >= 30:` / `elif wind >= 15:` / `else:`, each with its own indented print.",
      ],
      solution: r`wind = 18
if wind >= 30:
    print("Too windy. Everyone off the tower!")
elif wind >= 15:
    print("Lay stones from the inside.")
else:
    print("Raise the timber band.")`,
      wrong: [r`wind = 18
if wind >= 15:
    print("Lay stones from the inside.")
elif wind >= 30:
    print("Too windy. Everyone off the tower!")
else:
    print("Raise the timber band.")`, r`wind = 18
if wind >= 30:
    print("Too windy. Everyone off the tower!")
if wind >= 15:
    print("Lay stones from the inside.")
else:
    print("Raise the timber band.")`, r`wind = 18
if wind >= 30:
    print("Too windy. Everyone off the tower!")
else if wind >= 15:
    print("Lay stones from the inside.")
else:
    print("Raise the timber band.")`, r`wind = 18
print("Lay stones from the inside.")`, r`wind = 18
if wind > 30:
    print("Too windy. Everyone off the tower!")
elif wind >= 15:
    print("Lay stones from the inside.")
else:
    print("Raise the timber band.")`],
      done: "Daria: Six and a half metres, and a timber band to hold her together. From up here I can see Bram waving a ladle.",
    },
    {
      id: "m05-knock-knock",
      part: "Door",
      title: "The Miller's Word",
      topic: "comparing text",
      cost: { wood: 4, stone: 1 },
      intro: [
        "Daria: Every mill door I've ever had opens for one word: **wheat**. Old millers' custom. Keeps the crows guessing.",
        "But visitors say it every which way: `WHEAT`, `Wheat`, ` wheat `. To Python those are all different strings!",
        "Tidy the text first with `.strip()` and `.lower()`, then compare.",
      ],
      codex: ["comparisons", "string-methods"],
      quiz: {
        code: r`print("Daria".lower() == "daria")`,
        question: "What does this program show?",
        options: ["True", "False", "daria", "Daria"],
        answer: 0,
        why: "\"Daria\".lower() is \"daria\", and \"daria\" == \"daria\" is True. Without .lower(), the capital D would make them different.",
      },
      task: [
        "`word`: `spoken` with the spaces at both ends removed, in lowercase.",
        "If `word` is `\"wheat\"`: print `The door swings open.`",
        "Otherwise: print `The door stays shut.`",
      ],
      starter: r`spoken = "  WHEAT "   # what the visitor said at the door

# word =     (spoken, tidied up: no spaces at the ends, all lowercase)

# If word is "wheat":  print The door swings open.
# Otherwise:           print The door stays shut.
`,
      tests: PRE + r`check("word" in ns, "Make a variable word: spoken without the outside spaces, in lowercase.")
check(isinstance(ns["word"], str), "word isn't text. Did you forget the () after a method? It's .lower(), not .lower")
check(ns["word"].strip() == ns["word"], "word is " + repr(ns["word"]) + ". It still has spaces at the ends. Which method trims them?")
check(ns["word"] == ns["word"].lower(), "word is " + repr(ns["word"]) + ". It still has capital letters. Which method makes every letter small?")
check(ns["word"] == "wheat", "word should be \"wheat\" but it is " + repr(ns["word"]) + ". Build it from spoken.")
expect_lines(["The door swings open."])
expect_when([('spoken = "  WHEAT "', 'spoken = "Wheat"')], ["The door swings open."])
expect_when([('spoken = "  WHEAT "', 'spoken = "wHeAt   "')], ["The door swings open."], "Compare the tidied word, not spoken.")
expect_when([('spoken = "  WHEAT "', 'spoken = "barley"')], ["The door stays shut."], "Only the miller's word opens the door. Use if / else with word == \"wheat\".")`,
      hints: [
        "Two clean-up jobs come first: take off the outside spaces, and make every letter small. Only then compare. There's a string method for each job.",
        "Methods can be chained, left to right: `.strip()` then `.lower()`, both on `spoken`. Compare the result with `==` and an all-lowercase `\"wheat\"`.",
        "`word = spoken.strip().lower()` then `if word == \"wheat\":` print the open line, `else:` print the shut line.",
      ],
      solution: r`spoken = "  WHEAT "
word = spoken.strip().lower()
if word == "wheat":
    print("The door swings open.")
else:
    print("The door stays shut.")`,
      wrong: [r`spoken = "  WHEAT "
word = spoken.lower()
if word == "wheat":
    print("The door swings open.")
else:
    print("The door stays shut.")`, r`spoken = "  WHEAT "
word = spoken.strip().lower
if word == "wheat":
    print("The door swings open.")
else:
    print("The door stays shut.")`, r`spoken = "  WHEAT "
word = spoken.strip().lower()
if word = "wheat":
    print("The door swings open.")
else:
    print("The door stays shut.")`, r`spoken = "  WHEAT "
word = spoken.strip().lower()
if word == "Wheat":
    print("The door swings open.")
else:
    print("The door stays shut.")`, r`spoken = "  WHEAT "
word = spoken.strip().lower()
print("The door swings open.")`],
      done: "Daria: \"Wheat!\" And it swings right open. Oh, it's a lovely door. Round at the top, like a loaf.",
    },
    {
      id: "m06-shutters",
      part: "Windows",
      title: "Shutters and Candles",
      topic: "and / or",
      cost: { wood: 3, stone: 2 },
      intro: [
        "Daria: Little windows, with shutters. Shut them when it rains **or** when the wind howls. Either one is reason enough.",
        "Daria: And in the evening I put a candle in the window, but only if it's dark **and** I have a candle. Learned that one the hard way.",
        "`or` is True when at least one side is True. `and` needs both sides True.",
      ],
      codex: ["logic"],
      quiz: {
        code: r`wind = 30
rain = False
print(rain or wind > 25)`,
        question: "What does this program show?",
        options: ["True", "False", "30", "rain"],
        answer: 0,
        why: "rain is False, but wind > 25 is True, and or only needs one True side.",
      },
      task: [
        "If it is `raining` **or** the `wind` is over 25: print `Shutters closed.` Otherwise print `Shutters open.`",
        "Then, if the `hour` is 18 or later **and** there is at least one candle: print `A candle in the window.`",
      ],
      starter: r`raining = False
wind = 12
hour = 19       # 0 is midnight, 13 is one in the afternoon
candles = 3

# 1. The shutters
# 2. The candle
`,
      tests: PRE + r`expect_lines(["Shutters open.", "A candle in the window."])
expect_when([("raining = False", "raining = True")], ["Shutters closed.", "A candle in the window."], "Rain alone is reason enough to close them: join the two conditions with or.")
expect_when([("wind = 12", "wind = 30")], ["Shutters closed.", "A candle in the window."], "A howling wind alone is reason enough too.")
expect_when([("wind = 12", "wind = 25")], ["Shutters open.", "A candle in the window."], "\"Over 25\" means more than 25: wind > 25.")
expect_when([("hour = 19", "hour = 12")], ["Shutters open."], "No candle at noon: the hour must be 18 or later.")
expect_when([("hour = 19", "hour = 18")], ["Shutters open.", "A candle in the window."], "\"18 or later\" includes 18: hour >= 18.")
expect_when([("candles = 3", "candles = 0")], ["Shutters open."], "No candles, no candle in the window. Both things must be true: join them with and.")
expect_when([("candles = 3", "candles = 1")], ["Shutters open.", "A candle in the window."], "\"At least one\" includes exactly one.")`,
      hints: [
        "These are two separate decisions, so two separate ifs. The shutters always say something (open or closed), so that if needs an else. The candle line either prints or doesn't, so no else.",
        "Shutters: either reason is enough, so `or`. Candle: both must be true, so `and`. Each side must be a whole question on its own, like `wind > 25`. `raining` is already True or False, so it can stand alone.",
        "`if raining or wind > 25:` closed, `else:` open. Then `if hour >= 18 and candles > 0:` print the candle line.",
      ],
      solution: r`raining = False
wind = 12
hour = 19
candles = 3
if raining or wind > 25:
    print("Shutters closed.")
else:
    print("Shutters open.")
if hour >= 18 and candles > 0:
    print("A candle in the window.")`,
      wrong: [r`raining = False
wind = 12
hour = 19
candles = 3
if raining and wind > 25:
    print("Shutters closed.")
else:
    print("Shutters open.")
if hour >= 18 and candles > 0:
    print("A candle in the window.")`, r`raining = False
wind = 12
hour = 19
candles = 3
if raining or wind > 25:
    print("Shutters closed.")
else:
    print("Shutters open.")
if hour >= 18 or candles > 0:
    print("A candle in the window.")`, r`raining = False
wind = 12
hour = 19
candles = 3
if wind or raining > 25:
    print("Shutters closed.")
else:
    print("Shutters open.")
if hour >= 18 and candles > 0:
    print("A candle in the window.")`, r`raining = False
wind = 12
hour = 19
candles = 3
if raining or wind > 25:
    print("Shutters closed.")
else:
    print("Shutters open.")
print("A candle in the window.")`],
      done: "Daria: Shutters that know when to close. And look, a candle. Now it feels like somebody lives here.",
    },
    {
      id: "m07-gallery",
      part: "Gallery",
      title: "Not Yet, Daria!",
      topic: "not",
      cost: { wood: 5, stone: 0 },
      intro: [
        "A wooden balcony ring, the **gallery**, goes around the tower. Daria keeps trying to step out onto it before it's finished.",
        "Daria: I just want to see the view!",
        "`not` flips True to False and False to True. `if not ready:` reads just like English: if it's not ready...",
      ],
      codex: ["logic"],
      quiz: {
        code: r`print(not 5 > 3)`,
        question: "What does this program show?",
        options: ["False", "True", "5", "SyntaxError"],
        answer: 0,
        why: "5 > 3 is worked out first (True), then not flips it to False.",
      },
      task: [
        "`ready`: True when `railing_done` is True **and** `boards` is at least `needed`.",
        "If the gallery is **not** ready: print `Keep off the gallery, Daria!` Otherwise print `Step out and enjoy the view.`",
        "Use `if not ready:`.",
      ],
      starter: r`railing_done = False
boards = 18
needed = 16

# ready =

print(f"Ready: {ready}")
# Now the if not ready: ... else: ...
`,
      tests: PRE + r`check("ready" in ns, "Make a variable called ready (True or False) before the Ready: line prints it.")
check(isinstance(ns["ready"], bool), "ready should be True or False, but it is " + repr(ns["ready"]) + ". Build it from railing_done and a comparison of boards with needed.")
check(ns["ready"] is False, "The railing isn't done, so ready should be False. Both things must be true for the gallery to be ready.")
expect_lines(["Ready: False", "Keep off the gallery, Daria!"])
expect_when([("railing_done = False", "railing_done = True")], ["Ready: True", "Step out and enjoy the view."], "Railing done and 18 boards: the gallery is ready.")
expect_when([("railing_done = False", "railing_done = True"), ("boards = 18", "boards = 10")], ["Ready: False", "Keep off the gallery, Daria!"], "A railing with too few boards still isn't ready.")
expect_when([("railing_done = False", "railing_done = True"), ("boards = 18", "boards = 16")], ["Ready: True", "Step out and enjoy the view."], "16 boards is enough: \"at least\" is >=.")
check("if not" in src, "Use not to flip ready: if not ready:")`,
      hints: [
        "ready is one True/False made of two facts: is the railing done, and are there enough boards? Which word joins two facts that must both be true?",
        "`railing_done` is already True or False. \"Enough boards\" is a comparison: `boards >= needed`. Join them with `and`. Then `if not ready:` runs its block when ready is False.",
        "`ready = railing_done and boards >= needed`, then `if not ready:` print the keep-off line, `else:` print the view line.",
      ],
      solution: r`railing_done = False
boards = 18
needed = 16
ready = railing_done and boards >= needed
print(f"Ready: {ready}")
if not ready:
    print("Keep off the gallery, Daria!")
else:
    print("Step out and enjoy the view.")`,
      wrong: [r`railing_done = False
boards = 18
needed = 16
ready = railing_done and boards >= needed
print(f"Ready: {ready}")
if not ready:
    print("Step out and enjoy the view.")
else:
    print("Keep off the gallery, Daria!")`, r`railing_done = False
boards = 18
needed = 16
ready = railing_done or boards >= needed
print(f"Ready: {ready}")
if not ready:
    print("Keep off the gallery, Daria!")
else:
    print("Step out and enjoy the view.")`, r`railing_done = False
boards = 18
needed = 16
ready = railing_done and boards >= needed
print(f"Ready: {ready}")
if ready == False:
    print("Keep off the gallery, Daria!")
else:
    print("Step out and enjoy the view.")`, r`railing_done = False
boards = 18
needed = 16
ready = not railing_done and boards >= needed
print(f"Ready: {ready}")
if not ready:
    print("Keep off the gallery, Daria!")
else:
    print("Step out and enjoy the view.")`, r`railing_done = False
boards = 18
needed = 16
ready = railing_done and boards >= needed
print(f"Ready: {ready}")
if not ready
    print("Keep off the gallery, Daria!")
else:
    print("Step out and enjoy the view.")`],
      done: "Daria: NOW can I go out? ...Oh. Oh, the whole valley. The tavern, the pond, the hills going blue. Worth the wait.",
    },
    {
      id: "m08-cap-shingles",
      part: "Cap",
      title: "What's in the Cart?",
      topic: "in",
      cost: { wood: 5, stone: 1 },
      intro: [
        "The cap is the mill's hat. It needs shingles and tar. Daria packed the cart this morning. Probably.",
        "Daria: I definitely packed... things.",
        "`\"rope\" in cart` is True when the text `rope` appears anywhere inside `cart`. And `not in` asks the opposite.",
      ],
      codex: ["in"],
      quiz: {
        code: r`cart = "oats, honey, star anise"
print("tar" in cart)`,
        question: "What does this program show?",
        options: ["True", "False", "tar", "TypeError"],
        answer: 0,
        why: "in looks for those letters anywhere in the text, and \"star\" has \"tar\" hiding inside it!",
      },
      task: [
        "`has_shingles`: whether `\"shingles\"` is in `cart`. `has_tar`: whether `\"tar\"` is in `cart`.",
        "If both are packed: print `Up to the cap we go!`",
        "Else, if `\"tar\"` is **not in** the cart: print `Pip, fetch the tar!`",
        "Otherwise: print `Pip, fetch the shingles!`",
      ],
      starter: r`cart = "shingles, nails, rope, cheese sandwich"

# has_shingles =
# has_tar =

# Then one if / elif / else chain for what Daria says:
`,
      tests: PRE + r`for name in ["has_shingles", "has_tar"]:
    check(name in ns, "Create the variable " + name + ".")
    check(isinstance(ns[name], bool), name + " should be True or False, but it is " + repr(ns[name]) + ". Use in, like: \"tar\" in cart")
check(ns["has_shingles"] is True, "\"shingles\" is in the cart, so has_shingles should be True.")
check(ns["has_tar"] is False, "There's no tar in the cart, so has_tar should be False.")
expect_lines(["Pip, fetch the tar!"])
expect_when([('cart = "shingles, nails, rope, cheese sandwich"', 'cart = "shingles, tar, nails"')], ["Up to the cap we go!"], "With shingles and tar both in the cart, it's time to go up. Look inside cart with in (all lowercase: \"tar\").")
expect_when([('cart = "shingles, nails, rope, cheese sandwich"', 'cart = "tar, rope"')], ["Pip, fetch the shingles!"], "Tar is packed here, so it's the shingles that are missing.")
expect_when([('cart = "shingles, nails, rope, cheese sandwich"', 'cart = "rope, nails"')], ["Pip, fetch the tar!"], "When both are missing, the elif (tar not in cart) comes first.")
check(" in cart" in src, "Use in to look inside the cart, like: \"tar\" in cart")`,
      hints: [
        "`in` answers a yes/no question about text: is this little piece anywhere inside that bigger one? Store each answer, then let the if chain read them.",
        "`has_tar = \"tar\" in cart` stores True or False (same idea for shingles). Both packed is `has_shingles and has_tar`, and the elif asks `\"tar\" not in cart`.",
        "`if has_shingles and has_tar:` / `elif \"tar\" not in cart:` / `else:`, each with its print.",
      ],
      solution: r`cart = "shingles, nails, rope, cheese sandwich"
has_shingles = "shingles" in cart
has_tar = "tar" in cart
if has_shingles and has_tar:
    print("Up to the cap we go!")
elif "tar" not in cart:
    print("Pip, fetch the tar!")
else:
    print("Pip, fetch the shingles!")`,
      wrong: [r`cart = "shingles, nails, rope, cheese sandwich"
has_shingles = "shingles" in cart
has_tar = cart == "tar"
if has_shingles and has_tar:
    print("Up to the cap we go!")
elif "tar" not in cart:
    print("Pip, fetch the tar!")
else:
    print("Pip, fetch the shingles!")`, r`cart = "shingles, nails, rope, cheese sandwich"
has_shingles = "shingles" in cart
has_tar = "Tar" in cart
if has_shingles and has_tar:
    print("Up to the cap we go!")
elif not has_tar:
    print("Pip, fetch the tar!")
else:
    print("Pip, fetch the shingles!")`, r`cart = "shingles, nails, rope, cheese sandwich"
has_shingles = "shingles" in cart
has_tar = "tar" in cart
if has_shingles or has_tar:
    print("Up to the cap we go!")
elif "tar" not in cart:
    print("Pip, fetch the tar!")
else:
    print("Pip, fetch the shingles!")`, r`cart = "shingles, nails, rope, cheese sandwich"
has_shingles = "shingles" in cart
has_tar = "tar" in cart
if has_shingles and has_tar:
    print("Up to the cap we go!")
elif "tar" in cart:
    print("Pip, fetch the tar!")
else:
    print("Pip, fetch the shingles!")`, r`cart = "shingles, nails, rope, cheese sandwich"
has_shingles = "shingles" in cart
has_tar = "tar" in cart
print("Pip, fetch the tar!")`],
      done: "Ssso heavy, that tar pot. Pip has no arms, you know, so Pip shouted encouragement. Anyway, the cap is on and it's very handsome.",
    },
    {
      id: "m09-windshaft",
      part: "Windshaft",
      title: "Grease and Brakes",
      topic: "nested ifs",
      cost: { wood: 6, stone: 0 },
      intro: [
        "The windshaft is the big axle that pokes out of the cap. The sails will hang on it. Daria checks it in a very particular order.",
        "Daria: First, is the brake off? If it's on, nothing else matters. **Then**, and only then, is there enough grease?",
        "A question inside a question is a **nested if**: an `if` indented inside another `if`.",
      ],
      codex: ["nested-if", "indentation"],
      quiz: {
        code: r`dry = True
warm = False
if dry:
    if warm:
        print("Plant")
    else:
        print("Wait")`,
        question: "What does this program show?",
        options: ["Wait", "Plant", "Plant\nWait", "(nothing)"],
        answer: 0,
        why: "dry is True, so Python goes inside. There, warm is False, so the inner else runs.",
      },
      task: [
        "If the brake is **not** on:",
        "  if `grease` is 2 or more, print `The shaft turns smoothly.`; otherwise print `Squeak! Needs more grease.`",
        "Otherwise (the brake is on): print `The brake is on. Nothing moves.`",
      ],
      starter: r`brake_on = False
grease = 3      # spoonfuls of grease on the shaft

# Daria's order: the brake first. The grease only matters once the brake is off.
`,
      tests: PRE + r`expect_lines(["The shaft turns smoothly."])
expect_when([("grease = 3", "grease = 1")], ["Squeak! Needs more grease."], "Too little grease should squeak. The inner else belongs to the grease check, so it is indented to line up with the inner if.")
expect_when([("grease = 3", "grease = 2")], ["The shaft turns smoothly."], "2 spoonfuls is enough: \"2 or more\" is >= 2.")
expect_when([("brake_on = False", "brake_on = True")], ["The brake is on. Nothing moves."], "With the brake on, only the brake line should print.")
expect_when([("brake_on = False", "brake_on = True"), ("grease = 3", "grease = 1")], ["The brake is on. Nothing moves."], "With the brake on, the grease doesn't matter at all. The grease check goes inside the brake check.")
nested = False
for line in src.splitlines():
    if line[:1] in (" ", chr(9)) and line.strip().startswith("if "):
        nested = True
check(nested, "Put the grease check inside the brake check: an if indented under if not brake_on:")`,
      hints: [
        "Ask the brake question first. The grease question only makes sense when the brake is off, so the whole grease if/else lives *inside* the brake if's block.",
        "The outer pair is `if not brake_on:` and its `else:`, both at the edge. Inside it, `if grease >= 2:` and its `else:` are indented 4 spaces, and their prints 8.",
        "`if not brake_on:` / `    if grease >= 2:` / `        print(...)` / `    else:` / `        print(...)` / `else:` / `    print(\"The brake is on. Nothing moves.\")`",
      ],
      solution: r`brake_on = False
grease = 3
if not brake_on:
    if grease >= 2:
        print("The shaft turns smoothly.")
    else:
        print("Squeak! Needs more grease.")
else:
    print("The brake is on. Nothing moves.")`,
      wrong: [r`brake_on = False
grease = 3
if brake_on:
    print("The brake is on. Nothing moves.")
if grease >= 2:
    print("The shaft turns smoothly.")
else:
    print("Squeak! Needs more grease.")`, r`brake_on = False
grease = 3
if not brake_on:
    if grease >= 2:
        print("The shaft turns smoothly.")
else:
    print("Squeak! Needs more grease.")`, r`brake_on = False
grease = 3
if not brake_on:
    if grease > 2:
        print("The shaft turns smoothly.")
    else:
        print("Squeak! Needs more grease.")
else:
    print("The brake is on. Nothing moves.")`, r`brake_on = False
grease = 3
if not brake_on:
if grease >= 2:
    print("The shaft turns smoothly.")
else:
    print("Squeak! Needs more grease.")`, r`brake_on = False
grease = 3
if brake_on:
    if grease >= 2:
        print("The shaft turns smoothly.")
    else:
        print("Squeak! Needs more grease.")
else:
    print("The brake is on. Nothing moves.")`],
      done: "Daria: Not a squeak. Listen to it hum! ...Pip, are your scales glowing? No? Huh. Must be the light up here.",
    },
    {
      id: "m10-sails",
      part: "Sails",
      title: "Sails Up!",
      topic: "truthiness and %",
      cost: { wood: 6, stone: 0 },
      intro: [
        "The big moment: four lattice sails, dressed in cloth. Daria sews the cloths in **pairs**, so an odd one out means a wobbly sail.",
        "To test for even, think about `%`, the remainder: `cloths % 2` is what's left after making pairs.",
        "And a secret: values can stand in for True or False. An empty string `\"\"` and the number `0` count as False; anything else counts as True. That's called **truthiness**.",
      ],
      codex: ["truthiness", "math"],
      quiz: {
        code: r`name = ""
if name:
    print("Hello")
else:
    print("Nobody here")`,
        question: "What does this program show?",
        options: ["Nobody here", "Hello", "(nothing)", "SyntaxError"],
        answer: 0,
        why: "An empty string counts as False, so the else runs. Any string with something in it would count as True.",
      },
      task: [
        "If `cloths` is even: print `The cloths pair up nicely.` Otherwise: `One cloth is left over.`",
        "If there is a `helper` (any name): print `<helper> holds the ladder.` Otherwise: `Nobody holds the ladder. Wait for help.`",
        "If there is any `wind` (not 0): print `The sails begin to turn!` Otherwise: `Not a breath of wind.`",
      ],
      starter: r`cloths = 6        # sail cloths Daria sewed
helper = "Pip"    # who holds the ladder ("" means nobody)
wind = 9          # wind speed (0 means no wind at all)

# 1. The cloths
# 2. The ladder
# 3. The wind
`,
      tests: PRE + r`expect_lines(["The cloths pair up nicely.", "Pip holds the ladder.", "The sails begin to turn!"])
expect_when([("cloths = 6", "cloths = 7")], ["One cloth is left over.", "Pip holds the ladder.", "The sails begin to turn!"], "An even number leaves nothing over when you make pairs: its remainder after dividing by 2 is 0.")
expect_when([("cloths = 6", "cloths = 4")], ["The cloths pair up nicely.", "Pip holds the ladder.", "The sails begin to turn!"], "4 is even too. Test the remainder instead of a single number.")
expect_when([('helper = "Pip"', 'helper = "Daria"')], ["The cloths pair up nicely.", "Daria holds the ladder.", "The sails begin to turn!"], "Put the helper's name into the line with an f-string, so it changes when helper does.")
expect_when([('helper = "Pip"', 'helper = ""')], ["The cloths pair up nicely.", "Nobody holds the ladder. Wait for help.", "The sails begin to turn!"], "An empty name counts as False, so if helper: is all you need.")
expect_when([("wind = 9", "wind = 0")], ["The cloths pair up nicely.", "Pip holds the ladder.", "Not a breath of wind."], "0 counts as False, so if wind: skips to the else.")
check("%" in src, "Use % (the remainder) to test for even.")`,
      hints: [
        "Three separate checks, each an if with an else. Only the first needs maths. The other two can use a value straight as the condition: an empty name and 0 count as False.",
        "`cloths % 2` is 0 for even numbers and 1 for odd ones, so compare it with 0. `if helper:` is True for any name and False for `\"\"`. `if wind:` is False only for 0. Don't write `== True`!",
        "`if cloths % 2 == 0:` ... `if helper:` with `print(f\"{helper} holds the ladder.\")` ... `if wind:` ... each with an else.",
      ],
      solution: r`cloths = 6
helper = "Pip"
wind = 9
if cloths % 2 == 0:
    print("The cloths pair up nicely.")
else:
    print("One cloth is left over.")
if helper:
    print(f"{helper} holds the ladder.")
else:
    print("Nobody holds the ladder. Wait for help.")
if wind:
    print("The sails begin to turn!")
else:
    print("Not a breath of wind.")`,
      wrong: [r`cloths = 6
helper = "Pip"
wind = 9
if cloths / 2 == 0:
    print("The cloths pair up nicely.")
else:
    print("One cloth is left over.")
if helper:
    print(f"{helper} holds the ladder.")
else:
    print("Nobody holds the ladder. Wait for help.")
if wind:
    print("The sails begin to turn!")
else:
    print("Not a breath of wind.")`, r`cloths = 6
helper = "Pip"
wind = 9
if cloths % 2 == 0:
    print("The cloths pair up nicely.")
else:
    print("One cloth is left over.")
if helper == True:
    print(f"{helper} holds the ladder.")
else:
    print("Nobody holds the ladder. Wait for help.")
if wind:
    print("The sails begin to turn!")
else:
    print("Not a breath of wind.")`, r`cloths = 6
helper = "Pip"
wind = 9
if cloths % 2 == 0:
    print("The cloths pair up nicely.")
else:
    print("One cloth is left over.")
if helper:
    print("{helper} holds the ladder.")
else:
    print("Nobody holds the ladder. Wait for help.")
if wind:
    print("The sails begin to turn!")
else:
    print("Not a breath of wind.")`, r`cloths = 6
helper = "Pip"
wind = 9
if cloths % 2:
    print("The cloths pair up nicely.")
else:
    print("One cloth is left over.")
if helper:
    print(f"{helper} holds the ladder.")
else:
    print("Nobody holds the ladder. Wait for help.")
if wind:
    print("The sails begin to turn!")
else:
    print("Not a breath of wind.")`, r`cloths = 6
helper = "Pip"
wind = 9
if cloths % 2 == 0:
    print("The cloths pair up nicely.")
else:
    print("One cloth is left over.")
print("Pip holds the ladder.")
if wind:
    print("The sails begin to turn!")
else:
    print("Not a breath of wind.")`, r`cloths = 6
helper = "Pip"
wind = 9
if cloths == 6:
    print("The cloths pair up nicely.")
else:
    print("One cloth is left over.")
if helper:
    print(f"{helper} holds the ladder.")
else:
    print("Nobody holds the ladder. Wait for help.")
if wind:
    print("The sails begin to turn!")
else:
    print("Not a breath of wind.")`],
      done: "Daria: They're turning... they're TURNING! Hear that whistle? That's the sound of a mill that means it.",
    },
    {
      id: "m11-field",
      part: "Field",
      title: "Just Right Soil",
      topic: "chained comparisons",
      cost: { wood: 3, stone: 2 },
      intro: [
        "A mill needs wheat, and wheat needs a field. Daria crumbles a handful of soil and frowns at it like a picky aunt.",
        "Daria: Too dry and the seed blows away. Too wet and it rots. It has to be **between**.",
        "Python can check a range in one go, like `1 <= day <= 7`. That's a **chained comparison**: the value sits in the middle, the edges on either side.",
      ],
      codex: ["chained"],
      quiz: {
        code: r`x = 5
print(1 < x < 4)`,
        question: "What does this program show?",
        options: ["False", "True", "5", "SyntaxError"],
        answer: 0,
        why: "1 < x < 4 means 1 < x and x < 4. 1 < 5 is True, but 5 < 4 is False, so the whole thing is False.",
      },
      task: [
        "If `moisture` is from 30 to 60 (both included): print `Perfect for tilling.`",
        "Else, if it is below 30: print `Too dry. Water the rows first.` Otherwise: `Too muddy. Wait a day.`",
        "`good_temp`: True when `temperature` is from 8 to 25 (both included).",
        "Write each range as one chained comparison.",
      ],
      starter: r`moisture = 45      # how damp the soil is, 0 to 100
temperature = 14   # degrees

# 1. The soil: one if / elif / else
# 2. good_temp =

print(f"Good for sowing: {good_temp}")
`,
      tests: PRE + r`import re
expect_lines(["Perfect for tilling.", "Good for sowing: True"])
expect_when([("moisture = 45", "moisture = 30")], ["Perfect for tilling.", "Good for sowing: True"], "30 is included in the range. < leaves the edge out; <= keeps it in.")
expect_when([("moisture = 45", "moisture = 60")], ["Perfect for tilling.", "Good for sowing: True"], "60 is included in the range too.")
expect_when([("moisture = 45", "moisture = 29")], ["Too dry. Water the rows first.", "Good for sowing: True"], "Below 30 is too dry.")
expect_when([("moisture = 45", "moisture = 61")], ["Too muddy. Wait a day.", "Good for sowing: True"], "Above 60 is too muddy. Does your range have both ends, with moisture in the middle?")
expect_when([("temperature = 14", "temperature = 8")], ["Perfect for tilling.", "Good for sowing: True"], "8 degrees is included in the range.")
expect_when([("temperature = 14", "temperature = 25")], ["Perfect for tilling.", "Good for sowing: True"], "25 degrees is included.")
expect_when([("temperature = 14", "temperature = 7")], ["Perfect for tilling.", "Good for sowing: False"], "Work good_temp out with a comparison instead of typing True.")
expect_when([("temperature = 14", "temperature = 26")], ["Perfect for tilling.", "Good for sowing: False"], "26 degrees is too hot.")
check(len(re.findall(r"\w\s*<=?\s*\w+\s*<=?\s*\w", src)) >= 2, "Write each range as one chained comparison: low edge, the variable, high edge, all in one line.")`,
      hints: [
        "Picture a number line: too dry on the left, just right in the middle, too muddy on the right. Ask about the middle first, then you only need one more question to tell the two sides apart.",
        "A chained range is `low <= value <= high`. \"Both included\" means `<=` on both sides. After the range, `elif moisture < 30:` catches the dry side and `else:` the muddy side. good_temp is a range too, stored instead of used in an if.",
        "`if 30 <= moisture <= 60:` ... `elif moisture < 30:` ... `else:` ... and `good_temp = 8 <= temperature <= 25`.",
      ],
      solution: r`moisture = 45
temperature = 14
if 30 <= moisture <= 60:
    print("Perfect for tilling.")
elif moisture < 30:
    print("Too dry. Water the rows first.")
else:
    print("Too muddy. Wait a day.")
good_temp = 8 <= temperature <= 25
print(f"Good for sowing: {good_temp}")`,
      wrong: [r`moisture = 45
temperature = 14
if 30 < moisture < 60:
    print("Perfect for tilling.")
elif moisture < 30:
    print("Too dry. Water the rows first.")
else:
    print("Too muddy. Wait a day.")
good_temp = 8 <= temperature <= 25
print(f"Good for sowing: {good_temp}")`, r`moisture = 45
temperature = 14
if 30 <= moisture <= 60:
    print("Perfect for tilling.")
elif moisture > 60:
    print("Too dry. Water the rows first.")
else:
    print("Too muddy. Wait a day.")
good_temp = 8 <= temperature <= 25
print(f"Good for sowing: {good_temp}")`, r`moisture = 45
temperature = 14
if moisture >= 30 <= 60:
    print("Perfect for tilling.")
elif moisture < 30:
    print("Too dry. Water the rows first.")
else:
    print("Too muddy. Wait a day.")
good_temp = 8 <= temperature <= 25
print(f"Good for sowing: {good_temp}")`, r`moisture = 45
temperature = 14
if 30 <= moisture <= 60:
    print("Perfect for tilling.")
elif moisture < 30:
    print("Too dry. Water the rows first.")
else:
    print("Too muddy. Wait a day.")
good_temp = 8 <= temperature >= 25
print(f"Good for sowing: {good_temp}")`, r`moisture = 45
temperature = 14
if moisture >= 30 and moisture <= 60:
    print("Perfect for tilling.")
elif moisture < 30:
    print("Too dry. Water the rows first.")
else:
    print("Too muddy. Wait a day.")
good_temp = temperature >= 8 and temperature <= 25
print(f"Good for sowing: {good_temp}")`],
      done: "Daria: Crumbly, dark, just damp enough. Like good cake. Neat little rows... ow! My hoe hit something. Something big, and round, and... carved?",
    },
    {
      id: "m12-wheat",
      part: "Wheat",
      title: "Measuring the Wheat",
      topic: "min, max and round",
      cost: { wood: 3, stone: 2 },
      intro: [
        "Daria: It's a millstone. An old one, older than any mill I've heard of. And Pip, look: it's carved with the same runes as your stone.",
        "Ah. Yesss. That's an Offby stone. Grey granite from the east bank, the spiral cut by the Founder's own hand, three hundred years old if it's a day.",
        "Daria: Offby? Pip, how do you know all that?",
        "Lucky guess! Oh look, the wheat is up! Daria, your measuring stick! Quickly, before it grows!",
        "Python has built-in helpers for deciding with numbers: `min()` and `max()` pick the smallest and biggest, `abs()` drops the minus sign, and `round()` tidies decimals.",
      ],
      codex: ["min-max", "math"],
      quiz: {
        code: r`print(min(5, 2, 8), abs(-3))`,
        question: "What does this program show?",
        options: ["2 3", "8 3", "2 -3", "5 3"],
        answer: 0,
        why: "min picks the smallest (2), and abs(-3) is 3: the distance from zero, always positive.",
      },
      task: [
        "`planted`: the smaller of `rows` and `seed_bags`.",
        "`tallest`: the biggest of `north`, `south` and `east`.",
        "`average`: the average of the three heights, rounded to 1 decimal place.",
        "`off_by`: how far `average` is from `target`, never negative, rounded to 1 place.",
        "If `off_by` is 1 or less: print `The wheat is right on time.` Otherwise: `The wheat needs more sun.`",
      ],
      starter: r`rows = 12          # rows of tilled soil
seed_bags = 9      # one bag sows one row
north = 14.6       # wheat height in cm, measured in three spots
south = 11.2
east = 13.9
target = 13        # how tall Daria hoped it would be today

# planted =
# tallest =
# average =
# off_by =

print(f"Rows planted: {planted}")
print(f"Tallest: {tallest} cm")
print(f"Average: {average} cm")
# If off_by is 1 or less:  print The wheat is right on time.
# Otherwise:               print The wheat needs more sun.
`,
      tests: PRE + r`for name in ["planted", "tallest", "average", "off_by"]:
    check(name in ns, "Create the variable " + name + " before the print lines use it.")
check(ns["planted"] == 9, "12 rows but only 9 seed bags, and one bag sows one row, so planted should be 9, not " + repr(ns["planted"]) + ".")
check(ns["tallest"] == 14.6, "The tallest of the three heights is 14.6, but tallest is " + repr(ns["tallest"]) + ".")
check(not (isinstance(ns["average"], float) and abs(ns["average"] - 13.2333) < 0.001), "average is " + repr(ns["average"]) + ". That's the right average, but it still needs rounding to 1 decimal place.")
check(ns["average"] == 13.2, "The average of the three heights, rounded to 1 place, is 13.2. You have " + repr(ns["average"]) + ". Add all three first (in brackets), then divide.")
check(isinstance(ns["off_by"], (int, float)) and ns["off_by"] >= 0, "off_by is " + repr(ns["off_by"]) + ". A distance is never negative; there's a built-in that drops the minus sign.")
check(abs(ns["off_by"] - 0.2) < 0.001, "average is 13.2 and target is 13, so they are 0.2 apart. off_by is " + repr(ns["off_by"]) + ". Did you round it to 1 place?")
expect_lines(["Rows planted: 9", "Tallest: 14.6 cm", "Average: 13.2 cm", "The wheat is right on time."])
expect_when([("seed_bags = 9", "seed_bags = 15")], ["Rows planted: 12", "Tallest: 14.6 cm", "Average: 13.2 cm", "The wheat is right on time."], "With 15 bags but only 12 rows, you plant 12: whichever of the two runs out first.")
expect_when([("north = 14.6", "north = 20.0")], ["Rows planted: 9", "Tallest: 20.0 cm", "Average: 15.0 cm", "The wheat needs more sun."], "Use max() on the three heights instead of typing 14.6.")
expect_when([("south = 11.2", "south = 8.0")], ["Rows planted: 9", "Tallest: 14.6 cm", "Average: 12.2 cm", "The wheat is right on time."])
expect_when([("south = 11.2", "south = 7.5")], ["Rows planted: 9", "Tallest: 14.6 cm", "Average: 12.0 cm", "The wheat is right on time."], "Here off_by is exactly 1.0, and \"1 or less\" includes 1.")
expect_when([("south = 11.2", "south = 5.0")], ["Rows planted: 9", "Tallest: 14.6 cm", "Average: 11.2 cm", "The wheat needs more sun."], "Here average is 1.8 BELOW target, so average - target is -1.8. Wrap it in abs() so the distance is never negative.")`,
      hints: [
        "Each line matches one built-in: \"the smaller\" → `min`, \"the biggest\" → `max`, \"never negative\" → `abs`, \"rounded\" → `round`. Work out which goes where.",
        "`min(rows, seed_bags)` and `max(north, south, east)` take as many values as you like. Average: brackets first, `(north + south + east) / 3`, then `round(..., 1)`. off_by: the difference `average - target`, wrapped in `abs()`, then rounded.",
        "`average = round((north + south + east) / 3, 1)`, `off_by = round(abs(average - target), 1)`, then `if off_by <= 1:` ... `else:` ...",
      ],
      solution: r`rows = 12
seed_bags = 9
north = 14.6
south = 11.2
east = 13.9
target = 13
planted = min(rows, seed_bags)
tallest = max(north, south, east)
average = round((north + south + east) / 3, 1)
off_by = round(abs(average - target), 1)
print(f"Rows planted: {planted}")
print(f"Tallest: {tallest} cm")
print(f"Average: {average} cm")
if off_by <= 1:
    print("The wheat is right on time.")
else:
    print("The wheat needs more sun.")`,
      wrong: [r`rows = 12
seed_bags = 9
north = 14.6
south = 11.2
east = 13.9
target = 13
planted = min(rows, seed_bags)
tallest = max(north, south, east)
average = round((north + south + east) / 3, 1)
off_by = round(average - target, 1)
print(f"Rows planted: {planted}")
print(f"Tallest: {tallest} cm")
print(f"Average: {average} cm")
if off_by <= 1:
    print("The wheat is right on time.")
else:
    print("The wheat needs more sun.")`, r`rows = 12
seed_bags = 9
north = 14.6
south = 11.2
east = 13.9
target = 13
planted = max(rows, seed_bags)
tallest = max(north, south, east)
average = round((north + south + east) / 3, 1)
off_by = round(abs(average - target), 1)
print(f"Rows planted: {planted}")
print(f"Tallest: {tallest} cm")
print(f"Average: {average} cm")
if off_by <= 1:
    print("The wheat is right on time.")
else:
    print("The wheat needs more sun.")`, r`rows = 12
seed_bags = 9
north = 14.6
south = 11.2
east = 13.9
target = 13
planted = min(rows, seed_bags)
tallest = max(north, south, east)
average = (north + south + east) / 3
off_by = round(abs(average - target), 1)
print(f"Rows planted: {planted}")
print(f"Tallest: {tallest} cm")
print(f"Average: {average} cm")
if off_by <= 1:
    print("The wheat is right on time.")
else:
    print("The wheat needs more sun.")`, r`rows = 12
seed_bags = 9
north = 14.6
south = 11.2
east = 13.9
target = 13
planted = min(rows, seed_bags)
tallest = max(north, south, east)
average = round(north + south + east / 3, 1)
off_by = round(abs(average - target), 1)
print(f"Rows planted: {planted}")
print(f"Tallest: {tallest} cm")
print(f"Average: {average} cm")
if off_by <= 1:
    print("The wheat is right on time.")
else:
    print("The wheat needs more sun.")`, r`rows = 12
seed_bags = 9
north = 14.6
south = 11.2
east = 13.9
target = 13
planted = min(rows, seed_bags)
tallest = 14.6
average = round((north + south + east) / 3, 1)
off_by = round(abs(average - target), 1)
print(f"Rows planted: {planted}")
print(f"Tallest: {tallest} cm")
print(f"Average: {average} cm")
if off_by <= 1:
    print("The wheat is right on time.")
else:
    print("The wheat needs more sun.")`],
      done: "Daria: Thirteen point two! Right on time, swaying like it's listening to music. I may have named a few of them.",
    },
    {
      id: "m13-ledger",
      part: "Fence and cart",
      title: "The Miller's Ledger",
      topic: "choosing words with if",
      cost: { wood: 6, stone: 2 },
      intro: [
        "The first sacks of flour are milled! Bram has put in an order, and Daria keeps a ledger, a little book of every sale.",
        "Daria: A good ledger reads like a sentence. \"Sold 1 sacks\" is not a sentence. That's a crime.",
        "Mix your ifs with f-strings: choose the right word **first**, then drop it into the line.",
      ],
      codex: ["else-elif", "fstrings", "min-max"],
      quiz: {
        code: r`n = 1
word = "sacks"
if n == 1:
    word = "sack"
print(f"{n} {word}")`,
        question: "What does this program show?",
        options: ["1 sack", "1 sacks", "{n} {word}", "n word"],
        answer: 0,
        why: "n == 1 is True, so word is changed to \"sack\" before the f-string is printed.",
      },
      task: [
        "`sold`: the smaller of `bram_wants` and `sacks`. `coins`: what Bram pays. `left`: sacks still at the mill.",
        "`word`: `\"sack\"` if `sold` is 1, otherwise `\"sacks\"`.",
        "Print `Sold 5 sacks to Bram for 15 coins.` with an f-string.",
        "Then: if nothing is left, `Nothing left. The cart rolls home empty.`; elif `left` fits in the cart (`cart_holds` or fewer), `3 left over. Into the cart they go.`; otherwise `9 left over. Two cart trips today!` (with the real numbers).",
      ],
      starter: r`sacks = 8          # flour sacks milled today
bram_wants = 5     # sacks Bram ordered
price = 3          # coins per sack
cart_holds = 6     # sacks the cart carries in one trip

# Work out sold, coins, left and word first.

# Then the two ledger lines.
`,
      tests: PRE + r`expect_lines(["Sold 5 sacks to Bram for 15 coins.", "3 left over. Into the cart they go."])
expect_when([("price = 3", "price = 4")], ["Sold 5 sacks to Bram for 20 coins.", "3 left over. Into the cart they go."], "Work out coins from sold and price instead of typing 15.")
expect_when([("bram_wants = 5", "bram_wants = 1")], ["Sold 1 sack to Bram for 3 coins.", "7 left over. Two cart trips today!"], "One sack is \"1 sack\", not \"1 sacks\". Choose word with an if before printing.")
expect_when([("bram_wants = 5", "bram_wants = 12")], ["Sold 8 sacks to Bram for 24 coins.", "Nothing left. The cart rolls home empty."], "You can't sell more than you milled, so sold is whichever is smaller: what Bram wants, or what you have. And with nothing left, the empty-cart line wins, so check that first.")
expect_when([("bram_wants = 5", "bram_wants = 2")], ["Sold 2 sacks to Bram for 6 coins.", "6 left over. Into the cart they go."], "6 sacks still fit in a cart that holds 6: left <= cart_holds.")
expect_when([("sacks = 8", "sacks = 20")], ["Sold 5 sacks to Bram for 15 coins.", "15 left over. Two cart trips today!"])`,
      hints: [
        "Numbers first, then words, then printing. Bram can't buy more sacks than were milled, which is a job for one of the helpers from the wheat field. Pick `word` with an if *before* the f-string uses it.",
        "`sold = min(bram_wants, sacks)`, `coins = sold * price`, `left = sacks - sold`. For word: `if sold == 1:` → `\"sack\"`, `else:` → `\"sacks\"`. Line 1 is `f\"Sold {sold} {word} to Bram for {coins} coins.\"`",
        "Line 2: `if left == 0:` the empty-cart line, `elif left <= cart_holds:` `print(f\"{left} left over. Into the cart they go.\")`, `else:` `print(f\"{left} left over. Two cart trips today!\")`. Check for 0 first: 0 also fits in the cart!",
      ],
      solution: r`sacks = 8
bram_wants = 5
price = 3
cart_holds = 6
sold = min(bram_wants, sacks)
coins = sold * price
left = sacks - sold
if sold == 1:
    word = "sack"
else:
    word = "sacks"
print(f"Sold {sold} {word} to Bram for {coins} coins.")
if left == 0:
    print("Nothing left. The cart rolls home empty.")
elif left <= cart_holds:
    print(f"{left} left over. Into the cart they go.")
else:
    print(f"{left} left over. Two cart trips today!")`,
      wrong: [r`sacks = 8
bram_wants = 5
price = 3
cart_holds = 6
sold = min(bram_wants, sacks)
coins = sold * price
left = sacks - sold
print(f"Sold {sold} sacks to Bram for {coins} coins.")
if left == 0:
    print("Nothing left. The cart rolls home empty.")
elif left <= cart_holds:
    print(f"{left} left over. Into the cart they go.")
else:
    print(f"{left} left over. Two cart trips today!")`, r`sacks = 8
bram_wants = 5
price = 3
cart_holds = 6
sold = bram_wants
coins = sold * price
left = sacks - sold
if sold == 1:
    word = "sack"
else:
    word = "sacks"
print(f"Sold {sold} {word} to Bram for {coins} coins.")
if left == 0:
    print("Nothing left. The cart rolls home empty.")
elif left <= cart_holds:
    print(f"{left} left over. Into the cart they go.")
else:
    print(f"{left} left over. Two cart trips today!")`, r`sacks = 8
bram_wants = 5
price = 3
cart_holds = 6
sold = min(bram_wants, sacks)
coins = sold * price
left = sacks - sold
if sold == 1:
    word = "sack"
else:
    word = "sacks"
print(f"Sold {sold} {word} to Bram for {coins} coins.")
if left <= cart_holds:
    print(f"{left} left over. Into the cart they go.")
elif left == 0:
    print("Nothing left. The cart rolls home empty.")
else:
    print(f"{left} left over. Two cart trips today!")`, r`sacks = 8
bram_wants = 5
price = 3
cart_holds = 6
sold = min(bram_wants, sacks)
coins = sold * price
left = sacks - sold
if sold == 1:
    word = "sack"
else:
    word = "sacks"
print(f"Sold {sold} {word} to Bram for {coins} coins.")
if left == 0:
    print("Nothing left. The cart rolls home empty.")
elif left < cart_holds:
    print(f"{left} left over. Into the cart they go.")
else:
    print(f"{left} left over. Two cart trips today!")`, r`sacks = 8
bram_wants = 5
price = 3
cart_holds = 6
sold = min(bram_wants, sacks)
left = sacks - sold
if sold == 1:
    word = "sack"
else:
    word = "sacks"
print(f"Sold {sold} {word} to Bram for 15 coins.")
if left == 0:
    print("Nothing left. The cart rolls home empty.")
elif left <= cart_holds:
    print(f"{left} left over. Into the cart they go.")
else:
    print(f"{left} left over. Two cart trips today!")`],
      done: "Daria: A fence to keep the rabbits honest, a cart by the door, and a ledger that reads like poetry. Bram's flour is on its way!",
    },
    {
      id: "m14-weather-report",
      part: "Lanterns and sign",
      title: "The Morning Report",
      topic: "putting it together",
      cost: { wood: 5, stone: 4 },
      intro: [
        "Last piece: a weather vane on the cap, lanterns by the door and a sign with a wheat sheaf. Daria wants the mill to decide its own day, every morning, from the weather.",
        "Daria: If I write it down, I'll lose it. If the rune stone remembers, I'll never have to think before breakfast again.",
        "This uses everything from the mill: if / elif / else, `and` / `or`, string tidying, `min()` and `%`. Take it one line of the report at a time.",
      ],
      codex: ["else-elif", "logic", "min-max", "truthiness"],
      quiz: {
        code: r`sky = "sunny"
if sky == "rainy" or "stormy":
    print("Lanterns lit")
else:
    print("Lanterns out")`,
        question: "What does this program show?",
        options: ["Lanterns lit", "Lanterns out", "(nothing)", "SyntaxError"],
        answer: 0,
        why: "Sneaky! The right side of or is just \"stormy\", a non-empty string, which counts as True. Write the whole comparison twice: sky == \"rainy\" or sky == \"stormy\".",
      },
      task: [
        "`sky`: `weather` with the spaces stripped, in lowercase.",
        "If `sky` is `\"stormy\"` or `wind` is over 40: print `Sails: tied down` and mill nothing. Elif `wind` is 10 or more: print `Sails: turning` and `milled` is the smaller of `grain` and `wind // 2`. Otherwise: print `Sails: resting` and mill nothing.",
        "Print `Milled 11 sacks, 4 left.` using `milled` and `grain`.",
        "Print `Lanterns: lit` if `sky` is `\"rainy\"` or `\"stormy\"`, otherwise `Lanterns: out`.",
        "On even days, finish with `Bread day! Bram gets fresh flour.`",
      ],
      starter: r`weather = "  Windy "   # from the weather vane: sunny, windy, rainy or stormy
wind = 22              # wind speed
grain = 15             # sacks of grain waiting to be milled
day = 4                # day of the week, 1 to 7

# Write the mill's morning report. The task list has every step.
`,
      tests: PRE + r`check("sky" in ns, "Make a variable sky: weather, tidied up.")
check(ns["sky"] == "windy", "sky should be \"windy\", but it is " + repr(ns["sky"]) + ". Tidy weather the same way you tidied the miller's word at the door.")
check("milled" in ns, "Make a variable milled: how many sacks were milled today.")
expect_lines(["Sails: turning", "Milled 11 sacks, 4 left.", "Lanterns: out", "Bread day! Bram gets fresh flour."])
expect_when([('weather = "  Windy "', 'weather = "STORMY"')], ["Sails: tied down", "Milled 0 sacks, 15 left.", "Lanterns: lit", "Bread day! Bram gets fresh flour."], "In a storm the sails are tied down and nothing is milled, whatever the wind. Compare the tidied sky, not weather.")
expect_when([('weather = "  Windy "', 'weather = " rainy"')], ["Sails: turning", "Milled 11 sacks, 4 left.", "Lanterns: lit", "Bread day! Bram gets fresh flour."], "Rain lights the lanterns, but the sails still turn.")
expect_when([("wind = 22", "wind = 50")], ["Sails: tied down", "Milled 0 sacks, 15 left.", "Lanterns: out", "Bread day! Bram gets fresh flour."], "A gale over 40 ties the sails down. Check that before the turning case.")
expect_when([("grain = 15", "grain = 5")], ["Sails: turning", "Milled 5 sacks, 0 left.", "Lanterns: out", "Bread day! Bram gets fresh flour."], "You can't mill more grain than you have. Wind 22 could mill 11, but only 5 sacks are waiting, so pick the smaller.")
expect_when([("wind = 22", "wind = 40")], ["Sails: turning", "Milled 15 sacks, 0 left.", "Lanterns: out", "Bread day! Bram gets fresh flour."], "40 is not over 40, so the sails turn: wind > 40.")
expect_when([("wind = 22", "wind = 6")], ["Sails: resting", "Milled 0 sacks, 15 left.", "Lanterns: out", "Bread day! Bram gets fresh flour."], "A light breeze means resting sails and nothing milled.")
expect_when([("wind = 22", "wind = 10")], ["Sails: turning", "Milled 5 sacks, 10 left.", "Lanterns: out", "Bread day! Bram gets fresh flour."], "Wind 10 counts as turning, and mills 10 // 2 = 5 sacks.")
expect_when([("day = 4", "day = 3")], ["Sails: turning", "Milled 11 sacks, 4 left.", "Lanterns: out"], "Day 3 is odd, so no bread line. Even means day % 2 == 0.")
expect_when([("day = 4", "day = 6")], ["Sails: turning", "Milled 11 sacks, 4 left.", "Lanterns: out", "Bread day! Bram gets fresh flour."])`,
      hints: [
        "Start with `sky = weather.strip().lower()`. Then an `if / elif / else` for the sails, setting `milled` in every branch.",
        "Stormy-or-gale goes first: `if sky == \"stormy\" or wind > 40:`. In the turning branch: `milled = min(grain, wind // 2)`. The others: `milled = 0`.",
        "Then `print(f\"Milled {milled} sacks, {grain - milled} left.\")`, `if sky == \"rainy\" or sky == \"stormy\":` for the lanterns, and `if day % 2 == 0:` for bread day.",
      ],
      solution: r`weather = "  Windy "
wind = 22
grain = 15
day = 4
sky = weather.strip().lower()
if sky == "stormy" or wind > 40:
    print("Sails: tied down")
    milled = 0
elif wind >= 10:
    print("Sails: turning")
    milled = min(grain, wind // 2)
else:
    print("Sails: resting")
    milled = 0
print(f"Milled {milled} sacks, {grain - milled} left.")
if sky == "rainy" or sky == "stormy":
    print("Lanterns: lit")
else:
    print("Lanterns: out")
if day % 2 == 0:
    print("Bread day! Bram gets fresh flour.")`,
      wrong: [r`weather = "  Windy "
wind = 22
grain = 15
day = 4
sky = weather.strip().lower()
if sky == "stormy" or wind > 40:
    print("Sails: tied down")
    milled = 0
elif wind >= 10:
    print("Sails: turning")
    milled = min(grain, wind // 2)
else:
    print("Sails: resting")
    milled = 0
print(f"Milled {milled} sacks, {grain - milled} left.")
if sky == "rainy" or "stormy":
    print("Lanterns: lit")
else:
    print("Lanterns: out")
if day % 2 == 0:
    print("Bread day! Bram gets fresh flour.")`, r`weather = "  Windy "
wind = 22
grain = 15
day = 4
sky = weather.lower()
if sky == "stormy" or wind > 40:
    print("Sails: tied down")
    milled = 0
elif wind >= 10:
    print("Sails: turning")
    milled = min(grain, wind // 2)
else:
    print("Sails: resting")
    milled = 0
print(f"Milled {milled} sacks, {grain - milled} left.")
if sky == "rainy" or sky == "stormy":
    print("Lanterns: lit")
else:
    print("Lanterns: out")
if day % 2 == 0:
    print("Bread day! Bram gets fresh flour.")`, r`weather = "  Windy "
wind = 22
grain = 15
day = 4
sky = weather.strip().lower()
if sky == "stormy" or wind > 40:
    print("Sails: tied down")
    milled = 0
elif wind >= 10:
    print("Sails: turning")
    milled = wind // 2
else:
    print("Sails: resting")
    milled = 0
print(f"Milled {milled} sacks, {grain - milled} left.")
if sky == "rainy" or sky == "stormy":
    print("Lanterns: lit")
else:
    print("Lanterns: out")
if day % 2 == 0:
    print("Bread day! Bram gets fresh flour.")`, r`weather = "  Windy "
wind = 22
grain = 15
day = 4
sky = weather.strip().lower()
if sky == "stormy" or wind >= 40:
    print("Sails: tied down")
    milled = 0
elif wind >= 10:
    print("Sails: turning")
    milled = min(grain, wind // 2)
else:
    print("Sails: resting")
    milled = 0
print(f"Milled {milled} sacks, {grain - milled} left.")
if sky == "rainy" or sky == "stormy":
    print("Lanterns: lit")
else:
    print("Lanterns: out")
if day % 2 == 0:
    print("Bread day! Bram gets fresh flour.")`, r`weather = "  Windy "
wind = 22
grain = 15
day = 4
sky = weather.strip().lower()
if sky == "stormy" or wind > 40:
    print("Sails: tied down")
elif wind >= 10:
    print("Sails: turning")
    milled = min(grain, wind // 2)
else:
    print("Sails: resting")
print(f"Milled {milled} sacks, {grain - milled} left.")
if sky == "rainy" or sky == "stormy":
    print("Lanterns: lit")
else:
    print("Lanterns: out")
if day % 2 == 0:
    print("Bread day! Bram gets fresh flour.")`],
      done: "Daria: Lanterns lit, the weather vane spinning, and a sign with a wheat sheaf on it. The Whistling Mill is open! Now, where's that bread...",
    },
  ],
};
