import * as T from "three";
import { Joint, Sculpture, sides, type Point } from "../combat/sculpt.ts";

const { abs, acos, atan2, cos, floor, hypot, max, min, sin, PI } = Math;
const cinnamon = 0xea6426, apricot = 0xff9637, russet = 0xb13e20, cocoa = 0x4d2530;
const cream = 0xffedc4, honey = 0xffbf59, ink = 0x241822, turquoise = 0x12c4b3;

// A smooth, short-lived gesture in a longer cycle.
function pulse(t: number, period: number, length: number) {
  return max(0, 1 - abs((t % period) - length) / length) ** 2;
}

/** How far along a walk is, in steps of one diagonal pair, and what a step covers. */
export interface Gait { at: number; last: number; /** mm */ length: number; /** mm to his left */ side?: number; /** radians */ turn: number }

// Where a pair's paws are, in steps from under the hips, and how high. They keep
// their spot of ground while the trunk passes over, then swing to the next. The
// leg reaches 125 mm either way, so a longer step has all four paws off the ground.
function pace({ at, last, length, side = 0 }: Gait, odd: number): [number, number] {
  const hold = min(0.5, 125 / hypot(length, side));
  const near = 2 * floor((at - odd) / 2) + odd;
  const from = max(near, 0), to = min(near + 2, last);
  // The walk starts and ends with both pairs under the hips.
  const leave = from + (from % 2 === odd ? hold : 0), land = to - (to % 2 === odd ? hold : 0);
  if (at <= leave) return [from - at, 0];
  if (at >= land) return [to - at, 0];
  const w = (at - leave) / (land - leave), swing = w * w * (3 - 2 * w);
  return [(from - leave) * (1 - swing) + (to - land) * swing, sin(PI * w)];
}

// Solve from the planted ankle up. Opposite diagonals step together. The
// elbows fold back while the stifles fold forward, even as the trunk bobs.
function foxLeg(root: Sculpture, s: number, front: boolean) {
  const x = s * (front ? 76 : 82), z = front ? 117 : -148;
  const id = (front ? "fore" : "hind") + s;
  const upper = new Joint("leg_" + id, [x, 289, z], root);
  const shin = upper.joint("shin_" + id, [x, 159, z]);
  const foot = shin.joint("paw_" + id, [x, 29, z]);
  const w = front ? 54 : 66;
  upper.rings(cinnamon, [
    [132, 33, 35, z, x], [177, 41, 51, z, x], [271, w, w + 15, z, x],
    [330, w - 5, w + 13, z, x], [372, 25, 34, z, x - 11 * s],
  ], "fur", 7);
  shin.rod(apricot, [x, 177, z], [x, 71, z], 39, 28, "fur", 7);
  shin.rod(cocoa, [x, 116, z], [x, 17, z], 37, 32, "fur", 7);
  shin.tuft(cocoa, [x, 97, z + 27], [x, 146, z + 34], 22, 13);
  foot.rings(cocoa, [
    [-21, 39, 56, z + 14, x], [-10, 48, 65, z + 14, x],
    [12, 44, 54, z + 10, x], [28, 30, 31, z, x],
  ], "fur");
  for (const k of [-1, 1])
    foot.oval(0x985043, [x + 16 * k, -7, z + 59], 19, 13, 19, "fur", 5);

  const dir = front ? 1 : -1;
  upper.rotation.order = "ZXY";
  return (gait: Gait, jump: number, bob: number) => {
    const [reach, swing] = pace(gait, s * dir > 0 ? 0 : 1);
    const lift = swing * min(1, hypot(gait.length, gait.side ?? 0) / 200 + abs(gait.turn));
    const yaw = reach * gait.turn, stand = z + dir * 19;
    const dx = x * cos(yaw) + stand * sin(yaw) - x + reach * (gait.side ?? 0);
    const dy = 239 + bob - 68 * lift - (front ? 75 : 96) * jump;
    const dz = stand * cos(yaw) - x * sin(yaw) - z + reach * gait.length + dir * 115 * jump;
    const down = hypot(dx, dy), splay = atan2(dx, dy);
    const bend = dir * acos(min(1, hypot(down, dz) / 260));
    upper.position.y = upper.rest.y + bob * 0.001;
    upper.rotation.x = atan2(-dz, down) + bend;
    upper.rotation.z = splay;
    shin.rotation.x = -2 * bend;
    foot.rotation.set(bend * 2 - upper.rotation.x + lift * 0.42 + jump * (front ? 0.27 : 0.93), yaw, -splay);
  };
}

