import * as THREE from "three";
import { clock } from "../life/clock.ts";
import { schedule, type Stop } from "../life/schedule.ts";
import { BUILDINGS } from "../content/index.ts";
import { doors, outdoors, SITES, villageGrid } from "./layout.ts";
import { distance, remaining, type WalkGrid, type Point, type Solid } from "./navigation.ts";
import type { Room } from "./interiors.ts";

interface Walker {
  id: string;
  obj: THREE.Object3D;
  goal: Stop;
  room: string | null;
  route: Point[] | null;
  retry: number;
  best: number;
  blocked: number;
  amble: number;
  speed: number;
  ambling: boolean;
  turn: number;
}

const names: Record<string, string> = {
  ...Object.fromEntries(BUILDINGS.map(b => [b.id, b.name.replace(/^The /, "the ")])),
  green: "the village green", lane: "the village path", pond: "the pond", square: "Market Square",
};

/** Only the occupied room needs a simulation. Outside, the trip always starts
 * or ends at its doorstep, even if no-one has loaded the GLB yet. */
export class Villagers {
  private walkers = new Map<string, Walker>();
  private grid?: WalkGrid;
  private room?: Room;
  private finished = new Set<string>();
  private welcome = new Map<string, number>();
  private last = "";
  private plan = new Map<string, Stop>();

  constructor(private scene: THREE.Scene, private solids: Solid[]) {}

  invalidate() {
    this.grid = undefined;
    for (const w of this.walkers.values()) w.route = null;
  }

  sync(finished: Set<string>, arrived: Set<string>) {
    this.finished = finished;
    this.last = "";
    this.refresh(arrived);
    for (const [id, w] of this.walkers) if (!arrived.has(id)) {
      w.obj.removeFromParent();
      this.walkers.delete(id);
    }
  }

  // A newcomer waits at the plot through their scene, then lingers briefly.
  introduce(id: string, seconds = Infinity) {
    this.welcome.set(id, seconds);
    this.last = "";
  }

  private refresh(arrived?: Set<string>) {
    const key = Math.floor(clock.timeOfDay * 1440) + "/" + clock.day + "/" + clock.raining;
    if (this.last === key) return;
    this.last = key;
    this.plan = schedule(clock.timeOfDay, clock.day, clock.raining, this.finished, arrived ?? new Set(this.plan.keys()));
    for (const id of this.welcome.keys()) {
      if (this.plan.has(id)) this.plan.set(id, { place: id, spot: "yard", inside: false });
      else this.welcome.delete(id);
    }
    for (const [id, w] of this.walkers) {
      const goal = this.plan.get(id);
      if (goal && (goal.place !== w.goal.place || goal.spot !== w.goal.spot)) {
        w.goal = goal;
        w.route = null;
        w.ambling = false;
        w.retry = w.blocked = 0;
      }
    }
  }

  add(id: string, obj: THREE.Object3D) {
    const goal = this.plan.get(id);
    if (!goal) return;
    const w: Walker = {
      id, obj, goal, room: goal.inside ? goal.place : null, route: null, retry: 0, best: Infinity, blocked: 0, amble: 0, speed: 0,
      ambling: false, turn: BUILDINGS.findIndex(b => b.id === id) * 3.7,
    };
    this.walkers.set(id, w);
    this.place(w);
    if (!w.room) w.amble = 2 + w.turn % 5;
  }

  switchRoom(room?: Room) {
    this.room = room;
    // A departing guest still needs their own patch of floor when we
    // enter between a schedule change and their turn to leave.
    const spare = new Map(room?.spots);
    spare.delete("door");
    for (const w of this.walkers.values())
      if (w.room === room?.id && w.goal.inside && w.goal.place === w.room) spare.delete(w.goal.spot);
    const free = spare.values();
    for (const w of this.walkers.values()) {
      if (!w.room) w.obj.visible = !room;
      else this.place(w, w.room === room?.id && (!w.goal.inside || w.goal.place !== w.room) ? free.next().value : undefined);
    }
  }

