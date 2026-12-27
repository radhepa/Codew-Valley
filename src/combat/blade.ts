import * as T from "three";
import type { Clip } from "../game/pose.ts";
import { CHARGE, smooth, type Duel } from "./duel.ts";

const mix = T.MathUtils.lerp;
const length = .88;
const mint = 0x6ffff3, gold = 0xffbc3b;

/** Staggered feet, knees flexed. Step into the arc and pass the load from
 * the trailing hip to the lead boot, then gather the rear foot. */
export function stance(read: () => Duel): Clip {
  return {
    dur: Infinity, parts: ["body", "head", "arm_r", "arm_l", "hand_r", "leg_r", "leg_l"], footwork: true, mood: "stern",
    fadeIn: .11, fadeOut: .19,
    pose(t, p, animator) {
      const d = read(), spin = d.state === "spin";
      const { angle, reach: out, guard } = d.swordPose;
      const hurt = d.state === "hurt" ? Math.sin(Math.PI * d.progress) : 0;
      const duck = d.state === "step" ? Math.sin(Math.PI * d.progress) : 0;
      const lean = Math.sin(t * 4);
      animator.spin = d.spinAngle;
      const { lead, rear, advance, weight } = d.footwork;
      // The cut starts with the pelvis. The shoulders catch up while the
      // sword is still accelerating, then the off hand checks the rotation.
      const sweep = d.cut ? d.sweep : advance ? 1 : 0;
      const direction = spin ? 0 : Math.sign(d.cut?.arc ?? 0);
      const turn = direction * weight * Math.sin(Math.PI * smooth((sweep + .21) / 1.02));
      const transfer = weight * (2 * smooth((sweep + .05) / .58) - 1);
      animator.hipTurn = .245 * turn;
      const twist = .08 + .49 * angle * out - .18 * guard + .18 * turn;

      // Subtract the advance already applied by Duel. Both soles stay put
      // through contact, then the back foot comes up under the hips.
      const spread = .14 + .012 * guard;
      const plantR = .142 + advance * (smooth(lead) - sweep);
      const plantL = -.127 + advance * (smooth(rear) - sweep);
      const liftR = Math.sin(Math.PI * lead) ** 2;
      const liftL = Math.sin(Math.PI * rear) ** 2;
      // Step onto the pivot on wind-up, clear the free leg, then step out.
      const pivot = d.pivot;
      const round = Math.sin(d.spinAngle * .5) ** 2;
      const plant = Math.max(pivot, weight);
      p.v.leg_r.set([-.105 * liftR, -.13, plant, mix(-spread, .069, pivot),
        .052 * liftR + .05 * Math.sin(Math.PI * pivot), plantR * (1 - pivot)]);
      p.v.leg_l.set([.24 * liftL + .31 * round, .56 + .11 * liftL, plant, spread + .058 * round,
        .064 * liftL + .113 * round, plantL]);
      if (duck) {
        // Push off the inside leg and catch the landing on the outside one.
        // A backstep leads with the back leg, even without a direction key.
        const x = Math.sin(d.stepAngle), z = Math.cos(d.stepAngle);
        const rightFirst = z * .65 > x;
        const [first, last] = rightFirst ? [p.v.leg_r, p.v.leg_l] : [p.v.leg_l, p.v.leg_r];
        const lift = Math.sin(Math.PI * smooth(d.progress / .75));
        const follow = Math.sin(Math.PI * smooth((d.progress - .16) / .84));
        first[3] += .083 * x * duck;
        first[4] += .091 * lift;
        first[5] += .089 * z * duck;
        last[3] -= .045 * x * duck;
        last[4] += .078 * follow;
        last[5] -= .048 * z * duck;
        last[0] += .22 * follow;
      }
      p.add("body", .085 + .099 * out + .043 * transfer + .36 * duck - .35 * hurt, twist,
        -.018 - .072 * transfer, .022 - .065 * transfer - .034 * pivot,
        -.078 - .056 * duck - .033 * weight - .018 * guard + .005 * lean, .044 * transfer);
      p.add("head", -.08 - .09 * duck, -.79 * twist, -.035);
      p.add("arm_l", -.82 + .84 * out - .39 * guard + .31 * transfer, -.28 - .21 * turn,
        .35 + .32 * out + .15 * Math.abs(turn));
      p.v.hand_r.set([
        mix(-334 + guard * 199, -118 + 213 * Math.sin(angle), out),
        mix(769 + 11 * lean + 94 * guard, 849 - 47 * Math.sin(angle), out),
        mix(301 + 86 * guard, 315 + 139 * Math.cos(angle), out),
        .46, .05, -.24, -.12, 1,
      ]);
    },
  };
}

