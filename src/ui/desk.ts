import { LETTERS, letterChecks, stepKey, stepsOf, type Letter } from "../content/mending.ts";
import { warmup } from "../guide/warmup.ts";
import { bestAfter } from "../guide/course.ts";
import { codexById } from "../content/codex.ts";
import { personById } from "../content/people/index.ts";
import { store } from "../state.ts";
import { lifeSave } from "../life/save.ts";
import { sfx } from "../game/audio.ts";
import type { PythonRunner } from "../python/runner.ts";
import { friendlyError } from "./errors.ts";
import { el, esc, md } from "./md.ts";
import { icon } from "./icons.ts";
import { createEditor, type CodeEditor } from "./editor.ts";
import { tracePanel } from "./trail-of-ink.ts";
import { itemSprite } from "./sprites.ts";
import { portrait } from "./portrait.ts";
import "./desk.css";

export interface Page { title: string; source: string; input: string }
interface Desk {
  pages: Page[];
  active: number;
  letter: number;
  /** Letters with all three steps done. */
  mended: string[];
  /** Steps done in the letters still under way. */
  steps?: Record<string, number>;
  mode: "notes" | "letters";
}
const welcome = `# How much honey can each guest have?
jars = 17
guests = 4

share = jars // guests
left = jars % guests
print("Each gets", share)
print("Left over", left)
`;
const page = (title: string, source = "", input = ""): Page => ({ title, source, input });
const desk = () => lifeSave<Desk>("desk", () => ({
  pages: [page("honey", welcome)], active: 0, letter: 0, mended: [], mode: "notes",
}));
const topics: (() => Page)[] = [
  () => page("welcome", `name = input("Your name? ")
visitors = int(input("How many? "))
for person in range(visitors):
    print(name, "welcomes guest", person + 1)
`, "Pip\n3"),
  () => page("backpack", `# A snapshot of the things in your bag
stock = ${JSON.stringify({wood: store.data.wood, stone: store.data.stone, ...store.data.items}, null, 4)}

for item, count in stock.items():
    if count:
        print(count, item)
`),
  () => page("lanterns", `# Predict the light pattern, then Trace
lamps = [False] * 8
for stride in [1, 2, 3]:
    for i in range(0, len(lamps), stride):
        lamps[i] = not lamps[i]
    print("".join("*" if lit else "." for lit in lamps))
`),
  () => page("trail", `def paths(stones):
    # Cross one or two stones at a time.
    if stones <= 1:
        return 1
    return paths(stones - 1) + paths(stones - 2)

print(paths(5))
`),
];
const stepsDone = (d: Desk, l: Letter) => d.mended.includes(l.id) ? 3 : d.steps?.[l.id] ?? 0;
const maxPages = 18;
export function filedCount() { return desk().mended.length; }

export function copyToDesk(title: string, source: string) {
  const data = desk();
  const existing = data.pages.findIndex(p => p.source === source);
  if (existing < 0 && data.pages.length >= maxPages) return false;
  data.active = existing < 0 ? data.pages.push(page(title.slice(0, 36), source)) - 1 : existing;
  data.mode = "notes";
  store.changed();
  return true;
}

interface Options {
  runner: PythonRunner;
  close(): void;
  codex(id?: string): void;
  letters?: boolean;
  letter?: number;
  /** The last step of a letter is done, for the first time. */
  thanks(from: string): void;
}

