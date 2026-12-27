import * as THREE from "three";
import { clock } from "../life/clock.ts";
import { schedule, type Stop } from "../life/schedule.ts";
import { BUILDINGS } from "../content/index.ts";
import { doors, outdoors, PATHS, scenery, SITES } from "./layout.ts";
import { distance, WalkGrid, type Point, type Solid } from "./navigation.ts";
import type { Room } from "./interiors.ts";

interface Walker {
  id: string;
  obj: THREE.Object3D;
  goal: Stop;
  room: string | null;
  route: Point[] | null;
  wait: number;
  amble: number;
  speed: number;
  ambling: boolean;
  detour: boolean;
  turn: number;
}

const names: Record<string, string> = {
  ...Object.fromEntries(BUILDINGS.map(b => [b.id, b.name.replace(/^The /, "the ")])),
  lane: "the village path", pond: "the pond", square: "Market Square",
};

const bounds = { min: { x: -45, z: -45 }, max: { x: 45, z: 45 } };
export function villageGrid(solids: Solid[]) {
  return new WalkGrid(bounds, .4, [...solids, ...scenery], PATHS);
}

/** Only the occupied room needs a simulation. Outside, the trip always starts
 * or ends at its doorstep, even if no-one has loaded the GLB yet. */
export class Villagers {
  private walkers = new Map<string, Walker>();
  private grid?: WalkGrid;
  private room?: Room;
  private finished = new Set<string>();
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

  private refresh(arrived?: Set<string>) {
    const key = Math.floor(clock.timeOfDay * 1440) + "/" + clock.day + "/" + clock.raining;
    if (this.last === key) return;
    this.last = key;
    this.plan = schedule(clock.timeOfDay, clock.day, clock.raining, this.finished, arrived ?? new Set(this.plan.keys()));
    for (const [id, w] of this.walkers) {
      const goal = this.plan.get(id);
      if (goal && (goal.place !== w.goal.place || goal.spot !== w.goal.spot)) {
        w.goal = goal;
        w.route = null;
        w.ambling = false;
        w.wait = 0;
      }
    }
  }

  add(id: string, obj: THREE.Object3D) {
    const goal = this.plan.get(id);
    if (!goal) return;
    const w: Walker = {
      id, obj, goal, room: goal.inside ? goal.place : null, route: null, wait: 0, amble: 0, speed: 0,
      ambling: false, detour: false, turn: BUILDINGS.findIndex(b => b.id === id) * 3.7,
    };
    this.walkers.set(id, w);
    this.place(w);
    if (!w.room) w.amble = 2 + w.turn % 5;
  }

  switchRoom(room?: Room) {
    this.room = room;
    for (const w of this.walkers.values()) {
      if (w.room) this.place(w);
      else w.obj.visible = !room;
    }
  }

  private place(w: Walker, arrival?: Point) {
    const { obj, room, goal } = w;
    obj.visible = room === (this.room?.id ?? null);
    w.route = null;
    w.detour = w.ambling = false;
    w.wait = 0;
    w.speed = 0;
    if (room && !obj.visible) {
      obj.removeFromParent();
      return;
    }
    const floor = room ? this.room! : undefined;
    (floor?.scene ?? this.scene).add(obj);
    const target = arrival ?? this.destination(w);
    const p = arrival ? target : this.floor(w).near(target) ?? target;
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
    w.route = [];
    w.amble = 9 + w.turn % 9;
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

  private occupied(w: Walker, room: string | null, p: Point, player: Point) {
    if (room === (this.room?.id ?? null) && distance(player,p) < .78) return player;
    for (const other of this.walkers.values()) {
      if (other !== w && other.room === room && other.obj.parent && distance(other.obj.position,p) < .77)
        return other.obj.position;
    }
  }

  update(dt: number, player: Point, talking: string | null) {
    this.refresh();
    // Spread route searches after a downpour across successive frames.
    let searched = false;
    for (const w of this.walkers.values()) {
      w.speed = 0;
      if (talking === "v:" + w.id || (w.wait > 0 && (w.wait -= dt) > 0)) continue;
      const { goal, room, obj } = w;
      const leaving = room && (!goal.inside || goal.place !== room);
      if (room && room !== this.room?.id) {
        if (leaving) this.exit(w,room,player);
        continue;
      }
      const from = obj.position;
      if (!w.route) {
        if (searched) continue;
        searched = true;
        w.ambling = false;
        const grid = this.floor(w);
        w.route = grid.route(from, this.destination(w));
        w.detour = !w.route;
        if (!w.route) {
          // A prop may have cut off this stop. Take a few safe steps locally
          // before trying again. Never skip across the obstruction.
          w.turn += 2.4;
          w.route = grid.route(from, { x: from.x + 1.5*Math.cos(w.turn), z: from.z + 1.5*Math.sin(w.turn) });
          w.wait = 2;
          continue;
        }
      }
      if (!w.route.length) {
        if (goal.spot === "spot_bed" || (room && (clock.timeOfDay < .20 || clock.timeOfDay > .92))) continue;
        if ((w.amble -= dt) > 0 || searched) continue;
        searched = true;
        const grid = this.floor(w), base = this.destination(w);
        const angle = (w.turn += 2.4), r = room ? 1.25 : 2.4;
        const point = distance(from,base) > .55 ? base :
          grid.near({ x: base.x + r*Math.cos(angle), z: base.z + r*Math.sin(angle) });
        w.amble = 6;
        if (!point || this.occupied(w,room,point,player)) continue;
        const door = room ? this.room!.exit.pos : doors[goal.place];
        if (door && distance(point,door) < 1.1) continue;
        const route = grid.route(from,point);
        if (!route || route.length > 8) continue;
        w.ambling = true;
        w.route = route;
      }
      const next = w.route[0], d = distance(from,next);
      // Cross the threshold as soon as the walker reaches it. Trying to
      // occupy the exact same point can strand a pair shoulder to shoulder.
      if (!w.detour && distance(from, w.route[w.route.length - 1]) < .62) {
        if (leaving) {
          this.exit(w,room,player);
          continue;
        }
        if (!room && goal.inside) {
          const door = goal.place === this.room?.id ? this.room.exit.pos : undefined;
          if (!door || !this.occupied(w, goal.place, door, player)) {
            w.room = goal.place;
            this.place(w, door);
          }
          continue;
        }
      }
      const step = Math.min(d, dt * (room ? 1.08 : 1.38));
      if (d > .001) {
        const dx = next.x-from.x, dz = next.z-from.z;
        obj.userData.rot = Math.atan2(dx,dz);
        const p = { x: from.x + dx*step/d, z: from.z + dz*step/d };
        const block = this.occupied(w,room,p,player);
        if (block && distance(block,p) <= distance(block,from)) {
          if (searched) continue;
          searched = true;
          const end = w.route[w.route.length-1];
          const around = distance(end,block) > .83 && this.floor(w).route(from,end,[block]);
          if (around) w.route = around;
          else if (w.ambling) this.rest(w);
          w.wait = .25 + (obj.id%7)*.06;
          continue;
        }
        from.set(p.x,0,p.z);
        w.speed = step/dt;
      }
      if (d > step || w.route.length > 1) {
        if (d <= step) w.route.shift();
        continue;
      }
      if (w.detour) w.route = null;
      else this.rest(w);
    }
  }

  private exit(w: Walker, room: string, player: Point) {
    const door = this.streets.near(doors[room]) ?? doors[room];
    if (this.occupied(w, null, door, player)) return;
    w.room = null;
    this.place(w, door);
    w.obj.rotation.y = w.obj.userData.heading.x = w.obj.userData.rot = 0;
  }
}
