import * as T from "three";
import { addWeather } from "../game/atmosphere.ts";
import type { Animator } from "../game/anim.ts";
import type { World } from "../game/world.ts";
import { audioCtx, effectGroup } from "../game/audio.ts";
import { grove, isGrove } from "./grove.ts";
import { hollow } from "./hollow.ts";
import { Carving } from "./sculpt.ts";
import { type Cue, type Duel, type Fighter, smooth, turn, unit } from "./duel.ts";
import { Blade } from "./blade.ts";
import { CENTRE } from "./yard.ts";

const { sin, cos, PI } = Math;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const flat = (geo: T.BufferGeometry, color: number, opacity = 1) =>
  new T.Mesh(geo, new T.MeshBasicMaterial({ color, opacity, transparent: opacity !== 1, depthWrite: opacity === 1, side: T.DoubleSide }));
const ring = (r: number, w: number, color: number) => flat(new T.RingGeometry(r - w, r, 48).rotateX(-PI / 2), color, .9);

function dispose(root: T.Object3D) {
  root.removeFromParent();
  const materials = new Set<T.MeshStandardMaterial>();
  root.traverse(o => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose();
      materials.add(o.material);
    }
  });
  for (const m of materials) {
    m.map?.dispose();
    m.dispose();
  }
}

/** A short filtered air cut routed through the same mute and effects bus as the village. */
let air: AudioBuffer | undefined;
const { play, chime, outlet, stop } = effectGroup();
function swish(heavy: boolean) {
  const c = audioCtx();
  if (!c) return;
  if (!air) {
    air = c.createBuffer(1, c.sampleRate * .34, c.sampleRate);
    const samples = air.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource(), band = c.createBiquadFilter(), gain = c.createGain();
  const t = c.currentTime, dur = heavy ? .31 : .18;
  src.buffer = air;
  band.type = "bandpass";
  band.Q.value = .72;
  band.frequency.setValueAtTime(2700, t);
  band.frequency.exponentialRampToValueAtTime(heavy ? 205 : 400, t + dur);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(.42, t + .065);
  gain.gain.exponentialRampToValueAtTime(.001, t + dur);
  src.connect(band).connect(gain).connect(outlet()!);
  src.start(t, 0, dur);
}

function warning(f: Fighter) {
  const root = new T.Group();
  root.position.y = .026;
  const fill = new T.MeshBasicMaterial({ color: 0xef3929, transparent: true, depthWrite: false, opacity: .35 });
  const edge = new T.MeshBasicMaterial({ color: 0xffb049, transparent: true, depthWrite: false });
  const outer = new T.Mesh(new T.RingGeometry(.955, 1, 48).rotateX(-PI / 2), edge);
  const inner = new T.Mesh(new T.CircleGeometry(1, 48).rotateX(-PI / 2), fill);
  const circle = new T.Group();
  circle.add(outer, inner);
  root.add(circle);
  const lanes = new T.Group();
  for (const a of [-.42, 0, .42]) {
    const lane = new T.Group();
    lane.rotation.y = a;
    const line = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, .5), fill);
    lane.add(line);
    for (const x of [-.5, .5]) {
      const side = new T.Mesh(new T.PlaneGeometry(.044, 1).rotateX(-PI / 2).translate(x, .002, .5), edge);
      lane.add(side);
    }
    lanes.add(lane);
  }
  root.add(lanes);
  function draw() {
    const slam = f.move === "slam";
    root.visible = f.phase === "tell" || f.phase === "attack" && slam;
    if (!root.visible) return;
    const u = f.phase === "attack" ? 1 : unit(f.time / f.attack.tell);
    circle.visible = slam;
    lanes.visible = !slam;
    circle.scale.setScalar(f.attack.range);
    inner.scale.setScalar(u);
    // Scale inside the pivot so the three lanes follow the actual fan angles.
    for (const lane of lanes.children)
      lane.scale.set(f.ranged ? .46 : (f.radius + .32) * 2, 1, f.ranged ? f.attack.range : f.attack.travel + .97);
    lanes.children[0].visible = lanes.children[2].visible = f.move === "fan";
    // A dark red lane stays distinct from the sunlit sand until the
    // pale strike warning. The wider slam already has a moving inner ring.
    fill.opacity = (slam ? .14 : .22) + .29 * u;
    edge.color.set(u > .77 ? 0xfff6af : slam ? 0xff5c35 : 0x861636);
    edge.opacity = slam ? .57 + u * .43 : .9 + u * .1;
  }
  return { root, draw };
}

