import * as THREE from "three";
import type { Pose } from "./pose.ts";

// Articulations are specified in game axes (forward +Z, up +Y). A Blender bone's
// local Y points at its child, so each joint needs its own change of basis.
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const tau = Math.PI * 2;
const shuffleLength = .51;
const { sin, cos, min, max, acos, atan2, hypot } = Math;
const { lerp, clamp, smoothstep } = THREE.MathUtils;

// Blend constraints over a narrow band, matching the slope on either side.
function softMax(a: number, b: number, width: number) {
  return max(a, b) + max(0, width - Math.abs(a - b)) ** 2 / (4 * width);
}

// Evenly spaced control points around one stride, starting with that foot
// supporting the body. Distances are in metres on the founder, pitch in radians.
// The heel comes up before the knee passes. The boot starts sweeping back
// before touchdown, so landing doesn't require a sudden reversal.
const walk = {
  forward: [-.011, -.09, -.157, -.20, -.231, -.236, -.201, -.131, -.04, .06, .156, .216, .21, .167, .116, .055],
  rise: [0, 0, .002, .009, .038, .083, .108, .10, .079, .06, .04, .027, .013, .005, 0, 0],
  pitch: [0, 0, .01, .093, .34, .57, .65, .52, .32, .14, -.055, -.18, -.165, -.064, 0, 0],
};
const sprint = {
  forward: [-.01, -.231, -.337, -.324, -.294, -.253, -.199, -.144, -.088, -.021, .063, .152, .207, .237, .283, .202],
  rise: [-.002, .009, .123, .136, .168, .202, .23, .227, .198, .164, .13, .109, .094, .072, .09, .003],
  pitch: [0, .069, .73, .98, 1.1, 1.03, .96, .88, .66, .39, .17, .026, -.1, -.14, -.108, -.034],
};

// The walking heel hangs in front until the weight comes over it.
// Leave a flat stretch either side of mid-support for the planted sole.
const stroll = {
  forward: [0, -.064, -.126, -.188, -.25, -.30, -.242, -.126, -.009, .112, .209, .262, .25, .188, .125, .063],
  rise: [0, 0, .002, .016, .066, .111, .132, .116, .087, .071, .065, .061, .043, .011, 0, 0],
  pitch: [0, 0, .017, .121, .385, .612, .671, .52, .32, .14, -.075, -.18, -.16, -.058, 0, 0],
};

// Free travel. Each curve starts at mid-support, at the point where the
// ground is moving fastest under the hips. The trailing heel folds up
// before the knee comes through. The jog and sprint share this timing.
const bound = {
  forward: [-.012, -.183, -.317, -.349, -.335, -.284, -.213, -.124, -.027, .084, .192, .256, .294, .312, .298, .177],
  rise: [-.006, .022, .143, .207, .257, .285, .276, .224, .177, .155, .151, .149, .131, .111, .082, .002],
  pitch: [0, .137, .79, 1.18, 1.34, 1.31, 1.18, .96, .63, .33, .13, -.035, -.165, -.23, -.16, -.025],
};

// Periodic cubic B-spline. Position, velocity and acceleration all match at
// the loop seam. Keep the two feet exactly half a cycle apart at any rate.
function strideCurve(points: number[], t: number) {
  const i = Math.floor(t), n = points.length;
  const u = t - i, v = 1 - u;
  return (v ** 3 * points[(i + n - 1) % n] + (4 - 6 * u * u + 3 * u ** 3) * points[i % n]
    + (4 - 6 * v * v + 3 * v ** 3) * points[(i + 1) % n] + u ** 3 * points[(i + 2) % n]) / 6;
}

class Joint {
  readonly object: THREE.Bone;
  readonly origin: THREE.Vector3;
  readonly parentBasis = new THREE.Quaternion();
  readonly inverse = new THREE.Quaternion();
  readonly basis = new THREE.Quaternion();
  readonly rest: THREE.Vector3;

  constructor(model: THREE.Object3D, name: string) {
    this.object = model.getObjectByName(name) as THREE.Bone;
    const o = this.object;
    const toModel = model.matrixWorld.clone().invert();
    this.origin = o.position.clone();
    this.rest = new THREE.Vector3().setFromMatrixPosition(toModel.clone().multiply(o.matrixWorld));
    this.parentBasis.setFromRotationMatrix(toModel.multiply(o.parent!.matrixWorld)).normalize();
    this.inverse.copy(this.parentBasis).invert();
    this.basis.copy(this.parentBasis).multiply(o.quaternion);
  }

  rotate(x: number, y = 0, z = 0) {
    this.turn(q.setFromEuler(e.set(x, y, z)));
  }

  turn(delta: THREE.Quaternion) {
    this.object.quaternion.copy(this.inverse).multiply(delta).multiply(this.basis);
  }

  blend(target: THREE.Quaternion, weight: number) {
    this.object.quaternion.slerp(q.copy(this.inverse).multiply(target).multiply(this.basis), weight);
  }

  offset(x: number, y: number, z: number) {
    this.object.position.set(x, y, z).applyQuaternion(this.inverse).add(this.origin);
  }
}

// Rest poses in character space. Elbow and palm landmarks are in mm with
// positive depth toward the camera. Angles at the wrist are in radians.
// Aim each bone independently so a costume change cannot stretch the arms.
type ArmPose = [number, number, number, number, number, number, number?, number?, number?];
const rests: Record<string, Partial<Record<"l" | "r", ArmPose>>> = {
  // Palm against the belt, free hand just behind the stride.
  player:     { l: [319, 721, -20, 212, 641, 163, .2, -.33, -.4] },
  wizard_briar:   { l: [232, 669, 61, 145, 686, 203, .18, -.28, .2] },
  wizard_flint:   { l: [336, 707, -16, 199, 644, 147, .22, -.33, -.27] },
  wizard_kite:    { l: [272, 772, 45, 104, 776, 190, .22, -.45, .15] },
  wizard_maris:   { l: [224, 731, 71, 28, 799, 237, -.24, -.33, .1] },
  wizard_nix:     { l: [249, 685, 42, 64, 670, 162, .14, -.08, .24] },
  wizard_orrin:   { l: [262, 800, 60, 88, 826, 205, .22, -.45, .19] },
  wizard_solenne: { l: [240, 742, 61, 49, 720, 249, .23, -.55, .09] },
  innkeeper:  { r: [-382, 748, 45, -178, 670, 294, .22, .24, .25] },
  miller:     { l: [212, 740, 77, 33, 757, 240, .3, -.15, .22] },
  fisher:     { r: [-252, 707, 27, -279, 589, 209, -.33, .12, .24] },
  merchant:   { r: [-308, 712, 6, -197, 640, 199, .14, .32, .41],
                l: [214, 732, 59, 95, 701, 244, -.15, -.65, .18] },
  baker:      { l: [273, 679, 69, 123, 694, 247, .25, -.09, .12] },
  smith:      { l: [323, 752, -39, 164, 653, 141, .21, -.06, .12],
                r: [-252, 796, 47, -239, 621, 191, .06, .12, -.76] },
  librarian:  { l: [229, 733, 94, 52, 696, 252, -.22, -.4, -.08],
                r: [-185, 729, 83, -48, 838, 237, -.22, .4, .08] },
  herbalist:  { r: [-200, 727, 93, -66, 784, 253, .1, .21, .32] },
  mayor:      { l: [396, 769, 71, 170, 656, 277, -.14, -.25, .19] },
  tinker:     { r: [-261, 720, 44, -69, 792, 236, -.08, .46, .28] },
  captain:    { l: [320, 735, 112, 81, 778, 259, -.24, -.12, .2],
                r: [-331, 723, 123, -95, 675, 286, .12, .24, .13] },
  lord_vane:  { r: [-303, 731, 12, -119, 803, 243, .1, .28, .49] },
  orchard_keeper: {
    l: [187, 734, 110, 79, 862, 258, .08, -.22, -.32],
    r: [-234, 709, -34, -257, 503, -75, -.12, .28, .29],
  },
};

