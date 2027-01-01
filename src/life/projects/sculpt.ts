import * as T from "three";
import { Sculpture, type Joint, type Point } from "../../combat/sculpt.ts";

// The town projects, before and after, in millimetres with the front toward +Z.
// They share one painted material, so ten projects cost one texture.
const OAK = 0xa8683a, DARK = 0x6d3f25, PALE = 0xdba566, ROPE = 0xe2c48c, STONE = 0x9b8f80;
const LEAF = 0x4f9b46, LIME = 0x8cbf4b, RED = 0xc94f3d, CREAM = 0xfff0cf, BRASS = 0xd9a437;
const { sin, cos, PI } = Math;
export const SEAT = .37;
export const SWING = { beam: 1.95, seat: .4 };

let shared: Sculpture["material"] | undefined;
function made(g: Sculpture) {
  g.finish();
  const own = g.material;
  shared ??= own;
  g.traverse(o => { if (o instanceof T.Mesh && o.material === own) o.material = shared!; });
  if (shared !== own) {
    own.map!.dispose();
    own.dispose();
  }
  return g;
}

/** A squared plank from a to b. w is its half-width across, d its half-thickness. */
function plank(j: Joint, c: number, a: Point, b: Point, w: number, d: number, finish: "bark" | "plain" = "bark") {
  j.sweep(c, a, b, [[0, w * 1.41, d * 1.41], [1, w * 1.41, d * 1.41]], finish, 4);
}
function grass(j: Joint, x: number, z: number, n = 4, c = LEAF) {
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + x;
    j.tuft(k % 2 ? c : LIME, [x + 30 * sin(a), -10, z + 30 * cos(a)], [x + 95 * sin(a), 130 + 40 * (k % 3), z + 95 * cos(a)], 24, 10, "leaf");
  }
}
function flower(j: Joint, c: number, x: number, y: number, z: number, h: number, a = 0) {
  const top: Point = [x + sin(a) * h * .25, y + h, z + cos(a) * h * .25];
  j.rod(LEAF, [x, y, z], top, 9, 7, "leaf", 4);
  j.tuft(LIME, [x, y + h * .3, z], [x + cos(a) * 70, y + h * .6, z - sin(a) * 70], 24, 9, "leaf");
  j.oval(c, top, 52, 40, 52, "leaf", 7);
  j.oval(0xffe28a, [top[0], top[1] + 32, top[2]], 20, 14, 20, "plain", 6);
}

/** Four pegs and a string, with a mallet waiting: this is where something will stand. */
function plot(w: number, d: number) {
  const g = new Sculpture(), j = g.body;
  const pegs: Point[] = [[-w, 0, -d], [w, 0, -d], [w, 0, d], [-w, 0, d]];
  pegs.forEach(([x, , z], i) => {
    j.rod(PALE, [x, -40, z], [x + 12, 250, z], 30, 26, "bark", 5);
    const [nx, , nz] = pegs[(i + 1) % 4];
    j.rod(CREAM, [x, 205, z], [(x + nx) / 2, 165, (z + nz) / 2], 9, 9, "plain", 4);
    j.rod(CREAM, [(x + nx) / 2, 165, (z + nz) / 2], [nx, 205, nz], 9, 9, "plain", 4);
  });
  // a short stack of boards and a mallet
  for (let k = 0; k < 3; k++) plank(j, k % 2 ? OAK : PALE, [-w * .6, 25 + k * 48, -30 + k * 14], [w * .5, 25 + k * 48, 20 - k * 20], 60, 20);
  j.rod(DARK, [w * .15, 150, 120], [w * .55, 190, 260], 16, 16, "bark", 5);
  j.rod(STONE, [w * .55 - 70, 190, 285], [w * .55 + 70, 190, 235], 46, 46, "steel", 6);
  return made(g);
}

