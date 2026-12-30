import type { LifeRune } from "../context.ts";

interface First extends LifeRune {
  x: number;
  z: number;
  place: string;
  color: number;
  greeting: string;
  memory: string;
}

// Every walk gives the player a function to write and a small example to run.
// Grade the function on fresh inputs. The player can freely change the example.
function puzzle(p: {
  signature: string;
  example: string;
  body: string;
  tests: string;
  mistakes: [string, string][];
}) {
  const name = p.signature.split("(")[0];
  const program = (body: string) => `def ${p.signature}:\n${body}\n\n${p.example}\n`;
  return {
    starter: program("    pass"),
    solution: program(p.body),
    wrong: p.mistakes.map(([from, to]) => {
      if (!p.body.includes(from)) throw new Error(`Missing edit in ${name}: ${from}`);
      return program(p.body.replace(from, to));
    }),
    tests: `from copy import deepcopy

fn = ns.get("${name}")
check(callable(fn), "Keep the function named ${name} so I can try it on our next walk.")

def try_it(want, clue, *args):
    fresh = deepcopy(args)
    call = "${name}(" + ", ".join(repr(v) for v in args) + ")"
    try:
        got = fn(*fresh)
    except RecursionError:
        check(False, call + " ran out of room for more calls. Which smaller cases can you answer straight away?")
    except Exception as exc:
        check(False, call + " raised " + type(exc).__name__ + ": " + str(exc) + ". " + clue)
    check(fresh == args, call + " changed the input. Keep the original safe so we can walk here again.")
    check(got is not None, call + " gave back None. Use return to send your answer back to the caller.")
    check(type(got) == type(want) and got == want, call + " gave back " + repr(got)[:100] + ". " + clue)

${p.tests}`,
  };
}

const pond: First = {
  id: "pip-first-pond",
  x: 8.4, z: 10.85, place: "Pond bank", color: 0x46dfcf,
  requires: "observatory",
  reward: "A turquoise bead for your scarf.",
  part: "Turquoise bead",
  title: "The Other Pip",
  topic: "filtering and reversing a list",
  cost: { wood: 0, stone: 0 },
  greeting: "Hello, hello! There's a very handsome serpent in the pond. Oh. We both do that funny thing with our chins.",
  intro: [
    "Lean out a bit. A bit more. That's it! I can see the underside of my chin. I've been wondering what colour it was for three hundred years.",
    "Quick, before that fish comes round again. Read my colours from the pond. The water has them upside down and a few rows are all ripples.",
  ],
  codex: ["list-slicing", "building-lists", "list-functions"],
  quiz: {
    code: `rows = ["blue", "gold", "red"]
copy = rows[:]
copy.reverse()
copy.pop()
print(rows[0], copy[0])`,
    question: "What does the last line show?",
    options: ["gold red", "red red", "blue red", "blue gold"],
    answer: 2,
    why: "The slice makes a new list. Turning the copy round and taking blue off its end leaves blue at the front of the original.",
  },
  task: [
    "The list `rows` gives colours in the order they appear in the pond. A `None` means a ripple hid that row.",
    "Return the visible colours in their real order, from the last row of the reflection to the first. Keep repeated colours. Leave the original list alone.",
    "Return an empty list if you can't see any colours.",
  ],
  ...puzzle({
    signature: "reflection(rows)",
    example: `print(reflection(["mint", None, "gold", "gold", "blue"]))`,
    body: `    colours = []
    for row in reversed(rows):
        if row is not None:
            colours.append(row)
    return colours`,
    tests: `try_it(["blue", "mint"], "The last row in the pond is the first one on my chin.", ["mint", "blue"])
try_it(["red", "gold"], "A ripple is a missing row. Skip it wherever it turns up.", [None, "gold", None, "red", None])
try_it(["blue", "gold", "gold", "mint"], "Each gold row is a separate stripe. Keep both.", ["mint", None, "gold", "gold", "blue"])
try_it(["pearl"], "One stripe still belongs in a list.", ["pearl"])
try_it([], "Every row is hidden this time.", [None, None])
try_it([], "An empty reflection has no visible colours.", [])`,
    mistakes: [
      ["reversed(rows)", "rows"],
      ["row is not None", "True"],
      ["row is not None", "row is not None and row not in colours"],
      ["    colours = []", "    rows.reverse()\n    colours = []"],
      ["return colours", "return colours[0] if len(colours) == 1 else colours"],
      ["return colours", "return colours if rows else None"],
    ],
  }),
  hints: [
    "Imagine reading a strip of paper from the bottom up. Which marks would you copy onto a clean strip?",
    "`for n in reversed([3, 5, 7]):` meets 7 first, then 5, then 3. The list itself stays as it was.",
    "Begin with an empty list. Inside `for row in reversed(rows):` add a row only `if row is not ___:`. Return the list once the walk is over.",
  ],
  done: "There's a little gold patch right under my jaw! Have you known about that this whole time? Here, a drop of pond glass for your scarf.",
  memory: "I used to practice my introductions in a spoon. The pond gives me room to do the whole bow.",
};

