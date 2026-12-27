// Gameplay checks use the same fixed clock and button edges as the browser.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Duel, HEARTS, STEP, CHARGE, DODGE, CUTS, edge, turn } from "../src/combat/duel.ts";
import { TRIALS } from "../src/combat/roster.ts";
import { grove, isGrove } from "../src/combat/grove.ts";
import { hollow } from "../src/combat/hollow.ts";
import { Blade, stance } from "../src/combat/blade.ts";
import { Pose } from "../src/game/pose.ts";
import { Animator, registerClip } from "../src/game/anim.ts";
import { HumanRig, Motion } from "../src/game/rig.ts";
import { Bone, Box3, Group, Quaternion, Vector3 } from "three";

const tap = (d, action, yaw) => { d.press(action, yaw); d.release(action); };
function target(range = 1.45) {
  const d = new Duel(TRIALS[0]);
  d.x = d.z = d.yaw = 0;
  const f = d.foes[0];
  f.hp = 12;
  f.z = range;
  f.yaw = Math.PI;
  f.set("rest");
  return d;
}

test("20 original creatures, each with a finite, articulated, ground-level model", () => {
  const ids = new Set(TRIALS.flatMap(t => t.foes.map(f => f.id)));
  assert.equal(ids.size, 20);
  for (const id of ids) {
    const obj = isGrove(id) ? grove(id) : hollow(id);
    assert.ok(obj.getObjectByName("body") && obj.children.some(p => /^(head|leg_|wing_|tail)/.test(p.name)), id);
    const box = new Box3().setFromObject(obj);
    assert.ok(Math.abs(box.min.y) < .09 && box.max.y > .6 && box.max.y < 2.3, id);
    assert.ok(box.max.x - box.min.x < 3, id);
    obj.traverse(o => {
      if (o.isMesh) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), id);
    });
  }
});

test("Hammerstone braces both boots, lands on the face of the hammer and rebounds", () => {
  const model = hollow("anvil"), f = new Duel(TRIALS[10]).foes[0];
  f.index = f.spec.pattern.indexOf("slam");
  const point = name => model.getObjectByName(name).getWorldPosition(new Vector3());
  const boots = ["boot_-1", "boot_1"].map(point);
  const sample = age => {
    f.set(age < 0 ? "tell" : "attack");
    f.time = age < 0 ? f.attack.tell + age : age;
    model.pose(f, age + 1, 0, 0);
    model.updateMatrixWorld();
    for (const [i, name] of ["boot_-1", "boot_1"].entries())
      assert.ok(boots[i].distanceTo(point(name)) < 1e-5);
    assert.ok(new Box3().setFromObject(model.getObjectByName("maul"), true).min.y >= 0);
    return point("strikingFace").y;
  };
  assert.ok(sample(-.29) > 1.7);
  for (let i = -34; i < 0; i++) sample(i * STEP);
  assert.ok(sample(0) < .005);
  const normal = model.getObjectByName("strikingFace").getWorldDirection(new Vector3());
  assert.ok(normal.y < -.999);
  assert.ok(sample(.075) > .07);
});

test("the sword follows the palm and passes through the grip during cuts and guard", () => {
  const blade = new Blade(), d = target(4);
  const player = new Group(), arm = new Group(), wrist = new Group(), grip = new Group();
  player.add(arm); arm.add(wrist); wrist.add(grip);
  grip.name = "grip_r";
  grip.position.set(.01, -.014, .032);
  wrist.position.set(-.23, .82, .32);
  grip.rotation.z = .31;
  player.rotation.y = .7;
  const sword = blade.root.children[0];
  for (let i = 0; i < 55; i++) {
    if (i === 3) tap(d, "slash", .7);
    if (i === 21) d.press("guard", .7);
    d.advance(1 / 60);
    player.position.set(d.x, 0, d.z);
    wrist.rotation.set(-.4, .28, -.27);
    arm.rotation.x = Math.sin(i / 20);
    blade.draw(d, player);
    const axis = new Vector3(0, 1, 0).applyQuaternion(grip.getWorldQuaternion(new Quaternion()));
    assert.ok(axis.dot(sword.getWorldDirection(new Vector3())) > .99999);
    assert.ok(sword.getWorldPosition(new Vector3()).distanceTo(grip.getWorldPosition(new Vector3())) < 1e-6);
  }
});

