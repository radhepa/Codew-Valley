import * as T from "three";
import { BUILDINGS } from "../../content/index.ts";
import { GAIN } from "../../friends.ts";
import { play } from "../../game/audio.ts";
import { weatherState } from "../../game/weather-state.ts";
import { distance } from "../../game/navigation.ts";
import { store } from "../../state.ts";
import type { Joint, Sculpture } from "../../combat/sculpt.ts";
import { clock } from "../clock.ts";
import type { LifeCtx, LifeSystem } from "../context.ts";
import { lifeSave, runeSolved } from "../save.ts";
import { beat, CRUMBS, cycle, MOVE, READ, swingAt, TAP, THROW } from "./clips.ts";
import { LINES } from "./lines.ts";
import { placeById, type Place, type Use } from "./places.ts";
import { PROJECTS, type Project } from "./runes.ts";
import { MODELS, openBook, PEGS } from "./sculpt.ts";

const { sin, abs, max, min, PI } = Math;
const { smoothstep, lerp } = T.MathUtils;
/** Projects the player can sit on. */
const SEATS: Record<string, string> = { "project-bench": "Sit on the bench", "project-swing": "Sit on the swing" };

const thanked = () => lifeSave("projects", () => ({ thanked: [] as string[] })).thanked;
const bill = ({ cost }: Project) => [cost.wood && `${cost.wood} wood`, cost.stone && `${cost.stone} stone`].filter(Boolean).join(", ");