function bench(broken: boolean) {
  const g = new Sculpture(), j = g.body, top = SEAT * 1000;
  const seat = j.joint("seat", [780, top - 40, 0]);
  for (const x of broken ? [0, 700] : [-700, 0, 700]) {
    for (const z of [-150, 175]) plank(j, DARK, [x, -30, z], [x, top - 50, z * .9], 34, 34);
    plank(j, DARK, [x, top - 55, -185], [x, top - 55, 185], 32, 20);
  }
  for (let k = 0; k < 4; k++) {
    if (broken && k === 2) continue;
    const z = -145 + k * 98;
    plank(seat, k % 2 ? OAK : PALE, [-860, top - 18, z], [860, top - 18, z], 42, 18);
  }
  for (const x of [-700, 700]) plank(seat, DARK, [x, top - 40, -185], [x, top + 400, -262], 32, 24);
  for (const [k, y] of [170, 330].entries()) {
    if (broken && k) continue;
    plank(seat, k ? PALE : OAK, [-860, top + y, -213 - k * 28], [860, top + y, -213 - k * 28], 22, 58);
  }
  if (broken) {
    seat.rotation.z = .19;
    plank(j, PALE, [-1050, 25, 330], [260, 25, 460], 42, 18);
    plank(j, DARK, [-930, 30, 120], [-610, 40, 250], 34, 34);
    grass(j, -820, -120, 6); grass(j, 330, 210, 5); grass(j, 760, -220, 5);
  } else {
    // a carved leaf on the top rail, and flowers at each end
    seat.oval(LEAF, [0, top + 330, -218], 90, 40, 14, "leaf");
    for (const s of [-1, 1]) { flower(j, s < 0 ? 0xffc75a : 0xf08aa5, s * 960, -10, -120, 230, s); grass(j, s * 950, -60, 4); }
  }
  return made(g);
}

function bird(g: Sculpture, i: number, [x, y, z]: Point, c: number) {
  const j = g.body.joint("bird_" + i, [x, y, z]);
  j.oval(c, [x, y + 62, z], 46, 44, 66, "fur", 7);
  j.oval(CREAM, [x, y + 52, z + 26], 33, 32, 42, "fur", 7);
  j.oval(c, [x, y + 118, z + 38], 35, 33, 36, "fur", 7);
  j.tuft(0xf0a030, [x, y + 114, z + 66], [x, y + 106, z + 106], 11, 9);
  j.tuft(DARK, [x, y + 66, z - 48], [x, y + 90, z - 142], 28, 9, "leaf");
  for (const s of [-1, 1]) {
    j.tuft(DARK, [x + s * 42, y + 82, z + 24], [x + s * 38, y + 56, z - 84], 32, 9, "leaf");
    j.oval(0x1d1b22, [x + s * 27, y + 126, z + 56], 8, 9, 8);
    j.rod(0xd98a3a, [x + s * 16, y, z + 6], [x + s * 14, y + 26, z], 5, 5, "plain", 4);
  }
}
function birds() {
  const g = new Sculpture(), j = g.body;
  j.rings(STONE, [[-20, 210, 210], [60, 180, 180], [90, 110, 110]], "rock", 9);
  j.rod(DARK, [0, 60, 0], [0, 850, 0], 52, 44, "bark", 7);
  for (const s of [-1, 1]) j.rod(DARK, [0, 620, 0], [s * 240, 860, 0], 22, 22, "bark", 5);
  plank(j, OAK, [-370, 880, 0], [370, 880, 0], 290, 20);
  for (const s of [-1, 1]) {
    plank(j, PALE, [-370, 915, s * 290], [370, 915, s * 290], 14, 32);
    plank(j, PALE, [s * 370, 915, -290], [s * 370, 915, 290], 14, 32);
    for (const z of [-220, 220]) j.rod(PALE, [s * 300, 900, z], [s * 300, 1300, z], 19, 19, "bark", 5);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++)
    plank(j, k % 2 ? RED : 0xa93f34, [-430, 1275 + k * 58, s * (330 - k * 82)], [430, 1275 + k * 58, s * (330 - k * 82)], 52, 31);
  plank(j, DARK, [-450, 1500, 0], [450, 1500, 0], 34, 20);
  for (let k = 0; k < 9; k++) j.oval(k % 3 ? 0xf6dfa4 : 0xc98a45, [230 * sin(k * 2.3), 908, 170 * cos(k * 3.1)], 17, 9, 17, "plain", 5);
  bird(g, 0, [-190, 900, 120], 0x6d95c4);
  bird(g, 1, [200, 900, 60], 0xcf6a45);
  bird(g, 2, [120, 1520, 0], 0x8a6a4c);
  flower(j, 0xf6f0ff, 210, -10, 150, 170, 1); grass(j, -190, 120, 5);
  return made(g);
}