// Use the exported joint lengths and socket axes. No mesh, textures or WebGL
// are needed to run the same arm solver that the player sees in the arena.
function founderSkeleton() {
  const glb = readFileSync(new URL("../public/models/player.glb", import.meta.url));
  const { nodes, scenes, scene = 0 } = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  function joint(index) {
    const n = nodes[index], bone = new Bone();
    bone.name = n.name;
    if (n.translation) bone.position.fromArray(n.translation);
    if (n.rotation) bone.quaternion.fromArray(n.rotation);
    if (n.scale) bone.scale.fromArray(n.scale);
    if (n.matrix) bone.matrix.fromArray(n.matrix).decompose(bone.position, bone.quaternion, bone.scale);
    for (const child of n.children ?? []) bone.add(joint(child));
    return bone;
  }
  return new Group().add(...scenes[scene].nodes.map(joint));
}

test("the Founder carries a bent guard and the quillons stay fixed in the hand through a return", () => {
  const player = founderSkeleton(), rig = new HumanRig(player, "player");
  const d = target(4), pose = new Pose(), clip = stance(() => d), motion = new Motion();
  const blade = new Blade(), sword = blade.root.children[0], socket = player.getObjectByName("grip_r");
  const point = name => player.getObjectByName(name).getWorldPosition(new Vector3());
  const relative = () => socket.getWorldQuaternion(new Quaternion()).invert().multiply(sword.getWorldQuaternion(new Quaternion()));
  let basis, last, lastFlex, returned = false;
  motion.footwork = true;
  motion.restL = motion.restR = false;
  for (let i = 0; i < 202; i++) {
    if (i === 14) d.press("guard", 0);
    if (i === 56) d.release("guard");
    if (i === 82 || i === 107) tap(d, "slash", 0);
    if (i === 101) d.follow = .26;
    // Attack from a held block, then swing again after a miss.
    if (i === 145) d.press("guard", 0);
    if (i === 161 || i === 187) tap(d, "slash", 0);
    if (i === 166) d.release("guard");
    d.advance(1 / 60);
    motion.time = d.time;
    clip.pose(d.time, pose.clear(), motion);
    rig.apply(pose, 1 / 60, motion);
    blade.draw(d, player);
    basis ??= relative();
    assert.ok(relative().angleTo(basis) < .003, "weapon rolled in the palm on frame " + i);
    const wrist = point("hand_r"), elbow = point("fore_r");
    const fore = wrist.clone().sub(elbow);
    const flex = fore.angleTo(elbow.sub(point("upper_r")));
    const bend = fore.angleTo(point("grip_r").sub(wrist));
    if (i >= 27 && i < 56) assert.ok(flex > .66 && flex < 1.56, "guard elbow locked");
    if (d.state === "cut" && d.sweep === 1) {
      assert.ok(Math.abs(flex - lastFlex) < .21, "elbow snapped during recovery on frame " + i);
    }
    lastFlex = flex;
    assert.ok(bend < 1.08, "wrist folded on frame " + i);
    if (last) assert.ok(last.angleTo(sword.quaternion) < 1.1, "grip flipped on frame " + i);
    if (d.cut && d.sweep > .25 && d.sweep < .8) {
      const angle = edge(d.cut, d.sweep);
      const tip = sword.localToWorld(new Vector3(0, 0, .88));
      const tangent = new Vector3(Math.cos(angle), 0, -Math.sin(angle));
      const edgeAxis = new Vector3(1, 0, 0).applyQuaternion(sword.quaternion);
      assert.ok(Math.abs(turn(Math.atan2(tip.x - d.x, tip.z - d.z) - angle)) < .002, "tip missed the damage arc");
      assert.ok(Math.abs(edgeAxis.dot(tangent)) > .75, "the flat of the sword led the cut");
      if (d.sweep > .42 && d.sweep < .6) {
        assert.ok(flex < .72, "arm stayed tucked through contact");
        assert.ok(point("grip_r").y < point("fore_r").y, "fist rose above the elbow during the cut");
        const cuff = player.getObjectByName("fore_r");
        const held = cuff.quaternion.clone().normalize();
        for (let j = 0; j < 8; j++) blade.draw(d, player);
        assert.ok(held.angleTo(cuff.quaternion.clone().normalize()) < .0001, "forearm rolled while the simulation was paused");
      }
    }
    last = sword.quaternion.clone();
    returned ||= d.state === "return";
  }
  assert.ok(returned);
});