export class Wick {
  readonly root = new Sculpture([0, 304, 0]).villageDyes();
  private readonly head = this.root.body.joint("head", [0, 487, 176]);
  private readonly eyes = this.head.joint("eyes", [0, 566, 348]);
  private readonly ears = sides.map(s => this.head.joint("ear" + s, [s * 110, 630, 174]));
  private readonly tail = this.root.body.joint("brush", [0, 310, -210]);
  private readonly tip = this.tail.joint("tuft", [28, 415, -508]);
  private readonly scarf = this.root.body.joint("ribbon", [101, 447, 96]);
  private readonly bell = this.root.body.joint("bell", [0, 401, 296]);
  private readonly spark = this.head.joint("wicklight", [0, 532, 497]);
  private readonly legs = sides.flatMap(s => [foxLeg(this.root, s, true), foxLeg(this.root, s, false)]);

  constructor() {
    const { root, head, eyes, tail, tip, scarf, bell, spark } = this;
    root.name = "Wick";
    const body = root.body;
    body.sweep(cinnamon, [0, 301, -273], [0, 308, 237], [
      [0, 58, 74], [0.15, 128, 141], [0.36, 132, 136], [0.55, 117, 115],
      [0.8, 134, 153], [1, 86, 97],
    ], "fur", 10);
    body.rod(cinnamon, [0, 316, 97], [0, 496, 188], 132, 123, "fur", 9);
    body.tuft(cream, [0, 445, 222], [0, 188, 232], 117, 68, "fur");
    body.rings(0x086870, [[378, 133, 129, 160], [416, 157, 151, 153], [462, 146, 133, 162]], "wrap", 10);
    body.rings(turquoise, [[399, 153, 146, 156], [428, 164, 155, 157], [477, 143, 128, 168]], "wrap", 10);
    body.oval(0x11a39f, [131, 434, 98], 57, 50, 42, "wrap");
    scarf.tuft(turquoise, [128, 447, 110], [200, 396, -111], 47, 30, "wrap");
    scarf.tuft(0x08828b, [123, 443, 96], [153, 490, -162], 44, 23, "wrap");
    bell.rod(0xaa5221, [0, 427, 266], [0, 367, 301], 16);
    bell.oval(0xffad27, [0, 363, 304], 43, 41, 38, "steel", 8);
    bell.rod(0xffdf6e, [0, 357, 304], [0, 365, 304], 46, 46, "steel", 8);
    bell.oval(cocoa, [0, 345, 336], 7, 9, 5);

    tail.sweep(russet, [0, 310, -206], [22, 351, -437], [[0, 61], [0.6, 96], [1, 91]], "fur");
    tail.sweep(cinnamon, [4, 319, -283], [33, 445, -552],
      [[0, 68], [0.34, 109, 113], [0.72, 132, 137], [1, 104, 107]], "fur", 9);
    tip.sweep(cream, [27, 402, -494], [58, 608, -677],
      [[0, 110, 115], [0.34, 120], [0.71, 76], [1, 6]], "fur", 9);
    tip.tuft(cream, [66, 478, -557], [153, 534, -662], 58, 51, "fur");
    tail.tuft(apricot, [21, 465, -421], [22, 593, -511], 67, 46, "fur");
    head.rings(cinnamon, [
      [435, 76, 87, 228], [486, 170, 144, 212], [556, 198, 167, 202],
      [632, 174, 149, 191], [692, 120, 96, 179], [708, 50, 56, 172],
    ], "fur", 10);
    head.oval(cream, [0, 472, 341], 86, 41, 88, "fur", 8);
    head.sweep(apricot, [0, 551, 316], [0, 508, 438],
      [[0, 87, 70], [0.56, 60, 38], [1, 39, 26]], "fur");
    head.oval(ink, [0, 519, 445], 39, 28, 28);
    head.oval(0xb48978, [-11, 535, 461], 12, 5, 6, "plain", 5);
    head.tuft(apricot, [-22, 679, 224], [48, 743, 139], 53, 40, "fur");
    head.tuft(cinnamon, [29, 686, 197], [99, 720, 148], 35, 34, "fur");
    for (const [i, s] of sides.entries()) {
      const ear = this.ears[i];
      ear.rings(cocoa, [
        [593, 77, 54, 175, 111 * s], [669, 80, 57, 170, 122 * s],
        [769, 50, 32, 158, 156 * s], [851, 8, 7, 141, 179 * s],
      ], "fur", 6);
      ear.rings(cinnamon, [
        [587, 77, 53, 180, 108 * s], [678, 82, 59, 179, 122 * s],
        [766, 48, 32, 172, 154 * s], [801, 22, 14, 159, 168 * s],
      ], "fur", 6);
      ear.tuft(0x8d3540, [109 * s, 647, 232], [170 * s, 802, 177], 58, 15);
      ear.tuft(0xffac87, [109 * s, 648, 241], [155 * s, 750, 206], 40, 12);
      head.tuft(russet, [141 * s, 535, 208], [232 * s, 586, 140], 55, 51, "fur");
      head.tuft(cream, [58 * s, 474, 293], [225 * s, 536, 216], 67, 67, "fur");
      head.tuft(cream, [76 * s, 493, 258], [190 * s, 435, 198], 47, 58, "fur");
      head.oval(cream, [37 * s, 492, 384], 60, 35, 55, "fur");
      head.rod(cocoa, [0, 477, 429], [34 * s, 470, 427], 5, 4);
      head.rod(cocoa, [34 * s, 470, 427], [52 * s, 479, 430], 4, 2);
      head.tuft(honey, [63 * s, 626, 337], [128 * s, 617, 300], 17, 16);
      eyes.oval(ink, [87 * s, 566, 343], 36, 48, 25, "plain", 8);
      eyes.oval(0xc36826, [87 * s, 558, 349], 30, 36, 23);
      eyes.oval(0x211520, [85 * s, 572, 354], 26, 34, 21);
      eyes.oval(0xfffce7, [85 * s - 10, 588, 371], 11, 13, 7);
      eyes.oval(0xffda87, [85 * s + 9, 545, 370], 5, 6, 4);
      eyes.tuft(ink, [109 * s, 581, 335], [137 * s, 593, 306], 10, 10);
      tail.tuft(apricot, [30 + 82 * s, 390, -417], [33 + 122 * s, 500, -554], 41, 34, "fur");
      spark.tuft(cream, [0, 532, 497], [s * 72, 532, 497], 19, 17);
      spark.tuft(cream, [0, 532, 497], [0, 532 + s * 94, 497], 19, 17);
    }
    spark.material = root.material.clone();
    spark.material.emissive.set(0xffb339);
    spark.castShadow = spark.receiveShadow = false;
    root.finish();
    this.update(0, 0, 0, 0);
  }

