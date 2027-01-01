import * as THREE from "three";
import { WalkGrid, type Point, type Solid } from "./navigation.ts";
import { placeById } from "../life/projects/places.ts";

export const PLAY_RADIUS = 46;
const bounds = { min: { x: -45, z: -45 }, max: { x: 45, z: 45 } };

// Residents leave future construction sites clear. A player can already
// be standing in one when they click someone, so match player collisions.
export function villageGrid(solids: Solid[]) {
  return new WalkGrid(bounds, .4, [...solids, ...scenery], PATHS);
}

export function playerGrid(solids: (Solid & { site?: string })[], shown: (id: string) => number) {
  return new WalkGrid(bounds, .4, solids.filter(s => !s.site || shown(s.site)), PATHS);
}
// Two small stands mark the turns beyond the clock and the guild's yard.
export const BLOSSOMS = [
  [37.7, 9.1, .92, .4], [40.4, 5.1, .68, 2.1],
  [-39.8, 11.7, .85, 2.7], [-41.6, 8.6, .64, .95],
];
export const TAVERN_POS = new THREE.Vector3(0, 0, -7);
export const RUNE_POS = new THREE.Vector3(6.2, 0, -1.6);
export const PIP_POS = new THREE.Vector3(7.4, 0, -0.9);
const MILL_POS = new THREE.Vector3(-9, 0, -19);
export const SPAWN = new THREE.Vector3(0, 0, 9);
export const SPIRE = new THREE.Vector3(30.5,0,-27.15);
export const SPIRE_DOOR = new THREE.Vector3(SPIRE.x,0,SPIRE.z+4.32);
/** The pond: centre and radius on the ground. */
export const POND = { x: 13, z: 9, r: 4.2 };
/** Bram's outdoor hearth, against the east wall of the tavern. */
export const HEARTH = new THREE.Vector3(TAVERN_POS.x + 6.45, 0, TAVERN_POS.z + 1.6);
/** Dirt paths (polyline points on the ground). */
export const PATHS: [number, number][][] = [
  [[0, 9.65], [-2.05, 10.11], [-4.46, 9.82], [-4.9, 8.88]],
  [
    [0, 14],
    [.27, 7.4],
    [0, 4],
    [0, TAVERN_POS.z + 3.6],
  ],
  [
    [0, 2],
    [4, 0],
    [RUNE_POS.x - 0.6, RUNE_POS.z + 1.2],
  ],
  [
    [0, 3],
    [-7, 3],
    [-14, 2.25],
  ],
  [
    [4, 0],
    [10, -2],
    [16, -4],
    [24, -2],
    [29, -1],
  ],
  // the market road splits round the square to its front entrance (the
  // southern buildings face the camera, so their doors are on the far side)
  [
    [0, 14],
    [-5, 15],
    [-8.6, 17],
    [-9.2, 21],
    [-9.2, 29],
    [-8.4, 31.2],
    [-4, 32.5],
    [0, 32.7],
  ],
  [
    [0, 14],
    [5, 15],
    [8.4, 17],
    [8.8, 21],
    [8.8, 29],
    [8, 31.2],
    [4, 32.5],
    [0, 32.7],
  ],
  // and on to the apothecary and bakery doors
  [
    [-9.2, 28.5],
    [-12.5, 29.8],
    [-16, 29.2],
  ],
  [
    [8.8, 28.5],
    [11.5, 29.8],
    [14.5, 29.3],
  ],
  // guild hall past the grove, library to the north-west
  [
    [-14, 2.25],
    [-18.2, 3.9],
    [-22, 3.8],
    [-29, 10],
  ],
  [
    [-8, -5],
    [-14, -5.82],
    [-20, -8],
    [-28, -9.5],
  ],
  // town hall and the clock tower
  [
    [7, -2],
    [8.5, -13],
    [13, -19],
  ],
  [
    [16, -4],
    [22, 4],
    [29, 16.5],
  ],
  // up the north hill to the observatory
  [
    [-8, -5],
    [-4.5, -13.5],
    [-2.5, -26],
    [0, -30.8],
  ],
  [
    [-1, -2.6],
    [-8, -5],
    [-8.6, -13],
    [-9, -15.8],
  ],
  // Foot traffic around both sides of Marlo's hut and on to the fishing spot.
  [[4, 0], [7.1, 1.84], [8.7, 4], [10.4, 4.4]],
  [[16, -4], [17.95, 2.25], [18.22, 5.21], [17.85, 7.65]],
  [[-16, 29.2], [-16.3, 27.13]],
  [[14.5, 29.3], [13, 28], [12.75, 27.4]],
  [[-29, 10], [-31, 9.78]],
  [[0, 32.7], [0, 30.4]],
  // A fork in the old quarry road meets the cloister walk behind the forge.
  [[13,-19],[18.7,-17.65],[24,-16.38],[28.45,-18.38],[30.5,-21.31],[SPIRE.x,SPIRE_DOOR.z]],
  [[21.05,-2.73],[22.15,-6.91],[21.77,-11.55],[24,-16.38]],
];

