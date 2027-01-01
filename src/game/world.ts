import * as THREE from "three";
import { PLAY_RADIUS, BLOSSOMS, TAVERN_POS, RUNE_POS, PIP_POS, SPAWN, POND, HEARTH, PATHS, SITES, pathDist, trees, rocks, posts, siteCircles, doors, playerGrid } from "./layout.ts";
import { dressFooting, footShadow, loadLandscape, pondMaterial, shoreline, terrainMaterial, trailStones, waterLilies } from "./landscape.ts";
import { villageLights, lanternStrength } from "./lanterns.ts";
import { batchArchitecture, constructionView, revealPlayer, roofHeights } from "./architecture.ts";
import { characterModel, model, preload, realModels } from "./models.ts";
import { Particles } from "./particles.ts";
import { Animator, SWING, TOOL_GRIPS, lineup, type AnyAnim } from "./anim.ts";
import { TalkCamera } from "./talk-camera.ts";
import { poolShadows } from "./casters.ts";
import { Traveller } from "./traveller.ts";
import type { Mood } from "./face.ts";
import { Blinker } from "./blink.ts";
import { SerpentRig, Spring, steer } from "./rig.ts";
import { sfx } from "./audio.ts";
import { ATMOS, WEATHER_U, addWeather, createComposer, createHills, createMeadow, createSky, fbm2, seeded } from "./atmosphere.ts";
import { foliage, joinOakCrown } from "./foliage.ts";
import { Weather } from "./weather.ts";
import { weatherState } from "./weather-state.ts";
import { Pursuit } from "./navigation.ts";
import { TURN, Villagers } from "./villagers.ts";
import { entrance, fade, loadRoom, prepareRoom, type Room } from "./interiors.ts";
import { BUILDINGS } from "../content/index.ts";

export { POND, HEARTH } from "./layout.ts";

export type Resource = "wood" | "stone";

export interface WorldHooks {
  /** A resource was gathered at this screen position. */
  gain(kind: Resource, x: number, y: number): void;
  /** The interaction prompt changed (null hides it). */
  prompt(label: string | null, x: number, y: number): void;
  rune(): void;
  map(): void;
  pip(): void;
  /** Talk to the villager of this building. */
  villager(buildingId: string): void;
}

interface Node {
  kind: Resource;
  obj: THREE.Object3D;
  stump: THREE.Object3D | null;
  pos: THREE.Vector3;
  radius: number;
  hp: number;
  respawnAt: number;
  shake: number;
  falling: number;
}

interface Npc {
  /** "pip", "rune", or "v:<building id>" for a villager. */
  id: string;
  obj: THREE.Object3D;
  pos: THREE.Vector3;
  radius: number;
  label: string;
}

/**
 * Something village life puts in the world to use: a field plot, a fishing spot, a stove.
 * It gets a prompt when the player is close, E/Space or a click uses it.
 */
export interface Spot {
  id: string;
  pos: THREE.Vector3;
  radius: number;
  /** The prompt text, or null while it can't be used (no prompt, not clickable). */
  label(): string | null;
  use(): void;
  /** What a click can hit (optional). */
  obj?: THREE.Object3D;
  /** Prompt height above pos, metres (default 1.6). */
  height?: number;
}

/** A rectangle on the ground: centre and half-sizes. */
export interface Area {
  x: number;
  z: number;
  hw: number;
  hd: number;
}

/**
 * Ground kept flat and free of decor and meadow grass, like a building site. Village life
 * reserves its areas (the farm plot) at import time, before the world is built.
 */
const RESERVED: Area[] = [];
export function reserveArea(a: Area) {
  RESERVED.push(a);
}

interface Collider {
  x: number;
  z: number;
  r: number;
  /** Only solid once this building has its first part. */
  site?: string;
}

const NODE_HP = 3;
const RESPAWN_S = 30;
const WALK_FOV = 36;
// The day that rain starts tapping on each roof, from the build scripts.
const ROOFS = Object.entries({
  tavern: 9, mill: 8, dock: 7, market: 5, bakery: 9, forge: 8,
  library: 11, apothecary: 6, townhall: 9, clocktower: 8, guildhall: 8, observatory: 10,
});

/** The hearth, oven and forge each start burning at a different build stage. */
export const FIRES = [
  { id: "tavern", stage: 12, pos: HEARTH },
  { id: "bakery", stage: SITES.bakery.litAt, pos: SITES.bakery.pos.clone().add(new THREE.Vector3(4.1, 0, 2.1)) },
  { id: "forge", stage: SITES.forge.litAt, pos: SITES.forge.pos.clone().add(new THREE.Vector3(-.6, 0, -1.36)) },
];

/** 1 inside a site's (or reserved) area, fading to 0 four metres out. */
function siteMask(x: number, z: number) {
  let m = 0;
  for (const s of Object.values(SITES)) {
    const dx = Math.max(0, Math.abs(x - s.pos.x - s.area.x) - s.area.hw);
    const dz = Math.max(0, Math.abs(z - s.pos.z - s.area.z) - s.area.hd);
    m = Math.max(m, 1 - Math.min(1, Math.hypot(dx, dz) / 4));
  }
  for (const a of RESERVED) {
    const dx = Math.max(0, Math.abs(x - a.x) - a.hw);
    const dz = Math.max(0, Math.abs(z - a.z) - a.hd);
    m = Math.max(m, 1 - Math.min(1, Math.hypot(dx, dz) / 4));
  }
  return m;
}

/** Where a building stands: its position and its kept-clear area (world coordinates). */
export function siteInfo(id: string): { pos: THREE.Vector3; area: Area; villager?: THREE.Vector3 } | null {
  const s = SITES[id];
  if (!s) return null;
  return { pos: s.pos.clone(), area: { x: s.pos.x + s.area.x, z: s.pos.z + s.area.z, hw: s.area.hw, hd: s.area.hd }, villager: s.villager?.clone() };
}

function noise2(x: number, z: number) {
  return Math.sin(x * 0.21 + Math.sin(z * 0.13) * 2) * 0.5 + Math.sin(z * 0.17 - x * 0.07) * 0.5;
}
/** Low spots on the paths where puddles gather when it rains. */
function puddleSpots() {
  let seed = 77;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const spots: { x: number; z: number; r: number }[] = [];
  for (const p of PATHS)
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, az] = p[i];
      const [bx, bz] = p[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      for (let d = 1.5; d < len - 1; d += 2.5 + rnd() * 3) {
        if (rnd() < 0.45) continue;
        const off = (rnd() - 0.5) * 0.7;
        const x = ax + ((bx - ax) * d) / len - ((bz - az) / len) * off;
        const z = az + ((bz - az) * d) / len + ((bx - ax) / len) * off;
        if (Math.hypot(x - POND.x, z - POND.z) > POND.r + 1.5) spots.push({ x, z, r: 0.35 + rnd() * 0.45 });
      }
    }
  return spots;
}

export function groundHeight(x: number, z: number) {
  const r = Math.hypot(x, z);
  let y = 0;
  if (r > PLAY_RADIUS - 2) {
    // a soft grassy rim around the valley, then gently rolling land out to the hills
    const t = Math.min(1, (r - (PLAY_RADIUS - 2)) / 14);
    y += (t * t * (3 - 2 * t) * 4 + noise2(x * 1.7, z * 1.7) * t * 1.4) * (1 - siteMask(x, z));
  }
  const dp = Math.hypot(x - POND.x, z - POND.z);
  if (dp < POND.r + 0.8) y -= (1 - Math.min(1, Math.max(0, (dp - POND.r + 0.8) / 1.6))) * 0.55;
  return y;
}

