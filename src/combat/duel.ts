import { steer } from "../game/rig.ts";
import { MOVES, type Creature, type Move, type Trial } from "./roster.ts";

const { sin, cos, atan2, hypot, abs, max, min, PI } = Math;
const TAU = 2 * PI;
export const STEP = 1 / 120;
export const RADIUS = 5.55;
export const HEARTS = 5;
export const CHARGE = .68;
export const STEP_COOLDOWN = .72;
export const CUTS = {
  cut:     { wind: .075, sweep: .175, duration: .408, arc: 2.75, reach: 1.40, damage: 1, advance: .18 },
  return:  { wind: .075, sweep: .183, duration: .458, arc: -2.9, reach: 1.44, damage: 2, advance: .22 },
  counter: { wind: .083, sweep: .175, duration: .45,  arc: 3.18, reach: 1.46, damage: 3, advance: .29 },
  spin:    { wind: .067, sweep: .325, duration: .60,  arc: TAU,  reach: 1.53, damage: 3, advance: 0 },
};
type Cut = keyof typeof CUTS;
export type Action = "slash" | "guard" | "step";
type State = "ready" | "guard" | "step" | "hurt" | "recoil" | Cut;
interface Point { x: number; z: number }
type Signal = Cut | "hit" | "finish" | "wound" | "parry" | "block" | "step" | "spark" | "charged" | "armor" | "shoot" | "slam";
export interface Cue extends Point { kind: Signal }
export interface Shot extends Point { yaw: number; reflected: boolean }
export const turn = (a: number) => atan2(sin(a), cos(a));
const aim = (p: Point, q: Point) => atan2(q.x - p.x, q.z - p.z);
const dist = (p: Point, q: Point) => hypot(q.x - p.x, q.z - p.z);
export const unit = (x: number) => max(0, min(1, x));
export const smooth = (x: number) => unit(x) ** 2 * (3 - 2 * unit(x));
export function edge(cut: typeof CUTS[Cut], t: number) {
  return cut.arc * (t - .5) + (cut === CUTS.spin ? PI - .86 : 0);
}
const ready = { angle: -.78, lift: .25, reach: 0, guard: 0 };
type SwordPose = typeof ready;
function between(a: SwordPose, b: SwordPose, u: number): SwordPose {
  return {
    angle: a.angle + (b.angle - a.angle) * u, lift: a.lift + (b.lift - a.lift) * u,
    reach: a.reach + (b.reach - a.reach) * u, guard: a.guard + (b.guard - a.guard) * u,
  };
}
function move(p: Point, yaw: number, d: number) {
  p.x += d * sin(yaw);
  p.z += d * cos(yaw);
}
function confine(p: Point, radius: number) {
  const d = hypot(p.x, p.z);
  if (d > radius) {
    p.x *= radius / d;
    p.z *= radius / d;
  }
}

export class Fighter {
  spec: Creature;
  x: number;
  z = -1.85;
  yaw = 0;
  hp: number;
  radius: number;
  phase: "seek" | "tell" | "attack" | "rest" | "stun" | "gone" = "seek";
  time = 0;
  index = 0;
  side: number;
  wait: number;
  spent = false;
  flash = 0;
  push = 0;
  pushYaw = 0;
  speed = 0;
  constructor(spec: Creature, x: number) {
    this.spec = spec;
    this.hp = spec.hp;
    this.x = x;
    this.side = x < 0 ? -1 : 1;
    this.wait = x > 0 ? 1.4 : .55;
    this.radius = spec.hp >= 9 ? .71 : spec.trait === "heavy" || spec.trait === "guard" ? .53 : .43;
  }
  get move(): Move { return this.spec.pattern[this.index % this.spec.pattern.length]; }
  get attack() { return MOVES[this.move]; }
  get ranged() { return this.move === "seed" || this.move === "fan"; }
  get armored() { return this.spec.trait === "heavy" && (this.phase === "tell" || this.phase === "attack"); }
  get blocking() { return this.spec.trait === "guard" && (this.phase === "seek" || this.phase === "tell"); }
  set(phase: Fighter["phase"]) {
    this.time = 0;
    this.phase = phase;
  }
}

/** One self-contained bout. Everything, including the sword pose and collision, follows
 * the same 120 Hz clock. Rendering takes the latest pose and drains cues once per frame. */
