import * as THREE from "three";
import { act, Animator, ALL, registerClip, type Clip, type KeyPose } from "../src/game/anim.ts";
import type { Line, Speaker } from "./story.ts";

const { smoothstep, lerp } = THREE.MathUtils;
const rest = .618;
const close = .288;
export const contact = 1.95;
const release = 3.38;
export const finish = 4.65;

// A long reading pause shouldn't send Myriam back to work at the stall.
const listening = {
  dur: Infinity, fadeIn: .38, parts: ALL, mood: "happy",
  pose(t, p, actor) {
    const sign = actor.id === "player" ? 1 : -1;
    p.add("body", .028, sign * .07, .014 * Math.sin(t * 1.8));
    p.add("head", -.025 * sign + .09 * Math.sin(Math.min(1, t / .86) * Math.PI),
      sign * .27, .046 * Math.cos(t * 1.2));
    p.add("arm_l", .04, 0, .115).add("arm_r", -.05, 0, -.11);
  },
} satisfies Clip;
registerClip("listening", listening);
registerClip("concerned", { ...listening, mood: "worried" });

// Myriam looks down and touches her necklace before meeting the Founder's eyes.
registerClip("confide", act(Infinity, [
  [0, { head: [.03, -.23] }],
  [.72, { head: [.21, .06, -.05], hand_l: [81, 862, 224, .46], body: [.055] }],
  [1.38, { head: [.16, -.02], hand_l: [65, 878, 207, .42], body: [.049] }],
  [2.2, { head: [.04, -.29, .045], hand_l: [75, 852, 217, .4], body: [.02, -.08] }],
], undefined, { parts: ALL, fadeIn: .4 }));

// Read the mouth from the face atlas (see Face.drawMouth). The Founder's
// height can change between model exports without moving the painted lips.
function mouth(root: THREE.Object3D, row: number) {
  const { position, uv } = (root.getObjectByName("head_1") as THREE.Mesh).geometry.attributes;
  let above = -1, below = -1;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(uv.getX(i) * 512 - 128) > .01) continue;
    const y = uv.getY(i) * 640;
    if (y <= row && (above < 0 || y > uv.getY(above) * 640)) above = i;
    if (y > row && (below < 0 || y < uv.getY(below) * 640)) below = i;
  }
  if (above < 0 || below < 0) throw new Error("Missing face landmarks on " + root.name);
  const mix = (row / 640 - uv.getY(above)) / (uv.getY(below) - uv.getY(above));
  return new THREE.Vector3().fromBufferAttribute(position, above)
    .lerp(new THREE.Vector3().fromBufferAttribute(position, below), mix);
}

function embrace(id: Speaker, tilt: number) {
  const founder = id === "player";
  const lift: KeyPose = founder
    ? { body: [.046], head: [-.11, .03, .04], hand_r: [-191, 695, 245] }
    : { body: [.042], head: [.05, -.04, .045], hand_l: [177, 669, 208] };
  const kiss: KeyPose = founder
    ? { body: [.21, 0, 0, 0, 0, .045], head: [-.28 - tilt, -.035, .245], hand_r: [-205, 710, 356], hand_l: [184, 715, 349] }
    : { body: [.22, 0, 0, 0, -.01, .046], head: [-.27 + tilt, -.025, .245], hand_l: [206, 862, 350], hand_r: [-196, 856, 356] };
  const after: KeyPose = founder
    ? { body: [.057], head: [-.127, -.09, .047], hand_r: [-187, 638, 249], hand_l: [171, 680, 253] }
    : { body: [.048], head: [.041, .1, .066], hand_l: [182, 614, 254], hand_r: [-174, 630, 249] };
  return act(Infinity, [
    [0, { head: [0, founder ? .18 : -.18] }], [1.18, lift],
    [contact, kiss], [release, kiss], [4.45, after],
  ], undefined, { parts: ALL, cancelOnMove: false, mood: "bashful", shut: [1.66, 3.69], fadeIn: .43 });
}

export function actors(founder: THREE.Object3D, myriam: THREE.Object3D) {
  const mouths = { player: mouth(founder, 99), merchant: mouth(myriam, 101) };
  const tilt = Math.atan2(mouths.merchant.y - mouths.player.y, close * 2);
  const pair = ([["player", founder, 1], ["merchant", myriam, -1]] as const).map(([id, root, sign]) => {
    root.position.set(-sign * rest, 0, 0);
    root.rotation.y = sign * .9;
    registerClip("kiss-" + id, embrace(id, tilt));
    const skull = root.getObjectByName("skull")!;
    const lips = skull.worldToLocal(root.localToWorld(mouths[id]));
    return { id, root, sign, anim: new Animator(root, id), skull, lips, point: new THREE.Vector3() };
  });
  const midpoint = new THREE.Vector3();
  const local = new THREE.Vector3();
  let first: Speaker | undefined;
  let elapsed = 0;
  return {
    say(line: Line, last: boolean, reduced: boolean) {
      first = undefined;
      for (const { id, anim, root, sign } of pair) {
        root.position.x = -sign * rest;
        root.rotation.y = sign * .9;
        anim.stop();
        anim.lookAt(sign * .34);
        const speaking = line.speaker === id;
        const tender = ["tearful", "sad", "worried"].includes(line.mood);
        anim.speak(speaking ? line.mood : null, speaking ? Math.min(6, line.text.length * .049) : 0);
        if (!speaking) anim.play(tender ? "concerned" : "listening");
        else if (line.mood === "tearful" && !reduced) anim.play("confide");
        else if (reduced || last || tender || line.mood === "content") anim.play("listening");
        else if (!["laughing", "surprised", "bashful", "wink"].includes(line.mood)) anim.stop();
      }
    },
    kiss(initiator: Speaker) {
      first = initiator;
      elapsed = 0;
      for (const { id, anim } of pair) {
        anim.speak(null);
        anim.lookAt(0);
        anim.play("kiss-" + id);
      }
    },
    update(dt: number) {
      elapsed += dt;
      for (const { id, root, sign, anim } of pair) {
        const before = root.position.x;
        if (first) {
          const delay = first === id ? 0 : .29;
          const step = smoothstep(elapsed, .16 + delay, .97 + delay);
          root.rotation.y = sign * lerp(.9, Math.PI / 2, smoothstep(elapsed, delay, .87 + delay));
          root.position.x = -sign * lerp(rest, close, step);
        }
        anim.update(dt, dt ? Math.abs(root.position.x - before) / dt : 0);
      }
      // Cancel the last centimetres of independent breathing and weight shift
      // only while touching. The rig resets both bones on the next frame.
      if (first && elapsed > contact - .39 && elapsed < release + .39) {
        const amount = smoothstep(elapsed, contact - .39, contact) * (1 - smoothstep(elapsed, release, release + .39));
        for (const { skull, lips, point } of pair) skull.localToWorld(point.copy(lips));
        midpoint.lerpVectors(pair[0].point, pair[1].point, .5);
        for (const { skull, point, sign } of pair) {
          local.copy(midpoint);
          local.x += sign * .004;
          skull.parent!.worldToLocal(local);
          skull.parent!.worldToLocal(point);
          skull.position.addScaledVector(local.sub(point), amount);
        }
      }
      return elapsed;
    },
  };
}