function cart() {
  const g = new Sculpture(), j = g.body;
  for (const s of [-1, 1]) {
    const x = s * 560, n = 12;
    for (let k = 0; k < n; k++) {
      const a = k * 2 * PI / n, b = (k + 1) * 2 * PI / n;
      j.rod(DARK, [x + sin(a) * 270, 270 + cos(a) * 270, 385], [x + sin(b) * 270, 270 + cos(b) * 270, 385], 34, 34, "bark", 5);
      if (k % 2) j.rod(PALE, [x, 270, 385], [x + sin(a) * 255, 270 + cos(a) * 255, 385], 15, 15, "bark", 4);
    }
    j.rod(BRASS, [x, 270, 360], [x, 270, 430], 48, 36, "steel", 8);
    plank(j, DARK, [s * 700, -20, -300], [s * 700, 520, -300], 34, 34);
  }
  plank(j, OAK, [-800, 520, 0], [800, 520, 0], 370, 24);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) plank(j, k ? 0x3f8f7d : 0x4aa28e, [-820, 590 + k * 95, s * 370], [820, 590 + k * 95, s * 370], 18, 44);
    for (let k = 0; k < 2; k++) plank(j, k ? 0x3f8f7d : 0x4aa28e, [s * 805, 590 + k * 95, -370], [s * 805, 590 + k * 95, 370], 18, 44);
    j.rod(PALE, [s * 740, 540, -290], [s * 740, 1640, -290], 27, 27, "bark", 5);
    j.rod(PALE, [s * 740, 540, 290], [s * 740, 1500, 290], 27, 27, "bark", 5);
  }
  for (let k = 0; k < 8; k++) {
    const x = -790 + k * 226;
    plank(j, k % 2 ? CREAM : RED, [x, 1690, -400], [x, 1490, 460], 113, 14, "plain");
    plank(j, k % 2 ? CREAM : RED, [x, 1490, 460], [x, 1400, 480], 113, 12, "plain");
  }
  const colours = [0xe8506a, 0xffc23f, 0xf7f1ff, 0xb673d6, 0xff8a4a, 0xf39ab5];
  for (let row = 0; row < 3; row++) for (let k = 0; k < 9; k++)
    flower(j, colours[(k * 2 + row * 3) % 6], -700 + k * 175 + (row % 2) * 60, 640, 250 - row * 230, 150 + row * 95 + 35 * ((k * 7 + row) % 3), k + row);
  for (const [x, c] of [[-330, 0xffc23f], [0, 0xe8506a], [330, 0xb673d6]] as const) {
    j.rings(0xb8613a, [[-10, 70, 70, 560, x], [150, 96, 96, 560, x], [170, 84, 84, 560, x]], "rock", 8);
    for (let k = 0; k < 3; k++) flower(j, c, x + 45 * sin(k * 2.1), 140, 560 + 45 * cos(k * 2.1), 130 + 30 * k, k * 2.1);
  }
  return made(g);
}

const BOARD_TOP = .59;
function draughts() {
  const g = new Sculpture(), j = g.body, top = BOARD_TOP * 1000, cell = 74;
  j.rings(STONE, [[-20, 250, 250], [50, 225, 225], [80, 130, 130]], "rock", 9);
  j.rings(DARK, [[60, 105, 105], [300, 72, 72], [top - 60, 120, 120]], "bark", 8);
  j.rings(OAK, [[top - 60, 380, 380], [top - 45, 420, 420], [top - 12, 420, 420], [top - 4, 405, 405]], "bark", 14);
  plank(j, CREAM, [-cell * 3, top - 2, 0], [cell * 3, top - 2, 0], cell * 3, 9, "plain");
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if ((r + c) % 2)
    plank(j, 0x5b3526, [(c - 3) * cell, top + 3, (r - 2.5) * cell], [(c - 2) * cell, top + 3, (r - 2.5) * cell], cell / 2, 6, "plain");
  const piece = (o: Joint, light: boolean, r: number, c: number) => o.rings(light ? 0xffd98c : RED,
    [[top + 7, 27, 27, (r - 2.5) * cell, (c - 2.5) * cell], [top + 25, 27, 27, (r - 2.5) * cell, (c - 2.5) * cell], [top + 29, 20, 20, (r - 2.5) * cell, (c - 2.5) * cell]], "plain", 9);
  for (const [r, c] of [[0, 1], [2, 1], [1, 2], [5, 2]]) piece(j, true, r, c);
  for (const [r, c] of [[5, 4], [3, 4], [4, 3], [0, 3]]) piece(j, false, r, c);
  // The two that move start on each player's own back row, within an arm's reach.
  piece(j.joint("move_0", [-2.5 * cell, top + 18, .5 * cell]), true, 3, 0);
  piece(j.joint("move_1", [2.5 * cell, top + 18, -.5 * cell]), false, 2, 5);
  for (const s of [-1, 1]) {
    const x = s * 650, h = SEAT * 1000;
    for (let k = 0; k < 3; k++) {
      const a = k * 2 * PI / 3 + .5;
      j.rod(DARK, [x + 165 * sin(a), -20, 165 * cos(a)], [x + 95 * sin(a), h - 30, 95 * cos(a)], 28, 24, "bark", 5);
    }
    j.rings(s < 0 ? 0xd98d3e : 0x9c4436, [[h - 45, 175, 175, 0, x], [h - 25, 190, 190, 0, x], [h - 8, 185, 185, 0, x], [h, 160, 160, 0, x]], "wrap", 10);
  }
  return made(g);
}