// Half-width and front clearance at belt and chest, including a mitten.
const clearance: Record<string, [number, number, number]> = {
  player: [.292, .3, .27], innkeeper: [.368, .355, .338],
  miller: [.225, .232, .279], fisher: [.279, .269, .235],
  merchant: [.256, .222, .302], baker: [.281, .253, .287],
  smith: [.262, .269, .322], librarian: [.253, .254, .256],
  herbalist: [.268, .299, .273], mayor: [.333, .321, .321],
  tinker: [.23, .244, .245], captain: [.318, .316, .28],
  lord_vane: [.23, .216, .226], orchard_keeper: [.258, .235, .241],
};

function restingArm(upper: Joint, fore: Joint, grip: Joint, hipY: number, pose?: ArmPose) {
  if (!pose) return;
  const [ex, ey, ez, px, py, pz, pitch = 0, yaw = 0, roll = 0] = pose;
  const elbow = new THREE.Vector3(ex, ey, ez);
  const shoulder = upper.rest.clone().multiplyScalar(557 / hipY);
  const lift = new THREE.Quaternion().setFromUnitVectors(
    fore.rest.clone().sub(upper.rest).normalize(), elbow.clone().sub(shoulder).normalize());
  const bend = new THREE.Quaternion().setFromUnitVectors(
    grip.rest.clone().sub(fore.rest).normalize(), new THREE.Vector3(px, py, pz).sub(elbow).normalize());
  return { lift, bend: bend.premultiply(lift.clone().invert()), wrist: new THREE.Quaternion().setFromEuler(e.set(pitch, yaw, roll)) };
}

/**
 * A damped spring, solved exactly for a target that holds still during the frame, so it moves the
 * same at any frame rate. w sets the speed (rad/s), z the bounce (1 = none, .4 = loose).
 */
export class Spring {
  x = 0;
  v = 0;
  constructor(private w: number, private z = 1) {}
  to(target: number, dt: number, w = this.w) {
    const z = this.z, d = this.x - target;
    const fade = Math.exp(-z * w * dt);
    if (z >= 1) {
      const k = this.v + w * d;
      this.x = target + (d + k * dt) * fade;
      this.v = (this.v - w * k * dt) * fade;
    } else {
      const wd = w * Math.sqrt(1 - z * z), c = cos(wd * dt), s = sin(wd * dt);
      const k = (this.v + z * w * d) / wd;
      this.x = target + (d * c + k * s) * fade;
      this.v = (this.v * c - (z * w * this.v + w * w * d) / wd * s) * fade;
    }
    return this.x;
  }
  /** Put it somewhere by hand, but keep the speed it moved at. */
  drag(x: number, dt: number) {
    this.v = dt > 0 ? clamp((x - this.x) / dt, -9, 9) : 0;
    this.x = x;
  }
  /** Follow an angle the short way round. */
  turn(target: number, dt: number) {
    return this.to(this.x + atan2(sin(target - this.x), cos(target - this.x)), dt);
  }
}

/** Ease a ground velocity toward the wanted one (m/s): full speed after about a tenth of a second, a short slide to a stop. */
export function steer(v: { x: number; z: number }, x: number, z: number, dt: number) {
  const dx = x - v.x, dz = z - v.z, d = hypot(dx, dz), most = (x || z ? 52 : 70) * dt;
  const k = d > most ? most / d : 1;
  v.x += dx * k;
  v.z += dz * k;
}

/** What the rig needs to know about the frame besides the pose. The animator keeps one and refills it. */
export class Motion {
  time = 0;
  /** Stride clock (rad), how much of the stride shows, how much of it is a run, steps per second. */
  phase = 0;
  moving = 0;
  run = 0;
  /** Free locomotion separates the change of gait from the extra reach of a sprint. */
  travel = false;
  /** Only a plain resting stance can borrow the side drape of free travel. */
  idle = false;
  flight = 0;
  sprint = 0;
  bounce = 1;
  stride = 1;
  cadence = 1;
  speed = 0;
  /** How the character moved over the ground this frame (m, in its own axes) and turned (rad). */
  dx = 0;
  dz = 0;
  turn = 0;
  /** Whether each arm may hang the way the character likes to carry it. */
  restL = true;
  restR = true;
  /** Pip rides on the left shoulder. */
  riding = false;
  /** Turns the whole character about its feet (a spin in the air). */
  spin = 0;
  /** Additional pelvis yaw independent of the chest's final orientation. */
  hipTurn = 0;
  /** Keep the trailing boot on its landing spot until the recovery step. */
  rearPlant = 0;
  /** Size of the shifts of weight, and breaths per second. */
  shift = 1;
  // Foot placement changes discretely when the weight is on the far hip.
  stance = 0;
  footwork = false;
  weight = 0;
  breath = 1.7;
  /** The right hand uses a tool; the tool itself, and how firmly the left hand helps to hold it. */
  armed = false;
  tool: THREE.Object3D | null = null;
  grab = 0;
}

const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), vd = new THREE.Vector3();
const down = new THREE.Vector3(0, -1, 0);
const m4 = new THREE.Matrix4();

// Stow an everyday prop when a borrowed clip needs the same palm.
const props: Record<string, Partial<Record<"l" | "r", string>>> = {
  fisher: { r: "rod", l: "tackle_box" }, smith: { r: "hammer" },
  mayor: { r: "cane" }, baker: { r: "rolling_pin" }, lord_vane: { l: "ledger" },
};

