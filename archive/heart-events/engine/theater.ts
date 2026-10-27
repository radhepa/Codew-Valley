import type { Scene, Step } from "../content/scenes/types.ts";
import { SCENES, sceneById } from "../content/scenes/index.ts";
import { BUILDINGS } from "../content/index.ts";
import { PEOPLE, personById } from "../content/people/index.ts";
import { store } from "../state.ts";
import { el, esc } from "../ui/md.ts";
import { playScene, sceneDev } from "./index.ts";
import "./theater.css";

// The heart-event theater (`?theater`): every scene in a list, ready to play and replay for
// quality control, whatever the save. It runs on a save of its own (state.ts), with every
// building finished and every villager at 10 hearts, so everyone a scene needs is in the
// valley. Scenes never start from a walk in here, only from the list. Flags carry from one
// play to the next like in the game, and can be set by hand to try either branch.

/** Before the world builds: the whole valley finished and everyone a friend. */
export function seedTheater() {
  const d = store.data;
  d.introSeen = true;
  d.done = BUILDINGS.flatMap((b) => b.challenges.map((c) => c.id));
  d.opened = BUILDINGS.map((b) => b.id);
  for (const p of PEOPLE) sceneDev.hearts(p.id, 10);
  store.changed();
}

/** Every flag the scenes set, the values it can take, and the scene that sets it. */
function flagCatalog() {
  const flags = new Map<string, { values: Set<string>; by: string }>();
  const add = (k: string, v: string, by: string) => {
    if (!flags.has(k)) flags.set(k, { values: new Set(), by });
    flags.get(k)!.values.add(v);
  };
  const walk = (steps: Step[], by: string) => {
    for (const s of steps) {
      if ("choice" in s) for (const o of s.choice.options) add(s.choice.flag, o.value, by), walk(o.then, by);
      else if ("flag" in s) add(s.flag, s.value ?? "yes", by);
      else if ("if" in s) walk([...s.then, ...(s.else ?? [])], by);
      else if ("rune" in s) walk([...s.solved, ...s.skipped], by);
    }
  };
  for (const sc of SCENES) walk(sc.steps, sc.title);
  return flags;
}

const buildingName = (id: string) => BUILDINGS.find((b) => b.id === id)?.name ?? id;

/** What the game waits for before a scene plays, in a line. */
function conditions(s: Scene) {
  const w = s.when;
  const bits: string[] = [];
  if (w.time) bits.push(typeof w.time[0] === "number" ? `time ${w.time.join("–")}` : (w.time as string[]).join(", "));
  if (w.weather) bits.push(w.weather);
  if (w.built?.length) bits.push(`needs ${w.built.map(buildingName).join(", ")}`);
  if (w.after?.length) bits.push(`after ${w.after.map((id) => sceneById.get(id)?.title ?? id).join(", ")}`);
  if (w.flags?.length) bits.push(`flags ${w.flags.join(", ")}`);
  return bits.join(" · ");
}

/** A step in a line for the readout: its kind and its fields, without the nested steps. */
function describe(s: Step) {
  if ("say" in s) return `say · ${s.say[0]}${s.say.length > 1 ? ` (+${s.say.length - 1})` : ""}`;
  if ("choice" in s) return `choice · ${s.choice.flag}: ${s.choice.options.map((o) => o.value).join(" / ")}`;
  if ("if" in s) return `if · ${s.if}`;
  if ("rune" in s) return `rune · ${s.rune.join(", ")}`;
  const [kind] = Object.keys(s);
  return `${kind} · ${JSON.stringify(s)}`;
}