const bakery: First = {
  id: "pip-first-bakery",
  x: 8.8, z: 24.8, place: "Bakery lane", color: 0xffb541,
  requires: "observatory",
  reward: "A honey bead for your scarf.",
  part: "Honey bead",
  title: "A Pocket of Warmth",
  topic: "tracking changes in a loop",
  cost: { wood: 0, stone: 0 },
  greeting: "Back up one step. There! Did you walk through a warm bit of air just then? I thought warm bits stayed put.",
  intro: [
    "At the stone I'd get a whiff of bread if the wind was feeling generous. Here the lane is full of little invisible doorways into the oven.",
    "I want to count how many we walk through. I'll take the temperature with the tip of my nose. Highly trained instrument.",
  ],
  codex: ["flags", "for-loops", "accumulators"],
  quiz: {
    code: `lit = False
for switch in ["on", "on", "off"]:
    print(lit)
    lit = switch == "on"`,
    question: "What does the lamp report before each switch?",
    options: ["True\nTrue\nFalse", "False\nTrue\nTrue", "False\nTrue\nFalse", "True\nFalse\nTrue"],
    answer: 1,
    why: "The print comes before the update. The flag starts out false, then remembers what the previous switch did. We see the lamp just before it goes out.",
  },
  task: [
    "Each number in `readings` is the temperature at one step. A warm pocket is an unbroken stretch at or above `warm`.",
    "Return the number of separate pockets we walk through. Even a single cool step separates two pockets. A walk can start or end warm.",
    "Leave the readings unchanged. An empty walk has no pockets.",
  ],
  ...puzzle({
    signature: "pockets(readings, warm)",
    example: `print(pockets([21, 25, 26, 18, 27], 25))`,
    body: `    inside = False
    count = 0
    for temp in readings:
        if temp >= warm:
            if not inside:
                count += 1
            inside = True
        else:
            inside = False
    return count`,
    tests: `try_it(0, "No steps means no pockets.", [], 12)
try_it(0, "Every step is cool here.", [16, 19, 18], 20)
try_it(1, "A step exactly on the warm mark counts. The walk can start there.", [12], 12)
try_it(1, "Three warm steps in a row belong to one pocket.", [27, 28, 29], 25)
try_it(2, "One cool step is enough to leave a pocket. The last step can start another.", [21, 25, 26, 18, 27], 25)
try_it(3, "Use the new warm mark, even after a long cool gap.", [18, 10, 11, 20, 18, 17, 19], 18)`,
    mistakes: [
      ["count = 0", "count = 1"],
      ["inside = False", "inside = True"],
      ["temp >= warm", "temp > warm"],
      ["if not inside:", "if True:"],
      ["            inside = False", "            pass"],
      ["temp >= warm", "temp >= 25"],
    ],
  }),
  hints: [
    "Would you count a doorway every time you took a step inside a room? What do you need to remember about your previous step?",
    "One flag can hold the previous state. For rain, `if wet and not was_wet:` spots a new shower. Update `was_wet` afterwards.",
    "Start outside. On a warm step, add one only `if not inside:`, then set `inside = True`. What should a cool step do to the flag?",
  ],
  done: "My nose says we ought to do it again. Slowly. Oh, and this honey bead goes on your scarf, just where I can rest my chin.",
  memory: "The best bit of bread is the warm air above it. You can share it with everybody and there's exactly as much left.",
};