function limb(model: THREE.Object3D, side: "l" | "r", id: string, hipY: number) {
  const joint = (label: string) => new Joint(model, label + "_" + side);
  const upper = joint("upper"), fore = joint("fore"), grip = joint("grip"), thigh = joint("thigh");
  const arm = fore.rest.clone().sub(upper.rest), lower = grip.rest.clone().sub(fore.rest);
  const item = props[id]?.[side];
  // The toe joint is well behind the end of the boot. Each sole has
  // a different length, so read its front edge once from the bind mesh.
  const boot = model.getObjectByName("leg_" + side) as THREE.Mesh | undefined;
  const vertices = boot?.geometry?.attributes.position;
  let front = 0;
  if (vertices) {
    for (let i = 0; i < vertices.count; i++) {
      if (vertices.getY(i) < .004) front = max(front, vertices.getZ(i));
    }
  }
  return {
    front,
    prop: item ? model.getObjectByName(item) as THREE.SkinnedMesh | undefined : undefined, stowed: 0,
    rest: restingArm(upper, fore, grip, hipY, rests[id]?.[side]),
    sign: side === "l" ? 1 : -1, side,
    collar: joint("collar"), upper, fore, hand: joint("hand"), grip,
    hem: joint("hem"), trail: joint("trail"), thigh, shin: joint("shin"), foot: joint("foot"), toe: joint("toe"),
    armLength: arm.length(), foreLength: lower.length(), armAxis: arm.normalize(), foreAxis: lower.normalize(),
    // the arm follows its pose with a little drag and overshoot
    ax: new Spring(30, .66), ay: new Spring(30, .72), az: new Spring(30, .72),
    wasUpper: upper.object.quaternion.clone(), wasFore: fore.object.quaternion.clone(),
    flex: new Spring(24, .8), wrist: new Spring(20, .55), relaxed: new Spring(16),
    // where the foot is (its own axes: right of the hips, ahead, toes out), and how far that is off the pose
    x: thigh.rest.x, z: 0, yaw: 0, offX: new Spring(19), offY: new Spring(19), offZ: new Spring(19), offYaw: new Spring(19),
    held: true, spent: false, step: -1, fromX: 0, fromZ: 0, fromYaw: 0, rise: 0, pitch: 0, roll: 0,
  };
}
type Limb = ReturnType<typeof limb>;

export class HumanRig {
  private root: Joint;
  private hips: Joint;
  private spine: Joint;
  private chest: Joint;
  private neck: Joint;
  private skull: Joint;
  private legs: Limb[];
  private undoHips = new THREE.Quaternion();
  private strideLength = 1;
  private travelX = 0;
  private travelZ = 1;
  private shufflePhase = 0;
  // momentum: the pace the body has got used to, the lean into a change of pace, the bank into a
  // turn, the head leading it, and what trails behind (head, coat)
  private pace = 0;
  private surge = new Spring(13, .55);
  private pivot = new Spring(28, .85);
  private bank = new Spring(12, .6);
  private lead = new Spring(16, .8);
  private nod = new Spring(13, .45);
  private coat = new Spring(10, .32);
  private swish = new Spring(11, .35);
  private drop = new Spring(26);
  private support = new Spring(16);
  readonly hipY: number;
  readonly grip: THREE.Bone;
  readonly gripBasis: THREE.Quaternion;

  constructor(model: THREE.Object3D, private id: string) {
    model.updateWorldMatrix(true, true);
    this.root = new Joint(model, "root");
    this.hips = new Joint(model, "hips");
    this.spine = new Joint(model, "spine");
    this.chest = new Joint(model, "chest");
    this.neck = new Joint(model, "neck");
    this.skull = new Joint(model, "skull");
    this.hipY = this.hips.rest.y;
    this.legs = [limb(model, "r", id, this.hipY), limb(model, "l", id, this.hipY)];
    this.grip = this.legs[0].grip.object;
    this.gripBasis = this.legs[0].grip.basis.clone().invert();
  }

  apply(p: Pose, dt: number, m: Motion) {
    const { time, phase, moving, run, speed } = m;
    const b = p.v.body, h = p.v.head;
    const size = this.hipY / .557;
    const still = 1 - moving;
    const yawRate = dt > 0 ? clamp(m.turn / dt, -14, 14) : 0;
    this.pace += (speed - this.pace) * (1 - Math.exp(-dt * 4.2));
    const surge = this.surge.to(clamp((speed - this.pace) * .06, -.36, .36), dt);
    // A fast reversal passes through zero speed. Stay loaded while
    // changing support, with the gaze arriving ahead of the hips.
    const movingTurn = m.travel && moving > 0;
    const pivot = this.pivot.to(movingTurn ? smoothstep(Math.abs(yawRate), 4, 12) : 0, dt);
    const bank = this.bank.to(clamp(-speed * yawRate * .012, -.26, .26), dt, movingTurn ? 19 : 12);
    const lead = this.lead.to(clamp(yawRate * .05, -.4, .4), dt, movingTurn ? 32 : 16);
    this.root.rotate(0, m.spin);
    const twist = b[1];
    const lean = b[0] + surge, tilt = b[2] + bank;
    const breath = sin(time * m.breath);
    const stride = sin(phase);
    const side = cos(phase);
    // Standing, the weight rests on one leg for a while and then moves over to the other.
    // Weight is outside the keyed pose. Ease it separately so opening
    // and closing dialogue never snaps the pelvis back to centre.
    const rest = (this.support.to(m.weight, dt) + .22 * Math.tanh(2.4 * sin(time * .52)) * m.shift) * still;
    const running = m.travel ? moving * m.flight : 0;
    const sway = -lerp(.023, .012, run) * side * moving + .044 * rest - .014 * running * cos(phase - .3);
    // The pelvis leads, the chest counter-rotates and the gaze settles last.
    const yaw = -lerp(.085, .134, run) * stride * moving + twist * .18 + .063 * rest + m.hipTurn
      - .093 * running * sin(phase + .38) - (movingTurn ? .48 * lead * moving : 0);
    const roll = -.045 * side * moving + tilt * .21 + .05 * rest;
    // Walking vaults over the stance foot. Running compresses into support
    // and reaches its high point during the subsequent flight.
    const vault = -.035 + .016 * cos(phase * 2 + .2);
    const flight = -.041 - (.041 + .007 * m.sprint) * m.bounce * cos(phase * 2 - .16);
    const bob = m.travel ? lerp(vault, flight, m.flight) : lerp(vault, -.036 - .03 * cos(phase * 2 - .27), run);
    let lift = b[4] + size * (lerp(-.014 + .0025 * breath, bob, moving) - .13 * Math.abs(surge) - .08 * Math.abs(bank));
    if (m.travel) lift -= .024 * size * moving * pivot;
    let hipX = b[3] + size * (sway - .2 * bank);
    const hipZ = b[5] + size * .24 * surge;

    // Only shorten the stride for a genuine slowdown, such as sliding along
    // a wall. At rest the locomotion weight already eases both feet home.
    const length = speed > .1 ? clamp(speed / (m.cadence * size), .2, 1) : 1;
    this.strideLength += (length - this.strideLength) * (1 - Math.exp(-dt * 12));
    // Guard separates facing from travel. Follow the displacement in the
    // character's local frame and let the stride shorten during a reversal.
    const displacement = hypot(m.dx, m.dz);
    if (m.footwork && displacement > 1e-5 && speed > .1) {
      const blend = moving < .12 ? 1 : 1 - Math.exp(-dt * 28);
      this.travelX += (m.dx / displacement - this.travelX) * blend;
      this.travelZ += (m.dz / displacement - this.travelZ) * blend;
      this.shufflePhase = (this.shufflePhase + tau * displacement / (shuffleLength * size)) % tau;
    }
    if (m.footwork) {
      const across = Math.abs(this.travelX) * moving * (1 - p.v.leg_r[2]);
      hipX -= .033 * size * across * cos(this.shufflePhase);
      lift -= .022 * size * across * Math.abs(sin(this.shufflePhase));
    }
    let short = 0;
    for (const l of this.legs) {
      this.place(l, p.v[l.side === "l" ? "leg_l" : "leg_r"], b[4], dt, m, size, yawRate);
      // Sit lower when a planted foot is too far away for a straight leg.
      const span = this.hipY - l.foot.rest.y;
      const reach = hypot(l.x - l.thigh.rest.x - hipX, l.z - hipZ);
      if (l.held || l.step >= 0) short = min(short, Math.sqrt(max(.02, (.985 * span) ** 2 - reach * reach)) - span + l.rise - lift);
    }
    lift += this.drop.to(max(short, -.3 * this.hipY), dt);

    // The whole trunk tips from the hip joints, not just the back.
    // Let the pelvis rock back under a running trunk. Return the angle
    // at the spine so the eyes and shoulders still drive forward.
    const pitch = .096 * running;
    this.undoHips.setFromEuler(e.set(lean * .3 - pitch, yaw, roll));
    this.hips.turn(this.undoHips);
    this.hips.offset(hipX, lift, hipZ);
    this.spine.rotate(lean * .37 + pitch, (twist - yaw) * .44 - lead * .12, (tilt - roll) * .54);
    this.chest.rotate(lean * .33 + .012 * breath, (twist - yaw) * .56 - lead * .1, (tilt - roll) * .46 - .03 * rest);
    this.chest.offset(0, .011 * size * breath * still, .007 * size * breath * still);
    // The head trails the body when it dips or rears, and looks into a turn first.
    const drag = clamp(this.nod.to(b[0] + lift * 1.6 / size, dt) - b[0] - lift * 1.6 / size, -.3, .3) * .55;
    // The founder spots the turn before the shoulders arrive. Catch
    // the weight at a stop, then let the scarf and shoulders settle.
    const travel = this.id === "player" && !m.armed;
    const hx = h[0] - surge * (travel ? .86 : .55) + drag;
    const hy = h[1] + lead * (travel ? 1.44 : 1), hz = h[2] - bank * (travel ? .28 : .5) - .02 * rest;
    this.neck.rotate(hx * .32, hy * .36, hz * .35);
    this.skull.rotate(hx * .68, hy * .64, hz * .65);
    this.skull.offset(h[3], h[4], h[5]);

    // Coat tails stream back with speed, swing past on a stop and fly wide in a turn.
    this.coat.to(min(.07, .01 * speed), dt);
    this.swish.to(clamp(-yawRate * .007, -.05, .05), dt);
    for (const l of this.legs) {
      this.bendArm(l, p, dt, m, size, breath, surge);
      this.bendLeg(l, size, hipX, lift, hipZ, still, yaw, m);
    }
  }

