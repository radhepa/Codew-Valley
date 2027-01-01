import { BUILDINGS } from "../content/index.ts";
import type { Building, Challenge, Chronicle } from "../content/types.ts";
import type { PythonRunner } from "../python/runner.ts";
import { showTitle, villageMenu } from "./menu.ts";
import { store } from "../state.ts";
import { sfx } from "../game/audio.ts";
import { music } from "../game/music.ts";
import { soundscape } from "../game/soundscape.ts";
import type { Resource, World } from "../game/world.ts";
import { codexBook } from "./codexbook.ts";
import { esc, md, el } from "./md.ts";
import { icon } from "./icons.ts";
import { expression } from "../game/face.ts";
import { portrait } from "./portrait.ts";
import { modelOf, nameTag, toLine, toLines, type Line } from "./speakers.ts";
import { workbench } from "./workbench.ts";
import { installUiSounds, soundButton } from "./sound-panel.ts";
import { personById } from "../content/people/index.ts";
import { TRAVELLING_PIP } from "../content/people/traveller.ts";
import type { Person } from "../content/types.ts";
import { answer, befriend, bond, chat, GAIN, hearts, meet, MOMENTS, shareMoment, shoulderTalk, waiting, type Gain } from "../friends.ts";
import { friendsBook, heartRow } from "./friendsbook.ts";
import { chronicleSheet } from "./chronicle.ts";
import { installLife } from "../life/index.ts";
import { FIRSTS } from "../life/firsts/runes.ts";
import { installFirsts } from "../life/firsts/index.ts";
import type { LifeApp, LifeRune } from "../life/context.ts";
import { itemSprite } from "./sprites.ts";
import { hint } from "./touch.ts";
import { bagSheet, giftPicker, itemIcon } from "../life/bagbook.ts";
import { canGift, give, knownLoves, parcel } from "../life/gifts.ts";
import { villageChat } from "../life/cooking/pantry.ts";
import { wrenOffer } from "../life/review/index.ts";
import { item } from "../life/items.ts";
import { markRune, runeSolved } from "../life/save.ts";
import "./plans.css";
import { fieldDesk, copyToDesk } from "./desk.ts";
import { FOLDED_MAP } from "./cartography.ts";
import { wayfinder } from "./wayfinder.ts";
import { lanternwild } from "../wilds/index.ts";
import { FOX_SIGN } from "../wilds/emblems.ts";
import { isGate } from "../wilds/paths.ts";
import { ashaAt, installShrine } from "../wilds/shrine.ts";
import { installChuck } from "../life/chuck.ts";
import { installSpire } from "../order/spire.ts";
import { arrival } from "../order/arrival.ts";
import { greeting as towerGreeting, order } from "../order/index.ts";
import { ledger, towerOpen } from "../order/journal.ts";
import { orchardLit, townBuilt, wildsOpen } from "../acts.ts";
import { asleep, onKnock } from "../wilds/home.ts";
import { HOME_LINES, LANTERN_LINES, TOWER_LINES } from "../content/interludes.ts";
import { COUNCIL, masterModel } from "../order/council.ts";
import { drops } from "../order/progress.ts";
import { LAST_PAGE, STORY } from "../order/story.ts";
import { isWizard } from "../content/people/order.ts";
import { restored } from "../wilds/journal.ts";
import { REGIONS } from "../wilds/paths.ts";
import { ASHA } from "../content/people/orchard_keeper.ts";
import { bookTab, guide, pin, trackedGoal } from "../guide/book.ts";
import { parts, pinned, register, type Task } from "../guide/routes.ts";
import { hasLessonProgress } from "../guide/course.ts";
import { catchMeOut } from "../guide/catch-game.ts";

const ICON: Record<Resource, string> = { wood: itemSprite("log_pile"), stone: itemSprite("rock_large") };
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/** Everything drawn over the 3D world: HUD, dialogue, menus. */
/** A part's name after "the": some already start with one. */
const bare = (part: string) => part.toLowerCase().replace(/^the /, "");

export class App {
  private ui = document.getElementById("ui")!;
  private world!: World;
  private modal: HTMLElement | null = null;
  /** Where the keyboard was before a sheet opened. */
  private opener: Element | null = null;
  private dialogEl: HTMLElement | null = null;
  private promptEl = el(`<div class="plate prompt" hidden></div>`);
  private resEls: Record<Resource, HTMLElement> = {} as never;
  private questEl = el(`<div class="plate quest" aria-live="polite"></div>`);
  private toastTimer = 0;
  private hudButtons!: HTMLElement;
  private greetings = new Map<string, () => boolean>();
  private hotkeys = new Map<string, () => void>();
  private visitFirst!: (index: number) => boolean;

  constructor(private runner: PythonRunner) {
    // Large screens draw the whole interface up to 16% bigger (style.css: zoom, --vw, --vh).
    const fit = () => {
      const room = Math.min((innerWidth - 1500) / 420, (innerHeight - 820) / 260);
      this.ui.style.setProperty("--ui", String(1 + 0.16 * Math.max(0, Math.min(1, room))));
    };
    fit();
    window.addEventListener("resize", fit);
  }

  /** The building being worked on: the first unfinished one (the last when all are done). */
  get building(): Building {
    const ready = BUILDINGS.filter((b) => b.challenges.length);
    return ready.find((b) => !this.finished(b)) ?? ready[ready.length - 1];
  }

  finished(b: Building) {
    return b.challenges.length > 0 && b.challenges.every((c) => store.isDone(c.id));
  }

  unlocked(b: Building) {
    const i = BUILDINGS.indexOf(b);
    return i === 0 || this.finished(BUILDINGS[i - 1]);
  }

  buildingOf(c: Challenge) {
    return BUILDINGS.find((b) => b.challenges.includes(c))!;
  }

  /** The next unsolved challenge, or null when every building is finished. */
  nextChallenge(): Challenge | null {
    return this.building.challenges.find((c) => !store.isDone(c.id)) ?? null;
  }

  stageCount(b = this.building) {
    return b.challenges.filter((c) => store.isDone(c.id)).length;
  }

  /** Parts built per building id, for the world. */
  progress(): Record<string, number> {
    return Object.fromEntries(BUILDINGS.map((b) => [b.id, this.stageCount(b)]));
  }

  /** Villagers who have arrived: at the start of their chapter, or once their building is done. */
  syncVillagers(welcome = false, finale = false) {
    void this.world.prepareSite(this.building.id).catch(err => console.warn("Chapter assets pending", err));
    if (!finale) this.world.travelWithPip(!this.nextChallenge());
    const arrived = new Set<string>();
    if (store.data.introSeen) meet("pip");
    for (const b of BUILDINGS)
      if (b.villager && (b.villager.arrives === "start" ? this.unlocked(b) : this.finished(b))) {
        meet(b.villager.model);
        arrived.add(b.id);
        if (welcome && b.villager.arrives === "start" && !this.finished(b) && !store.data.opened.includes(b.id))
          this.world.residents.introduce(b.id);
      }
    return this.world.syncVillage(new Set(BUILDINGS.filter(b => this.finished(b)).map(b => b.id)), arrived);
  }

