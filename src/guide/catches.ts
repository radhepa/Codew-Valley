/** Each card is a falsifiable claim. The picture, probe and repaired function
 * all refer to the same source and input contract. No model solutions are
 * piped into the editor. The oracle runs in Python, including for the preview. */
export interface Catch {
  id: string;
  name: string;
  topic: string;
  page: string;
  claim: string;
  accepts: string;
  sample: string;
  broken: string;
  domain: string;
  oracle: string;
  cases: string;
  hint: string;
  lesson: string;
}

const number = (lo: number, hi: number) => `type(x) is int and ${lo} <= x <= ${hi}`;
const sequence = (lo: number, hi: number, n=12) =>
  `type(x) is list and len(x) <= ${n} and all(type(v) is int and ${lo} <= v <= ${hi} for v in x)`;
const text = "type(x) is str and 1 <= len(x) <= 24";

export const CATCHES: Catch[] = [
  {
    id:"calls", name:"The echo in the jar", topic:"Calling a method", page:"string-methods",
    claim:"My jar echoes your word twice. Every single letter comes back just as you put it in.",
    accepts:"One word of 1 to 12 letters in quotes.", sample:'"psst"',
    broken:`def echo(word):
    return word.lower() * 2`,
    domain:"type(x) is str and x.isalpha() and len(x) <= 12", oracle:"x * 2",
    cases:'["psst","Pip","O","HA","sSs","yellow","Offby","é"]',
    hint:"Compare a big letter with the little version of the same letter.",
    lesson:"A function call can change a value. Here lower() loses information before the repetition happens.",
  },
  {
    id:"numbers", name:"One more cart", topic:"Whole numbers", page:"math",
    claim:"Four parcels fit in a cart. Give me the parcel count and I’ll tell you the fewest carts we need. Empty carts stay here.",
    accepts:"A whole number from 0 to 80.", sample:"12",
    broken:`def carts(parcels):
    return parcels // 4`,
    domain:number(0,80), oracle:"(x + 3) // 4", cases:"range(81)",
    hint:"The last cart can leave half empty. Can you make one parcel miss the ride?",
    lesson:"Integer division counts full carts. A nonzero remainder needs exactly one more.",
  },
  {
    id:"strings", name:"Ink on the envelope", topic:"Trimming text", page:"string-methods",
    claim:"I’ll clean up the address. I take spaces off both ends and leave every space in the middle alone.",
    accepts:"Text in quotes, 1 to 24 characters. Use letters and spaces.", sample:'"  Fig "',
    broken:`def address(label):
    return label.replace(" ", "")`,
    domain:text+" and all(c.isalpha() or c == ' ' for c in x)", oracle:"x.strip()",
    cases:'[" Pip   "," Wick","Old When","a  b"," a  b ","  ","Offby"," Noon  Quay "]',
    hint:"Send a parcel to someone with a two-word name.",
    lesson:"replace() reaches the entire string. strip() stops at the first and last non-space characters.",
  },
  {
    id:"boundaries", name:"The third lantern", topic:"Inclusive limits", page:"comparisons",
    claim:"I’ll return True if there’s enough oil to light all three lanterns. One spoonful per lamp.",
    accepts:"A whole number of spoonfuls from 0 to 12.", sample:"6",
    broken:`def lights(oil):
    return oil > 3`,
    domain:number(0,12), oracle:"x >= 3", cases:"range(13)",
    hint:"Test the last amount that’s too little, then the very first amount that’s enough.",
    lesson:"At the boundary > and >= disagree. A test well above the boundary cannot tell them apart.",
  },
  {
    id:"branches", name:"After closing", topic:"Combining conditions", page:"logic",
    claim:"The shop opens from 8 until just before 6 in the evening. I’ll tell you if it’s open at a given hour.",
    accepts:"An hour from 0 to 23. Use the 24-hour clock.", sample:"10",
    broken:`def is_open(hour):
    return hour >= 8 or hour < 18`,
    domain:number(0,23), oracle:"8 <= x < 18", cases:"range(24)",
    hint:"Try a time when the shop should be dark. Can both sides of my or be false?",
    lesson:"The two limits must be true together. With or, at least one comparison was always true.",
  },
  {
    id:"while", name:"A moth on the stairs", topic:"Loop conditions", page:"while",
    claim:"A moth flies up two stairs at a time. I’ll count how many flights it takes to reach or pass the top.",
    accepts:"A whole number of stairs from 0 to 30.", sample:"6",
    broken:`def flights(stairs):
    n = 0
    while stairs >= 2:
        stairs -= 2
        n += 1
    return n`,
    domain:number(0,30), oracle:"(x + 1) // 2", cases:"range(31)",
    hint:"Would the moth abandon the climb with only one step left?",
    lesson:"A loop’s exit condition is part of its result. Continue while any stairs remain, even a single one.",
  },
  {
    id:"ranges", name:"A flag every fifth post", topic:"Loop endpoints", page:"range",
    claim:"The first post is number 1. I’ll list every fifth post up to and including the last one along the road.",
    accepts:"The last post number, a whole number from 1 to 60.", sample:"12",
    broken:`def flags(last):
    return list(range(5, last, 5))`,
    domain:number(1,60), oracle:"list(range(5,x+1,5))", cases:"range(1,61)",
    hint:"Would a flag fit on the last post?",
    lesson:"range excludes its stop. A test where the endpoint belongs in the result catches this mistake.",
  },
  {
    id:"lists", name:"A shop with one shelf", topic:"Slicing", page:"list-slicing",
    claim:"I’ll return a new list with the first and last prices swapped. If there’s less than a pair, you get the same prices back.",
    accepts:"A list of up to 12 whole prices from 0 to 99. The list may be empty.", sample:"[1, 5, 9]",
    broken:`def swap(prices):
    first = prices[:1]
    last = prices[-1:]
    return last + prices[1:-1] + first`,
    domain:sequence(0,99), oracle:"x[-1:]+x[1:-1]+x[:1] if len(x)>1 else x[:]",
    cases:"[[], [0], [6], [9,3], [4,4,4], [1,2,3,4], list(range(12))]",
    hint:"A shelf can have two ends and only one price.",
    lesson:"Independent slices can overlap. On a one-element list both ends refer to the same item.",
  },
  {
    id:"totals", name:"All the way uphill", topic:"Accumulating changes", page:"accumulators",
    claim:"Each number is a change in height. I’ll total only the uphill climbing. Going down never gives your legs their work back.",
    accepts:"A list of up to 12 whole changes, each from −9 to 9.", sample:"[2, 5, 1]",
    broken:`def climbed(changes):
    total = 0
    for change in changes:
        total += change
    return max(0, total)`,
    domain:sequence(-9,9), oracle:"sum(v for v in x if v > 0)",
    cases:"[[], [0], [-1], [2,-3], [0,2,-1], [3,3,2], [-9,9,-9], [1,-1]*6]",
    hint:"Climb a hill. Come all the way down. How far did your legs climb?",
    lesson:"Select contributions before summing. The height where a walk ends can hide every climb on the way.",
  },
  {
    id:"functions", name:"The borrowed umbrella", topic:"Returning a value", page:"return-vs-print",
    claim:"I’ll return 'wet' when the weather is rain and 'dry' for everything else. You can use my answer in another function.",
    accepts:'One of "rain", "sun", "fog" or "snow".', sample:'"fog"',
    broken:`def coat(weather):
    if weather == "rain":
        print("wet")
    else:
        return "dry"`,
    domain:"type(x) is str and x in ('rain','sun','fog','snow')", oracle:"'wet' if x=='rain' else 'dry'",
    cases:"['fog','rain','sun','snow']",
    hint:"Read the verbs at the start of both branches. Do they each hand something back?",
    lesson:"A printed word goes to the console. A function that reaches its end without a return gives its caller None.",
  },
  {
    id:"filter", name:"Free to a good home", topic:"Filtering a list", page:"building-lists",
    claim:"The price tags are signed. Negative prices are mistakes. I’ll return all the valid tags in order, including duplicates.",
    accepts:"A list of up to 12 whole prices from −9 to 9. Free items are valid.", sample:"[-2, 5, 1, 5]",
    broken:`def price_tags(prices):
    return [p for p in prices if p > 0]`,
    domain:sequence(-9,9), oracle:"[v for v in x if v >= 0]",
    cases:"[[], [0], [-2], [1,0,-1,2,0], [-1,4,4], [9,2,1], [0]*12]",
    hint:"I’ve put out a dish of seeds. You’re welcome to some. I won’t charge you.",
    lesson:"A filter must keep the boundary value when zero belongs to the result.",
  },
  {
    id:"dicts", name:"The first pigeonhole", topic:"Missing keys", page:"dict-safe",
    claim:"I’ll return the number of your pigeonhole, or −1 if your name isn’t on the list.",
    accepts:"A name of 1 to 12 letters, in quotes. Capitalisation matters.", sample:'"Kite"',
    broken:`def box(name):
    boxes = {"Fig": 0, "Kite": 1, "Io": 2}
    return boxes.get(name) or -1`,
    domain:"type(x) is str and x.isalpha() and len(x)<=12", oracle:"{'Fig':0, 'Kite':1, 'Io':2}.get(x,-1)",
    cases:"['Fig','Kite','Io','Tonko','Pip','fig','IO','F']",
    hint:"One perfectly good box number is false in a condition.",
    lesson:"A missing key and a stored zero are different. get(key, default) knows which is which.",
  },
  {
    id:"parse", name:"Jam in the typewriter", topic:"Separating fields", page:"split-join",
    claim:"Type two or more words with spaces between them. I’ll return a list of words. Any run of spaces counts as one gap.",
    accepts:"2 to 5 words, in quotes, up to 24 letters and spaces. No outer spaces.", sample:'"plum jam"',
    broken:`def words(label):
    return label.split(" ")`,
    domain:text+" and all(c == ' ' or c.isalpha() for c in x) and x == x.strip() and 2 <= len(x.split()) <= 5",
    oracle:"x.split()", cases:"['a b','a  b','plum   jam','three  red  apples','x y z  w q','A          B']",
    hint:"Give one gap more room than the others.",
    lesson:"An explicit separator can create empty fields. split() without one groups consecutive whitespace.",
  },
  {
    id:"clock", name:"A second tomorrow", topic:"Clock arithmetic", page:"clock-arithmetic",
    claim:"The clock starts at midnight. Tell me how many hours have gone by and I’ll return the hour on the dial, from 0 to 23.",
    accepts:"A whole number of hours from 0 to 96.", sample:"29",
    broken:`def dial(hours):
    if hours >= 24:
        hours -= 24
    return hours`,
    domain:number(0,96), oracle:"x % 24", cases:"range(97)",
    hint:"Allow enough time for the sun to go down twice.",
    lesson:"Subtracting a day once can leave another whole day behind. A remainder handles every full turn.",
  },
  {
    id:"state", name:"Two bells together", topic:"Remembering the last event", page:"flags",
    claim:"A bell is 1 and a rest is 0. I’ll return True if I hear two bells in a row, and False otherwise.",
    accepts:"A list of up to 12 zeros and ones.", sample:"[0, 1, 1]",
    broken:`def double(notes):
    heard = False
    for note in notes:
        if note == 1:
            if heard:
                return True
            heard = True
    return False`,
    domain:sequence(0,1), oracle:"any(a==b==1 for a,b in zip(x,x[1:]))",
    cases:"[list(t) for n in range(7) for t in product(range(2), repeat=n)]",
    hint:"What happens to the flag during a rest?",
    lesson:"A flag that means the previous bell must be updated at every step, even in the quiet moments.",
  },
  {
    id:"recursion", name:"Smaller and smaller", topic:"Recursive base cases", page:"recursion",
    claim:"I’ll add the digits in a whole number. For 42 I count 4 + 2, so you get 6.",
    accepts:"A whole number from 0 to 99,999.", sample:"42",
    broken:`def digits(n):
    if n <= 10:
        return n
    return n % 10 + digits(n // 10)`,
    domain:number(0,99999), oracle:"sum(int(d) for d in str(x))",
    cases:"[*range(25), 91, 99, 100, 103, 111, 1010, 2031, 10072, 70419, 99999]",
    hint:"Which number has two digits but never makes it to the second call?",
    lesson:"The base case is a contract for the smallest inputs. A two-digit number still has to be split.",
  },
  {
    id:"search", name:"The first empty seat", topic:"Searching in order", page:"searching",
    claim:"A seat is 1 if it’s taken and 0 if it’s free. I’ll return the index of the first free seat, or −1 if all are taken. We start counting at zero.",
    accepts:"A list of up to 12 zeros and ones.", sample:"[1, 1, 0, 1]",
    broken:`def seat(row):
    found = -1
    for i, taken in enumerate(row):
        if not taken:
            found = i
    return found`,
    domain:sequence(0,1), oracle:"x.index(0) if 0 in x else -1",
    cases:"[list(t) for n in range(7) for t in product(range(2), repeat=n)]",
    hint:"What if two of us want to sit down? I should still show you the nearer seat.",
    lesson:"Once you’ve found the first match, searching on can overwrite it. Return immediately or stop the loop.",
  },
];