test("cuts from guard and repeated misses start on the finishing side without an overhead reset", () => {
  const d = target(4);
  d.press("guard", 0);
  d.advance(.32);
  for (const side of [1, -1, 1]) {
    assert.ok(d.swordPose.angle * side > .6);
    tap(d, "slash", 0);
    d.release("guard");
    assert.equal(d.state, "cut");
    assert.equal(Math.sign(d.cut.arc), -side);
    for (let i = 0; i < Math.round(CUTS.cut.wind / STEP); i++) {
      d.advance(STEP);
      assert.ok(d.swordPose.angle * side > .6, "wind-up crossed the body");
      assert.ok(d.swordPose.lift < .95, "point whipped overhead");
    }
    d.advance(CUTS.cut.duration - CUTS.cut.wind + STEP);
    assert.equal(d.state, "ready");
    assert.equal(d.follow, 0);
  }
});

test("the sword clears the cuff when going straight from spin to guard at different breath phases", () => {
  for (let seed = 0; seed < 12; seed++) {
    const player = founderSkeleton(), rig = new HumanRig(player, "player");
    const d = target(4), clip = stance(() => d), motion = new Motion(), pose = new Pose();
    const blade = new Blade(), sword = blade.root.children[0];
    motion.footwork = true;
    motion.restL = motion.restR = false;
    d.press("slash", 0);
    d.advance(CHARGE + .04);
    d.release("slash");
    let last;
    for (let i = 0; i < 39; i++) {
      if (i === 20) d.press("guard", 0);
      d.advance(1 / 60);
      motion.time = d.time + seed * .32;
      clip.pose(d.time, pose.clear(), motion);
      rig.apply(pose, 1 / 60, motion);
      blade.draw(d, player);
      if (d.state === "guard") {
        assert.ok(last.angleTo(sword.quaternion) < 1.2, "wrist flip at seed " + seed + ", frame " + i);
      }
      last = sword.quaternion.clone();
    }
    assert.equal(d.state, "guard");
  }
});

test("the rear boot lands without sliding when a run blends into a cut", () => {
  // Exercise the actual stride blend, including a cut before braking finishes.
  for (const [fps, run, brake] of [[30, 11, 0], [60, 34, 12], [120, 68, 24]]) {
    const d = target(5.3), player = founderSkeleton(), anim = new Animator(player, "player");
    d.foes[0].wait = 100;
    registerClip("runToCut", stance(() => d));
    anim.beginActivity("runToCut");
    const boot = player.getObjectByName("foot_l");
    const floor = boot.getWorldPosition(new Vector3()).y;
    let anchor, samples = 0;
    for (let frame = -fps * .8 - run - brake; frame < fps * .36; frame++) {
      if (frame === -run - brake) d.direction.z = 1;
      if (frame === -brake) d.direction.z = 0;
      if (frame === 0) tap(d, "slash", 0);
      d.advance(1 / fps);
      player.position.set(d.x, 0, d.z);
      anim.update(1 / fps, Math.hypot(d.velocity.x, d.velocity.z));
      if (frame < 0 || d.footwork.rear > 0) continue;
      const p = boot.getWorldPosition(new Vector3());
      if (!anchor && p.y > floor + .018) continue;
      anchor ??= p;
      assert.ok(Math.hypot(p.x - anchor.x, p.z - anchor.z) < .001, `boot drift at ${fps} fps, frame ${frame}`);
      samples++;
    }
    assert.ok(samples >= fps * .12);
    assert.ok(boot.getWorldPosition(new Vector3()).z > anchor.z + .04, "rear step never released");
  }
});