const clock: First = {
  id: "pip-first-clock",
  x: 25.2, z: 10.2, place: "Clock Tower path", color: 0xff7761,
  requires: "observatory",
  reward: "A coral bead for your scarf.",
  part: "Coral bead",
  title: "A Bell in My Ribs",
  topic: "searching a repeating clock",
  cost: { wood: 0, stone: 0 },
  greeting: "Did you feel that? The bell just rang all the way down me. Even the very last bit of tail went bong.",
  intro: [
    "From across the green it sounded like somebody tapping a cup. Here I can feel the bell through your boots. Through both of us!",
    "I hummed along and missed the start. Work out how long I've got to draw a really tremendous breath before the next one.",
  ],
  codex: ["clock-arithmetic", "loop-search", "list-maths"],
  quiz: {
    code: `minute = 53
later = (minute + 12) % 60
print(later)`,
    question: "Where is the minute hand twelve minutes later?",
    options: ["65", "12", "7", "5"],
    answer: 3,
    why: "The hand passes 60 and comes round to 0. Five minutes are left after it crosses the hour.",
  },
  task: [
    "The bell rings at each minute in `chimes`, every hour. The list may be out of order. All minutes, including `now`, are whole numbers from 0 to 59.",
    "Return how many minutes until the first ring strictly after `now`. Any ring this minute has already happened. We can wait into the next hour.",
    "If the clock never rings, return `-1`. Leave its list alone.",
  ],
  ...puzzle({
    signature: "next_ring(chimes, now)",
    example: `print(next_ring([42, 7, 55, 18], 55))`,
    body: `    best = -1
    for minute in chimes:
        wait = minute - now
        if wait <= 0:
            wait += 60
        if best == -1 or wait < best:
            best = wait
    return best`,
    tests: `try_it(-1, "A silent bell gets its own answer.", [], 17)
try_it(6, "Return the length of the wait in minutes.", [18], 12)
try_it(60, "We just missed the only ring this hour. It comes round again.", [14], 14)
try_it(1, "Minute zero comes just after minute 59.", [0], 59)
try_it(4, "Check all the bells before choosing. Their list can be scrambled.", [49, 20, 34], 16)
try_it(12, "Skip this minute, then compare the waits across the hour.", [42, 7, 55, 18], 55)
try_it(1, "A bell this hour can be nearer than one early next hour.", [0, 59, 58, 0], 58)`,
    mistakes: [
      ["return best", "return max(0, best)"],
      ["wait = minute - now", "wait = minute"],
      ["wait <= 0", "wait < 0"],
      ["wait += 60", "wait += 59"],
      ["best = wait", "return wait"],
      ["wait < best", "wait > best"],
      ["for minute in chimes:", "chimes.sort()\n    for minute in chimes:"],
    ],
  }),
  hints: [
    "Stand at the current minute on a clock face. For each mark, count how many steps clockwise it takes to reach it again.",
    "For a repeating week, day 2 is two days after day 0. From day 6, `2 - 6` is negative, so add the length of a week to get the forward distance.",
    "Try `wait = minute - now`. When `wait <= 0`, add one full turn. Keep the smallest wait so far, remembering that `-1` means you haven't found any yet.",
  ],
  done: "HmmmmmmBONG. Ha! That little coral bead on your scarf hummed too. Put your finger on it next time.",
  memory: "I used to count hours. Just now I let one go right past me. I was listening to your footsteps.",
};