function opponent(f: Fighter) {
  const root = new T.Group(), body = isGrove(f.spec.id) ? grove(f.spec.id) : hollow(f.spec.id);
  const height = new T.Box3().setFromObject(body).max.y;
  const paint = (body.children[0] as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>).material;
  addWeather(paint);
  const telegraph = warning(f);
  const shadow = flat(new T.CircleGeometry(f.radius * 1.23, 16).rotateX(-PI / 2), 0x251430, .32);
  shadow.position.y = .018;
  const bar = flat(new T.PlaneGeometry(1.12, .13), 0x291f2a);
  const life = flat(new T.PlaneGeometry(1, .066).translate(.5, 0, 0), 0xff8259);
  life.position.set(-.5, 0, .005);
  bar.add(life);
  const shield = flat(new T.RingGeometry(.65, .73, 18, 1, -1.3, 2.6).rotateX(-PI / 2).rotateY(-PI / 2), 0x93edfa, .8);
  shield.position.y = .23;
  root.add(body, shadow, telegraph.root, bar, shield);
  const joints: { part: T.Object3D; at: T.Vector3; tilt: T.Euler }[] = [];
  body.traverse(part => joints.push({ part, at: part.position.clone(), tilt: part.rotation.clone() }));
  let stride = 0;
  let gait = 0;
  function draw(camera: T.Camera, t: number, dt: number, preview: boolean, ending: number) {
    const death = f.hp ? 0 : unit((f.time + ending) / .32);
    root.visible = death < 1;
    if (!root.visible) return;
    const tell = f.phase === "tell" ? smooth(f.time / f.attack.tell) :
      f.phase === "attack" ? 1 - smooth(f.time / (f.attack.active * .43)) : 0;
    const thrust = f.phase === "attack" ? sin(PI * unit(f.time / f.attack.active)) : 0;
    const hurt = f.flash / .13;
    const travel = unit(f.speed / 2);
    stride += dt * (5 + f.speed * 4.7);
    const hover = f.spec.flying ? .46 + .09 * sin(5 * t) : 0;
    const hop = f.move === "pounce" ? thrust * .51 : 0;
    root.position.set(f.x + sin(f.pushYaw) * death * .59, 0, f.z + cos(f.pushYaw) * death * .59);
    root.rotation.y = f.yaw;
    body.rotation.y = preview ? .25 * sin(t * 1.68 + f.side) : 0;
    body.rotation.z = death * 2 + (f.phase === "stun" ? .16 * sin(21 * f.time) * (1 - unit(f.time / .66)) : 0);
    body.position.y = hover + hop + .43 * sin(death * PI) + .1 * hurt;
    gait += (travel - gait) * (1 - Math.exp(-22 * dt));
    if (body instanceof Carving) {
      body.rotation.x = -.18 * hurt;
      body.scale.setScalar(1 - smooth(death));
      body.pose(f, t, stride, gait);
    } else {
      body.rotation.x = -.32 * tell + .42 * thrust - .35 * hurt;
      if (f.phase !== "stun") body.rotation.z += .064 * gait * sin(stride);
      body.position.y += .075 * gait * Math.abs(sin(stride));
      const soft = f.spec.id === "cap" || f.spec.id === "morel";
      const flex = soft ? .075 : .015;
      body.scale.set(1 + flex * .5 * tell, 1 - flex * tell + .01 * sin(t * 4.4) + .018 * thrust, 1)
        .multiplyScalar(1 - smooth(death));
      for (const part of body.children) {
        const sign = part.name.endsWith("_r") ? -1 : 1;
        if (part.name.startsWith("leg_")) part.rotation.x = sign * .46 * gait * sin(stride);
        if (part.name.startsWith("wing_")) part.rotation.z = sign * (.13 + .55 * sin(t * (f.spec.id === "crown" ? 7 : 24)));
        if (part.name === "tail") part.rotation.y = .37 * sin(stride);
        if (part.name === "head") part.rotation.x = -.11 + .072 * sin(3.7 * t) + .32 * tell;
      }
    }
    // A parry stops the blow where it met the blade. Let the limbs drop from there.
    const drop = f.phase === "stun" && !f.flash ? smooth(f.time / .12) : 1;
    for (const { part, at, tilt } of joints) {
      if (drop < 1) {
        part.position.lerpVectors(at, part.position, drop);
        part.rotation.set(T.MathUtils.lerp(tilt.x, part.rotation.x, drop),
          T.MathUtils.lerp(tilt.y, part.rotation.y, drop), T.MathUtils.lerp(tilt.z, part.rotation.z, drop));
      } else {
        at.copy(part.position);
        tilt.copy(part.rotation);
      }
    }
    const glow = f.hp ? .5 * hurt : hurt;
    paint.emissive.setRGB(1.5 * glow + .16 * tell, .58 * glow + .038 * tell, .23 * glow);
    shadow.scale.setScalar(1 - death);
    shield.visible = f.blocking || f.armored;
    shield.scale.setScalar((f.radius + .21) / .73);
    bar.visible = !preview && f.hp > 0 && f.hp !== f.spec.hp;
    if (bar.visible) {
      // Project the gauge above the crown even when looking steeply down.
      bar.position.set(0, height + hover + hop + .15, 0);
      bar.position.addScaledVector(v(0, 1, 0).applyQuaternion(camera.quaternion).applyQuaternion(root.quaternion.clone().invert()), f.radius + .16);
      bar.quaternion.copy(root.quaternion).invert().multiply(camera.quaternion);
      life.scale.x = f.hp / f.spec.hp;
    }
    telegraph.draw();
  }
  return { root, draw };
}