test("both feet stay planted through the middle of a cut even with movement held", () => {
  const d = target(4), clip = stance(() => d), pose = new Pose();
  d.direction.z = 1;
  d.velocity.z = 5.1;
  tap(d, "slash", 0);
  let anchor, samples = 0;
  for (let i = 0; i < 30; i++) {
    d.advance(STEP);
    clip.pose(d.time, pose.clear(), {});
    const { leg_r: front, leg_l: back } = pose.v;
    if (d.sweep < .29 || d.sweep > .7) continue;
    const soles = [d.z + front[5], d.z + back[5]];
    anchor ??= soles;
    assert.ok(front[4] < 1e-5 && back[4] < 1e-5);
    assert.ok(back[3] - front[3] > .27 && soles[0] - soles[1] > .41);
    assert.ok(soles.every((z, j) => Math.abs(z - anchor[j]) < 1e-5));
    samples++;
  }
  assert.ok(samples >= 6);
});

test("the return starts on the finishing side and a held guard takes over after the arc", () => {
  const d = target();
  tap(d, "slash");
  d.advance(.36);
  tap(d, "slash");
  while (d.state === "cut") d.advance(STEP);
  assert.equal(d.state, "return");
  assert.ok(d.swordPose.angle > .9);
  d.advance(.12);
  d.press("guard");
  assert.equal(d.state, "return");
  d.advance(.2);
  assert.equal(d.state, "guard");
});

test("guarding out of a spin lets the pivot foot step back into stance", () => {
  const d = target(4);
  d.press("slash");
  d.advance(CHARGE + .03);
  d.release("slash");
  d.advance(.32);
  assert.equal(d.state, "spin");
  d.press("guard");
  d.advance(.08);
  assert.equal(d.state, "guard");
  assert.ok(d.pivot > .95);
  d.advance(.14);
  assert.equal(d.pivot, 0);
});

test("only active blade contact in the aimed arc deals damage, once per enemy", () => {
  for (const [z, hp] of [[1.45, 11], [-1.45, 12], [2.7, 12]]) {
    const d = target(z);
    tap(d, "slash", 0);
    d.advance(.055);
    assert.equal(d.foes[0].hp, 12);
    d.advance(.38);
    assert.equal(d.foes[0].hp, hp);
  }
});

test("one buffered return, no stuck charge after releasing a buffered tap", () => {
  const d = target();
  tap(d, "slash");
  d.advance(.36);
  assert.ok(d.glint);
  tap(d, "slash");
  tap(d, "slash");
  d.advance(.63);
  assert.equal(d.foes[0].hp, 9);
  assert.equal(d.charge, 0);
  assert.equal(d.state, "ready");
  assert.equal(d.cues.filter(c => c.kind === "return").length, 1);
});

test("mashing never earns a timed return, missed cuts never prime one", () => {
  const d = target();
  for (let i = 0; i < 14; i++) { tap(d, "slash"); d.advance(.1); }
  assert.equal(d.cues.filter(c => c.kind === "return").length, 0);
  const miss = target(-1.4);
  tap(miss, "slash", 0);
  miss.advance(.41);
  assert.equal(miss.glint, false);
});

test("holding gives one cut, releasing at full charge sweeps both sides in sequence", () => {
  const d = target();
  const rear = new Duel(TRIALS[0]).foes[0];
  rear.hp = 12;
  rear.z = -1.25;
  rear.set("rest");
  d.foes.push(rear);
  d.press("slash", 0);
  d.advance(CHARGE + .04);
  assert.deepEqual(d.foes.map(f => f.hp), [11, 12]);
  d.release("slash");
  d.advance(.13);
  assert.deepEqual(d.foes.map(f => f.hp), [9, 12]);
  d.advance(.27);
  assert.deepEqual(d.foes.map(f => f.hp), [9, 10]);
});

test("guard direction and timing distinguish a block, a parry and a hit", () => {
  for (const [age, yaw, cue] of [[.25, 0, "block"], [.06, 0, "parry"], [.06, Math.PI, "wound"]]) {
    const d = target(.96);
    d.press("guard", yaw);
    d.advance(age);
    d.foes[0].set("attack");
    d.advance(.06);
    assert.ok(d.cues.some(c => c.kind === cue), cue);
    assert.equal(d.hp, cue === "wound" ? HEARTS - 1 : HEARTS);
    if (cue === "parry") {
      tap(d, "slash");
      assert.equal(d.state, "counter");
      d.advance(.25);
      assert.equal(d.foes[0].hp, 9);
    }
  }
});