export class Duel {
  foes: Fighter[];
  shots: Shot[] = [];
  cues: Cue[] = [];
  time = 0;
  freeze = 0;
  private remainder = 0;
  result: "won" | "lost" | null = null;
  x = 0;
  z = 2.1;
  yaw = PI;
  hp = HEARTS;
  invulnerable = 0;
  stepCooldown = 0;
  parryCooldown = 0;
  counter = 0;
  follow = 0;
  charge = 0;
  guarding = false;
  private parrying = false;
  private charging = false;
  private rushed = false;
  private dashYaw = 0;
  private pushYaw = 0;
  private pending?: { action: Action; yaw?: number; held: boolean };
  private struck = new Set<Fighter>();
  private stateLength = 0;
  private elapsed = 0;
  private entry = ready;
  private settleDelay = 0;
  private settleFeet?: { rear: number; advance: number; weight: number };
  private pivotOnEntry = 0;
  private turnOnEntry = 0;
  state: State = "ready";
  velocity = { x: 0, z: 0 };
  direction = { x: 0, z: 0 };
  constructor(trial: Trial) {
    this.foes = trial.foes.map((f, i, all) => new Fighter(f, (i - (all.length - 1) * .5) * 3.1));
  }
  get cut() { return this.isCut(this.state) ? CUTS[this.state] : null; }
  private isCut(s: State): s is Cut { return s in CUTS; }
  get progress() { return this.stateLength ? unit(this.elapsed / this.stateLength) : 0; }
  get stepAngle() { return this.dashYaw - this.yaw; }
  get pivot() {
    return this.state === "spin" ? smooth(this.progress / .11) * smooth((1 - this.progress) / .23)
      : this.pivotOnEntry * (1 - smooth(this.elapsed / .128));
  }
  get spinAngle() {
    return this.state === "spin" ? TAU * this.sweep : this.turnOnEntry * (1 - smooth(this.elapsed / .19));
  }
  /** The lead foot lands before contact. Bring the back foot up on recovery. */
  get footwork() {
    const c = this.cut;
    const age = this.elapsed;
    if (!c && this.settleFeet) {
      // A defensive cancel can interrupt the trailing foot in mid-step.
      const { rear, advance, weight } = this.settleFeet;
      const u = unit(age / .112);
      return { lead: 1, rear: rear + (1 - rear) * u, advance, weight: weight * (1 - smooth(u)) };
    }
    if (!c || !c.advance) return { lead: 0, rear: 0, advance: 0, weight: 0 };
    const lead = unit(age / (c.wind + c.sweep * .24));
    const rear = unit((age - c.wind - c.sweep * .71) / .145);
    const weight = smooth(age / c.wind) * smooth((c.duration - age) / .13);
    return { lead, rear, advance: c.advance, weight };
  }
  get sweep() {
    const c = this.cut;
    if (!c) return 0;
    const u = unit((this.elapsed - c.wind) / c.sweep);
    return .55 * u + .45 * smooth(u);
  }
  /** Keep the sword on the finishing side for a timed return. Angles are
   * relative to the chest's facing, including a full turn for the spin. */
  get swordPose(): SwordPose {
    const c = this.cut;
    if (c) {
      const u = this.sweep;
      const angle = this.state === "spin" ? -.86 : edge(c, u);
      const lift = this.state === "return" ? -.13 + .31 * u : .21 - .35 * u;
      const key = { angle, lift, reach: 1, guard: 0 };
      if (this.elapsed < c.wind) return between(this.entry, key, smooth(this.elapsed / c.wind));
      const back = smooth((this.elapsed - c.wind - c.sweep) / (c.duration - c.wind - c.sweep));
      return between(key, { angle: angle * .8, lift: .32, reach: .43, guard: 0 }, back);
    }
    const block = this.state === "guard" || this.state === "recoil";
    const target = block ? { angle: .21, lift: 1.03, reach: 0, guard: 1 } :
      { ...ready, angle: ready.angle - .37 * this.charge / CHARGE };
    const t = smooth((this.elapsed - this.settleDelay) / (block ? .095 : .215));
    const pose = between(this.entry, target, t);
    // Recover through a high guard so the unarmed part of the arc reads as recovery.
    if (!block && this.entry.angle > .6) pose.lift += .68 * sin(PI * t);
    return pose;
  }
  get readyParry() { return this.parrying && this.state === "guard" && this.elapsed < .15; }
  get glint() { return this.follow > 0 && this.follow <= .265 && !this.charging; }
  private cue(kind: Signal, p: Point = this) {
    this.cues.push({ kind, x: p.x, z: p.z });
  }
  private face(action: Action, yaw?: number) {
    if (yaw !== undefined) return yaw;
    const d = this.direction;
    if (d.x || d.z) return atan2(d.x, d.z);
    // With no direction held, square up to the nearest threat. Explicit aim always wins.
    const target = this.foes.filter(f => f.hp).sort((a, b) => dist(a, this) - dist(b, this))[0];
    if (action === "guard") {
      const incoming = this.shots.find(s => !s.reflected && dist(this, s) < 3);
      if (incoming) return aim(this, incoming);
    }
    return target ? aim(this, target) : this.yaw;
  }
  private set(state: State, duration: number) {
    // A guard can start before the pivot foot has stepped back out, and
    // getting hurt can interrupt a turn halfway through.
    this.pivotOnEntry = this.pivot;
    this.turnOnEntry = turn(this.spinAngle);
    this.settleFeet = this.cut?.advance && this.sweep === 1 && this.footwork.weight > 0 ? this.footwork : undefined;
    this.entry = this.swordPose;
    this.settleDelay = state === "ready" && this.glint ? this.follow : 0;
    this.state = state;
    this.stateLength = duration;
    this.elapsed = 0;
  }
  /** Only a fresh button edge can attack. Never queue more than one action. */
  press(action: Action, yaw?: number) {
    if (this.result) return;
    // A rushed re-press still allows the next ordinary cut. The gold return
    // is reserved for a single tap after contact, on the recovery beat.
    if (action === "slash" && this.state === "cut" && !this.glint && !this.pending) {
      this.follow = 0;
      this.rushed = true;
    }
    if (action === "guard") this.guarding = true;
    const defend = action !== "slash" && this.cut && this.sweep === 1 &&
      (action !== "step" || this.stepCooldown <= 0);
    if (this.state === "ready" || defend || (this.state === "guard" && action !== "guard" && this.elapsed >= .1)) {
      this.start(action, yaw);
    } else if (this.state !== "guard" && this.stateLength - this.elapsed <= .1 && !this.pending) {
      this.pending = { action, yaw, held: true };
    }
  }
  release(action: Action) {
    if (this.pending?.action === action) this.pending.held = false;
    if (action === "guard") this.guarding = false;
    if (action === "slash") {
      if (!this.result && this.charging && this.charge >= CHARGE && this.state === "ready") this.swing("spin");
      this.charging = false;
      this.charge = 0;
    }
  }
  clearInput() {
    this.direction.x = this.direction.z = 0;
    this.guarding = this.charging = false;
    this.charge = 0;
    this.pending = undefined;
  }
  private start(action: Action, yaw?: number, held = true) {
    if (action === "step" && this.stepCooldown > 0) return;
    const angle = this.face(action, yaw);
    this.charge = 0;
    this.charging = held && action === "slash";
    if (action === "step") {
      this.dashYaw = this.direction.x || this.direction.z ? angle : this.yaw + PI;
      this.stepCooldown = STEP_COOLDOWN;
      this.invulnerable = max(this.invulnerable, .185);
      this.velocity.x = this.velocity.z = 0;
      this.set("step", .255);
      this.cue("step");
    } else if (action === "guard") {
      this.yaw = angle;
      this.set("guard", .19);
      this.parrying = this.parryCooldown <= 0;
      this.parryCooldown = .47;
    } else {
      this.yaw = angle;
      this.swing(this.counter > 0 ? "counter" : this.follow > 0 ? "return" : "cut");
    }
  }
  private swing(kind: Cut) {
    this.struck.clear();
    this.rushed = false;
    this.follow = this.counter = 0;
    this.set(kind, CUTS[kind].duration);
    this.cue(kind);
  }

