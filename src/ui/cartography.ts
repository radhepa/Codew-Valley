import { PATHS, POND, SITES, rocks, trees } from "../game/layout.ts";
import type { Point } from "../game/navigation.ts";

/** All ink is laid down in the same projection, including actual walking routes. */
export const mapPoint = ({ x, z }: Point) => [Math.round(360 + x * 7), Math.round(305 + z * 6.28)];
export const FOLDED_MAP = `<svg class="map-symbol" aria-hidden="true" viewBox="0 0 48 48">
  <path fill="#8b4b1e" stroke="#5a231a" stroke-width="2" d="m4 12 12-5 14 5 13-6 2 30-14 6-14-5-13 5Z"/>
  <path fill="#ffecaa" d="m5 11 12-5 1 29-13 5Zm25 0 12-6 2 29-13 6Z"/>
  <path fill="#e8b766" d="m17 6 13 5 1 29-13-5Z"/>
  <path fill="#5f8736" d="m7 23 5-10 5 9-4-2 1 5Zm20 10 4-10 5 8-4-1-1 3Z"/>
  <path d="M7 33Q10 25 19 27Q27 28 28 17" fill="none" stroke="#9b3925" stroke-width="2.6" stroke-dasharray="3 2"/>
  <path stroke="#ac3120" stroke-width="3" d="m27 12 8 8m-8 1 9-10"/>
</svg>`;