function sword() {
  const root = new T.Group();
  const brass = new T.MeshStandardMaterial({ color: 0xffba40, flatShading: true, emissive: 0x582608 });
  const steel = new T.MeshStandardMaterial({ color: 0xedfcff, emissive: 0x80dfff, emissiveIntensity: .35, flatShading: true });
  const grip = new T.MeshStandardMaterial({ color: 0x243256 });
  const jewel = new T.MeshStandardMaterial({ color: 0x27ad9c, emissive: 0x0d806c });
  function part(geometry: T.BufferGeometry, material: T.Material, z: number) {
    const m = new T.Mesh(geometry, material);
    m.position.z = z;
    root.add(m);
    return m;
  }
  part(new T.CylinderGeometry(.022, .022, .216, 7).rotateX(Math.PI / 2), grip, 0);
  part(new T.OctahedronGeometry(.042), brass, -.121);
  for (const z of [-.085, .077]) part(new T.BoxGeometry(.054, .054, .023), brass, z);
  for (const s of [-1, 1]) {
    const quillon = part(new T.BoxGeometry(.146, .045, .044), brass, .11);
    quillon.position.x = .063 * s;
    quillon.rotation.y = -.29 * s;
  }
  part(new T.OctahedronGeometry(.054), jewel, .11);
  const metal = new T.CylinderGeometry(.036, .057, .61, 4).rotateX(Math.PI / 2);
  part(metal, steel, .425).scale.y = .42;
  part(new T.ConeGeometry(.036, .15, 4).rotateX(Math.PI / 2), steel, length - .075).scale.y = .42;
  part(new T.BoxGeometry(.012, .041, .28), jewel, .307);
  return { root, steel };
}

