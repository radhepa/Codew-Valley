// Gameplay checks use the same fixed clock and button edges as the browser.
import assert from "node:assert/strict";
import test from "node:test";
import { Duel, HEARTS, STEP, CHARGE } from "../src/combat/duel.ts";
import { TRIALS } from "../src/combat/roster.ts";
import { grove, isGrove } from "../src/combat/grove.ts";
import { hollow } from "../src/combat/hollow.ts";
import { Blade, stance } from "../src/combat/blade.ts";
import { Pose } from "../src/game/pose.ts";
import { Box3, Group, Quaternion, Vector3 } from "three";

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
  assert.deepEqual(d.foes.map(f => f.hp), [8, 12]);
  d.advance(.27);
  assert.deepEqual(d.foes.map(f => f.hp), [8, 9]);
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

test("all twelve bouts can be won using only movement and the player's buttons", () => {
  for (const trial of TRIALS) {
    const d = new Duel(trial);
    const distance = e => Math.hypot(e.x - d.x, e.z - d.z);
    const aim = e => Math.atan2(e.x - d.x, e.z - d.z);
    for (let i = 0; i < 500 && !d.result; i++) {
      const f = d.foes.filter(o => o.hp).sort((a, b) => distance(a) - distance(b))[0];
      const shot = d.shots.find(s => !s.reflected && distance(s) < 1.17);
      const danger = d.foes.find(q => q.hp && q.phase === "tell" && q.move === "slam" && distance(q) < 2.6);
      d.direction.x = d.direction.z = 0;
      if (danger && danger.attack.tell - danger.time < .4 && !d.stepCooldown) {
        d.direction.x = Math.sign(d.x - danger.x);
        d.direction.z = Math.sign(d.z - danger.z);
        tap(d, "step");
      } else if (shot && d.state === "ready") tap(d, "guard", aim(shot));
      else if (d.charge >= CHARGE && distance(f) < 2.45) d.release("slash");
      else if (!d.charge && d.state === "ready" && distance(f) < 2.24) {
        if ((f.blocking || f.spec.trait === "heavy") && !d.counter && !d.glint) d.press("slash", aim(f));
        else tap(d, "slash", aim(f));
      } else if (distance(f) > 1.5) {
        d.direction.x = Math.sin(aim(f));
        d.direction.z = Math.cos(aim(f));
      }
      d.advance(10 * STEP);
    }
    assert.equal(d.result, "won", trial.name);
  }
});
