import { checksFor, type Challenge } from "../content/types.ts";
import { codexById } from "../content/codex.ts";
import type { PythonRunner } from "../python/runner.ts";
import type { RunResult } from "../python/protocol.ts";
import { store } from "../state.ts";
import { sfx } from "../game/audio.ts";
import { renderBlocks } from "./blocks.ts";
import { createEditor } from "./editor.ts";
import { tracePanel } from "./trail-of-ink.ts";
import { hasLessonProgress, level, priorLesson } from "../guide/course.ts";
import { warmup } from "../guide/warmup.ts";
import { friendlyError } from "./errors.ts";
import { esc, md, el } from "./md.ts";
import { icon } from "./icons.ts";
import { portrait } from "./portrait.ts";
import { itemSprite } from "./sprites.ts";
import { modelOf, nameTag, toLine } from "./speakers.ts";

export interface BenchOptions {
  challenge: Challenge;
  stage: number;
  total: number;
  runner: PythonRunner;
  close(): void;
  openCodex(page: string): void;
  /** Called when the checks pass and the player chooses to build. */
  build(): void;
  /** Construction plans can be checked anywhere, even with an empty pack. */
  gather?(kind: "wood" | "stone"): void;
  indoors?: boolean;
  /** A village rune (src/life) rather than a building part. */
  village?: boolean;
  /** For a village rune: already solved before. */
  solved?: boolean;
}

type Tab = "story" | "learn" | "quiz" | "task";

/** A practice question (src/life/review) rides on its challenge: it opens on the task, has no quiz and its own words. */
export interface Practice {
  eyebrow: string;
  /** The button once the checks pass. */
  action: string;
  /** Every Check, passed or not. */
  onCheck(passed: boolean): void;
  /** The workbench closed (solved or not). */
  onClose?(): void;
}