const motifs = `<defs>
  <radialGradient id="vellum" cx=".47" cy=".47" r=".72">
    <stop stop-color="#f8e5aa"/><stop offset=".65" stop-color="#e0cb8e"/><stop offset="1" stop-color="#b88e5a"/>
  </radialGradient>
  <pattern id="sward" width="76" height="54" patternUnits="userSpaceOnUse">
    <path d="m9 18-2-4m4 4 1-6m4 6 3-3m21 24-3-4m6 5 1-5m3 5 2-4" fill="none" stroke="#786c3b" stroke-width="1.4" opacity=".3"/>
    <path d="m55 8 1 1M22 39l1 1" stroke-width="3" stroke-linecap="round" stroke="#af6f3a" opacity=".36"/>
  </pattern>
  <g id="hill">
    <path d="M-38 5 -11-27 -7-25 2-39 35 3 9 0 0 5-11 4-19 0Z" fill="#af9160" stroke="#71542e" stroke-width="1.6"/>
    <path d="M2-38 0-24 -13-13 -11-8 -20-1-36 4-11-26-7-24Z" fill="#ddbd7e"/>
    <path d="M2-38-6-26-2-27 0-23 3-28 8-24 7-30Z" fill="#fff1bb"/>
    <path d="M9-22 24-4M6-19 13-7M-13-22-26-6" stroke="#82613b" fill="none" stroke-width="1.5"/>
  </g>
  <g id="fir">
    <path d="m-1 0 1-9m-8 8 9-2 6 2" fill="none" stroke="#694d2b" stroke-width="2"/>
    <path d="M0-26-6-15-3-16-9-8-5-9-11-4 0-5 9-3 4-9 8-8 3-15 6-14Z" stroke="#52592e" stroke-linejoin="round" stroke-width="1.4" fill="#77813d"/>
    <path d="M0-24-4-16 0-18 -6-10 -2-11-7-6 0-9Z" fill="#babe65"/>
  </g>
  <g id="oak">
    <path d="M-6 0h12M0 0v-10" stroke="#6c4a2c" stroke-width="2.5"/>
    <path d="M-8-7-11-13-7-18-5-23 4-24 10-19 9-15 12-11 7-5 1-6-3-4Z" fill="#879244" stroke="#665d2b" stroke-width="1.6"/>
    <path d="m-9-13 6-8 7-1 2 3-1 4-7-1-1 4Z" fill="#c2bb59"/>
  </g>
  <g id="ore">
    <path d="m-8-1 3-10 7-3 7 10-3 4Z" fill="#7f7561" stroke="#5d492e" stroke-width="1.5"/>
    <path d="m-6-3 2-7 5-2-2 5 3 3Z" fill="#d7c28b"/>
  </g>
  <g id="home">
    <path d="M-18-16V0L8 2 18-2V-17Z" fill="#f6d99a" stroke="#683c22" stroke-width="2"/>
    <path d="m8 1 10-4v-13L10-25 4-16Z" fill="#bf8044"/>
    <path d="M-22-15-9-30 11-29 22-14 18-14 10-24 5-14Z" stroke="#703721" fill="#bb5231" stroke-linejoin="round" stroke-width="2"/>
    <path d="M-7-27 7-26M-13-21h14" stroke="#e4884a" stroke-width="2"/>
    <path d="M-10 0v-10h7V0M9-7v-5h4v5" fill="#65442d"/>
    <path d="M-2-28v-7h5v9" fill="#eab469" stroke="#703721" stroke-width="2"/>
  </g>
  <g id="tower">
    <path d="M-13-21-16 0H14L10-23" fill="#f6dc9b" stroke="#673b21" stroke-width="2"/>
    <path d="M2-20 3 0H14L10-21Z" fill="#aa7340"/>
    <path d="m-18-20 17-21 16 21Z" fill="#316c62" stroke="#4e3922" stroke-width="2"/>
    <path d="M-6 0v-10h6V0M4-14v-4H8v4" fill="#67442d"/>
  </g>
  <g id="mill-icon">
    <use href="#tower"/>
    <g transform="translate(-1 -24) rotate(25)" stroke="#684522" stroke-width="1.8" fill="#fff1b8">
      <path id="blade" d="M0 0v-22h6v14H0"/><use href="#blade" transform="rotate(90)"/><use href="#blade" transform="rotate(180)"/><use href="#blade" transform="rotate(270)"/>
      <circle r="3" fill="#bf5025"/>
    </g>
  </g>
  <g id="observatory-icon">
    <use href="#tower"/>
    <path d="M-19-19Q-18-37 0-38T18-19Z" fill="#2f7771" stroke="#5d422c" stroke-width="2"/>
    <path d="M0-38Q-10-30-10-20M-1-37Q8-32 9-20" fill="none" stroke="#8ba77d" stroke-width="2"/>
    <path d="m-2-33 20-15 5 6-19 14Z" fill="#db9c46" stroke="#67442d" stroke-width="2"/>
  </g>
  <g id="market-icon">
    <path d="M-17-14V0H17V-14" fill="#bf7544" stroke="#673b21" stroke-width="2"/>
    <path d="M-22-12-13-26H13L22-12Z" fill="#be5031" stroke="#673b21" stroke-width="2"/>
    <path d="M-12-25-19-13H-13L-8-25M-3-25-4-13H3L2-25M8-25 13-13H19L12-25" fill="#fff0bc"/>
    <path d="M-15-11H15V-5H-15Z" fill="#67442d"/>
  </g>
</defs>`;

const siteGlyph = (id: string) => ["mill","market","observatory"].includes(id) ? id + "-icon" :
  ["clocktower","library"].includes(id) ? "tower" : "home";

function stamp(shape: string, x: number, y: number, scale = 1) {
  return `<use href="#${shape}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(2)})"/>`;
}

