import { store } from "../state.ts";
import { lifeSave } from "../life/save.ts";
import { sfx, play } from "../game/audio.ts";
import { el, esc, md } from "../ui/md.ts";
import { icon } from "../ui/icons.ts";
import { itemSprite } from "../ui/sprites.ts";
import { codexById } from "../content/codex.ts";
import { CARDS, type Idea } from "./cards.ts";
import { foundation, prerequisites, remaining, type StudyLog } from "./course.ts";
import "./warmup.css";

interface Options {
  root: HTMLElement;
  key: string;
  /** Replays, existing drafts and revisits still have the Lesson button. */
  fresh: boolean;
  codex(page:string): void;
  pause?(): void;
}

// The original editor stays mounted. Its draft, caret and any replay beneath
// this lesson survive an explanation or a trip to the full Codex.
export function warmup({root, key, fresh, codex, pause}:Options) {
  const all = prerequisites(key);
  if (!all.length) return () => {};
  const head = root.querySelector<HTMLElement>(".modal-head")!;
  const label = head.querySelector(".steps[role=tablist]") ? "Warm-up" : "Lesson";
  const button = el<HTMLButtonElement>(`<button class="btn small line study-open">${label}</button>`);
  const cover = el(`<section class="study-cover" tabindex="-1" aria-label="Python lesson" hidden></section>`);
  const content = root.querySelector<HTMLElement>(".bench-body,.order-body,.wild-body")!;
  head.insertBefore(button,head.querySelector(".close"));
  root.append(cover);

  const known = foundation(store.data);
  const unseen = remaining(key,known);
  let sequence: readonly Idea[] = unseen;
  let pos = 0;
  const answered = new Set<Idea>();
  const mistakes = new Map<Idea,Set<string>>();

  function release() {
    content.inert = false;
    root.classList.remove("learning");
    cover.hidden = true;
    button.setAttribute("aria-expanded","false");
  }
  function finish() {
    release();
    button.focus({preventScroll:true});
    play("page",{vol:.33});
  }
  function show(steps: readonly Idea[], review = false) {
    if (!steps.length) return;
    pause?.();
    if (review) {
      answered.clear();
      mistakes.clear();
    }
    // Review opens at the first gap, or the most specific idea on a replay.
    const firstGap = steps.findIndex(id => !known.has(id));
    pos = review ? (firstGap < 0 ? steps.length - 1 : firstGap) : 0;
    sequence = steps;
    cover.hidden = false;
    root.classList.add("learning");
    content.inert = true;
    button.setAttribute("aria-expanded","true");
    draw();
    if (root.isConnected) cover.focus({preventScroll:true});
  }
  function draw() {
    const id = sequence[pos], c = CARDS[id];
    const solved = answered.has(id);
    const wrong = mistakes.get(id);
    const n = (id.length + c.program.length) % 3;
    const options = [...c.alternatives];
    options.splice(n,0,c.answer);
    const last = pos === sequence.length-1;
    cover.innerHTML = `<div class="study-line">
        <span>${known.has(id)?"Review":"Before the challenge"} · ${pos+1} of ${sequence.length}</span>
        ${sequence === all && sequence.length > 1 ?
          `<select class="study-index" aria-label="Review an idea">${sequence.map((s,i)=>`<option value="${i}" ${i===pos?"selected":""}>${esc(CARDS[s].title)}</option>`).join("")}</select>` :
          `<div class="study-dots" aria-hidden="true">${sequence.map((s,i)=>`<i class="${i===pos?"here":answered.has(s)?"checked":""}"></i>`).join("")}</div>`}
        <button class="link skip">Go straight to the challenge ${icon("arrow")}</button>
      </div>
      <div class="study-panes">
        <article>
          <div class="eyebrow">${c.extension?"A new technique":"Python lesson"}</div>
          <h3>${esc(c.title)}</h3>
          <p>${md(c.teach)}</p>
          <button class="link study-page">${itemSprite("ui_book")} <span>${esc(codexById.get(c.page)!.title)}</span></button>
        </article>
        <div class="study-predict">
          <div class="eyebrow">What does this print?</div>
          <pre class="code dark">${esc(c.program)}</pre>
          <div class="study-options">${options.map((s,i)=>`<button class="opt ${solved&&i===n?"right":wrong?.has(s)?"wrong":""}" ${solved?"disabled":""}><code>${esc(s)}</code></button>`).join("")}</div>
        </div>
      </div>
      <div class="study-bottom">
        <button class="btn small line study-before" ${pos===0?"disabled":""}>‹ Back</button>
        <div class="study-response" aria-live="polite"></div>
        <button class="btn rune study-next" ${solved?"":"disabled"}>${last?"To the challenge":"Next idea"} ${icon("arrow")}</button>
      </div>`;
    const find = (s:string) => cover.querySelector<HTMLButtonElement>(s)!;
    const reply = cover.querySelector<HTMLElement>(".study-response")!;
    function explain(done:boolean) {
      reply.classList.toggle("correct",done);
      if (done) reply.innerHTML = `<b>Exactly.</b> ${md(c.why)}`;
      else if ((mistakes.get(id)?.size ?? 0) > 0) reply.innerHTML = `<b>Try again.</b> ${md(c.why)}`;
      else reply.textContent = "Predict the output. You can change your answer.";
    }
    explain(solved);
    const index = cover.querySelector<HTMLSelectElement>(".study-index");
    if (index) index.onchange = () => {
      pos = Number(index.value);
      draw();
      cover.querySelector<HTMLSelectElement>(".study-index")?.focus({preventScroll:true});
    };
    find(".study-page").onclick = () => codex(c.page);
    find(".skip").onclick = finish;
    find(".study-before").onclick = () => { if (pos > 0) { pos--; draw(); } };
    find(".study-next").onclick = () => {
      if (!answered.has(id)) return;
      if (last) { finish(); return; }
      pos++;
      play("page",{vol:.34});
      draw();
      cover.focus({preventScroll:true});
    };
    const choices = cover.querySelectorAll<HTMLButtonElement>(".study-options button");
    choices.forEach((b,i) => {
      b.onclick = () => {
        if (answered.has(id)) return;
        if (i !== n) {
          const tried = mistakes.get(id) ?? new Set<string>();
          tried.add(options[i]);
          mistakes.set(id,tried);
          b.classList.add("wrong");
          sfx.wrong();
          explain(false);
        } else {
          answered.add(id);
          known.add(id);
          const data = lifeSave<StudyLog>("study",()=>({understood:[]}));
          if (!data.understood.includes(id)) {
            data.understood.push(id);
            store.changed();
          }
          b.classList.add("right");
          choices.forEach(choice=>choice.disabled = true);
          sfx.right();
          explain(true);
          find(".study-next").disabled = false;
          find(".study-next").focus({preventScroll:true});
        }
        const bottom = cover.scrollHeight - cover.clientHeight;
        if (bottom>0) cover.scrollTop = bottom;
      };
    });
    cover.scrollTop = 0;
  }
  button.onclick = () => cover.hidden ? show(all,true) : finish();
  button.setAttribute("aria-expanded","false");
  const back = (e: KeyboardEvent) => {
    if (!cover.hidden && e.key==="Escape") {
      e.preventDefault();
      e.stopImmediatePropagation();
      finish();
    }
  };
  root.addEventListener("keydown",back,true);
  if (fresh && unseen.length) show(unseen);
  return () => {
    release();
    root.removeEventListener("keydown",back,true);
    cover.remove();
    button.remove();
  };
}