  advance(dt: number) {
    this.remainder += dt;
    while (this.remainder + 1e-9 >= STEP) {
      this.remainder -= STEP;
      if (this.freeze > 0) {
        this.freeze -= STEP;
        continue;
      }
      this.time += STEP;
      if (this.result) {
        // Finish the killing stroke without enabling further input or damage.
        this.elapsed += STEP;
        if (this.elapsed >= this.stateLength) this.set("ready", 0);
        continue;
      }
      this.player();
      for (const f of this.foes) this.enemy(f);
      this.projectiles();
      this.separate();
      if (this.hp <= 0) this.result = "lost";
      else if (this.foes.every(f => f.hp <= 0)) this.result = "won";
      if (this.result) {
        this.clearInput();
        this.velocity.x = this.velocity.z = this.follow = this.counter = 0;
      }
    }
  }

  private player() {
    this.elapsed += STEP;
    for (const key of ["invulnerable", "counter", "follow", "stepCooldown", "parryCooldown"] as const)
      this[key] = max(0, this[key] - STEP);
    if (this.charging && this.charge < CHARGE) {
      this.charge = min(CHARGE, this.charge + STEP);
      if (this.charge >= CHARGE) this.cue("charged");
    }
    if (this.state !== "ready" && this.elapsed >= this.stateLength && !(this.state === "guard" && this.guarding)) {
      if (this.state === "cut" && this.glint) this.cue("spark");
      const blocking = this.state === "recoil" && this.guarding;
      this.set("ready", 0);
      const queued = this.pending;
      this.pending = undefined;
      if (queued) this.start(queued.action, queued.yaw, queued.held);
      else if (blocking) {
        this.set("guard", .19);
        this.parrying = false;
      }
    }
    const { x, z } = this.direction;
    const moving = x !== 0 || z !== 0;
    const c = this.cut;
    // Brake the incoming stride during wind-up. The planted part of the
    // swing is carried by its own advance, then steering comes back in.
    const recover = c ? smooth((this.elapsed - c.wind - c.sweep) / (c.duration - c.wind - c.sweep)) : 0;
    const speed = (c ? 3.6 * recover : this.state === "guard" ? 2.25 : this.state !== "ready" ? 0 :
      this.charge > 0 ? 2.8 : 5.1) / max(1, hypot(x, z));
    steer(this.velocity, x * speed, z * speed, STEP);
    this.x += this.velocity.x * STEP;
    this.z += this.velocity.z * STEP;
    if (this.state === "ready" && moving && !this.charge)
      this.yaw += turn(atan2(x, z) - this.yaw) * .24;
    if (this.state === "step") move(this, this.dashYaw, 2.15 * (1 - this.progress) * 2 * STEP / this.stateLength);
    if (this.state === "hurt" || this.state === "recoil") move(this, this.pushYaw, 6 * (1 - this.progress) * STEP);
    if (c && this.sweep > 0 && this.elapsed - STEP < c.wind + c.sweep) {
      const previous = unit((this.elapsed - STEP - c.wind) / c.sweep);
      const delta = this.sweep - (.55 * previous + .45 * smooth(previous));
      move(this, this.yaw, c.advance * delta);
      const blade = this.yaw + edge(c, this.sweep);
      for (const f of this.foes) {
        if (!f.hp || this.struck.has(f)) continue;
        const d = dist(this, f);
        if (d > c.reach + f.radius || abs(turn(aim(this, f) - blade)) > .14 + Math.asin(min(1, f.radius / max(.01, d)))) continue;
        this.struck.add(f);
        const defended = ((f.blocking && c.damage < 3) || (f.armored && c.damage === 1)) &&
          abs(turn(aim(f, this) - f.yaw)) < 1.3;
        if (defended) {
          this.cue("armor", f);
          this.freeze = .021;
          continue;
        }
        this.hit(f, c.damage, aim(this, f));
        if (this.state === "cut" && !this.rushed) this.follow = CUTS.cut.duration - this.elapsed + .165;
      }
    }
    if (c && this.sweep === 1 && this.guarding) {
      this.pending = undefined;
      this.start("guard");
    }
    confine(this, RADIUS - .33);
  }