function swing(broken: boolean) {
  const g = new Sculpture(), j = g.body, top = SWING.beam * 1000, h = SWING.seat * 1000;
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) j.rod(DARK, [s * 960, -40, z * 380], [s * 860, top + 60, z * 20], 58, 46, "bark", 7);
    j.rod(DARK, [s * 925, 720, -240], [s * 925, 720, 240], 30, 30, "bark", 5);
    grass(j, s * 960, 380, 5); grass(j, s * 960, -390, 4);
  }
  j.rod(OAK, [-1060, top, 0], [1060, top, 0], 58, 52, "bark", 8);
  const hung = j.joint("swing", [0, top, 0]);
  for (const s of [-1, 1]) for (const dy of [-16, 16]) hung.rings(ROPE, [[top - 40 + dy, 70, 70, 0, s * 250], [top + 20 + dy, 70, 70, 0, s * 250]], "wrap", 8);
  if (broken) {
    hung.rod(ROPE, [250, top, 0], [265, 560, 0], 17, 17, "wrap", 5);
    plank(hung, PALE, [270, 580, 0], [225, 40, 60], 110, 20);
    hung.rod(ROPE, [-250, top, 0], [-262, 1330, 20], 17, 15, "wrap", 5);
    for (let k = 0; k < 4; k++) hung.tuft(ROPE, [-262, 1340, 20], [-262 + 45 * sin(k * 1.7), 1240, 20 + 45 * cos(k * 1.7)], 10, 7, "wrap");
    j.rod(ROPE, [40, 18, 210], [420, 22, 330], 17, 17, "wrap", 5);
    j.rod(ROPE, [420, 22, 330], [560, 18, 160], 17, 15, "wrap", 5);
    grass(j, -160, 60, 7); grass(j, 300, -160, 6);
  } else {
    for (const s of [-1, 1]) {
      hung.rod(ROPE, [s * 250, top, 0], [s * 250, h - 10, 0], 17, 17, "wrap", 6);
      hung.rings(RED, [[1230, 24, 24, 0, s * 250], [1330, 24, 24, 0, s * 250]], "wrap", 7);
    }
    plank(hung, PALE, [-330, h - 18, 0], [330, h - 18, 0], 125, 18);
    // bunting along the beam
    for (let k = 0; k < 7; k++) if (k !== 1 && k !== 5) j.tuft([RED, 0xffc23f, 0x4aa28e][k % 3], [-660 + k * 220, top - 40, 58], [-660 + k * 220, top - 215, 66], 66, 8, "leaf");
  }
  return made(g);
}

