/** Rows run north to south. Direction 0 is north, increasing clockwise. */
export const FACES = "^>v<";
export const DELTA = [[0,-1],[1,0],[0,1],[-1,0]] as const;
export const HEADINGS = ["north","east","south","west"] as const;
export const GLYPHS: Record<string,string> = {
  ".":"path", "~":"water", "#":"rock", "*":"bud", "+":"lit", H:"arch", k:"key", D:"gate",
  L:"left", R:"right", "^":"path", ">":"path", "v":"path", "<":"path",
};

export interface Field {
  rows: string[];
  /** Labels at the trailhead, available to Python via ribbon(). */
  ribbon?: string;
}

export interface Footprint {
  x: number;
  z: number;
  dir: number;
  line: number;
  action: "start" | "step" | "hop" | "left" | "right" | "light" | "blocked";
  keys: number;
  left: number;
  /** An index into the row-major board, changed on this move. */
  change: string;
  values: Record<string, string>;
}
export interface Journey {
  passed: boolean;
  reason: string;
  frames: Footprint[];
  output: string;
  /** Number of distinct lines responsible for actions. */
  lines: number;
}
export function field(rows: string[] | string, ribbon?: string): Field {
  const list = typeof rows === "string" ? rows.split("/") : rows;
  const joined = list.join("");
  if (!list[0] || list.some(s => s.length !== list[0].length) ||
      [...joined].some(s => !GLYPHS[s] || s === "+") ||
      [...joined].filter(s => FACES.includes(s)).length !== 1 ||
      [...joined].filter(s => s === "H").length !== 1 || list[0].length > 11 || list.length > 10)
    throw new Error("A trail needs one starting fox, one arch and a rectangular map.");
  return ribbon === undefined ? { rows: list } : { rows: list, ribbon };
}

export function firstFrame(f: Field): Footprint {
  const all = f.rows.join("");
  const at = [...all].findIndex(s => FACES.includes(s));
  const width = f.rows[0].length;
  return { x: at % width, z: Math.floor(at / width), dir: FACES.indexOf(all[at]),
    line:0, action:"start", keys:0, left:all.split("*").length-1, change:"", values:{} };
}

export function readTiles(f: Field, frames: Footprint[], until: number) {
  const chars = [...f.rows.join("")];
  for (let i=1; i<=until && i<frames.length; i++) {
    const frame = frames[i];
    if (frame.change) chars[frame.z*f.rows[0].length + frame.x] = frame.change;
  }
  return chars;
}

export function tileName(f: Field, x: number, z: number) {
  const char = f.rows[z]?.[x];
  return FACES.includes(char) ? "Wick" : GLYPHS[char] ?? "edge";
}

export function checkJourney(f: Field, journey: Journey) {
  // The replay itself is the receipt. Pay for a route only after following each
  // action independently on the village side, including keys and opened gates.
  if (!journey?.passed || !Array.isArray(journey.frames) || journey.frames.length < 2 || journey.frames.length > 257) return false;
  const seed = firstFrame(f);
  const cells = [...f.rows.join("")];
  const width = f.rows[0].length;
  const read = (x: number, z: number) => x < 0 || x >= width ? undefined : cells[z * width + x];
  let { x,z,dir,keys,left } = seed;
  for (const [i, m] of journey.frames.entries()) {
    let change = "";
    if (!i) { if (m.action !== "start") return false; }
    else if (m.action === "left") dir = (dir + 3) % 4;
    else if (m.action === "right") dir = (dir + 1) % 4;
    else if (m.action === "light") {
      if (read(x,z) !== "*") return false;
      left--; change = "+";
    } else if (m.action === "step" || m.action === "hop") {
      const [dx,dz] = DELTA[dir];
      x += dx; z += dz;
      if (m.action === "hop") {
        if (read(x,z) !== "~") return false;
        x += dx; z += dz;
      }
      const c = read(x,z);
      if (!c || c === "~" || c === "#") return false;
      if (c === "k") { keys++; change = "."; }
      if (c === "D") { if (keys === 0) return false; keys--; change = "."; }
    } else return false;
    if (change) cells[z*width + x] = change;
    if (m.x !== x || m.z !== z || m.dir !== dir || m.keys !== keys || m.left !== left || m.change !== change) return false;
  }
  return left === 0 && read(x, z) === "H";
}