export const catchKey = (c: Catch) => "catch-" + c.id;
export const functionName = (c:Catch) => c.broken.slice(4,c.broken.indexOf("("));
export interface Slip {
  value: string;
  expected: string;
  actual: string;
  printed: string;
  caught: boolean;
}
export interface CatchLog {
  current: number;
  inputs: Record<string,string>;
  evidence: Record<string,Slip>;
  fixed: string[];
}

export const emptyLog = (): CatchLog => ({ current:0, inputs:{}, evidence:{}, fixed:[] });

export function validCatches(d: unknown): d is CatchLog {
  if (!d || typeof d !== "object") return false;
  const l = d as CatchLog;
  const valid = (id: string) => CATCHES.some(c => c.id === id);
  const record = (v:unknown) => !!v && typeof v === "object" && !Array.isArray(v);
  const small = (s:unknown) => typeof s === "string" && s.length <= 512;
  return Number.isInteger(l.current) && !!CATCHES[l.current] &&
    record(l.inputs) && Object.entries(l.inputs).every(([k,v]) => valid(k) && small(v)) &&
    record(l.evidence) && Object.entries(l.evidence).every(([k,v]) => valid(k) && record(v) &&
      v.caught === true && small(v.value) && small(v.expected) && small(v.actual) && small(v.printed)) &&
    Array.isArray(l.fixed) && new Set(l.fixed).size === l.fixed.length &&
    l.fixed.every(id => valid(id) && Object.hasOwn(l.evidence,id));
}

