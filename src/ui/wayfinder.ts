import { BUILDINGS } from "../content/index.ts";
import type { Building } from "../content/types.ts";
import { RUNE_POS, SITES, SPIRE, SPIRE_DOOR, doors } from "../game/layout.ts";
import { ORDER_SIGN } from "../order/emblems.ts";
import type { World } from "../game/world.ts";
import { remaining, type Point } from "../game/navigation.ts";
import { clock } from "../life/clock.ts";
import { FIRSTS } from "../life/firsts/runes.ts";
import { runeSolved } from "../life/save.ts";
import { drawMap, mapPoint, FOLDED_MAP } from "./cartography.ts";
import { esc, el } from "./md.ts";
import { icon } from "./icons.ts";
import { portrait } from "./portrait.ts";
import { itemSprite } from "./sprites.ts";
import { filedCount } from "./desk.ts";
import { LETTERS } from "../content/mending.ts";
import { FOX_SIGN } from "../wilds/emblems.ts";
import { ORCHARD_GATE, ASHA_PLACE } from "../wilds/shrine.ts";
import "./wayfinder.css";

interface MapOptions {
  walks: boolean;
  walk: (index: number) => boolean;
  world: World;
  current: Building;
  close(): void;
  lesson(): void;
  desk(): void;
  toast(message: string): void;
}
interface Destination {
  id: string;
  name: string;
  point: Point;
  pin?: Point;
  mark?: string;
  person?: string;
  keepsake?: string;
  found?: boolean;
  description: string;
  action?: string;
  go?: () => boolean;
}
const pos = (point: Point) => {
  const [x,y] = mapPoint(point);
  return `left:${x / 7.2}%;top:${y / 6.1}%`;
};