function books() {
  const g = new Sculpture(), j = g.body;
  j.rings(STONE, [[-20, 170, 170], [70, 140, 140], [95, 90, 90]], "rock", 8);
  plank(j, DARK, [0, 60, 0], [0, 780, 0], 55, 55);
  for (const s of [-1, 1]) j.rod(DARK, [0, 560, 0], [s * 230, 780, 0], 24, 24, "bark", 5);
  const blue = 0x3d6f91;
  plank(j, blue, [-340, 800, 0], [340, 800, 0], 200, 22);
  plank(j, blue, [-320, 1010, -190], [320, 1010, -190], 16, 200);
  for (const s of [-1, 1]) plank(j, 0x4b83a8, [s * 325, 810, 0], [s * 325, 1230, 0], 18, 190);
  plank(j, blue, [-320, 1015, -10], [320, 1015, -10], 170, 12);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++)
    plank(j, k % 2 ? 0xd06a3a : 0xb5532d, [-400, 1225 + k * 74, s * (240 - k * 88)], [400, 1225 + k * 74, s * (240 - k * 88)], 66, 38);
  plank(j, DARK, [-415, 1420, 0], [415, 1420, 0], 34, 20);
  for (const s of [-1, 1]) j.tuft(0x4b83a8, [s * 322, 1200, 0], [s * 322, 1400, 0], 200, 14, "plain");
  const spines = [RED, 0xffc23f, 0x4aa28e, CREAM, 0x8a5fb0, 0xd98d3e, 0x5f8f3e];
  for (let shelf = 0; shelf < 2; shelf++) for (let k = 0; k < 9; k++) {
    if (k === (shelf ? 6 : 3)) continue; // one is out on loan
    const x = -265 + k * 66, y = 825 + shelf * 205, h = 130 + 14 * ((k * 5 + shelf) % 4);
    plank(j, spines[(k * 3 + shelf) % 7], [x, y, 60], [x, y + h, 60], 26, 85, "plain");
  }
  // the little glass-less door stands open, with a brass knob
  const door = j.joint("door", [325, 1010, 190]);
  for (const y of [830, 1200]) plank(door, PALE, [345, y, 200], [560, y, 430], 14, 18);
  for (const [x, z] of [[345, 200], [560, 430]]) plank(door, PALE, [x, 815, z], [x, 1215, z], 18, 14);
  door.oval(BRASS, [545, 1010, 450], 18, 18, 18, "steel", 6);
  flower(j, 0xb673d6, -170, -10, 130, 190, 2); flower(j, 0xffc23f, 190, -10, 90, 150, .4); grass(j, 60, 170, 4);
  return made(g);
}

function paper(j: Joint, c: number, x: number, y: number, w: number, h: number, z: number, tilt = 0) {
  plank(j, c, [x - sin(tilt) * h, y - h, z], [x + sin(tilt) * h, y + h, z], w, 5, "plain");
  for (let k = 0; k < 3; k++) plank(j, 0x6b5a55, [x - w * .7, y + h * (.4 - k * .4), z + 9], [x + w * (k === 2 ? .1 : .7), y + h * (.4 - k * .4), z + 9], 2, 5, "plain");
  j.oval(RED, [x, y + h * .82, z + 14], 13, 13, 9, "steel", 6);
}
function board(broken: boolean) {
  const g = new Sculpture(), j = g.body;
  if (broken) {
    plank(j, DARK, [-600, -40, 0], [-600, 1550, 0], 46, 46);
    plank(j, DARK, [600, -40, 0], [760, 1330, -160], 46, 46);
    const fallen = j.joint("fallen", [-560, 1400, 40]);
    for (let k = 0; k < 4; k++) if (k !== 1) plank(fallen, k % 2 ? OAK : PALE, [-560, 830 + k * 160, 45], [k === 3 ? 260 : 560, 830 + k * 160, 45], 18, 76);
    fallen.rotation.z = -.42;
    plank(j, OAK, [-150, 25, 420], [620, 25, 300], 76, 18);
    j.rod(CREAM, [-360, 16, 520], [-180, 16, 560], 80, 80, "plain", 4);
    grass(j, -600, 90, 6); grass(j, 610, 90, 6); grass(j, 100, 230, 5);
    return made(g);
  }
  for (const s of [-1, 1]) {
    plank(j, DARK, [s * 620, -40, 0], [s * 620, 1640, 0], 48, 48);
    j.rings(STONE, [[-20, 130, 130, 0, s * 620], [60, 105, 105, 0, s * 620]], "rock", 7);
    for (let k = 0; k < 2; k++) plank(j, k ? 0x3f8f7d : 0x4aa28e, [-760, 1640 + k * 80, s * (190 - k * 100)], [760, 1640 + k * 80, s * (190 - k * 100)], 100, 42);
  }
  plank(j, DARK, [-780, 1765, 0], [780, 1765, 0], 36, 22);
  for (let k = 0; k < 5; k++) plank(j, k % 2 ? 0xc48a52 : PALE, [-575, 690 + k * 172, 10], [575, 690 + k * 172, 10], 18, 85);
  for (const y of [600, 1470]) plank(j, OAK, [-600, y, 25], [600, y, 25], 30, 30);
  paper(j, CREAM, -330, 1130, 170, 220, 44, .03);
  paper(j, 0xffdf8f, 60, 1270, 115, 120, 44, -.06);
  paper(j, 0xbfe3d0, 380, 1180, 125, 165, 44, .05);
  paper(j, 0xf6c3b4, 90, 890, 150, 115, 44, .02);
  paper(j, CREAM, 410, 840, 90, 110, 44, -.09);
  grass(j, -640, 130, 5); flower(j, RED, 660, -10, 130, 190, .5); grass(j, 700, 60, 3);
  return made(g);
}