const grove: First = {
  id: "pip-first-grove",
  x: -22, z: 3.8, place: "West grove", color: 0x95db58,
  requires: "observatory",
  reward: "A leaf-green bead for your scarf.",
  part: "Leaf-green bead",
  title: "Room for Two",
  topic: "merging overlapping stretches",
  cost: { wood: 0, stone: 0 },
  greeting: "A leaf landed on my nose! Wait, wait, let it stay. I want to see how far it's coming with us.",
  intro: [
    "All those afternoons wishing a tree would grow beside the stone. Now I can come and sit under a whole row of them. I should like to try every shade.",
    "The shadows are so tangled here. If I measure each one and add them up, I count some bits of the path twice. Three times under that enormous oak.",
    "Imagine laying ribbons over a line of footprints. Start with the leftmost ribbon. Each new one can cover old footprints, reach farther, or start a new patch.",
  ],
  codex: ["sorting", "unpacking", "accumulators"],
  quiz: {
    code: `ribbons = [(7, 9), (2, 8), (3, 5)]
first, second, last = sorted(ribbons)
print(first[1], second[1])`,
    question: "Which two end marks does this print?",
    options: ["8 5", "5 8", "9 8", "2 3"],
    answer: 0,
    why: "Pairs are sorted by their first number, with the second breaking ties. A later start can still have an earlier end.",
  },
  task: [
    "Each pair in `shadows` marks a stretch of path in whole metres from its start to its end. A stretch from 2 to 5 is three metres long. Ends are never before starts.",
    "Return the total length in shade. Count overlapping ground just once, even where one stretch fits inside another.",
    "The pairs can arrive in any order. Leave them unchanged. An empty path has zero metres of shade.",
  ],
  ...puzzle({
    signature: "shade(shadows)",
    example: `print(shade([(4, 9), (1, 6), (12, 14), (5, 7)]))`,
    body: `    total = 0
    edge = None
    for start, end in sorted(shadows):
        if edge is None or start > edge:
            total += end - start
            edge = end
        elif end > edge:
            total += end - edge
            edge = end
    return total`,
    tests: `try_it(0, "No trees cast any shade here.", [])
try_it(3, "Measure the distance between the two marks. The first mark is where the shadow starts.", [(2, 5)])
try_it(6, "Leave out the sunny gap between shadows.", [(1, 4), (7, 10)])
try_it(8, "Two trees cover the middle stretch together. Count only the new ground.", [(1, 6), (4, 9)])
try_it(8, "A smaller shadow inside a bigger one adds no shade and cannot pull its edge back.", [(1, 8), (2, 4), (6, 9)])
try_it(10, "The leftmost tree can be anywhere in the list.", [(4, 9), (1, 6), (12, 14), (5, 7)])
try_it(7, "Two shadows can touch, repeat or have zero length.", [(5, 8), (1, 5), (5, 8), (9, 9)])
try_it(8, "The first mark can lie before zero. Count the shaded ground on both sides.", [(-5, 1), (-1, 3)])`,
    mistakes: [
      ["edge = None", "edge = sorted(shadows)[0][0]"],
      ["total += end - start", "total += end - start + 1"],
      ["if edge is None or start > edge:", "if edge is None:"],
      ["total += end - edge", "total += end - start"],
      ["elif end > edge:", "else:"],
      ["sorted(shadows)", "shadows"],
      ["edge = None", "edge = 0"],
      ["total = 0", "shadows.sort()\n    total = 0"],
    ],
  }),
  hints: [
    "Walk from left to right, colouring shaded ground on a strip of paper. Once you've passed a tree, which single mark will tell you where its paint ran out?",
    "Use `sorted(pairs)` to read intervals in order without moving them in the original list. A ribbon from 3 to 9 over paint ending at 7 adds only the last two metres.",
    "Track the farthest shaded `edge`. A new patch adds `end - start`. A shadow that overlaps but reaches beyond the edge adds `end - ___`. Leave the edge alone if the shadow is entirely covered.",
  ],
  done: "There's a patch under that oak big enough for both of us. And a leaf-green bead for your scarf. Oh! Our passenger's still here.",
  memory: "I think that oak's been leaning towards the stone for years. I came the last little way.",
};