test("keyboard guard tracks the threat while retreating or strafing, pointer facing stays explicit", () => {
  for (const [x, z] of [[0, -1], [1, 0], [-1, -1]]) {
    const d = target(.97);
    d.direction = { x, z };
    d.press("guard");
    d.advance(.05);
    d.foes[0].set("attack");
    d.advance(.06);
    assert.equal(d.state, "parry");
    const pointed = target();
    pointed.direction = { x, z };
    pointed.press("guard", -2);
    pointed.advance(.27);
    assert.equal(pointed.yaw, -2);
  }
});

test("a timed guard returns a projectile to its shooter", () => {
  const d = target(2);
  d.shots.push({ x: 0, z: .93, yaw: Math.PI, reflected: false });
  tap(d, "guard");
  d.advance(.13);
  assert.equal(d.shots[0].reflected, true);
  d.advance(.15);
  assert.equal(d.foes[0].hp, 9);
  assert.equal(d.hp, HEARTS);
});

test("a retreating counter tracks the parried foe unless the player deliberately aims elsewhere", () => {
  for (const yaw of [undefined, Math.PI]) {
    const d = target(.96);
    d.direction.z = -1;
    d.press("guard");
    d.advance(.05);
    d.foes[0].set("attack");
    d.advance(.06);
    assert.equal(d.state, "parry");
    tap(d, "slash", yaw);
    d.advance(.28);
    assert.equal(d.foes[0].hp, yaw === undefined ? 9 : 12);
  }
});

test("holding guard through a slam restores the block after hurt without another parry", () => {
  const d = new Duel(TRIALS[5]);
  d.foes[0].z = d.z - 1.45;
  d.foes[0].set("attack");
  d.press("guard");
  d.advance(.36);
  assert.equal(d.hp, HEARTS - 1);
  assert.equal(d.state, "guard");
  assert.equal(d.readyParry, false);
});

test("a buffered dodge or cut fires at the same block recovery threshold as direct input", () => {
  for (const action of ["step", "slash"]) {
    const d = target(4);
    d.press("guard");
    d.advance(.24);
    d.shots.push({x: 0, z: .56, yaw: Math.PI, reflected: false});
    d.advance(18 * STEP);
    assert.equal(d.state, "recoil");
    tap(d, action);
    assert.equal(d.state, "recoil");
    d.advance(STEP);
    assert.equal(d.state, action === "step" ? "step" : "cut");
  }
});

test("the spin loads on a grounded foot and the blade matches the damage arc throughout the turn", () => {
  const d = target(4), pose = new Pose(), clip = stance(() => d);
  d.press("slash", 0);
  d.advance(CHARGE + .08);
  clip.pose(d.time, pose, {});
  assert.ok(pose.v.leg_r[4] < .001 && pose.v.leg_l[4] < .001);
  d.release("slash");
  let prev = 0, count = 0;
  while (d.state === "spin") {
    const yaw = d.spinAngle;
    assert.ok(yaw >= prev && yaw - prev < .18);
    if (d.sweep > 0 && d.sweep < 1) {
      assert.ok(Math.abs(turn(d.swordPose.angle + yaw - edge(CUTS.spin, d.sweep))) < 1e-6);
      count++;
    }
    prev = yaw;
    d.advance(STEP);
  }
  assert.ok(count > 35 && Math.abs(prev - Math.PI * 2) < 1e-6);
});