  /** Decide where a foot is: planted ones stay put on the ground, whatever the body does above them. */
  private place(l: Limb, leg: Float32Array, hop: number, dt: number, m: Motion, size: number, yawRate: number) {
    const { moving, run } = m;
    const other = this.legs[l.side === "l" ? 0 : 1];
    const span = this.hipY - l.foot.rest.y;
    const legPhase = m.phase + (l.sign === 1 ? Math.PI : 0);
    const cycle = legPhase * walk.forward.length / tau;
    const weight = moving * this.strideLength * (m.travel ? 1 - .39 * this.pivot.x : 1);
    const long = l.hem.rest.y < this.hipY * .755;
    let rise: number, low: boolean, forward: number;
    if (m.travel) {
      const reach = .94 + .13 * m.sprint;
      forward = lerp(strideCurve(stroll.forward, cycle), reach * m.stride * strideCurve(bound.forward, cycle), m.flight);
      // Keep a long skirt over the leading knee during recovery.
      const tuck = long ? 1 - .3 * max(0, cos(legPhase - 3.8)) ** 2 : 1;
      rise = lerp(strideCurve(stroll.rise, cycle), strideCurve(bound.rise, cycle) * reach * tuck, m.flight);
      l.pitch = weight * lerp(strideCurve(stroll.pitch, cycle), strideCurve(bound.pitch, cycle), m.flight);
      // Judge support from the sole. The ankle rises ahead of toe-off.
      low = cos(legPhase) > -.29 && rise - .124 * max(0, l.pitch) < lerp(.031, .018, m.flight);
    } else {
      forward = lerp(strideCurve(walk.forward, cycle), strideCurve(sprint.forward, cycle), run);
      rise = lerp(strideCurve(walk.rise, cycle), strideCurve(sprint.rise, cycle), run);
      low = rise < .014 && cos(legPhase) > 0;
      if (long) rise *= 1 - .25 * run * max(0, cos(legPhase - 4.1)) ** 4;
      l.pitch = weight * lerp(strideCurve(walk.pitch, cycle), strideCurve(sprint.pitch, cycle), run);
    }
    l.rise = weight * size * rise;
    // Carry the spot on the ground along: the character moved and turned, the ground did not.
    const c = cos(m.turn), s = sin(m.turn);
    const x = l.x * c - l.z * s - m.dx, z = l.x * s + l.z * c - m.dz, yaw = l.yaw - m.turn;
    if (m.footwork) {
      const gait = moving * (1 - leg[2]);
      const forward = gait * Math.abs(this.travelZ);
      const shuffle = 1 - smoothstep(this.travelZ, .1, .85);
      const stride = lerp(strideCurve(walk.forward, cycle), strideCurve(sprint.forward, cycle), run)
        * gait * this.strideLength * size;
      // Subtract the body's travel for the whole planted part of the
      // stride. Ease the foot forward only as its heel starts to lift.
      const across = Math.abs(this.travelX);
      const sidePhase = this.shufflePhase + (l.sign === 1 ? Math.PI : 0);
      const phase = (sidePhase % tau) / tau;
      const lateral = shuffleLength * (smoothstep(phase, .165, .835) - phase);
      // Finish a shuffle in two beats. Land the moving boot before
      // lifting the support foot to reclaim the full width of the guard.
      const landing = m.speed <= .1 && across > .6 && moving > 0;
      const airborne = cos(sidePhase) < 0;
      const settle = landing ? smoothstep(moving, airborne ? .46 : 0, airborne ? 1 : .46) : moving;
      const adjustment = lateral * size * this.travelX - .34 * leg[3] * across;
      l.x = l.thigh.rest.x + leg[3] * (1 - .58 * forward) + adjustment * settle * (1 - leg[2]);
      l.z = leg[5] * (1 - forward) + stride * this.travelZ;
      l.yaw = leg[1] * (1 - .65 * forward) + .22 * gait * this.travelX;
      // Rotate on the ball of the planted foot. Carry the ankle around
      // that contact patch as the heel comes off the ground.
      if (m.spin && l.side === "r") {
        const c = cos(m.spin), s = sin(m.spin);
        const ball = (l.toe.rest.z - l.foot.rest.z) * .7;
        const bx = ball * sin(l.yaw), bz = ball * cos(l.yaw);
        const x = l.x + bx, z = l.z + bz;
        l.x = x * c - z * s - bx;
        l.z = x * s + z * c - bz;
      }
      // Sideways and retreating guards shuffle low. The opposite leg
      // supports the weight throughout, without the airborne part of a jog.
      let clearance = .074 * weight * size * max(0, -lerp(cos(legPhase), cos(sidePhase), across)) ** 2;
      if (landing) {
        const lift = min(.045 * size, Math.abs(adjustment) * .45);
        clearance = max(clearance * settle, lift * 4 * settle * (1 - settle));
      }
      l.rise = lerp(l.rise, clearance, shuffle) * (1 - leg[2]) + leg[4];
      l.pitch = l.pitch * (1 - leg[2]) * this.travelZ * (1 - .77 * shuffle) + leg[0];
      l.roll = 0;
      l.step = -1;
      l.held = l.rise < .004;
      l.spent = false;
      // A fading stride can pull the rear boot across the floor during
      // wind-up. Keep its ground contact if the stance is within reach,
      // then release the offset as the boot steps forward.
      const plant = l.side === "l" ? m.rearPlant : 0;
      if (plant === 1 && l.rise < .018 * size && x > 0 && Math.abs(yaw - leg[1]) < .7
        && hypot(x - l.thigh.rest.x - leg[3], z - leg[5]) < .24 * size) {
        l.offX.drag(x - l.x, dt);
        l.offZ.drag(z - l.z, dt);
        l.offYaw.drag(yaw - l.yaw, dt);
      } else if (!plant || plant === 1) {
        this.track(l, l.x, l.z, l.yaw, dt);
      }
      l.x += plant * l.offX.x;
      l.z += plant * l.offZ.x;
      l.yaw += plant * l.offYaw.x;
      return;
    }
    // where the stride and the pose would like the foot
    const easeOut = (1 - moving) * size;
    const wantX = l.thigh.rest.x * (1 - .3 * run * moving) + span * sin(leg[2]) + l.sign * Math.abs(m.stance) * .024 * easeOut;
    const wantZ = weight * size * forward - span * sin(leg[0]) + (m.stance * l.sign > 0 ? m.stance * l.sign * .085 * easeOut : 0);
    // Up on the toes first, turning about the ball of the foot, then off the ground.
    const air = max(0, hop - .012 * size);
    l.rise += leg[4];
    l.pitch += leg[4] * 3 / size;
    l.roll = 0;
    const rolling = m.travel && !leg[4];
    if (air > 0 || (rolling && l.pitch > 0)) {
      const ball = l.toe.rest.z - l.foot.rest.z, high = l.foot.rest.y - l.toe.rest.y;
      const tip = air > 0 ? .55 * (1 - Math.exp(-air / (.5 * ball))) : l.pitch;
      // The toes counter-rotate 62% of the ankle pitch. During takeoff
      // and landing keep the outer edge of the boot on its ground mark.
      const ahead = max(0, l.front - l.toe.rest.z), toePitch = tip * .38;
      const lift = ball * sin(tip) - high * (1 - cos(tip))
        + ahead * sin(toePitch) - l.toe.rest.y * (1 - cos(toePitch));
      l.roll = ball * (1 - cos(tip)) + high * sin(tip)
        + ahead * (1 - cos(toePitch)) + l.toe.rest.y * sin(toePitch);
      if (air > 0) {
        l.rise += max(air, lift);
        l.pitch += tip;
      } else {
        l.roll *= 1 - smoothstep((l.rise - lift) / size, .008, .063);
        l.rise = max(l.rise, lift);
      }
    } else if (rolling) {
      l.roll = l.foot.rest.y * sin(l.pitch);
    }

    const grounded = air < .05 * size && leg[4] < .012;
    const standing = m.travel ? moving < .35 && m.speed < .1 : moving < .35;
    const contact = grounded && (standing || low);
    // Setting off, the boot that swings first leaves the ground before the body moves.
    if (m.travel && l.held && grounded && !contact && l.rise < .012 * size) l.offY.v = .7 * size;
    if (!contact) l.spent = l.held = false;
    // Coming to a stop, a boot let go of mid-turn finds the ground again.
    if (standing) l.spent = false;
    if (l.step >= 0) {
      // A step in place: lift, swing over, set down.
      if (!standing || !grounded) l.step = -1;
      else {
        const fx = l.fromX * c - l.fromZ * s - m.dx, fz = l.fromX * s + l.fromZ * c - m.dz;
        l.fromX = fx;
        l.fromZ = fz;
        l.fromYaw -= m.turn;
        l.step = min(1, l.step + dt / (Math.abs(yawRate) > 1.5 ? .17 : .34));
        // up first, then over, and down on the spot
        const u = l.step, k = THREE.MathUtils.smoothstep(u, .23, .77);
        // while turning, set the foot down ahead of the turn
        const ahead = clamp(yawRate * .09, -.45, .45);
        const tx = wantX * cos(ahead) + wantZ * sin(ahead), tz = wantZ * cos(ahead) - wantX * sin(ahead);
        const far = hypot(tx - fx, tz - fz);
        // Once over the spot, stay there: the body may still be turning.
        l.x = k < 1 ? lerp(fx, tx, k) : x;
        l.z = k < 1 ? lerp(fz, tz, k) : z;
        l.yaw = k < 1 ? lerp(l.fromYaw, leg[1] + ahead, k) : yaw;
        const up = sin(Math.PI * u) ** 1.5;
        l.offY.x = up * min(.075 * size, .022 * size + far * .22);
        l.offY.v = 0;
        l.rise += l.offY.x;
        l.pitch += sin(tau * min(1, u * 1.1)) * min(.24, far * 1.4) * (1 - u) * smoothstep(l.offY.x / size, .012, .033);
        if (u >= 1) l.step = -1;
        this.track(l, wantX, wantZ, leg[1], dt);
        l.held = true;
        return;
      }
    }
    // a step cut short still comes down gently
    l.rise += l.offY.to(0, dt);
    if (l.held) {
      l.x = x;
      l.z = z;
      l.yaw = yaw;
      this.track(l, wantX, wantZ, leg[1], dt);
      const off = hypot(l.offX.x, l.offZ.x);
      if (!standing) {
        // Release before the knee locks, even when the character has
        // accelerated faster than the clock of the outgoing step.
        // A stroll keeps its weight on the boot long enough to twist over it.
        const give = m.speed < 2 ? 2.3 : 1;
        const extended = m.travel && (z + l.roll < -.24 * size || Math.abs(x - wantX) > .063 * size * give || Math.abs(yaw) > .34 * give);
        if (extended || off > .3 * size || Math.abs(l.offYaw.x) > .9) {
          l.held = false;
          l.spent = true;
          if (m.travel && extended) l.offX.v = 0;
          // Let go twisted or trailing on a sharp start, it steps round instead of dragging.
          if (m.travel && (Math.abs(yaw) > .1 || off > .25 * size)) l.offY.v = size;
        }
        return;
      }
      const error = off / size + Math.abs(l.offYaw.x) * .12;
      const slack = Math.abs(yawRate) > .35 ? .05 : .026;
      if (error > slack && m.speed < .1 && (other.step < 0 || other.step > .75)) {
        l.step = 0;
        l.fromX = x;
        l.fromZ = z;
        l.fromYaw = yaw;
      }
      return;
    }
    const release = m.travel ? 24 + 13 * m.flight : 19;
    l.x = wantX + l.offX.to(0, dt, release);
    l.z = wantZ + l.offZ.to(0, dt, release);
    l.yaw = leg[1] + l.offYaw.to(0, dt);
    if (contact && !l.spent) l.held = true;
  }