  private place(w: Walker, arrival?: Point) {
    const { obj, room, goal } = w;
    obj.visible = room === (this.room?.id ?? null);
    w.route = null;
    w.ambling = false;
    w.blocked = 0;
    w.speed = 0;
    if (room && !obj.visible) {
      obj.removeFromParent();
      return;
    }
    const floor = room ? this.room! : undefined;
    (floor?.scene ?? this.scene).add(obj);
    const target = arrival ?? this.destination(w);
    const p = this.floor(w).near(target) ?? target;
    obj.position.set(p.x,0,p.z);
    const settled = !arrival && (!room || (goal.inside && goal.place === room));
    obj.userData.rot = floor ? floor.facing(settled ? goal.spot : "door") : SITES[w.id].villagerRot ?? 0;
    obj.rotation.y = obj.userData.heading.x = obj.userData.rot;
    obj.userData.heading.v = 0;
    if (settled) this.rest(w);
  }

  get streets() {
    return this.grid ??= villageGrid(this.solids);
  }

  private floor(w: Walker) {
    return w.room ? this.room!.grid : this.streets;
  }

  private destination({ room, goal }: Walker): Point {
    if (room) return this.room!.spots.get(goal.inside && goal.place === room ? goal.spot : "door")!;
    return goal.inside ? doors[goal.place] : outdoors(goal.place, goal.spot);
  }

  private rest(w: Walker) {
    w.blocked = 0;
    w.route = [];
    w.amble = w.room ? 9 + w.turn % 9 : 3 + w.turn % 3;
    w.obj.userData.rot = w.room ? this.room!.facing(w.goal.spot) : SITES[w.id].villagerRot ?? 0;
  }

  location(id: string) {
    const w = this.walkers.get(id);
    if (!w) return "";
    if (w.room) return "Inside " + (w.room === "market" ? "Myriam's trading pavilion" : names[w.room]);
    const place = names[w.goal.place];
    if (w.route === null || (w.route.length && !w.ambling)) return "Walking to " + place;
    return (w.goal.spot === "yard" ? "Outside " : "At ") + place;
  }

  where() {
    return Object.fromEntries(Array.from(this.walkers, ([id, w]) => [id, {
      place: this.location(id), room: w.room, destination: w.goal.place, spot: w.goal.spot,
      moving: w.speed > 0, ...(w.obj.parent && { x: w.obj.position.x, z: w.obj.position.z }),
    }]));
  }

  speed(id: string) {
    return this.walkers.get(id)?.speed ?? 0;
  }

  private occupied(w: Walker | null, room: string | null, p: Point, player?: Point) {
    if (player && room === (this.room?.id ?? null) && distance(player,p) < .78) return player;
    for (const other of this.walkers.values()) {
      if (other !== w && other.room === room && other.obj.parent && distance(other.obj.position,p) < .77)
        return other.obj.position;
    }
  }

  // Keep the mat open for traffic. If someone camps on it, use the free
  // side of the same doorway instead. Never displace the person already there.
  landing(door: Point, room: string | null, w: Walker | null = null, player?: Point) {
    const grid = room ? this.room!.grid : this.streets;
    const centre = grid.near(door);
    if (w && centre) {
      const occupant = this.occupied(w,room,centre,player);
      if (!occupant) return centre;
      if (occupant !== player) return null;
    }
    const sign = room ? -1 : 1;
    for (const dx of [-1,1,-.7,.7,0,-1.25,1.25]) {
      const p = grid.near({ x: door.x + dx, z: door.z + sign*(Math.abs(dx) === 1 ? .15 : 1) });
      if (p && distance(p,door) >= .85 && distance(p,door) <= 1.65 && !this.occupied(w,room,p,player)) return p;
    }
    return null;
  }