function chimes() {
  const g = new Sculpture(), j = g.body;
  for (const s of [-1, 1]) {
    j.rings(STONE, [[-20, 140, 140, 0, s * 800], [70, 105, 105, 0, s * 800]], "rock", 7);
    j.rod(DARK, [s * 800, 30, 0], [s * 760, 1880, 0], 50, 42, "bark", 7);
    j.rod(DARK, [s * 770, 1560, 0], [s * 500, 1840, 0], 24, 24, "bark", 5);
  }
  j.rod(OAK, [-960, 1870, 0], [960, 1870, 0], 52, 46, "bark", 8);
  for (const s of [-1, 1]) j.oval(BRASS, [s * 965, 1870, 0], 58, 58, 58, "steel", 8);
  const metal = [0xd9a437, 0xcfd6d8, 0xc87f4a, 0xcfd6d8, 0xd9a437];
  for (let k = 0; k < 5; k++) {
    const x = -360 + k * 180, y = 1810, long = 640 - k * 85;
    const tube = j.joint("tube_" + k, [x, y, 0]);
    tube.rod(ROPE, [x, y, 0], [x, y - 190, 0], 8, 8, "plain", 4);
    tube.rod(metal[k], [x, y - 185, 0], [x, y - 185 - long, 0], 38, 38, "steel", 9);
    tube.rings(0x4d2530, [[y - 190 - long, 29, 29, 0, x], [y - 183 - long, 29, 29, 0, x]], "plain", 9);
    tube.rings(0x4aa28e, [[y - 240, 42, 42, 0, x], [y - 215, 42, 42, 0, x]], "steel", 9);
  }
  grass(j, -790, 110, 5); flower(j, 0xb673d6, 850, -10, 120, 210, .8); grass(j, 760, 140, 4);
  return made(g);
}

export const PEGS: Point[] = [[-150, 0, 190], [60, 0, -10], [230, 0, -210]];
function rings() {
  const g = new Sculpture(), j = g.body;
  for (let k = 0; k < 4; k++) plank(j, k % 2 ? OAK : PALE, [-330, 35, -300 + k * 200], [380, 35, -300 + k * 200], 94, 24);
  for (const s of [-1, 1]) plank(j, DARK, [s * 280, 8, -390], [s * 280, 8, 390], 40, 14);
  PEGS.forEach(([x, , z], k) => {
    j.rod([RED, 0xffc23f, 0x4aa28e][k], [x, 50, z], [x, 420 + k * 70, z], 34, 27, "bark", 7);
    j.oval(CREAM, [x, 430 + k * 70, z], 38, 34, 38, "plain", 7);
  });
  // the winner's cup stands on a post out of the way of the throws
  j.rod(DARK, [430, -30, 330], [430, 700, 330], 40, 36, "bark", 6);
  plank(j, OAK, [310, 710, 330], [550, 710, 330], 100, 16);
  j.rings(0xc9d2d6, [[728, 52, 52, 330, 430], [745, 22, 22, 330, 430], [790, 22, 22, 330, 430], [815, 66, 66, 330, 430], [930, 82, 82, 330, 430], [938, 70, 70, 330, 430]], "steel", 10);
  for (const s of [-1, 1]) {
    j.rod(0xc9d2d6, [430 + s * 72, 910, 330], [430 + s * 125, 880, 330], 11, 11, "steel", 5);
    j.rod(0xc9d2d6, [430 + s * 125, 880, 330], [430 + s * 62, 822, 330], 11, 11, "steel", 5);
  }
  grass(j, 440, 420, 4); grass(j, -340, -390, 4);
  return made(g);
}

