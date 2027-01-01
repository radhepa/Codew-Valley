import { BUILDINGS } from "../content/index.ts";
import { PEOPLE } from "../content/people/index.ts";
import { TRAVELLING_PIP } from "../content/people/traveller.ts";
import type { Person } from "../content/types.ts";
import { bond, early, hearts, MOMENTS, talkedToday, waiting } from "../friends.ts";
import { heartCost, heartTotal, MAX_HEARTS } from "../heart-curve.ts";
import { isWizard } from "../content/people/order.ts";
import { towerOpen } from "../order/journal.ts";
import { ASHA } from "../content/people/orchard_keeper.ts";
import { store } from "../state.ts";
import { wildsOpen } from "../acts.ts";
import { icon } from "./icons.ts";
import { esc, el } from "./md.ts";
import { knownLoves } from "../life/gifts.ts";
import { item } from "../life/items.ts";
import { portrait } from "./portrait.ts";
import { itemSprite } from "./sprites.ts";

/** A row of hearts, filled up to h. */
export function heartRow(h: number, cls = ""): string {
  let s = "";
  for (let i = 0; i < MAX_HEARTS; i++) s += itemSprite(i < h ? "ui_heart" : "ui_heart_empty");
  return `<span class="hearts ${cls}" title="${h} of ${MAX_HEARTS} hearts">${s}</span>`;
}

const SILHOUETTE = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="24" r="12"/><path d="M12 60c0-12 9-20 20-20s20 8 20 20z"/></svg>`;

/** The Friends journal: everyone you've met, your hearts, what you've learned about them. */
export function friendsBook(close: () => void, location: (model: string) => string, travelling = false): HTMLElement {
  const root = el(`<div class="sheet modal friends" role="dialog" aria-label="Friends">
    <div class="modal-head">
      <span class="mark">${itemSprite("ui_heart")}</span>
      <div class="titles"><h2>Friends</h2><div class="eyebrow">Your friends in the valley</div></div>
      <button class="close" aria-label="Close">${icon("close")}</button>
    </div>
    <div class="friends-body">
      <nav class="friends-list"></nav>
      <main class="friend-page"></main>
    </div>
  </div>`);
  root.querySelector(".close")!.addEventListener("click", close);
  const list = root.querySelector<HTMLElement>(".friends-list")!;
  const page = root.querySelector<HTMLElement>(".friend-page")!;
  const met = (p: Person) => bond(p.id).met;
  const people = PEOPLE.filter(p => isWizard(p.id) ? towerOpen() : p.id !== ASHA.id || wildsOpen(store.data)).map(p => travelling && p.id === "pip" ? TRAVELLING_PIP : p);
  let current = people.find(met) ?? people[0];

  const arrives = (p: Person) => isWizard(p.id) ? "Lives at the wizards’ tower" : `Arrives with ${BUILDINGS.find((b) => b.id === p.home)?.name ?? "a later chapter"}`;

  function drawList() {
    list.innerHTML = "";
    for (const p of people) {
      const known = met(p);
      const b = el<HTMLButtonElement>(`<button class="${p === current ? "on" : ""} ${known ? "" : "unknown"}">
        <span class="face">${known ? `<img alt="">` : SILHOUETTE}</span>
        <span class="nm">${known ? esc(p.name) : "???"}</span>
        ${known ? heartRow(hearts(p.id), "mini") : `<small>${esc(arrives(p))}</small>`}
        ${known && waiting(p.id) ? `<span class="today ready" title="Has something to tell you">${icon("spark")}</span>` : known && talkedToday(p.id) ? `<span class="today" title="Talked today">${icon("check")}</span>` : ""}
      </button>`);
      if (known) void portrait(p.id).then((u) => u && (b.querySelector("img")!.src = u));
      b.addEventListener("click", () => {
        current = p;
        drawList();
        drawPage();
        list.querySelector<HTMLElement>(".on")!.focus();
      });
      list.append(b);
    }
  }

  function drawPage() {
    const p = current;
    page.innerHTML = "";
    if (!met(p)) {
      page.append(el(`<div class="stranger"><span class="window">${SILHOUETTE}</span><h3 class="lesson-title">Someone new</h3><p>You haven't met them yet. <b>${esc(arrives(p))}</b>.</p></div>`));
      return;
    }
    const h = hearts(p.id);
    const b = bond(p.id);
    const ready = waiting(p.id);
    const later = early(p.id);
    const along = h >= MAX_HEARTS || ready || later ? 1 : (b.points - heartTotal(h)) / heartCost(h + 1);
    const status = ready ? `${esc(p.name)} has something to tell you. Go and talk.` : later ? `${h} of ${MAX_HEARTS} hearts · ${esc(p.name)} has something to tell you, but not yet. It belongs later in the story.` : `${h} of ${MAX_HEARTS} hearts · ${talkedToday(p.id) ? "talked today" : "say hello today"}`;
    const moments = p.milestones.map((text, i) => i < b.milestones ? `<li><b>${i * 2 + 2}</b><p>${esc(text)}</p></li>`
      : `<li class="locked"><b>${i * 2 + 2}</b><p>${i === b.milestones && ready ? "Waiting to be told." : "Not yet."}</p></li>`).join("");
    const loves = knownLoves(p.id).map((id) => item(id)?.name ?? id);
    const locked = (need: number) => `<p class="locked">${icon("lock")} Reach ${need} hearts to learn this.</p>`;
    const card = el(`<article>
      <header class="friend-head">
        <span class="window"><img alt=""></span>
        <div>
          <h3 class="lesson-title">${esc(p.name)}</h3><div class="eyebrow">${esc(p.title)}</div>
          <div class="pts" data-place>${esc(location(p.id))}</div>
          ${heartRow(h)}
          <div class="heart-bar${ready ? " ready" : ""}" role="img" aria-label="${Math.round(along * 100)}% of the way to the next heart"><i style="width:${along * 100}%"></i></div>
          <div class="pts">${status}</div>
        </div>
      </header>
      <div class="traits">${p.traits.map((t) => `<span>${esc(t)}</span>`).join("")}</div>
      <section><div class="label">Likes</div>${h >= 2 ? `<p>${p.likes.map(esc).join(" · ")}</p>` : locked(2)}</section>
      <section><div class="label">Dislikes</div>${h >= 4 ? `<p>${p.dislikes.map(esc).join(" · ")}</p>` : locked(4)}</section>
      <section><div class="label">What they wish for</div>${h >= 6 ? `<p>${esc(p.want)}</p>` : locked(6)}</section>
      ${loves.length ? `<section><div class="label">Gifts they loved</div><p>${loves.map(esc).join(" · ")}</p></section>` : ""}
      <section><div class="label">Moments · ${b.milestones} of ${MOMENTS}</div><ol class="moments">${moments}</ol></section>
      <p class="how">Friendship takes its time, and each heart takes a little longer than the last. Say hello every day, answer their questions in a way that suits them, give them a gift now and then, and help build their home. Every second heart is a moment. When one is ready, go and talk to them. They’ll tell you something, and send you off with a parcel.</p>
    </article>`);
    void portrait(p.id).then((u) => u && (card.querySelector("img")!.src = u));
    page.append(card);
  }

  drawList();
  drawPage();
  // The day keeps turning while the journal is open.
  const timer = window.setInterval(() => {
    if (!root.isConnected) return clearInterval(timer);
    const line = page.querySelector("[data-place]");
    if (line) line.textContent = location(current.id);
  }, 1000);
  return root;
}