  /** Pass the gait on a replay, so the paws hold the ground and stop on pause. */
  update(t: number, stride: number, jump: number, light: number, affection=0,
    gait: Gait = { at: t * 16 / PI, last: Infinity, length: 196 * stride, turn: 0 }) {
    const walk = stride * (1 - jump), idle = (1 - stride) * (1 - jump) * (1 - light);
    const phase = gait.at * PI;
    const bob = 4 * sin(t * 3.9) - (30 + 14 * cos(phase * 2)) * walk - 19 * light;
    for (const leg of this.legs) leg(gait, jump, bob);
    this.root.body.position.y = this.root.body.rest.y + bob * 0.001;
    this.head.rotation.set(
      -0.13 + 0.035 * sin(3 * t) + 0.055 * walk * sin(phase * 2) - 0.16 * jump + 0.58 * light,
      idle * (0.23 * sin(t * 1.6) + 0.12 * sin(t * 2.2)),
      0.1 * idle * sin(t * 1.73) + 0.13 * light,
    );
    this.head.rotation.x-=affection*(.12+.065*sin(t*6));
    this.head.rotation.z+=affection*.12;
    this.eyes.scale.y = max(0.07, 1 - 1.5 * pulse(t + 1.2, 3.67, 0.17) - 0.18 * light - affection*.94);
    for (const [i, s] of sides.entries()) {
      const flick = pulse(t + 1.6 * i + 0.8, 3.4 + 0.7 * i, 0.26);
      this.ears[i].rotation.set(-0.35 * walk - 0.54 * jump - 0.21 * flick, 0, -s * (0.35 * flick + 0.09 * light));
    }
    this.tail.rotation.set(0.085 * sin(t * 3.1) + 0.11 * walk * sin(phase) - 0.47 * jump + 0.19 * light,
      0.34 * sin(t * 3.4) + 0.17 * walk * sin(phase) + affection*.48*sin(14*t), 0);
    this.tip.rotation.y = 0.22 * sin(t * 3.4 - 0.8);
    this.scarf.rotation.x = 0.11 * sin(5.4 * t) + 0.36 * jump + walk * (0.19 + 0.12 * sin(phase));
    this.bell.rotation.z = 0.1 * sin(t * 4.5) + 0.45 * walk * cos(phase);
    this.spark.visible = light > 0.01;
    this.spark.scale.setScalar(light);
    this.spark.rotation.z = t * 2;
  }
}