  /** Where the stride clock starts when they set off: the boot with the most ground to make up swings first. */
  first() {
    const [r, l] = this.legs.map(({ offX, offZ, offYaw }) => hypot(offX.x, offZ.x) + Math.abs(offYaw.x) * .35);
    return r > l ? Math.PI : 0;
  }

  /** Remember how far a planted foot is off its pose, and how fast that grows, for when it lets go. */
  private track(l: Limb, x: number, z: number, yaw: number, dt: number) {
    l.offX.drag(l.x - x, dt);
    l.offZ.drag(l.z - z, dt);
    l.offYaw.drag(l.yaw - yaw, dt);
  }

  private bendArm(l: Limb, p: Pose, dt: number, m: Motion, size: number, breath: number, surge: number) {
    const { moving, run, phase } = m;
    const { side, sign } = l;
    const a = p.v[side === "l" ? "arm_l" : "arm_r"], b = p.v.body;
    const spot = p.v[side === "l" ? "hand_l" : "hand_r"], aimed = clamp(spot[7], 0, 1);
    const tool = side === "r" && m.armed;
    // The founder's swing and grip were authored together. Do not
    // retarget either hand away from the handle during a strike.
    const strike = m.grab > .001 && this.id === "player";
    if (l.prop) {
      // It shrinks into the palm and grows back out of it, like the tools. The bind matrix scales it about the grip.
      const away = aimed > .001 || (side === "r" ? tool || m.tool : m.grab > .001);
      l.stowed = clamp(l.stowed + (away ? dt / .16 : -dt / .24), 0, 1);
      const k = 1 - smoothstep(l.stowed, 0, 1), { x, y, z } = l.grip.rest;
      l.prop.visible = k > 0;
      l.prop.bindMatrix.makeScale(k, k, k).setPosition(x * (1 - k), y * (1 - k), z * (1 - k));
    }
    const rod = this.id === "fisher" && side === "r" && !tool;
    const order = this.id.startsWith("wizard_");
    const cane = (this.id === "mayor" || order) && side === "r" && !tool;
    const book = this.id === "lord_vane" && side === "l";
    const tackle = this.id === "fisher" && side === "l";
    const carry = book || this.id === "fisher" || (side === "r" && (order || this.id === "smith" || this.id === "baker"));
    const level = cane || book || tackle;
    // A tool has to land on time, so a swinging arm follows its pose closely. When the character
    // pulls up or sets off, free arms are left behind and swing past before they hang still.
    const loose = tool || level ? 0 : carry ? .35 : 1;
    // Keep a carried hammer, rod or box out of the overhead arc on
    // borrowed clips. The free arm still completes the gesture.
    const under = m.riding && side === "l" && !m.armed;
    const limit = under ? -.95 : carry && !tool ? (this.id === "fisher" ? -.61 : -1.42) : -Infinity;
    const ax = l.ax.to(max(limit, a[0]) + surge * 1.5 * loose, dt, tool ? 400 : 30);
    const ay = l.ay.to(a[1], dt, tool ? 400 : 30);
    const catchStep = this.id === "player" && !tool ? max(0, -surge) * .74 + max(0, sign * this.bank.x) * .91 : 0;
    const az = l.az.to((under ? min(a[2], 1.05) : a[2]) + sign * (Math.abs(surge) * .9 * loose + catchStep), dt, tool ? 400 : 30);
    const raised = clamp((-ax + Math.abs(az) - .48) * .64, 0, 1);
    const pump = -sign * sin(phase + .42);
    const overhead = smoothstep(-ax, 1.7, 2.6);
    const free = m.travel && !carry && !cane && !tool && !aimed ? moving * m.flight : 0;
    const flex = .19 + .03 * breath + raised * .76 + moving * (.18 + .12 * run + .16 * pump)
      + free * (.39 + .17 * m.sprint + .13 * pump - .32 * raised);
    // Small delays distinguish shoulder, forearm and wrist even on sharp key changes.
    const bend = l.flex.to(cane ? .045 : carry ? min(flex, .46) : tool ? flex * .33 : lerp(flex, .23, overhead), dt);
    const flop = clamp(-l.ax.v * .02, -.35, .35);
    const wrist = l.wrist.to(level ? .56 * bend - clamp(a[0] + b[0], -.76, cane && m.travel ? .42 : .65) :
      carry ? .48 * bend : tool ? .12 * bend : raised * .24 + flop, dt);
    const shrug = sign * (.16 * raised + .023 * moving * pump) + sign * .039 * breath * (1 - moving);
    l.collar.rotate(0, .03 * pump * moving, shrug);
    l.upper.offset(a[3], a[4], a[5]);
    // Keep the book and tackle box outside the coat when the arm settles.
    const margin = order && side === "r" ? .19 : this.id === "innkeeper" || this.id === "captain" || this.id === "mayor" ? .15 :
      this.id === "smith" && side === "r" ? .135 : this.id === "orchard_keeper" && side === "r" ? .22 : .077;
    const separation = this.id === "baker"
      ? max(margin * (1 - raised), .18 * smoothstep(ax, .15, .64), .33 * smoothstep(-b[4], .01, .065))
      : margin * (1 - raised);
    // The braid hangs down over the upper arms. Keep the back swing
    // out beside it, and take the baker's hand around the apron on release.
    const braid = this.id === "herbalist" && m.travel ? moving : 0;
    const apron = (this.id === "baker" || this.id === "miller") && side === "l" && m.travel ? moving * (1 - moving) : 0;
    const room = this.id === "smith" ? (side === "r" ? .39 : .32) : braid ? .36 : rod ? .29 : tackle ? .26 : book ? .36 : 0;
    const spread = sign * max(m.travel ? moving * room : 0,
      level ? clamp(sign * az, cane ? .13 : tackle ? .19 : .15, .29) :
      max(separation, .84 * overhead, min(rod ? .42 : 1.78, sign * az)));
    const drive = carry || tool || cane ? 0 : moving * run;
    const back = smoothstep(ax, -.45, .26) * braid;
    l.upper.rotate(ax + bend * (.43 - .07 * drive) - back * (.58 + .26 * smoothstep(ax, .3, .77)), ay * (1 - .89 * overhead),
      spread - shrug * .7 + sign * (.21 * back + 1.42 * apron));
    l.fore.rotate(-bend, 0, -sign * drive * (.14 + .1 * pump));
    // Turn the rod out past the brim when the elbow rises.
    l.hand.rotate(wrist, 0, level ? -spread * .94 : rod ? .23 : sign * raised * .11);

    // Fade the character's habitual posture out when they start gesturing.
    const settle = l.relaxed.to(Number(side === "l" ? m.restL : m.restR), dt) * (1 - moving);
    if (l.rest && settle > 0) {
      l.upper.blend(l.rest.lift, settle);
      l.fore.blend(l.rest.bend, settle);
      l.hand.blend(l.rest.wrist, settle);
    }
    if (aimed > .001) {
      // A new gesture can start while the old reach is fading. Its
      // combined weight can exceed one. Unpack with the full weight
      // so the palm never overshoots the two targets during a blend.
      const w = spot[7], k = this.hipY / (557 * w);
      this.reach(l, vd.set(spot[0] * k, spot[1] * k, spot[2] * k), spot[3] / w, spot[4] / w, spot[5] / w, spot[6] / w, aimed * aimed * (3 - 2 * aimed), strike);
    }
    if (side === "l" && m.tool && m.grab > .001) {
      // The helping hand holds the end of the handle, as far as it can reach. In a strike it never lets go.
      m.tool.updateWorldMatrix(true, false);
      this.inChest(vd.set(0, -.1 * size, 0).applyMatrix4(m.tool.matrixWorld));
      const span = l.armLength + l.foreLength, far = vb.copy(vd).sub(l.upper.rest).length() / span;
      const w = m.grab * (strike ? 1 : 1 - smoothstep(far, 1.02, 1.32));
      if (strike) {
        // The shoulder comes along for the last few centimetres.
        vb.multiplyScalar(m.grab * clamp(1 - .985 / far, 0, .042 * size / (far * span)));
        l.upper.offset(vb.x, vb.y, vb.z);
      }
      // Leave two palms of space along the handle as it comes
      // across the torso and the supporting elbow starts to fold.
      if (!strike) vd.x = max(vd.x, .04 * size);
      if (w > .001) this.reach(l, vd, 0, 0, 0, 0, w, strike);
    }
    // Flesh has weight: standing, the arm glides into its pose and the forearm comes a moment later.
    const glide = (1 - moving) * Number(!tool && !level && !carry && !m.footwork && m.grab < .001);
    for (const [j, q0, rate] of [[l.upper, l.wasUpper, 42], [l.fore, l.wasFore, 30]] as const) {
      j.object.quaternion.slerp(q0, glide * Math.exp(-rate * dt));
      q0.copy(j.object.quaternion);
    }
    if (!strike && (!tool || aimed < .95)) this.clearCoat(l, size);
  }