// Keep a short history of the actual world-space tip. This also handles a
// moving player, direction changes and brief hit pauses without drawing a
// second, disconnected arc during recovery.
function ribbon() {
  const geo = new T.BufferGeometry();
  const count = 16;
  const pos = new T.BufferAttribute(new Float32Array(count * 6), 3);
  const colors = new T.BufferAttribute(new Float32Array(count * 8), 4);
  const index: number[] = [];
  for (let i = 0; i < count - 1; i++) {
    const k = i * 2;
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  geo.setAttribute("position", pos);
  geo.setAttribute("color", colors);
  geo.setIndex(index);
  const trail = new T.Mesh(geo, new T.MeshBasicMaterial({ transparent: true, vertexColors: true, side: T.DoubleSide, depthWrite: false }));
  trail.frustumCulled = false;
  const samples: { time: number; a: T.Vector3; b: T.Vector3 }[] = [];
  function draw(d: Duel, sword: T.Group) {
    const c = d.cut;
    if (!c || d.sweep === 0) samples.length = 0;
    while (samples.length && d.time - samples[0].time > .094) samples.shift();
    if (c && d.sweep > 0 && d.sweep < 1 && samples.at(-1)?.time !== d.time) {
      const tip = new T.Vector3(0, 0, length).applyQuaternion(sword.quaternion);
      const hilt = sword.position.clone().add(trail.parent!.position);
      samples.push({ time: d.time, a: hilt.clone().addScaledVector(tip, .69), b: hilt.add(tip) });
      if (samples.length > count) samples.shift();
    }
    trail.visible = samples.length >= 2;
    if (!trail.visible || !c) return;
    trail.material.color.set(c.damage > 1 ? gold : mint);
    for (const [i, sample] of samples.entries()) {
      const fade = smooth(1 - (d.time - sample.time) / .094);
      const a = sample.a, b = sample.b;
      pos.setXYZ(2*i, a.x-d.x, a.y, a.z-d.z);
      pos.setXYZ(2*i+1, b.x-d.x, b.y, b.z-d.z);
      colors.setXYZW(2*i, .44, .77, 1, .025 * fade);
      colors.setXYZW(2*i+1, 1.8, 1.8, 1.7, .88 * fade);
    }
    geo.setDrawRange(0, (samples.length - 1) * 6);
    pos.needsUpdate = colors.needsUpdate = true;
  }
  return { trail, draw };
}

export class Blade {
  root = new T.Group();
  private sword = sword();
  private ribbon = ribbon();
  private glint = new T.Mesh(new T.OctahedronGeometry(.061), new T.MeshBasicMaterial({ color: gold }));
  private ward = new T.Mesh(new T.RingGeometry(.79, .86, 28, 1, -.97, 1.94).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: mint, transparent: true, opacity: .85, side: T.DoubleSide }));
  private grip?: T.Object3D;

  constructor() {
    this.sword.root.add(this.glint);
    this.glint.position.z = length - .035;
    this.ward.position.y = .59;
    this.root.add(this.sword.root, this.ribbon.trail, this.ward);
  }

  draw(d: Duel, player: T.Object3D) {
    this.root.position.set(d.x, 0, d.z);
    const { root, steel } = this.sword;
    this.grip ??= player.getObjectByName("grip_r");
    const c = d.cut, pose = d.swordPose;
    const guard = d.state === "guard" || d.state === "recoil";
    const ready = d.counter > 0 || d.charge >= CHARGE || d.glint;
    const angle = player.rotation.y + pose.angle + d.spinAngle;
    const axis = new T.Vector3(Math.sin(angle), 0, Math.cos(angle));
    const side = new T.Vector3(axis.z, 0, -axis.x);
    const wrist = this.grip?.parent;
    if (this.grip) this.grip.getWorldPosition(root.position).sub(player.position);
    else root.position.set(-.35, .73, .22).applyQuaternion(player.quaternion);

    // In the exported Founder rig local +Y runs through the curled fingers.
    // Solve the wrist in the forearm's frame, then use the resulting palm
    // as the socket. A second pass accounts for the short wrist-to-palm lever.
    const forward = new T.Vector3();
    for (let pass = 0; pass < 2; pass++) {
      const across = T.MathUtils.clamp(-root.position.dot(side) * pose.reach / length, -.64, .64);
      const rise = Math.sin(pose.lift);
      forward.copy(axis).multiplyScalar(Math.sqrt(Math.max(0, 1 - across * across - rise * rise)))
        .addScaledVector(side, across);
      forward.y = rise;
      if (this.grip && wrist?.parent) {
        const local = wrist.parent.getWorldQuaternion(new T.Quaternion()).invert();
        const palm = new T.Vector3(0, 1, 0).applyQuaternion(this.grip.getWorldQuaternion(new T.Quaternion()));
        const delta = new T.Quaternion().setFromUnitVectors(palm.applyQuaternion(local), forward.clone().applyQuaternion(local));
        wrist.quaternion.premultiply(delta);
        this.grip.getWorldPosition(root.position).sub(player.position);
      }
    }
    const across = new T.Vector3(forward.z, 0, -forward.x).normalize();
    root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across, forward.clone().cross(across), forward));
    steel.emissive.set(ready || c && c.damage > 1 ? gold : mint);
    steel.emissiveIntensity = ready ? 2 : .29 + pose.reach * .74;
    this.glint.visible = ready;
    this.glint.scale.set(1, 1.7, 1).multiplyScalar(1 + .22 * Math.sin(d.time * 29));
    this.glint.rotation.z = 4 * d.time;
    this.ward.visible = guard;
    this.ward.rotation.y = d.yaw;
    this.ward.material.color.set(d.readyParry ? 0xffffff : mint);
    this.ribbon.draw(d, root);
  }
}
