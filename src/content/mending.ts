/**
 * Letters on the Field Desk. The public example often succeeds. A repair has to
 * handle the case that went wrong at the sender's house, and other cases too.
 */
export interface Letter {
  id: string;
  from: string;
  title: string;
  concept: string;
  page: string;
  note: string;
  goal: string;
  starter: string;
  hints: [string, string, string];
  reply: string;
  /** Python pairs of (argument tuple, expected value). */
  cases: string;
}

export const LETTERS: Letter[] = [
  {
    id: "supper", from: "innkeeper", title: "The last bowl", concept: "Arithmetic", page: "math",
    note: "A whole coachload came in. Three tables, four people each. My slate says seven bowls and I’ve run out of clean excuses.",
    goal: "Return the number of bowls for all the diners. Each table seats the same number of people.",
    starter: `def supper(tables, seats):
    bowls = tables + seats
    return bowls

print(supper(3, 4))`,
    hints: ["Draw three tables. Give each four seats. What is the same at every table?", "Two baskets of five pears hold five plus five. Python writes that as `2 * 5`.", "Replace the sign in `tables ? seats`."],
    cases: "[((3,4),12), ((0,5),0), ((1,7),7), ((9,8),72), ((2,2),4)]",
    reply: "Twelve bowls out. Twelve bowls back. First time that’s happened on this road.",
  },
  {
    id: "welcome", from: "pip", title: "The name in the book", concept: "Strings", page: "string-methods",
    note: "A guest wrote my name in big letters. The book thinks PIP and Pip are two serpents. Honestly I’d love the company.",
    goal: "Return a name in lowercase, with outer spaces removed. Keep the spaces between names. Names may be empty.",
    starter: `def welcome(name):
    name.strip()
    return name.lower()

print(welcome("   PiP  "))`,
    hints: ["Which value actually gets returned? Watch what happens to the spaces.", "Strings don’t change in place. Save a result, as in `label = label.upper()`.", "Capture what `name.strip()` gives back before changing the case."],
    cases: String.raw`[(("   PiP  ",), "pip"), (("Hazel",), "hazel"), ((" A B ",), "a b"), (("",), ""), (("\t  OTTO\n",), "otto")]`,
    reply: "One serpent. One signature. But two servings of pie. I signed before you fixed it.",
  },
  {
    id: "sails", from: "miller", title: "One knot short", concept: "Boundaries", page: "comparisons",
    note: "At four knots the sail can take a load. At ten it has to come in. I lost a perfectly good grinding hour at breakfast.",
    goal: "Return True from four knots up to, but excluding, ten. Every other speed is unsafe.",
    starter: `def sails(wind):
    return 4 < wind < 10

print(sails(6))`,
    hints: ["Look at the first safe speed and the first unsafe one.", "In `1 <= age < 3`, one counts and three does not.", "Write a comparison that includes exactly four on the left."],
    cases: "[((6,),True), ((4,),True), ((10,),False), ((0,),False), ((9.9,),True), ((3.99,),False)]",
    reply: "There. Hear that soft thump? That’s my old mill saying good morning.",
  },
  {
    id: "ferry", from: "fisher", title: "The empty crossing", concept: "Loop conditions", page: "while",
    note: "Boat holds three. Six waiting at the jetty. Went out a third time anyway. Waved to the reeds.",
    goal: "Return the fewest crossings needed to take everyone over, three per boat. With no passengers there’s no crossing.",
    starter: `def ferry(people):
    trips = 0
    while people >= 0:
        people -= 3
        trips += 1
    return trips

print(ferry(5))`,
    hints: ["Trace it with nobody on the dock.", "A while loop asks before each pass. `while water > 0:` leaves an empty bucket alone.", "What should `people` be compared to so the trip at zero never starts?"],
    cases: "[((5,),2), ((6,),2), ((0,),0), ((1,),1), ((32,),11), ((3,),1)]",
    reply: "Two trips. Sat and had tea for the third. Better.",
  },
  {
    id: "crates", from: "merchant", title: "Two copies, one cart", concept: "Aliasing", page: "list-slicing",
    note: "Showed a customer the crates in reverse order. The porter unloaded them backwards too. They never even spoke.",
    goal: "Return the crates in reverse order. Leave the original list untouched so the porter can still use it.",
    starter: `def crates(order):
    display = order
    display.reverse()
    return display

print(crates(["pear", "plum"]))`,
    hints: ["Can two names point at the very same list?", "A slice makes a fresh list. `spare = tools[:]` copies all the tools.", "Copy `order` before reversing the display."],
    cases: `[((["pear","plum"],),["plum","pear"]), (([],),[]), ((["salt"],),["salt"]), (([2,7,4,7],),[7,4,7,2])]`,
    reply: "Two copies, one cart. I should charge the porter half for the copy. Kidding. Probably.",
  },
  {
    id: "loaves", from: "baker", title: "The oven ledger", concept: "Accumulation", page: "accumulators",
    note: "The ledger remembers only the last tray. If I put a single bun in to warm up it thinks that’s my day’s work.",
    goal: "Return the total number of loaves on all trays. An empty oven has no loaves.",
    starter: `def loaves(trays):
    total = 0
    for count in trays:
        total = count
    return total

print(loaves([5, 2, 1]))`,
    hints: ["Which number disappears on the second pass?", "A running count keeps what it already had. `score += points` adds to the old score.", "Change the assignment to `total` inside the loop so it adds this tray."],
    cases: "[(([5,2,1],),8), (([0,0],),0), (([8,0,7],),15), (([],),0), (([2],),2)]",
    reply: "Eight. And the little one is for you. Take it before I count again.",
  },
  {
    id: "temper", from: "smith", title: "A hairline crack", concept: "Early return", page: "loop-search",
    note: "First blade was sound, sure. I asked about the whole rack. Caught the crack before anyone took it out into the yard.",
    goal: "Return True if every blade is at least as hard as the minimum. An empty rack passes inspection.",
    starter: `def temper(blades, minimum):
    for hardness in blades:
        if hardness < minimum:
            return False
        return True
    return True

print(temper([8, 3, 9], 5))`,
    hints: ["When can you be sure one blade fails? When can you be sure all of them pass?", "A return exits the whole function at once. Indentation decides whether a return is inside a loop.", "Keep the failure inside the loop. Let the success wait until all blades have been tested."],
    cases: "[(([8,3,9],5),False), (([5,7],5),True), (([],7),True), (([1,6],4),False), (([9,9,9,8],9),False)]",
    reply: "Went down the rack twice. Every mark true. I’ll put your stamp beside mine.",
  },
  {
    id: "index_cards", from: "librarian", title: "One missing copy", concept: "Counting", page: "counting",
    note: "Our catalogue says we own no copies of The Life of a Leek. I’m holding it. Excellent last chapter.",
    goal: "Return a dictionary mapping each title to the number of times it appears. Include single copies.",
    starter: `def index_cards(books):
    counts = {}
    for title in books:
        if title in counts:
            counts[title] += 1
        else:
            counts[title] = 0
    return counts

print(index_cards(["Leek", "Moss", "Leek"]))`,
    hints: ["When you make a new card, how many copies have you already seen?", "One way to count is `scores[k] = scores.get(k, 0) + 1`.", "The first sighting needs a count of its own. Look in the `else` branch."],
    cases: `[((["Leek","Moss","Leek"],),{"Leek":2,"Moss":1}), (([],),{}), ((["Oak"],),{"Oak":1}), ((["a","a","a","A"],),{"a":3,"A":1})]`,
    reply: "Found Volumes Two through Eight as well. You’ve given me a very long weekend.",
  },
  {
    id: "labels", from: "herbalist", title: "The unwritten tea", concept: "Text parsing", page: "split-join",
    note: "A jar arrived marked ‘mint, , nettle,’. Now I have an order for a tea made of nothing at all.",
    goal: "Split a comma-separated label into trimmed names, keeping order and duplicates. Discard fields that are empty after trimming.",
    starter: `def labels(text):
    herbs = []
    for field in text.split(","):
        if field:
            herbs.append(field.strip())
    return herbs

print(labels("mint, , nettle,"))`,
    hints: ["A space is a character. Is the test happening before or after the spaces go away?", "An empty string is false. `if word.strip():` checks the cleaned text.", "Trim each field before the `if`, then append the trimmed name."],
    cases: `[(("mint, , nettle,",),["mint","nettle"]), (("",),[]), (("  ,   ",),[]), (("bay leaf,mint, mint",),["bay leaf","mint","mint"])]`,
    reply: "I kept the empty jar. It catches the first light so beautifully.",
  },
  {
    id: "bell_time", from: "tinker", title: "The twenty-fifth hour", concept: "Wraparound", page: "clock-arithmetic",
    note: "I’ve set a bell to ring at hour twenty-five. The mechanism appears to be waiting for a longer day.",
    goal: "Given a starting hour and a signed hour change, return the new hour on a 24-hour clock. Handle yesterday and several days away.",
    starter: `def bell_time(hour, shift):
    now = hour + shift
    if now > 24:
        now -= 24
    return now

print(bell_time(23, 1))`,
    hints: ["After any number of full days you see the same clock face.", "Remainder repeats a cycle. `17 % 7` is 3, and `-1 % 7` is 6.", "Wrap the sum around a cycle of length 24."],
    cases: "[((23,1),0), ((1,-4),21), ((0,0),0), ((19,83),6), ((12,-120),12), ((23,3),2)]",
    reply: "Midnight. Exactly midnight. I almost wish I’d heard the twenty-fifth hour, just once.",
  },
  {
    id: "patrol", from: "captain", title: "The second watch", concept: "Shared state", page: "defaults-keywords",
    note: "Every patrol starts with the previous patrol’s notes. A perfectly innocent badger has now been sighted eighty times.",
    goal: "A call with only a report should return a fresh one-entry list every time. If earlier reports are given, return a new list with the latest report at the end.",
    starter: `def patrol(report, earlier=[]):
    earlier.append(report)
    return earlier

print(patrol("badger"))
print(patrol("quiet"))`,
    hints: ["Trace both calls. Is the second list empty when the function starts?", "Python creates a default value once. Choose `None`, then make a fresh list inside the function.", "When `earlier` is missing use an empty list, then join the old entries and `[report]` in a fresh one."],
    cases: `[(("badger",),["badger"]), (("quiet",),["quiet"]), (("dawn",["wind","rain"]),["wind","rain","dawn"]), (("late",[]),["late"]), (("home",),["home"])]`,
    reply: "Badger sighted once. Outside my kitchen. Entirely my own fault.",
  },
  {
    id: "nested_lights", from: "pip", title: "A sky within a sky", concept: "Recursion", page: "recursion-data",
    note: "Dot folded her star chart into smaller and smaller skies. I can count the stars on the first fold. The rest get lost.",
    goal: "Each number is a cluster of stars. Lists can contain clusters or more lists. Return the sum of every number at any depth, including an empty chart or a single number.",
    starter: `def nested_lights(chart):
    if isinstance(chart, int):
        return chart
    total = 0
    for piece in chart:
        total += sum(piece)
    return total

print(nested_lights([[1, 3], [2]]))`,
    hints: ["One piece can itself be a whole chart. What already knows how to count a chart?", "Recursion calls the same function on a smaller problem until a simple case answers it.", "The integer case works. Replace `sum(piece)` with the call that also handles another fold."],
    cases: "[(([[1,3],[2]],),6), (([3,[],[4,[2]]],),9), (([],),0), (([0,[1],2],),3), ((7,),7), (([[[[[[6]]]]]],),6)]",
    reply: "That’s every last one. See the little curl in the corner? She made a constellation of me.",
  },
  {
    id: "postbag", from: "pip", title: "Offby, one sack", concept: "Off-by-one errors", page: "range",
    note: "The first census missed Dot. She was holding the pencil. Three hundred years later our postman has managed to leave the last name off every delivery sheet. Guess whose name comes last on mine.",
    goal: "Return a list with one label per name in order, numbered from 1. For example, `[\"Dot\", \"Pip\"]` needs `[\"1. Dot\", \"2. Pip\"]`. An empty bag needs no labels.",
    starter: `def postbag(names):
    labels = []
    for n in range(1, len(names)):
        labels.append(f"{n}. {names[n - 1]}")
    return labels

print(postbag(["Dot", "Pip"]))`,
    hints: [
      "Trace a bag with just one name. Does the loop ever run?",
      "The stop value in `range(start, stop)` is excluded. The last label needs the number `len(names)`.",
      "Move the stop value up by one. Keep `names[n - 1]` because the first name is at index 0.",
    ],
    cases: `[((["Dot","Pip"],),["1. Dot","2. Pip"]), (([],),[]), ((["Fig"],),["1. Fig"]), ((["Io","Io","Kite"],),["1. Io","2. Io","3. Kite"]), ((["A","B","C","D"],),["1. A","2. B","3. C","4. D"])]`,
    reply: "A parcel for Pip! A pencil. No return address. I’d recognise that handwriting anywhere.",
  },
];

export function letterChecks(l: Letter) {
  return `# case: strict
import copy
fn = ns.get("${l.id}")
check(callable(fn), "Keep the function called ${l.id}. The sample print is yours to change.")
for arguments, want in ${l.cases}:
    original = copy.deepcopy(arguments)
    call = "${l.id}(" + ", ".join(repr(a) for a in original) + ")"
    try:
        got = fn(*arguments)
    except Exception as problem:
        check(False, call + " raised " + type(problem).__name__ + ". " + str(problem)[:120])
    check(arguments == original, call + " changed the original input. Make a separate copy for the result.")
    check(type(got) is type(want) and got == want, call + " returned " + repr(got)[:120] + ". We needed " + repr(want) + " here. Try tracing this case.")`;
}