export function wayfinder(o: MapOptions) {
  const w = o.world;
  const me = w.indoors ? doors[w.indoors] : w.playerPos;
  const shown = (id: string) => w.stagesShown(id);
  const minutes = Math.floor(clock.timeOfDay * 1440) % 1440;
  const time = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
  const places: Destination[] = [
    { id:"order-door",name:"Order of the Venom",mark:"spire",point:SPIRE_DOOR,pin:SPIRE,
      description:"A blue spire beyond the forge. Write a Python function to duel the seven teachers.",action:"Walk to the tower",go:()=>w.visit("order-door") },
    { id:"orchard-gate",name:"The Lanternwild",mark:"fox",point:ORCHARD_GATE,
      description:"Follow Wick through five regions. Write Python to bring the orchard lights home.",action:"Walk to the arch",go:()=>w.visit("orchard-gate") },
    { id: "rune", name: "Rune stone", point: RUNE_POS, mark: "rune_stone", description: "Speak Python to the stone. Start your next lesson or revisit an old plan.", go: () => w.seek("rune") },
    { id: "grove", name: "West Grove", point: { x:-12, z:4.5 }, mark: "log_pile", description: "Oaks and pines with a view of the inn. Hold E at a trunk or tap it to chop.", action: "Find wood", go: () => w.seek("wood") },
    { id: "quarry", name: "East Quarry", point: { x:15, z:-7.5 }, mark: "rock_large", description: "The exposed grey rock east of the green is good building stone.", action: "Find stone", go: () => w.seek("stone") },
    { id: "water", name: "Bellwater Pond", point: { x:11, z:14 }, mark: "golden_koi", description: "Where the old bell slept. Marlo teaches fishing when the dock is ready." },
  ];
  const residents = w.residents.where();
  const firsts: Destination[] = FIRSTS.map((r,i) => {
    const done = runeSolved(r.id);
    return {
      id:r.id, name:r.place, point:r, keepsake:"#" + r.color.toString(16).padStart(6,"0"), found:done,
      description:done ? `${r.part} · Keepsake found. Return to revisit the memory.` : `${r.part} · ${r.topic}. Find the golden light with Pip.`,
      action:done ? "Revisit with Pip" : "Walk with Pip", go:() => o.walk(i),
    };
  });
  const people: Destination[] = [{
    id:"pip", name:"Pip", person:"pip", point:w.withPip ? me : w.pipPosition,
    description:w.withPip ? "Travelling with you, curled around your scarf." : "Keeper of the Old Tongue",
    action: w.withPip ? "Talk to Pip" : "Go say hello", go: () => w.visit("pip"),
  }];
  people.push({id:"orchard-asha",name:"Asha",person:"orchard_keeper",point:ASHA_PLACE,
    description:"Orchard keeper · Lanternwild arch",action:"Go say hello",go:()=>w.visit("orchard-asha")});
  for (const b of BUILDINGS) {
    const n = shown(b.id);
    if (!n && b !== o.current) continue;
    const ready = n === b.challenges.length;
    places.push({
      id:b.id, name:b.name, point:doors[b.id], pin:SITES[b.id].pos,
      description: ready ? b.blurb : `${n} / ${b.challenges.length} parts built · ${b.challenges[n]?.part ?? "Complete"}${b.villager ? " with " + b.villager.name : ""}`,
    });
    const resident = residents[b.id];
    if (resident && b.villager) {
      const room = resident.room;
      const point = room ? doors[room] : resident.x !== undefined && resident.z !== undefined ? { x:resident.x, z:resident.z } : doors[b.id];
      people.push({
        id:b.id, person:b.villager.model, name:b.villager.name, point, description:resident.place,
        action: room ? "Walk to the door" : "Go say hello", go: () => w.visit(b.id),
      });
    }
  }
  const root = el(`<div class="sheet modal wayfinder" role="dialog" aria-label="Valley map">
    <div class="modal-head">
      <span class="mark">${FOLDED_MAP}</span>
      <div class="titles"><h2>Map of Willowmere</h2><div class="eyebrow">Day ${clock.day} · ${time} · ${clock.raining ? "Rain" : "Valley time"}</div></div>
      <button class="close" aria-label="Close">${icon("close")}</button>
    </div>
    <div class="map-panels">
      <div class="map-frame">
        <div class="map-paper">
          ${drawMap(shown)}
          <div class="map-pins"></div>
          <div class="you-pin" style="${pos(me)}" aria-label="You are here"></div>
        </div>
      </div>
      <section class="map-guide">
        <div class="map-switch"><button class="btn places">Places</button><button class="btn people">People</button>${w.withPip ? '<button class="btn firsts">Pip’s Firsts</button>' : ""}</div>
        <div class="map-choices"></div>
        <div class="map-detail" aria-live="polite"></div>
        <div class="map-links"><button class="link lesson">${icon("rune")} My lesson</button><button class="link letters">${icon("scroll")} Repairs · ${filedCount()}/${LETTERS.length}</button></div>
      </section>
    </div>
  </div>`);
  root.querySelector<HTMLButtonElement>(".close")!.onclick = o.close;
  root.querySelector<HTMLButtonElement>(".lesson")!.onclick = o.lesson;
  root.querySelector<HTMLButtonElement>(".letters")!.onclick = o.desk;
  const paper = root.querySelector<HTMLElement>(".map-pins")!;
  const list = root.querySelector<HTMLElement>(".map-choices")!;
  const info = root.querySelector<HTMLElement>(".map-detail")!;
  const course = root.querySelector<SVGPathElement>(".map-course")!;
  const placesButton = root.querySelector<HTMLButtonElement>(".places")!;
  const peopleButton = root.querySelector<HTMLButtonElement>(".people")!;
  const firstsButton = root.querySelector<HTMLButtonElement>(".firsts");
  const pins = new Map<Destination, HTMLButtonElement>();
  const names = new Map<Destination, HTMLButtonElement>();
  function select(d: Destination) {
    for (const [dest, button] of [...names, ...pins]) button.setAttribute("aria-pressed", String(d === dest));
    const name = names.get(d)!;
    if (name.offsetLeft < list.scrollLeft || name.offsetLeft + name.offsetWidth > list.scrollLeft + list.clientWidth)
      list.scrollLeft = name.offsetLeft - 4;
    if (name.offsetTop < list.scrollTop || name.offsetTop + name.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = name.offsetTop - 8;
    const here = d.id === "pip" && w.withPip;
    const path = here ? null : w.routeTo(d.point);
    const distance = path ? Math.ceil(remaining(me, path)) : Math.ceil(Math.hypot(me.x-d.point.x,me.z-d.point.z));
    course.setAttribute("d", `M${mapPoint(me)} L${(path?.length ? path : [d.point]).map(mapPoint).join(" ")}`);
    info.innerHTML = `<div class="map-place"><h3>${esc(d.name)}</h3><b>${distance} m</b></div>
      <p>${esc(d.description)}</p>
      <button class="btn rune">${w.indoors && !here ? "Go outside and walk" : d.action ?? "Walk there"} ${icon("arrow")}</button>`;
    info.querySelector("button")!.onclick = async () => {
      o.close();
      if (w.indoors && !here) await w.leave();
      if (!(d.go ? d.go() : w.walkTo(d.point))) o.toast("The path is blocked for now. Try again in a moment.");
    };
  }
  function draw(rows: Destination[]) {
    pins.clear();
    names.clear();
    list.replaceChildren();
    paper.replaceChildren();
    const persons = rows === people;
    for (const [button, destinations] of [[placesButton,places],[peopleButton,people],[firstsButton,firsts]] as const) {
      if (!button) continue;
      button.classList.toggle("gold", rows === destinations);
      button.classList.toggle("line", rows !== destinations);
      button.setAttribute("aria-pressed", String(rows === destinations));
    }
    const leaders = root.querySelector<SVGElement>(".map-leaders")!;
    leaders.replaceChildren();
    const used: number[][] = [mapPoint(me)];
    for (const [i,d] of rows.entries()) {
      const pinPoint = d.pin ?? d.point;
      // Several residents can be sharing the same table. Keep every face tappable
      // while leaving a fine leader to its actual location.
      const [ox, oy] = mapPoint(pinPoint);
      let x = ox, y = oy;
      const spacing = innerWidth <= 720 || innerHeight <= 590 ? 70 : 53;
      if (persons || d.mark || d.keepsake) {
        for (let j = 1; j < 90 && used.some(([mx,my],index) => Math.hypot(x-mx,y-my) < (index ? spacing : spacing*.76)); ++j) {
          const r = spacing * .45 * Math.sqrt(j);
          x = Math.max(34, Math.min(686, ox + Math.cos(j * 2.4) * r));
          y = Math.max(38, Math.min(570, oy + Math.sin(j * 2.4) * r));
        }
        used.push([x,y]);
        if (x !== ox || y !== oy) leaders.insertAdjacentHTML("beforeend", `<path d="M${ox} ${oy} L${x} ${y}"/>`);
      }
      const mark = d.keepsake ? `<svg viewBox="0 0 32 32" class="map-jewel" aria-hidden="true">
        <path d="M16 1 28 15 16 31 4 15Z" fill="#f2ab42" stroke="#6f3c23" stroke-width="1.8"/>
        <path d="M16 5 24 15 16 26 8 15Z" fill="${d.keepsake}" stroke="#8f522e"/>
        <path d="M16 5 16 15 8 15Z" fill="#fff" opacity=".68"/>
        ${d.found ? '<path d="m8 16 6 6L26 9" fill="none" stroke="#173d37" stroke-width="4"/><path d="m8 16 6 6L26 9" fill="none" stroke="#fff" stroke-width="2"/>' : ""}
      </svg>` : d.person ? '<img alt="">' : d.mark==="fox" ? FOX_SIGN : d.mark==="spire" ? ORDER_SIGN : d.mark ? itemSprite(d.mark) : `<b>${BUILDINGS.findIndex(b => b.id === d.id) + 1}</b>`;
      const pin = el<HTMLButtonElement>(`<button class="map-pin${persons ? " face" : ""}${d.mark ? " spot" : ""}" title="${esc(d.name)}" aria-label="${esc(d.name)}" style="left:${x/7.2}%;top:${y/6.1}%">${mark}</button>`);
      const name = el<HTMLButtonElement>(`<button class="map-name"><span>${mark}</span>${esc(d.name)}</button>`);
      paper.append(pin);
      list.append(name);
      pins.set(d, pin);
      names.set(d, name);
      pin.onclick = name.onclick = () => select(d);
      if (d.person) void portrait(d.person).then(p => {
        if (p) for (const img of [pin, name]) img.querySelector("img")!.src = p;
      });
      pin.style.zIndex = String(i + 1);
    }
    select(rows === firsts ? rows.find(d => !d.found) ?? rows[0] : rows[0]);
  }
  placesButton.onclick = () => draw(places);
  peopleButton.onclick = () => draw(people);
  if (firstsButton) firstsButton.onclick = () => draw(firsts);
  draw(w.withPip && o.walks ? firsts : places);
  return root;
}