export function drawMap(built: (id: string) => number) {
  let seed = 58771;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const scenery: [number, string][] = [];
  for (let i = 0; i < 42; i++) {
    const t = i * 2.4;
    const x = 360 + Math.cos(t) * (302 + rand() * 110), y = 315 + Math.sin(t) * (282 + rand() * 40);
    scenery.push([y,stamp("hill",x,y, .85 + rand() * .9)]);
  }
  for (let i = 0; i < 430; i++) {
    const t = i * 2.4, r = Math.sqrt(rand()) * .52 + .84;
    const x = 360 + Math.cos(t) * 325 * r, y = 310 + Math.sin(t) * 280 * r;
    scenery.push([y, stamp(rand() < .58 ? "fir" : "oak", x, y, .51 + rand() * .56)]);
  }
  const trails = PATHS.map(p => `<polyline points="${p.map(([x,z]) => mapPoint({x,z}).join(",")).join(" ")}"/>`).join("");
  const [px,py] = mapPoint(POND);
  const prints = [...trees, ...rocks].sort((a,b) => a[1]-b[1]).map(([x,z,b]) => {
    const [sx,sy] = mapPoint({x,z});
    return stamp(b === undefined ? (rand() < .4 ? "fir" : "oak") : "ore",sx,sy + 5,.7 + rand() * .26);
  }).join("");
  const houses = Object.entries(SITES).map(([id,s]) => {
    const [x,y] = mapPoint(s.pos);
    if (!built(id)) return `<ellipse cx="${x}" cy="${y}" rx="18" ry="10" stroke="#9b7943" stroke-dasharray="4 4" fill="#82683a16"/>`;
    return stamp(siteGlyph(id),x,y+5,1.05);
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 610" aria-hidden="true" class="valley-chart">
    ${motifs}
    <rect width="720" height="610" fill="url(#vellum)"/>
    <rect width="720" height="610" fill="url(#sward)"/>
    <g opacity=".9">${scenery.sort((a,b) => a[0]-b[0]).map(v=>v[1]).join("")}</g>
    <g opacity=".75" fill="#928c3b">
      <path d="M175 202 220 204 270 242 298 310 220 378 167 341 196 286 162 228Z" opacity=".33"/>
      <path d="M418 182 477 192 523 230 503 290 460 277 427 220Z" opacity=".23"/>
    </g>
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">
      <g stroke="#a5783f" stroke-width="7" opacity=".7">${trails}</g>
      <g stroke="#fae8ac" stroke-width="4">${trails}</g>
    </g>
    <g transform="translate(${px} ${py})">
      <path d="M-30-8-15-24 3-30 20-25 32-8 31 8 15 24-6 29-24 16Z" fill="#62a299" stroke="#3f7771" stroke-width="2"/>
      <path d="M-24 3h10l4-2h7m-6 11h9l4-2h8m-2-14h11m-32-11h10" stroke="#deebba" stroke-width="2" fill="none"/>
    </g>
    ${prints}${houses}
    <g transform="translate(635 79)" fill="#6c4427" stroke="#6c4427">
      <circle r="35" fill="#f4dc9f" stroke-width="2"/><circle r="28" fill="none"/>
      <path d="m0-38 6 32 28 6-28 6-6 32-6-32-28-6 28-6Z" fill="#fceab2" stroke-width="2"/>
      <path d="M0-37V0L-6-6ZM0 37V0L6 6ZM-34 0H0L-6 6ZM34 0H0L6-6Z" fill="#9e3a26"/>
      <text y="-43" text-anchor="middle" font-size="20" font-family="Alegreya">N</text>
    </g>
    <g opacity=".72" fill="#754925" font-family="Alegreya" font-size="21" font-weight="800" text-anchor="middle">
      <text x="226" y="397" transform="rotate(-12 226 397)">West Grove</text>
      <text x="513" y="196" transform="rotate(16 513 196)">Quarry</text>
      <text x="510" y="413" transform="rotate(-9 510 413)">The Ladle</text>
    </g>
    <rect x="9" y="9" width="702" height="592" stroke="#6a471e" stroke-width="2" fill="none"/>
    <rect x="14" y="14" width="692" height="582" stroke="#855932" stroke-dasharray="5 2" fill="none"/>
    <g class="map-leaders" stroke="#683d24" stroke-width="2.5" fill="none"></g>
    <path class="map-course" fill="none" stroke="#9d3d20" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 8"/>
  </svg>`;
}
