/**
 * Letters on the Field Desk. The public example often succeeds. A repair has to
 * handle the case that went wrong at the sender's house, and other cases too.
 */
export interface Step {
  /** The function to write. The first step shares its letter's id. */
  id: string;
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
/** Each letter is a small quest: the first repair, then two more notes that grow from it. */
export interface Letter extends Step {
  from: string;
  title: string;
  next: [Step, Step];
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
    next: [
      { id: "pots", concept: "Rounding up", page: "math",
        note: "Twelve bowls out, and the pot ran dry! I get nine to a pot. I asked your Python how many pots that is and it said one. One! Three hungry people are looking at me through a hatch, friend.",
        goal: "Return the fewest pots that fill every bowl. A part-used pot still has to be cooked. No bowls need no pots.",
        starter: `def pots(bowls, size):
    return bowls // size

print(pots(12, 9))`,
        hints: ["Twelve bowls at nine to a pot. What does `//` do with the three bowls left over?", "`%` tells you what’s left. For seventeen eggs in boxes of six, `17 % 6` is 5, so those five need a box as well.", "Keep the whole pots in a name. If `bowls % size` is more than 0, add one before you return."],
        cases: "[((12,9),2), ((18,9),2), ((19,9),3), ((0,9),0), ((1,9),1), ((40,7),6)]",
        reply: "Two pots! And a drop over for Pip, who says it’s research." },
      { id: "fair_share", concept: "Sharing the leftovers", page: "math",
        note: "They’re fed. Now they’re squabbling. Fifty coins on the bill and twelve of them, and nobody will pay more than their neighbour unless they have to. The driver’s started singing to drown them out.",
        goal: "Return a list with what each guest pays, in order. Every share is a whole number of coins, the shares add up to the bill, and nobody pays more than one coin above anybody else. The guests at the front of the list pay the extra coins. There’s always at least one guest.",
        starter: `def fair_share(bill, guests):
    share = bill // guests
    return [share] * guests

print(fair_share(50, 12))
print(sum(fair_share(50, 12)))`,
        hints: ["The second print adds up what they paid. How many coins is Bram short?", "The number of coins left over is also the number of people who pay one more.", "Join two lists: `[share + 1]` repeated once for each spare coin, then `[share]` for everyone else."],
        cases: "[((50,12),[5,5,4,4,4,4,4,4,4,4,4,4]), ((10,5),[2,2,2,2,2]), ((7,3),[3,2,2]), ((2,4),[1,1,0,0]), ((0,2),[0,0]), ((9,1),[9])]",
        reply: "Paid, to the coin. And listen to this. The driver says he’s had this stew before, years back, out on the Saltgrass Flats. I only ever taught that recipe to one crew. He’s going to ask after them, everywhere he stops. ...I’ve something in my eye. Onion." },
    ],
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
    next: [
      { id: "same_guest", concept: "Comparing text", page: "split-join",
        note: "They’ve done it AGAIN! ‘PIP   the  serpent’, with great big gaps in the middle. I’d never. I’m very neat. Bram wants to know if it’s the same guest as ‘Pip the Serpent’, because one of them had the good pillow.",
        goal: "Return True when two names are the same words in the same order. Ignore capitals, and ignore extra spaces at the ends or between words.",
        starter: `def same_guest(a, b):
    a = a.strip().lower()
    b = b.strip().lower()
    return a == b

print(same_guest("Dot", " DOT "))
print(same_guest("PIP   the  serpent", "Pip the Serpent"))`,
        hints: ["Strip only reaches the outside. Where are the extra spaces in the second pair?", "With no separator, `split()` treats any stretch of spaces as a single gap. It gives you a list of words.", "Compare `a.lower().split()` with the same thing for `b`. Two lists are equal when every word matches."],
        cases: String.raw`[(("Dot"," DOT "),True), (("PIP   the  serpent","Pip the Serpent"),True), (("Pip","Pipe"),False), (("a b","ab"),False), (("",  "   "),True), (("the cat","cat the"),False), (("Old\tMill","old mill"),True)]`,
        reply: "The same guest! The same guest as ME! So who had my pillow?" },
      { id: "guest_list", concept: "Keeping the first", page: "building-lists",
        note: "I’ve laid a trap. I’m going to read the whole book and write every name down once. If there’s one name too many, that’s our villain. I’d do it myself, only I keep stopping to admire my signature.",
        goal: "Return a list of the guests, each one once, in the order they first signed. Lowercase the names and trim the ends. Leave out lines with no name on them.",
        starter: `def guest_list(book):
    guests = []
    for name in book:
        if name not in guests:
            guests.append(name.strip().lower())
    return guests

print(guest_list(["Pip", "Hazel", " PIP"]))`,
        hints: ["The test looks at the name as it was written. The list holds names that have been tidied. Can those two ever match?", "Tidy first, then ask. Give the clean name its own variable at the top of the loop.", "After cleaning, test both things: the name isn’t empty, and it isn’t in `guests` yet."],
        cases: `[((["Pip","Hazel"," PIP"],),["pip","hazel"]), (([],),[]), ((["  ","Otto",""],),["otto"]), ((["b","A","a","B "],),["b","a"]), ((["pip","pip"],),["pip"])]`,
        reply: "Caught her! She’s six. She came on the coach. It’s the only word she can write, and somebody told her it was the name of a real live serpent, so she wrote it everywhere. ...I’ve said she can keep the pillow. I’m teaching her ‘pie’ next." },
    ],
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
    next: [
      { id: "set_sail", concept: "Order of tests", page: "else-elif",
        note: "Good. Now she’s turning, I want more out of her. Full sail in a light wind, half sail in a stiff one. I wrote the rules out over breakfast and she’s been on half sail since dawn. In a breeze!",
        goal: "Return `\"wait\"` below 4 knots, `\"full\"` from 4 up to 7, `\"half\"` from 7 up to 10, and `\"furl\"` from 10 on. Each band includes its lower number and stops short of its upper one.",
        starter: `def set_sail(wind):
    if wind < 4:
        return "wait"
    elif wind < 10:
        return "half"
    elif wind < 7:
        return "full"
    return "furl"

print(set_sail(5))`,
        hints: ["Walk a wind of 5 down the list. Which test stops it first?", "Python takes the first branch that’s true and never looks at the rest. A wide test above a narrow one hides it.", "Put the `wind < 7` branch above the `wind < 10` branch."],
        cases: `[((5,),"full"), ((4,),"full"), ((3.9,),"wait"), ((7,),"half"), ((6.9,),"full"), ((9.9,),"half"), ((10,),"furl"), ((31,),"furl"), ((0,),"wait")]`,
        reply: "Full sail before the kettle boiled. Now that’s a morning." },
      { id: "long_grind", concept: "The longest run", page: "accumulators",
        note: "I’ve a grain I never touch. Black barley, my grandmother’s. It has to go through in one long grind, and if the stone stops it’s gravel. I’ve the wind for every hour of tomorrow. I need the longest stretch, not a scatter of good hours with gaps in.",
        goal: "Return the length of the longest unbroken run of safe hours. An hour is safe from 4 knots up to, but excluding, 10. With no safe hours, return 0.",
        starter: `def long_grind(winds):
    hours = 0
    for wind in winds:
        if 4 <= wind < 10:
            hours += 1
    return hours

print(long_grind([5, 6, 12, 5]))`,
        hints: ["The starter says three hours. Point to the three. Are they next to each other?", "You need two numbers: how long this run is so far, and the longest one you’ve seen.", "On a safe hour add one to the run. On any other hour set the run back to 0. After each hour, keep the larger of the run and the best."],
        cases: "[(([5,6,12,5],),2), (([5,12,5,6,7],),3), (([],),0), (([1,11,0],),0), (([4,5,6],),3), (([4,10,9.5,9,3],),2), (([6],),1)]",
        reply: "Five hours without a stop. I sang the whole way through, so don’t ask. It smells just like her kitchen. There’s a loaf in the oven and the first slice is yours. No arguing." },
    ],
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
    next: [
      { id: "loads", concept: "Carrying a remainder", page: "accumulators",
        note: "Morning. ...Folk have brought luggage. Boat doesn’t care how many you are now. Cares what you weigh. They go in the order they’re stood. Yesterday I left a man and his anvil on the jetty. Didn’t notice till supper.",
        goal: "Return how many trips it takes to carry every load across. Loads board in order. When the next one would take the boat over its limit, it waits for the following trip. No single load is over the limit. No loads need no trips.",
        starter: `def loads(weights, limit):
    trips = 1
    boat = 0
    for weight in weights:
        if boat + weight > limit:
            trips += 1
            boat = 0
        else:
            boat += weight
    return trips

print(loads([5, 6, 4, 5], 10))`,
        hints: ["Trace `boat` on the trip when the 6 doesn’t fit. Where does that 6 go?", "The load that didn’t fit is the first thing in the next boat.", "Start the new boat with `weight` in it, not empty. Then deal with an empty jetty before the loop."],
        cases: "[(([5,6,4,5],10),3), (([],10),0), (([3],10),1), (([5,5,5,5],10),2), (([6,6,6],10),3), (([10,1,9,1],10),3), (([2,3,4],20),1)]",
        reply: "Anvil’s over. So’s the man. ...He tipped me a nail." },
      { id: "last_boat", concept: "Two reasons to go on", page: "while",
        note: "Festival day. They come down the lane all afternoon, a few more each quarter hour. I go every quarter hour, full or not, if there’s anyone stood there. Trouble is I stop when the lane goes quiet. There’s still folk on the jetty.",
        goal: "`arrivals` is how many people reach the jetty each quarter hour. After they arrive, one boat leaves with up to `room` people, but only if somebody is waiting. Return how many boats sail before everyone is across. Keep sailing after the last arrivals if there’s still a queue.",
        starter: `def last_boat(arrivals, room):
    waiting = 0
    boats = 0
    for people in arrivals:
        waiting += people
        if waiting > 0:
            boats += 1
            waiting -= room
    return boats

print(last_boat([4, 0, 5], 3))`,
        hints: ["Print `waiting` after each boat. Can there ever be minus two people on a jetty?", "A boat takes whichever is smaller: the room it has, or the people there are. `min` picks that for you.", "The `for` loop handles the lane. When it ends, a `while` loop can carry on for as long as anyone’s waiting."],
        cases: "[(([4,0,5],3),4), (([],3),0), (([0,0],3),0), (([9],3),3), (([1,0,1],3),2), (([3,3],3),2), (([2,0,0,7],5),3), (([5,0,0,0],1),5)]",
        reply: "Last boat had one in it. Old lady. Hummed all the way over. ...Gran’s tune, that was. Never heard another soul hum it. Didn’t charge her. Rowed slow." },
    ],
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
    next: [
      { id: "sale_board", concept: "A safe copy", page: "list-functions",
        note: "Partner! Market day, two coins off everything, I put it up on the board, lovely crowd, and then I open my ledger and the ledger’s gone on sale as well! Those are the real prices! I need those!",
        goal: "Return a new list of prices with `cut` coins taken off each one. Nothing sells for less than 1 coin. Leave the ledger’s own list as it was.",
        starter: `def sale_board(prices, cut):
    for i in range(len(prices)):
        prices[i] -= cut
    return prices

ledger = [8, 5, 1]
print(sale_board(ledger, 2))
print(ledger)`,
        hints: ["The last line prints the ledger. Should it have changed?", "You can start with an empty list and append each new price to it. Then there’s nothing to undo.", "`max(1, price - cut)` never drops below 1. Append that for every price."],
        cases: "[(([8,5,1],2),[6,3,1]), (([],4),[]), (([3],3),[1]), (([10,20],0),[10,20]), (([2,2,9],5),[1,1,4])]",
        reply: "One board, one ledger, and only one of them’s lying. That’s retail, partner." },
      { id: "repack", concept: "Copies inside copies", page: "nested-data",
        note: "You’ll like this. That customer’s back, wants to see the cart with a ribbon in crate one, just to look, just to imagine. So I copied the cart, like you showed me! A proper copy! And there’s a ribbon in the porter’s crate. HOW is there a ribbon in the porter’s crate?",
        goal: "`cart` is a list of crates, and each crate is a list of goods. Return a cart where crate number `n` also has `item` at the end. The original cart and every crate in it must stay as they were. Crates count from 0.",
        starter: `def repack(cart, n, item):
    fresh = cart[:]
    fresh[n].append(item)
    return fresh

cart = [["pear"], ["plum"]]
print(repack(cart, 1, "ribbon"))
print(cart)`,
        hints: ["The slice copied the cart. Did it copy the crates, or only the list of which crates there are?", "Both carts still point at the same crate. `+` makes a new list instead of changing an old one.", "Put a new crate in that place: `fresh[n] = ` the old crate `+ [item]`."],
        cases: `[(([["pear"],["plum"]],1,"ribbon"),[["pear"],["plum","ribbon"]]), (([[]],0,"tea"),[["tea"]]), (([["a","b"],[],["c"]],0,"d"),[["a","b","d"],[],["c"]]), (([["x"],["y"]],-1,"z"),[["x"],["y","z"]])]`,
        reply: "Sold! Except she only bought the ribbon, and then she gave it to the porter. They’ve been stood by my cart talking for an hour. Supper on Thursday, apparently. I’ve sold them each the same tablecloth. I’m not crying, partner, it’s the pepper." },
    ],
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
    next: [
      { id: "week", concept: "Resetting a total", page: "nested-loops",
        note: "I’ve started a page for the week. Monday is right. By Friday I appear to have fed the capital. I haven’t. I’d have noticed the washing up.",
        goal: "`days` holds one list of trays per day. Return a list with the total loaves for each day, in order. A day off is an empty list and counts as 0.",
        starter: `def week(days):
    totals = []
    total = 0
    for trays in days:
        for count in trays:
            total += count
        totals.append(total)
    return totals

print(week([[5, 2], [4, 4], [6]]))`,
        hints: ["What’s in `total` when Tuesday’s first tray comes out?", "A total belongs to something. This one belongs to a single day, so it has to begin again each day.", "Move `total = 0` inside the first loop, just before the trays are counted."],
        cases: "[(([[5,2],[4,4],[6]],),[7,8,6]), (([],),[]), (([[],[3]],),[0,3]), (([[1],[],[1,1]],),[1,0,2]), (([[2,2,2]],),[6])]",
        reply: "Seven, eight, six. An honest week. I’ve ruled a line under it." },
      { id: "sold_out", concept: "First time it happens", page: "loop-search",
        note: "There’s a gentleman who comes by late. He says he’s only passing. Most days the shelf’s bare by then and he says it doesn’t matter, and looks at the crumbs. I’d like to know which hour I run out. For stock reasons.",
        goal: "`baked` and `wanted` hold one number for each hour. Each hour the new loaves go on the shelf, then customers take what they want. Return the number of the first hour when there aren’t enough, counting from 0. If the shelf never falls short, return -1. Loaves that are left over stay on the shelf.",
        starter: `def sold_out(baked, wanted):
    for hour in range(len(baked)):
        if baked[hour] < wanted[hour]:
            return hour
    return -1

print(sold_out([6, 0, 2], [2, 3, 4]))`,
        hints: ["In the example, hour 1 bakes nothing. Are there really no loaves to sell?", "Keep a running count of the shelf. It starts at 0, goes up with the baking and down with the sales.", "Each hour add what’s baked and subtract what’s wanted. If the shelf drops below 0, that’s the hour to return."],
        cases: "[(([6,0,2],[2,3,4]),2), (([5,5],[5,5]),-1), (([],[]),-1), (([1],[2]),0), (([9,0,0],[3,3,3]),-1), (([9,0,0],[3,3,4]),2), (([2,8],[3,0]),0)]",
        reply: "Five o’clock. So at four I put one loaf under the counter. He came at half past five. I said, ‘There’s one left, as it happens.’ He said, ‘Lucky.’ It wasn’t luck. You needn’t mention that to anyone. He’s large, he runs the inn, and he’d cry." },
    ],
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
    next: [
      { id: "first_crack", concept: "Finding a position", page: "enumerate",
        note: "So the rack’s got a bad one. Which one? I’m not testing forty blades twice. Tell me the place on the rack and I’ll walk straight to it. That rack’s second-hand. Company surplus. Don’t get me started.",
        goal: "Return the position of the first blade softer than the minimum, counting from 0. If they’re all sound, return -1. This one’s yours to write.",
        starter: `def first_crack(blades, minimum):
    # Look along the rack, one blade at a time.
    pass

print(first_crack([8, 3, 9, 2], 5))`,
        hints: ["You need each blade and its place. Which loop gives you both?", "`for i, hardness in enumerate(blades):` counts along as it goes. Swap `pass` for your loop.", "Return `i` as soon as a blade is too soft. Return -1 after the loop, lined up with `for`."],
        cases: "[(([8,3,9,2],5),1), (([5,7],5),-1), (([],3),-1), (([1],2),0), (([9,9,9,4],5),3), (([6,2,2],3),1)]",
        reply: "Second from the left. Found it. There’s a maker’s mark on the tang. Little letter P." },
      { id: "heats", concept: "Loops inside loops", page: "while",
        note: "I know that mark. That’s Pell’s. Young Pell, from my old crew. Whole rack’s Pell’s work, and half of it was rushed. I’m not scrapping it. Back in the fire. Each heat puts two points on a blade. More than three heats and the steel’s tired. Leave those.",
        goal: "Each heat raises a blade’s hardness by 2. A blade below the minimum is heated until it reaches it. A blade that would need more than three heats is left alone and costs nothing. Return the total number of heats for the rack.",
        starter: `def heats(blades, minimum):
    total = 0
    for hardness in blades:
        if hardness < minimum:
            hardness += 2
            total += 1
    return total

print(heats([8, 3, 4], 8))`,
        hints: ["The blade at 3 gets one heat. Is it hard enough after that?", "An `if` heats once. A `while` keeps heating until the test fails.", "Count one blade’s heats in their own name, starting at 0 for each blade. Add them to `total` only if there are three or fewer."],
        cases: "[(([8,3,4],8),5), (([],5),0), (([9,9],5),0), (([1],8),0), (([2],8),3), (([7,7,7],8),3), (([0,6,1],7),4)]",
        reply: "Rack’s sound. Good work. Mine and yours and Pell’s. I sent one back to the Company works, polished, with a note. Two words. ‘Slow down.’ ...Should’ve sent it years back." },
    ],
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
    next: [
      { id: "shelves", concept: "Grouping", page: "counting",
        note: "So many Leeks! I thought I’d put the books in drawers by their first letter, which is a system the, er, ancients were very fond of. Footnote: every drawer now has exactly one book in it. I distinctly remember more.",
        goal: "Return a dictionary. Each key is a capital first letter, and its value is the list of titles that start with it, in the order you met them. Titles are never empty, but some begin with a small letter.",
        starter: `def shelves(titles):
    drawers = {}
    for title in titles:
        letter = title[0]
        drawers[letter] = [title]
    return drawers

print(shelves(["Leek", "Moss", "Lamp"]))`,
        hints: ["What happens to Leek when Lamp arrives at the same drawer?", "Get the drawer as it is, or an empty list if there isn’t one. Then add the new title to that.", "`drawers[letter] = drawers.get(letter, []) + [title]` keeps what was there. Make `letter` a capital first."],
        cases: `[((["Leek","Moss","Lamp"],),{"L":["Leek","Lamp"],"M":["Moss"]}), (([],),{}), ((["ash","Alder"],),{"A":["ash","Alder"]}), ((["b","B","b"],),{"B":["b","B","b"]}), ((["Oak"],),{"O":["Oak"]})]`,
        reply: "Every drawer full! I got distracted in M. It’s a very good letter. Where was I?" },
      { id: "missing", concept: "Finding the gap", page: "list-search",
        note: "The Life of a Leek! I have rather a lot of volumes now, in rather a lot of places, some of them twice, and I’ve a feeling one isn’t here. It’s the feeling you get on a staircase in the dark. Could you count the stairs?",
        goal: "`volumes` lists the numbers Otto has found, in any order, possibly with repeats. Return a list of the missing numbers from 1 up to the highest one he has, smallest first. If he has none, return an empty list.",
        starter: `def missing(volumes):
    gaps = []
    for n in range(1, len(volumes)):
        if n not in volumes:
            gaps.append(n)
    return gaps

print(missing([5, 2, 3, 3]))`,
        hints: ["Four books are on the desk. What’s the highest number written on a spine?", "The loop has to reach the largest volume, not the number of books. `max` finds it, and `range` stops one short.", "An empty desk has no largest volume, so return before you ask for `max`."],
        cases: "[(([5,2,3,3],),[1,4]), (([],),[]), (([1,2,3],),[]), (([4],),[1,2,3]), (([2,3,4,5,6,7,8],),[1]), (([1,1,1,1],),[]), (([9,1],),[2,3,4,5,6,7,8])]",
        reply: "Volume One! It was under my desk. It has been holding up my desk. The dedication says, ‘To anyone who hasn’t finished yet.’ I’ve copied it out and pinned it above my own page nine hundred and one. I wrote a whole paragraph today, you know. I didn’t cross it out." },
    ],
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
    next: [
      { id: "recipe", concept: "Names and numbers", page: "parsing",
        note: "This one came with a sprig pressed inside. ‘mint:2, nettle:1, mint:1’. The mint says that’s three. My notebook says one. I believe the mint, but I’d like us all to agree.",
        goal: "Turn a label into a dictionary of herb names and whole numbers. Trim spaces round each name. If a herb is written twice, add its amounts together. An empty label gives an empty dictionary. Skip empty fields, as before.",
        starter: `def recipe(text):
    herbs = {}
    for field in text.split(","):
        parts = field.split(":")
        herbs[parts[0]] = int(parts[1])
    return herbs

print(recipe("mint:2, nettle:1, mint:1"))`,
        hints: ["The starter finds two kinds of mint. Look very closely at the space.", "Clean the name first. Then start from what’s already there: `herbs.get(name, 0)`.", "Skip a field when `field.strip()` is empty, or there’ll be no number after the colon to read."],
        cases: `[(("mint:2, nettle:1, mint:1",),{"mint":3,"nettle":1}), (("",),{}), ((" sage : 4 ,",),{"sage":4}), (("bay leaf:1,bay leaf:1",),{"bay leaf":2}), ((" , ,fern:0",),{"fern":0})]`,
        reply: "Three. There, mint. Nobody’s cross with you." },
      { id: "short_of", concept: "Two dictionaries", page: "dict-safe",
        note: "Now I can read the recipe, but I don’t think I can make it. I’ve been round the jars and thanked each one. Would you see what we’re short of? The last name on the label is one I’ve only met in my book of pressed leaves. There’s a blank page where it ought to be.",
        goal: "`need` and `jars` map herb names to amounts. Return a dictionary of only the herbs we don’t have enough of, with how much more we need. A herb with no jar counts as 0. Change neither dictionary. This one’s yours to write.",
        starter: `def short_of(need, jars):
    missing = {}
    # Go through what the recipe needs.
    return missing

print(short_of({"mint": 3, "sage": 1}, {"mint": 1, "sage": 4}))`,
        hints: ["Take one herb. How much do we need? How much is in the jar? What if there’s no jar?", "Looping over a dictionary gives you its keys. `need[herb]` is the amount, and `jars.get(herb, 0)` is safe when there’s no jar.", "Subtract one from the other. Only write the herb down if the answer is more than 0."],
        cases: `[(({"mint":3,"sage":1},{"mint":1,"sage":4}),{"mint":2}), (({},{"mint":1}),{}), (({"moonwort":1},{}),{"moonwort":1}), (({"a":2,"b":2},{"a":2,"b":1}),{"b":1}), (({"fern":0},{}),{})]`,
        reply: "One moonwort. That’s all we’re missing. I was going to say it couldn’t be helped, and then something rattled. There was a seed in the fold of the label. I’ve planted it by the door. It says it’s been in the post for a long time and it would like a rest." },
    ],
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
    next: [
      { id: "until_bell", concept: "Minutes round a clock", page: "clock-arithmetic",
        note: "Bell’s perfect. Now everyone asks how long till it rings! Eleven times since ten past nine. I built a little dial for the door. At quarter to midnight it said minus one thousand four hundred and ten. A child laughed at it.",
        goal: "Each time is a pair of an hour from 0 to 23 and a minute. Return how many minutes there are from `now` until the clock next shows `bell`. If it’s showing that time already, return 0.",
        starter: `def until_bell(now, bell):
    start = now[0] * 60 + now[1]
    end = bell[0] * 60 + bell[1]
    return end - start

print(until_bell((9, 10), (12, 0)))
print(until_bell((23, 45), (0, 15)))`,
        hints: ["The first line is right. In the second, which side of midnight is the bell on?", "It’s the same trick as the hours, with a longer cycle. How many minutes are there in a whole day?", "Wrap the difference with `% 1440`."],
        cases: "[(((9,10),(12,0)),170), (((23,45),(0,15)),30), (((7,0),(7,0)),0), (((7,1),(7,0)),1439), (((0,0),(23,59)),1439), (((12,30),(11,30)),1380)]",
        reply: "Thirty minutes. Twenty-nine. Ah! It counts down with me." },
      { id: "strokes", concept: "Counting a cycle", page: "clock-arithmetic",
        note: "Thistle wants the bell rope insured. Per stroke! One at one o’clock, twelve at noon, then back to one. How many in a day? A week? I started counting them out loud. The child with the sticky hands joined in. She’s good. She got to ninety before I did.",
        goal: "The bell strikes the hour on a 12-hour face, so 12 at midnight and noon, and 1 at both 1:00 and 13:00. It strikes on the starting hour, then on every hour after. Return the strokes for `count` strikes in a row, starting at an `hour` from 0 to 23.",
        starter: `def strokes(hour, count):
    total = 0
    for n in range(count):
        total += hour + n
    return total

print(strokes(11, 3))`,
        hints: ["From eleven, three strikes: eleven, twelve, one. What does the starter add for the last one?", "`(hour + n) % 12` runs from 0 to 11. On which of those does the bell not strike that many times?", "Keep the wrapped hour in a name. If it’s 0, add 12 to the total. Otherwise add the hour."],
        cases: "[((11,3),24), ((0,1),12), ((12,1),12), ((13,2),3), ((0,24),156), ((5,0),0), ((23,2),23), ((9,48),312)]",
        reply: "One hundred and fifty-six a day. She got it four seconds before me. She’s been on the second stool since lunch. Seven hours, twelve minutes. That’s the record! She’s fixed a hinge that wasn’t broken. She’s written PIP on my wall. She asked what time I open tomorrow. ...I’ve oiled the stool." },
    ],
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
    next: [
      { id: "handover", concept: "Remembering the last one", page: "defaults-keywords",
        note: "Recruit. Night watch wrote ‘badger’ nineteen times. It was one badger. It was sitting down. Log a thing when it changes. If it goes away and comes back, that’s news. Same again isn’t.",
        goal: "Return a new list of the reports with immediate repeats left out. A report that comes back after a different one is kept. `last` is the final entry from the watch before. If it’s given, don’t repeat that one first either.",
        starter: `def handover(reports, last=None):
    fresh = []
    for report in reports:
        if report not in fresh:
            fresh.append(report)
    return fresh

print(handover(["badger", "badger", "quiet", "badger"]))
print(handover(["quiet", "owl"], "quiet"))`,
        hints: ["The badger left and came back. Did the second visit get logged?", "You only ever need to compare with one thing: the report just before this one.", "Test `report != last`. Then, whether you logged it or not, make this report the new `last`."],
        cases: `[((["badger","badger","quiet","badger"],),["badger","quiet","badger"]), ((["quiet","owl"],"quiet"),["owl"]), (([],),[]), (([],"owl"),[]), ((["a","a","a"],),["a"]), ((["b","a"],"a"),["b","a"]), ((["owl","owl"],"owl"),[])]`,
        reply: "Down to six lines. Read it over tea. She always leaves by the same gate." },
      { id: "sightings", concept: "Building on old notes", page: "defaults-keywords",
        note: "I’m tracking her. Rule nine: know who lives on your road. Got a map from last week and a pile of new notes. Want them added up. And don’t scribble on last week’s map. I drew a wyvern on it. Good one.",
        goal: "`notes` holds pairs of a place and a beast. `earlier`, if it’s given, maps places to badger counts. Return a new dictionary with the badgers from `notes` added on. Ignore other beasts. Don’t change `earlier`, and don’t let one call remember another.",
        starter: `def sightings(notes, earlier={}):
    for place, beast in notes:
        if beast == "badger":
            earlier[place] = 1
    return earlier

print(sightings([("gate", "badger"), ("lane", "owl")]))
print(sightings([("step", "badger")]))`,
        hints: ["There are three faults. Run it, and see what the second call already knows.", "Start with an empty dictionary of your own. If `earlier` isn’t None, copy its places in, one key at a time.", "Count on from what’s there: `seen[place] = seen.get(place, 0) + 1`."],
        cases: `[(([("gate","badger"),("lane","owl")],),{"gate":1}), (([("step","badger")],),{"step":1}), (([("gate","badger"),("gate","badger")],{"gate":2,"hill":1}),{"gate":4,"hill":1}), (([],{"mill":3}),{"mill":3}), (([],),{}), (([("mill","fox")],{}),{})]`,
        reply: "Every track goes to my back step. Went out with a lantern and the good sword. Three cubs. Under the step. All asleep. ...I had a trip planned. Big one, bag’s been packed twenty years. It’ll keep. Rule one’s pack socks. I’ve given her the socks." },
    ],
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
    next: [
      { id: "deepest", concept: "Depth", page: "recursion-data",
        note: "There’s a fold in the corner I never noticed! And there’s a fold in THAT. I’ve only got a nose and a tail, and I don’t want to rip it. How many times did she fold this thing?",
        goal: "Return how many folds deep the chart goes. A single number is 0. A list is one fold more than the deepest thing inside it. An empty list is 1.",
        starter: `def deepest(chart):
    if isinstance(chart, int):
        return 0
    return 1 + deepest(chart[0])

print(deepest([[1], 2]))
print(deepest([1, [2, [3]]]))`,
        hints: ["The second chart starts with a plain number. Does the starter ever look at the piece after it?", "Every piece gets asked how deep it goes. You keep the largest answer.", "Start a name at 0. Loop over the pieces, and set it to `max` of itself and `deepest(piece)`. Return one more than that."],
        cases: "[(([[1],2],),2), (([1,[2,[3]]],),3), ((5,),0), (([],),1), (([[],[[]]],),3), (([1,2,3],),1), (([[1,[2]],[3]],),3)]",
        reply: "Three. She folded it three times and never said. She used to do this with biscuits as well." },
      { id: "find_star", concept: "A path through a tree", page: "recursion-data",
        note: "It’s open! It’s all spread out, I’m lying across the corners. And there’s a tiny 7 in the margin with an arrow. That’s all. An arrow and a 7. Which fold is it on? Which star? Please hurry, there’s a breeze.",
        goal: "Return a list of positions that leads to `star`. `[1, 0]` means piece 1, then piece 0 inside it. If the number appears more than once, give the first you’d meet reading left to right. If it isn’t on the chart, return `None`.",
        starter: `def find_star(chart, star):
    for i, piece in enumerate(chart):
        if piece == star:
            return [i]
    return None

print(find_star([3, [7, 2]], 7))`,
        hints: ["The starter searches one fold. What should happen when a piece is a list itself?", "Ask the same question about the smaller chart. If it answers with a path, that path starts one step further in.", "If `piece` is a list, keep `path = find_star(piece, star)`. When `path is not None`, return `[i] + path`. Otherwise carry on looking."],
        cases: "[(([3,[7,2]],7),[1,0]), (([7],7),[0]), (([],7),None), (([1,[2,[3]]],9),None), (([[1],[[5,7]],7],7),[1,0,1]), (([[[]],[4]],4),[1,0]), (([0,[0]],0),[0])]",
        reply: "Found it. It’s in the very middle, on the smallest bit of sky there is. She’s written something next to it. You need to squint. ‘Goodnight, Pip.’ ...No, I’m fine. There’s dust in this chart. It’s three hundred years old. It’s bound to be dusty." },
    ],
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
    next: [
      { id: "bundles", concept: "The last bundle", page: "list-slicing",
        note: "The postman’s got the labels right! So now he ties the letters up in threes, and anyone who isn’t in a full three goes back in the van. Guess who that is. GUESS.",
        goal: "Return the names tied up in bundles of `size`, in order. Each bundle is a list. The last one can be smaller. No names make no bundles. `size` is at least 1.",
        starter: `def bundles(names, size):
    tied = []
    for start in range(0, len(names) - size, size):
        tied.append(names[start:start + size])
    return tied

print(bundles(["Dot", "Bram", "Daria", "Pip"], 3))`,
        hints: ["List the values of `start` by hand. Where should the last bundle begin?", "A slice that runs past the end of a list is fine. It gives you whatever’s there.", "Let `range` go all the way to `len(names)`. The slice looks after the short bundle."],
        cases: `[((["Dot","Bram","Daria","Pip"],3),[["Dot","Bram","Daria"],["Pip"]]), (([],3),[]), ((["a","b"],2),[["a","b"]]), ((["a","b","c"],1),[["a"],["b"],["c"]]), ((["a"],5),[["a"]]), ((["a","b","c","d","e"],2),[["a","b"],["c","d"],["e"]])]`,
        reply: "I got a bundle all to myself! It was a seed catalogue. I’ve read it twice." },
      { id: "undelivered", concept: "Where counting begins", page: "enumerate",
        note: "He’s found his old bags. All of them. Every round he ever gave up on because it got dark. He wrote down the last label he reached each time, and he says he’ll finish the lot by Friday if somebody tells him who’s still waiting.",
        goal: "`rounds` is a list of name lists. `reached` has the number of the last label delivered on each round, where labels count from 1 and 0 means he never set off. Return one list of everybody still waiting, round by round, in order.",
        starter: `def undelivered(rounds, reached):
    waiting = []
    for i, names in enumerate(rounds):
        waiting = names[reached[i] + 1:]
    return waiting

print(undelivered([["Dot", "Pip"], ["Fig"]], [1, 0]))`,
        hints: ["He reached label 1, so Dot has her letter. At which index does the next name sit?", "Labels count from 1 and indexes count from 0. The two differences cancel out here.", "Slice from `reached[i]`, and add each round’s names to `waiting` instead of replacing it."],
        cases: `[(([["Dot","Pip"],["Fig"]],[1,0]),["Pip","Fig"]), (([],[]),[]), (([["a","b","c"]],[3]),[]), (([["a","b","c"],["d","e"]],[2,1]),["c","e"]), (([["a"],[],["b","c"]],[0,0,1]),["a","c"])]`,
        reply: "There was one for Dot, right at the bottom. It was the census. They wanted to know how many people live here, and could she please check her sums. ...I’ve filled it in for her. I counted everybody, and then I counted her. It came out right this time." },
    ],
  },
];

export const stepsOf = (l: Letter): Step[] => [l, ...l.next];
/** Draft, hint and lesson key. The first step keeps the letter's own. */
export const stepKey = (l: Letter, step: number) => "letter-" + l.id + (step ? "-" + (step + 1) : "");

export function letterChecks(l: Step) {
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