/** How high the eyepiece sits. Everyone but Dot has to stoop to it. */
export const EYEPIECE = 1.14;
function telescope(broken: boolean) {
  const g = new Sculpture(), j = g.body, h = broken ? 640 : EYEPIECE * 1000 + 155;
  for (let k = 0; k < 3; k++) {
    const a = k * 2 * PI / 3 + .5, r = broken && k === 0 ? 520 : 360;
    j.rod(DARK, [sin(a) * r, -30, cos(a) * r], [sin(a) * 40, h, cos(a) * 40], 34, 28, "bark", 6);
    j.rod(BRASS, [sin(a) * r, -30, cos(a) * r], [sin(a) * r * .9, 60, cos(a) * r * .9], 40, 36, "steel", 6);
  }
  j.rings(BRASS, [[h - 40, 80, 80], [h + 30, 90, 90], [h + 60, 60, 60]], "steel", 9);
  const tube = j.joint("tube", [0, h + 90, 0]), y = h + 90;
  const at = (t: number): Point => [t * .87, y + t * .5, 0];
  const body = broken ? 0x5d6b5f : 0x2f5d80, trim = broken ? 0x8c7440 : BRASS;
  tube.rod(body, at(-330), at(300), 66, 82, "steel", 10);
  tube.rod(body, at(290), at(720), 92, 102, "steel", 10);
  tube.rod(trim, at(280), at(325), 104, 104, "steel", 10);
  tube.rod(trim, at(690), at(745), 116, 116, "steel", 10);
  tube.rod(trim, at(-460), at(-320), 38, 50, "steel", 9);
  tube.rod(0x33262b, at(-490), at(-455), 48, 42, "plain", 9);
  tube.rod(broken ? 0x6c7d80 : 0xbfe9ff, at(738), at(752), 96, 90, "plain", 10);
  if (broken) {
    tube.rotation.z = -.86;
    for (let k = 0; k < 3; k++) tube.rod(CREAM, at(756), [at(756)[0] + 6, at(756)[1] + 85 * sin(k * 2.2), 85 * cos(k * 2.2)], 5, 3, "plain", 4);
    for (let k = 0; k < 9; k++) j.tuft(k % 2 ? LEAF : LIME, [110 * sin(k * 1.9), 90 + k * 60, 110 * cos(k * 1.9)], [230 * sin(k * 1.9 + .5), 40 + k * 60, 230 * cos(k * 1.9 + .5)], 46, 12, "leaf");
    grass(j, 330, 220, 6); grass(j, -260, 210, 6); grass(j, -60, -350, 5);
  } else {
    // Dot's moon and star, let into the tube in brass
    tube.oval(BRASS, [at(100)[0], at(100)[1], 78], 34, 34, 10, "steel", 9);
    tube.oval(BRASS, [at(490)[0], at(490)[1], 98], 26, 26, 10, "steel", 5);
    flower(j, 0xf7f1ff, 340, -10, 290, 180, 1); grass(j, -300, 260, 4);
  }
  return made(g);
}

/** A book to hold, open; pages toward the reader (-Z). */
export function openBook(c: number) {
  const g = new Sculpture(), j = g.body;
  for (const s of [-1, 1]) {
    plank(j, c, [0, 0, 14], [s * 125, 0, -22], 9, 95, "plain");
    plank(j, CREAM, [0, 0, 0], [s * 115, 0, -36], 8, 84, "plain");
  }
  // the page being turned, from the right-hand pile to the left
  plank(j.joint("page", [0, 0, -9]), CREAM, [0, 0, -9], [-110, 0, -43], 1.5, 82, "plain");
  return made(g);
}

export const MODELS: Record<string, { before(): Sculpture; after(): Sculpture }> = {
  "project-bench": { before: () => bench(true), after: () => bench(false) },
  "project-birds": { before: () => plot(420, 360), after: birds },
  "project-cart": { before: () => plot(850, 420), after: cart },
  "project-draughts": { before: () => plot(760, 420), after: draughts },
  "project-swing": { before: () => swing(true), after: () => swing(false) },
  "project-books": { before: () => plot(430, 330), after: books },
  "project-board": { before: () => board(true), after: () => board(false) },
  "project-chimes": { before: () => plot(800, 300), after: chimes },
  "project-rings": { before: () => plot(460, 420), after: rings },
  "project-telescope": { before: () => telescope(true), after: () => telescope(false) },
};
