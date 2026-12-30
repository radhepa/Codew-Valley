import { lifeSave } from "../life/save.ts";
import { warmup } from "./warmup.ts";
import { store } from "../state.ts";
import { sfx, play } from "../game/audio.ts";
import type { PythonRunner } from "../python/runner.ts";
import { createEditor, type CodeEditor } from "../ui/editor.ts";
import { tracePanel } from "../ui/trail-of-ink.ts";
import { friendlyError } from "../ui/errors.ts";
import { el, esc } from "../ui/md.ts";
import { icon } from "../ui/icons.ts";
import { portrait } from "../ui/portrait.ts";
import { itemSprite } from "../ui/sprites.ts";
import { CATCHES, catchKey, checkFix, emptyLog, functionName, tryValue, type Slip } from "./catches.ts";
import picture from "./logbook.svg";
import "./catch.css";

interface Options {
  runner: PythonRunner;
  index: number;
  close(): void;
  book(): void;
  codex(id: string): void;
  next(index: number): void;
  friend(): void;
}
export function catchMeOut(o: Options) {
  const log = lifeSave("catches",emptyLog);
  const c = CATCHES[o.index], key = catchKey(c), fn = functionName(c);
  const solved = () => log.fixed.includes(c.id);
  const evidence = () => log.evidence[c.id];
  log.current = o.index;
  store.changed();

  const root = el(`<div class="sheet modal bench catch-game" role="dialog" aria-label="Catch Me Out">
    <div class="modal-head">
      <img class="guide-cover" src="${picture}" alt="">
      <div class="titles"><h2>Catch Me Out</h2><div class="eyebrow">Card ${o.index+1} of ${CATCHES.length} · ${esc(c.topic)}</div></div>
      <button class="btn small line back">‹ Logbook</button>
      <button class="btn small line codex-link">Codex</button>
      <button class="close" aria-label="Close">${icon("close")}</button>
    </div>
    <div class="bench-body">
      <div class="bench-left"></div>
      <div class="bench-right dark">
        <div class="bench-tools">
          <b class="file"></b><span class="spacer"></span>
          <button class="btn line small restore">Reset</button>
          <button class="btn line small trace">Trace my case</button>
          <button class="btn rune small verify">${icon("check")} Test fix</button>
          <button class="btn red small stop" hidden>Stop</button>
        </div>
        <div class="editor-wrap"></div>
        <div class="catch-output" aria-live="polite"></div>
      </div>
    </div>
  </div>`);
  const find = <T extends HTMLElement=HTMLElement>(s:string) => root.querySelector<T>(s)!;
  const button = (s:string) => find<HTMLButtonElement>(s);
  const paper = find(".bench-left"), result = find(".catch-output");
  let editor: CodeEditor;
  let busy = false, closed = false, ticket = 0;
  let fixing = !!evidence();
  let hint = false;
  let last = log.inputs[c.id] ?? c.sample;

  function output(title:string, message:string, tone="") {
    result.className = "catch-output " + tone;
    result.innerHTML = `<div class="catch-label">${esc(title)}</div><div>${esc(message)}</div>`;
    result.scrollTop = 0;
  }

  function compare(s:Slip) {
    return `<div class="catch-pair"><div><small>Pip returned</small><code>${esc(s.actual)}</code></div>
      <div><small>Expected</small><code>${esc(s.expected)}</code></div></div>
      ${s.printed ? `<small>Pip also printed <code>${esc(s.printed)}</code>.</small>` : ""}`;
  }
  function report(s:Slip) {
    result.className = `catch-output ${s.caught ? "good" : ""}`;
    result.innerHTML = `<div class="catch-label">${s.caught ? "Caught! Your case breaks the promise." : "These agree. Try a different value."}</div>
      ${compare(s)}${s.caught ? `<button class="btn gold small repair">Repair the function ${icon("arrow")}</button>` : ""}`;
    if (s.caught) button(".repair").onclick = () => change(true);
    result.scrollTop = 0;
  }

  function renderPaper() {
    const s = evidence();
    paper.innerHTML = `<div class="catch-phases">
      <button class="catch-find" aria-pressed="${!fixing}">${s ? icon("check") : "1"} Find a flaw</button>
      <button class="catch-fix" aria-pressed="${fixing}" ${!s?"disabled":""}>${solved()?icon("check"):s?"2":icon("lock")} Fix it</button>
      <span>${log.fixed.length}/${CATCHES.length} fixed</span>
    </div>
    <h3>${esc(c.name)}</h3>
    <div class="say"><img alt=""><div><div class="who">Pip’s promise</div><p>${esc(c.claim)}</p></div></div>
    ${fixing && s ? `<h4>Your counterexample</h4>
      <code class="catch-call">${fn}(${esc(s.value)})</code>
      ${compare(s)}
      <p>${esc(c.lesson)}</p>
      <p class="catch-rule">Edit the function on the right. Keep its name and input intact. Test it against your case and the others.</p>
      <p class="catch-rule">${esc(c.accepts)}</p>`
      : `<h4>Find one input that proves Pip wrong.</h4>
      <label for="catch-value" class="catch-rule">${esc(c.accepts)}</label>
      <form class="catch-form">
        <div><code>${fn}(</code><input id="catch-value" type="text" autocomplete="off" maxlength="128" spellcheck="false" aria-label="Test input"><code>)</code></div>
        <button class="btn rune probe" type="submit">${icon("play")} Try input</button>
      </form>
      <div class="catch-clue"><button class="link hint" aria-expanded="${hint}">${icon("hint")} ${hint?"Hide clue":"Ask Pip for a clue"}</button>
      <p ${hint?"":"hidden"}>${esc(c.hint)}</p></div>`}
    <div class="catch-pay">${solved() ? `${icon("check")} Fixed · Practice again anytime` :
      `First fix ${itemSprite("log_pile")} +3 ${itemSprite("rock_large")} +3 ${itemSprite("ui_heart")} Pip`}</div>`;
    paper.scrollTop = 0;
    const face = find<HTMLImageElement>(".say img");
    void portrait("pip").then(src => { if (src) face.src = src; });
    button(".catch-find").onclick = () => change(false);
    button(".catch-fix").onclick = () => change(true);
    if (!fixing) {
      const input = find<HTMLInputElement>("#catch-value");
      input.value = last;
      input.onfocus = () => input.select();
      input.oninput = () => {
        if (busy) return;
        log.inputs[c.id] = last = input.value;
        store.changed();
        output("Test bench","Try your new value to compare both answers.");
      };
      find<HTMLFormElement>("form").onsubmit = e => { e.preventDefault(); void run("probe"); };
      button(".hint").onclick = () => {
        hint = !hint;
        button(".hint").setAttribute("aria-expanded",String(hint));
        button(".hint").innerHTML = icon("hint") + (hint ? " Hide clue" : " Ask Pip for a clue");
        find(".catch-clue p").hidden = !hint;
        if (hint) paper.scrollTop = paper.scrollHeight;
      };
    }
  }
  function change(fix:boolean) {
    if (busy || (fix && !evidence())) return;
    fixing = fix;
    play("page",{vol:.3});
    editor?.view.destroy();
    const source = fix ? store.data.drafts[key] ?? c.broken : c.broken;
    editor = createEditor(find(".editor-wrap"), source, code => {
      ticket++;
      store.data.drafts[key] = code;
      if (paper.querySelector(".ink-trace")) renderPaper();
      output("Edited","Test your fix again to check this version.");
      store.changed();
    }, () => void run(fixing ? "fix" : "probe"),true,!fix);
    renderPaper();
    find(".file").textContent = fix ? "your_fix.py" : "pip.py · Read only";
    for (const sel of [".verify",".trace",".restore"]) button(sel).hidden = !fix;
    if (fix) output("Your turn","Ctrl+Enter tests the fix. Trace my case follows the values through your code.");
    else if (evidence() && last === log.inputs[c.id] && evidence().value === last) report(evidence());
    else output("Test bench","Start with the example. Watch what Pip returns, then change the input.");
  }

  function prize() {
    const first = !solved();
    if (first) {
      log.fixed.push(c.id);
      store.data.wood += 3;
      store.data.stone += 3;
      o.friend();
      store.changed();
      sfx.solved();
    } else sfx.pass();
    renderPaper();
    const next = CATCHES.map((_,i)=>(o.index+i+1)%CATCHES.length).find(i=>!log.fixed.includes(CATCHES[i].id));
    output(next === undefined ? `All ${CATCHES.length} promises kept!` : "Every case passed",
      first ? "Pip folded your test into the book. +3 wood and +3 stone." : "Your repair still works.", "good");
    const onward = el<HTMLButtonElement>(`<button class="btn gold small onward">${next === undefined ? "Back to the logbook" : "Next card"} ${icon("arrow")}</button>`);
    onward.onclick = () => next === undefined ? o.book() : o.next(next);
    result.append(onward);
  }
  function working(value:boolean) {
    busy = value;
    for (const b of root.querySelectorAll<HTMLButtonElement>(".restore, .trace, .verify, .probe, .catch-find, .catch-fix")) {
      b.disabled = value || (b.classList.contains("catch-fix") && !evidence());
    }
    const input = root.querySelector<HTMLInputElement>("#catch-value");
    if (input) input.readOnly = value;
    button(".stop").hidden = !value;
  }

  async function run(action:"probe"|"trace"|"fix") {
    if (busy || o.runner.isRunning || closed || (action !== "probe" && !evidence())) return;
    const revision = ++ticket;
    const body = editor.get(), example = evidence()?.value;
    working(true);
    editor.markError(null);
    editor.markStep(null);
    if (paper.querySelector(".ink-trace")) renderPaper();
    result.className = "catch-output";
    output("Checking…","Running Python");
    try {
      const code = action === "probe" ? tryValue(c,last) :
        action === "trace" ? body + `\n\nimport ast as _values\nprint(${fn}(_values.literal_eval(${JSON.stringify(example)})))` : body;
      const run = await o.runner.run(code,[],{
        tests:action === "fix" ? checkFix(c,example!) : undefined,
        trace:action === "trace", timeoutMs:6000,
      });
      if (closed || revision !== ticket) return;
      if (run.error) {
        const e = friendlyError(run.error,body);
        editor.markError(run.error.line);
        output(e.title, e.explain.replaceAll("`",""),"bad");
      } else if (run.status !== "ok") {
        output("Try again",run.status === "timeout" ? "That took too long. Check the loop or the recursive call." : "The run stopped.");
      } else if (action === "probe") {
        const answer: Slip | {error:string} = JSON.parse(run.output);
        if ("error" in answer) { output("Try another value",answer.error,"bad"); return; }
        if (answer.caught) {
          log.evidence[c.id] = answer;
          // Retain the canonical Python literal, including both kinds of quotes.
          log.inputs[c.id] = last = answer.value;
          store.changed();
          sfx.pass();
          renderPaper();
        }
        report(answer);
      } else if (action === "trace") {
        const steps = run.steps?.filter(s => s.scope !== "<module>" && s.line <= editor.view.state.doc.lines);
        if (!steps?.length) { output("No calls to trace","Keep the function definition in the editor."); return; }
        paper.replaceChildren(tracePanel({...run,steps},editor,renderPaper));
        paper.scrollTop = 0;
        output(`${fn}(${example})`,run.output || "Step through the function on the left.");
      } else if (run.grade?.passed) prize();
      else {
        sfx.fail();
        output("One case still fails",run.grade?.feedback || "Keep the original function name.","bad");
      }
    } catch (error) {
      if (!closed && revision === ticket) output("Couldn’t finish that run",String(error),"bad");
    } finally {
      if (!closed) working(false);
    }
  }

  button(".trace").onclick = () => void run("trace");
  button(".verify").onclick = () => void run("fix");
  button(".restore").onclick = () => {
    if (editor.get() !== c.broken && confirm("Replace your edits with Pip’s original function?")) editor.set(c.broken);
  };
  button(".stop").onclick = () => o.runner.stop();
  button(".back").onclick = o.book;
  button(".codex-link").onclick = () => o.codex(c.page);
  button(".close").onclick = o.close;
  root.addEventListener("bench:destroy", () => {
    closed = true;
    if (busy) o.runner.stop();
    editor.view.destroy();
  },{once:true});
  change(fixing);
  const leaveLesson = warmup({root,key,codex:o.codex,
    fresh:!fixing && !Object.hasOwn(log.inputs,c.id) && !evidence()});
  root.addEventListener("bench:destroy",leaveLesson,{once:true});
  return root;
}