/** The coding workbench for one challenge. */
export function workbench(o: BenchOptions): HTMLElement {
  const c = o.challenge;
  const pr = (c as Challenge & { practice?: Practice }).practice;
  const data = store.data;
  const root = el(`<div class="sheet modal bench" role="dialog" aria-label="${esc(c.title)}">
    <div class="modal-head">
      <span class="mark">${itemSprite("rune_stone")}</span>
      <div class="titles"><h2>${esc(c.title)}</h2><div class="eyebrow">${pr ? esc(pr.eyebrow) : o.village ? "Village rune" : `Part ${o.stage} of ${o.total}`} · ${esc(c.part)} <span class="topic-chip">${esc(c.topic)}</span></div></div>
      <nav class="steps" role="tablist"></nav>
      <button class="close" aria-label="Close">${icon("close")}</button>
    </div>
    <div class="bench-body">
      <div class="bench-left"><div class="tab-body"></div></div>
      <div class="bench-right dark">
        <div class="bench-tools">
          <span class="file">rune.py</span>
          <button class="btn line run" title="Run your program (Ctrl+Enter)">${icon("play")} Run</button>
          <button class="btn line trace" title="See each line and its variables">Trace</button>
          <button class="btn rune check" title="Check your program against the rune stone">${icon("check")} Check code</button>
          <button class="btn red stop" hidden>Stop</button>
          <span class="spacer"></span>
          <span class="py-status status-dot" role="status" tabindex="0"><span></span></span>
          <button class="btn quiet reset" title="Put the starter code back" aria-label="Reset to the starter code">${icon("reset")}</button>
        </div>
        <div class="editor-wrap"></div>
        <div class="results">
          <div class="feedback" aria-live="polite"></div>
          <div class="output">
            <div class="label">Your output</div>
            <div class="console" role="log" aria-label="Your output"><span class="dim">Press Run (or Ctrl+Enter) to see what your program prints.</span></div>
          </div>
        </div>
      </div>
    </div>
  </div>`);

  const tabs = root.querySelector<HTMLElement>(".steps")!;
  const body = root.querySelector<HTMLElement>(".tab-body")!;
  const consoleEl = root.querySelector<HTMLElement>(".console")!;
  const feedback = root.querySelector<HTMLElement>(".feedback")!;
  const runBtn = root.querySelector<HTMLButtonElement>(".run")!;
  const traceBtn = root.querySelector<HTMLButtonElement>(".trace")!;
  const checkBtn = root.querySelector<HTMLButtonElement>(".check")!;
  const status = root.querySelector<HTMLElement>(".py-status")!;
  root.querySelector(".close")!.addEventListener("click", o.close);
  const CHECK_LABEL = `${icon("check")} ${pr ? "Check" : "Check code"}`;
  const stopBtn = root.querySelector<HTMLButtonElement>(".stop")!;
  const plan = !pr && !o.village && !store.isDone(c.id);
  let disposed = false;
  stopBtn.onclick = () => o.runner.stop();
  if (pr) checkBtn.innerHTML = CHECK_LABEL;

  let pipImg = "";
  void portrait("pip").then((u) => {
    pipImg = u;
    root.querySelectorAll<HTMLImageElement>("img.pip").forEach((i) => (i.src = u));
  });
  const pipTag = () => `<img class="pip" alt="Pip" src="${pipImg}">`;

  // ---- left side tabs -------------------------------------------------------

  const labels: Record<Tab, string> = { story: "Story", learn: "Lesson", quiz: "Quick check", task: "Task" };
  let tab: Tab = pr || hasLessonProgress(data, c.id) ? "task" : "story";
  function drawTabs() {
    const held = tabs.contains(document.activeElement) || body.contains(document.activeElement);
    tabs.innerHTML = "";
    (Object.keys(labels) as Tab[]).filter((t) => !pr || t !== "quiz").forEach((t, i) => {
      const done = t === "quiz" && data.quiz[c.id];
      const b = el<HTMLButtonElement>(`<button class="step ${t === tab ? "on" : ""} ${done ? "seen" : ""}" role="tab" aria-selected="${t === tab}"><span class="num">${done ? icon("check") : i + 1}</span>${labels[t]}</button>`);
      b.addEventListener("click", () => show(t));
      tabs.append(b);
    });
    return held;
  }
  function show(t: Tab) {
    if (body.querySelector(".ink-trace")) editor.markStep(null);
    tab = t;
    root.dataset.stage = t;
    // one green button at a time: moving on, or, on the task, Check
    checkBtn.classList.toggle("rune", t === "task");
    checkBtn.classList.toggle("line", t !== "task");
    if (drawTabs()) tabs.querySelector<HTMLElement>(".on")!.focus();
    body.innerHTML = "";
    if (t === "story") story();
    else if (t === "learn") learn();
    else if (t === "quiz") quiz();
    else task();
    root.querySelector(".bench-left")!.scrollTop = 0;
  }
  function nextBtn(label: string, to: Tab) {
    const wrap = el(`<div class="next-step"><button class="btn rune">${label} ${icon("arrow")}</button></div>`);
    wrap.querySelector("button")!.addEventListener("click", () => show(to));
    return wrap;
  }
  function story() {
    const s = el(`<div class="story"></div>`);
    for (const raw of c.intro) {
      const line = toLine(raw);
      const row = el(`<div class="say">${line.who === "Pip" ? pipTag() : `<img alt="${esc(line.who)}">`}<div><div class="who">${esc(nameTag(line.who))}</div><p>${md(line.text)}</p></div></div>`);
      if (line.who !== "Pip") void portrait(modelOf(line.who)).then((u) => (row.querySelector("img")!.src = u));
      s.append(row);
    }
    body.append(s, nextBtn("Read the lesson", "learn"));
  }
  function learn() {
    const page = codexById.get(c.codex[0])!;
    const villageCourse = !pr && !o.village;
    body.append(el(`<div class="eyebrow">${villageCourse ? level(c) : "Lesson"}</div>`), el(`<h3 class="lesson-title">${esc(page.title)}</h3>`));
    const earlier = villageCourse && priorLesson(c);
    if (earlier) {
      const reuse = codexById.get(earlier.codex[0])!;
      const link = el(`<button class="link recap">${itemSprite("ui_book")} <span>${reuse === page ? "Revisit" : "Build on"} · ${esc(reuse.title)}</span></button>`);
      link.onclick = () => o.openCodex(reuse.id);
      body.append(link);
    }
    body.append(renderBlocks(page.blocks, o.runner));
    if (c.codex.length > 1) {
      const more = el(`<p class="also">Also useful: </p>`);
      c.codex.slice(1).forEach((id, i) => {
        const a = el(`<button class="link">${esc(codexById.get(id)!.title)}</button>`);
        a.addEventListener("click", () => o.openCodex(id));
        more.append(i ? ", " : "", a);
      });
      body.append(more);
    }
    body.append(pr ? nextBtn("On to the task", "task") : nextBtn("Try the quick check", "quiz"));
  }
  function quiz() {
    const q = c.quiz;
    const wrap = el(`<div class="quiz"><div class="eyebrow">Quick check</div><p class="q">${md(q.question)}</p><pre class="code">${esc(q.code)}</pre><div class="opts"></div><div class="why-slot"></div></div>`);
    const opts = wrap.querySelector<HTMLElement>(".opts")!;
    const slot = wrap.querySelector<HTMLElement>(".why-slot")!;
    const example = wrap.querySelector<HTMLElement>("pre")!;
    const tried = new Set<number>();
    // Scrub the actual example independently of the learner's work on the right.
    async function traceExample(button: HTMLButtonElement) {
      if (o.runner.isRunning || disposed) return;
      const free = busy();
      button.disabled = true;
      try {
        const res = await o.runner.run(q.code, [], { trace:true, files:c.files, timeoutMs:4500 });
        if (disposed || !button.isConnected) return;
        if (!res.steps?.length) {
          slot.innerHTML = `<div class="why">${md(q.why)}</div>`;
          return;
        }
        const lines = q.code.split("\n").map(s => el(`<span>${esc(s)}</span>`));
        example.replaceChildren(...lines.flatMap((line,i) => i ? ["\n",line] : [line]));
        const trace = tracePanel(res, {
          get: () => q.code,
          markStep: n => lines.forEach((line,i) => line.classList.toggle("quiz-line",i+1 === n)),
        }, () => {
          trace.remove();
          opts.hidden = slot.hidden = false;
          button.focus();
        });
        opts.hidden = slot.hidden = true;
        wrap.append(trace);
        trace.querySelector<HTMLButtonElement>(".after")?.focus({preventScroll:true});
        root.querySelector(".bench-left")!.scrollTop = 0;
      } catch {
        if (!disposed && button.isConnected) slot.innerHTML = `<div class="why">${md(q.why)}</div>`;
      } finally {
        button.disabled = false;
        free();
      }
    }
    // stable shuffle per challenge so the answer isn't always first
    const order = q.options.map((_, i) => i).sort((a, b) => ((a * 7 + c.id.length) % 5) - ((b * 7 + c.id.length) % 5));
    for (const i of order) {
      const b = el<HTMLButtonElement>(`<button class="opt">${esc(q.options[i])}</button>`);
      b.addEventListener("click", () => {
        if (i === q.answer) {
          b.classList.add("right");
          opts.querySelectorAll("button").forEach(option => option.disabled = true);
          sfx.right();
          data.quiz[c.id] = true;
          store.changed();
          slot.innerHTML = "";
          slot.append(el(`<div class="why good"><b>Right.</b> ${md(q.why)}</div>`), nextBtn("On to the task", "task"));
          drawTabs();
        } else {
          b.classList.remove("wrong");
          void b.offsetWidth;
          b.classList.add("wrong");
          sfx.wrong();
          slot.innerHTML = "";
          tried.add(i);
          const hint = tried.size > 1 ? md(q.why) : "Trace the example and watch what changes after each line. Then make another prediction.";
          const retry = el(`<div class="why"><b>Try again.</b> ${hint}<div class="quiz-help"><button class="btn small line">Trace example</button><button class="link">Read lesson</button></div></div>`);
          const trace = retry.querySelector<HTMLButtonElement>(".btn")!;
          trace.onclick = () => void traceExample(trace);
          retry.querySelector<HTMLButtonElement>(".link")!.onclick = () => o.openCodex(c.codex[0]);
          slot.append(retry);
          retry.scrollIntoView({block:"nearest"});
        }
      });
      opts.append(b);
    }
    body.append(wrap);
  }
  function task() {
    const t = el(`<div class="task"><h3 class="lesson-title">${esc(c.part)}</h3><ol class="task-list"></ol></div>`);
    const ol = t.querySelector("ol")!;
    // lines indented with spaces belong to the step above them
    for (const line of c.task) ol.append(el(`<li class="${/^\s/.test(line) ? "sub" : ""}">${md(line.trim())}</li>`));
    body.append(t);
    // starting files the program can open, read-only
    if (c.files && Object.keys(c.files).length) {
      const box = el(`<div class="files"><div class="label">${icon("scroll")} Files in the rune's folder</div></div>`);
      for (const [name, text] of Object.entries(c.files))
        box.append(el(`<details class="file-view"><summary><code>${esc(name)}</code><small>${text.split("\n").filter(Boolean).length} lines</small></summary><pre class="dark">${esc(text)}</pre></details>`));
      body.append(box);
    }
    if (plan) {
      const parts = (["wood", "stone"] as const).filter(k => c.cost[k]).map(k =>
        `<span class="${data[k] < c.cost[k] ? "short" : ""}">${itemSprite(k === "wood" ? "log_pile" : "rock_large")}${data[k]} / ${c.cost[k]} ${k}</span>`);
      body.append(el(`<div class="cost plan-cost">${parts.join("")}</div>`));
    }
    body.append(el(`<div class="aside">${icon("rune")}<span><b>Run</b> shows what your program does. <b>${pr ? "Check" : "Check code"}</b> tests it.${plan ? " You only spend materials when you build." : ""}</span></div>`));
    const h = el(`<div class="hints"><div class="label">Stuck?</div><div class="list"></div></div>`);
    const list = h.querySelector<HTMLElement>(".list")!;
    const drawHints = () => {
      list.innerHTML = "";
      const shown = data.hints[c.id] ?? 0;
      for (let i = 0; i < shown; i++) list.append(el(`<div class="hint"><span class="n">Hint ${i + 1}</span><span>${md(c.hints[i])}</span></div>`));
      if (shown < c.hints.length) {
        const b = el<HTMLButtonElement>(`<button class="btn line small">${icon("hint")} ${shown ? "Another hint" : "Show a hint"} <span style="opacity:.6">${shown + 1} of ${c.hints.length}</span></button>`);
        b.addEventListener("click", () => {
          data.hints[c.id] = shown + 1;
          store.changed();
          drawHints();
          list.querySelector<HTMLElement>("button")!.focus();
        });
        list.append(b);
      }
      const pages = el(`<p class="pages">Codex pages for this part: </p>`);
      c.codex.forEach((id, i) => {
        const a = el(`<button class="link">${esc(codexById.get(id)!.title)}</button>`);
        a.addEventListener("click", () => o.openCodex(id));
        pages.append(i ? " · " : "", a);
      });
      list.append(pages);
    };
    drawHints();
    body.append(h);
  }

  // ---- editor and running ---------------------------------------------------

  const editor = createEditor(
    root.querySelector<HTMLElement>(".editor-wrap")!,
    data.drafts[c.id] ?? c.starter,
    (code) => {
      data.drafts[c.id] = code;
      if (data.checked === c.id) delete data.checked;
      hideFeedback();
      if (body.querySelector(".ink-trace")) queueMicrotask(() => { if (!disposed) show(tab); });
      store.changed();
    },
    () => void run(),
  );
  root.querySelector(".reset")!.addEventListener("click", () => {
    if (editor.get() !== c.starter && !confirm("Put the starter code back? Your current code will be replaced.")) return;
    editor.set(c.starter);
    hideFeedback();
  });

  const unsub = o.runner.onStatus((s) => {
    status.firstElementChild!.textContent = s.state === "error" ? "Retry on run" : s.message;
    status.title = s.detail ?? s.message;
    status.setAttribute("aria-label", s.message);
    status.classList.toggle("ready", s.state === "ready");
  });
  root.addEventListener("bench:destroy", () => {
    disposed = true;
    if (!stopBtn.hidden) o.runner.stop();
    unsub();
    editor.view.destroy();
    store.changed();
    pr?.onClose?.();
  });

  function hideFeedback() {
    feedback.className = "feedback";
    feedback.innerHTML = "";
  }
  function showFeedback(kind: "good" | "retry" | "error", title: string, text: string, extra?: HTMLElement) {
    feedback.className = `feedback show ${kind}`;
    feedback.innerHTML = "";
    const box = el(`<div><b>${esc(title)}</b><div class="fb-text">${md(text)}</div></div>`);
    if (extra) box.append(extra);
    feedback.append(el(pipTag()), box);
    feedback.parentElement!.scrollTop = feedback.scrollTop = 0;
  }
  /** First solve: a gold "Solved!" stamp thumps onto the code slate in a burst of pixel sparks. */
  function celebrate() {
    root.querySelector(".solved-burst")?.remove();
    const sparks = Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2 + (i % 2) * 0.17;
      const r = 90 + (i % 3) * 38;
      return `<b style="--dx:${Math.round(Math.cos(a) * r)}px;--dy:${Math.round(Math.sin(a) * r * 0.7)}px;--c:var(--spark-${i % 3})"></b>`;
    }).join("");
    const burst = el(`<div class="solved-burst" aria-hidden="true">${sparks}<span class="solved-stamp">${itemSprite("rune_stone")}Solved!</span></div>`);
    root.querySelector(".editor-wrap")!.append(burst);
    setTimeout(() => burst.remove(), 2200);
  }
  function explainResult(res: RunResult, code: string): boolean {
    editor.markError(null);
    if (res.status === "interrupted") {
      showFeedback("retry", "Stopped", "Your code is still here. Edit it or run again when you’re ready.");
      return true;
    }
    if (res.status === "timeout") {
      showFeedback("retry", "That took too long", "Your program didn't finish in time. Is something repeating forever? Press Run to see what it prints.");
      return true;
    }
    if (res.status === "crashed") {
      showFeedback("retry", "Python had a hiccup", "The Python engine restarted. Press Run or Check again.");
      return true;
    }
    if (res.error) {
      const f = friendlyError(res.error, code);
      editor.markError(res.error.line);
      const extra = el(`<div></div>`);
      if (f.codex && codexById.has(f.codex)) {
        const a = el(`<button class="link">Read “${esc(codexById.get(f.codex)!.title)}” in the Codex</button>`);
        a.addEventListener("click", () => o.openCodex(f.codex!));
        extra.append(a);
      }
      showFeedback("error", `${f.title} (${res.error.type})`, f.explain, extra);
      return true;
    }
    return false;
  }
  function writeConsole(res: RunResult | null, live: string) {
    consoleEl.innerHTML = "";
    const text = res ? res.transcript.map((s) => s.text).join("") : live;
    if (res && !res.transcript.length && !res.error) consoleEl.append(el(`<span class="dim">(Your program ran but printed nothing.)</span>`));
    if (res) {
      for (const s of res.transcript) consoleEl.append(el(`<span class="${s.kind === "err" ? "err" : ""}">${esc(s.text)}</span>`));
    } else consoleEl.textContent = text;
  }

  /** Python has the floor: both buttons wait, and the one that was pressed gets the keyboard back. */
  function busy() {
    const held = document.activeElement as HTMLElement | null;
    runBtn.disabled = checkBtn.disabled = traceBtn.disabled = true;
    stopBtn.hidden = false;
    runBtn.hidden = true;
    return () => {
      stopBtn.hidden = true;
      runBtn.hidden = false;
      if (disposed) return;
      runBtn.disabled = checkBtn.disabled = traceBtn.disabled = false;
      if ((held === runBtn || held === checkBtn) && [held, document.body].includes(document.activeElement as HTMLElement)) held.focus();
    };
  }

  async function run(trace = false) {
    if (o.runner.isRunning) return;
    if (body.querySelector(".ink-trace")) show(tab);
    hideFeedback();
    const code = editor.get();
    const free = busy();
    consoleEl.innerHTML = "";
    let live = "";
    try {
      const res = await o.runner.run(code, [], {
        trace,
        timeoutMs: 5000,
        files: c.files,
        onStream: (kind, text) => {
          live += text;
          if (kind === "notice") consoleEl.append(el(`<span class="notice">${esc(text)}\n</span>`));
          else consoleEl.append(el(`<span class="${kind === "err" ? "err" : ""}">${esc(text)}</span>`));
          consoleEl.scrollTop = consoleEl.scrollHeight;
        },
      });
      if (disposed || code !== editor.get()) return;
      writeConsole(res, live);
      sfx.ran();
      explainResult(res, code);
      if (res.steps?.length) {
        body.replaceChildren(tracePanel(res, editor, () => show(tab)));
        root.querySelector(".bench-left")!.scrollTop = 0;
      } else if (trace && res.status === "ok") {
        showFeedback("retry", "Nothing to trace", "Add a line of Python. Comments don’t run.");
      }
    } catch (err) {
      consoleEl.textContent = String(err instanceof Error ? err.message : err);
    } finally {
      free();
    }
  }

  function passed(already: boolean, focus: boolean) {
    const missing = (["wood", "stone"] as const).filter(k => data[k] < c.cost[k]);
    const need = missing.map(k => `${c.cost[k] - data[k]} ${k}`).join(" and ");
    let act = pr ? pr.action : o.village ? `${icon("rune")} Wake the rune` : `${icon("hammer")} Build the ${esc(c.part.toLowerCase())}`;
    let detail = pr ? "Your program works, every way it was tried." : o.village ? "Your program works. The rune is ready to wake." : "Your program works. The valley is ready to build.";
    let accept = o.build;
    if (already) {
      act = "Close";
      detail = "Still correct. Nicely done.";
      accept = o.close;
    } else if (plan && o.indoors) {
      detail = "Plan saved. Head outside and open the chapter sign to build.";
      act = "Keep my plan";
      accept = o.close;
    } else if (plan && missing.length) {
      detail = `Plan saved. Bring ${need} to build.`;
      act = `Find ${missing[0]} ${icon("arrow")}`;
      accept = () => o.gather?.(missing[0]);
    }
    const b = el<HTMLButtonElement>(`<button class="btn gold">${act}</button>`);
    const checked = editor.get();
    b.onclick = () => { if (!disposed && editor.get() === checked) accept(); };
    showFeedback("good", focus ? "The rune stone glows!" : "Your code passed", detail, b);
    if (focus) b.focus();
  }

  async function check() {
    if (o.runner.isRunning) return;
    if (body.querySelector(".ink-trace")) show(tab);
    hideFeedback();
    const code = editor.get();
    data.drafts[c.id] = code;
    store.changed();
    const free = busy();
    checkBtn.textContent = "Checking…";
    try {
      const res = await o.runner.run(code, [], { timeoutMs: 6000, tests: checksFor(c), files: c.files });
      if (disposed || code !== editor.get()) return;
      writeConsole(res, "");
      if (explainResult(res, code)) {
        sfx.fail();
        pr?.onCheck(false);
        return;
      }
      pr?.onCheck(!!res.grade?.passed);
      if (res.grade?.passed) {
        const already = o.village ? !!o.solved : store.isDone(c.id);
        if (already) sfx.pass();
        else {
          sfx.solved();
          celebrate();
        }
        if (plan) {
          data.checked = c.id;
          store.changed();
        }
        passed(already, true);
      } else {
        if (data.checked === c.id) { delete data.checked; store.changed(); }
        sfx.fail();
        showFeedback("retry", "Not quite yet", res.grade?.feedback || "Something doesn't match the task yet. Read the task again.");
      }
    } catch (err) {
      if (!disposed) showFeedback("error", "Python couldn’t start", o.runner.status.state === "error"
        ? "Press Check code again to retry. Your program is still here."
        : err instanceof Error ? err.message : String(err));
    } finally {
      free();
      checkBtn.innerHTML = CHECK_LABEL;
    }
  }
  runBtn.addEventListener("click", () => void run());
  traceBtn.addEventListener("click", () => void run(true));
  checkBtn.addEventListener("click", () => void check());

  show(tab);
  if (o.village && !pr) {
    const leaveLesson = warmup({root,key:c.id,codex:o.openCodex,fresh:!o.solved && !hasLessonProgress(data,c.id)});
    root.addEventListener("bench:destroy",leaveLesson,{once:true});
  }
  if (plan && data.checked === c.id && data.drafts[c.id] !== undefined) passed(false, false);
  else if (tab === "task") setTimeout(() => { if (root.isConnected && !root.classList.contains("learning")) editor.focus(); }, 50);
  return root;
}