interface Rect {
  /** Centre offset from the site position. */
  x: number;
  z: number;
  hw: number;
  hd: number;
}

/** Where each building stands (ids match content/index.ts) and what its stages switch on. */
interface Site {
  pos: THREE.Vector3;
  /** Kept clear of decor and flattened. */
  area: Rect;
  /** Solid once the plot exists. */
  solid: Rect;
  villager?: THREE.Vector3;
  villagerRot?: number;
  /** Glow materials light from this stage on (the first stage that has any). */
  litAt: number;
}

/** A site; `who` is where its villager stands, relative to the site: [dx, dz, facing]. */
const site = (x: number, z: number, area: Rect, solid: Rect, litAt: number, who?: [number, number, number]): Site => ({
  pos: new THREE.Vector3(x, 0, z),
  area,
  solid,
  litAt,
  ...(who ? { villager: new THREE.Vector3(x + who[0], 0, z + who[1]), villagerRot: who[2] } : {}),
});

export const SITES: Record<string, Site> = {
  tavern: {
    pos: TAVERN_POS,
    area: { x: 0, z: 0, hw: 6, hd: 5.5 },
    solid: { x: 0, z: 0, hw: 3.6, hd: 2.6 },
    villager: new THREE.Vector3(2.3, 0, TAVERN_POS.z + 4.8),
    villagerRot: 0.2,
    litAt: 11,
  },
  mill: {
    pos: MILL_POS,
    area: { x: -3, z: 0, hw: 6.5, hd: 5 },
    solid: { x: 0, z: 0, hw: 2.6, hd: 2.6 },
    villager: new THREE.Vector3(MILL_POS.x + 2.6, 0, MILL_POS.z + 4),
    villagerRot: -0.5,
    litAt: 14,
  },
  // footprints and glow stages from art/specs/<id>.md
  dock: site(13, 3, { x: -0.3, z: 2.85, hw: 4.6, hd: 6.9 }, { x: 0, z: -1.5, hw: 2.4, hd: 2.2 }, 12, [3.5, 1.2, -0.5]),
  market: site(0, 24, { x: 0, z: 0.35, hw: 7.8, hd: 7.2 }, { x: 0, z: 0, hw: 0.6, hd: 0.6 }, 4, [1.4, 1.6, 0.3]),
  bakery: site(14, 24, { x: 1.05, z: 0, hw: 5.2, hd: 4.1 }, { x: -0.5, z: 0, hw: 3, hd: 2.6 }, 11, [-2.6, 3.7, 0.4]),
  forge: site(30, -6, { x: 0, z: 0, hw: 5.5, hd: 4.5 }, { x: 0, z: -0.5, hw: 3.6, hd: 2.6 }, 5, [-2.4, 3.3, 0.4]),
  library: site(-30, -15, { x: 0.5, z: 0.5, hw: 6, hd: 5.5 }, { x: 0, z: 0, hw: 3.6, hd: 2.6 }, 3, [2, 4.1, -0.4]),
  apothecary: site(-16, 22, { x: -0.5, z: 0.55, hw: 6.5, hd: 5 }, { x: 0.5, z: -0.5, hw: 3.4, hd: 2.6 }, 14, [-1.8, 3.2, 0.3]),
  townhall: site(14, -25, { x: 0, z: 0, hw: 7.5, hd: 5.5 }, { x: 0, z: -1, hw: 5.4, hd: 3.4 }, 14, [2.1, 5.6, -0.3]),
  clocktower: site(31, 13, { x: -1.2, z: 0.2, hw: 4.5, hd: 3.6 }, { x: 0, z: 0, hw: 1.8, hd: 1.8 }, 12, [2.0, 3.2, -0.4]),
  guildhall: site(-31, 4, { x: 0, z: 0, hw: 9, hd: 5.5 }, { x: 0, z: -1, hw: 6, hd: 2.6 }, 13, [3.4, 3.6, -0.3]),
  observatory: site(0, -37, { x: 0, z: 0.2, hw: 5.9, hd: 6.2 }, { x: 0, z: 0.2, hw: 4.4, hd: 4.4 }, 16, [2.8, 5.8, -0.3]),
};