function burst() {
  const root = new T.Group();
  const halo = ring(.45, .045, 0xffc340);
  halo.rotation.x = PI / 2;
  root.add(halo);
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = i * PI / 4;
    const ray = flat(new T.OctahedronGeometry(1), 0xffe662);
    ray.rotation.z = -a;
    root.add(ray);
    return ray;
  });
  let age = 1;
  return {
    root,
    flash(x: number, z: number, color: number, y = .94, impact?: "block" | "parry" | "hit" | "finish") {
      age = 0;
      root.scale.setScalar(impact === "block" ? .46 : impact === "parry" ? .77 : impact === "hit" ? .65 : 1);
      halo.visible = impact === "parry";
      root.position.set(x, y, z);
      rays.forEach((m, i) => m.material.color.set(i % 2 ? 0xfff7dc : color).multiplyScalar(2));
    },
    draw(dt: number, camera: T.Camera) {
      const u = unit((age += dt) / .176);
      root.visible = u < 1;
      if (!root.visible) return;
      root.quaternion.copy(camera.quaternion);
      halo.scale.setScalar(.58 + .98 * smooth(u));
      halo.material.opacity = 1 - u;
      for (const [i, ray] of rays.entries()) {
        const a = i * PI / 4 + u * .18;
        ray.position.set(sin(a), cos(a), 0).multiplyScalar(.11 + .56 * smooth(u));
        ray.scale.set(.093, i % 2 ? .29 : .43, .08).multiplyScalar(1 - u);
      }
    },
  };
}

export class DuelView {
  private world: World;
  private group = new T.Group();
  private blade = new Blade();
  private actors: ReturnType<typeof opponent>[] = [];
  private bursts = [burst(), burst(), burst()];
  private burstIndex = 0;
  private bolts = Array.from({ length: 8 }, () => {
    const bolt = flat(new T.OctahedronGeometry(.23), 0xf54922);
    bolt.add(ring(.32, .052, 0xffde76));
    return bolt;
  });
  private aim = v();
  private previewT = 0;
  private viewYaw = PI;
  private transition = 0;
  private lastTime = 0;
  private hit = 0;

  constructor(world: World) {
    this.world = world;
    this.group.position.copy(CENTRE);
    this.group.add(this.blade.root, ...this.bolts, ...this.bursts.map(b => b.root));
    world.scene.add(this.group);
  }

  cast(d: Duel, preview: boolean) {
    this.actors.forEach(a => dispose(a.root));
    this.actors = d.foes.map(opponent);
    this.group.add(...this.actors.map(a => a.root));
    this.viewYaw = d.yaw;
    this.lastTime = d.time;
    this.transition = preview ? 0 : 1;
    this.hit = 0;
  }

