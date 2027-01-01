import { store } from "../state.ts";
import { icon } from "../ui/icons.ts";
import { el, esc } from "../ui/md.ts";
import { itemSprite } from "../ui/sprites.ts";
import { ORDER_SIGN } from "../order/emblems.ts";
import { towerOpen } from "../order/journal.ts";
import { wildsOpen } from "../acts.ts";
import { FOX_SIGN } from "../wilds/emblems.ts";
import { play } from "../game/audio.ts";
import picture from "./logbook.svg";
import { adventures, findRoute, pinned, register, skills, type Home, type Route, type Task } from "./routes.ts";
import "./guide.css";

interface Options {
  resume: boolean;
  start(t: Task): void;
  codex(page: string): void;
  notes(): void;
  workshop(): void;
  close(): void;
}
const crests: Record<Home,string> = {
  village: itemSprite("rune_stone"), trails: FOX_SIGN, tower: ORDER_SIGN,
  repairs: itemSprite("signpost"), walks: itemSprite("ui_heart"),
  catches: `<img class="guide-cover" src="${picture}" alt="">`,
};
const activity: Record<Home,string> = {
  village:"Village", trails:"Trail", tower:"Duel", repairs:"Letter", walks:"Walk",
  catches:"Catch",
};
/** Nobody knows about the Lanternwild or the wizards until each act begins. */
const hidden = (home: string) => home === "tower" ? !towerOpen() : home === "trails" && !wildsOpen(store.data);
const known = (r: Route) => !hidden(r.id) ? r : r.id === "trails" ? {
  title: "The stone arch", note: "It doesn’t go anywhere. I’ve been watching it for three hundred years. Nothing has ever come out of it. Not even a bee. Let’s get on with the village.",
} : {
  title: "The old tower", note: "That one? Boarded up. Nobody’s home. Nobody’s been home for a very long time. Let’s get on with the village.",
};
const mark = `<img src="${picture}" alt="" class="guide-cover">`;

export const bookTab = `<button class="guide-tab" title="Pip’s Logbook · N" aria-label="Pip’s Logbook (N)" data-action="logbook">${mark}<b>N</b></button>`;

export function pin(r?: Route) {
  if (r) store.data.life.logbook = { pin:r.id };
  else delete store.data.life.logbook;
  store.changed();
}

export function trackedGoal(r: Route): string {
  const reg = register(store.data);
  const {play,lock} = reg.focus(r);
  const count = reg.count(r);
  const n = r.tasks.length;
  const msg = play ? lock ? `To unlock · ${play.place}` : `${activity[play.home]} · ${play.topic}` : "Every task here is complete.";
  const action = !play ? "More practice" : lock ? "Unlock next" : play.home === "walks" ? "Walk with Pip" : reg.draft(play) ? "Resume" : reg.needed(play) ? "Learn" : "Start";
  const nbar = Math.min(16,n);
  const bar = Array.from({length:nbar},(_,i) => `<i class="${i < Math.floor(count*nbar/n) ? "on" : i === Math.floor(count*nbar/n) ? "next" : ""}"></i>`).join("");
  return `<div class="eyebrow"><span>${esc(known(r).title)}</span><b>${count} / ${n}</b></div>
    <div class="goal">${esc(play?.title ?? "All done!")}</div><div class="sub">${esc(msg)}</div>
    <div class="plan-actions"><button data-action="follow" class="link">${icon("play")} ${action}</button>
    <button data-action="logbook" class="link"><kbd>N</kbd> Logbook</button>
    <button data-action="unpin" class="link">Unpin</button></div>
    <div class="progress">${bar}</div>`;
}

