import { steer } from "../game/rig.ts";
import { MOVES, type Creature, type Move, type Trial } from "./roster.ts";

const { sin, cos, atan2, hypot, abs, max, min, PI } = Math;
const TAU = 2 * PI;
export const STEP = 1 / 120;
export const RADIUS = 5.55;
export const HEARTS = 5;
export const CHARGE = .68;
export const STEP_COOLDOWN = .72;
export const DODGE = { duration: .35, distance: 2.08, evade: .185 };
export const BLOCK_PUSH = .115;
const PARRY_WINDOW = .15;
const PARRY_PAUSE = 6 * STEP;
const highGuard = { angle: 1.08, lift: .81, reach: 0, guard: 1 };

// Use differences of the same curve for root motion and foot placement.
// The first few frames load the pushing leg. Leave time to catch the landing.
export const dodgeTravel = (u: number) => DODGE.distance * smooth((u - .032) / .77);
export const CUTS = {
  cut:     { wind: .075, sweep: .175, duration: .408, arc: 2.75, reach: 1.40, damage: 1, advance: .18 },
  return:  { wind: .075, sweep: .183, duration: .458, arc: -2.9, reach: 1.44, damage: 2, advance: .22 },
  counter: { wind: .083, sweep: .175, duration: .45,  arc: 3.18, reach: 1.46, damage: 3, advance: .29 },
  spin:    { wind: .067, sweep: .325, duration: .60,  arc: TAU,  reach: 1.53, damage: 2, advance: 0 },
};
type Cut = keyof typeof CUTS;
const reverseCuts = {
  cut: { ...CUTS.cut, arc: -CUTS.cut.arc },
  return: { ...CUTS.return, arc: -CUTS.return.arc },
  counter: { ...CUTS.counter, arc: -CUTS.counter.arc },
};
export type Action = "slash" | "guard" | "step";
type State = "ready" | "guard" | "parry" | "step" | "hurt" | "recoil" | Cut;
interface Point { x: number; z: number }
type Signal = Cut | "hit" | "finish" | "wound" | "guard" | "parry" | "block" | "step" | "spark" | "charged" | "armor" | "shoot" | "slam" | "bite" | "pounce" | "lance";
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
const ready = { angle: -.58, lift: .49, reach: 0, guard: 0 };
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
  private counterTarget?: Fighter;
  private counterYaw = 0;
  follow = 0;
  charge = 0;
  guarding = false;
  private parrying = false;
  private charging = false;
  private recharge = false;
  private rushed = false;
  private dashYaw = 0;
  private heldYaw?: number;
  private guardDuringCut = false;
  private pushYaw = 0;
  private pending?: { action: Action; yaw?: number; held: boolean };
  private struck = new Set<Fighter>();
  private stateLength = 0;
  private elapsed = 0;
  private entry = ready;
  private settleDelay = 0;
  private settleFeet?: { rear: number; advance: number; weight: number };
  private pivotOnEntry = 0;
  private deflectOnEntry = 0;
  private braceOnEntry = 0;
  private coilOnEntry = 0;
  private turnOnEntry = 0;
  state: State = "ready";
  velocity = { x: 0, z: 0 };
  carryPace = 0;
  direction = { x: 0, z: 0 };
  constructor(trial: Trial) {
    this.foes = trial.foes.map((f, i, all) => new Fighter(f, (i - (all.length - 1) * .5) * 3.1));
  }
  get cut() {
    if (!this.isCut(this.state)) return null;
    if (this.state === "spin") return CUTS.spin;
    // Start on the side where the last stroke or guard left the sword.
    // Both the visible edge and the swept hit test use this direction.
    const cut = CUTS[this.state];
    return (this.entry.angle > .15) === (cut.arc > 0) ? reverseCuts[this.state] : cut;
  }
  private isCut(s: State): s is Cut { return s in CUTS; }
  get progress() { return this.stateLength ? unit(this.elapsed / this.stateLength) : 0; }
  get stepAngle() { return this.dashYaw - this.yaw; }
  get pushAngle() { return this.pushYaw - this.yaw; }
  get watchYaw() {
    if (this.cut || this.state === "guard" && this.heldYaw !== undefined) return this.yaw;
    return this.face("guard");
  }
  get coil() {
    if (this.state === "spin") return 1 - smooth(this.progress / .32);
    const still = 1 - smooth(hypot(this.velocity.x, this.velocity.z) / 2.8);
    const gather = this.state === "ready" ? still * smooth((this.charge - .44) / .215) : 0;
    return max(gather, this.coilOnEntry * (1 - smooth(this.elapsed / .14)));
  }
  get pivot() {
    if (this.state === "spin") {
      const gather = this.pivotOnEntry + (1 - this.pivotOnEntry) * smooth(this.elapsed / .074);
      return gather * smooth((1 - this.progress) / .23);
    }
    return max(this.coil, this.pivotOnEntry * (1 - smooth(this.elapsed / .128)));
  }
  get spinAngle() {
    // The body starts turning before the edge comes through and keeps
    // turning after the blade has cleared, braking on the landing foot.
    return this.state === "spin" ? TAU * smooth(this.elapsed / .445)
      : this.turnOnEntry * (1 - smooth(this.elapsed / .16));
  }
  get brace() {
    return this.state === "recoil" ? smooth(this.progress / .32) * smooth((1 - this.progress) / .68)
      : this.braceOnEntry * (1 - smooth(this.elapsed / .08));
  }
  get deflect() {
    return this.state === "parry" ? smooth(this.progress / .48) * smooth((1 - this.progress) / .52)
      : this.deflectOnEntry * (1 - smooth(this.elapsed / .085));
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
      const spin = this.state === "spin";
      const angle = edge(c, u) - (spin ? this.spinAngle : 0);
      // Let the point dip as the backhand unwinds from a raised guard.
      const lift = spin ? .31 - .32 * u - .115 * sin(PI * u)
        : c.arc < 0 ? .075 + .19 * u - .07 * sin(PI * u) : .24 - .34 * u;
      const key = { angle, lift, reach: 1, guard: 0 };
      if (this.elapsed < c.wind) {
        const wind = this.elapsed / c.wind;
        return between(this.entry, key, .43 * wind + .57 * smooth(wind));
      }
      const recovery = unit((this.elapsed - c.wind - c.sweep) / (c.duration - c.wind - c.sweep));
      const back = smooth(recovery);
      const pose = between(key, { angle: angle * .8, lift: .32, reach: .43, guard: 0 }, back);
      // The hand brakes first. The point finishes its arc, then comes up
      // on the same side for a return. Only the active edge deals damage.
      if (!spin) {
        const follow = 6.75 * recovery * (1 - recovery) ** 2;
        pose.angle += Math.sign(c.arc) * .11 * follow;
        pose.lift -= .062 * follow;
      }
      return pose;
    }
    if (this.state === "recoil") {
      const catchBlade = between(this.entry, highGuard, smooth(this.progress / .19));
      return between(catchBlade, { angle: 1.34, lift: .59, reach: 0, guard: 1 }, this.brace);
    }
    if (this.state === "parry") {
      // When the button lands on the very last tick, finish raising the
      // blade during hit-stop before sweeping the attack to the side.
      const meet = between(this.entry, highGuard, smooth((PARRY_PAUSE - this.freeze) / (4 * STEP)));
      // Beat the blade out to the sword side. Leave the point out there
      // for a counter, or return across the body if guard is still held.
      const clear = { angle: -.91, lift: .54, reach: .55, guard: .38 };
      const beat = between(meet, clear, smooth(this.progress / .48));
      return between(beat, { angle: -.65, lift: .7, reach: .19, guard: .26 }, smooth((this.progress - .48) / .52));
    }
    if (this.state === "step") {
      const tuck = { angle: -.42, lift: .67, reach: 0, guard: .42 };
      return between(between(this.entry, tuck, smooth(this.progress / .33)), ready, smooth((this.progress - .62) / .38));
    }
    const block = this.state === "guard";
    // Carry the point higher while watching a threat. Lower it alongside
    // the stride on the approach. Keep the smaller movement of a held
    // guard on the same clock as hit-stop and the rest of the body.
    const travel = this.carryPace;
    const breathe = sin(2.68 * this.time - .54);
    const drift = sin(1.79 * this.time + .55);
    const target = block ? {
      ...highGuard, angle: highGuard.angle + .06 * drift, lift: highGuard.lift + .046 * breathe,
    } : {
      ...ready, angle: ready.angle - .57 * this.charge / CHARGE - .28 * travel + .084 * drift,
      lift: ready.lift + .076 * breathe - .49 * travel - .18 * this.coil,
    };
    const t = smooth((this.elapsed - this.settleDelay) / (block ? .112 : .215));
    const pose = between(this.entry, target, t);
    if (block) {
      pose.guard = this.entry.guard + (1 - this.entry.guard) * smooth(this.elapsed / .078);
      // Coming out of the spin, let the elbow fold and the hand cross
      // first. Lifting the blade too soon rolls the grip over the cuff.
      const low = this.entry.reach * smooth(-this.entry.angle);
      pose.angle += low * (target.angle - this.entry.angle) * .68 * t * (1 - t);
      pose.lift += .09 * (1 - low) * sin(PI * t) - low * (target.lift - this.entry.lift) * t * (1 - t);
    }
    // Recover through a high guard so the unarmed part of the arc reads as recovery.
    if (!block && this.entry.angle > .6) pose.lift += .68 * sin(PI * t);
    return pose;
  }
  get readyParry() { return this.parrying && this.state === "guard" && this.elapsed < PARRY_WINDOW; }
  get glint() { return this.follow > 0 && this.follow <= .265 && !this.charging; }
  private cue(kind: Signal, p: Point = this) {
    this.cues.push({ kind, x: p.x, z: p.z });
  }
  private face(action: Action, yaw?: number) {
    if (yaw !== undefined) return yaw;
    if (action === "slash" && this.counter > 0)
      return this.counterTarget?.hp ? aim(this, this.counterTarget) : this.counterYaw;
    const d = this.direction;
    // Keyboard guard tracks danger while the movement keys control strafing.
    // Only lock onto a projectile if its forward path crosses the player.
    if (action === "guard") {
      let incoming: Shot | undefined, nearest = 3;
      for (const s of this.shots) {
        if (s.reflected) continue;
        const x = this.x - s.x, z = this.z - s.z;
        const travel = x * sin(s.yaw) + z * cos(s.yaw);
        if (travel > 0 && travel < nearest && abs(x * cos(s.yaw) - z * sin(s.yaw)) < .55) {
          incoming = s;
          nearest = travel;
        }
      }
      if (incoming) return aim(this, incoming);
    } else if (d.x || d.z) return atan2(d.x, d.z);
    const enemies = this.foes.filter(f => f.hp).sort((a, b) => dist(a, this) - dist(b, this));
    const imminent = action === "guard" && enemies.find(f => !f.ranged && f.move !== "slam" &&
      !f.spent && (f.phase === "attack" || f.phase === "tell"));
    const target = imminent || enemies[0];
    return target ? aim(this, target) : this.yaw;
  }
  private set(state: State, duration: number) {
    // A guard can start before the pivot foot has stepped back out, and
    // getting hurt can interrupt a turn halfway through.
    this.pivotOnEntry = this.pivot;
    // A counter can begin while the sword arm is still beating away a blow.
    this.deflectOnEntry = this.deflect;
    this.braceOnEntry = this.brace;
    this.coilOnEntry = this.coil;
    this.turnOnEntry = turn(this.spinAngle);
    this.settleFeet = this.cut?.advance && this.sweep === 1 && this.footwork.weight > 0 ? this.footwork : undefined;
    this.entry = this.swordPose;
    this.settleDelay = state === "ready" && this.glint ? this.follow : 0;
    this.state = state;
    this.stateLength = duration;
    this.elapsed = 0;
  }
  /** Both buffering and playback must use the first legal cancel tick. */
  private unlock(action: Action) {
    if (this.state === "guard" && action !== "guard") return .1;
    if (this.state === "recoil" && action !== "guard") return .15;
    if (this.cut && action !== "slash") return this.cut.wind + this.cut.sweep;
    return this.stateLength;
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
    if (action === "guard") {
      this.guarding = true;
      this.heldYaw = yaw;
      this.guardDuringCut = !!this.cut;
    }
    if (action === "step") {
      if (this.stepCooldown > .15 + 1e-9) return;
      // Preserve the requested direction even if the movement key is
      // released before a buffered dodge gets its first legal frame.
      const { x, z } = this.direction;
      yaw ??= x || z ? atan2(x, z) : this.yaw + PI;
      if (this.stepCooldown > 0) {
        if (!this.pending && this.unlock(action) - this.elapsed <= .2) this.pending = { action, yaw, held: true };
        return;
      }
    }
    const defend = action !== "slash" && this.cut && (this.sweep === 1 || (action === "step" && !this.sweep));
    const leaveGuard = action !== "guard" && (this.state === "parry" ||
      ((this.state === "guard" || this.state === "recoil") && this.elapsed >= this.unlock(action)));
    if (this.state === "ready" || defend || leaveGuard) {
      this.pending = undefined;
      this.start(action, yaw);
    } else if (!this.pending && !(this.state === "guard" && action === "guard")) {
      if (this.unlock(action) - this.elapsed <= (action === "slash" ? .1 : .2)) this.pending = { action, yaw, held: true };
    }
  }
  release(action: Action) {
    if (this.pending?.action === action) this.pending.held = false;
    if (action === "guard") this.guarding = this.guardDuringCut = false;
    if (action === "slash") {
      this.recharge = false;
      if (!this.result && this.charging && this.charge >= CHARGE && this.state === "ready") this.swing("spin");
      else if (this.charging && this.state === "ready") this.set("ready", 0);
      this.charging = false;
      this.charge = 0;
    }
  }
  clearInput() {
    this.direction.x = this.direction.z = 0;
    this.guarding = this.guardDuringCut = this.charging = this.recharge = false;
    this.charge = 0;
    this.pending = undefined;
  }
  private start(action: Action, yaw?: number, held = true) {
    if (action === "step" && this.stepCooldown > 0) return;
    const angle = this.face(action, yaw);
    this.recharge = action === "step" && this.charging;
    this.charging = held && action === "slash";
    if (action === "step") {
      this.dashYaw = angle;
      this.stepCooldown = STEP_COOLDOWN;
      this.invulnerable = max(this.invulnerable, DODGE.evade);
      this.set("step", DODGE.duration);
      this.cue("step");
    } else if (action === "guard") {
      this.guardDuringCut = false;
      this.yaw = angle;
      this.set("guard", .19);
      this.cue("guard");
      this.parrying = this.parryCooldown <= 0;
      this.parryCooldown = .47;
    } else {
      this.yaw = angle;
      this.swing(this.counter > 0 ? "counter" : this.follow > 0 ? "return" : "cut");
    }
    this.charge = 0;
  }
  private swing(kind: Cut) {
    this.struck.clear();
    this.rushed = false;
    this.follow = this.counter = 0;
    this.set(kind, CUTS[kind].duration);
    this.cue(kind);
  }

  private resumeGuard() {
    // Resume an existing hold without manufacturing another parry input.
    this.yaw = this.heldYaw ?? this.yaw;
    this.set("guard", 0);
    this.charging = this.recharge = this.parrying = this.guardDuringCut = false;
    this.charge = 0;
  }

  advance(dt: number) {
    this.remainder += dt;
    while (this.remainder + 1e-9 >= STEP) {
      this.remainder -= STEP;
      if (this.freeze > 1e-9) {
        this.freeze -= STEP;
        continue;
      }
      this.time += STEP;
      if (this.result) {
        // Finish the killing stroke without enabling further input or damage.
        this.elapsed += STEP;
        if (this.state !== "ready" && this.elapsed >= this.stateLength) this.set("ready", 0);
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
    const buffered = this.pending?.action === "step" && this.stepCooldown > 0 ? undefined : this.pending;
    if (buffered && !this.cut && (this.state === "ready" || this.state === "parry" || this.elapsed >= this.unlock(buffered.action))) {
      this.pending = undefined;
      this.start(buffered.action, buffered.yaw, buffered.held);
    } else if (this.state !== "ready" && this.elapsed >= this.stateLength && !(this.state === "guard" && this.guarding)) {
      if (this.state === "cut" && this.glint) this.cue("spark");
      const blocking = this.guarding && (this.state === "recoil" || this.state === "parry" ||
        this.state === "step" || this.state === "hurt");
      this.set("ready", 0);
      if (buffered) {
        this.pending = undefined;
        this.start(buffered.action, buffered.yaw, buffered.held);
      } else if (blocking) this.resumeGuard();
      else if (this.recharge) {
        this.charging = true;
        this.recharge = false;
      }
    }
    const { x, z } = this.direction;
    const moving = x !== 0 || z !== 0;
    const c = this.cut;
    // Brake the incoming stride during wind-up. The planted part of the
    // swing is carried by its own advance, then steering comes back in.
    const recover = c ? smooth((this.elapsed - c.wind - c.sweep) / (c.duration - c.wind - c.sweep)) : 0;
    const speed = (c ? 3.6 * recover : this.state === "step" ? 5.1 * smooth((this.progress - .66) / .34) :
      this.state === "guard" ? 1.62 : this.state !== "ready" ? 0 :
      this.charge > 0 ? 1.8 : 5.1) / max(1, hypot(x, z));
    steer(this.velocity, x * speed, z * speed, STEP);
    // The weight of the carried sword settles a little after the feet.
    const pace = smooth(hypot(this.velocity.x, this.velocity.z) / 4.5);
    this.carryPace += (pace - this.carryPace) * (1 - Math.exp(-STEP * 14));
    this.x += this.velocity.x * STEP;
    this.z += this.velocity.z * STEP;
    if (this.state === "ready" && moving && !this.charge)
      this.yaw += turn(atan2(x, z) - this.yaw) * .24;
    if (this.state === "guard" && this.heldYaw === undefined)
      this.yaw += max(-.052, min(.052, turn(this.face("guard") - this.yaw)));
    if (this.state === "step") {
      const prev = (this.elapsed - STEP) / this.stateLength;
      move(this, this.dashYaw, dodgeTravel(this.progress) - dodgeTravel(prev));
    }
    if (this.state === "hurt") move(this, this.pushYaw, 6 * (1 - this.progress) * STEP);
    if (this.state === "recoil") {
      const shift = smooth(this.elapsed / .08) - smooth((this.elapsed - STEP) / .08);
      move(this, this.pushYaw, BLOCK_PUSH * shift);
    }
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
        const breaksGuard = c === CUTS.spin || this.state === "counter";
        const defended = ((f.blocking && !breaksGuard) || (f.armored && c.damage === 1)) &&
          abs(turn(aim(f, this) - f.yaw)) < 1.3;
        if (defended) {
          this.cue("armor", f);
          this.freeze = .021;
          continue;
        }
        const resisted = c === CUTS.spin && f.armored && abs(turn(aim(f, this) - f.yaw)) < 1.3;
        this.hit(f, resisted ? 1 : c.damage, aim(this, f));
        if (this.state === "cut" && !this.rushed) this.follow = CUTS.cut.duration - this.elapsed + .165;
      }
    }
    if (c && this.sweep === 1 && buffered && buffered.action !== "slash") {
      this.pending = undefined;
      this.start(buffered.action, buffered.yaw, buffered.held);
    } else if (c && this.sweep === 1 && this.guarding) {
      // A held guard can cover the few ticks before a queued step is ready.
      if (this.pending?.action !== "step") this.pending = undefined;
      if (this.guardDuringCut) this.start("guard", this.heldYaw);
      else this.resumeGuard();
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
        this.freeze = PARRY_PAUSE;
        this.counter = .85;
        this.counterTarget = f;
        this.counterYaw = angle;
        this.invulnerable = .22;
        if (f) f.set("stun");
        this.set("parry", .225);
        this.pending = undefined;
        return "reflect";
      }
      this.cue("block");
      this.set("recoil", .25);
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
    this.charging = this.recharge = false;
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
        else if (f.move === "bite" || f.move === "pounce" || f.move === "lance") this.cue(f.move, f);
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
      if (this.state !== "step" || this.progress > .75) {
        const overlap = f.radius + .32 - dist(f, this);
        if (overlap > 0) {
          const yaw = aim(f, this);
          const weight = f.phase === "attack" ? .84 : .28;
          // Ease apart over several ticks when a dodge ends inside a foe.
          const landing = this.stepCooldown > STEP_COOLDOWN - DODGE.duration - .15;
          const separation = landing ? min(overlap, 5.5 * STEP) : overlap;
          move(this, yaw, separation * weight);
          move(f, yaw, -separation * (1 - weight));
        }
      }
      confine(f, RADIUS - f.radius);
    }
    confine(this, RADIUS - .33);
  }
}