  private effect(c: Cue) {
    const p = v(c.x, 0, c.z).add(CENTRE);
    const flash = (color: number) => this.bursts[this.burstIndex++ % this.bursts.length].flash(c.x, c.z, color);
    switch (c.kind) {
      case "guard": play("leather", { rate: 1.46, vol: .32 }); break;
      case "bite": play("wood", { rate: 1.65, vol: .28, lowpass: 2400 }); break;
      case "pounce": play("cloth", { rate: .92, vol: .48 }); break;
      case "lance": play("leather", { rate: .72, vol: .55 }); break;
      case "cut": case "return": case "spin": case "counter": swish(c.kind === "spin"); break;
      case "finish": case "hit":
        this.bursts[this.burstIndex++ % this.bursts.length].flash(c.x, c.z, 0xff9b24, .94, c.kind);
        play("chop", { rate: 1.25, vol: .54 });
        play("mine", { rate: 1.5, vol: .26 });
        if (c.kind === "finish") this.world.fx.sparkles(p, 9, 1.1);
        break;
      case "parry": case "block": {
        const at = this.blade.contact(), beat = c.kind === "parry";
        this.bursts[this.burstIndex++ % this.bursts.length].flash(at.x, at.z, beat ? 0xffbc3b : 0x54eeff, at.y, c.kind);
        play("mine", { rate: beat ? 1.77 : .89, vol: .69 });
        if (beat) chime(1220, 0, .51, .114);
        break;
      }
      case "armor":
        flash(0x54eeff);
        play("mine", { rate: .89, vol: .69 });
        break;
      case "wound": this.hit = .22; flash(0xff5123); play("wood", { rate: .62, vol: .72 }); break;
      case "step": this.world.fx.dust(p, 4, .4); play("cloth", { rate: 1.34, vol: .43 }); break;
      case "charged": chime(990, 0, .47, .087); break;
      case "spark": play("tick", { rate: 1.3, vol: .3 }); break;
      case "shoot": play("leather", { rate: 1.75, vol: .53 }); break;
      case "slam": {
        const actor = this.actors.find(a => Math.hypot(a.root.position.x - c.x, a.root.position.z - c.z) < .15);
        actor?.root.getObjectByName("strikingFace")?.getWorldPosition(p);
        this.world.fx.dust(p, 12, 3.5);
        play("wood", { rate: .48, vol: .86 });
        break;
      }
    }
  }

  draw(d: Duel, anim: Animator, dt: number, preview: boolean, ending: number) {
    const player = this.world.playerObject;
    const camera = this.world.camera;
    const snap = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (preview) this.previewT += dt;
    else this.transition = snap ? 1 : unit(this.transition + dt * 2);
    const t = preview ? this.previewT : d.time;
    const k = smooth(this.transition);
    const zoom = Math.max(1, 1.19 / camera.aspect);
    const pitch = .37 + k * .66;
    const solo = d.foes.length === 1 ? d.foes[0] : null;
    const portrait = solo?.spec.flying ? 7.2 : solo && solo.radius < .6 ? 5.7 : 6.75;
    const distance = T.MathUtils.lerp(portrait, 16.7, k) * zoom;
    this.aim.set(d.x * .23 * k, T.MathUtils.lerp(solo?.spec.flying ? .83 : .41, .53, k),
      T.MathUtils.lerp(-1.58, .86 + d.z * .2, k)).add(CENTRE);
    camera.position.copy(this.aim);
    camera.position.y += sin(pitch) * distance;
    camera.position.z += cos(pitch) * distance;
    camera.lookAt(this.aim);
    camera.updateMatrixWorld();
    player.visible = this.blade.root.visible = !preview && k > .24;
    player.position.set(d.x, 0, d.z).add(CENTRE);
    const motionTime = preview ? dt : d.time - this.lastTime;
    this.lastTime = d.time;
    const playerTime = d.state === "parry" && d.freeze > 0 ? dt : motionTime;
    const committed = d.cut || d.state === "guard" || d.state === "parry";
    this.viewYaw += turn(d.yaw - this.viewYaw) * (1 - Math.exp(-playerTime * (committed ? 58 : 26)));
    player.rotation.y = this.viewYaw;
    const pace = Math.hypot(d.velocity.x, d.velocity.z);
    // Spot a threat before turning the feet. Let the gaze settle when
    // the opponent passes behind the shoulders.
    const glance = turn(d.watchYaw - this.viewYaw);
    anim.lookAt(Math.sin(glance) * (1 - smooth((Math.abs(glance) - 1.64) / 1.05)));
    // The blade poses the wrist and forearm. Leave the whole chain still
    // on pause, during hit-stop and between fixed steps on fast displays.
    if (playerTime > 0) {
      anim.update(playerTime, pace);
      this.blade.draw(d, player);
    }
    this.actors.forEach(a => a.draw(camera, t, motionTime, preview, ending));
    this.bolts.forEach((b, i) => {
      const s = d.shots[i];
      b.visible = !!s && !ending;
      if (!s) return;
      b.position.set(s.x, .71, s.z);
      b.rotation.y = t * 12;
      b.material.color.set(s.reflected ? 0x52ffe5 : 0xff471f).multiplyScalar(1.8);
    });
    for (const c of d.cues) this.effect(c);
    d.cues.length = 0;
    this.bursts.forEach(b => b.draw(dt, camera));
    this.hit = Math.max(0, this.hit - dt);
    return this.hit;
  }

  close() {
    stop();
    this.world.playerObject.visible = true;
    dispose(this.group);
  }
}