test("dodge accelerates off the support leg and lands on the leading leg in all directions", () => {
  for (const [x, z] of [[-1, 0], [1, 0], [0, 1], [0, -1], [1, 1], [0, 0]]) {
    const d = target(4), clip = stance(() => d), pose = new Pose();
    d.direction = { x, z };
    tap(d, "step");
    d.direction = { x: 0, z: 0 };
    const { leg_r, leg_l } = pose.v;
    const [lead, push] = z * .65 > x ? [leg_r, leg_l] : [leg_l, leg_r];
    for (let i = 1; i <= 42; i++) {
      d.advance(STEP);
      clip.pose(d.time, pose.clear(), {});
      const dist = Math.hypot(d.x, d.z);
      if (i === 1) assert.ok(dist < .005);
      if (i === 6) assert.ok(lead[4] > .02 && push[4] < .001);
      if (i === 20) assert.ok(dist > .5 * DODGE.distance && lead[4] > .06 && push[4] > .06);
      if (i === 30) assert.ok(lead[4] < .001 && push[4] > .05);
    }
    assert.ok(Math.abs(Math.hypot(d.x, d.z) - DODGE.distance) < 1e-6);
    assert.ok(Math.abs(turn(Math.atan2(d.x, d.z) - (x || z ? Math.atan2(x,z) : Math.PI))) < 1e-5);
    tap(d, "step");
    assert.equal(d.cues.filter(c => c.kind === "step").length, 1);
  }
});

test("only the last 150 ms of dodge cooldown remember a tap and its direction", () => {
  for (const [when, accepted] of [[.55, false], [.575, true], [.625, true], [.7, true]]) {
    const d = target(4);
    tap(d, "step");
    d.advance(when);
    d.direction.x = 1;
    tap(d, "step");
    d.direction.x = 0;
    d.advance(.716667 - when);
    assert.equal(d.state, "ready");
    d.advance(STEP);
    assert.equal(d.state, accepted ? "step" : "ready");
    if (accepted) assert.ok(Math.abs(d.stepAngle - Math.PI / 2) < 1e-6);
  }
});

test("returning to a held guard after a cut keeps a dodge queued during cooldown", () => {
  const d = target(4);
  d.press("guard", 0);
  d.advance(.11);
  tap(d, "step");
  d.advance(.46);
  assert.equal(d.state, "guard");
  tap(d, "slash", 0);
  d.advance(.14);
  d.direction.x = 1;
  tap(d, "step");
  d.direction.x = 0;
  d.advance(.115);
  assert.equal(d.state, "guard");
  d.advance(.12);
  assert.equal(d.state, "step");
  assert.ok(Math.abs(d.stepAngle - Math.PI / 2) < 1e-6);
});

test("a dodge restarts charging from zero only while the sword button stays down", () => {
  for (const held of [true, false]) {
    const d = target(4);
    d.press("slash", 0);
    d.advance(.56);
    tap(d, "step");
    d.advance(.18);
    if (!held) d.release("slash");
    d.advance(.19);
    assert.ok(held ? d.charge > 0 && d.charge < .04 : d.charge === 0);
    d.advance(CHARGE);
    d.release("slash");
    assert.equal(d.state, held ? "spin" : "ready");
  }
});

test("running into and out of a dodge carries momentum without a dead stop", () => {
  const d = target(4);
  d.direction.x = 1;
  d.velocity.x = 5.1;
  tap(d, "step");
  for (let i = 0; i < 22; i++) {
    const prev = d.x;
    d.advance(1 / 60);
    assert.ok((d.x - prev) * 60 > 2, "stalled on frame " + i);
  }
  assert.ok(d.velocity.x > 4.9);
});

test("a spin breaks a shield but leaves a living heavy committed to its attack", () => {
  for (const [trial, phase] of [[3, "stun"], [5, "tell"]]) {
    const d = target(4), f = d.foes[0];
    d.press("slash", 0);
    d.advance(CHARGE + .04);
    f.z = d.z + 1.33;
    f.spec = TRIALS[trial].foes[0];
    f.yaw = Math.PI;
    f.set("tell");
    d.release("slash");
    d.advance(.18);
    assert.equal(f.hp, trial === 3 ? 10 : 11);
    assert.equal(f.phase, phase);
  }
});

test("a dodge during wind-up cancels, a later dodge keeps the tapped direction until the sweep clears", () => {
  for (const delay of [.03, .13]) {
    const d = target(4);
    tap(d, "slash", 0);
    d.advance(delay);
    d.direction.x = 1;
    tap(d, "step");
    d.direction.x = 0;
    assert.equal(d.state, delay < CUTS.cut.wind ? "step" : "cut");
    d.advance(.3 - delay);
    assert.equal(d.state, "step");
    assert.ok(d.x > 0 && Math.abs(d.stepAngle - Math.PI / 2) < 1e-6);
  }
});