  /** Take a point from the world to the chest's space, where the hand keys live. */
  inChest(p: THREE.Vector3) {
    this.chest.object.updateWorldMatrix(true, false);
    return p.applyMatrix4(m4.copy(this.chest.object.matrixWorld).invert()).applyQuaternion(this.chest.basis).add(this.chest.rest);
  }

  /** A blended reach can cut across the ribs even when both endpoints
   * clear. Swing the whole arm around its shoulder to skirt the costume.
   * All distances are in the same chest space as the hand keys. */
  private clearCoat(l: Limb, size: number) {
    const u = l.upper, f = l.fore;
    qa.copy(u.parentBasis).multiply(u.object.quaternion).multiply(qc.copy(u.basis).invert());
    qb.copy(f.parentBasis).multiply(f.object.quaternion).multiply(qc.copy(f.basis).invert()).premultiply(qa);
    va.copy(l.armAxis).applyQuaternion(qa).multiplyScalar(l.armLength)
      .addScaledVector(vb.copy(l.foreAxis).applyQuaternion(qb), l.foreLength);
    vb.copy(va).add(u.rest).divideScalar(size);
    if (vb.y > 1.04) return;
    const fit = clearance[this.id] ?? clearance.player;
    const skirt = this.id === "baker" || this.id === "miller" || this.id === "herbalist";
    // Sweep a hand around the hips when going behind the back.
    const behind = smoothstep(-vb.z, .02, .1) * (1 - smoothstep(vb.y, .46, .61));
    const width = fit[0] + .081 * behind + (skirt ? .1 * (1 - smoothstep(vb.y, .35, .59)) : 0);
    // A hand going across the midline also needs room for the cuff,
    // which trails the grip by several centimetres.
    const cross = 1 - smoothstep(l.sign * vb.x, -.04, .09);
    const depth = lerp(fit[1], fit[2], smoothstep(vb.y, .65, .8)) + .057 * cross + .07 * behind;
    const x = vb.x / width, z = vb.z / depth;
    const distance = hypot(x, z);
    if (distance >= 1) return;
    const slack = (1 - distance) * (1 - smoothstep(vb.y, .94, 1.04));
    const side = x + l.sign * (.18 * (1 - smoothstep(distance, .3, .85)) + .65 * cross);
    const k = size * slack * 1.4 / max(.12, hypot(side, z));
    vc.copy(va);
    vc.x += side * width * k;
    vc.z += z * depth * k;
    qb.setFromUnitVectors(va.normalize(), vc.normalize());
    u.turn(qa.premultiply(qb));
  }

