import type { RunResult } from "../python/protocol.ts";
import type { CodeEditor } from "./editor.ts";
import { el, esc } from "./md.ts";
import { icon } from "./icons.ts";
import "./study.css";

/** Scrub a finished run. Stepping never runs the code (or its side effects) again. */
export function tracePanel(result: RunResult, editor: Pick<CodeEditor, "get" | "markStep">, back: () => void) {
  const steps = result.steps!;
  const root = el(`<section class="ink-trace" aria-label="Python trace">
    <header><h3>Follow the ink</h3><button class="link" type="button">Done</button></header>
    <div class="ink-bar">
      <button class="btn line small before" aria-label="Previous step">${icon("arrow")}</button>
      <input type="range" min="1" max="${steps.length}" step="1" value="1" aria-label="Trace step">
      <button class="btn rune small after" aria-label="Next step">${icon("arrow")}</button>
    </div>
    <div class="ink-readout" aria-live="polite"></div>
    ${result.limited ? '<p>Paused at 320 steps. Check the loop condition or choose Run to let it go further.</p>' : ""}
  </section>`);
  const before = root.querySelector<HTMLButtonElement>(".before")!;
  const after = root.querySelector<HTMLButtonElement>(".after")!;
  const slider = root.querySelector<HTMLInputElement>("input")!;
  const readout = root.querySelector<HTMLElement>(".ink-readout")!;
  const lines = editor.get().split("\n");
  const printed = Array.from(result.output);
  function draw(n: number) {
    const i = Math.max(0, Math.min(steps.length - 1, n));
    const s = steps[i], prev = steps[i - 1];
    before.disabled = i === 0;
    after.disabled = i === steps.length - 1;
    slider.value = String(i + 1);
    const module = s.scope === "<module>";
    const scope = module ? "Main program" : `Inside ${esc(s.scope)}`;
    const label = s.event === "line" ? `Before line ${s.line}` :
      s.event === "exception" ? `${esc(s.detail)} on line ${s.line}` :
      prev?.event === "exception" && prev.scope === s.scope ? "Leaving after an error" :
      module ? "Program finished" : `Returns ${esc(s.detail)}`;
    const vars = Object.entries(s.variables);
    const text = printed.slice(0, s.printed).join("");
    readout.innerHTML = `<div class="eyebrow">Step ${i + 1} / ${steps.length} · ${scope}</div>
      <h3>${label}</h3>
      ${s.event === "line" ? `<pre class="ink-source">${esc(lines[s.line - 1]?.trim() || "")}</pre>` : ""}
      <h4>Values now</h4>
      ${vars.length ? `<dl>${vars.map(([key, value]) => {
        const changed = !prev || prev.scope !== s.scope || prev.variables[key] !== value;
        return `<div class="${changed ? "ink-change" : ""}"><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`;
      }).join("")}</dl>` : "<p>No local names yet.</p>"}
      <h4>Printed so far</h4>
      ${text ? `<pre class="ink-print">${esc(text.slice(-750))}</pre>` : "<p>Nothing yet.</p>"}`;
    editor.markStep(s.line);
  }
  before.onclick = () => draw(slider.valueAsNumber - 2);
  after.onclick = () => draw(slider.valueAsNumber);
  slider.oninput = () => draw(slider.valueAsNumber - 1);
  root.querySelector<HTMLButtonElement>("header button")!.onclick = () => {
    editor.markStep(null);
    back();
  };
  draw(0);
  return root;
}