test("a last-tick parry meets the shot during hit-stop before the beat", () => {
  const d = target(3);
  d.shots.push({ x: 0, z: .56, yaw: Math.PI, reflected: false });
  tap(d, "guard", 0);
  d.advance(STEP);
  assert.equal(d.state, "parry");
  assert.ok(d.swordPose.guard < .5);
  const time = d.time;
  d.advance(4 * STEP);
  assert.equal(d.time, time);
  assert.ok(d.swordPose.guard > .99);
  d.advance(.11);
  assert.ok(d.swordPose.angle < -.5);
});

test("the blade absorbs a block or beats the attack away, then returns to a held guard", () => {
  for (const [time, expected] of [[.24, "recoil"], [.08, "parry"]]) {
    const d = target(3);
    d.press("guard", 0);
    d.advance(time);
    const guard = d.swordPose;
    d.shots.push({ x: 0, z: .56, yaw: Math.PI, reflected: false });
    d.advance(.155);
    assert.equal(d.state, expected);
    assert.ok(expected === "parry" ? d.swordPose.angle < -.5 : d.swordPose.lift < guard.lift - .05);
    assert.ok(Math.abs(d.z - (expected === "recoil" ? -.115 : 0)) < .001);
    d.advance(.34);
    assert.equal(d.state, "guard");
    assert.equal(d.readyParry, false);
    assert.equal(d.swordPose.guard, 1);
    d.release("guard");
    d.advance(STEP);
    assert.equal(d.state, "ready");
  }
});

test("the guard hand leads the point and a counter carries the parry through its first frame", () => {
  const d = target(3);
  d.press("guard", 0);
  d.advance(10 * STEP);
  assert.equal(d.swordPose.guard, 1);
  assert.ok(d.swordPose.angle < 1);
  d.shots.push({ x: 0, z: .56, yaw: Math.PI, reflected: false });
  d.advance(.16);
  const deflection = d.deflect;
  assert.ok(deflection > .85);
  const before = d.swordPose;
  tap(d, "slash", 0);
  assert.equal(d.state, "counter");
  assert.equal(d.deflect, deflection);
  assert.deepEqual(d.swordPose, before);
  d.advance(.1);
  assert.equal(d.deflect, 0);
});

test("holding guard through an attack cannot farm a fresh parry window", () => {
  const d = target(4);
  d.press("guard", 0);
  d.advance(.55);
  tap(d, "slash", 0);
  d.advance(.27);
  assert.equal(d.state, "guard");
  assert.equal(d.readyParry, false);
  d.shots.push({ x: d.x, z: d.z + .56, yaw: Math.PI, reflected: false });
  d.advance(STEP);
  assert.equal(d.state, "recoil");
  assert.equal(d.counter, 0);
});

test("a step avoids a slam, holding guard cannot", () => {
  for (const action of ["guard", "step"]) {
    const d = new Duel(TRIALS[5]);
    d.foes[0].z = d.z - 1;
    d.foes[0].set("attack");
    d.press(action);
    d.advance(.16);
    assert.equal(d.hp, action === "step" ? HEARTS : HEARTS - 1);
  }
});

test("shield faces stop a normal cut, their backs are vulnerable", () => {
  for (const [yaw, loss] of [[Math.PI, 0], [0, 1]]) {
    const d = target();
    const f = d.foes[0];
    f.spec = TRIALS[3].foes[0];
    f.yaw = yaw;
    f.set("tell");
    tap(d, "slash");
    d.advance(.3);
    assert.equal(f.hp, 12 - loss);
  }
});

test("the same inputs resolve identically across frame rates", () => {
  function run(hz) {
    const d = new Duel(TRIALS[1]);
    for (let i = 0; i < hz * 4; i++) {
      if (i === hz || i === hz * 1.5) tap(d, "slash");
      if (i === hz * 2) tap(d, "step");
      d.advance(1 / hz);
    }
    return [d.hp, d.x, d.z, d.state, d.foes, d.cues];
  }
  for (const hz of [20, 30, 60, 144]) assert.deepEqual(run(hz), run(120));
});