  update(dt: number, player: Point, talking: string | null) {
    for (const [id, left] of this.welcome) {
      if (left > dt) this.welcome.set(id, left-dt);
      else { this.welcome.delete(id); this.last = ""; }
    }
    this.refresh();
    let searched = false;
    for (const w of this.walkers.values()) {
      w.speed = 0;
      if (talking === "v:" + w.id || this.welcome.has(w.id)) continue;
      const { goal, room, obj } = w;
      const destination = goal.inside ? goal.place : null;
      const doorway = room === destination ? null : room ?? destination;
      if (room && room !== this.room?.id) {
        if (doorway) this.cross(w,room,player,dt);
        continue;
      }
      const from = obj.position;
      if (!w.route) {
        if (searched || (w.retry -= dt) > 0) continue;
        searched = true;
        w.ambling = false;
        w.route = this.floor(w).route(from, this.destination(w));
        if (!w.route) { w.retry = 1; continue; }
      }
      if (!w.route.length) {
        if (goal.spot === "spot_bed" || (room && (clock.timeOfDay < .20 || clock.timeOfDay > .92))) continue;
        if ((w.amble -= dt) > 0 || searched) continue;
        searched = true;
        const grid = this.floor(w), base = this.destination(w);
        const angle = (w.turn += 2.4), r = room ? 1.25 : 3.8;
        const point = distance(from,base) > .55 ? base :
          grid.near({ x: base.x + r*Math.cos(angle), z: base.z + r*Math.sin(angle) });
        w.amble = room ? 6 : 1;
        if (!point || distance(from,point) < .55 || this.occupied(w,room,point,player)) continue;
        if (point !== base && (room ? distance(point,this.room!.exit.pos) < 1.25 :
          Object.values(doors).some(d => distance(d,point) < 1.25))) continue;
        const route = grid.route(from,point);
        if (!route || route.length > 8) continue;
        w.ambling = true;
        w.route = route;
      }
      const next = w.route[0], d = distance(from,next);
      // A detour only counts if it beats the remaining length before the
      // blockage. After three seconds, brush past people on the same path.
      if (d > .001 && w.blocked > 0 && w.blocked < 3) {
        w.blocked = remaining(from,w.route) < w.best - .05 ? 0 : w.blocked + dt;
      }
      const pace = room ? 1.08 : 1.38;
      const step = Math.min(d, dt * pace);
      if (d > .001) {
        const dx = next.x-from.x, dz = next.z-from.z;
        obj.userData.rot = Math.atan2(dx,dz);
        const p = { x: from.x + dx*step/d, z: from.z + dz*step/d };
        const near = this.occupied(w,room,p,player);
        const block = w.blocked < 3 && near;
        // Past them: give way again to the next person.
        if (w.blocked >= 3 && !near) w.blocked = 0;
        if (block && distance(block,p) <= distance(block,from)) {
          if (w.ambling) this.rest(w);
          else if (!w.blocked) {
            w.best = remaining(from,w.route);
            w.blocked = dt;
            const end = w.route[w.route.length-1];
            if (!searched && distance(end,block) > .86) {
              searched = true;
              const around = this.floor(w).route(from,end,[block]);
              // A long diversion would just send them back down the aisle.
              const extra = around ? Math.max(0, remaining(from,around) - w.best) : Infinity;
              if (extra < .55) {
                w.route = around!;
                w.blocked += extra / pace;
              }
            }
          }
          continue;
        }
        from.set(p.x,0,p.z);
        w.speed = step/dt;
      }
      if (d > step) continue;
      if (w.route.length > 1) w.route.shift();
      else if (doorway) this.cross(w,doorway,player,dt);
      else this.rest(w);
    }
  }

  private cross(w: Walker, id: string, player: Point, dt: number) {
    const room = w.room ? null : id;
    const door = !room ? doors[id] : this.room?.id === room ? this.room.exit.pos : undefined;
    const p = door && this.landing(door,room,w,player);
    if (p === null && (w.blocked += dt) < 3) return;
    w.room = room;
    this.place(w,p ?? door);
    if (!room) w.obj.rotation.y = w.obj.userData.heading.x = w.obj.userData.rot = 0;
  }
}