const spruce = 0x164f4b, night = 0x12353c, jade = 0x308073, sea = 0x64b790;
const brass = 0xae602a, gold = 0xf7b43d, dawn = 0xffdf74, bone = 0xffedba;

// Follow the tangent through each fork so the bark remains continuous as
// the branch turns. Each row holds a centre and a local radius, in mm.
type Knot = [number, number, number, number];
function branch(j: Joint, s: number, color: number, knots: Knot[]) {
  const points = knots.map(([x, y, z]) => new T.Vector3(x * s, y, z));
  j.loft(color, points.map((p, k) => {
    const tangent = points[min(k + 1, points.length - 1)].clone().sub(points[max(k - 1, 0)]).normalize();
    const normal = new T.Vector3(tangent.y, -tangent.x, 0).normalize();
    const face = normal.clone().cross(tangent);
    const r = knots[k][3];
    return Array.from({length: 7}, (_, i) => {
      const angle = i * 2 * PI / 7;
      return p.clone().addScaledVector(normal, sin(angle) * r).addScaledVector(face, cos(angle) * r);
    });
  }), "bark");
}

function antler(head: Joint, s: number) {
  branch(head, s, 0xcf7e2f, [
    [203, 4310, 1670, 173], [444, 4730, 1590, 143], [827, 4920, 1440, 134],
    [1380, 5020, 1230, 112], [1900, 5310, 968, 85], [2320, 5800, 796, 60],
    [2510, 6330, 508, 7],
  ]);
  branch(head, s, gold, [
    [647, 4820, 1520, 108], [929, 5310, 1530, 101], [887, 5680, 1450, 78],
    [712, 6090, 1380, 47], [834, 6580, 1040, 6],
  ]);
  branch(head, s, gold, [
    [1600, 5160, 1110, 96], [1470, 5630, 974, 76], [1700, 6100, 804, 51], [1640, 6470, 607, 4],
  ]);
  branch(head, s, dawn, [[2280, 5740, 810, 62], [2700, 5850, 732, 45], [3020, 6200, 790, 7]]);
  branch(head, s, dawn, [[800, 5920, 1410, 63], [425, 6240, 1250, 48], [329, 6500, 1060, 6]]);
  branch(head, s, honey, [[1920, 5350, 967, 66], [2390, 5370, 1240, 48], [2650, 5590, 1300, 6]]);
  branch(head, s, dawn, [[1520, 5570, 970, 55], [1240, 5900, 800, 36], [1230, 6180, 690, 4]]);
  for (const [k, [x, y, z]] of [
    [760, 6300, 1230], [923, 5620, 1460], [1610, 5900, 861], [2420, 6080, 635],
    [2720, 5880, 737], [2190, 5660, 838], [2360, 5370, 1240],
  ].entries()) {
    const sign = k % 2 ? 1 : -1;
    head.tuft(k % 3 ? dawn : gold, [s * x, y, z], [s * (x + sign * 260), y + 214, z + 24], 90, 45, "leaf");
    head.tuft(k % 2 ? honey : 0xff8d31, [s * x, y, z], [s * (x - sign * 193), y + 132, z - 81], 75, 53, "leaf");
  }
  head.rod(brass, [s * 299, 4450, 1648], [s * 370, 4570, 1627], 177, 178, "steel", 8);
  head.rod(dawn, [s * 319, 4480, 1643], [s * 344, 4526, 1636], 186, 187, "steel", 8);
}