test("every trial pressures an idle player and both guardians withstand blind mashing", () => {
  for (const trial of TRIALS) {
    const d = new Duel(trial);
    d.advance(30);
    assert.equal(d.result, "lost", trial.name);
  }
  for (const i of [5, 11]) {
    const d = new Duel(TRIALS[i]);
    for (let j = 0; j < 200 && !d.result; j++) { tap(d, "slash"); d.advance(.1); }
    assert.equal(d.result, "lost", TRIALS[i].name);
  }
});

test("both bosses withstand the same chase-and-mash and repeated-spin inputs", () => {
  for (const trial of [5, 11]) for (const spin of [true, false]) {
    const d = new Duel(TRIALS[trial]), f = d.foes[0];
    for (let i = 0; i < 400 && !d.result; i++) {
      const range = Math.hypot(f.x - d.x, f.z - d.z), yaw = Math.atan2(f.x - d.x, f.z - d.z);
      d.direction.x = range > 1.25 ? Math.sin(yaw) : 0;
      d.direction.z = range > 1.25 ? Math.cos(yaw) : 0;
      if (spin) {
        if (d.charge >= CHARGE && range < 2.4) d.release("slash");
        else if (!d.charge && d.state === "ready") d.press("slash", yaw);
      } else if (range < 2.15) tap(d, "slash", yaw);
      d.advance(.1);
    }
    assert.equal(d.result, "lost");
  }
});

test("all twelve bouts can be won using only movement and the player's buttons", () => {
  for (const trial of TRIALS) {
    const d = new Duel(trial);
    const boss = trial.foes.length === 1 && trial.foes[0].trait === "heavy";
    const distance = e => Math.hypot(e.x - d.x, e.z - d.z);
    const aim = e => Math.atan2(e.x - d.x, e.z - d.z);
    for (let i = 0; i < 500 && !d.result; i++) {
      const f = d.foes.filter(o => o.hp).sort((a, b) => distance(a) - distance(b))[0];
      const shot = d.shots.find(s => !s.reflected && distance(s) < 1.17);
      const danger = d.foes.find(q => q.hp && q.phase === "tell" && q.move === "slam" && distance(q) < 2.6);
      d.direction.x = d.direction.z = 0;
      if (danger && danger.attack.tell - danger.time < .33 && !d.stepCooldown) {
        d.direction.x = Math.sign(d.x - danger.x);
        d.direction.z = Math.sign(d.z - danger.z);
        tap(d, "step");
      } else if (shot && d.state === "ready") tap(d, "guard", aim(shot));
      else if (boss) {
        // Read the incoming blow, parry it and take the opening during stun.
        const imminent = f.phase === "attack" || (f.phase === "tell" && f.attack.tell - f.time < .08);
        if (imminent && !f.ranged && f.move !== "slam" && !f.spent && d.state === "ready" && !d.parryCooldown)
          tap(d, "guard", aim(f));
        else if (d.counter && distance(f) < 1.98 && (d.state === "parry" || d.state === "ready"))
          tap(d, "slash", aim(f));
        else if ((f.phase === "rest" || f.phase === "stun" || d.glint) && distance(f) < 2.05 && d.state === "ready")
          tap(d, "slash", aim(f));
        else if (distance(f) > 1.4) {
          d.direction.x = Math.sin(aim(f));
          d.direction.z = Math.cos(aim(f));
        }
      }
      else if (d.charge >= CHARGE && distance(f) < 2.45) d.release("slash");
      else if (!d.charge && d.state === "ready" && distance(f) < 2.24) {
        if ((f.blocking || f.spec.trait === "heavy") && !d.counter && !d.glint) d.press("slash", aim(f));
        else tap(d, "slash", aim(f));
      } else if (distance(f) > 1.5) {
        d.direction.x = Math.sin(aim(f));
        d.direction.z = Math.cos(aim(f));
      }
      d.advance((boss ? 8 : 10) * STEP);
    }
    assert.equal(d.result, "won", trial.name);
  }
});