export function mountTheater(ui: HTMLElement) {
  const catalog = flagCatalog();
  const panel = el(`<aside class="theater plate" aria-label="Heart event theater">
    <header>
      <div><b>Heart event theater</b><span>A sandbox save: your village is untouched.</span></div>
      <button class="t-btn hide" title="Hide the list">Hide</button>
    </header>
    <div class="t-status" aria-live="polite"></div>
    <div class="t-list"></div>
    <section class="t-flags"><div class="label">Flags</div><div class="rows"></div></section>
    <footer>
      <label><input type="checkbox" class="readout-on" checked> Step readout</label>
      <button class="t-btn reset" title="Clear flags, seen scenes and keepsakes">Clear flags</button>
    </footer>
  </aside>`);
  const chip = el<HTMLButtonElement>(`<button class="theater-chip plate" hidden>Theater</button>`);
  const readout = el(`<div class="theater-readout" hidden></div>`);
  const list = panel.querySelector<HTMLElement>(".t-list")!;
  const flagRows = panel.querySelector<HTMLElement>(".t-flags .rows")!;
  const status = panel.querySelector<HTMLElement>(".t-status")!;
  const readoutOn = panel.querySelector<HTMLInputElement>(".readout-on")!;
  let busy = false;

  const groups = [...new Set(SCENES.map((s) => s.who))];
  const draw = () => {
    list.innerHTML = groups
      .map((who) => {
        const scenes = SCENES.filter((s) => s.who === who);
        const rows = scenes
          .map((s) => {
            const seen = store.data.scenes.includes(s.id);
            return `<li class="${seen ? "seen" : ""}">
              <button class="t-play" data-id="${esc(s.id)}" ${busy ? "disabled" : ""} title="Play ${esc(s.title)}">▶</button>
              <div><b><span class="hearts">${s.when.hearts}♥</span> ${esc(s.title)}${seen ? ' <span class="tick" title="Played">✓</span>' : ""}</b>
              <span class="when">${esc(conditions(s))}</span>
              ${s.keepsake ? `<span class="when">Keepsake: ${esc(s.keepsake.name)}</span>` : ""}
              <code>${esc(s.id)}</code></div>
            </li>`;
          })
          .join("");
        return `<section><div class="label">${esc(personById.get(who)?.name ?? who)}<button class="t-btn all" data-who="${esc(who)}" ${busy ? "disabled" : ""}>Play all</button></div><ul>${rows}</ul></section>`;
      })
      .join("");
    flagRows.innerHTML = [...catalog]
      .map(([k, { values, by }]) => {
        const now = store.data.flags[k];
        const opts = ["", ...values].map((v) => `<option value="${esc(v)}" ${(now ?? "") === v ? "selected" : ""}>${v ? esc(v) : "(not set)"}</option>`).join("");
        return `<label title="Set in ${esc(by)}"><code>${esc(k)}</code><select data-flag="${esc(k)}" ${busy ? "disabled" : ""}>${opts}</select></label>`;
      })
      .join("");
  };

  const play = async (ids: string[]) => {
    if (busy) return;
    busy = true;
    panel.classList.add("away");
    draw();
    let n = 0;
    let error: string | null = null;
    for (const id of ids) {
      n = 0;
      readout.hidden = !readoutOn.checked;
      readout.textContent = "";
      error = await playScene(id, (s) => {
        n += 1;
        readout.textContent = `${sceneById.get(id)?.title} · step ${n} · ${describe(s)}`;
      });
      if (error) {
        error = `${sceneById.get(id)?.title}: ${error}`;
        break;
      }
    }
    readout.hidden = true;
    busy = false;
    panel.classList.remove("away");
    status.className = `t-status ${error ? "bad" : "good"}`;
    status.textContent = error ? `Stopped early. ${error}` : `Played ${ids.map((id) => sceneById.get(id)?.title).join(", ")} (${n} steps in the last).`;
    draw();
  };

  list.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
    if (!b) return;
    if (b.dataset.id) void play([b.dataset.id]);
    else if (b.dataset.who) void play(SCENES.filter((s) => s.who === b.dataset.who).map((s) => s.id));
  });
  flagRows.addEventListener("change", (e) => {
    const s = e.target as HTMLSelectElement;
    if (!s.dataset.flag) return;
    if (s.value) store.data.flags[s.dataset.flag] = s.value;
    else delete store.data.flags[s.dataset.flag];
    store.changed();
  });
  panel.querySelector(".reset")!.addEventListener("click", () => {
    sceneDev.flags({});
    status.textContent = "";
    draw();
  });
  panel.querySelector(".hide")!.addEventListener("click", () => {
    panel.hidden = true;
    chip.hidden = false;
  });
  chip.addEventListener("click", () => {
    panel.hidden = false;
    chip.hidden = true;
  });
  // keys typed in the panel (the flag pickers) don't walk the founder about
  panel.addEventListener("keydown", (e) => e.stopPropagation());

  draw();
  ui.classList.add("theater-mode");
  ui.append(panel, chip);
  // the readout rides in the top letterbox bar, above the scene's fades
  document.body.append(readout);
}