// Each pendulum hangs freely below its own branch even during the deep bow.
function lantern(head: Joint, s: number, x: number, y: number, z: number, drop: number) {
  x *= s;
  const lamp = head.joint("lantern" + x, [x, y, z]);
  const h = y - drop;
  lamp.rod(0xcf8535, [x, y, z], [x, h, z], 12, 8, "steel", 5);
  lamp.oval(gold, [x, h + 220, z], 38, 46, 38, "steel", 5);
  lamp.rod(gold, [x, h + 155, z], [x, h + 88, z], 36, 92, "steel");
  lamp.rings(bone, [
    [h - 136, 9, 9, z, x], [h - 32, 107, 107, z, x],
    [h + 56, 96, 96, z, x], [h + 113, 52, 52, z, x],
  ], "plain", 6);
  lamp.rod(gold, [x, h - 122, z], [x, h - 221, z], 38, 3);
  return lamp;
}

function stagLeg(legs: Joint, s: number, front: boolean) {
  const x = (front ? 384 : 414) * s, z = front ? 729 : -918;
  const ankle = z + (front ? 65 + 136 * s : -165 - 137 * s);
  const joint = front ? ankle - 72 : ankle - 185;
  legs.rings(spruce, [
    [963, 104, 102, joint, x], [1190, 143, 151, joint, x],
    [1580, front ? 146 : 225, front ? 188 : 293, z + (front ? -87 : 184), x],
    [2040, 238, front ? 322 : 405, z, x], [2390, 258, 415, z, x - s * 68],
    [2650, 174, 187, z, x - s * 140],
  ], "fur");
  legs.rings(night, [
    [151, 110, 135, ankle, x], [337, 122, 126, ankle - 56, x],
    [766, 92, 105, joint, x], [1120, 136, 143, joint, x],
  ], "fur");
  for (const i of [-1, 1]) {
    const hoof = x + i * 67;
    legs.rings(0x292635, [
      [0, 71, 226, ankle + 86, hoof], [81, 86, 221, ankle + 86, hoof],
      [220, 66, 149, ankle, hoof],
    ], "steel", 6);
  }
  legs.rod(brass, [x, 207, ankle], [x, 341, ankle - 52], 146, 142, "steel", 8);
  legs.rod(dawn, [x, 254, ankle - 20], [x, 295, ankle - 37], 155, 149, "steel", 8);
  legs.tuft(gold, [x, 275, ankle + 99], [x, 697, joint + 110], 63, 38, "steel");
  legs.tuft(jade, [x + s * 85, 1250, joint], [x + s * 153, 859, joint - 215], 98, 117, "fur");
}