  private hit(f: Fighter, damage: number, yaw: number) {
    f.hp = max(0, f.hp - damage);
    f.flash = .13;
    f.pushYaw = yaw;
    f.push = !f.hp ? 10 : damage === 1 ? 3.1 : 7;
    this.cue(f.hp ? "hit" : "finish", f);
    this.freeze = max(this.freeze, damage > 1 || !f.hp ? 4 * STEP : 2 * STEP);
    if (!f.hp) f.set("gone");
    else if ((f.phase === "tell" || f.phase === "attack") && (damage >= 3 || f.spec.trait !== "heavy")) {
      f.set("stun");
    }
  }

  /** Returns the disposition of a projectile, if there was one. */
  private incoming(p: Point, f?: Fighter, unblockable = false) {
    if (this.invulnerable > 0 || this.hp <= 0) return "miss";
    const angle = aim(this, p);
    if (!unblockable && this.state === "guard" && abs(turn(angle - this.yaw)) < 1.45) {
      if (this.readyParry) {
        this.cue("parry");
        this.freeze = .048;
        this.counter = .85;
        this.invulnerable = .22;
        if (f) f.set("stun");
        this.set("ready", 0);
        return "reflect";
      }
      this.cue("block");
      this.set("recoil", .22);
      this.invulnerable = .28;
    } else {
      this.hp--;
      this.cue("wound");
      this.set("hurt", .25);
      this.invulnerable = .85;
      this.freeze = .042;
    }
    this.pushYaw = angle + PI;
    this.counter = this.follow = this.charge = 0;
    this.charging = false;
    this.pending = undefined;
    return "absorb";
  }