function install({ world, app }: LifeCtx) {
  const residents = world.residents;
  const sites = PROJECTS.map(rune => site(rune, placeById.get(rune.id)!));

  function site(rune: Project, place: Place) {
    const pos = new T.Vector3(place.x, 0, place.z);
    let shown: Sculpture | undefined, state = "", rise = 1;
    let blocked = false;
    const open = () => app.finished(rune.requires);
    const put = (model?: Sculpture) => {
      shown?.removeFromParent();
      shown?.traverse(o => { if (o instanceof T.Mesh) o.geometry.dispose(); });
      shown = model;
      if (!model) return;
      model.name = rune.id;
      model.position.copy(pos);
      world.addProp(model);
    };
    /** Match the model on show to the save: nothing or a wreck, a marked plot, the finished thing. */
    function sync() {
      const next = runeSolved(rune.id) ? "after" : rune.repair || open() ? "before" : "none";
      if (next === state) return;
      state = next;
      put(next === "none" ? undefined : MODELS[rune.id][next as "before" | "after"]());
      if (!blocked && (next === "after" || (next === "before" && rune.repair))) {
        blocked = true;
        for (const s of place.solids) world.block(s.x, s.z, s.r);
      }
    }
    sync();

    function build() {
      store.data.wood -= rune.cost.wood;
      store.data.stone -= rune.cost.stone;
      store.changed();
      sync();
      rise = 0;
      world.fx.dust(pos, 14, 1.1);
      world.fx.sparkles(pos.clone().setY(.5), 22, 1.1);
      app.toast(`**${rune.part}** · ${rune.reward}`);
      void app.say([{ who: "Pip", text: `${rune.done} ${rune.who} will want to hear about this!` }]);
    }
    function use() {
      if (runeSolved(rune.id)) {
        if (SEATS[rune.id]) sit(place);
        else {
          void app.say([{ who: "Pip", text: rune.look }]);
          if (rune.id === "project-chimes") ring(.4);
        }
        return;
      }
      const lines = [{ who: "Pip", text: `There's a note here from ${rune.who}!` }, { who: rune.who, text: rune.greeting }];
      const later = { label: "Not now", cls: "quiet", action: () => {} };
      if (!store.canAfford(rune.cost)) {
        void app.say([...lines, { who: "Pip", text: `We'll need ${bill(rune)}. You have ${store.data.wood} wood and ${store.data.stone} stone. Let's come back with more.` }], [later]);
        return;
      }
      void app.say(lines, [{ label: `${rune.repair ? "Mend it" : "Build it"} · ${bill(rune)}`, action: () => app.openRune(rune, build) }, later]);
    }
    world.addSpot({
      id: rune.id, pos, radius: max(.5, ...place.solids.map(s => distance(s, pos) * .8 + s.r)), height: 1.9,
      label: () => runeSolved(rune.id) ? SEATS[rune.id] ?? `Look at ${place.name}` : open() ? rune.before : null,
      use,
    });
    return {
      rune, place, pos, sync, open,
      joint: (name: string) => shown?.getObjectByName(name) as Joint | undefined,
      grow(dt: number) {
        if (rise >= 1 || !shown) return;
        rise = min(1, rise + dt / .75);
        const u = rise - 1;
        shown.scale.setScalar(max(.01, 1 + 2.4 * u ** 3 + 1.4 * u ** 2));
      },
    };
  }
  const byId = new Map(sites.map(s => [s.rune.id, s]));

  // ---- the player takes a seat ----
  let seated: Use | undefined;
  function sit(place: Place) {
    const me = world.playerPos;
    const seat = place.uses.filter((_, i) => !residents.user(place.id, i))
      .sort((a, b) => distance(a.seat, me) - distance(b.seat, me))[0];
    if (!seat) {
      app.toast("Every seat is taken. Try again in a little while.");
      return;
    }
    const player = world.playerObject, from = player.position.clone(), to = new T.Vector3(seat.seat.x, 0, seat.seat.z);
    const start = player.rotation.y, turn = Math.atan2(sin(seat.rot - start), Math.cos(seat.rot - start));
    const rise = .25, gone = rise + from.distanceTo(to) / 2.6;
    let t = 0, leaving = false;
    const release = world.takeStage(seat.clip, (dt, a) => {
      t += dt;
      // Stand up on the spot, then walk back to where they came from.
      const u = leaving ? 1 - smoothstep(t, rise, gone) : smoothstep(t, 0, .6);
      const last = player.position.clone();
      player.position.lerpVectors(from, to, u);
      if (!leaving) player.rotation.y = start + turn * u;
      if (leaving && a.busy) a.stop();
      a.update(dt, leaving && dt ? last.distanceTo(player.position) / dt : 0);
      if (!leaving || t < gone) return;
      const yaw = player.rotation.y, panel = world.paused;
      release?.();
      world.paused = panel;
      player.rotation.y = yaw;
      world.face(player.position.clone().add(new T.Vector3(sin(yaw), 0, Math.cos(yaw))));
    });
    if (!release) return;
    seated = seat;
    app.toast("Press any key or tap to get up.");
    const abort = new AbortController();
    // Listen first, so the press that stands them up doesn't also open a menu.
    const up = (e: Event) => {
      if (t < .7) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      abort.abort();
      seated = undefined;
      leaving = true;
      t = 0;
      // The hold is enough on its own. A panel that opens before they are up sets this again.
      world.paused = false;
    };
    for (const type of ["keydown", "pointerdown"]) window.addEventListener(type, up, { capture: true, signal: abort.signal });
  }

  // ---- small moving parts ----
  const tubes = [0, 0, 0, 0, 0];
  function ring(vol: number) {
    const k = Math.floor(Math.random() * 5);
    tubes[k] = 1;
    play("glass", { vol: vol * .5, rate: .8 + k * .17 });
  }
  const held = [openBook(0xc94f3d), openBook(0x3d6f91)];
  const hoop = new T.Mesh(new T.TorusGeometry(.12, .02, 6, 16), new T.MeshStandardMaterial({ color: 0xf4e3b8, roughness: .8 }));
  hoop.castShadow = true;
  const thrown = new T.Vector3();
  for (const o of [...held, hoop]) {
    o.visible = false;
    world.addProp(o);
  }
  const hands = new T.Vector3();
  const inFront = (o: T.Object3D, x: number, y: number, z: number) => hands.set(x, y, z).applyAxisAngle(T.Object3D.DEFAULT_UP, o.rotation.y).add(o.position);
  const grip = new T.Vector3();
  const palm = (o: T.Object3D, name: string) => {
    const bone = o.getObjectByName(name)!;
    bone.updateWorldMatrix(true, false);
    return grip.setFromMatrixPosition(bone.matrixWorld);
  };
  /** Grow a prop into the hand and shrink it away again, wherever it was last. */
  const show = (o: T.Object3D, on: boolean, dt: number) => {
    const k = o.userData.shown = T.MathUtils.clamp((o.userData.shown ?? 0) + (on ? dt : -dt) / .3, 0, 1);
    o.visible = k > 0;
    o.scale.setScalar(max(.001, smoothstep(k, 0, 1)));
  };
  const crumbs = [0, 1].map(() => {
    const group = new T.Group();
    for (let k = 0; k < 4; k++) group.add(new T.Mesh(new T.OctahedronGeometry(.016 + .005 * (k % 2)), new T.MeshStandardMaterial({ color: 0xf6dfa4 })));
    group.visible = false;
    world.addProp(group);
    return group;
  });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let amp = 0, tapped = 0, tossed = 0, twinkle = 0;

  /** Whoever is using a place, unless they have stopped to talk. */
  const busy = (place: string, i: number) => {
    const w = residents.user(place, i);
    return w && String(world.animators.get(w.id)?.current).startsWith("project_") ? w : undefined;
  };

  world.onFrame((dt, time) => {
    beat.now = time;
    for (const s of sites) {
      s.sync();
      s.grow(dt);
    }
    if (world.indoors) return;
    const me = world.playerPos;

    const swing = byId.get("project-swing")!;
    if (runeSolved(swing.rune.id)) {
      const riding = busy(swing.rune.id, 0) || seated === swing.place.uses[0];
      amp += ((reduced.matches ? 0 : riding ? .3 : .02 + .05 * weatherState.wind) - amp) * (1 - Math.exp(-dt * .9));
      beat.swing = amp * swingAt(time);
      const hung = swing.joint("swing");
      if (hung) hung.rotation.x = beat.swing;
    }

    const table = byId.get("project-birds")!;
    for (let i = 0; i < 3; i++) {
      const bird = table.joint("bird_" + i);
      if (!bird) break;
      bird.visible = weatherState.rain < .1;
      const u = (time * .55 + i * .37) % 1, hop = u < .16 ? sin(u / .16 * PI) : 0, side = Math.floor(time * .55 + i * .37) % 2 ? 1 : -1;
      bird.position.copy(bird.rest);
      bird.position.y += .05 * hop;
      bird.rotation.y = side * (.5 + .4 * i);
      bird.rotation.x = u > .4 && u < .75 && i < 2 ? .5 * abs(sin(time * 9)) : 0;
    }
    for (let i = 0; i < 2; i++) {
      const w = busy(table.rune.id, i);
      const u = w ? cycle(CRUMBS.every, world.animators.get(w.id)?.id.length) : 0;
      const fly = (u - CRUMBS.release) / (CRUMBS.land - CRUMBS.release);
      crumbs[i].visible = !!w && fly > 0 && fly < 1;
      if (!w || !crumbs[i].visible) continue;
      const from = inFront(w.obj, -.12, .85, .42);
      crumbs[i].children.forEach((c, k) => {
        c.scale.setScalar(min(1, 6 * fly, 6 * (1 - fly)));
        c.position.set(lerp(from.x, table.pos.x + .2 * sin(k * 2.1), fly), lerp(from.y, .92, fly) + (.16 + .04 * k) * sin(PI * fly), lerp(from.z, table.pos.z + .15 * sin(k * 3.7), fly));
      });
    }

    const game = byId.get("project-draughts")!;
    for (let i = 0; i < 2; i++) {
      const piece = game.joint("move_" + i);
      if (!piece) break;
      const w = busy(game.rune.id, i), u = cycle(MOVE.every, i * MOVE.every / 2), move = piece.userData, spot = beat.pieces[i];
      // It only leaves its square under a palm. Let go in the air, it drops onto the nearer one.
      const held = w && palm(w.obj, "grip_r").distanceTo(spot) < .12;
      if (move.far || (held && u > MOVE.lift && u < MOVE.lift + .1))
        move.far = T.MathUtils.clamp((move.far || 0) + dt / (MOVE.land - MOVE.lift) * (held ? 1 : move.far < .5 ? -4 : 4), 0, 1);
      const go = smoothstep(move.far || 0, 0, 1), k = (i ? -1 : 1) * .074 * (move.there ? 1 - go : go);
      if (go === 1) [move.there, move.far] = [!move.there, 0];
      piece.position.set(k, .03 * sin(PI * go), k).add(piece.rest);
      spot.copy(game.pos).add(piece.position);
    }

    const books = byId.get("project-books")!;
    held.forEach((book, i) => {
      const w = busy(books.rune.id, i);
      if (w) {
        // It rests on the left palm, pages up. READ.palm is on the founder's frame.
        const spine = -READ.palm * .00096 * (world.animators.get(w.id)?.size ?? 1);
        book.position.copy(palm(w.obj, "grip_l")).add(inFront(w.obj, spine, .06, .01).sub(w.obj.position));
        book.rotation.set(.75, w.obj.rotation.y, 0, "YXZ");
        book.getObjectByName("page")!.rotation.y = -2.54 * smoothstep(cycle(READ.every), READ.turn, READ.turned);
      }
      show(book, !!w, dt);
    });

    const chimes = byId.get("project-chimes")!, listener = busy(chimes.rune.id, 0);
    const beatAt = listener ? cycle(TAP.every) : 0;
    if (listener && tapped < TAP.touch && beatAt >= TAP.touch) ring(.4 * (1 - smoothstep(distance(me, chimes.pos), 3, 13)));
    tapped = beatAt;
    tubes.forEach((v, k) => {
      const tube = chimes.joint("tube_" + k);
      if (!tube) return;
      tubes[k] = v * Math.exp(-dt * .7);
      const wind = .025 + .1 * weatherState.wind;
      tube.rotation.set((wind + .14 * v) * sin(time * 2.7 + k * 1.3), 0, wind * sin(time * 2.1 + k * 2.2));
    });

    const pegs = byId.get("project-rings")!, thrower = busy(pegs.rune.id, 0);
    const u = cycle(THROW.every), fly = (u - THROW.release) / (THROW.land - THROW.release);
    // The next ring grows in the hand as the last one shrinks away on its peg.
    if (u < tossed) hoop.userData.shown = 0;
    tossed = u;
    // Someone who turns up mid-throw waits for the next ring. One in the air lands without them.
    show(hoop, fly < 0 ? !!thrower : hoop.userData.shown === 1, dt);
    if (hoop.visible) {
      const [x, , z] = PEGS[Math.floor(time / THROW.every) % 3];
      if (fly < 0) {
        if (thrower) thrown.copy(palm(thrower.obj, "grip_r")).add(inFront(thrower.obj, -.06, 0, .1).sub(thrower.obj.position));
        hoop.position.copy(thrown);
      } else {
        const v = min(1, fly), drop = smoothstep(u, THROW.land, THROW.land + .22);
        hoop.position.set(lerp(thrown.x, pegs.pos.x + x / 1000, v), lerp(thrown.y, .52, v) + .55 * sin(PI * v) - .43 * drop, lerp(thrown.z, pegs.pos.z + z / 1000, v));
      }
      hoop.scale.multiplyScalar(max(.001, 1 - smoothstep(u, THROW.every - .25, THROW.every)));
      hoop.rotation.set(PI / 2 + (fly > 0 && fly < 1 ? .35 * sin(u * 30) : 0), 0, 0);
    }

    // a glint over anything that can be started
    if (time > twinkle) {
      twinkle = time + 1.7;
      for (const s of sites) if (!runeSolved(s.rune.id) && s.open() && distance(me, s.pos) < 14)
        world.fx.sparkles(s.pos.clone().setY(.55), 2, .45);
    }
  });

  // ---- talk ----
  const said = new Map<string, string>();
  for (const b of BUILDINGS) if (b.villager) app.onTalk(b.id, () => {
    const who = b.villager!.name, due = PROJECTS.find(p => p.giver === b.villager!.model && runeSolved(p.id) && !thanked().includes(p.id));
    if (due) {
      thanked().push(due.id);
      store.changed();
      void app.say([{ who, text: due.finished }]).then(() => app.befriend(due.giver, GAIN.part));
      return true;
    }
    const project = residents.at(b.id), line = project && LINES[project]?.[b.id];
    if (!line || said.get(b.id) === project + "/" + clock.day) return false;
    said.set(b.id, project + "/" + clock.day);
    void app.say([{ who, text: line }]);
    return true;
  });
}

export const TOWN_PROJECTS: LifeSystem = { id: "projects", install };
