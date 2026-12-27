import "@fontsource/alegreya/800.css";
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/800.css";
import "../src/style.css";
import "./event.css";
import { icon } from "../src/ui/icons.ts";
import { portrait } from "../src/ui/portrait.ts";
import { itemSprite } from "../src/ui/sprites.ts";
import { market } from "./market.ts";
import { actors, contact, finish } from "./actors.ts";
import { opening, paths, type Line } from "./story.ts";

const find = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const loading = find("#loading");
const dialog = find(".dialog");
const face = find<HTMLImageElement>(".portrait");
const choices = find("#choices");
const advance = find("#advance");
const heart = find("#heart");
const ending = find("#ending");
const other = find("#other");
const sound = find("#sound");

const night = new Audio("/audio/amb/crickets.mp3");
night.loop = true;
night.volume = .115;
let muted = false;
function play(sound: HTMLAudioElement) {
  if (!muted && !document.hidden) void sound.play().catch(() => {});
}
function effect(name: string, volume = .17) {
  const clip = new Audio("/audio/sfx/" + name + ".mp3");
  clip.volume = volume;
  play(clip);
}

async function start() {
  const stage = await market(find("#actors"), find("#scenery"));
  const cast = actors(stage.founder, stage.myriam);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let path = -1;
  let index = 0;
  let phase: "line" | "choice" | "kiss" | "end" = "line";
  let current: Line = opening[0];
  find(".hearts").innerHTML = itemSprite("ui_heart").repeat(10);
  heart.insertAdjacentHTML("beforeend", itemSprite("ui_heart"));
  sound.innerHTML = itemSprite("ui_bell");
  advance.insertAdjacentHTML("beforeend", icon("arrow"));

  function show() {
    const lines = path < 0 ? opening : paths[path].lines;
    current = lines[index];
    const choose = path < 0 && index === opening.length - 1;
    phase = choose ? "choice" : "line";
    cast.say(current, index === lines.length - 1 && path >= 0, reduced.matches);
    const name = current.speaker === "merchant" ? "Myriam" : "Founder";
    find(".who").textContent = name;
    find(".text").textContent = current.text;
    face.hidden = true;
    const requested = current;
    const image = portrait(current.speaker, current.mood).then(url => {
      if (requested !== current || !url) return;
      face.src = url;
      face.hidden = false;
    });
    dialog.hidden = false;
    dialog.scrollTop = 0;
    heart.hidden = ending.hidden = true;
    advance.hidden = choose;
    choices.hidden = !choose;
    if (choose) choices.querySelector("button")!.focus({ preventScroll: true });
    return image;
  }

  function select(i: number) {
    play(night);
    effect("select");
    path = i;
    index = 0;
    show();
  }

  paths.forEach(({ lines }, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn line";
    button.textContent = lines[0].text;
    button.onclick = () => select(i);
    choices.append(button);
  });

  function next() {
    if (phase !== "line") return;
    play(night);
    if (path >= 0 && index === paths[path].lines.length - 1) {
      phase = "kiss";
      dialog.hidden = true;
      cast.kiss(paths[path].initiator);
      effect("step-path-0", .28);
    } else {
      effect("tick", .09);
      index++;
      show();
    }
  }

  find("#replay").onclick = () => { path = -1; index = 0; show(); };
  other.onclick = () => select(1 - path);
  sound.onclick = event => {
    if (event.detail) sound.blur();
    muted = !muted;
    if (muted) night.pause();
    else play(night);
    sound.title = muted ? "Enable sounds" : "Mute sounds";
    sound.setAttribute("aria-label", sound.title);
    sound.innerHTML = itemSprite(muted ? "ui_bell_off" : "ui_bell");
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) night.pause();
    else play(night);
  });
  document.addEventListener("click", event => {
    const button = (event.target as Element).closest("button");
    if (!loading.hidden || (button && button !== advance)) return;
    next();
  });
  document.addEventListener("keydown", event => {
    if (!loading.hidden || event.repeat || event.altKey || event.metaKey || event.ctrlKey) return;
    if (phase === "choice") {
      if (event.key === "1" || event.key === "2") select(Number(event.key) - 1);
      if (event.key.startsWith("Arrow")) {
        event.preventDefault();
        const last = ["ArrowDown", "ArrowRight"].includes(event.key);
        choices.querySelectorAll("button")[Number(last)].focus();
      }
    }
    if (["Enter", " ", "e", "E"].includes(event.key) && phase === "line") {
      if (event.target === sound && sound.matches(":focus-visible")) return;
      event.preventDefault();
      next();
    }
  });

  await show();
  let previous = performance.now();
  function frame(now: number) {
    const dt = Math.max(0, Math.min((now - previous) / 1000, .08));
    previous = now;
    const elapsed = cast.update(dt);
    if (phase === "kiss") {
      if (elapsed >= contact && heart.hidden) {
        heart.hidden = false;
        effect("glass-1", .19);
      }
      if (elapsed >= finish) {
        phase = "end";
        other.textContent = "Play “" + paths[1 - path].name + "”";
        ending.hidden = false;
      }
    }
    stage.render();
    requestAnimationFrame(frame);
  }
  // Start in the conversation pose, without a frame of the bind pose.
  for (let i = 0; i < 9; i++) cast.update(1 / 30);
  frame(previous);
  loading.hidden = true;
  sound.hidden = false;
}

start().catch(error => {
  console.error(error);
  loading.textContent = "Couldn’t open Market Square. Check that WebGL is available and reload the page.";
});