  /** Bend an arm so its palm lands on a spot in the chest's space. out lifts the elbow away from the ribs. */
  private reach(l: Limb, to: THREE.Vector3, out: number, pitch: number, twist: number, roll: number, weight: number, exact: boolean) {
    const A = l.armLength, B = l.foreLength;
    const size = this.hipY / .557;
    const fit = clearance[this.id] ?? clearance.player;
    const across = 1 - smoothstep(l.sign * to.x / size, -.05, .1);
    const height = to.y / size;
    // A salute or a hand shading the eyes must pass the nose on
    // shorter heads. A wide hat also limits how high it can go.
    if (!exact && height > .93 && to.z > 0) {
      const brim = this.id === "fisher" || this.id === "baker";
      const front = this.id === "innkeeper" || this.id === "librarian" || brim ? .36 : .316;
      const near = 1 - smoothstep(Math.abs(to.x / size), .15, this.id === "mayor" ? .53 : brim ? .41 : .285);
      to.z = max(to.z, front * size * near * smoothstep(height, .93, 1.04));
      if (brim) to.y = min(to.y, size * 1.014);
    }
    if (!exact && to.z > 0 && across && height < 1.05) {
      const front = lerp(fit[1], fit[2], smoothstep(height, .65, .8));
      const room = across * (1 - smoothstep(height, .91, 1.05));
      to.z = max(to.z, (front + .07) * size * room);
      // Keep a crossing elbow out of the ribcage even near full reach.
      to.x = l.sign * max(l.sign * to.x, -size * (.175 - .11 * room));
      out += room * .6;
    }
    va.copy(to).sub(l.upper.rest);
    const d = clamp(va.length(), Math.abs(A - B) + .02, (A + B) * .985);
    va.normalize();
    const along = (A * A + d * d - B * B) / (2 * d), off = Math.sqrt(max(0, A * A - along * along));
    // the elbow hangs down, back and a little out
    vb.set(l.sign * (.5 + out), -.8 + .5 * out, -.35);
    vb.addScaledVector(va, -vb.dot(va)).normalize();
    vc.copy(va).multiplyScalar(along).addScaledVector(vb, off);
    vb.copy(va).multiplyScalar(d).sub(vc).normalize();
    qa.setFromUnitVectors(l.armAxis, vc.normalize());
    l.upper.blend(qa, weight);
    qb.setFromUnitVectors(l.foreAxis, vb).premultiply(qa.invert());
    // the forearm takes half of the wrist's twist
    l.fore.blend(qb.multiply(qc.setFromAxisAngle(down, -twist * .5)), weight);
    l.hand.blend(qc.setFromEuler(e.set(pitch, twist * .5, roll)), weight);
  }

