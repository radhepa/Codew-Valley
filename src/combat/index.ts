import * as T from "three";
import { registerClip } from "../game/anim.ts";
import { reserveArea } from "../game/world.ts";
import { sfx } from "../game/audio.ts";
import type { LifeSystem } from "../life/context.ts";
import { lifeSave } from "../life/save.ts";
import { store } from "../state.ts";
import { el } from "../ui/md.ts";
import { CENTRE, yard } from "./yard.ts";
import { icon } from "../ui/icons.ts";
import { hint as either } from "../ui/touch.ts";
import { itemSprite } from "../ui/sprites.ts";
import { TRIALS } from "./roster.ts";
import { CHARGE, Duel, HEARTS, STEP_COOLDOWN, type Action } from "./duel.ts";
import { stance } from "./blade.ts";
import { DuelView } from "./view.ts";
import "./trials.css";

reserveArea({ x: CENTRE.x, z: CENTRE.z, hw: 6.45, hd: 6.6 });

const sword = itemSprite("ui_sword", "trial-sword");

const record = () => lifeSave("sword", () => ({ marks: [] as number[] }));
const controls = `<div class="blade-keys on-keys"><span><kbd>WASD</kbd> Move</span>
  <span><kbd>J</kbd> Cut · hold to spin</span><span><kbd>K</kbd> Block · time to parry</span><span><kbd>Space</kbd> Dodge</span></div>
  <div class="blade-keys on-touch"><span>Left thumb moves</span><span>Hold Cut to spin</span><span>Time Block to parry</span></div>`;
const pad = `<div class="blade-pad on-touch"><div class="stick"><i></i></div>
  <div><button data-act="guard">Block</button><button data-act="step">Dodge</button><button data-act="slash">Cut</button></div></div>`;
const keys: Record<string, Action> = { j: "slash", k: "guard", " ": "step" };
type Mode = "select" | "fight" | "pause" | "result";