// Keep the last page while in game. Only the explicit pin is written to a village save.
let last: Route | undefined;
export function guide(o: Options) {
  const reg = register(store.data);
  const total = adventures.reduce((n,r) => n+r.tasks.length,0);
  const solved = adventures.reduce((n,r) => n+reg.count(r),0);
  let route = (o.resume ? last : undefined) ?? pinned(store.data) ?? last ?? adventures.find(r => reg.next(r)) ?? adventures[0];
  let tab = skills.includes(route) ? skills : adventures;

  const root = el(`<div class="sheet modal guide" role="dialog" aria-label="Pip’s Logbook">
    <div class="modal-head">
      ${mark}
      <div class="titles"><h2>Pip’s Logbook</h2><div class="eyebrow">${solved} of ${total} Python tasks complete</div></div>
      <button class="btn small line guide-notes">Notebook</button>
      <button class="btn small line guide-craft">Island workshop</button>
      <button class="close" aria-label="Close">${icon("close")}</button>
    </div>
    <div class="guide-spread">
      <section class="guide-left" aria-label="Contents">
        <div class="guide-tabs">
          <button data-tab="adventures">Adventures</button><button data-tab="skills">By skill</button>
        </div>
        <nav class="guide-index" aria-label="Routes"></nav>
      </section>
      <section class="guide-right">
        <header>
          <div><div class="eyebrow guide-tally"></div><h3></h3></div>
          <button class="btn small guide-pin"></button>
        </header>
        <p class="guide-note"></p>
        <div class="guide-tasks" aria-label="Activities"></div>
        <footer></footer>
      </section>
    </div>
  </div>`);
  const get = <T extends HTMLElement=HTMLElement>(s:string) => root.querySelector<T>(s)!;
  const index = get(".guide-index"), list = get(".guide-tasks"), footer = get("footer");
  const bookmark = get<HTMLButtonElement>(".guide-pin");
  const selected = () => pinned(store.data) === route;

  function paintPin() {
    bookmark.classList.toggle("rune",!selected());
    bookmark.classList.toggle("gold",selected());
    bookmark.setAttribute("aria-pressed",String(selected()));
    bookmark.innerHTML = selected() ? `${icon("check")} Pinned · Unpin` : "Pin to sign";
    for (const b of index.querySelectorAll<HTMLElement>("[data-route]")) {
      b.classList.toggle("marked",pinned(store.data)?.id === b.dataset.route);
    }
  }
  function contents() {
    for (const t of root.querySelectorAll<HTMLButtonElement>("[data-tab]")) {
      const page = t.dataset.tab === "skills" ? skills : adventures;
      t.setAttribute("aria-pressed",String(tab === page));
      t.onclick = () => {
        if (tab === page) return;
        tab = page;
        const mark = pinned(store.data);
        route = mark && tab.includes(mark) ? mark : tab[0];
        play("page",{vol:.37});
        contents();
      };
    }
    index.classList.toggle("by-skill",tab === skills);
    index.innerHTML = tab.map((r,i) => {
      const n = reg.count(r), all = n === r.tasks.length;
      return `<button data-route="${r.id}" class="${all ? "complete" : ""}">
        <span class="guide-seal">${tab === adventures ? crests[r.tasks[0].home] : all ? icon("check") : String(i+1).padStart(2,"0")}</span>
        <span>${esc(known(r).title)}</span>
        <small>${n}/${r.tasks.length}</small>
      </button>`;
    }).join("");
    index.querySelectorAll<HTMLButtonElement>("[data-route]").forEach(b => {
      b.onclick = () => {
        route = findRoute(b.dataset.route)!;
        play("page",{vol:.33});
        spread();
      };
    });
    spread();
  }

  function spread() {
    last = route;
    const page = route;
    const n = reg.count(route);
    const {target,lock,play} = reg.focus(route);
    for (const b of index.querySelectorAll<HTMLElement>("[data-route]")) {
      b.setAttribute("aria-current",String(b.dataset.route === route.id));
    }
    paintPin();
    get(".guide-tally").textContent = `${tab === adventures ? "Adventure" : "Practice"} · ${n} of ${page.tasks.length} complete`;
    get("h3").textContent = known(page).title;
    get(".guide-note").textContent = "“" + (page.id === "walks" && reg.open(page.tasks[0])
      ? n === 0 ? "Six lights, six little things I’ve never tried. Let’s start with the one nearest the water."
        : "I like how the beads click together when you run. Shall we go back to the spot where we found one?"
      : page.id === "village" && n === page.tasks.length
        ? "All those lines, and now a whole town! We can go back and try a new solution whenever you like." : known(page).note) + "”";
    list.innerHTML = page.tasks.map((t,i) => {
      const block = reg.gate(t);
      const complete = reg.done(t);
      const active = t === target;
      const status = block ? "Locked" : t.home === "walks" ? complete ? "Remember" : "Walk"
        : complete ? "Review" : reg.draft(t) ? "Resume" : reg.needed(t) ? "Learn" : "Start";
      return `<div class="guide-entry${active?" upcoming":""}${complete?" solved":""}${block?" blocked":""}">
        <button class="guide-go" data-i="${i}" data-key="${esc(t.key)}" ${block ? `aria-expanded="false" aria-label="${esc(t.title)} · Show how to unlock"` : ""}>
          <span class="guide-number">${complete ? icon("check") : block ? icon("lock") : i+1}</span>
          <span class="guide-name"><b>${esc(t.title)}</b>
            <small>${esc(tab === skills ? activity[t.home] : hidden(t.home) ? "Locked away" : t.place)} · ${esc(t.topic)}</small></span>
          <span class="guide-verb">${status}${block ? "" : icon("arrow")}</span>
        </button>
        <button class="guide-read" title="Read the Codex · ${esc(t.topic)}" aria-label="Read the Codex · ${esc(t.topic)}">${itemSprite("ui_book")}</button>
      </div>`;
    }).join("");
    const action = (t:Task) => t.home === "walks" ? "Go for a walk" : reg.draft(t) ? "Resume" : reg.needed(t) ? "Learn" : "Start";
    function offer(b = lock, task = play) {
      if (b) task = b.lead;
      const n = task && reg.needed(task);
      const note = b ? b.reason : n ? `Before the task · ${n} short lesson${n===1?"":"s"}` : task ? "Next up" : "Every task complete";
      footer.innerHTML = `<div><small>${esc(note)}</small><strong>${esc(task ? task.title : "Pick a row to revisit it.")}</strong></div>
        ${task ? `<button class="btn rune">${action(task)} ${icon("arrow")}</button>` : icon("spark")}`;
      const start = footer.querySelector("button");
      if (start && task) start.onclick = () => o.start(task);
    }
    offer();
    list.querySelectorAll<HTMLElement>(".guide-entry").forEach((row,i) => {
      const t = page.tasks[i];
      const go = row.querySelector<HTMLButtonElement>(".guide-go")!;
      go.onclick = () => {
        const b = reg.gate(t);
        if (!b) { o.start(t); return; }
        const active = go.getAttribute("aria-expanded") === "true";
        list.querySelector('[aria-expanded="true"]')?.setAttribute("aria-expanded","false");
        go.setAttribute("aria-expanded",String(!active));
        if (active) offer();
        else offer(b);
      };
      row.querySelector<HTMLButtonElement>(".guide-read")!.onclick = () => o.codex(t.page);
    });
    // Keep a late-game resume point in view without scrolling the game behind the book.
    requestAnimationFrame(() => {
      if (!root.isConnected || page !== route) return;
      index.querySelector('[aria-current="true"]')?.scrollIntoView({block:"nearest"});
      list.scrollTop = 0;
      list.querySelector(".upcoming")?.scrollIntoView({block:"nearest"});
    });
  }

  root.addEventListener("keydown",e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key.toLowerCase() === "n") {
      if (!e.repeat) o.close();
      e.preventDefault();
      return;
    }
    const source = e.target as HTMLElement;
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    const onList = list.contains(source);
    const buttons = Array.from((onList ? list : index).querySelectorAll<HTMLButtonElement>(onList ? ".guide-go" : "[data-route]"));
    const pos = onList ? buttons.findIndex(b => b.closest(".guide-entry")?.contains(source)) : tab.indexOf(route);
    const button = buttons[pos + (e.key === "ArrowUp" ? -1 : 1)];
    if (button) {
      if (!onList) button.click();
      button.focus();
    }
    e.preventDefault();
  });
  bookmark.onclick = () => {
    pin(selected() ? undefined : route);
    paintPin();
    play("page",{vol:.44});
  };
  get(".guide-notes").onclick = o.notes;
  get(".guide-craft").onclick = o.workshop;
  get(".close").onclick = o.close;
  contents();
  return root;
}