  private bendLeg(l: Limb, size: number, hipX: number, lift: number, hipZ: number, still: number, yaw: number, m: Motion) {
    const { travel, idle } = m;
    const span = this.hipY - l.foot.rest.y;
    const long = l.hem.rest.y < this.hipY * .755;
    // A planted boot keeps its heading during a pivot. Aim the kneecap
    // with the pelvis, then take up the difference at the ankle.
    va.copy(l.thigh.rest).sub(this.hips.rest).applyQuaternion(this.undoHips);
    const x = l.x - hipX - this.hips.rest.x - va.x, z = l.z + l.roll - hipZ - this.hips.rest.z - va.z;
    const free = travel ? 1 - still : 0;
    const steer = smoothstep(free, 0, .24);
    const sideStep = x * cos(yaw) - z * sin(yaw);
    const inward = clamp((sideStep - clamp(sideStep, -.054 * size, .054 * size)) / size * 1.6, -.2, .2);
    const pole = lerp(l.yaw, yaw - inward, steer);
    const c = cos(pole), s = sin(pole);
    const side = x * c - z * s;
    const width = .036 * size;
    const out = lerp(side, width * Math.tanh(side / width), free * smoothstep(l.rise / size, .03, .11));
    const forward = x * s + z * c;
    let deep = max(.07, va.y + this.hips.rest.y + lift - l.foot.rest.y - l.rise);
    if (travel) {
      // Start opening the shin as the boot passes below the hip.
      // Approximate the arc about a raised knee by a parabola so the
      // heel can enter it smoothly. Never shorten the forward reach.
      const limit = 1.119; // about 64 degrees from vertical
      const r = .5 * span;
      const foot = forward - r * sin(limit);
      const low = r * (1 + cos(limit)) - .42 * foot * foot / r;
      const tip = max(0, l.pitch) * .132 * size;
      const room = max(0, l.rise - tip - .024 * size);
      // A long robe needs room for the folded boot on the backswing.
      const depth = lerp(.222, .143, smoothstep(l.hem.rest.y / this.hipY, .635, .755));
      const heel = (depth + .06 * smoothstep(l.pitch, .2, .8)) * size;
      const lower = softMax(low, heel, .064);
      const correction = softMax(0, lower - deep, .046);
      deep += max(heel - deep, min(room, correction)) * free;
    }
    const tilt = atan2(out, deep), fall = hypot(out, deep);
    // Soften the last few percent of extension. The slope of acos tends to
    // infinity at a locked knee, which used to pop the leg within one frame.
    const reachRatio = hypot(fall, forward) / span;
    const soft = travel ? .97 - .052 * (1 - still) : .97;
    const half = acos(reachRatio < soft ? reachRatio : soft + (.998 - soft) * (1 - Math.exp((soft - reachRatio) / (.998 - soft))));
    const reach = atan2(-forward, fall);

    // the hip joint lets the leg out sideways before it swings
    qb.setFromAxisAngle(va.set(0, 0, 1), tilt);
    qa.setFromAxisAngle(vb.set(0, 1, 0), pole).multiply(qb).multiply(qc.setFromAxisAngle(vc.set(1, 0, 0), reach - half));
    l.thigh.turn(qa.premultiply(qc.copy(this.undoHips).invert()));
    va.set(0, -.5 * span, 0).applyQuaternion(qa);
    const knee = atan2(va.z, -va.y);
    // The softened knee loses a few mm near extension. Distribute that
    // residual along both segments so a planted sole really stays put.
    const plant = travel ? max(still, 1 - smoothstep(l.rise / size, .01, .064))
      : max(still, l.side === "l" ? m.rearPlant : 0);
    const residual = 1 - reachRatio / cos(half);
    const correction = plant * .5 * span * (travel ? max(-.06, residual) : residual);
    l.shin.offset(0, correction, 0);
    l.foot.offset(0, correction, 0);
    l.shin.rotate(2 * half);
    // the sole stays flat on the ground whatever the leg does
    qa.setFromAxisAngle(vc, -reach - half).multiply(qb.invert());
    if (travel) qa.multiply(qc.setFromAxisAngle(vb, l.yaw - pole));
    qa.multiply(qc.setFromAxisAngle(vc, l.pitch));
    l.foot.turn(qa);
    l.toe.rotate(-l.pitch * .62);
    // Use the actual thigh in pelvis space, including lean and bank.
    // Let the leading panel ride up and spread where the knee pushes.
    // Keep the original drape for authored gestures and footwork.
    const push = span * .5 * max(0, sin(half - reach) - (long ? .22 : .44));
    const front = smoothstep(knee, .06, 1.345);
    const drop = this.hipY * 1.14 - l.hem.rest.y;
    const liftEdge = min(.106 * size, drop * .31) * front;
    l.hem.rotate(.07 * front * free);
    const flare = idle || travel ? max(0, va.x * l.sign - .038 * size) * 1.55 * l.sign : 0;
    l.hem.offset(flare, lerp(push * (long ? .76 : .49), liftEdge, free),
      lerp(push * (long ? 1.76 : 1.68), min(.222 * size + .53 * max(0, drop - .28 * size), .91 * drop) * front, free));
    // The back of a skirt swings from the waist with the thigh, so the cloth keeps its length.
    // A heel kicked up as high as the edge pushes it out further.
    const heel = clamp((.07 * size - l.z + l.trail.rest.z) / drop, 0, .8) * smoothstep(l.rise / l.hem.rest.y, .25, .65);
    const swing = min(1.05, max(0, reach - half, Math.asin(heel)) + this.coat.x * size * 1.5 / drop);
    const boot = clamp((.095 * size - l.z + l.trail.rest.z) / drop, 0, .8)
      * smoothstep(l.rise / l.hem.rest.y, .04, .4);
    const back = lerp(swing, min(.96, max(-knee, Math.asin(boot)) + this.coat.x * size / drop), free);
    // When a boot crosses the centre line, both halves of the rear
    // panel have to clear the heel.
    const across = smoothstep(-side * l.sign / size, .04, .13);
    const other = this.legs[l.sign > 0 ? 0 : 1];
    const crossing = smoothstep((other.thigh.rest.x + hipX - other.x) * other.sign / size, .042, .105)
      * smoothstep(-other.z / size, .142, .27);
    const tail = free * max(0, drop - .2 * size) * (.13 * smoothstep(boot, .1, .68)
      + .55 * across * smoothstep(-knee, .08, .62) + .4 * crossing);
    l.trail.offset(this.swish.x * size + flare, drop * (1 - cos(back)) * (1 - .26 * free), -drop * sin(back) - tail);
  }
}

export class SerpentRig {
  private rise: Joint[];
  private curl: Joint[];
  private skull: Joint;
  private crest: Joint;
  private attention = 0;
  constructor(model: THREE.Object3D) {
    model.updateWorldMatrix(true, true);
    this.rise = Array.from({ length: 6 }, (_, i) => new Joint(model, "rise_" + (i + 1)));
    this.curl = Array.from({ length: 6 }, (_, i) => new Joint(model, "curl_" + (i + 1)));
    this.skull = new Joint(model, "skull");
    this.crest = new Joint(model, "crest");
  }
  update(t: number, dt: number, near: boolean) {
    this.attention += (Number(near) - this.attention) * (1 - Math.exp(-dt * 4));
    const a = this.attention;
    this.rise.forEach((joint, i) => joint.rotate(.012 * sin(2.2 * t - i * .34) - .006 * a, 0,
      .013 * sin(1.35 * t - i * .31)));
    this.curl.forEach((joint, i) => joint.rotate(.031 * cos(2 * t - i * .52),
      .038 * sin(t * 1.35 - i * .45), (.032 + .024 * a) * sin(t * 2.5 - i * .4)));
    this.skull.rotate(.044 * sin(t * 2.2 - 1.3) - .11 * a, .07 * sin(t * .98), .074 * sin(t * 1.38));
    this.crest.rotate(.093 * sin(t * 2.2 - 2), 0, .08 * sin(t * 1.38 - .93));
  }
}