/** The grass and the ground ask about the same point three times in a row. */
const last = { x: NaN, z: NaN, d: 0 };
export function pathDist(x: number, z: number) {
  if (x === last.x && z === last.z) return last.d;
  let d = Infinity;
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) {
    const a = p[i], b = p[i + 1];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    const u = x - (a[0] + dx * t), v = z - (a[1] + dz * t);
    // Math.hypot is slow: only for a piece that may be the nearest.
    if (u * u + v * v <= d * d * 1.000001) d = Math.min(d, Math.hypot(u, v));
  }
  last.x = x;
  last.z = z;
  return last.d = d;
}

export const trees: [number, number][] = [
  [-11, -3], [-13.5, 0.5], [-16, -2.5], [-12, 4.5], [-15.5, 6], [-18.5, 2], [-19, -5], [-14, -7.5], [-9.5, 8], [-17, 9.5], [-21, 6.5], [-16.5, -11],
];

export const rocks: [number, number, boolean][] = [
  [12, -5, true], [15, -7.5, false], [17.5, -4, true], [19, -8, false], [14, -10.5, true], [20.5, -1, false], [11, -9, false], [17, -12, true],
];

export const posts = [
  [-1.86, .25, 0], [1.98, 6.29, Math.PI], [-1.76, 12.31, 0],
  [-7.75, 20.1, Math.PI], [7.73, 27.29, 0], [-10.85,-11.7,0],
  [10.52,-13.8,Math.PI], [23.8,-3.73,1.5], [-24.5,-10.8,-1.5],
  [-24.42,8.74,Math.PI], [26.25,14.74,0], [-3.68,-27.7,0],
  [20.25,-13.31,.2],[25.07,-14.28,Math.PI],[34.4,-21.67,-1.49],
];

/** Landing at the foot of each set of steps. The click target sits on the door itself. */
export const doors: Record<string, Point> = {
  tavern: { x: 0, z: -2.95 }, mill: { x: -9, z: -15 },
  dock: { x: 13, z: 4.6 }, market: { x: 0, z: 21.25 },
  bakery: { x: 12.6, z: 28 }, forge: { x: 30, z: -2.45 },
  library: { x: -30, z: -10.9 }, apothecary: { x: -16.3, z: 25.65 },
  townhall: { x: 14, z: -19.6 }, clocktower: { x: 31, z: 16.25 },
  guildhall: { x: -31, z: 9.35 }, observatory: { x: 0, z: -30.9 },
};
export const landmarks: Record<string, Point[]> = {
  green: [{ x: 4.4, z: -.2 }, { x: -1.2, z: -1.6 }, { x: 2.7, z: 3.7 }],
  pond: [{ x: 8, z: 8 }, { x: 18, z: 8.5 }, { x: 11, z: 14 }],
  lane: [{ x: 1, z: 3 }, { x: -5, z: 3 }, { x: 0, z: 11.5 }],
  square: [{ x: -2.65, z: 22 }, { x: 2.6, z: 22 }, { x: 0, z: 28 }],
};

export function outdoors(place: string, spot: string): Point {
  return spot === "yard" ? SITES[place].villager! : placeById.get(place)?.uses[Number(spot)].at ?? landmarks[place][Number(spot)];
}

export function siteCircles(id: string) {
  const { pos, solid: r } = SITES[id];
  const circles = [];
  for (let x = -r.hw; x <= r.hw + .01; x += 1.2)
    for (let z = -r.hd; z <= r.hd + .01; z += 1.3)
      circles.push({ x: pos.x + r.x + x, z: pos.z + r.z + z, r: .95, site: id });
  return circles;
}

// Leave future plots clear even during construction. Include scenery that has
// no player collider, so walkers never cut through the wheat or market stalls.
function box(x: number, z: number, hw: number, hd: number) {
  return { min: { x: x-hw, z: z-hd }, max: { x: x+hw, z: z+hd } };
}
export const scenery: Solid[] = [
  box(-14.6,-19,3.1,3.7), box(-30,19.5,5.9,6), box(-39.5,4,2,4),
  box(-3.3,-3.3,.73,.4), box(2.6,-3.4,1.55,.4), box(-1.38,-3.4,.28,.28),
  box(-6.1,-17,1.15,1.15), box(-6.2,-8,.15,2.1), box(6.2,-9,.15,1.15), box(0,-11.3,6.1,.15),
  box(0,19.5,6.2,1.15), box(-5,24,1.1,2.25), box(5,24,1.1,2.25),
  box(0,24,1.85,1.1), box(18,24,1.4,2.65), box(28,13,1.3,1.9),
  box(20,-26,1.65,3.5), box(-20,22,2,2.8), box(-31,7,2.25,1.7),
  box(14,-21,1.85,1), box(6.4,-5.4,2.5,.6),
];
