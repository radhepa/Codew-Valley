import type { World } from "../game/world.ts";
import type { PythonRunner } from "../python/runner.ts";
import { store, GAME_TITLE, SHOWCASE } from "../state.ts";
import { savePanel } from "./saves.ts";
import { sfx } from "../game/audio.ts";
import { el, esc } from "./md.ts";
import { icon } from "./icons.ts";
import { buildPanel } from "./sound-panel.ts";
import { version } from "../../package.json";
import "./welcome.css";

function controls() {
  const panel = el(`<div class="bindings"></div>`);
  const entries = [
    ["W A S D", "Move · or click to walk"],
    ["Shift", "Run while moving"],
    ["E", "Talk, gather or interact"],
    ["V", "Current Python lesson"],
    ["N", "Pip’s Logbook · adventures and skills"],
    ["Q", "Find or talk to Pip"],
    ["H", "Pip’s Firsts · after the Observatory"],
    ["O", "Order of the Venom"],
    ["P", "Field Desk · code and repairs"],
    // the tools hanging on the rail: only the ones unlocked so far
    ...Array.from(document.querySelectorAll<HTMLElement>(".hud-buttons .icon-btn:not([hidden])"), (b) => [b.dataset.key!, b.dataset.name!]).filter(([k]) => k !== "M" && k !== "Esc"),
    ["M", "Mute sound"],
    ["Esc", "Menu or back"],
  ];
  for (const [keys, label] of entries) {
    panel.append(el(`<div><span>${keys.split(" ").map(k => `<kbd>${k}</kbd>`).join("")}</span>${label}</div>`));
  }
  panel.append(el(`<p>Click or tap a person or resource to approach it. Scroll or pinch to zoom.</p>`));
  return panel;
}

/** The title and in-game menus share settings, keyboard navigation and a safe return path. */
function menu(title: boolean, chapter: string, enter: () => void, desk?: () => void, guide?: () => void) {
  const root = el(`<div class="village-menu" role="dialog" aria-label="${title ? "Main menu" : "Village menu"}">
    <nav class="title-menu" aria-label="Game menu"></nav>
    <section class="menu-page plate" hidden>
      <header><h2></h2><button class="close" aria-label="Back">${icon("close")}</button></header>
      <div class="menu-content"></div>
    </section>
  </div>`);
  const nav = root.querySelector<HTMLElement>("nav")!;
  const page = root.querySelector<HTMLElement>("section")!;
  const content = page.querySelector<HTMLElement>(".menu-content")!;
  const back = page.querySelector<HTMLButtonElement>(".close")!;
  let current: HTMLButtonElement;
  const select = (b: HTMLButtonElement) => {
    current?.classList.remove("selected");
    current = b;
    b.classList.add("selected");
  };
  const show = (heading: string, body: HTMLElement) => {
    page.querySelector("h2")!.textContent = heading;
    content.replaceChildren(body);
    nav.hidden = true;
    page.hidden = false;
    back.focus();
  };
  back.onclick = () => {
    content.replaceChildren();
    nav.hidden = false;
    page.hidden = true;
    current.focus();
  };
  function action(label: string, fn: () => void, subtitle = "") {
    const b = el<HTMLButtonElement>(`<button class="sign"><span>${label}</span>${subtitle ? `<small>${esc(subtitle)}</small>` : ""}</button>`);
    b.addEventListener("focus", () => select(b));
    b.addEventListener("pointerenter", e => {
      if (e.pointerType !== "touch") b.focus({ preventScroll: true });
    });
    b.onclick = () => {
      select(b);
      if (title) sfx.click();
      fn();
    };
    nav.append(b);
    return b;
  }
  const first = action(title ? store.hasSave ? "Continue" : "Begin" : "Resume", enter, title && store.hasSave ? chapter : "");
  select(first);
  if (guide) action("Pip’s Logbook", guide, "Adventures & Python skills");
  if (desk) action("Field Desk", desk, "Python notebook & repairs");
  action("Controls", () => show("Controls", controls()));
  action("Sound", () => show("Sound", buildPanel()));
  if (!SHOWCASE) action("Saves", () => show("Saves", savePanel()));
  if (title && store.hasSave) {
    action("New game", () => {
      const panel = el(`<div class="new-save"><p>Start a new village? Your current village and code will replace the previous backup in Saves.</p>
        <button class="btn rune">Keep my village</button>
        <button class="btn red">Back up and restart</button></div>`);
      panel.querySelector<HTMLButtonElement>(".rune")!.onclick = () => back.click();
      panel.querySelector<HTMLButtonElement>(".red")!.onclick = () => {
        if (store.reset()) location.reload();
        else panel.querySelector("p")!.textContent = "Backup failed. Your village is unchanged. Open Saves to download a copy.";
      };
      show("Start over?", panel);
    });
  }
  if (!title) action("Title screen", () => {
    if (store.save()) location.reload();
    else show("Export before leaving", savePanel());
  });

  root.addEventListener("keydown", (e) => {
    if (!page.hidden) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        back.click();
      }
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const items = Array.from(nav.querySelectorAll("button"));
      items[(items.indexOf(current) + (e.key === "ArrowUp" ? -1 : 1) + items.length) % items.length].focus();
    }
  });
  requestAnimationFrame(() => { if (current.isConnected && page.hidden) current.focus({ preventScroll: true }); });
  return root;
}