  private enemy(f: Fighter) {
    f.time += STEP;
    f.wait -= STEP;
    f.flash = max(0, f.flash - STEP);
    f.speed = 0;
    move(f, f.pushYaw, f.push * STEP);
    f.push *= .92;
    if (!f.hp) return;
    const a = f.attack;
    const d = dist(f, this);
    if (f.phase === "seek") {
      f.yaw += turn(aim(f, this) - f.yaw) * .16;
      if (d <= a.range && f.wait <= 0) {
        f.set("tell");
        f.yaw = aim(f, this);
        f.spent = false;
        return;
      }
      const flank = f.spec.trait === "flank" ? .65 : .22;
      const angle = f.ranged && d < 3.6 ? 2.58 : d < a.range ? 1.54 : flank;
      f.speed = f.spec.speed;
      move(f, f.yaw + angle * f.side, STEP * f.speed);
    } else if (f.phase === "tell") {
      if (f.time >= a.tell) {
        f.set("attack");
        if (f.ranged) {
          for (const offset of f.move === "fan" ? [-.42, 0, .42] : [0]) {
            this.shots.push({ x: f.x, z: f.z, yaw: f.yaw + offset, reflected: false });
          }
          this.cue("shoot", f);
        } else if (f.move === "slam") this.cue("slam", f);
      }
    } else if (f.phase === "attack") {
      move(f, f.yaw, a.travel * STEP / a.active);
      const slam = f.move === "slam";
      if (!f.spent && !f.ranged && (slam ? d < a.range : d < f.radius + .7 && abs(turn(aim(f, this) - f.yaw)) < 1.62)) {
        f.spent = true;
        this.incoming(f, f, slam);
      }
      if (f.time >= a.active) f.set("rest");
    } else if (f.time >= (f.phase === "stun" ? .66 : a.rest)) {
      f.index++;
      f.side *= -1;
      f.wait = .24;
      f.set("seek");
    }
  }

  private projectiles() {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      move(s, s.yaw, STEP * (s.reflected ? 10 : 5.5));
      let gone = hypot(s.x, s.z) > RADIUS + .3;
      if (s.reflected) {
        const target = this.foes.find(f => f.hp && dist(f, s) < f.radius + .21);
        if (target) {
          this.hit(target, 3, s.yaw);
          gone = true;
        }
      } else if (dist(this, s) < .55) {
        const response = this.incoming(s);
        if (response === "reflect") {
          s.yaw += PI;
          s.reflected = true;
        } else gone = true;
      }
      if (gone) this.shots.splice(i, 1);
    }
  }

  private separate() {
    for (let i = 0; i < this.foes.length; i++) {
      const f = this.foes[i];
      if (!f.hp) continue;
      for (const other of this.foes.slice(i + 1)) {
        if (!other.hp) continue;
        const amount = (f.radius + other.radius - dist(f, other)) / 2;
        if (amount > 0) {
          const yaw = aim(other, f);
          move(f, yaw, amount);
          move(other, yaw, -amount);
        }
      }
      if (this.state !== "step") {
        const overlap = f.radius + .32 - dist(f, this);
        if (overlap > 0) {
          const yaw = aim(f, this);
          const weight = f.phase === "attack" ? .84 : .28;
          move(this, yaw, overlap * weight);
          move(f, yaw, -overlap * (1 - weight));
        }
      }
      confine(f, RADIUS - f.radius);
    }
    confine(this, RADIUS - .33);
  }
}