/** Visible along its whole parent chain. */
function isShown(o: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

/** Ease with a little overshoot, for things popping into place. */
const easeOutBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

export class World {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(WALK_FOV, 1, 0.1, 400);
  /** Freezes the player while a menu is open. */
  paused = true;
  /** The village remains a still backdrop behind full study sheets. */
  studying = false;
  private resized = false;

  private hooks: WorldHooks;
  private clock = new THREE.Clock();
  private sun!: THREE.DirectionalLight;
  private hemi!: THREE.HemisphereLight;
  private groundMat!: THREE.MeshStandardMaterial;
  /** Rain, wind, cloud and the time of day. */
  weather!: Weather;
  /** Lantern glows and lights that brighten at dusk and in rain (base strength in userData.glow / userData.base). */
  private glows = new Set<THREE.MeshStandardMaterial>();
  private lamps = new Set<THREE.PointLight>();
  private villageLight?: ReturnType<typeof villageLights>;
  private butterflyShow = 1;
  private particles: Particles;
  private player!: THREE.Object3D;
  /** How fast the player is really going (m/s) and turning: they need a moment to speed up, stop and come round. */
  private velocity = new THREE.Vector3();
  private heading = new Spring(22);
  /** Animations: the player's, and each villager's by building id (dev lineup: "dev:<model>"). */
  private anim!: Animator;
  readonly animators = new Map<string, Animator>();
  private playerLoop = "idle";
  private onCover = false;
  /** A swing that lands on this node at this time, in sync with the chop/mine animation. */
  private pendingHit: { node: Node; at: number } | null = null;
  /** A short step in to striking distance before the swing. */
  private stepIn: { from: THREE.Vector3; to: THREE.Vector3; t: number; dur: number; push: number; strike?: () => void } | null = null;
  /** Who the player is talking to while a dialogue is open. */
  private talkTo: string | null = null;
  private conversation = new TalkCamera();

  dialogue(id = "", mood: Mood = "neutral", seconds = 0) {
    this.traveller?.speak(id === "pip", mood);
    if (this.withPip && id === "pip") this.talkTo = "pip";
    else if (this.talkTo === "pip") this.talkTo = null;
    if (id) {
      for (const [key, actor] of this.animators) {
        if (actor.id === id && actor.root.visible && actor.root.parent === this.player.parent &&
          actor.root.position.distanceToSquared(this.player.position) < 25) this.talkTo = "v:" + key;
      }
    }
    this.conversation.line(id, mood, seconds, this.player, this.pip, this.animators, this.camera,
      this.sites, this.fadeables, this.room?.root);
  }
  /** When each villager last waved hello. */
  private greeted = new Map<string, number>();
  private pip!: THREE.Object3D;
  private pipEyes: Blinker | null = null;
  private pipRig?: SerpentRig;
  private traveller?: Traveller;
  private pipSeat: Collider = { x: PIP_POS.x, z: PIP_POS.z, r: .45 };
  private villagers = new Map<string, THREE.Object3D>();
  private sightTarget = new THREE.Vector3();
  private loadingSites = new Map<string, Promise<void>>();
  private sites = new Map<string, {
    root: THREE.Object3D;
    stages: THREE.Object3D[];
    shown: number;
    lights: THREE.PointLight[];
    glow: THREE.MeshStandardMaterial[];
    panes: Set<THREE.MeshStandardMaterial>;
    settle: (stage: number) => void;
    roof?: { stage: number; at: (x: number, z: number) => number };
  }>();
  /** Named moving parts from the building specs (sails, clock hands, gears, bellows). */
  private special = new Map<string, THREE.Object3D>();
  private flags: { obj: THREE.Object3D; phase: number; base: number }[] = [];
  private smokers: { obj: THREE.Object3D; timer: number }[] = [];
  private nodes: Node[] = [];
  private npcs: Npc[] = [];
  private colliders: Collider[] = [];
  /** Leaves and plants sway; cloth flutters faster and leans further downwind. yaw: the parent's world turn, to lean the right way. */
  private swaying: { obj: THREE.Object3D; phase: number; base: THREE.Euler; cloth?: boolean; yaw?: number }[] = [];
  private butterflies: { obj: THREE.Object3D; phase: number; center: THREE.Vector3 }[] = [];
  private keys = new Set<string>();
  private target: THREE.Vector3 | null = null;
  private pursuit = new Pursuit();
  private waypoints: THREE.Vector3[] = [];
  private blocked = 0;
  private pendingInteract: Node | Npc | Spot | null = null;
  private facing = Math.PI;
  private cooldown = 0;
  private zoom = 1;
  /** 0: the low walking view, 1: raised to see over a building that stands in the way. */
  private lift = 0;
  /** Foreground trees and posts that can obscure the player. */
  private fadeables: { obj: THREE.Object3D; mats: THREE.MeshStandardMaterial[]; opacity: number; post: boolean; bounds: THREE.Box3 }[] = [];
  private sightLine = new THREE.Ray();
  private sightHit = new THREE.Vector3();
  private cam = new THREE.Vector3();
  private cinematic: { t: number; dur: number; look: THREE.Vector3; pos: THREE.Vector3 } | null = null;
  private building: { id: string; meshes: THREE.Object3D[]; base: { y: number; s: THREE.Vector3 }[]; t: number; at: THREE.Vector3 } | null = null;
  private smokeTimer = 0;
  private time = 0;
  private raycaster = new THREE.Raycaster();
  private nearest: Node | Npc | Spot | null = null;
  private spots = new Map<string, Spot>();
  private frameHooks = new Set<(dt: number, time: number) => void>();
  private activity?: (dt: number, animator: Animator) => void;
  /** Freezes walking (a minigame is running) while the world keeps animating. */
  hold = false;
  private composer: ReturnType<typeof createComposer>;
  readonly residents = new Villagers(this.scene, this.colliders);
  private room?: Room;
  /** Rooms read ahead of a visit. */
  private expected = new Set<string>();
  private finished = new Set<string>();
  private arrived = new Set<string>();
  private tickSky: (t: number, camera: THREE.Camera) => void = () => {};
  private tickMeadow: (wet: number) => void = () => {};

  constructor(canvas: HTMLCanvasElement, hooks: WorldHooks) {
    this.hooks = hooks;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    poolShadows(this.renderer);
    this.renderer.toneMapping = THREE.AgXToneMapping;
    this.renderer.toneMappingExposure = 1.3;
    this.composer = createComposer(this.renderer, this.scene, this.camera);
    this.particles = new Particles(this.scene);
    window.addEventListener("resize", () => this.resize());
    this.resize();
  }

  // ---- setup ----------------------------------------------------------------

  /** progress: parts built per building id. */
  async build(progress: Record<string, number>, opening = (_fraction: number) => {}) {
    // A plot needs its footprint now, but its full set of meshes only when
    // the chapter is in play. Keep the current chapter warm for first build.
    const next = BUILDINGS.find(b => (progress[b.id] ?? 0) < b.challenges.length);
    const ready = BUILDINGS.filter(b => progress[b.id] || b === next);
    const assets = [...ready.flatMap(b => b.villager ? [b.id, b.villager.model] : [b.id]),
      "tree_oak", "tree_pine", "tree_stump", "rock_large", "rock_small", "bush", "flowers",
      "grass_tuft", "fence", "log_pile", "stone_pile", "rune_stone", "signpost", "lantern_post", "player", "pip", ...Object.keys(TOOL_GRIPS)];
    await Promise.all([loadLandscape(), preload(assets, f => opening(.12 + f * .43))]);
    opening(.57);
    this.tickSky = createSky(this.scene);
    createHills(this.scene);
    this.lights();
    this.ground();
    this.water();
    for (const b of BUILDINGS) this.colliders.push(...siteCircles(b.id));
    for (const b of ready) await this.placeSite(b.id, progress[b.id] ?? 0);
    opening(.68);
    await this.placeVillage();
    await this.placeCharacters();
    opening(.78);
    await this.placeResources();
    await this.placeDecor();
    this.villageLight = villageLights(this.scene, Object.entries(SITES).map(([id, site]) => ({
      ...site.solid, x: site.solid.x + site.pos.x, z: site.solid.z + site.pos.z,
      stages: () => this.stagesShown(id),
    })));
    this.villageLight.refresh();
    this.weather = new Weather(
      {
        scene: this.scene, sun: this.sun, hemi: this.hemi, ground: this.groundMat,
        grassWet: w => this.tickMeadow(w), pond: { ...POND, y: -.18 }, puddles: puddleSpots(),
        grove: this.nodes.filter(n => n.kind === "wood").map(n => n.obj), rune: RUNE_POS,
      },
      this.camera,
    );
    opening(.88);
    this.lightModels(this.scene);
    this.bindInput();
    this.cam.copy(this.player.position).add(this.camOffset());
    this.camera.position.copy(this.cam);
  }

  // The same weather, nighttime windows and filtering for both the
  // opening village and a chapter added many hours into a save.
  private lightModels(root: THREE.Object3D) {
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) for (const mt of [m.material].flat()) {
        // Distant shingle and timber lines stay steady while moving.
        const map = (mt as THREE.MeshStandardMaterial).map;
        if (map && mt.name.startsWith("Valley_")) map.minFilter = THREE.LinearMipmapLinearFilter;
        addWeather(mt);
      }
      const mt = m.material as THREE.MeshStandardMaterial | undefined;
      if (m.isMesh && mt?.name?.toLowerCase().startsWith("glow")) {
        if (mt.name === "glow") mt.emissive.set("#ffc457");
        mt.userData.glow ??= mt.emissiveIntensity;
        this.glows.add(mt);
      }
      if ((o as THREE.PointLight).isPointLight) {
        o.userData.base ??= (o as THREE.PointLight).intensity;
        this.lamps.add(o as THREE.PointLight);
      }
    });
  }

  private lights() {
    this.hemi = new THREE.HemisphereLight("#CFE0F0", "#86935F", 1.35);
    this.scene.add(this.hemi);
    const sun = new THREE.DirectionalLight(ATMOS.sunColor, 2.9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = sun.shadow.camera;
    s.left = -28;
    s.right = 28;
    s.top = 28;
    s.bottom = -28;
    s.near = 1;
    s.far = 120;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun, sun.target);
    this.sun = sun;
  }

  private ground() {
    // Half-metre cells for the paths, progressively wider triangles beyond the forest.
    const geo = new THREE.PlaneGeometry(128, 128, 256, 256);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.getAttribute("position");
    const stretch = (v: number) => v + Math.sign(v) * Math.max(0, Math.abs(v) - 50) ** 2 * .51;
    for (let i = 0; i < pos.count; i++) {
      const x = stretch(pos.getX(i)), z = stretch(pos.getZ(i));
      pos.setXYZ(i, x, groundHeight(x, z), z);
    }
    geo.computeVertexNormals();
    this.groundMat = terrainMaterial();
    const ground = new THREE.Mesh(geo, this.groundMat);
    ground.receiveShadow = true;
    ground.name = "ground";
    this.scene.add(ground);
  }

  /** Blend painted turf into a stony trail. Vertex shades mark clearings and canopy shadows. */
  private paintGround(clear: (x: number, z: number, pad?: number) => boolean, forest: THREE.Vector3[]) {
    const ground = this.scene.getObjectByName("ground") as THREE.Mesh;
    const pos = ground.geometry.getAttribute("position");
    const wear = new Float32Array(pos.count);
    const colors = new Float32Array(pos.count * 3);
    const grove = this.nodes.filter((n) => n.kind === "wood").map((n) => n.pos);
    for (const [x, z] of BLOSSOMS) grove.push(new THREE.Vector3(x, 0, z));
    const quarry = this.nodes.filter((n) => n.kind === "stone");
    const smooth = THREE.MathUtils.smoothstep;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const patch = fbm2(.15*x, .15*z);
      let shadow = 1, grass = .8;
      const radiusSq = x*x + z*z;
      if (radiusSq < (PLAY_RADIUS + 8) ** 2) {
        grass = Number(clear(x,z,.25)) * .5 + Number(clear(x,z,-.55)) * .5;
        const dist = pathDist(x,z) + (fbm2(.94*x,.94*z)-.5)*.67;
        const bank = Math.abs(Math.hypot(x-POND.x,z-POND.z)-POND.r+.15);
        wear[i] = Math.max(1-smooth(dist,.38,1.42), .94*(1-smooth(bank,.21,.93)));
        for (const rock of quarry) {
          const d = (x-rock.pos.x)**2 + (z-rock.pos.z)**2;
          shadow = Math.min(shadow, .4+.6*smooth(d,.19,3.05));
          wear[i] = Math.max(wear[i], .96*(1-smooth(d,.5,5.8+patch*3)));
        }
      }
      if (radiusSq < (PLAY_RADIUS + 16) ** 2) {
        for (const tree of grove) {
          const d = (x-tree.x)**2 + (z-tree.z)**2;
          shadow = Math.min(shadow, .32 + .68*smooth(d, .32, 14));
        }
        if (radiusSq > (PLAY_RADIUS - 4) ** 2) for (const tree of forest) {
          const d = (x-tree.x)**2 + (z-tree.z)**2;
          shadow = Math.min(shadow, .32 + .68*smooth(d, .32, 23));
        }
      }
      // Three broad painted values: cool hollows, turf, and sunlit rises.
      const tone = (smooth(patch,.36,.44) + smooth(patch,.54,.62)) / 2;
      const brightness = (.83+tone*.34) * shadow;
      const amount = grass * (1-wear[i]);
      // Cool the woodland floor under the trees and keep the sunlit
      // clearings yellow-green, with a warm neutral centre on the roads.
      colors.set([
        brightness * (1.02 - (.46-.24*tone)*amount) * (.48 + .52*shadow),
        brightness * (1.03 - .09*amount),
        brightness * (1.0 + .22*amount) * (1.9 - .9*shadow)
      ], i*3);
    }
    ground.geometry.setAttribute("wear",new THREE.BufferAttribute(wear,1));
    ground.geometry.setAttribute("color",new THREE.BufferAttribute(colors,3));
    // The nearest vertex of the half-metre grid laid out in ground().
    const cell = (v: number) => THREE.MathUtils.clamp(Math.round(v * 2) + 128, 0, 256);
    return (x: number, z: number) => colors[(cell(z) * 257 + cell(x)) * 3 + 1];
  }

  private water() {
    const geo = new THREE.CircleGeometry(POND.r + .35, 40);
    geo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(geo, pondMaterial(WEATHER_U.windTime));
    shoreline(this.scene, POND, seeded(906));
    water.position.set(POND.x, -0.18, POND.z);
    water.receiveShadow = true;
    this.scene.add(water);
    waterLilies(this.scene, POND, seeded(287));
    this.colliders.push({ x: POND.x, z: POND.z, r: POND.r - 0.3 });
  }

  /** Join a download already in progress when a quick builder catches up. */
  prepareSite(id: string) {
    if (this.sites.has(id)) return Promise.resolve();
    let task = this.loadingSites.get(id);
    if (!task) {
      task = this.placeSite(id, 0).finally(() => this.loadingSites.delete(id));
      this.loadingSites.set(id, task);
    }
    return task;
  }

  private async placeSite(id: string, stage: number) {
    const site = SITES[id];
    const root = await model(id);
    root.position.copy(site.pos);
    this.scene.add(root);
    dressFooting(root);
    const stages: THREE.Object3D[] = [];
    for (let i = 1; ; i++) {
      const st = root.getObjectByName(`stage_${String(i).padStart(2, "0")}`);
      if (!st) break;
      stages.push(st);
    }
    const lights: THREE.PointLight[] = [];
    const glow: THREE.MeshStandardMaterial[] = [];
    const panes = new Set<THREE.MeshStandardMaterial>();
    root.traverse((o) => {
      if ((o as THREE.PointLight).isPointLight) lights.push(o as THREE.PointLight);
      const m = o as THREE.Mesh;
      const mt = m.material as THREE.MeshStandardMaterial | undefined;
      // The packed wash material also covers solid props. Only the separate
      // greenhouse panes should reveal the plants behind them.
      if (m.isMesh && mt && o.name === "greenhouse_glass") {
        const glass = mt.clone();
        glass.transparent = true;
        glass.depthWrite = false;
        glass.opacity = .38;
        glass.color.set("#8ddceb");
        glass.roughness = .3;
        glass.side = THREE.FrontSide;
        m.material = glass;
        m.castShadow = false;
      }
      if (m.isMesh && mt?.name.toLowerCase().startsWith("glow")) {
        // own copy, so lighting this building doesn't light another
        m.material = mt.clone();
        glow.push(m.material as THREE.MeshStandardMaterial);
      }
      if (m.isMesh && mt?.name === "Valley_glass") {
        mt.emissive.set("#ff992c");
        mt.emissiveMap = mt.map;
        mt.emissiveIntensity = 0;
        panes.add(mt);
      }
      // The GLB splits a multi-material banner into meshes below a shared pivot.
      if ((!o.parent?.name.startsWith("banner_crest") && /^(wheat|herb|awning|banner|net_|bunting|bucket)/i.test(o.name)) || (o.name === "sign" && id !== "tavern"))
        this.swaying.push({ obj: o, phase: o.position.x * 1.7 + o.position.z, base: o.rotation.clone(), cloth: /^(awning|banner|net_|bunting)/i.test(o.name) });
      if (/^flag/i.test(o.name)) this.flags.push({ obj: o, phase: o.position.x, base: o.rotation.y });
      if (o.name === "smoke") this.smokers.push({ obj: o, timer: Math.random() * 0.5 });
      if (["sails", "hand_hour", "hand_minute", "gear_01", "gear_02", "bellows_lever"].includes(o.name)) this.special.set(o.name, o);
    });
    const settle = batchArchitecture(root, stages);
    // Keep the low well and paving intact when passing through the open market.
    revealPlayer(root, this.sightTarget, id === "market" ? 1.6 : .33);
    this.sites.set(id, { root, stages, shown: 0, lights, glow, panes, settle });
    this.showStages(id, stage);
    if (this.weather) this.lightModels(root);
  }

  private async placeVillage() {
    const rune = await model("rune_stone");
    rune.position.copy(RUNE_POS);
    rune.rotation.y = -0.5;
    rune.scale.setScalar(1.35);
    this.scene.add(rune);
    this.npcs.push({ id: "rune", obj: rune, pos: RUNE_POS, radius: 0.8, label: "Use the rune stone" });
    this.colliders.push({ x: RUNE_POS.x, z: RUNE_POS.z, r: 0.75 });
    const sign = await model("signpost");
    sign.position.set(-2.65, 0, 4.17);
    sign.rotation.y = 0.3;
    this.scene.add(sign);
    this.addFade(sign, true);
    this.colliders.push({ x: sign.position.x, z: sign.position.z, r: 0.3 });
    this.addSpot({ id: "map", obj: sign, pos: sign.position, radius: .46, label: () => "Read the valley map", use: this.hooks.map });
  }

  /** Parts built so far for a building. */
  stagesShown(id: string) {
    return this.sites.get(id)?.shown ?? 0;
  }

  /** Distance from the listener to the nearest completed roof or awning. */
  distanceToEaves(x: number, z: number) {
    let nearest = Infinity;
    for (const [id, stage] of ROOFS) {
      const built = this.stagesShown(id);
      if (built < stage) continue;
      const { pos, solid } = SITES[id];
      const dx = Math.max(0, Math.abs(x - pos.x - solid.x) - solid.hw);
      const dz = Math.max(0, Math.abs(z - pos.z - solid.z) - solid.hd);
      nearest = Math.min(nearest, Math.hypot(dx, dz));
      if (id === "market" && built >= 7) {
        const u = Math.abs(x - pos.x), v = z - pos.z;
        nearest = Math.min(nearest, Math.hypot(Math.max(0, u - 6), v + 4), Math.hypot(u - 5, v));
      }
    }
    return nearest;
  }

  showStages(id: string, n: number) {
    const site = this.sites.get(id);
    if (!site) return;
    if (!!site.shown !== !!n) this.invalidatePaths();
    site.shown = n;
    site.settle(n);
    site.stages.forEach((st, i) => (st.visible = i < n));
    const lit = n >= SITES[id].litAt;
    for (const l of site.lights) l.intensity = l.userData.base = lit ? 5 : 0;
    for (const m of site.glow) m.emissiveIntensity = m.userData.glow = lit ? 1.35 : 0.15;
    this.villageLight?.refresh();
  }

  /** Reveal stage n of a building with a building animation and a short camera move. */
  buildStage(id: string, n: number) {
    if (this.room || this.hold) return;
    this.showStages(id, n);
    this.target = this.pendingInteract = null;
    this.waypoints = [];
    // A remote plan can be read from the empty lot itself. Don't build over the founder.
    const siteArea = SITES[id];
    if (n === 1 && Math.abs(this.player.position.x - siteArea.pos.x - siteArea.area.x) < siteArea.area.hw &&
        Math.abs(this.player.position.z - siteArea.pos.z - siteArea.area.z) < siteArea.area.hd) {
      const p = this.walkGrid.near(doors[id]);
      if (p) this.teleport(p.x, p.z);
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sfx.build();
      this.anim.play("celebrate");
      return;
    }
    const building = this.sites.get(id);
    const st = building?.stages[n - 1];
    if (!st || !building) return;
    building.settle(n - 1);
    const site = SITES[id];
    // glTF can mix single meshes and groups of painted primitives in one stage.
    const meshes = st.children.filter((o) => (o as THREE.Mesh).isMesh || o.children.length > 0);
    const base = meshes.map((m) => ({ y: m.position.y, s: m.scale.clone() }));
    meshes.forEach((m) => m.scale.setScalar(0.0001));
    const [view, look] = constructionView(id, n);
    const at = site.pos.clone().add(new THREE.Vector3(...look));
    this.building = { id, meshes, base, t: 0, at };
    this.cinematic = { t: 0, dur: 3.6, look: at, pos: site.pos.clone().add(new THREE.Vector3(...view)) };
    // the player casts toward the site while it builds, then celebrates as the camera comes back;
    // the building's villager is happy as the last part lands
    this.facing = Math.atan2(site.pos.x - this.player.position.x, site.pos.z - this.player.position.z);
    this.anim.queue("celebrate", 3.3, { big: n >= (this.sites.get(id)?.stages.length ?? 0) });
    this.animators.get(id)?.queue("happy", 2.2);
    sfx.build();
    this.particles.dust(at.clone().setY(0).add(new THREE.Vector3(0, 0, 3.5)), 14, 4);
  }

  /** Only solved chapters open doors. Dev staging can also roll a chapter back. */
  async syncVillage(finished: Set<string>, arrived: Set<string>) {
    this.finished = finished;
    this.arrived = arrived;
    this.residents.sync(finished, arrived);
    for (const b of BUILDINGS) {
      if (!finished.has(b.id)) this.removeSpot("enter-" + b.id);
      else if (!this.spots.has("enter-" + b.id))
        this.addSpot(entrance(b.id, b.name, () => void this.enter(b.id)));
      if (!arrived.has(b.id)) {
        this.animators.delete(b.id);
        this.villagers.delete(b.id);
        this.npcs = this.npcs.filter(n => n.id !== "v:" + b.id);
      }
    }
    if (this.room && !finished.has(this.room.id)) await this.leave();
    await Promise.all([...arrived].map(id => this.showVillager(id)));
  }

  private async showVillager(id: string) {
    if (this.villagers.has(id)) return;
    const person = BUILDINGS.find(b => b.id === id)?.villager;
    if (!person) return;
    const v = await this.stand(id, person.model, SITES[id].villager!, SITES[id].villagerRot, true);
    if (!v) return;
    // A newcomer steps out of the building they moved into, or walks up from somewhere the player isn't looking.
    this.residents.add(id, v, this.residents.isNew(id) ? person.arrives === "end" ? doors[id] : this.wayIn(v.position)[0] : undefined);
    this.npcs.push({ id: "v:" + id, obj: v, pos: v.position, radius: .5, label: "Talk to " + person.name });
  }

  villagerPos(id: string) {
    const v = this.villagers.get(id);
    return v?.visible && v.parent === this.player.parent ? v.position.clone() : null;
  }

  get indoors() { return this.room?.id; }
  get indoorFire() { return this.room?.fire; }

  enter(id: string) {
    if (!this.room && this.finished.has(id)) return this.cross(id);
  }

  leave() {
    if (this.room) return this.cross();
  }

  private async cross(id?: string) {
    if (this.paused || this.hold || this.cinematic || this.building || this.pendingHit || this.stepIn) return;
    this.hold = true;
    this.keys.clear();
    this.waypoints = [];
    this.target = this.pendingInteract = this.nearest = null;
    try {
      const room = id ? await loadRoom(id) : undefined;
      if (room === null || this.paused || (id && !this.finished.has(id))) return;
      await fade(() => {
        const p = room?.exit.pos ?? doors[this.room!.id];
        this.room = room;
        this.composer.view.scene = room?.scene ?? this.scene;
        this.composer.view.scene.add(this.player);
        if (room) room.exit.use = () => void this.leave();
        this.residents.switchRoom(room);
        const landing = this.residents.landing(p, room?.id ?? null) ?? p;
        this.teleport(landing.x, landing.z);
        this.resolve(this.player.position);
        this.facing = this.player.rotation.y = this.heading.x = room ? room.facing("door") : 0;
        this.heading.v = this.lift = 0;
        this.conversation = new TalkCamera();
        this.updateCamera(1);
      });
    } finally {
      this.hold = false;
      this.keys.clear();
    }
  }

  /** Stand a character somewhere: they idle, turn to the player and wave, but have nothing to say. */
  async stand(id: string, name: string, at: THREE.Vector3, rot = 0, walking = false) {
    const v = await characterModel(name);
    if (this.villagers.has(id) || (walking && !this.arrived.has(id))) return null;
    this.villagers.set(id, v);
    // Walkers fade at doorsteps. The portraits share the model's own paint, so fade a copy (weather goes on below).
    if (walking) {
      const paint = new Map<THREE.Material, THREE.Material>();
      const own = (m: THREE.Material) => {
        let copy = paint.get(m);
        if (!copy) {
          paint.set(m, copy = m.clone());
          delete copy.userData.weather;
        }
        return copy;
      };
      v.traverse(o => { if (o instanceof THREE.Mesh) o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material); });
    }
    this.animators.set(id, new Animator(v, name));
    v.position.copy(at);
    v.rotation.y = rot;
    v.userData.rot = rot;
    const heading = (v.userData.heading = new Spring(walking ? 16 : 5));
    heading.x = rot;
    footShadow(v);
    this.scene.add(v);
    if (this.weather) v.traverse((o) => (o as THREE.Mesh).isMesh && [(o as THREE.Mesh).material].flat().forEach(addWeather));
    if (!walking) {
      this.colliders.push({ x: at.x, z: at.z, r: 0.4 });
      this.invalidatePaths();
    }
    return v;
  }

  /** Move someone placed with `stand`, and the space they take up. */
  relocate(id: string, at: THREE.Vector3, rot: number) {
    const v = this.villagers.get(id);
    if (!v) return;
    const spot = this.colliders.find(c => c.r === .4 && c.x === v.position.x && c.z === v.position.z);
    if (spot) Object.assign(spot, { x: at.x, z: at.z });
    v.position.copy(at);
    v.rotation.y = v.userData.rot = v.userData.heading.x = rot;
    this.invalidatePaths();
  }

  private async placeCharacters() {
    this.player = await model("player");
    this.player.position.copy(SPAWN);
    this.player.rotation.y = this.facing;
    footShadow(this.player);
    this.scene.add(this.player);
    this.anim = new Animator(this.player, "player");
    this.anim.talkIntensity = 0.6;
    await this.anim.attachTools();
    this.pip = await model("pip");
    this.pip.position.copy(PIP_POS);
    this.pip.scale.setScalar(1.6);
    footShadow(this.pip, .35);
    this.scene.add(this.pip);
    this.pipEyes = Blinker.on(this.pip.getObjectByName("pip_head"));
    if (this.pip.getObjectByName("coil") instanceof THREE.Bone) this.pipRig = new SerpentRig(this.pip);
    this.npcs.push({ id: "pip", obj: this.pip, pos: PIP_POS, radius: 0.5, label: "Talk to Pip" });
    this.colliders.push(this.pipSeat);
  }

  private async placeResources() {
    // forest grove to the west, quarry to the east
    let seed = 1;
    for (const [x, z] of trees) {
      const kind = seed % 3 === 0 ? "tree_pine" : "tree_oak";
      const obj = await model(kind, seed);
      const stump = await model("tree_stump", seed);
      obj.position.set(x, 0, z);
      obj.rotation.y = seed * 1.3;
      obj.scale.setScalar(0.9 + (seed % 4) * 0.07);
      stump.position.set(x, 0, z);
      stump.visible = false;
      this.scene.add(obj, stump);
      this.addSway(obj);
      this.addFade(obj);
      foliage(stump);
      foliage(obj, kind === "tree_pine" ? .12 : .28, (seed * 0.618) % 1);
      this.nodes.push({ kind: "wood", obj, stump, pos: new THREE.Vector3(x, 0, z), radius: 0.55, hp: NODE_HP, respawnAt: 0, shake: 0, falling: 0 });
      seed++;
    }
    for (const [x, z, large] of rocks) {
      const obj = await model(large ? "rock_large" : "rock_small", seed++);
      obj.position.set(x, 0, z);
      obj.rotation.y = seed * 0.9;
      if (!large) obj.scale.setScalar(1.6);
      this.scene.add(obj);
      this.nodes.push({ kind: "stone", obj, stump: null, pos: new THREE.Vector3(x, 0, z), radius: large ? 1.0 : 0.6, hp: NODE_HP, respawnAt: 0, shake: 0, falling: 0 });
    }
    for (const n of this.nodes) this.colliders.push({ x: n.pos.x, z: n.pos.z, r: n.radius });
    const logs = await model("log_pile");
    logs.position.set(-8, 0, 0.5);
    logs.rotation.y = 0.4;
    const stones = await model("stone_pile");
    stones.position.set(9.5, 0, -3);
    foliage(logs);
    this.scene.add(logs, stones);
    this.colliders.push({ x: -8, z: 0.5, r: 0.8 }, { x: 9.5, z: -3, r: 0.6 });
  }

  private async placeDecor() {
    const rnd = (() => {
      let s = 1234;
      return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    })();
    const clear = (x: number, z: number, pad = 0) => {
      if (pathDist(x, z) < 1.5 + pad) return false;
      for (const st of Object.values(SITES)) if (Math.abs(x - st.pos.x - st.area.x) < st.area.hw + pad && Math.abs(z - st.pos.z - st.area.z) < st.area.hd + pad) return false;
      for (const a of RESERVED) if (Math.abs(x - a.x) < a.hw + pad && Math.abs(z - a.z) < a.hd + pad) return false;
      if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 1 + pad) return false;
      if (Math.hypot(x - RUNE_POS.x, z - RUNE_POS.z) < 2.5 + pad) return false;
      for (const n of this.nodes) {
        const r = n.radius + 1.2 + pad;
        if (Math.abs(x - n.pos.x) < r && Math.hypot(x - n.pos.x, z - n.pos.z) < r) return false;
      }
      return true;
    };
    // a ring of big trees around the valley edge
    const forest: THREE.Vector3[] = [];
    let seed = 50;
    for (let i = 0; i < 110; i++) {
      const a = (i / 110) * Math.PI * 2 + rnd() * 0.05;
      const r = PLAY_RADIUS + 1 + rnd() * 9;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const kind = rnd() < 0.45 ? "tree_pine" : "tree_oak";
      if (siteMask(x, z) > 0.3) continue;
      const t = await model(kind, seed++);
      t.position.set(x, groundHeight(x, z) - 0.2, z);
      t.scale.setScalar(1.1 + rnd() * 0.6);
      t.rotation.y = rnd() * 6;
      this.scene.add(t);
      forest.push(t.position);
      if (kind === "tree_oak") joinOakCrown(t);
      this.addSway(t);
      this.addFade(t);
      foliage(t, kind === "tree_pine" ? .12 : .28, rnd());
    }
    for (const [x, z, size, turn] of BLOSSOMS) {
      const tree = await model("tree_oak");
      tree.position.set(x, groundHeight(x, z) - .06, z);
      tree.scale.setScalar(size);
      tree.rotation.y = turn;
      joinOakCrown(tree, true);
      this.addSway(tree);
      this.addFade(tree);
      foliage(tree, .28, .65);
      this.scene.add(tree);
      this.colliders.push({ x, z, r: .46 * size });
    }
    for (let i = 0; i < 55; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 6 + rnd() * (PLAY_RADIUS - 8);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!clear(x, z)) continue;
      const b = await model("bush", seed++);
      b.position.set(x, 0, z);
      b.rotation.y = rnd() * 6;
      foliage(b);
      this.scene.add(b);
      this.colliders.push({ x, z, r: 0.5 });
    }
    // scattered props only when real models exist; the meadow covers the rest
    const props = ["grass_tuft", "flowers"].filter((n) => realModels.has(n));
    for (let i = 0; i < 120 && props.length; i++) {
      const x = (rnd() - 0.5) * 2 * (PLAY_RADIUS - 2);
      const z = (rnd() - 0.5) * 2 * (PLAY_RADIUS - 2);
      if (Math.hypot(x, z) > PLAY_RADIUS - 2 || !clear(x, z, -0.6)) continue;
      const f = await model(props[i % props.length], seed++);
      f.position.set(x, 0, z);
      f.rotation.y = rnd() * 6;
      this.scene.add(f);
    }
    const shade = this.paintGround(clear, forest);
    this.tickMeadow = createMeadow(this.scene, { radius: PLAY_RADIUS, height: groundHeight, clear, shade });
    // fence along the tavern plot's sides, lantern posts on the path
    for (const [x, z, ry] of [
      [-6.2, TAVERN_POS.z - 2, Math.PI / 2], [-6.2, TAVERN_POS.z + 0.1, Math.PI / 2], [6.2, TAVERN_POS.z - 2, Math.PI / 2], [-5.1, TAVERN_POS.z - 4.3, 0], [5.1, TAVERN_POS.z - 4.3, 0], [3, TAVERN_POS.z - 4.3, 0], [-3, TAVERN_POS.z - 4.3, 0],
    ] as [number, number, number][]) {
      const f = await model("fence");
      f.position.set(x, 0, z);
      f.rotation.y = ry;
      this.scene.add(f);
    }
    trailStones(this.scene, PATHS, groundHeight, seeded(271));
    for (const [x, z, turn] of posts) {
      const l = await model("lantern_post");
      l.position.set(x, 0, z);
      l.rotation.y = turn;
      this.scene.add(l);
      this.addFade(l, true);
      this.colliders.push({ x, z, r: 0.25 });
    }
    // butterflies
    const wingM = [new THREE.MeshStandardMaterial({ color: "#F6D04D", side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ color: "#F2F2F2", side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ color: "#E98AB0", side: THREE.DoubleSide })];
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Group();
      for (const sx of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.CircleGeometry(0.12, 5), wingM[i % 3]);
        w.position.x = sx * 0.1;
        w.name = sx < 0 ? "wl" : "wr";
        b.add(w);
      }
      const center = new THREE.Vector3((rnd() - 0.5) * 36, 1 + rnd(), (rnd() - 0.5) * 36);
      b.position.copy(center);
      this.scene.add(b);
      this.butterflies.push({ obj: b, phase: rnd() * 10, center });
    }
  }

  private addFade(obj: THREE.Object3D, post = false, depth?:number) {
    const mats: THREE.MeshStandardMaterial[] = [];
    obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.material = (m.material as THREE.MeshStandardMaterial).clone();
      mats.push(m.material as THREE.MeshStandardMaterial);
    });
    const bounds = new THREE.Box3().setFromObject(obj).expandByScalar(.28);
    if (depth) {
      // Low steps and paving in front of a portal cannot hide the player.
      bounds.min.z = obj.position.z - depth;
      bounds.max.z = obj.position.z + depth;
    }
    this.fadeables.push({ obj, mats, opacity: 1, post, bounds });
  }

  private updateFades(dt: number) {
    // A large oak on the rim can reach the lens even when its trunk is
    // several metres beyond the player. Test the actual zoomed sight line.
    const ray = this.sightLine;
    ray.origin.copy(this.camera.position);
    ray.direction.copy(this.player.position);
    ray.direction.y += 1;
    ray.direction.sub(ray.origin);
    const distanceSq = ray.direction.lengthSq();
    ray.direction.normalize();
    for (const f of this.fadeables) {
      let target = 1;
      if (f.bounds.containsPoint(ray.origin)) target = 0;
      else if (!this.cinematic && f.obj.visible && ray.intersectBox(f.bounds, this.sightHit)
        && ray.origin.distanceToSquared(this.sightHit) < distanceSq) target = f.post ? 0 : .19;
      if (Math.abs(f.opacity - target) < 0.01) continue;
      f.opacity = THREE.MathUtils.lerp(f.opacity, target, Math.min(1, dt * 8));
      if (Math.abs(f.opacity - target) < 0.01) f.opacity = target;
      for (const m of f.mats) {
        if (m.transparent !== (f.opacity < 1)) {
          m.transparent = f.opacity < 1;
          m.needsUpdate = true;
        }
        m.depthWrite = f.opacity >= 1;
        m.opacity = f.opacity;
        // Emissive lantern glass can still bloom through a nearly invisible post.
        m.visible = f.opacity > .025;
      }
    }
  }

  private addSway(obj: THREE.Object3D) {
    obj.traverse((o) => {
      if (/^leaves/i.test(o.name) && !/^leaves/i.test(o.parent?.name ?? "")) this.swaying.push({ obj: o, phase: Math.random() * 10, base: o.rotation.clone() });
    });
  }

  // ---- input ------------------------------------------------------------------

  private targets(): (Npc | Node | Spot)[] {
    const people = this.npcs.filter(n => n.obj.visible && n.obj.parent === this.player.parent);
    return this.room ? [...people, this.room.exit] : [...people, ...this.nodes, ...this.spots.values()];
  }

  private bindInput() {
    const canvas = this.renderer.domElement;
    window.addEventListener("keydown", (e) => {
      if (this.paused || this.hold || (e.target as HTMLElement).closest?.("input, textarea, .cm-editor")) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === "e" || k === " ") {
        e.preventDefault();
        if (!e.repeat) this.interact();
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => this.keys.clear());
    canvas.addEventListener("wheel", (e) => {
      if (this.activity || this.room) return;
      this.zoom = Math.min(2, Math.max(0.6, this.zoom + Math.sign(e.deltaY) * 0.1));
    }, { passive: true });
    const act = (e: PointerEvent) => {
      if (this.paused || this.hold || this.cinematic || e.button !== 0) return;
      this.waypoints = [];
      this.pendingInteract = null;
      const ndc = new THREE.Vector2((e.clientX / canvas.clientWidth) * 2 - 1, -(e.clientY / canvas.clientHeight) * 2 + 1);
      this.raycaster.setFromCamera(ndc, this.camera);
      const things = this.targets().filter(t => t.obj && ("kind" in t ? t.hp > 0 : !("use" in t) || t.label() !== null));
      const hits = this.raycaster.intersectObjects(things.map((t) => t.obj!), true);
      if (hits.length) {
        let o: THREE.Object3D | null = hits[0].object;
        while (o && !things.some((t) => t.obj === o)) o = o.parent;
        const thing = things.find((t) => t.obj === o);
        if (thing) {
          if (this.inReach(thing)) {
            this.target = null;
            this.doInteract(thing);
          } else {
            if (!("kind" in thing) && !("use" in thing)) {
              this.pursuit = new Pursuit();
              this.target = thing.pos.clone();
              this.pendingInteract = thing;
              return;
            }
            const dir = this.player.position.clone().sub(thing.pos).setY(0).normalize();
            this.target = this.room || ("use" in thing && /^(enter|pip-first|orchard|order)-/.test(thing.id))
              ? this.clickPath(thing.pos) : thing.pos.clone().addScaledVector(dir, thing.radius + 0.9);
            this.pendingInteract = thing;
          }
          return;
        }
      }
      const p = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p)) {
        this.target = this.room ? this.clickPath(p) : p;
      }
    };
    // A tap acts when the finger lifts, so the first finger of a pinch doesn't walk or open a door.
    const fingers = new Map<number, THREE.Vector2>();
    let pinched = false;
    const spread = () => {
      const [a, b] = [...fingers.values()];
      return a.distanceTo(b);
    };
    window.addEventListener("pointerdown", (e) => {
      // the sign over the founder's head sits in the middle of the view, right where a pinch starts
      if (e.target !== canvas && !(e.target as Element).closest?.(".prompt")) return;
      if (e.pointerType !== "touch") return act(e);
      fingers.set(e.pointerId, new THREE.Vector2(e.clientX, e.clientY));
      pinched ||= fingers.size > 1;
    });
    window.addEventListener("pointermove", (e) => {
      const finger = fingers.get(e.pointerId);
      if (!finger) return;
      const before = fingers.size === 2 ? spread() : 0;
      finger.set(e.clientX, e.clientY);
      if (before && !this.activity && !this.room) this.zoom = THREE.MathUtils.clamp(this.zoom * before / Math.max(1, spread()), 0.6, 2);
    });
    const lift = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId)) return;
      if (e.type === "pointerup" && !pinched && e.target === canvas) act(e);
      if (!fingers.size) pinched = false;
    };
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  private streets?: ReturnType<typeof playerGrid>;

  private invalidatePaths() {
    this.streets = undefined;
    this.residents.invalidate();
  }

  private get walkGrid() {
    return this.room?.grid ?? (this.streets ??= playerGrid(this.colliders, id => this.stagesShown(id)));
  }

  private clickPath(p: THREE.Vector3) {
    const end = p.clone();
    if (this.room) end.clamp(this.room.bounds.min, this.room.bounds.max).setY(0);
    const grid = this.walkGrid;
    const route = grid.route(this.player.position, end);
    this.waypoints = (route ?? []).map(q => new THREE.Vector3(q.x,0,q.z));
    return this.waypoints.shift() ?? end;
  }

  private inReach(t: Node | Npc | Spot) {
    return t.pos.distanceTo(this.player.position.clone().setY(0)) < t.radius + 1.5;
  }

  /** Proximity greetings should wait for the destination the player chose. */
  get enRoute() { return this.target !== null; }

  /** Walk a collision-aware route. Steering by hand cancels the trip. */
  walkTo(point: { x: number; z: number }, interact?: Node | Npc | Spot) {
    if (this.paused || this.hold || this.cinematic || this.room) return false;
    const path = this.walkGrid.route(this.player.position, point);
    if (!path) return false;
    this.keys.clear();
    this.waypoints = path.map(q => new THREE.Vector3(q.x, 0, q.z));
    this.target = this.waypoints.shift() ?? this.playerPos;
    this.pendingInteract = interact ?? null;
    this.pursuit = new Pursuit();
    return true;
  }

  seek(kind: Resource | "rune") {
    const targets = kind === "rune" ? this.npcs.filter(t => t.id === kind)
      : this.nodes.filter(n => n.kind === kind && n.hp > 0)
        .sort((a,b) => a.pos.distanceToSquared(this.player.position) - b.pos.distanceToSquared(this.player.position));
    return targets.some(t => this.walkTo(t.pos, t));
  }

  routeTo(point: { x: number; z: number }) {
    return this.room ? null : this.walkGrid.route(this.player.position, point);
  }

  get withPip() { return !!this.traveller?.root.visible; }
  get lampStrength() { return this.weather.lamps; }
  get pipPosition() { return this.withPip ? this.playerPos : this.pip.position.clone(); }

  travelWithPip(free: boolean, welcome = false) {
    if (free === this.withPip) return;
    this.anim.riding = free;
    this.pip.visible = !free;
    const seat = this.colliders.indexOf(this.pipSeat);
    if (free) {
      this.traveller ??= new Traveller(this.player, this.pip);
      const animate = welcome && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (seat >= 0) this.colliders.splice(seat, 1);
      this.traveller.arrive(animate);
      if (welcome) {
        if (animate) this.particles.sparkles(this.playerPos.add(new THREE.Vector3(0,.5,0)), 28, .6);
        sfx.solved();
      }
    } else {
      if (seat < 0) this.colliders.push(this.pipSeat);
      if (this.traveller) this.traveller.root.visible = false;
    }
    this.invalidatePaths();
  }

  pipGlance() { this.traveller?.lookBack(); }
  pipKeepsakes(colors: (number | null)[]) { this.traveller?.keepsakes(colors); }

  /** Recheck a resident's location when leaving the map. They may have stepped inside. */
  visit(id: string) {
    const spot = this.spots.get(id);
    if (spot?.label()) return this.walkTo(spot.pos,spot);
    if (id === "pip" && this.withPip) {
      this.hooks.pip();
      return true;
    }
    const room = this.residents.where()[id]?.room;
    if (room) return this.walkTo(doors[room], this.spots.get("enter-" + room));
    const person = this.npcs.find(n => n.id === (id === "pip" ? id : "v:" + id));
    return !!person && this.walkTo(person.pos, person);
  }

  interact() {
    if (this.nearest && !this.paused && !this.hold && !this.cinematic) {
      this.target = this.pendingInteract = null;
      this.doInteract(this.nearest);
    }
  }

  private doInteract(t: Node | Npc | Spot) {
    this.facing = Math.atan2(t.pos.x - this.player.position.x, t.pos.z - this.player.position.z);
    if ("use" in t) {
      if (this.hold || t.label() === null) return;
      this.keys.clear();
      t.use();
      return;
    }
    if ("kind" in t) {
      if (this.cooldown > 0 || t.hp <= 0) return;
      const swing = SWING[t.kind === "wood" ? "chop" : "mine"];
      // step in (or back) to striking distance: just outside the trunk, or a stride from the rock's face
      const away = this.player.position.clone().sub(t.pos).setY(0);
      const d = Math.max(away.length(), 1e-3);
      away.divideScalar(d);
      let reach = t.radius + 0.38;
      if (t.kind === "stone") {
        // the pick lands about 0.62 m ahead at knee-to-waist height: stand that far from the rock's face there
        for (const y of [0.35, 0.12]) {
          this.raycaster.set(t.pos.clone().addScaledVector(away, 4).setY(y), away.clone().negate());
          const face = this.raycaster.intersectObject(t.obj, true)[0];
          if (face) {
            reach = 4 - face.distance + (y > 0.2 ? 0.62 : 0.5);
            break;
          }
        }
      }
      const stand = Math.abs(d - reach) > 0.04 ? t.pos.clone().addScaledVector(away, reach) : this.player.position.clone();
      // More than a step away, they walk up first and keep the speed they came with.
      const far = d - reach, walk = far > 0.3 ? far / 3.2 : 0;
      this.cooldown = walk + swing.dur;
      this.pendingHit = { node: t, at: this.time + walk + swing.impact };
      // a low stone is struck where its top is, a boulder on its face
      let aim = 0;
      if (t.kind === "stone") {
        this.raycaster.set(stand.clone().addScaledVector(away, -0.62).setY(5), new THREE.Vector3(0, -1, 0));
        const top = this.raycaster.intersectObject(t.obj, true)[0]?.point.y ?? 0;
        aim = THREE.MathUtils.clamp((top - 0.25) / 0.8, 0, 0.3);
      }
      const strike = () => this.anim.play(t.kind === "wood" ? "chop" : "mine", { aim });
      if (!stand.equals(this.player.position)) this.stepIn = {
        from: this.player.position.clone(), to: stand, t: 0, dur: walk || 0.15,
        push: walk && Math.max(0, -this.velocity.dot(away)) / 3.2, strike: walk ? strike : undefined,
      };
      if (!walk) strike();
      return;
    }
    this.keys.clear();
    if (t.id !== "rune") this.talkTo = t.id;
    if (t.id === "rune") this.hooks.rune();
    else if (t.id === "pip") this.hooks.pip();
    else if (t.id.startsWith("v:")) this.hooks.villager(t.id.slice(2));
  }

  /** The tool lands: chips fly, the resource is gained. */
  private hit(t: Node) {
    if (t.hp <= 0) return;
    t.hp--;
    t.shake = 1;
    const hitPos = t.pos.clone().add(new THREE.Vector3(0, t.kind === "wood" ? 0.8 : 0.6, 0));
    if (t.kind === "wood") {
      sfx.chop();
      this.particles.chips(hitPos, "#C58B52");
      this.particles.chips(hitPos.clone().setY(3), "#7FB24A", 3);
    } else {
      sfx.clink();
      this.particles.chips(hitPos, "#A9A39A");
    }
    const sp = hitPos.clone().project(this.camera);
    this.hooks.gain(t.kind, ((sp.x + 1) / 2) * innerWidth, ((1 - sp.y) / 2) * innerHeight);
    if (t.hp <= 0) {
      t.respawnAt = this.time + RESPAWN_S;
      t.falling = 0.001;
    }
  }

  // ---- loop ---------------------------------------------------------------------

  /** From the player to the camera: low and close by default, higher the farther out it zooms. */
  private camOffset(lift = this.lift) {
    const pitch = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.35, 0.6, (this.zoom - 0.6) / 1.4), 1.2, lift)
      + .202 * THREE.MathUtils.smoothstep(lift,.85,1);
    // a narrow phone screen needs more distance to show the same width
    const distance = 11.8 * this.zoom * (1 + 0.3 * lift) * (this.camera.aspect < 1 ? 1.35 : 1);
    return new THREE.Vector3(0, 1 + Math.sin(pitch) * distance, Math.cos(pitch) * distance);
  }

  /** How far the camera has to rise (0..1) to look over the building in front of the player. */
  private liftNeeded() {
    const { x, z } = this.player.position;
    const near = Object.entries(SITES).filter(([id, { pos, solid }]) =>
      // the market's well is too small to hide anyone
      solid.hw >= 1 && this.sites.get(id)?.shown && Math.abs(x - pos.x - solid.x) < solid.hw + 3 && z < pos.z + solid.z + solid.hd && z > pos.z - 20);
    if (!near.length) return 0;
    const roofs = near.map(([id]) => {
      const site = this.sites.get(id)!;
      if (site.roof?.stage !== site.shown) site.roof = { stage: site.shown, at: roofHeights(site.root) };
      return site.roof!.at;
    });
    for (let lift = 0; lift < 1; lift += 0.125) {
      const to = this.camOffset(lift);
      let clear = true;
      // the eaves right above the player are left to the round window in the roof
      for (let d = 1.2; clear && d < to.z + 1.35; d += 0.5) {
        const y = 1 + (to.y - 1) * Math.min(1, d / to.z);
        // A chimney can sit between broad samples right against the lens.
        // Give it room on both sides while the player crosses the roofline.
        const margin=d>to.z-3.5?1.24:.22;
        for(const at of roofs) {
          for(let side=-1.5;side<=1.5;side+=.5){
            if(at(x+side,z+d)>y-margin){clear=false;break;}
          }
          if(!clear)break;
        }
      }
      if (clear) return lift;
    }
    return 1;
  }

  private resize() {
    const w = innerWidth;
    const h = innerHeight;
    // Keep a consistent pixel grid in the valley. HTML, text and the editor stay native.
    const pixelScale = Math.min(1, 768 / Math.min(w, h));
    const width = Math.round(w * pixelScale), height = Math.round(h * pixelScale);
    this.renderer.setSize(width, height, false);
    this.composer?.setSize(width, height);
    this.resized = true;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  async start() {
    // One of each kind of thing that fades, see-through: its first fade would stop the picture for a new shader.
    for (const { obj, mats } of new Map(this.fadeables.map(f => [f.obj.name || f.obj, f])).values()) {
      for (const m of mats) m.transparent = true;
      void this.compile(obj);
      for (const m of mats) m.transparent = false;
    }
    void this.compile(this.particles.spare);
    await this.compile(this.scene);
    this.renderer.setAnimationLoop(() => this.frame());
  }

  /** Compile the shaders a thing needs in a scene, side by side. Left to the next frame, each one waits for the one before. */
  private compile(obj: THREE.Object3D, scene = this.scene) {
    this.renderer.setRenderTarget(this.composer.readBuffer);
    const done = this.renderer.compileAsync(obj, this.camera, scene);
    this.renderer.setRenderTarget(null);
    return done;
  }

  /** Read the room behind a door the player walks up to, so that it opens at once. */
  private async expect(id: string) {
    this.expected.add(id);
    const { scene } = await prepareRoom(id);
    void this.compile(scene, scene);
    void this.compile(this.player, scene);
  }

  private frame() {
    const dt = Math.min(0.05, this.clock.getDelta());
    if (this.studying && !this.resized && this.paused && !this.hold && !this.activity && !this.cinematic && !this.building && !this.pendingHit) return;
    this.resized = false;
    this.time += dt;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.stepIn) {
      const s = this.stepIn;
      s.t = Math.min(1, s.t + dt / s.dur);
      this.player.position.lerpVectors(s.from, s.to, s.t * s.t * (3 - 2 * s.t) + s.push * s.t * (1 - s.t) ** 2);
      if (s.t >= 1) {
        this.stepIn = null;
        s.strike?.();
      }
    }
    if (this.pendingHit && this.time >= this.pendingHit.at) {
      this.hit(this.pendingHit.node);
      this.pendingHit = null;
    }
    if (this.activity) this.activity(dt, this.anim);
    else if (!this.cinematic && !this.paused && !this.hold) this.movePlayer(dt);
    else {
      this.velocity.set(0, 0, 0);
      this.animatePlayer(dt, 0);
    }
    if (!this.paused && this.keys.has("e") && this.nearest && "kind" in this.nearest) this.doInteract(this.nearest);
    this.updateNodes(dt);
    this.traveller?.update(this.time, dt, this.velocity.length());
    this.weather.update(dt, this.player.position, !!this.room);
    this.residents.update(dt, this.player.position, this.talkTo);
    this.updateVillagers(dt);
    if (this.room) this.room.light(this.weather.lamps);
    else this.updateAmbient(dt);
    this.updateBuild(dt);
    if (!this.activity) this.updateCamera(dt);
    if (!this.room) this.updateFades(dt);
    this.updatePrompt();
    for (const f of this.frameHooks) f(dt, this.time);
    this.particles.update(dt);
    if (!this.room) this.tickSky(this.time, this.camera);
    this.composer.render(dt);
  }

  private movePlayer(dt: number) {
    const k = this.keys;
    const dir = new THREE.Vector3((k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0), 0, (k.has("s") || k.has("arrowdown") ? 1 : 0) - (k.has("w") || k.has("arrowup") ? 1 : 0));
    if (dir.lengthSq() > 0) {
      this.target = null;
      this.pendingInteract = null;
    } else if (this.target) {
      const pending = this.pendingInteract;
      if (pending) {
        if (!("kind" in pending) && !("use" in pending) && (!pending.obj.visible || pending.obj.parent !== this.player.parent)) {
          this.target = this.pendingInteract = null;
          return;
        }
        if (this.inReach(pending)) {
          this.target = this.pendingInteract = null;
          this.doInteract(pending);
          this.velocity.set(0,0,0);
          return;
        }
        if (!("kind" in pending) && !("use" in pending)) {
          const next = this.pursuit.next(this.walkGrid, this.player.position, pending.pos, dt);
          if (!next) {
            this.target = this.pendingInteract = null;
            return;
          }
          this.target.set(next.x,0,next.z);
        }
      }
      dir.copy(this.target).sub(this.player.position).setY(0);
      if (dir.length() < .15 && this.waypoints.length) {
        this.target = this.waypoints.shift()!;
        dir.copy(this.target).sub(this.player.position).setY(0);
      } else if (dir.length() < 0.15) {
        this.target = null;
        this.pendingInteract = null;
        dir.set(0, 0, 0);
      }
    }
    const v = this.velocity;
    let speed = 0;
    if (dir.lengthSq() > 0) {
      dir.normalize();
      // Blend out of a sprint on the approach. Slow the last step so a
      // click target cannot be overshot on a long frame.
      const distance = this.target?.distanceTo(this.player.position) ?? 0;
      speed = k.has("shift") ? 7.4 : THREE.MathUtils.lerp(5.2, 7.4, THREE.MathUtils.smoothstep(distance, 5, 9));
      if (this.target) speed = Math.min(speed, 10 * distance);
      this.facing = Math.atan2(dir.x, dir.z);
    }
    if (!speed) this.blocked = 0;
    // stepping up to a tree or rock has its own move
    if (this.stepIn) v.set(0, 0, 0);
    else steer(v, dir.x * speed, dir.z * speed, dt);
    speed = 0;
    if (dt > 0 && v.lengthSq() > 1e-4) {
      const next = this.player.position.clone().addScaledVector(v, dt);
      this.resolve(next, dt);
      // a wall takes the push out of the stride
      v.copy(next).sub(this.player.position).divideScalar(dt);
      speed = v.length();
      this.player.position.copy(next);
    }
    this.animatePlayer(dt, this.stepIn?.strike ? 3.2 : speed);
  }

  private resolve(p: THREE.Vector3, dt = 0) {
    // A walker can stop an approach, but never displace the player. Leave
    // tangential motion free and let the player squeeze by in a tight gap.
    const old = this.player.position;
    let blocked = false;
    for (const n of this.npcs) if (dt && n.id.startsWith("v:") && n.obj.visible) {
      const d = Math.hypot(p.x-n.pos.x, p.z-n.pos.z);
      const before = Math.hypot(old.x-n.pos.x, old.z-n.pos.z);
      if (d > 0 && d < .7 && d < before && before > .45) {
        blocked = true;
        if (this.blocked >= .45) continue;
        const r = Math.min(before, .7) / d;
        p.x = n.pos.x + (p.x-n.pos.x)*r;
        p.z = n.pos.z + (p.z-n.pos.z)*r;
      }
    }
    this.blocked = blocked ? this.blocked + dt : 0;
    if (this.room) return this.room.resolve(p);
    const pr = 0.35;
    for (let iter = 0; iter < 2; iter++) {
      for (const c of this.colliders) {
        if (c.site && !this.stagesShown(c.site)) continue;
        const dx = p.x - c.x;
        const dz = p.z - c.z;
        const d = Math.hypot(dx, dz);
        const min = c.r + pr;
        if (d < min && d > 1e-5) {
          p.x = c.x + (dx / d) * min;
          p.z = c.z + (dz / d) * min;
        }
      }
    }
    const r = Math.hypot(p.x, p.z);
    if (r > PLAY_RADIUS - 1) p.multiplyScalar((PLAY_RADIUS - 1) / r);
    p.y = 0;
  }

  private animatePlayer(dt: number, speed: number) {
    this.heading.x = this.player.rotation.y;
    this.player.rotation.y = this.heading.turn(this.facing, dt);
    // cast while a stage builds, talk while a dialogue is open; look at whoever is in reach
    if (this.talkTo && !this.paused) this.talkTo = null;
    const loop = this.building ? "cast" : this.talkTo ? "talk" : "idle";
    if (loop !== this.playerLoop) this.anim.setLoop((this.playerLoop = loop));
    const p = this.player.position;
    const tgt = this.talkTo ? this.npcs.find((n) => n.id === this.talkTo) : this.nearest;
    if (this.onCover) this.anim.portrait(.17);
    else this.anim.lookAt(this.talkTo === "pip" && this.withPip ? .86 :
      tgt ? Math.atan2(tgt.pos.x - p.x, tgt.pos.z - p.z) - this.player.rotation.y : null);
    this.anim.update(dt, speed, speed > 6);
    for (const [k, a] of this.animators) if (k.startsWith("dev:")) a.update(dt);
  }

  private updateNodes(dt: number) {
    for (const n of this.nodes) {
      if (n.shake > 0) {
        n.shake = Math.max(0, n.shake - dt * 4);
        const s = Math.sin(n.shake * 30) * n.shake;
        if (n.kind === "wood") n.obj.rotation.z = s * 0.05;
        else n.obj.position.x = n.pos.x + s * 0.06;
      }
      if (n.falling > 0) {
        n.falling += dt;
        const t = Math.min(1, n.falling / 0.7);
        if (n.kind === "wood") {
          n.obj.rotation.z = (t * t * Math.PI) / 2.2;
          if (n.stump) n.stump.visible = true;
        } else n.obj.scale.setScalar(Math.max(0.0001, (1 - t) * (n.obj.userData.baseScale ??= n.obj.scale.x)));
        if (t >= 1) {
          n.falling = 0;
          if (n.pos.distanceTo(this.player.position) < n.radius + 2.2 && !this.anim.busy) this.anim.play("pickup");
          n.obj.visible = false;
          this.particles.dust(n.pos, 6, 1);
        }
      }
      if (n.hp <= 0 && n.falling === 0 && this.time > n.respawnAt) {
        n.hp = NODE_HP;
        n.obj.visible = true;
        n.obj.rotation.z = 0;
        n.obj.userData.grow = 0.001;
        if (n.stump) n.stump.visible = false;
      }
      if (n.obj.userData.grow) {
        const g = (n.obj.userData.grow += dt / 0.8);
        const base = (n.obj.userData.baseScale ??= n.obj.scale.x) as number;
        n.obj.scale.setScalar(base * easeOutBack(Math.min(1, g)));
        if (g >= 1) n.obj.userData.grow = 0;
      }
    }
  }

  private updateVillagers(dt: number) {
    const t = this.time;
    // villagers (anim.ts): the head turns to the player first and the body follows; they wave
    // hello when the player comes close (the player waves back) and gesture while talking
    for (const [id, v] of this.villagers) {
      if (!v.visible || v.parent !== this.player.parent) continue;
      const speed = v.userData.pace ?? this.residents.speed(id);
      const d = this.player.position.distanceTo(v.position);
      const a = this.animators.get(id);
      if (!a) continue;
      const to = Math.atan2(this.player.position.x - v.position.x, this.player.position.z - v.position.z);
      const attention = speed ? null : a.attend(d, to, this.animators, this.paused || !!this.cinematic);
      const talking = this.talkTo === `v:${id}`;
      const using = this.residents.clip(id, talking);
      a.hold(using);
      if (!speed) {
        const heading = v.userData.heading as Spring, most = TURN * dt;
        heading.turn(using ? v.userData.rot : attention ?? v.userData.rot, dt);
        v.rotation.y = heading.x = THREE.MathUtils.clamp(heading.x, v.rotation.y - most, v.rotation.y + most);
        heading.v = THREE.MathUtils.clamp(heading.v, -TURN, TURN);
      }
      a.lookAt(attention === null ? null : attention - v.rotation.y);
      if (talking !== !!v.userData.talking) a.setLoop((v.userData.talking = talking) ? "talk" : "idle");
      if (d < 4.2 && !talking && !this.paused && !this.cinematic && t - (this.greeted.get(id) ?? -1e9) > 60) {
        this.greeted.set(id, t);
        a.queue("wave", 0.25);
        if (!this.anim.busy) this.anim.queue("wave", 0.6);
      }
      a.update(dt, speed);
    }
  }

  private updateAmbient(dt: number) {
    const t = this.time;
    // everything that moves in the wind follows its strength, leaning downwind
    const w = weatherState.wind;
    const wt = this.weather.windTime;
    const dir = WEATHER_U.windDir.value;
    for (const s of this.swaying) {
      if (s.yaw === undefined) s.yaw = new THREE.Euler().setFromQuaternion(s.obj.parent?.getWorldQuaternion(new THREE.Quaternion()) ?? new THREE.Quaternion(), "YXZ").y;
      const lx = dir.x * Math.cos(s.yaw) - dir.y * Math.sin(s.yaw);
      const lz = dir.x * Math.sin(s.yaw) + dir.y * Math.cos(s.yaw);
      const amp = s.cloth ? 0.015 + w * 0.08 : 0.01 + w * 0.05;
      const lean = (s.cloth ? 0.1 : 0.035) * w;
      const f = s.cloth ? 2.4 : 1;
      s.obj.rotation.x = s.base.x + lz * lean + Math.sin(wt * 1.1 * f + s.phase) * amp;
      s.obj.rotation.z = s.base.z - lx * lean + Math.cos(wt * 0.8 * f + s.phase) * amp;
    }
    this.particles.wind.set(dir.x, 0, dir.y).multiplyScalar(0.2 + w * 2.6);
    // lanterns glow brighter at dusk, at night and under rain clouds
    const boost = .82 + this.weather.lamps * (1.32 + .045 * Math.sin(t * 4.4));
    lanternStrength.value = this.weather.lamps;
    this.villageLight?.tick(t);
    for (const [id, site] of this.sites) {
      const interior = site.shown >= SITES[id].litAt
        ? this.weather.lamps * (1.12 + .13 * Math.sin(SITES[id].pos.x * 7 + t * .34)) : 0;
      for (const pane of site.panes) pane.emissiveIntensity = interior;
    }
    for (const m of this.glows) m.emissiveIntensity = m.userData.glow > 1 ? m.userData.glow * boost : m.userData.glow;
    for (const l of this.lamps) l.intensity = l.userData.base * (0.8 + this.weather.lamps * 1.7);
    // butterflies shelter from rain and settle for the night
    const show = (1 - THREE.MathUtils.smoothstep(weatherState.rain, 0.08, 0.3)) * (1 - THREE.MathUtils.smoothstep(this.weather.night, 0.4, 0.7));
    this.butterflyShow = THREE.MathUtils.lerp(this.butterflyShow, show, Math.min(1, dt * 0.8));
    for (const b of this.butterflies) {
      b.obj.visible = this.butterflyShow > 0.02;
      b.obj.scale.setScalar(this.butterflyShow);
      const p = b.phase + t * 0.4;
      b.obj.position.set(b.center.x + Math.sin(p) * 3, b.center.y + Math.sin(p * 3) * 0.4, b.center.z + Math.cos(p * 0.7) * 3);
      b.obj.rotation.y = -p;
      const flap = Math.sin(t * 18 + b.phase) * 1.1;
      b.obj.getObjectByName("wl")!.rotation.y = flap;
      b.obj.getObjectByName("wr")!.rotation.y = -flap;
    }
    // Pip: gentle sway, head turns toward the player when close
    if (this.pip.visible) {
      const head = this.pip.getObjectByName("pip_head");
      const toPlayer = Math.atan2(this.player.position.x - PIP_POS.x, this.player.position.z - PIP_POS.z);
      const near = this.player.position.distanceTo(PIP_POS) < 7;
      const turn = (near ? toPlayer : -0.6) - this.pip.rotation.y;
      this.pip.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 3);
      if (this.pipRig) this.pipRig.update(t, dt, near);
      else if (head) {
        head.position.y = (head.userData.y ??= head.position.y) + Math.sin(t * 2.2) * 0.015;
        head.rotation.z = Math.sin(t * 1.3) * 0.12;
      }
      // Pip blinks, and blinks again on turning to the player
      if (near !== this.pip.userData.near) this.pipEyes?.blink();
      this.pip.userData.near = near;
      this.pipEyes?.update(dt);
    }
    // sails turn once they're up
    const sp = (n: string) => this.special.get(n);
    if (sp("sails") && this.stagesShown("mill") >= 10) sp("sails")!.rotation.z -= dt * (0.25 + w * 1.5);
    for (const f of this.flags) f.obj.rotation.y = f.base + Math.sin(wt * 1.9 + f.phase) * (0.05 + w * 0.42) + Math.sin(wt * 8.3 + f.phase) * (0.01 + w * 0.1);
    if (sp("bellows_lever")) sp("bellows_lever")!.rotation.x = Math.sin(t * 2.2) * 0.17;
    // the clock runs once the tower is finished (it stopped at the Long Quiet)
    if (sp("hand_hour") && this.stagesShown("clocktower") >= 14) {
      const d = new Date();
      const h = d.getHours() % 12 + d.getMinutes() / 60;
      sp("hand_hour")!.rotation.z = -(h / 12) * Math.PI * 2;
      sp("hand_minute")!.rotation.z = -((d.getMinutes() + d.getSeconds() / 60) / 60) * Math.PI * 2;
      if (sp("gear_01")) {
        sp("gear_01")!.rotation.z -= dt * 0.6;
        if (sp("gear_02")) sp("gear_02")!.rotation.z = -sp("gear_01")!.rotation.z * 1.6;
      }
    }
    for (const s of this.smokers) {
      if (!isShown(s.obj)) continue;
      s.timer -= dt;
      if (s.timer <= 0) {
        s.timer = 0.5;
        this.particles.smoke(s.obj.getWorldPosition(new THREE.Vector3()));
      }
    }
    // chimney smoke once the chimney exists
    if (this.stagesShown("tavern") >= 10) {
      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0) {
        this.smokeTimer = 0.45;
        this.particles.smoke(TAVERN_POS.clone().add(new THREE.Vector3(-4.37, 9.46, -1.22)));
      }
    }
    // A build can take place across the valley from the player at the rune.
    // Track the shot so distant steps and eaves keep their contact shadows.
    const focus = this.cinematic?.look ?? this.player.position;
    this.sun.position.copy(focus).addScaledVector(ATMOS.sunDir, 50);
    this.sun.target.position.copy(focus);
  }

  private updateBuild(dt: number) {
    const b = this.building;
    if (!b) return;
    b.t += dt;
    const n = b.meshes.length;
    const stagger = Math.min(0.06, 1.4 / Math.max(1, n));
    let doneAll = true;
    b.meshes.forEach((m, i) => {
      const t = Math.max(0, Math.min(1, (b.t - 0.4 - i * stagger) / 0.45));
      if (t < 1) doneAll = false;
      const e = easeOutBack(t);
      m.scale.copy(b.base[i].s).multiplyScalar(Math.max(0.0001, e));
      m.position.y = b.base[i].y + (1 - t) * 2.5;
    });
    if (doneAll) {
      const building = this.sites.get(b.id)!;
      building.settle(building.shown);
      this.particles.sparkles(b.at, 30, 4);
      this.building = null;
    }
  }

  private updateCamera(dt: number) {
    let pos: THREE.Vector3;
    let look: THREE.Vector3;
    const c = this.cinematic;
    if (c) {
      c.t += dt;
      pos = c.pos;
      look = c.look;
      if (c.t > c.dur) this.cinematic = null;
    } else if (this.room) {
      ({ pos, look } = this.room.camera(this.camera.aspect, this.player.position));
    } else {
      this.lift = THREE.MathUtils.lerp(this.lift, this.liftNeeded(), Math.min(1, dt * 3));
      look = this.player.position.clone().add(new THREE.Vector3(0, 1, 0));
      pos = this.player.position.clone().add(this.camOffset());
    }
    // Widen the lens for portrait screens without moving the camera into
    // trees or neighbouring buildings. Restore the walking lens on return.
    const fov = c && this.camera.aspect < 1.5
      ? 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(WALK_FOV / 2)) * 1.5 / this.camera.aspect))
      : WALK_FOV;
    if (Math.abs(this.camera.fov - fov) > .001) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, fov, Math.min(1, dt*6));
      this.camera.updateProjectionMatrix();
    }
    this.cam.lerp(pos, Math.min(1, dt * (c ? 2 : 5)));
    this.camera.position.copy(this.cam);
    const curLook = (this.camera.userData.look ??= look.clone()) as THREE.Vector3;
    curLook.lerp(look, Math.min(1, dt * (c ? 2 : 6)));
    this.camera.lookAt(curLook);
    if (!c) this.conversation.apply(dt, this.camera, curLook);
    this.sightTarget.copy(c ? this.camera.position : look);
  }

  private updatePrompt() {
    let best: Node | Npc | Spot | null = null;
    let bestD = Infinity;
    if (!this.paused && !this.cinematic && !this.hold) {
      const pp = this.player.position.clone().setY(0);
      for (const t of this.targets()) {
        if ("kind" in t && t.hp <= 0) continue;
        if ("use" in t && t.label() === null) continue;
        const d = t.pos.distanceTo(pp) - t.radius;
        if (d < 9 && "use" in t && t.id.startsWith("enter-") && !this.expected.has(t.id.slice(6))) void this.expect(t.id.slice(6));
        if (d < 1.5 && d < bestD) {
          best = t;
          bestD = d;
        }
      }
    }
    this.nearest = best;
    if (!best) return this.hooks.prompt(null, 0, 0);
    const label = "kind" in best ? (best.kind === "wood" ? "Chop" : "Mine") : "use" in best ? (best.label() ?? "") : best.label;
    const h = "kind" in best ? (best.kind === "wood" ? 2.4 : 1.6) : "use" in best ? (best.height ?? 1.6) : 1.9;
    const top = best.pos.clone().add(new THREE.Vector3(0, h, 0)).project(this.camera);
    this.hooks.prompt(label, ((top.x + 1) / 2) * innerWidth, ((1 - top.y) / 2) * innerHeight);
  }

  /** Dev: play an animation on the player, a villager (building id or model id), a lineup model, or "all". */
  playAnim(name: AnyAnim, who = "player", big = false) {
    const list = who === "all" ? [this.anim, ...this.animators.values()] : who === "player" ? [this.anim] : [...this.animators.entries()].filter(([k, a]) => k === who || k === `dev:${who}` || a.id === who).map(([, a]) => a);
    for (const a of list) a.play(name, { big });
    return list.length;
  }

  /** Dev: every character in a row just in front of the player, to try the animations on. */
  async animLineup() {
    const at = this.player.position.clone().add(new THREE.Vector3(0, 0, 2.6));
    for (const [id, a] of await lineup(this.scene, at)) this.animators.set(`dev:${id}`, a);
  }

  /** Where the player stands, for the dev hook. */
  teleport(x: number, z: number) {
    this.velocity.set(0, 0, 0);
    this.player.position.set(x, 0, z);
  }

  // ---- for village life (src/life) ------------------------------------------------

  /** Give an activity its own player motion and camera until it returns us
   * to the same place. Leave weather, lighting and the rest of the village live. */
  takeStage(clip: string, frame: (dt: number, animator: Animator) => void) {
    if (this.room || this.paused || this.hold || this.cinematic || this.building || this.pendingHit || this.stepIn) return;
    const home = this.playerPos;
    const rotation = this.player.rotation.y;
    this.hold = this.paused = true;
    this.keys.clear();
    this.target = this.pendingInteract = this.nearest = null;
    this.velocity.set(0, 0, 0);
    this.anim.beginActivity(clip);
    this.playerLoop = "idle";
    this.activity = frame;
    return () => {
      this.activity = undefined;
      this.anim.stop();
      this.player.position.copy(home);
      this.player.rotation.y = rotation;
      this.camera.position.copy(this.cam);
      this.camera.lookAt(this.camera.userData.look ?? home);
      this.hold = this.paused = false;
      this.keys.clear();
    };
  }

  addSpot(spot: Spot) {
    this.spots.set(spot.id, spot);
  }

  removeSpot(id: string) {
    this.spots.delete(id);
  }

  /** Run every frame (dt and world time in seconds); returns a function that stops it. */
  onFrame(fn: (dt: number, time: number) => void) {
    this.frameHooks.add(fn);
    return () => this.frameHooks.delete(fn);
  }

  /** Put an object in the world with the shared weather look (wet sheen, cloud shadows); optional collider radius. */
  addProp(obj: THREE.Object3D, collide = 0, fadeDepth?:number) {
    if (fadeDepth) this.addFade(obj,false,fadeDepth);
    this.scene.add(obj);
    obj.traverse((o) => (o as THREE.Mesh).isMesh && [(o as THREE.Mesh).material].flat().forEach(addWeather));
    if (collide > 0) this.block(obj.position.x, obj.position.z, collide);
  }

  /** Whether the walls around a point have faded out, so that the camera sees in. */
  seesInto(p: THREE.Vector3) {
    return this.fadeables.some(f => f.opacity < 1 && f.bounds.containsPoint(p));
  }

  /** Could the player see somebody standing there? */
  sees(p: THREE.Vector3) {
    const s = this.screenPos(p.clone().setY(.8));
    return !this.indoors && !s.behind && p.distanceTo(this.playerPos) < 40 &&
      Math.abs(s.x / innerWidth - .5) < .62 && Math.abs(s.y / innerHeight - .5) < .62;
  }

  /** The way to p from the nearest ground nobody is looking at. Empty if nobody can see p either. */
  wayIn(p: THREE.Vector3) {
    if (this.sees(p)) for (const r of [6, 9, 12, 16, 22]) for (let k = 0; k < 16; k++) {
      const from = this.residents.streets.near({ x: p.x + r * Math.sin(k * Math.PI / 8), z: p.z + r * Math.cos(k * Math.PI / 8) });
      const way = from && !this.sees(new THREE.Vector3(from.x, 0, from.z)) && this.residents.streets.route(from, p);
      if (way) return [from, ...way, p].map(q => new THREE.Vector3(q.x, 0, q.z));
    }
    return [];
  }

  /** A post or buttress with an open walkway alongside. */
  block(x:number,z:number,r:number) {
    this.colliders.push({x,z,r});
    this.invalidatePaths();
  }

  /** The player's position on the ground (a copy) and the way they face (radians). */
  get playerPos() {
    return this.player.position.clone();
  }
  get playerFacing() {
    return this.facing;
  }
  /** The player's root object (attach a fishing line to it, read its hand, ...). */
  get playerObject(): THREE.Object3D {
    return this.player;
  }

  /** Borrow the actual cast for the menu. Interaction points and collision
   * stay put, and the borrowed actors return before the first input. */
  titleCast() {
    this.onCover = true;
    // Aim the founder through facing. Writing the rotation each frame fights
    // the turn spring, and the feet step round as if they never stop turning.
    const pose = this.facing;
    const aim = (yaw: number) => {
      this.facing = this.player.rotation.y = yaw;
      this.heading.v = 0;
    };
    aim(-.46);
    const fox = this.spots.get("orchard-fox")?.obj;
    const partner = this.withPip ? fox : this.pip;
    const start = this.playerPos;
    const screenProps = this.scene.children.filter(o =>
      o.name === "lantern_post" && o.position.distanceToSquared(start) < 24);
    if (fox && fox !== partner) screenProps.push(fox);
    const saved = [...screenProps, ...(partner ? [partner] : [])].map(o =>
      ({ o, visible:o.visible, position:o.position.clone(), yaw:o.rotation.y, scale:o.scale.clone() }));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    return {
      frame: (narrow: boolean) => {
        for (const o of screenProps) o.visible = false;
        if (still) {
          this.anim.eyes?.openForStill();
          this.pipEyes?.openForStill();
        }
        if (!partner) return;
        const pip = partner === this.pip;
        const step = narrow ? -.71 : pip ? -.92 : -1.07;
        partner.position.set(start.x + step, 0, start.z + (pip ? .17 : -.09));
        partner.rotation.y = pip ? .31 : .56;
        partner.scale.setScalar(pip ? 1.45 : 1.08);
      },
      release: () => {
        this.onCover = false;
        aim(pose);
        for (const {o,visible,position,yaw,scale} of saved) {
          o.position.copy(position);
          o.rotation.y = yaw;
          o.scale.copy(scale);
          o.visible = visible;
        }
      },
    };
  }

  /** Turn the player toward a point. */
  face(p: THREE.Vector3) {
    this.facing = Math.atan2(p.x - this.player.position.x, p.z - this.player.position.z);
  }

  /** Dust, chips and the wind they drift in (particles.ts). */
  get fx() {
    return this.particles;
  }

  /** World time in seconds since the game started. */
  get now() {
    return this.time;
  }

  /** Screen position (CSS pixels) of a world point, for floating UI. */
  screenPos(p: THREE.Vector3) {
    const v = p.clone().project(this.camera);
    return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight, behind: v.z > 1 };
  }
}