function mantle(back: Joint, s: number) {
  // Scalloped lichen skirt with ripening fruit at the shoulders.
  for (let i = 0; i < 8; i++) {
    const z = 967 - i * 282, x = [480, 638, 675, 635, 588, 602, 617, 490][i];
    const y = [2970, 3070, 2990, 2890, 2860, 2870, 2920, 2900][i];
    back.tuft(i % 2 ? 0x377343 : 0x557f34, [s * (x - 141), y - 125, z],
      [s * (x + 59), y - 787 + (i % 3) * 90, z - 303], 185, 226, "leaf");
    back.tuft(i % 3 ? 0x8cae39 : 0xc9c045, [s * 157, y - 116, z],
      [s * (x + 108), y - 398, z - 287], 174, 231, "leaf");
    back.tuft(i % 2 ? 0xb7ca48 : 0x7fa735, [s * 133, y - 63, z],
      [s * (x - 73), y + 81, z - 159], 118, 143, "leaf");
    if (i === 1 || i === 2 || i === 6) {
      const fruit: Point = [s * (x + 46), y - 408, z - 93];
      back.oval(0xf87524, fruit, 97, 108, 99, "husk");
      back.tuft(dawn, [fruit[0], fruit[1] + 70, fruit[2]], [s * (x + 213), y - 240, z - 89], 56, 46, "leaf");
    }
    back.oval(i % 2 ? gold : sea, [s * (x - 61), y - 865 + (i % 3) * 93, z - 230], 39, 49, 52);
  }
}

function sunDisc(sun: Joint) {
  const point = (i: number, r: number, z = 1560): Point =>
    [sin(i * PI / 12) * r, 5530 + cos(i * PI / 12) * r, z];
  for (let i = 0; i < 24; i++) {
    sun.rod(gold, point(i, 446), point(i + 1, 446), 31, 31, "steel", 5);
    if (!(i % 3)) sun.tuft(dawn, point(i, 436), point(i, i % 6 ? 564 : 672), 55, 43, "steel");
  }
  sun.sweep(gold, [0, 5530, 1480], [0, 5530, 1650],
    [[0, 283], [0.43, 355], [0.65, 355], [1, 293]], "steel", 16);
  sun.rod(dawn, [0, 5530, 1648], [0, 5530, 1660], 283, 279, "plain", 16);
  for (const s of sides) {
    sun.tuft(bone, [0, 5530, 1662], [0, 5530 + s * 319, 1662], 92, 28);
    sun.tuft(bone, [0, 5530, 1662], [s * 237, 5530, 1662], 61, 28);
  }
}

export class Aravel {
  readonly root = new Sculpture([0, 2210, 0]).villageDyes();
  private readonly neck = this.root.body.joint("neck", [0, 2570, 751]);
  private readonly head = this.neck.joint("head", [0, 4100, 1610]);
  private readonly eyes = this.head.joint("eyes", [0, 4065, 2180]);
  private readonly ears = sides.map(s => this.head.joint("ear" + s, [341 * s, 4250, 1710]));
  private readonly tail = this.root.body.joint("tail", [0, 2440, -1370]);
  private readonly beard = this.head.joint("beard", [0, 3430, 2180]);
  private readonly sun = this.head.joint("sun", [0, 5530, 1560]);
  private readonly lamps = sides.flatMap(s => [
    lantern(this.head, s, 1380, 5020, 1230, 666),
    lantern(this.head, s, 2030, 5450, 913, 953),
    lantern(this.head, s, 2420, 5400, 1250, 504),
  ]);