  attach(world: World) {
    this.world = world;
    const res = el(`<div class="plate hud-res"></div>`);
    for (const k of ["wood", "stone"] as Resource[]) {
      const r = el(`<div class="res" title="${k}">${ICON[k]}<span class="v">0</span></div>`);
      this.resEls[k] = r;
      res.append(r);
    }
    const buttons = el(`<div class="hud-buttons">
      <button class="icon-btn map-btn" data-key="G" data-name="Valley map" data-short="Map" aria-label="Valley map">${FOLDED_MAP}</button>
      <button class="icon-btn bag-btn" data-key="B" data-name="Bag" data-short="Bag" aria-label="Bag">${itemSprite("ui_bag")}</button>
      <button class="icon-btn friends-btn" data-key="F" data-name="Friends" data-short="Friends" aria-label="Friends">${itemSprite("ui_heart")}<i class="news"></i></button>
      <button class="icon-btn codex-btn" data-key="C" data-name="Codex" data-short="Codex" aria-label="Codex">${itemSprite("ui_book")}</button>
      <button class="icon-btn mute-btn" data-key="M" data-name="Sound (M mutes)" data-short="Sound">${itemSprite("ui_bell")}</button>
      <button class="icon-btn menu-btn" data-key="Esc" data-name="Menu" data-short="Menu" aria-label="Menu">${itemSprite("signpost")}</button>
    </div>`);
    buttons.addEventListener("click", e => {
      if (world.hold && !(e.target as Element).closest(".mute-btn")) e.stopPropagation();
    }, true);
    buttons.querySelector(".menu-btn")!.addEventListener("click", () => this.openMenu());
    buttons.querySelector(".map-btn")!.addEventListener("click", () => this.openMap());
    this.hotkeys.set("g", () => this.openMap());
    buttons.querySelector(".codex-btn")!.addEventListener("click", () => this.openCodex());
    buttons.querySelector(".friends-btn")!.addEventListener("click", () => this.openFriends());
    buttons.querySelector(".bag-btn")!.addEventListener("click", () => this.openBag());
    this.hudButtons = buttons;
    const mute = buttons.querySelector<HTMLButtonElement>(".mute-btn")!;
    soundButton(mute, this.ui);
    installUiSounds(this.ui);
    soundscape.attach(world);
    this.promptEl.addEventListener("click", () => world.interact());
    this.questEl.addEventListener("click", e => {
      if (world.paused || world.hold) return;
      const action = (e.target as HTMLElement).closest("button")?.dataset.action;
      if (action === "lesson") this.lesson();
      if (action === "pip") this.talkPip();
      if (action === "walks") this.openMap(true);
      if (action === "wilds") this.openWilds();
      if (action === "order") this.openOrder({ guide: Math.min(drops(ledger()), COUNCIL.length - 1) });
      if (action === "asha") this.world.visit(ashaAt().inside ? "asha-home" : "orchard-asha");
      if (action === "logbook") this.openGuide();
      if (action === "unpin") pin();
      if (action === "follow") {
        const route = pinned(store.data);
        const task = route && register(store.data).focus(route).play;
        if (task) this.startTask(task);
        else this.openGuide();
      }
      if (action === "wood" || action === "stone") this.findSupply(action);
    });
    this.hotkeys.set("v", () => this.lesson());
    this.hotkeys.set("n", () => this.openGuide());
    this.hotkeys.set("p", () => this.openDesk());
    this.hotkeys.set("q", () => {
      if (world.withPip) this.talkPip();
      else if (!world.visit("pip")) this.toast("Pip is outside by the rune stone.");
    });
    this.hotkeys.set("h", () => { if (world.withPip) this.openMap(true); });
    this.ui.append(this.questEl, res, buttons, this.promptEl);
    store.on(() => this.drawHud());
    this.drawHud();
    this.syncVillagers(true);
    installShrine(world,()=>this.openWilds(),()=>this.talkAsha(),()=>this.openWilds());
    onKnock(()=>this.knockAsha());
    installChuck(world, () => void this.converse(personById.get("lord_vane")!));
    installSpire(world,{enter:()=>this.openOrder({atDoor:true}),shut:()=>this.toast("Boarded up, inside and out. Someone chalked **BACK SOON** on the door. The chalk is very old. There’s a gap underneath, about as wide as a small snake."),talk:i=>this.talkWizard(i)});
    this.hotkeys.set("o",()=>this.openOrder());
    this.trailsBtn = this.lifeApp().hudButton({ key:"l", title:"The Lanternwild", short:"Trails", icon:FOX_SIGN, onClick:()=>this.openWilds() });
    this.trailsBtn.hidden = !wildsOpen(store.data);
    installLife({ world, app: this.lifeApp() });
    this.visitFirst = installFirsts({world, app: this.lifeApp()});
    this.updateCharms();
    window.addEventListener("keydown", (e) => {
      if (e.key.toLowerCase() === "m" && !e.ctrlKey && !e.metaKey && !e.altKey &&
          !(e.target as HTMLElement).closest?.("input:not([type=range]), textarea, .cm-editor, [contenteditable=true]")) {
        if (!e.repeat) sfx.toggleMute();
        return;
      }
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.repeat && e.key.toLowerCase() === "n") return;
      if (e.key !== "Escape" && (e.target as HTMLElement).closest?.("input, textarea, .cm-editor, [contenteditable=true]")) return;
      if (world.hold && !this.modal && !this.dialogEl) return;
      if (e.key === "Escape") {
        if (this.modal) this.closeModal();
        else if (this.dialogEl) this.closeDialog();
        else this.openMenu();
      } else if (e.key.toLowerCase() === "c" && !this.modal && !this.dialogEl && !this.world.paused) this.openCodex();
      else if (e.key.toLowerCase() === "f" && !this.modal && !this.dialogEl && !this.world.paused) this.openFriends();
      else if (e.key.toLowerCase() === "b" && !this.modal && !this.dialogEl && !this.world.paused) this.openBag();
      else if (!this.modal && !this.dialogEl && !this.world.paused && this.hotkeys.has(e.key.toLowerCase())) this.hotkeys.get(e.key.toLowerCase())!();
    });
  }

  // ---- HUD ------------------------------------------------------------------

  private lesson() {
    const c = this.nextChallenge();
    if (c) this.openBench(c);
    else this.openRune();
  }

  private findSupply(kind: Resource) {
    this.closeModal();
    if (this.world.indoors) this.toast("Head outside to gather supplies.");
    else if (!this.world.seek(kind)) this.toast(`The ${kind === "wood" ? "grove" : "quarry"} needs a moment to grow back.`);
  }

  private updateCharms() {
    if (this.world.withPip) this.world.pipKeepsakes(FIRSTS.map(r => runeSolved(r.id) ? r.color : null));
  }

  private trailsBtn?: HTMLElement;

  private drawHud() {
    const d = store.data;
    if (this.trailsBtn) this.trailsBtn.hidden = !wildsOpen(d);
    for (const k of ["wood", "stone"] as Resource[]) this.resEls[k].querySelector(".v")!.textContent = String(d[k]);
    const news = Object.keys(d.friends).some(waiting);
    const friends = this.hudButtons.querySelector<HTMLElement>(".friends-btn")!;
    friends.classList.toggle("waiting", news);
    friends.ariaLabel = news ? "Friends. Someone has something to tell you" : "Friends";
    const next = this.nextChallenge();
    const done = this.stageCount();
    const total = this.building.challenges.length;
    const bar = this.building.challenges.map((c, i) => `<i class="${store.isDone(c.id) ? "on" : i === done ? "next" : ""}"></i>`).join("");
    let goal: string;
    let sub: string;
    const sealed = next && d.checked === next.id;
    const missing = next ? (["wood", "stone"] as const).filter(k => d[k] < next.cost[k]) : [];
    let action = "Review runes";
    // After the Observatory the sign follows the orchard, then the wizards' clock.
    const act = next ? null : !orchardLit(d) ? {
      name:"Act IV · The Lanternwild", goal:"Light the orchard", n:restored(), of:5, open:"wilds", key:"L",
      todo:`Follow Wick through ${REGIONS[restored()].name}`,
    } : !towerOpen() ? {
      name:"Act IV · The Lanternwild", goal:"The orchard is lit", n:5, of:5, open:"asha", key:"", todo:"Visit Asha at the Antler House",
    } : !ledger().finale ? {
      name:"Act V · The old tower", goal:"The Long Afternoon", n:drops(ledger()), of:COUNCIL.length, open:"order", key:"O",
      todo:drops(ledger()) < COUNCIL.length ? `Visit ${COUNCIL[drops(ledger())].name} at the tower` : "Call Old When",
    } : null;
    if (!next) {
      this.updateCharms();
      const collected = FIRSTS.filter(r => runeSolved(r.id)).length;
      goal = act?.goal ?? "Offby lives again";
      sub = (act ? `<button data-action="${act.open}" class="link">${act.key && hint(`<kbd>${act.key}</kbd> `, "")}${esc(act.todo)}</button><br>` : "") + `<button data-action="walks" class="link">${hint("<kbd>H</kbd>", "")} Pip’s Firsts · ${collected}/${FIRSTS.length} keepsakes</button>`;
    } else if (sealed) {
      goal = missing.length ? `Gather ${missing.map(k => `${next.cost[k] - d[k]} ${k}`).join(" and ")}` : `Build the ${esc(bare(next.part))}`;
      sub = missing.length ? `Your code passed. ${hint("Hold <kbd>E</kbd> to gather.", "Tap the tree or rock to gather.")}` : "Your code passed and the supplies are here.";
      action = missing.length ? "View plan" : "Build now";
    } else {
      goal = esc(next.title);
      sub = `${esc(next.topic)} · ${esc(next.part)}`;
      action = hasLessonProgress(d, next.id) ? "Resume code" : "Start lesson";
    }
    const chapter = ROMAN[BUILDINGS.indexOf(this.building)] ?? "";
    const track = !next ? `<button data-action="pip" class="link">${hint("<kbd>Q</kbd>", "")} Talk to Pip</button>`
      : missing[0] ? `<button data-action="${missing[0]}" class="link">${ICON[missing[0]]} Find ${missing[0]}</button>` : "";
    const route = pinned(d);
    const markup = bookTab + (route && route.id !== "village" ? trackedGoal(route) :
      `<div class="eyebrow"><span>${act?.name ?? `Chapter ${chapter} · ${esc(this.building.name)}`}</span><b>${act ? `${act.n} / ${act.of}` : `${done} / ${total}`}</b></div><div class="goal">${goal}</div><div class="sub">${sub}</div><div class="plan-actions"><button data-action="lesson" class="link">${hint("<kbd>V</kbd>", "")} ${action}</button>${track}</div><div class="progress">${act ? Array.from({length:act.of}, (_, i) => `<i class="${i < act.n ? "on" : i === act.n ? "next" : ""}"></i>`).join("") : bar}</div>`);
    if (markup !== this.lastGoal) {
      this.questEl.innerHTML = markup;
      this.lastGoal = markup;
    }
  }
  private lastGoal = "";

  prompt(label: string | null, x: number, y: number) {
    if (!label || this.modal || this.dialogEl) {
      this.promptEl.hidden = true;
      return;
    }
    this.promptEl.hidden = false;
    this.promptEl.innerHTML = `<kbd>E</kbd>${esc(label)}`;
    this.promptEl.style.left = `calc(${x}px / var(--ui))`;
    this.promptEl.style.top = `calc(${y}px / var(--ui))`;
  }

  gain(kind: Resource, x: number, y: number) {
    const next = this.nextChallenge();
    const short = next && !store.canAfford(next.cost);
    const yieldPerHit = this.finished(BUILDINGS[5]) ? 5 : this.finished(BUILDINGS[0]) ? 3 : 2;
    store.add(kind, yieldPerHit);
    const f = el(`<div class="float">+${yieldPerHit} ${ICON[kind]}</div>`);
    f.style.left = `calc(${x}px / var(--ui))`;
    f.style.top = `calc(${y}px / var(--ui))`;
    this.ui.append(f);
    setTimeout(() => f.remove(), 1000);
    const r = this.resEls[kind];
    r.classList.remove("bump");
    void r.offsetWidth;
    r.classList.add("bump");
    setTimeout(() => sfx.pickup(), 120);
    if (short && store.canAfford(next.cost)) this.toast(`Enough for the **${bare(next.part)}**! Open the chapter sign or visit the rune stone.`);
  }

  /** A toast when a friendship grows a heart, or someone has a moment to share. */
  private heartToast(g: Gain | null, extra = "") {
    if (!g || (g.after <= g.before && !g.ready)) return;
    const said = [g.after > g.before && `${g.after} ${g.after === 1 ? "heart" : "hearts"}`, g.ready && "has something to tell you", extra].filter(Boolean).join(" · ");
    const t = el(`<div class="plate toast heart-toast" role="status">${itemSprite("ui_heart")}<span><b>${esc(g.person.name)}</b> · ${esc(said)}</span></div>`);
    this.showToast(t, extra ? 5200 : 3600);
  }

  /** One toast at a time. It waits while a sheet is open, and joins the page only when seen so it is announced. */
  private showToast(t: HTMLElement, left: number) {
    this.ui.querySelector(".toast")?.remove();
    clearInterval(this.toastTimer);
    const tick = () => {
      if (this.ui.querySelector(":scope > .modal-back")) return;
      if (!t.isConnected) this.ui.append(t);
      if ((left -= 200) > 0) return;
      clearInterval(this.toastTimer);
      t.remove();
    };
    this.toastTimer = window.setInterval(tick, 200);
    tick();
  }

  toast(text: string) {
    const t = el(`<div class="plate toast" role="status">${icon("spark")}<span>${md(text)}</span></div>`);
    this.showToast(t, 3200);
  }

  // ---- dialogue ---------------------------------------------------------------

  /** Show lines one by one. Resolves when the last line is dismissed. */
  say(lines: Line[], finalButtons?: { label: string; cls?: string; action: () => void }[]): Promise<void> {
    this.closeDialog();
    this.world.paused = true;
    return new Promise((resolve) => {
      let i = 0;
      const box = el(`<div class="dialog plate" role="dialog" aria-live="polite">
        <div class="speaker"><img class="portrait" alt=""></div>
        <div class="talk"><div class="heading"><div class="who"></div><div class="head"></div></div><div class="text"></div><div class="next"></div></div>
      </div>`);
      this.dialogEl = box;
      this.ui.append(box);
      const img = box.querySelector<HTMLImageElement>("img")!;
      const who = box.querySelector<HTMLElement>(".who")!;
      const head = box.querySelector<HTMLElement>(".head")!;
      const text = box.querySelector<HTMLElement>(".text")!;
      const next = box.querySelector<HTMLElement>(".next")!;
      let typing = 0;
      let full = "";
      const finishTyping = () => {
        clearInterval(typing);
        typing = 0;
        text.innerHTML = md(full);
      };
      const step = () => {
        const line = lines[i];
        line.onShow?.();
        const active = i;
        const id = modelOf(line.who);
        const mood = expression(id, line.text);
        this.world.dialogue(id, mood, Math.max(1.45, line.text.length / 24));
        void portrait(id, mood).then((u) => {
          if (i === active && u) img.src = u;
        });
        img.alt = nameTag(line.who);
        const person = id === "pip" && this.world.withPip ? TRAVELLING_PIP : personById.get(id);
        who.textContent = nameTag(line.who);
        head.innerHTML = `<span>${person ? esc(person.title) : ""}</span>${person && bond(person.id).met ? heartRow(hearts(person.id)) : ""}`;
        full = line.text;
        // type the plain text, then swap in the formatted version
        const plain = full.replace(/\*\*|`/g, "");
        let n = 0;
        // the untyped rest already takes its place, so nothing moves while it types
        const rest = el(`<span style="visibility:hidden">${esc(plain)}</span>`);
        text.replaceChildren(rest);
        text.scrollTop = 0;
        clearInterval(typing);
        typing = window.setInterval(() => {
          n += 2;
          rest.textContent = plain.slice(n);
          text.replaceChildren(plain.slice(0, n), rest);
          if (n % 6 === 0) sfx.blip();
          if (n >= plain.length) finishTyping();
        }, 22);
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) finishTyping();
        next.innerHTML = "";
        const last = i === lines.length - 1;
        if (last && finalButtons) {
          for (const fb of finalButtons) {
            const b = el<HTMLButtonElement>(`<button class="btn ${fb.cls ?? ""}">${esc(fb.label)}</button>`);
            b.addEventListener("click", () => {
              this.closeDialog();
              resolve();
              fb.action();
            });
            next.append(b);
          }
        } else {
          const b = el<HTMLButtonElement>(last ? `<button class="btn">Okay</button>` : `<button class="btn quiet next-arrow" aria-label="Next">Next ${icon("arrow")}</button>`);
          b.addEventListener("click", advance);
          next.append(b);
        }
      };
      const advance = () => {
        if (typing) return finishTyping();
        i++;
        if (i >= lines.length) {
          this.closeDialog();
          resolve();
        } else step();
      };
      box.addEventListener("click", (e) => {
        if (!(e.target as HTMLElement).closest("button") && (typing || !finalButtons || i < lines.length - 1)) advance();
      });
      const key = (e: KeyboardEvent) => {
        if (this.dialogEl !== box) return window.removeEventListener("keydown", key);
        if ((e.key === "Enter" || e.key === " " || e.key.toLowerCase() === "e") && !(i === lines.length - 1 && finalButtons && !typing)) {
          e.preventDefault();
          advance();
        }
      };
      const bind = window.setTimeout(() => window.addEventListener("keydown", key), 50);
      box.addEventListener("dialog:close", () => {
        clearTimeout(bind);
        clearInterval(typing);
        window.removeEventListener("keydown", key);
        resolve();
      }, { once: true });
      step();
    });
  }

  private closeDialog() {
    if (!this.dialogEl) return;
    this.world.dialogue();
    this.dialogEl.dispatchEvent(new Event("dialog:close"));
    this.dialogEl.remove();
    this.dialogEl = null;
    if (!this.modal) this.world.paused = false;
  }

  // ---- modals -----------------------------------------------------------------

  private openMenu() {
    if (this.world.paused || this.world.hold || this.modal || this.dialogEl) return;
    this.openModal(villageMenu(() => this.closeModal(), () => this.openDesk(), () => this.openGuide()));
  }

  /** The top sheet takes the keyboard; whatever lies under it goes inert. */
  private settle(content?: HTMLElement) {
    const top = Array.from(this.ui.children).filter((n) => n.matches(".modal-back")).pop();
    for (const n of this.ui.children) (n as HTMLElement).inert = !!top && n !== top && !n.matches(".toast");
    if (!content) return;
    content.tabIndex = -1;
    content.setAttribute("aria-modal", "true");
    content.focus({ preventScroll: true });
  }

  private openModal(content: HTMLElement) {
    const opener = this.modal ? this.opener : document.activeElement;
    this.closeModal();
    this.opener = opener;
    this.closeDialog();
    this.world.paused = true;
    const back = el(`<div class="modal-back"></div>`);
    back.append(content);
    back.addEventListener("pointerdown", (e) => {
      if (e.target === back) this.closeModal();
    });
    this.ui.append(back);
    this.modal = back;
    this.world.studying = content.classList.contains("wilds") || content.classList.contains("bench")
      || content.classList.contains("desk") || content.classList.contains("order") || content.classList.contains("guide");
    this.promptEl.hidden = true;
    this.settle(content);
  }

  closeModal() {
    if (!this.modal) return;
    this.world.studying = false;
    this.modal.firstElementChild?.dispatchEvent(new Event("sheet:close"));
    this.modal.querySelectorAll(".bench").forEach((b) => b.dispatchEvent(new Event("bench:destroy")));
    this.modal.remove();
    this.modal = null;
    this.settle();
    if (this.opener?.isConnected) (this.opener as HTMLElement).focus({ preventScroll: true });
    if (!this.dialogEl) this.world.paused = false;
  }

  private openGuide(resume = false) {
    this.openModal(guide({
      resume,
      close: () => this.closeModal(), start: t => this.startTask(t), codex: p => this.openCodex(p),
      notes: () => this.openDesk(false), workshop: () => this.openWilds("workshop"),
    }));
  }

  private startTask(t: Task) {
    if (!register(store.data).open(t)) return;
    switch (t.home) {
      case "village": return this.openBench(parts[t.index]);
      case "repairs": return this.openDesk(true,t.index);
      case "catches": return this.openCatch(t.index);
      case "tower": return this.openOrder({trial:t.index});
      case "trails": return this.openWilds(t.index);
      case "walks":
        this.closeModal();
        if (!this.visitFirst(t.index)) this.toast("Head outside with Pip to start this walk.");
    }
  }

  private openCatch(index:number) {
    this.openModal(catchMeOut({
      runner:this.runner, index, close:()=>this.closeModal(), book:()=>this.openGuide(true),
      codex:page=>this.openCodex(page), next:i=>this.openCatch(i),
      friend:()=>this.heartToast(befriend("pip",GAIN.pipPart)),
    }));
  }

  openDesk(letters?: boolean, letter?: number) {
    this.openModal(fieldDesk({ runner: this.runner, close: () => this.closeModal(), codex: p => this.openCodex(p), letters, letter,
      thanks: id => this.heartToast(befriend(id, GAIN.letter)) }));
  }

  openOrder({atDoor=false,guide,trial}:{atDoor?:boolean;guide?:number;trial?:number}={}) {
    if(!towerOpen()){this.toast("The old tower is boarded up. Nobody has lived there for a very long time.");return;}
    const enter=()=>{
      if(atDoor){ledger().arrived=true;store.changed();}
      this.openModal(order({
        runner:this.runner,close:()=>this.closeModal(),codex:p=>this.openCodex(p),guide,trial,
        keepsakes:this.world.withPip?FIRSTS.map(r=>runeSolved(r.id)?r.color:null):null,
        talk:i=>{
          this.closeModal();
          const p=personById.get(masterModel(i))!;
          if(bond(p.id).met)void this.converse(p);else this.talkWizard(i);
        },
        scene:n=>void this.towerScene(n),
        won:(i,first,drop)=>{
          meet(masterModel(i));
          this.heartToast(befriend(masterModel(i),(first?GAIN.duel:0)+(drop?GAIN.drop:0)));
        },
      }));
    };
    if(atDoor&&!ledger().arrived&&!matchMedia("(prefers-reduced-motion: reduce)").matches)
      arrival(this.world,this.ui,enter);
    else enter();
  }

  private talkWizard(i:number) {
    const m=COUNCIL[i],p=personById.get(masterModel(i))!,first=!bond(p.id).met;
    meet(p.id);
    const lines:Line[]=[{who:p.name,text:first?m.hello:towerGreeting(ledger(),i)}];
    if(first&&this.world.withPip)lines.push({who:"Pip",text:"Hmph."});
    void this.say(lines,[
      {label:"Duel",cls:"rune",action:()=>this.openOrder({guide:i})},
      {label:"Let’s talk",cls:"gold",action:()=>void this.converse(p)},
      {label:"Goodbye",cls:"quiet",action:()=>{}},
    ]);
  }

  /** Act V, one scene after each drop. The last one follows the dawn and closes the Chronicle. */
  private async towerScene(n:number) {
    this.closeModal();
    await this.say(toLines(STORY[n].lines));
    if(n<STORY.length-1)this.openOrder({guide:Math.min(n+1,COUNCIL.length-1)});
    else await this.openChronicle(LAST_PAGE,"XIII");
  }

  /** What happens between the acts, in story order. Each part is told once. */
  private async news() {
    const {data} = store;
    const told = (id: string) => data.opened.includes(id) || (data.opened.push(id), store.changed(), false);
    if (townBuilt(data) && !told("wilds") && !restored() && !bond(ASHA.id).met) {
      meet(ASHA.id);
      await this.say(toLines(LANTERN_LINES));
    }
    if (!orchardLit(data)) return;
    if (!told("asha-home")) {
      await this.say(toLines(HOME_LINES));
      // Asha gets her evening. The wizards are news for a few minutes later, or the next visit.
      if (!data.opened.includes("order")) {
        this.quietUntil = performance.now() + 180_000;
        this.newsWhenFree(180_000);
      }
      return;
    }
    if (performance.now() >= this.quietUntil && !told("order")) await this.say(toLines(TOWER_LINES));
  }

  private quietUntil = 0;

  /** The next scene waits until nothing else is open. */
  private newsWhenFree(ms: number) {
    setTimeout(() => this.modal || this.dialogEl || this.world.hold || this.world.paused ? this.newsWhenFree(500) : void this.news(), ms);
  }

  private knockAsha() {
    void this.say([{who:ASHA.name,text:"Mm? Who’s that? I’m in bed. An actual bed! It’s got corners and everything. Come and find me in the morning. I’ll be out by the door."}]);
  }

  openWilds(trail?:number|"workshop") {
    if(!wildsOpen(store.data)){this.toast("An old stone arch. You can see straight through it, to more grass.");return;}
    meet(ASHA.id);
    const sheet=lanternwild({
      runner:this.runner, close:()=>this.closeModal(), codex:p=>this.openCodex(p),
      withPip:this.world.withPip, trail,
      onSolve:i=>{
        this.heartToast(befriend(ASHA.id,isGate(i)?40:12));
        return "";
      },
    });
    sheet.addEventListener("sheet:close",()=>this.newsWhenFree(600),{once:true});
    this.openModal(sheet);
  }

  private talkAsha() {
    const first = !bond(ASHA.id).met;
    meet(ASHA.id);
    const count = restored();
    const text = first
      ? "I’m Asha. The little thief with the bell is Wick. He’s made off with the last of the orchard lights. I need someone who can write him a path back through the **Lanternwild**."
      : count===5 ? "Five seals, one house and a fox who won’t use the small door. I’ve counted it all twice. Go on, put your ear against the wood. It hums."
      : count ? `${count} of the five seals. Come look at the new fruit on the arch. You can see the light right through the skin.`
      : "Want to try the arch? Call `step()` to walk a tile. He’ll take your instructions very seriously. Especially the wrong ones.";
    void this.say([{who:ASHA.name,text}],[
      {label:"Follow Wick",cls:"rune",action:()=>this.openWilds()},
      {label:"Let’s talk",cls:"gold",action:()=>void this.converse(ASHA)},
      {label:"Goodbye",cls:"quiet",action:()=>{}},
    ]);
  }

  openMap(walks = false) {
    this.openModal(wayfinder({
      world: this.world, current: this.building, close: () => this.closeModal(),
      walks, walk: this.visitFirst,
      lesson: () => this.lesson(), desk: () => this.openDesk(true),
      toast: text => this.toast(text),
    }));
  }

  openCodex(page?: string) {
    // The Codex opens on top of the workbench without closing it.
    const layer = el(`<div class="modal-back" style="z-index:40"></div>`);
    const opener = document.activeElement as HTMLElement | null;
    const book = codexBook(this.runner, page, () => close(), (title, code) => {
      if (!copyToDesk(title, code)) return false;
      close();
      this.openDesk();
      return true;
    });
    const close = () => {
      layer.remove();
      this.settle();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      window.removeEventListener("keydown", escape, true);
      if (!this.modal) this.world.paused = false;
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        close();
      }
    };
    layer.append(book);
    layer.addEventListener("pointerdown", (e) => { if (e.target === layer) close(); });
    window.addEventListener("keydown", escape, true);
    this.world.paused = true;
    this.ui.append(layer);
    this.settle(book);
  }

  // ---- rune stone ---------------------------------------------------------------

  openRune(view?: Building) {
    const b = view ?? this.building;
    const current = b === this.building && !this.finished(b);
    const next = current ? this.nextChallenge() : null;
    const done = this.stageCount(b);
    const root = el(`<div class="sheet modal rune-panel" role="dialog" aria-label="Rune stone">
      <div class="modal-head">
        <span class="mark">${itemSprite("rune_stone")}</span>
        <div class="titles"><h2>${esc(b.name)}</h2><div class="eyebrow">The rune stone · Chapter ${ROMAN[BUILDINGS.indexOf(b)] ?? ""}</div></div>
        <button class="close" aria-label="Close">${icon("close")}</button>
      </div>
      <div class="building-tabs" role="tablist"></div>
      <div class="build-body">
        <p class="blurb">${esc(b.blurb)} Each part is built by speaking Python to the stone.</p>
        <div class="next-slot"></div>
        <div class="stages" style="--rows:${Math.ceil(b.challenges.length / 2)}"></div>
      </div>
    </div>`);
    root.querySelector(".close")!.addEventListener("click", () => this.closeModal());
    const open = BUILDINGS.filter((x) => this.unlocked(x) && x.challenges.length);
    const tabs = root.querySelector<HTMLElement>(".building-tabs")!;
    if (open.length > 1) {
      for (const x of open) {
        const t = el<HTMLButtonElement>(`<button class="${x === b ? "on" : ""}" role="tab" aria-selected="${x === b}">${this.finished(x) ? icon("check") : ""}${esc(x.name)}</button>`);
        t.addEventListener("click", () => {
          if (x === b) return;
          this.openRune(x);
          this.modal?.querySelector<HTMLElement>(".building-tabs .on")?.focus();
        });
        tabs.append(t);
      }
    } else tabs.remove();
    const stages = root.querySelector<HTMLElement>(".stages")!;
    b.challenges.forEach((c, i) => {
      const cls = store.isDone(c.id) ? "done" : i === done ? "next" : "";
      const tag = store.isDone(c.id) ? "button" : "div";
      const tagText = store.isDone(c.id) ? "Revisit" : i === done && current ? "Next" : "";
      const s = el(`<${tag} class="stage ${cls}" ${tag === "button" ? `title="Revisit “${esc(c.title)}”"` : ""}><span class="n">${store.isDone(c.id) ? icon("check") : i + 1}</span><span class="what">${esc(c.part)}<small>${esc(c.topic)}</small></span>${tagText ? `<span class="tag">${tagText}</span>` : ""}</${tag}>`);
      if (tag === "button") s.addEventListener("click", () => this.openBench(c));
      stages.append(s);
    });
    const slot = root.querySelector<HTMLElement>(".next-slot")!;
    if (!next) {
      const card = el(`<div class="next-card"><div><div class="label">Complete</div><h3>${esc(b.name)} is finished</h3></div><p>Every part is built. Reopen any part below to practise it again.</p></div>`);
      if (b.chronicle) {
        const read = el<HTMLButtonElement>(`<button class="btn line">${icon("scroll")} Chronicle page ${ROMAN[BUILDINGS.indexOf(b)]}</button>`);
        read.addEventListener("click", () => this.openChronicle(b.chronicle!, ROMAN[BUILDINGS.indexOf(b)]));
        card.append(read);
      }
      slot.append(card);
    } else {
      const d = store.data;
      const cost = (["wood", "stone"] as Resource[])
        .filter((k) => next.cost[k] > 0)
        .map((k) => `<span class="${d[k] < next.cost[k] ? "short" : ""}" title="You have ${d[k]} ${k}">${ICON[k]} ${next.cost[k]} ${k}${d[k] < next.cost[k] ? ` · you have ${d[k]}` : ""}</span>`)
        .join("");
      const card = el(`<div class="next-card">
        <div class="label">Part ${done + 1} · ${esc(next.part)} · ${esc(next.topic)}</div>
        <h3>${esc(next.title)}</h3>
        <div class="cost">${cost || "<span>No materials needed</span>"}</div>
      </div>`);
      const caption = d.checked === next.id ? "View plan" : hasLessonProgress(d, next.id) ? "Resume" : "Begin";
      const btn = el<HTMLButtonElement>(`<button class="btn rune">${caption} ${icon("arrow")}</button>`);
      btn.addEventListener("click", () => this.openBench(next));
      card.append(btn);
      slot.append(card);
    }
    this.openModal(root);
    tabs.querySelector(".on")?.scrollIntoView({ block: "nearest", inline: "center" });
  }

  openBench(c: Challenge) {
    const list = this.buildingOf(c).challenges;
    const stage = list.indexOf(c) + 1;
    this.openModal(
      workbench({
        challenge: c,
        stage,
        total: list.length,
        runner: this.runner,
        close: () => this.closeModal(),
        openCodex: (p) => this.openCodex(p),
        build: () => void this.build(c, stage),
        gather: kind => this.findSupply(kind),
        indoors: !!this.world.indoors,
      }),
    );
  }

  private async build(c: Challenge, stage: number) {
    const b = this.buildingOf(c);
    const sheet = this.modal;
    try { await this.world.prepareSite(b.id); }
    catch {
      this.toast("The building could not load. Your plan and materials are safe. Try Build again.");
      return;
    }
    if (sheet !== this.modal) return;
    if (this.world.indoors || this.world.hold || this.nextChallenge() !== c || store.data.checked !== c.id || !store.complete(c.id, c.cost)) return;
    this.closeModal();
    this.world.paused = true;
    this.world.buildStage(b.id, stage);
    music.sting(this.finished(b) ? "finish" : "stage");
    const gains = [befriend("pip", GAIN.pipPart)];
    if (b.villager) gains.push(befriend(b.villager.model, GAIN.part + (this.finished(b) ? GAIN.finished : 0)));
    await new Promise((r) => setTimeout(r, matchMedia("(prefers-reduced-motion: reduce)").matches ? 380 : 3300));
    const lines: Line[] = [toLine(c.done)];
    gains.forEach((g) => this.heartToast(g));
    if (this.finished(b)) {
      if (b.villager?.arrives === "end") this.world.residents.introduce(b.id);
      const finale = b.id === "observatory" && !this.nextChallenge();
      await this.syncVillagers(true, finale);
      lines.push(...toLines(b.finale));
      if (finale) {
        lines.push({ who:"Pip", text:"Oh. I can see over the fence. I’ve been wondering what was on the other side of that fence for three hundred years.",
          onShow: () => this.world.travelWithPip(true, true) });
        lines.push({ who:"Pip", text:"It’s another fence! ...Go on. Go ON. I want to see what’s past that one." });
      }
      const after = BUILDINGS[BUILDINGS.indexOf(b) + 1];
      if (b.id === "tavern") lines.push({ who: "Bram", text: "I put a new edge on your tools. Three pieces a swing now. Mind your thumbs." });
      if (b.id === "forge") lines.push({ who: "Ingrid", text: "Forged a steel axe and pick for you. Five pieces a swing. Try them." });
      await this.say(lines);
      if (finale) {
        this.world.travelWithPip(true);
        this.toast("Pip rides with you now. Tap **Talk to Pip** whenever you want a word.");
      }
      if (b.villager?.arrives === "end") this.world.residents.introduce(b.id, 8);
      if (b.chronicle) await this.openChronicle(b.chronicle, ROMAN[BUILDINGS.indexOf(b)]);
      if (after?.challenges.length) await this.openChapter(after);
      else await this.news();
      return;
    }
    const next = this.nextChallenge()!;
    if (!store.canAfford(next.cost)) {
      lines.push({ who: "Pip", text: `Next up: the **${bare(next.part)}**. We'll need ${next.cost.wood ? `${next.cost.wood} wood` : ""}${next.cost.wood && next.cost.stone ? " and " : ""}${next.cost.stone ? `${next.cost.stone} stone` : ""}.` });
    } else lines.push({ who: "Pip", text: `We already have the materials for the **${bare(next.part)}**. Back to the rune stone whenever you're ready!` });
    await this.say(lines);
  }

  /** Dot's Chronicle page for a finished building; resolves when it is closed. */
  openChronicle(page: Chronicle, numeral: string) {
    return new Promise<void>((done) => {
      const sheet = chronicleSheet(page, numeral, () => this.closeModal());
      sheet.addEventListener("chronicle:closed", () => done(), { once: true });
      this.openModal(sheet);
      new MutationObserver((_, obs) => {
        if (!sheet.isConnected) {
          obs.disconnect();
          sheet.dispatchEvent(new Event("chronicle:closed"));
        }
      }).observe(this.ui, { childList: true });
    });
  }

  /** A new building's chapter begins: its villager arrives and tells their story once. */
  private async openChapter(b: Building) {
    await this.syncVillagers();
    if (store.data.opened.includes(b.id)) return;
    store.data.opened.push(b.id);
    store.changed();
    if (b.opening.length) await this.say(toLines(b.opening));
    if (b.villager?.arrives === "start") this.world.residents.introduce(b.id, 8);
  }

  /** After the title screen: carry on the story where the save left it. */
  resume() {
    const b = this.building;
    if (this.unlocked(b) && BUILDINGS.indexOf(b) > 0 && !store.data.opened.includes(b.id) && b.challenges.length) void this.openChapter(b);
    else {
      this.world.paused = false;
      void this.news();
    }
  }

  // ---- characters -------------------------------------------------------------

  openBag() {
    this.openModal(bagSheet(() => this.closeModal()));
  }

  /** Pick something from the bag for this villager; they react in dialogue. */
  private openGift(p: Person) {
    const sheet = giftPicker(p, new Set(knownLoves(p.id)), (id) => {
      this.closeModal();
      const r = give(p, id);
      if (!r) return;
      sfx.pass();
      void this.say([{ who: p.name, text: r.line }]).then(() => this.heartToast(r.gain));
    }, () => this.closeModal());
    this.openModal(sheet);
  }

  /** What village life (src/life) can use from the HUD and the dialogue. */
  private lifeApp(): LifeApp {
    return {
      ui: this.ui,
      toast: (text) => this.toast(text),
      gained: (id, n = 1) => this.itemToast(id, n),
      onTalk: (id, greet) => this.greetings.set(id, greet),
      say: (lines, buttons) => this.say(lines, buttons),
      openSheet: (sheet) => this.openModal(sheet),
      closeSheet: () => this.closeModal(),
      finished: (id) => {
        const b = BUILDINGS.find((x) => x.id === id);
        return !!b && this.finished(b);
      },
      partsBuilt: (id) => {
        const b = BUILDINGS.find((x) => x.id === id);
        return b ? this.stageCount(b) : 0;
      },
      openRune: (rune, onSolved) => this.openLifeRune(rune, onSolved),
      hudButton: (o) => {
        const b = el<HTMLButtonElement>(`<button class="icon-btn" data-key="${esc(o.key?.toUpperCase() ?? "")}" data-name="${esc(o.title)}" data-short="${esc(o.short ?? o.title.split(" ")[0])}" aria-label="${esc(o.title)}">${o.key === "j" ? itemSprite("golden_koi") : o.key === "k" ? itemSprite("wheat") : o.key === "r" ? itemSprite("bram_stew") : o.icon}</button>`);
        b.addEventListener("click", o.onClick);
        this.hudButtons.insertBefore(b, this.hudButtons.querySelector(".codex-btn"));
        if (o.key) {
          const key = o.key.toLowerCase();
          if (this.hotkeys.has(key)) throw new Error(`Duplicate shortcut ${key} for ${o.title}`);
          this.hotkeys.set(key, o.onClick);
        }
        return b;
      },
      befriend: (id, points) => this.heartToast(befriend(id, points)),
    };
  }

  /** "Got 3 × Trout", with the item's icon. */
  private itemToast(id: string, n: number) {
    const d = item(id);
    if (!d) return;
    const t = el(`<div class="plate toast item-toast" role="status">${itemIcon(d)}<span>Got ${n > 1 ? `${n} × ` : ""}<b>${esc(d.name)}</b></span></div>`);
    this.showToast(t, 2600);
  }

  /** The workbench on a village rune instead of a building part. */
  private openLifeRune(rune: LifeRune, onSolved: () => void) {
    this.openModal(
      workbench({
        challenge: rune,
        stage: 1,
        total: 1,
        runner: this.runner,
        close: () => this.closeModal(),
        openCodex: (p) => this.openCodex(p),
        build: () => {
          this.closeModal();
          markRune(rune.id);
          music.sting("stage");
          onSolved();
        },
        village: true,
        solved: runeSolved(rune.id),
      }),
    );
  }

  openFriends() {
    this.openModal(friendsBook(() => this.closeModal(), model => {
      if (model === ASHA.id) return !orchardLit(store.data) ? "At the Lanternwild arch" : asleep() ? "Asleep in the Antler House" : "Outside the Antler House";
      if (isWizard(model)) return "Outside the wizards’ tower";
      if (model === "pip") return this.world.withPip ? "On your shoulder" : "By the rune stone";
      if (model === "lord_vane") return "By Market Square";
      const b = BUILDINGS.find(b => b.villager?.model === model);
      return b ? this.world.residents.location(b.id) : "";
    }, this.world.withPip));
  }

  /**
   * Talk to someone: `before` (Pip's guidance, say) comes first, then a line
   * from their personality and, on the first chat of the day, maybe a question.
   */
  private async converse(p: Person, before: Line[] = [], extra: string[] = []) {
    meet(p.id);
    const m = shareMoment(p);
    if (m) return this.moment(p, m, before);
    const c = chat(p, extra);
    const duo = this.world.withPip ? shoulderTalk(p.id) : null;
    const lines = [...before, ...(duo ? toLines(duo) : c.lines.map((text) => ({ who: p.name, text })))];
    const talk = c.firstToday ? befriend(p.id, GAIN.talk) : null;
    // village life: a villager may share ingredients, or ask for (or take) a dish
    lines.push(...villageChat(p.id).map((text) => ({ who: p.name, text })));
    const q = c.question;
    if (!q) {
      // a gift can follow any chat that doesn't end in a question
      const gift = canGift(p.id) ? [{ label: "Give a gift", cls: "gold", action: () => this.openGift(p) }, { label: "Goodbye", cls: "quiet", action: () => {} }] : undefined;
      // Daria offers her daily question (src/life/review)
      const offer = wrenOffer(p.id);
      await this.say(lines, offer ? [offer, ...(gift ?? [{ label: "Goodbye", cls: "quiet", action: () => {} }])] : gift);
      this.heartToast(talk);
      return;
    }
    lines.push({ who: p.name, text: q.ask });
    await this.say(
      lines,
      q.choices.map((ch, i) => ({
        label: ch.label,
        cls: "line",
        action: () => {
          const g = answer(p, q, i);
          void this.say([{ who: p.name, text: ch.reply }]).then(() => this.heartToast(g && (g.ready || g.after > g.before) ? g : talk));
        },
      })),
    );
  }

  /** Every second heart: they tell you something they have been keeping, and send you off with a parcel. */
  private async moment(p: Person, m: NonNullable<ReturnType<typeof shareMoment>>, before: Line[]) {
    const got = parcel(p.id, m.n);
    await this.say([...before, { who: p.name, text: m.line, onShow: () => {
      music.sting(m.n === MOMENTS ? "finish" : "stage");
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const at = this.world.playerPos;
      at.y += 1.2;
      this.world.fx.sparkles(at, 14 + 6 * m.n, .8);
    } }]);
    this.heartToast(m.gain, [got.n && `${got.n} × ${item(got.id)!.name}`, `${got.supplies} wood and stone`].filter(Boolean).join(", "));
  }

  talkPip() {
    const next = this.nextChallenge();
    const d = store.data;
    const pip = personById.get("pip")!;
    if (!next) {
      void this.converse(TRAVELLING_PIP, [], BUILDINGS.at(-1)?.chatAfter ?? []);
      return;
    }
    const lines: Line[] = [];
    if (!store.canAfford(next.cost)) {
      const need: string[] = [];
      if (d.wood < next.cost.wood) need.push(`**${next.cost.wood - d.wood} more wood**`);
      if (d.stone < next.cost.stone) need.push(`**${next.cost.stone - d.stone} more stone**`);
      lines.push({ who: "Pip", text: `For the ${bare(next.part)} we need ${need.join(" and ")}.` });
      lines.push({ who: "Pip", text: "Trees grow west of the tavern and rocks sit to the east. Walk up close and press **E** (or click or tap them). They grow back, so don't worry!" });
    } else {
      lines.push({ who: "Pip", text: `We have everything for the ${bare(next.part)}. Speak to the rune stone right behind me!` });
    }
    if (bond("pip").heard % 3 === 2) lines.push({ who: "Pip", text: pipTips[(d.done.length + d.wood) % pipTips.length] });
    void this.converse(pip, lines);
  }

  talkVillager(id: string) {
    const b = BUILDINGS.find((x) => x.id === id);
    if (!b?.villager || this.greetings.get(id)?.()) return;
    const v = b.villager;
    // chapter lines from the building mix in with their everyday ones
    const extra = toLines(this.finished(b) ? b.chatAfter : b.chatDuring)
      .filter((l) => l.who === v.name)
      .map((l) => l.text);
    const p = personById.get(v.model);
    if (p) void this.converse(p, [], extra);
    else void this.say(extra.length ? extra.map((text) => ({ who: v.name, text })) : [{ who: v.name, text: "Lovely day for building, isn't it?" }]);
  }

  // ---- start ------------------------------------------------------------------

  titleScreen(onStart: () => void) {
    const chapter = "Chapter " + ROMAN[BUILDINGS.indexOf(this.building)] + " · " + this.building.name;
    showTitle(this.ui, this.world, this.runner, chapter, onStart);
  }

  async intro() {
    await this.say([
      { who: "Pip", text: "Oh! A visitor! Hello hello. Welcome to the valley. I'm **Pip**." },
      { who: "Pip", text: "This deed says the valley is yours now. It's a bit... empty. But it's full of possibility. And trees. Mostly trees." },
      { who: "Pip", text: "The valley's magic answers to the Old Tongue, **Python**. Speak it to the glowing rune stone and it builds things for you." },
      { who: "Pip", text: "Let’s build a tavern. Choose **Start lesson** on the chapter sign or come to my stone. The first spell takes just one line." },
      { who: "Pip", text: "You can write the spell before you find the wood. Walk with **WASD** and gather with **E**, or tap where you want to go. I’ll keep your code safe." },
    ]);
    store.data.introSeen = true;
    meet("pip");
    store.changed();
  }
}

const pipTips = [
  "Tip: in the workbench, **Run** shows what your program does. Run early, run often!",
  "Tip: if Python shows an error, I'll translate it. Fix one thing, then run again.",
  "Tip: every example in the Codex has a **Try it** button that runs it for real.",
  "Tip: stuck? Hints in the workbench go from a gentle nudge to almost the answer.",
  "Tip: scroll the mouse wheel, or pinch, to zoom the camera in and out.",
];