export const SWORD: LifeSystem = {
  id: "sword",
  install({ world, app }) {
    const ground = yard();
    world.addProp(ground);
    let duel: Duel;
    registerClip("sword", stance(() => duel));
    app.hudButton({ icon: sword, title: "Sword trials", key: "t", onClick: open });
    world.addSpot({
      id: "sword", pos: CENTRE, radius: 4.3, label: () => "Sword trials", use: open, height: 1.1,
    });

    function open() {
      if (world.paused || world.hold) return;
      const restore = world.takeStage("sword", frame);
      if (!restore) {
        app.toast("Finish your current action to enter the sword trials.");
        return;
      }
      const view = new DuelView(world);
      const abort = new AbortController();
      const signal = abort.signal;
      const root = el(`<div class="sword-trials" role="dialog" aria-label="Sword trials"></div>`);
      app.ui.append(root);
      const down = new Set<string>();
      // what each finger or mouse button is holding, and how far the thumb has pushed the stick
      const held = new Map<number, Action>();
      const push = { id: -1, x: 0, z: 0 };
      const canvas = world.renderer.domElement;
      let trial = Math.max(0, TRIALS.findIndex((_, i) => !record().marks[i]));
      let mode: Mode;
      let ending = 0;
      let prize = "";
      let meter: HTMLElement, message: HTMLElement, hearts: HTMLElement[];
      let previous = "";
      const number = (i: number) => String(i + 1).padStart(2, "0");
      function resetInput() {
        down.clear();
        held.clear();
        push.id = -1;
        push.x = push.z = 0;
        duel.clearInput();
      }
      function select(i: number) {
        trial = (i + TRIALS.length) % TRIALS.length;
        duel = new Duel(TRIALS[trial]);
        view.cast(duel, true);
        ending = 0;
        show("select");
      }
      function show(next: Mode) {
        mode = next;
        resetInput();
        previous = "";
        root.className = "sword-trials " + mode;
        const { name, hint, foes } = TRIALS[trial];
        const marks = record().marks;
        const mark = marks[trial] || 0;
        if (mode === "select") {
          root.innerHTML = `
            <header class="plate"><h2>Sword trials</h2><div class="eyebrow">Guild grounds</div>
              <div class="marks" aria-label="${marks.filter(Boolean).length} of ${TRIALS.length} trials cleared">
                ${TRIALS.map((v, i) => `<button class="${i === trial ? "selected " : ""}m${marks[i] || 0}" data-index="${i}" title="${number(i)} · ${v.name}" aria-label="${v.name}"></button>`).join("")}
              </div>
            </header>
            <button class="plate trial-exit" data-cmd="leave">Village <kbd>Esc</kbd></button>
            <section class="plate matchup">
              <div class="foes">${foes.map(f => f.name).join(" &nbsp; · &nbsp; ")}</div>
              <div class="bout-switch">
                <button class="btn line" data-cmd="prev" aria-label="Previous trial">${icon("arrow", "back")}</button>
                <div><h1>${name}</h1><div class="eyebrow">Trial ${number(trial)} / ${TRIALS.length}${mark === 2 ? " · Flawless" : mark === 1 ? " · Cleared" : ""}</div></div>
                <button class="btn line" data-cmd="next" aria-label="Next trial">${icon("arrow")}</button>
              </div>
              <p>${hint}</p>
              ${controls}
              <button class="btn rune" data-cmd="fight">${sword} Begin trial <kbd>Enter</kbd></button>
            </section>`;
        } else if (mode === "fight") {
          root.innerHTML = `<div class="hurt-edge"></div>
            <header class="plate">
              <div class="eyebrow">${number(trial)} · ${name}</div>
              <div class="trial-health">${itemSprite("ui_heart", "life full").repeat(HEARTS)}</div>
              <div class="step-meter" title="Dodge recovery"><i></i></div>
            </header>
            <button class="plate trial-exit" data-cmd="pause">Pause <kbd>Esc</kbd></button>
            <div class="blade-prompt" role="status"></div>
            <footer class="plate on-keys">${controls}</footer>${pad}`;
          hearts = Array.from(root.querySelectorAll(".life"));
          meter = root.querySelector(".step-meter i")!;
          message = root.querySelector(".blade-prompt")!;
          updateHud();
        } else {
          const pause = mode === "pause", won = duel.result === "won";
          const title = pause ? "Paused" : won ? duel.hp === HEARTS ? "Flawless!" : "Trial cleared" : "Take a breather";
          root.innerHTML = `<section class="plate blade-result">
            <h1>${title}</h1><div class="eyebrow">Trial ${number(trial)} · ${name}</div>
            <p>${pause || !won ? hint : prize}</p>
            ${pause ? `<p>${either("Click to aim a cut. Hold right-click or K to block.", "Tap a foe to aim a cut.")} Raise your blade just before impact to parry, then ${either("press J", "cut")} to counter.</p>${controls}` : ""}
            <div class="trial-options">
              <button class="btn rune" data-cmd="${pause ? "fight" : won ? "next" : "retry"}">${pause ? "Resume" : won ? trial === TRIALS.length - 1 ? "First trial" : "Next trial" : "Retry"} <kbd>Enter</kbd></button>
              <button class="btn line" data-cmd="select">Choose trial</button>
              <button class="btn quiet" data-cmd="leave">Village</button>
            </div></section>`;
        }
      }
      function command(cmd: string) {
        if (cmd === "leave") {
          abort.abort();
          root.remove();
          view.close();
          restore!();
          return;
        }
        if (cmd === "pause") show("pause");
        if (cmd === "select") select(trial);
        if (cmd === "next" || cmd === "prev") select(trial + (cmd === "next" ? 1 : -1));
        if (cmd === "retry") {
          duel = new Duel(TRIALS[trial]);
          view.cast(duel, false);
          ending = 0;
          show("fight");
        }
        if (cmd === "fight") show("fight");
      }
      function settle() {
        if (duel.result === "lost") {
          sfx.fail();
          return;
        }
        const { marks } = record();
        const best = marks[trial] || 0;
        const score = duel.hp === HEARTS ? 2 : 1;
        const n = (best === 0 ? 2 : 0) + (score === 2 && best < 2 ? 1 : 0);
        if (n) {
          marks[trial] = score;
          store.data.wood += n;
          store.data.stone += n;
          store.changed();
        }
        prize = n ? `+${n} wood · +${n} stone${score === 2 ? " · Flawless bonus earned" : ""}`
          : best === 1 ? "Finish with all five hearts to earn the flawless bonus." : "Your flawless mark is already in the guild book.";
        if (marks.filter(x => x === 2).length === TRIALS.length) prize += " All twelve flawless!";
        sfx.success();
      }

      function updateHud() {
        const d = duel;
        for (const [i, h] of hearts.entries()) h.classList.toggle("full", i < d.hp);
        meter.style.transform = "scaleX(" + (1 - d.stepCooldown / STEP_COOLDOWN) + ")";
        const note = d.counter > 0 ? either("Parry!  ·  J Counter", "Parry!  ·  Cut to counter") : d.charge >= CHARGE ? "Release for spin" :
          d.glint ? either("J  ·  Return cut", "Cut again!") : d.charge > .38 ? "Charging…" :
          d.state === "recoil" ? "Blocked" : d.state === "guard" ? "Blocking" : "";
        if (previous !== note) {
          previous = note;
          message.innerHTML = note;
        }
      }
      function frame(dt: number, anim: Parameters<DuelView["draw"]>[1]) {
        if (mode === "fight") {
          duel.advance(dt);
          if (duel.result && !ending) settle();
          if (duel.result) ending += dt;
          updateHud();
          if (ending >= .62) show("result");
        }
        const hurt = view.draw(duel, anim, mode === "pause" || mode === "result" ? 0 : dt, mode === "select", ending);
        root.style.setProperty("--wound", String(hurt * 3.5));
      }
      function direction() {
        const axis = (a: string, b: string) => Number(down.has(a) || down.has(b));
        duel.direction.x = axis("d", "arrowright") - axis("a", "arrowleft") + push.x;
        duel.direction.z = axis("s", "arrowdown") - axis("w", "arrowup") + push.z;
      }
      select(trial);
      root.addEventListener("click", e => {
        const button = (e.target as Element).closest("button");
        if (button?.dataset.cmd) command(button.dataset.cmd);
        else if (button?.dataset.index) select(Number(button.dataset.index));
      });
      window.addEventListener("keydown", e => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.key === "Tab") return;
        const key = e.key.toLowerCase();
        e.stopImmediatePropagation();
        if (e.key === "Enter" && root.contains(document.activeElement)) return;
        e.preventDefault();
        if (e.repeat) return;
        if (key === "m") return void sfx.toggleMute();
        if (key === "escape") return command(mode === "fight" ? "pause" : mode === "pause" ? "fight" : "leave");
        if (key === "enter" && mode !== "fight") return command(mode === "result" ? duel.result === "won" ? "next" : "retry" : "fight");
        if (mode === "select" && (key === "arrowleft" || key === "arrowright")) return command(key === "arrowleft" ? "prev" : "next");
        if (mode !== "fight") return;
        down.add(key);
        direction();
        if (keys[key]) duel.press(keys[key]);
      }, { capture: true, signal });
      window.addEventListener("keyup", e => {
        const key = e.key.toLowerCase();
        down.delete(key);
        direction();
        if (mode === "fight" && keys[key]) duel.release(keys[key]);
      }, { signal });
      canvas.addEventListener("contextmenu", e => e.preventDefault(), { signal });
      canvas.addEventListener("pointerdown", e => {
        if (mode !== "fight" || (e.button !== 0 && e.button !== 2)) return;
        const ray = new T.Raycaster(), hit = new T.Vector3();
        ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), world.camera);
        if (!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -.7), hit)) return;
        const p = hit.sub(world.playerObject.position);
        hold(e, e.button === 0 ? "slash" : "guard", Math.atan2(p.x, p.z));
      }, { signal });
      function hold(e: PointerEvent, action: Action, yaw?: number) {
        held.set(e.pointerId, action);
        duel.press(action, yaw);
      }
      function steer(e: PointerEvent) {
        if (e.pointerId !== push.id) return;
        const stick = root.querySelector<HTMLElement>(".stick")!, box = stick.getBoundingClientRect();
        const x = (e.clientX - box.x) / box.width * 2 - 1, z = (e.clientY - box.y) / box.height * 2 - 1;
        const reach = Math.max(1, Math.hypot(x, z));
        push.x = x / reach;
        push.z = z / reach;
        // a thumb resting in the middle stands still
        if (Math.hypot(push.x, push.z) < .22) push.x = push.z = 0;
        (stick.firstElementChild as HTMLElement).style.translate = `${push.x * 50}% ${push.z * 50}%`;
        direction();
      }
      root.addEventListener("pointerdown", e => {
        if (mode !== "fight") return;
        const target = e.target as Element, act = target.closest<HTMLElement>("[data-act]");
        if (act) hold(e, act.dataset.act as Action);
        else if (target.closest(".stick") && push.id < 0) {
          push.id = e.pointerId;
          steer(e);
        }
      }, { signal });
      window.addEventListener("pointermove", steer, { signal });
      for (const type of ["pointerup", "pointercancel"] as const) window.addEventListener(type, e => {
        if (e.pointerId === push.id) {
          push.id = -1;
          push.x = push.z = 0;
          root.querySelector<HTMLElement>(".stick i")!.style.translate = "";
          direction();
        }
        const action = held.get(e.pointerId);
        held.delete(e.pointerId);
        if (mode === "fight" && action) duel.release(action);
      }, { signal });
      window.addEventListener("blur", () => {
        if (mode === "fight" && !duel.result) show("pause");
      }, { signal });
    }
  },
};