  constructor() {
    const { root, neck, head, eyes, tail, beard, sun } = this;
    root.name = "Switchback";
    const back = root.body, legs = new Joint("legs", [0, 0, 0], root);
    back.sweep(spruce, [0, 2240, -1540], [0, 2240, 1300], [
      [0, 310, 352], [0.13, 616, 645], [0.33, 566, 529], [0.56, 611, 605],
      [0.77, 671, 785], [0.89, 578, 667], [1, 292, 406],
    ], "fur", 10);
    back.tuft(jade, [0, 2530, 1120], [0, 1330, 854], 468, 247, "fur");
    tail.tuft(jade, [0, 2520, -1400], [0, 1780, -1750], 229, 175, "fur");
    tail.tuft(bone, [0, 2260, -1560], [0, 1720, -1820], 158, 162, "fur");
    neck.rings(spruce, [
      [2050, 424, 431, 848], [2590, 564, 604, 857], [3200, 453, 548, 1090],
      [3740, 342, 422, 1305], [4210, 311, 376, 1551],
    ], "fur", 10);
    neck.tuft(sea, [0, 3730, 1582], [0, 2230, 1364], 333, 230, "fur");
    neck.rings(bone, [
      [2370, 8, 8, 1551], [3040, 225, 128, 1654], [3410, 177, 115, 1678], [3710, 49, 51, 1568],
    ], "fur", 7);
    neck.rod(brass, [0, 3060, 1032], [0, 3280, 1120], 566, 537, "steel", 10);
    neck.rod(gold, [0, 3130, 1060], [0, 3198, 1087], 575, 566, "steel", 10);
    neck.rod(brass, [0, 3100, 1732], [0, 3087, 1850], 211, 209, "steel", 8);
    neck.rod(dawn, [0, 3087, 1844], [0, 3086, 1870], 170, 155, "steel", 8);
    neck.oval(0x119374, [0, 3082, 1865], 103, 126, 55, "steel");
    neck.tuft(gold, [0, 2928, 1819], [0, 2494, 1657], 90, 66, "steel");

    head.rings(spruce, [
      [3350, 163, 178, 2334], [3490, 247, 287, 2351], [3650, 232, 278, 2250],
      [3900, 324, 371, 2079], [4090, 403, 424, 1860], [4300, 382, 423, 1730],
      [4490, 292, 286, 1630], [4560, 184, 148, 1590],
    ], "fur", 10);
    head.rings(bone, [
      [3530, 101, 62, 2560], [3650, 47, 48, 2506], [3900, 39, 46, 2425],
      [4090, 106, 62, 2246], [4340, 119, 71, 2043],
    ], "fur", 6);
    head.oval(bone, [0, 3460, 2447], 231, 119, 193, "fur", 8);
    head.oval(ink, [0, 3523, 2572], 181, 109, 114, "fur", 8);
    beard.tuft(sea, [0, 3430, 2200], [0, 2810, 2031], 142, 125, "fur");
    beard.tuft(bone, [0, 3440, 2250], [0, 2901, 2112], 96, 107, "fur");

    for (const [i, s] of sides.entries()) {
      stagLeg(legs, s, true);
      stagLeg(legs, s, false);
      mantle(back, s);
      antler(head, s);
      for (let k = 0; k < 5; k++) {
        const h = 4040 - 293 * k, x = 218 + 38 * k, z = 1440 - 113 * k;
        neck.tuft(k % 2 ? jade : night, [s * x, h, z], [s * (x + 263), h - 439, z - 635], 158, 203, "fur");
        neck.tuft(k % 2 ? 0x61923c : 0x80a841, [s * (x + 55), h, z - 151],
          [s * (x + 202), h - 216, z - 704], 126, 132, "leaf");
      }
      neck.rod(brass, [s * 411, 3037, 1381], [s * 127, 3024, 1744], 112, 84, "steel");
      neck.rod(gold, [s * 426, 3074, 1436], [s * 151, 3090, 1777], 62, 47, "steel");
      const ear = this.ears[i];
      ear.tuft(night, [s * 293, 4194, 1755], [s * 1050, 4530, 1508], 176, 214, "fur");
      ear.tuft(jade, [s * 361, 4209, 1888], [s * 941, 4508, 1597], 97, 148, "fur");
      ear.tuft(dawn, [s * 365, 4215, 1986], [s * 872, 4498, 1680], 56, 71, "leaf");
      head.tuft(sea, [s * 247, 4085, 1893], [s * 489, 3630, 1633], 152, 154, "fur");
      head.tuft(bone, [s * 256, 3950, 2227], [s * 437, 4098, 1806], 91, 88, "fur");
      head.tuft(bone, [s * 205, 3970, 2275], [s * 134, 3610, 2492], 77, 62, "fur");
      head.tuft(bone, [s * 124, 4120, 2207], [s * 391, 4307, 1938], 61, 69, "fur");
      head.tuft(gold, [s * 184, 4164, 2174], [s * 377, 4342, 1920], 39, 39, "steel");
      head.rod(ink, [s * 149, 4028, 2239], [s * 346, 4100, 2104], 25, 18);
      eyes.oval(ink, [s * 255, 4065, 2175], 105, 74, 64, "plain", 8);
      eyes.oval(dawn, [s * 250, 4067, 2201], 80, 50, 51, "plain", 8);
      eyes.oval(ink, [s * 244, 4067, 2241], 16, 42, 17);
      eyes.oval(0xfffbdc, [s * 229, 4085, 2252], 18, 16, 15);
      head.oval(0x463134, [s * 92, 3561, 2652], 48, 27, 39);
      head.tuft(brass, [0, 4284, 2072], [s * 351, 4604, 1836], 97, 64, "steel");
      head.tuft(gold, [0, 4290, 2123], [s * 340, 4599, 1864], 68, 54, "steel");
    }
    head.rings(gold, [
      [4080, 9, 9, 2301], [4418, 150, 86, 2085], [4770, 9, 10, 1840],
    ], "steel", 6);
    head.rings(0x109480, [
      [4250, 5, 10, 2247], [4418, 84, 48, 2151], [4611, 6, 6, 2010],
    ], "steel", 6);
    sunDisc(sun);
    sun.material = root.material.clone();
    sun.material.emissive.set(0xff9a24);
    for (const j of this.lamps) j.material = sun.material;
    root.finish();
    this.update(0, 0);
  }