const library: First = {
  id: "pip-first-library",
  x: -22.5, z: -8.63, place: "Library lane", color: 0xb998ff,
  requires: "observatory",
  reward: "A violet bead for your scarf.",
  part: "Violet bead",
  title: "A Name in the Margin",
  topic: "recursion with a memory",
  cost: { wood: 0, stone: 0 },
  greeting: "Otto just lent me a book. Lent! He wrote my name on the little card, as though it were perfectly ordinary for me to come back next week.",
  intro: [
    "Look at the borrowers' card. When they ran out of space they folded in a smaller one. And somebody folded a smaller one into that. There's a whole village in here.",
    "I want to know who held this book before me. Every time you find a little card, read it all the way through before going back to the big one.",
    "Some people borrowed it over and over. I only need their names the first time. I'm going to be one of those people.",
  ],
  codex: ["recursion-data", "sets", "list-methods"],
  quiz: {
    code: `def leaves(items):
    n = 0
    for item in items:
        if isinstance(item, list):
            n += leaves(item)
        else:
            n += 1
    return n

print(leaves([["a", "b"], [], ["a"]]))`,
    question: "How many entries does the function count?",
    options: ["2", "3", "4", "6"],
    answer: 1,
    why: "The first list contributes two entries, the empty list contributes zero, and the last list adds one. This counter includes both copies of a.",
  },
  task: [
    "A `card` is a list of names and smaller cards, nested to any depth. Each name is a whole string.",
    "Return a list of borrowers in reading order. Work left to right, finishing each smaller card where you find it. Keep only the first appearance of each exact name across the whole book.",
    "Leave the cards intact. A card with no names gives an empty list.",
  ],
  ...puzzle({
    signature: "borrowers(card)",
    example: `card = ["Otto", ["Bram", ["Otto", "Luciana"]], "Pip"]
print(borrowers(card))`,
    body: `    names = []
    for entry in card:
        if isinstance(entry, list):
            group = borrowers(entry)
        else:
            group = [entry]
        for name in group:
            if name not in names:
                names.append(name)
    return names`,
    tests: `try_it([], "Blank inserts contribute no names.", [[], [[]]])
try_it(["Otto", "Pip"], "A whole name belongs in a single entry. Read from left to right.", ["Otto", "Pip"])
try_it(["Pip", "Bram"], "Keep the first place a name appears.", ["Pip", "Bram", "Pip"])
try_it(["Otto", "Bram", "Luciana", "Pip"], "Read every insert in place. Otto already appears on the big card.", ["Otto", ["Bram", ["Otto", "Luciana"]], "Pip"])
try_it(["Zia", "Ari", "zia"], "Compare exact spellings, even across different inserts.", [["Zia", ["Ari"]], ["Ari", "zia"]])
try_it(["Rose May", "Pip"], "Deep cards work the same way. A space inside a name stays there.", [[[[[["Rose May"]]]]], "Pip", "Rose May"])
try_it(["Pip"], "Each new book starts with its own clean list.", ["Pip"])`,
    mistakes: [
      ["group = [entry]", "group = entry"],
      ["if name not in names:", "if True:"],
      ["group = borrowers(entry)", "group = entry"],
      ["names.append(name)", "names.insert(0, name)"],
      ["if name not in names:", "if name.lower() not in [n.lower() for n in names]:"],
      ["return names", "return sorted(names)"],
      ["return names", "card.clear()\n    return names"],
    ],
  }),
  hints: [
    "Imagine keeping a single guest list beside the book. When you unfold an insert, which names are already on that list?",
    "A smaller card has the same shape as a larger one. Use `isinstance(item, list)` to recognise it. A plain name can be wrapped in a one-item list so both cases give you a list of names.",
    "In the loop, use `group = borrowers(entry)` for a card and `group = [entry]` for a name. For each name in that group, append it only `if name not in ___:`.",
  ],
  done: "There. Pip, in real ink. I'll bring it back on Tuesday, and borrow it again on Wednesday. A violet ink bead for your scarf, to remind us.",
  memory: "I opened the book again just to look at the card. Otto left a little space after my name. He knows.",
};

