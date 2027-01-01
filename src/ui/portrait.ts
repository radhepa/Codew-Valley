import * as THREE from "three";
import { Face, type Mood } from "../game/face.ts";
import { model } from "../game/models.ts";

// Character portraits are rendered from the same 3D models as the world, so
// they always match (and update when the Blender models land).
const cache = new Map<string, Promise<string>>();

// Frame the upper body from the height of the exported hat or hair. The
// camera stays at a similar angle across different character heights.
const PORTRAIT_DISTANCE: Record<string, number> = {
  pip: 1.12, mayor: 1.33, tinker: 1.24, innkeeper: 1.4,
  lord_vane: 1.71, fisher: 1.63, merchant: 1.58, captain: 1.58,
};

// Line art for a voice with no model (heard off-screen): a lantern, in the workshop's wood brown.
const svg = (body: string) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="#8a5a32" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`);
const VOICE = svg(`<path d="M26 18h12M28 18v-4h8v4M24 22h16l-2 22H26z"/><path d="M24 44h16v4H24z"/><path d="M32 27c-3 4-3 8 0 11 3-3 3-7 0-11z" fill="#c49352" fill-opacity=".45"/><path d="M18 30c-2 3-2 7 0 10M46 30c2 3 2 7 0 10"/>`);
/** Dev: `?noportrait` draws an initial instead of rendering (a second WebGL context crashes headless screenshot runs). */
const STAND_IN = typeof location !== "undefined" && new URLSearchParams(location.search).has("noportrait");

export function portrait(name: string, mood: Mood = "neutral"): Promise<string> {
  if (name === "voice") return Promise.resolve(VOICE);
  if (STAND_IN) return Promise.resolve(svg(`<circle cx="32" cy="32" r="20"/><text x="32" y="40" text-anchor="middle" font-family="serif" font-size="22" fill="#8a5a32" stroke="none">${name.slice(0, 1).toUpperCase()}</text>`));
  const key = name === "pip" ? name : name + ":" + mood;
  let p = cache.get(key);
  if (!p) {
    p = render(name, mood).catch(() => "");
    cache.set(key, p);
  }
  return p;
}

// Reuse the small context and compiled shaders across a dialogue. Only
// the cached PNGs stay in memory once the conversation has gone quiet.
let renderer: THREE.WebGLRenderer | undefined;
let release = 0;

function capture(scene: THREE.Scene, camera: THREE.Camera) {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(424, 424, false); // twice the 212 px of the dialogue portrait, so skin has no stair-steps
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
  }
  clearTimeout(release);
  release = window.setTimeout(() => {
    renderer?.dispose();
    renderer?.forceContextLoss();
    renderer = undefined;
  }, 5000);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL("image/png");
}

async function render(name: string, mood: Mood): Promise<string> {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#ffffff", "#c9a26b", 1.6));
  const key = new THREE.DirectionalLight("#fff1d6", 2.4);
  key.position.set(1.5, 2, 3);
  scene.add(key);
  const obj = await model(name);
  const face = Face.on(obj, name);
  face?.update(0, mood);
  scene.add(obj);
  obj.updateMatrixWorld(true);
  const top = new THREE.Box3().setFromObject(obj, true).max.y;
  // A tall hat or tall hair would leave the frame: look up by half of what is over, and step back for the rest.
  const over = face ? Math.max(0, top - face.height - .264) : 0;
  const dist = face ? 1.12 + over * 1.9 : PORTRAIT_DISTANCE[name] ?? 1.52;
  const aim = face ? face.height - .026 + over / 2 : name === "pip" ? .45 : top - dist * .223;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 20);
  cam.position.set(0.31, aim + .14, dist);
  cam.lookAt(0, aim, 0);
  return capture(scene, cam);
}
