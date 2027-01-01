// Where each town project stands and how people use it. Plain data: the schedule,
// the walking grid and the Node tests all read it. Offsets are metres from (x, z).

export interface Use {
  /** Where they walk to, then where they settle and which way they face. */
  at: { x: number; z: number };
  seat: { x: number; z: number };
  rot: number;
  clip: string;
}
export interface Place {
  id: string;
  name: string;
  x: number;
  z: number;
  /** Home buildings of the villagers who come here. */
  fans: string[];
  /** Only worth the walk after dark. */
  evening?: boolean;
  uses: Use[];
  solids: { x: number; z: number; r: number }[];
}

type Offset = [x: number, z: number];
function place(id: string, name: string, x: number, z: number, fans: string[], uses: [Offset, Offset, number, string][],
    solids: [number, number, number][], evening = false): Place {
  const shift = ([dx, dz]: Offset) => ({ x: x + dx, z: z + dz });
  return {
    id, name, x, z, fans, evening,
    uses: uses.map(([at, seat, rot, clip]) => ({ at: shift(at), seat: shift(seat), rot, clip: "project_" + clip })),
    solids: solids.map(([dx, dz, r]) => ({ ...shift([dx, dz]), r })),
  };
}
/** Standing at an offset, looking at the middle of the thing. */
const facing = (x: number, z: number, clip: string): [Offset, Offset, number, string] => [[x, z], [x, z], Math.atan2(-x, -z), clip];
const EAST = Math.PI / 2;

export const PLACES: Place[] = [
  place("project-bench", "the green bench", 3.6, 7.2, ["tavern", "mill", "dock", "library"],
    [[[-.44, .98], [-.44, .1], 0, "sit"], [[.44, .98], [.44, .1], 0, "sit"]], [[-.65, 0, .28], [0, 0, .28], [.65, 0, .28]]),
  place("project-birds", "the bird table", -4.7, .7, ["mill", "apothecary", "bakery", "dock"],
    [facing(1.05, .55, "crumbs"), facing(-1.05, .55, "crumbs")], [[0, 0, .25]]),
  place("project-cart", "the flower cart", 11.2, 17.1, ["market", "apothecary", "forge", "tavern"],
    [facing(1.5, .4, "sniff"), facing(-1.5, .4, "sniff")], [[-.45, 0, .42], [.45, 0, .42]]),
  place("project-draughts", "the draughts table", 6.2, 11.4, ["dock", "guildhall", "bakery", "clocktower"],
    [[[-.95, .95], [-.65, 0], EAST, "play"], [[.95, .95], [.65, 0], -EAST, "play"]], [[0, 0, .36], [-.65, 0, .2], [.65, 0, .2]]),
  place("project-swing", "the swing", 26.4, 4.6, ["clocktower", "townhall", "forge", "market"],
    [[[0, 1.15], [0, .02], 0, "swing"]], [[-.95, 0, .16], [0, 0, .3], [.95, 0, .16]]),
  place("project-books", "the book swap", -22.8, -12.7, ["library", "townhall", "apothecary", "mill"],
    [[[.95, .5], [.95, .5], .5, "read"], [[-.95, .5], [-.95, .5], -.3, "read"]], [[0, 0, .3]]),
  place("project-board", "the notice board", -3.9, 13, ["townhall", "market", "guildhall", "tavern"],
    [facing(.95, .95, "notice"), facing(.1, 1.15, "notice")], [[-.6, 0, .15], [0, 0, .15], [.6, 0, .15]]),
  place("project-chimes", "the wind chimes", 21.9, 11.6, ["clocktower", "dock", "library", "bakery"],
    [[[-.21, .6], [-.21, .43], Math.PI, "chime"]], [[-.8, 0, .14], [.8, 0, .14]]),
  place("project-rings", "the ring toss", -21, 12.2, ["guildhall", "forge", "market", "mill"],
    [facing(-2.15, .1, "throw")], [[0, 0, .35]]),
  place("project-telescope", "Dot’s telescope", 4.2, -26.2, ["library", "guildhall", "apothecary", "clocktower"],
    [[[-.68, .04], [-.68, -.055], EAST, "gaze"], [[1.5, 1], [1.5, 1], .15, "stars"]], [[0, 0, .3]], true),
];
export const placeById = new Map(PLACES.map(p => [p.id, p]));