export function fieldDesk(o: Options) {
  const data = desk();
  if (o.letters !== undefined) data.mode = o.letters ? "letters" : "notes";
  if (o.letter !== undefined && LETTERS[o.letter]) data.letter = o.letter;
  const root = el(`<div class="sheet modal bench field-desk" role="dialog" aria-label="The Field Desk">
    <div class="modal-head">
      <span class="mark">${itemSprite("ui_book")}</span>
      <div class="titles"><h2>The Field Desk</h2><div class="eyebrow">Your own Python workshop</div></div>
      <nav class="steps" aria-label="Desk sections">
        <button class="step notes">Notebook</button><button class="step letters">Repairs</button>
        <button class="step book">Codex</button>
      </nav>
      <button class="close" aria-label="Close">${icon("close")}</button>
    </div>
    <div class="bench-body">
      <div class="bench-left"></div>
      <div class="bench-right dark">
        <div class="bench-tools">
          <button class="btn rune run" title="Run (Ctrl+Enter)">${icon("play")} Run</button>
          <button class="btn line trace" title="Inspect the values at each line">Trace</button>
          <button class="btn rune verify">Test fix</button>
          <button class="btn red stop" hidden>Stop</button>
          <span class="spacer"></span>
          <button class="btn quiet export" title="Save your Python file to this device">↓ .py</button>
        </div>
        <div class="editor-wrap"></div>
        <div class="results"><div class="output">
          <div class="label" role="status"></div>
          <div class="console" role="log" aria-label="Python output"></div>
        </div></div>
      </div>
    </div>
  </div>`);
  const button = (sel: string) => root.querySelector<HTMLButtonElement>(sel)!;
  const paper = root.querySelector<HTMLElement>(".bench-left")!;
  const label = root.querySelector<HTMLElement>(".output .label")!;
  const log = root.querySelector<HTMLElement>(".console")!;
  const edit = root.querySelector<HTMLElement>(".editor-wrap")!;
  const runButtons = [button(".run"), button(".trace"), button(".verify")];
  let editor: CodeEditor;
  let ticket = 0;
  let busy = false;
  let destroyed = false;
  const letter = () => LETTERS[data.letter];
  // Each letter opens at its next step, or at the last one when it's finished.
  const upTo = () => Math.min(stepsDone(data, letter()), 2);
  let step = upTo();
  const task = () => stepsOf(letter())[step];
  const showLetter = (i: number) => { data.letter = i; step = upTo(); load(); };
  const note = () => data.pages[data.active];
  const mail = () => data.mode === "letters";
  function output(heading: string, text: string, tone = "") {
    label.textContent = heading;
    log.textContent = text;
    log.scrollTop = 0;
    log.className = "console " + tone;
  }
  function buttonState() {
    button(".notes").classList.toggle("on", !mail());
    button(".letters").classList.toggle("on", mail());
    button(".letters").textContent = `Repairs ${data.mended.length}/${LETTERS.length}`;
    button(".verify").hidden = !mail();
    button(".run").classList.toggle("rune", !mail());
    button(".run").classList.toggle("line", mail());
  }
  function addPage(p: Page) {
    if (data.pages.length >= maxPages) return;
    data.active = data.pages.push(p) - 1;
    load();
    editor.focus();
  }
  function notebook() {
    const n = note();
    const full = data.pages.length >= maxPages;
    paper.innerHTML = `<div class="desk-row">
        <select aria-label="Notebook pages">${data.pages.map((p, i) => `<option value="${i}" ${i === data.active ? "selected" : ""}>${i + 1}. ${esc(p.title) || "Untitled"}</option>`).join("")}</select>
        <button class="btn line small new" ${full ? "disabled" : ""}>+ New</button></div>
      <label class="desk-field">Page name<input type="text" maxlength="36" value="${esc(n.title)}"></label>
      <label class="desk-field">Answers for <code>input()</code><textarea rows="3" placeholder="One answer per line. Leave empty for no input." spellcheck="false"></textarea></label>
      <p>Try <b>Trace</b> to walk through each line. Pages and answers save with this village. Each run gets a clean folder.</p>
      <h3>Try a new experiment</h3>
      <div class="experiment-list">${["A guest book", "My bag today", "Lantern patterns", "Counting paths"].map((x,i) => `<button class="btn line small" data-example="${i}" ${full ? "disabled" : ""}>${x}</button>`).join("")}</div>
      <footer>${data.pages.length} / ${maxPages} pages <button class="link remove" ${data.pages.length < 2 ? "disabled" : ""}>Delete this page</button></footer>`;
    const select = paper.querySelector("select")!;
    select.onchange = () => { data.active = Number(select.value); load(); };
    button(".new").onclick = () => addPage(page(`page_${data.pages.length + 1}`));
    const title = paper.querySelector("input")!;
    title.oninput = () => {
      n.title = title.value;
      select.options[data.active].textContent = `${data.active + 1}. ${n.title || "Untitled"}`;
      store.changed();
    };
    const answers = paper.querySelector("textarea")!;
    answers.value = n.input;
    answers.oninput = () => { n.input = answers.value; ticket++; store.changed(); };
    for (const b of paper.querySelectorAll<HTMLButtonElement>("[data-example]"))
      b.onclick = () => addPage(topics[Number(b.dataset.example)]());
    button(".remove").onclick = () => {
      if (data.pages.length < 2 || !confirm(`Delete “${n.title || "Untitled"}” and its code?`)) return;
      data.pages.splice(data.active, 1);
      data.active = Math.min(data.active, data.pages.length - 1);
      load();
    };
  }
  /** The building to finish first, while the learner hasn't. */
  const early = (l: Letter) => {
    const b = bestAfter(...stepsOf(l).map((_, i) => stepKey(l, i)));
    return !data.mended.includes(l.id) && b.challenges.some(c => !store.isDone(c.id)) ? b : null;
  };
  function letters() {
    const l = letter();
    const person = personById.get(l.from)!;
    const done = stepsDone(data, l), s = task();
    const solved = step < done;
    const key = stepKey(l, step);
    const shown = store.data.hints[key] ?? 0;
    paper.innerHTML = `<div class="desk-row">
        <select aria-label="Repair letters">${LETTERS.map((it, i) => `<option value="${i}" ${it === l ? "selected" : ""}>${data.mended.includes(it.id) ? "✓ " : ""}${i + 1}. ${esc(it.title)}${data.steps?.[it.id] ? ` · ${data.steps[it.id]}/3` : ""}${early(it) ? ` · best after ${esc(early(it)!.name)}` : ""}</option>`).join("")}</select>
        <button class="btn line small next" title="Next letter">Next ${icon("arrow")}</button>
      </div>
      <div class="letter-from"><img alt=""><div><div class="eyebrow">${esc(person.name)} · ${esc(s.concept)}</div><h3>${esc(l.title)}</h3></div></div>
      <nav class="letter-steps" aria-label="Steps in this letter">${stepsOf(l).map((_, i) => `<button class="${i < done ? "done" : ""}" data-step="${i}" ${i === step ? 'aria-current="step"' : ""} ${i > done ? "disabled" : ""} aria-label="Step ${i + 1} of 3${i < done ? ", done" : i > done ? ", not here yet" : ""}">${i < done ? icon("check") : i + 1}</button>`).join("")}<span>Step ${step + 1} of 3</span></nav>
      ${solved && step < 2 ? `<button class="btn rune small onward">${done === step + 1 ? `A new note from ${esc(person.name)}` : "The next note"} ${icon("arrow")}</button>` : ""}
      <p class="letter-note${solved ? " answered" : ""}">“${esc(s.note)}”</p>
      ${solved ? `<p class="letter-note">“${esc(s.reply)}”</p>` : ""}
      <p>${md(s.goal)}</p>
      <p class="desk-pay">${solved ? `${icon("check")} ${done === 3 ? "All three steps done" : "Repaired"}` : `For this step · ${itemSprite("log_pile")} 4 wood &nbsp; ${itemSprite("rock_large")} 4 stone${step === 2 ? ` &nbsp; ${itemSprite("ui_heart")} ${esc(person.name)}’s thanks` : ""}`}</p>
      <p class="eyebrow">Keep the function name. The example is yours to change. Test fix tries other inputs too.</p>
      <div class="letter-help">
        <button class="link lookup">${esc(codexById.get(s.page)!.title)}</button>
        ${s.page !== "return" ? '<button class="link returns">How functions return values</button>' : ""}
        ${s.hints.slice(0, shown).map((h,i) => `<p><b>Hint ${i+1}</b> &nbsp;${md(h)}</p>`).join("")}
      </div>
      <footer><button class="btn line small nudge" ${shown >= 3 ? "disabled" : ""}>Hint ${Math.min(3,shown + 1)} of 3</button><button class="link starter">Restore original</button></footer>`;
    const photo = paper.querySelector("img")!;
    void portrait(l.from, solved ? "happy" : "neutral").then(url => { if (url) photo.src = url; });
    const select = paper.querySelector("select")!;
    select.onchange = () => showLetter(Number(select.value));
    button(".next").onclick = () => showLetter((data.letter + 1) % LETTERS.length);
    const turn = (i: number) => {
      step = i;
      load();
      if (!root.classList.contains("learning")) button(`[data-step="${i}"]`).focus({ preventScroll: true });
    };
    for (const b of paper.querySelectorAll<HTMLButtonElement>("[data-step]")) b.onclick = () => turn(Number(b.dataset.step));
    if (button(".onward")) button(".onward").onclick = () => turn(step + 1);
    button(".lookup").onclick = () => o.codex(s.page);
    if (button(".returns")) button(".returns").onclick = () => o.codex("return");
    button(".nudge").onclick = () => {
      store.data.hints[key] = Math.min(3, shown + 1);
      store.changed();
      letters();
      paper.scrollTop = paper.scrollHeight;
      button(shown < 2 ? ".nudge" : ".starter").focus();
    };
    button(".starter").onclick = () => {
      if (editor.get() !== s.starter && confirm("Put the original program back in the editor?")) editor.set(s.starter);
    };
  }
  function draw() {
    buttonState();
    if (mail()) letters();
    else notebook();
    paper.scrollTop = 0;
  }
  let leaveLesson: (() => void) | undefined;
  function load() {
    leaveLesson?.();
    leaveLesson = undefined;
    ticket++;
    if (busy) o.runner.stop();
    if (editor) editor.view.destroy();
    const key = stepKey(letter(), step);
    const value = mail() ? store.data.drafts[key] ?? task().starter : note().source;
    editor = createEditor(edit, value, code => {
      ticket++;
      if (mail()) store.data.drafts[key] = code;
      else note().source = code;
      if (paper.querySelector(".ink-trace")) draw();
      store.changed();
    }, () => void run("run"));
    draw();
    if (mail()) leaveLesson = warmup({root,key,codex:o.codex,
      fresh:step >= stepsDone(data, letter()) && !Object.hasOwn(store.data.drafts,key)});
    output(mail() ? "Repair bench" : "Python console", mail() ? "Run the sample. Trace the bug. Test your fix." : "Try a program here. Ctrl+Enter runs it.", "dim");
    store.changed();
  }
  async function run(kind: "run" | "trace" | "test") {
    if (o.runner.isRunning || busy) return;
    const stamp = ++ticket, source = editor.get(), l = letter(), s = task();
    busy = true;
    for (const b of runButtons) b.disabled = true;
    button(".stop").hidden = false;
    button(".export").hidden = true;
    if (paper.querySelector(".ink-trace")) draw();
    editor.markStep(null);
    editor.markError(null);
    output("Running…", "");
    try {
      const res = await o.runner.run(source, !mail() && note().input.length ? note().input.split("\n") : [], {
        timeoutMs: 6000, trace: kind === "trace", tests: kind === "test" ? letterChecks(s) : undefined,
      });
      if (stamp !== ticket || destroyed) return;
      if (res.status === "timeout" || res.status === "interrupted") {
        output(res.status === "timeout" ? "Time limit reached" : "Stopped", "Your code is safe. Try Trace to check a loop.", "notice");
        return;
      }
      const transcript = res.transcript.map(s => s.text + (s.kind === "input" ? "\n" : "")).join("");
      if (res.error) {
        const f = friendlyError(res.error, source);
        editor.markError(res.error.line);
        output(res.ranOutOfInput ? "More answers needed" : f.title,
          (res.ranOutOfInput ? "Add one line for each input() on the notebook page." : f.explain.replaceAll("`", "")) +
          "\n\n" + transcript, "err");
      } else if (res.grade) {
        if (res.grade.passed) {
          const first = step === stepsDone(data, l);
          if (first) {
            data.steps ??= {};
            if (step < 2) data.steps[l.id] = step + 1;
            else {
              delete data.steps[l.id];
              data.mended.push(l.id);
            }
            store.data.wood += 4;
            store.data.stone += 4;
            store.changed();
            sfx.solved();
            draw();
            if (step === 2) o.thanks(l.from);
          } else sfx.pass();
          output(first ? `Delivered · +4 wood and +4 stone${step < 2 ? ". A new note has come" : ""}` : "All cases passed", s.reply, "notice");
        } else {
          sfx.fail();
          output("A case to investigate", res.grade.feedback);
        }
      } else {
        output(res.limited ? "Trace paused at 320 steps" : res.truncated ? "Output trimmed" : "Python console",
          transcript || "(Nothing printed.)", transcript ? "" : "dim");
      }
      if (res.steps?.length) {
        paper.replaceChildren(tracePanel(res, editor, draw));
        paper.scrollTop = 0;
      } else if (kind === "trace" && res.status === "ok") {
        output("Nothing to trace", "Add a line of Python. Comments don’t run.", "dim");
      }
    } catch (e) {
      if (stamp === ticket && !destroyed) output("Python couldn't run", String(e), "err");
    } finally {
      busy = false;
      if (!destroyed) {
        for (const b of runButtons) b.disabled = false;
        button(".stop").hidden = true;
        button(".export").hidden = false;
        if (stamp !== ticket && label.textContent === "Running…") output("Code changed", "Run again for the new result.", "dim");
      }
    }
  }
  button(".notes").onclick = () => { data.mode = "notes"; load(); };
  button(".letters").onclick = () => { data.mode = "letters"; load(); };
  button(".book").onclick = () => o.codex(mail() ? task().page : undefined);
  button(".close").onclick = o.close;
  button(".run").onclick = () => void run("run");
  button(".trace").onclick = () => void run("trace");
  button(".verify").onclick = () => void run("test");
  button(".stop").onclick = () => o.runner.stop();
  button(".export").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([editor.get()], { type: "text/x-python;charset=utf-8" }));
    a.download = ((mail() ? task().id : note().title).replace(/[^\p{L}\p{N}_-]/gu, "_") || "offby") + ".py";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  root.addEventListener("bench:destroy", () => {
    leaveLesson?.();
    destroyed = true;
    ticket++;
    if (busy) o.runner.stop();
    editor.view.destroy();
  }, { once: true });
  load();
  return root;
}