export function villageMenu(close: () => void, desk: () => void, guide: () => void) {
  return menu(false, "", close, desk, guide);
}

export function showTitle(ui: HTMLElement, world: World, runner: PythonRunner, chapter: string, onStart: () => void) {
  ui.classList.add("titling");
  const screen = el(`<div class="title-screen">
    <div class="title-center">
      <h1 class="logo" role="img" aria-label="${esc(GAME_TITLE)}"></h1>
    </div>
    <div class="title-foot">
      <span class="status status-dot" role="status"></span>
      <span class="version">Codew Valley · ${version}</span>
      <span><kbd>↑</kbd> <kbd>↓</kbd> Select &nbsp; <kbd>Enter</kbd> Confirm</span>
    </div>
  </div>`);
  ui.append(screen);
  const status = screen.querySelector<HTMLElement>(".status")!;
  const unsubscribe = runner.onStatus(s => {
    status.textContent = s.message;
    status.title = s.detail ?? "";
    status.classList.toggle("ready", s.state === "ready");
  });
  const player = world.playerObject;
  const camera = world.camera;
  const { fov, near } = camera;
  const pose = player.rotation.y;
  const start = world.playerPos;
  const cast = world.titleCast();
  // A path lantern hangs right in front of this shot; clip it so it can't cover the crest.
  camera.near = 2;
  camera.updateProjectionMatrix();
  const frame = () => {
    const narrow = camera.aspect < 1.1;
    // Leave a band between the crest and the menu for the founder on phones.
    cast.frame(narrow);
    const distance = narrow ? (innerHeight < 730 ? 7.2 : 5.8) : 4.14;
    const offset = narrow ? 0 : Math.min(camera.aspect, 2.24) * .99;
    camera.position.set(start.x - .93, 1.31, start.z + distance);
    camera.lookAt(start.x - offset, narrow ? .58 : 1.02, start.z);
    player.rotation.y = -.46;
    const lens = narrow ? 42 : 40;
    if (camera.fov !== lens) {
      camera.fov = lens;
      camera.updateProjectionMatrix();
    }
  };
  frame();
  const release = world.onFrame(frame);
  screen.querySelector(".title-center")!.append(menu(true, chapter, () => {
    release();
    cast.release();
    unsubscribe();
    player.rotation.y = pose;
    camera.fov = fov;
    camera.near = near;
    camera.updateProjectionMatrix();
    ui.classList.remove("titling");
    screen.remove();
    onStart();
  }));
}