const hill: First = {
  id: "pip-first-hill",
  x: -2.4, z: -25.5, place: "North hill", color: 0x82baff,
  requires: "observatory",
  reward: "A starlight bead for your scarf.",
  part: "Starlight bead",
  title: "The Way Back",
  topic: "breadth-first search",
  cost: { wood: 0, stone: 0 },
  greeting: "I can see the stone from here. Funny. I spent three hundred years looking up this hill, and I never once pictured the view looking down.",
  intro: [
    "Will you take me back to the stone for a visit? There's a crack on the warm side where a tiny fern grows. I want to see how it's getting on.",
    "Let's find a short way. Imagine sending a firefly down each path. After one beat they've reached every place one path away. After two beats, every place two paths away.",
    "That's **breadth-first search**. Keep routes waiting in a line. Take the oldest route, put its one-step extensions at the back, and remember which places already have a route. A loop can never lead you round twice.",
  ],
  codex: ["searching", "dict-safe", "sets", "lists-while"],
  quiz: {
    code: `waiting = [["hill"], ["mill"]]
route = waiting.pop(0)
waiting.append(route + ["pond"])
print(waiting[0])`,
    question: "Which route is at the front of the line now?",
    options: ["['hill', 'pond']", "['pond']", "['mill']", "['hill']"],
    answer: 2,
    why: "The mill was already waiting when the longer route joined the back of the line. Older routes get their turn first.",
  },
  task: [
    "In `roads`, each place names a list of places you can reach in one step. Follow only the directions listed. A place missing from the dictionary has no paths out.",
    "Return a list of places along a route with the fewest steps from `start` to `goal`, including both ends. For equal lengths, prefer the earlier choice in the first list where the routes differ.",
    "If you're already there, return just that place in a list. If there's no way through, return an empty list. Roads may loop. Leave the map unchanged.",
  ],
  ...puzzle({
    signature: "way_back(roads, start, goal)",
    example: `roads = {
    "hill": ["mill", "pond"],
    "mill": ["lane"],
    "lane": ["stone"],
    "pond": ["stone"],
}
print(way_back(roads, "hill", "stone"))`,
    body: `    waiting = [[start]]
    seen = {start}
    i = 0
    while i < len(waiting):
        route = waiting[i]
        i += 1
        here = route[-1]
        if here == goal:
            return route
        for place in roads.get(here, []):
            if place not in seen:
                seen.add(place)
                waiting.append(route + [place])
    return []`,
    tests: `try_it(["oak"], "Already there! Even a zero-step walk has a starting place.", {}, "oak", "oak")
try_it([], "A path only works in its listed direction.", {"a": ["b"]}, "b", "a")
try_it(["a", "b"], "Include both the place we left and the one we reached.", {"a": ["b"]}, "a", "b")
try_it(["a", "b", "c"], "A place with no entry has no paths out. Try the other waiting routes too.", {"a": ["end", "b"], "b": ["c"]}, "a", "c")
try_it(["hill", "pond", "stone"], "The mill comes first on the sign, but that way takes one more step.", {"hill": ["mill", "pond"], "mill": ["lane"], "lane": ["stone"], "pond": ["stone"]}, "hill", "stone")
try_it(["a", "z", "g"], "Two ways are equally short. Keep the first choice on the sign, even if it comes later in the alphabet.", {"a": ["z", "b"], "z": ["g"], "b": ["g"]}, "a", "g")
try_it(["a", "b", "d", "g"], "Follow the sign order even when the first fork is partway down the road.", {"a": ["b"], "b": ["d", "c"], "d": ["g"], "c": ["g"]}, "a", "g")

# Give a helpful hint before a missing visited check can send a walk round forever.
class LoopMap(dict):
    looks = 0
    def __getitem__(self, key):
        self.looks += 1
        if self.looks > 100:
            raise ValueError("we keep passing the same sign")
        return super().__getitem__(key)
    def get(self, key, default=None):
        return self[key] if key in self else default

try_it([], "Remember places you've reached. This loop has no exit.", LoopMap({"a": ["b"], "b": ["a"]}), "a", "g")
try_it(["a", "b", "d"], "A path pointing back to the start is safe to skip. Keep exploring the other paths.", LoopMap({"a": ["a", "b"], "b": ["a", "d"]}), "a", "d")`,
    mistakes: [
      ["if here == goal:", "if here == goal and len(route) > 1:"],
      ["return route", "return route[1:]"],
      ["roads.get(here, [])", "roads[here]"],
      ["for place in roads.get(here, []):\n            if place not in seen:\n                seen.add(place)\n                waiting.append(route + [place])", "for place in reversed(roads.get(here, [])):\n            if place not in seen:\n                seen.add(place)\n                waiting.insert(i, route + [place])"],
      ["roads.get(here, [])", "sorted(roads.get(here, []))"],
      ["if place not in seen:", "if True:"],
      ["waiting.append(route + [place])", "waiting.append(route + [place])\n        roads[here] = []"],
      ["    return []", "    return [start]"],
    ],
  }),
  hints: [
    "Draw the starting place, then the places one step away, then the ones two steps away. Why can't a later visit to a place give you a shorter way there?",
    "A queue serves the oldest entry first. A list and an index work well. Take `line[i]`, move `i` forward, then append new entries to the end. A set can remember destinations as soon as they join the line.",
    "Start with `waiting = [[start]]` and `seen = {start}`. Read routes in order. If `route[-1]` is the goal, return that route. For each unseen neighbour in `roads.get(route[-1], [])`, mark it seen and append `route + [___]` to the queue.",
  ],
  done: "For three hundred years I had to stay there. Today I get to miss it. Here, a bead of starlight for your scarf. We can visit whenever we like.",
  memory: "Can we take the long way this time? I've never had a long way before.",
};

// Suggested learning order only. Pip can discover these in any order.
export const FIRSTS: First[] = [pond, bakery, clock, grove, library, hill];