  update(t: number, awake: number) {
    const breath = sin(t * 1.48), bow = 1 - awake;
    this.root.body.position.y = this.root.body.rest.y + 0.022 * breath;
    this.neck.rotation.x = 0.552 * bow + 0.013 * breath;
    this.head.rotation.set(
      0.28 * bow - 0.041 * awake + 0.017 * sin(1.48 * t - 0.72),
      0.09 * awake * sin(0.63 * t), 0.026 * sin(0.81 * t),
    );
    this.eyes.scale.y = max(0.01, awake * (1 - 1.4 * pulse(t + 1.5, 6.1, 0.36)));
    this.eyes.visible = this.eyes.scale.y > 0.05;
    this.tail.rotation.x = 0.13 * sin(t * 2.32);
    this.tail.rotation.z = 0.2 * sin(t * 1.74);
    for (const [i, s] of sides.entries()) {
      const flick = pulse(t + i * 1.9 + 2.8, 4.7, 0.38);
      this.ears[i].rotation.z = s * (0.31 * awake * flick - 0.34 * bow);
    }
    this.sun.rotation.z = 0.057 * sin(0.77 * t);
    this.sun.position.y = this.sun.rest.y + 0.042 * sin(1.23 * t);
    this.sun.material.emissiveIntensity = 0.045 + awake * (0.59 + 0.13 * sin(2.36 * t));
    const tilt = this.neck.rotation.x + this.head.rotation.x;
    this.beard.rotation.x = -0.64 * tilt + 0.069 * sin(1.48 * t - 1.25);
    for (let i = 0; i < this.lamps.length; i++) {
      const phase = t * (1.75 + (i % 3) * 0.29) + i;
      this.lamps[i].rotation.set(-tilt + 0.072 * sin(phase), 0, 0.13 * sin(phase + 1.17));
    }
  }
}