// Parse a single literal. No student program or previously saved string becomes
// part of our harness. A matching result is useful feedback, never a pass.
export function tryValue(c: Catch, value: string): string {
  return `import ast, contextlib, io, json

${c.broken}

def experiment():
    try:
        x = ast.literal_eval(${JSON.stringify(value.trim().slice(0,128))})
    except (SyntaxError, ValueError, TypeError):
        return {"error": "Write one Python value. Use quotes around text and square brackets around a list."}
    if not (${c.domain}):
        return {"error": "That value is outside the promise. " + ${JSON.stringify(c.accepts)}}
    expected = ${c.oracle}
    output = io.StringIO()
    with contextlib.redirect_stdout(output):
        got = ${functionName(c)}(x)
    return {"value": repr(x), "expected": repr(expected), "actual": repr(got), "printed": output.getvalue().rstrip(),
            "caught": type(got) is not type(expected) or got != expected}
print(json.dumps(experiment()))`;
}

/** Grade the learner's repair in a fresh namespace. A saved example is data,
 * parsed again before use. Keep the exact input and output types significant. */
export function checkFix(c: Catch, witness: string) {
  return `# case: strict
import ast, copy
from itertools import product
fn = ns.get("${functionName(c)}")
check(callable(fn), "Keep a function named ${functionName(c)} that takes one argument.")
try:
    x = ast.literal_eval(${JSON.stringify(witness)})
except (SyntaxError, ValueError, TypeError):
    x = None
check(${c.domain}, "Go back to the first page and catch me again with a valid input.")
for x in [x, *${c.cases}]:
    original = copy.deepcopy(x)
    expected = ${c.oracle}
    prefix = "${functionName(c)}(" + repr(x) + ") "
    try:
        got = fn(x)
    except Exception as problem:
        check(False, prefix + "raised " + type(problem).__name__ + ". " + str(problem)[:110])
    check(x == original, prefix + "changed the original input. Keep the input intact.")
    check(type(got) is type(expected) and got == expected,
          prefix + "returned " + repr(got)[:120] + ". It should return " + repr(expected) + ".")
    ${c.id === "lists" ? 'check(got is not x, prefix + "gave back the original list. Return a new list.")' : ""}`.trimEnd();
}
