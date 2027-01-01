import * as THREE from "three";
import { model } from "./models.ts";
import { WalkGrid, type Point } from "./navigation.ts";
import { doors, SITES } from "./layout.ts";
import { capacity, guestSpots } from "../life/schedule.ts";
import type { Spot } from "./world.ts";

const rooms = new Map<string, Promise<Room>>();
const moon = new THREE.Color("#adc2ff"), shade = new THREE.Color("#434b87");
const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });

export function entrance(id: string, name: string, use: () => void): Spot {
  const { x, z } = doors[id];
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.65, .7), hitMaterial);
  const front = SITES[id].pos.z + SITES[id].solid.hd;
  const face: Record<string, number> = { market: 20.4, dock: 4.6, observatory: -34.4, apothecary: 24 };
  hit.position.set(x, id === "observatory" ? 2.6 : 1.35, face[id] ?? front);
  hit.updateMatrixWorld();
  return {
    id: "enter-" + id, pos: new THREE.Vector3(x, 0, z), obj: hit, radius: .58, height: 2.35,
    label: () => "Enter " + (id === "market" ? "Myriam's trading pavilion" : name.replace(/^The /, "the ")),
    use,
  };
}

async function readRoom(id: string) {
  const root = await model("interior_" + id).catch(() => null);
  const valid = root && ["room", "door", "spot_host", "spot_bed", ...guestSpots.slice(0,capacity(id))].every(n => root.getObjectByName(n));
  // A failed download gets another chance at the next visit.
  if (!valid) rooms.delete(id);
  return new Room(id, valid ? root : placeholder());
}

export function prepareRoom(id: string) {
  let room = rooms.get(id);
  if (!room) rooms.set(id, room = readRoom(id));
  return room;
}

// The download can finish after a cancelled visit or a night in the spare room.
export async function loadRoom(id: string) {
  const ready = prepareRoom(id);
  const notice = document.createElement("button");
  notice.className = "plate";
  notice.style.cssText = "position:fixed;left:50%;top:65%;transform:translateX(-50%);z-index:9999;padding:12px 22px";
  notice.textContent = "Opening door... Cancel (Esc)";
  const show = window.setTimeout(() => document.body.append(notice), 250);
  let timeout: number;
  const cancel = new Promise<null>(resolve => notice.onclick = () => resolve(null));
  const escape = (e: KeyboardEvent) => { if (e.key === "Escape") notice.click(); };
  window.addEventListener("keydown", escape);
  try {
    const spare = new Promise<Room>(resolve => {
      timeout = window.setTimeout(() => resolve(new Room(id, placeholder())), 2500);
    });
    return await Promise.race([ready, spare, cancel]);
  } finally {
    window.clearTimeout(show);
    window.clearTimeout(timeout!);
    window.removeEventListener("keydown", escape);
    notice.remove();
  }
}

export class Room {
  readonly scene = new THREE.Scene();
  readonly grid: WalkGrid;
  readonly bounds: THREE.Box3;
  readonly obstacles: THREE.Box3[] = [];
  readonly spots = new Map<string, THREE.Vector3>();
  readonly fire?: THREE.Vector3;
  readonly exit: Spot;
  private key = new THREE.DirectionalLight("#ffebd5", 1.82);
  private sky = new THREE.HemisphereLight("#fff0e3", "#c89980", 1.44);
  private lamps: THREE.PointLight[] = [];
  private glass = new Set<THREE.MeshStandardMaterial>();

  constructor(readonly id: string, readonly root: THREE.Object3D) {
    this.scene.background = new THREE.Color("#221e2c");
    const key = this.key;
    key.position.set(-3, 8, 5);
    key.castShadow = true;
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, far: 30 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.mapSize.set(1024,1024);
    key.shadow.normalBias = .025;
    key.shadow.bias = -.0003;
    this.scene.add(root, key, this.sky);
    root.updateWorldMatrix(true,true);
    let lights = 0;
    const fire = root.getObjectByName("light_hearth") ?? root.getObjectByName("light_stove");
    this.fire = fire?.getWorldPosition(new THREE.Vector3());
    root.traverse(o => {
      if (o.name.startsWith("col_")) {
        o.visible = false;
        this.obstacles.push(new THREE.Box3().setFromObject(o));
      }
      if (o.name === "door" || o.name.startsWith("spot_")) {
        this.spots.set(o.name, o.getWorldPosition(new THREE.Vector3()).setY(0));
      }
      if (o.name.startsWith("light_") && lights++ < 4) {
        const lamp = new THREE.PointLight("#ffac53", 3.35, 5);
        this.scene.add(lamp);
        this.lamps.push(lamp);
        o.getWorldPosition(lamp.position);
        lamp.position.y += .27;
      }
      if (o instanceof THREE.Mesh) for (const mat of [o.material].flat()) {
        if (mat.name === "Valley_glass") {
          this.glass.add(mat);
          mat.color.set("#78c4e1");
          mat.emissive.set("#66bbff");
          mat.emissiveMap = mat.map;
          mat.emissiveIntensity = .32;
        }
      }
    });
    const floor = root.getObjectByName("floor") ?? root.getObjectByName("room")!;
    this.bounds = new THREE.Box3().setFromObject(floor);
    this.grid = new WalkGrid(this.bounds, .16, this.obstacles);
    const pos = this.spots.get("door")!;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2, .75, 1.65), hitMaterial);
    hit.position.copy(pos).y = .3;
    this.scene.add(hit);
    this.exit = { id: "exit", pos, obj: hit, radius: .35, height: 1.85, label: () => "Go outside", use: () => {} };
  }

  light(dusk: number) {
    this.key.intensity = 1.82 - 1.21*dusk;
    this.sky.intensity = 1.44 - .76*dusk;
    this.key.color.set(0xffebd5).lerp(moon, dusk);
    this.sky.color.set(0xfff0e3).lerp(moon, dusk);
    this.sky.groundColor.set(0xc89980).lerp(shade, dusk);
    for (const lamp of this.lamps) lamp.intensity = 3.35 + 3.3*dusk;
    for (const pane of this.glass) {
      pane.color.set(0x78c4e1).lerp(shade, dusk);
      pane.emissiveIntensity = .32 - .26*dusk;
    }
  }

  facing(spot: string) {
    const v = this.root.getObjectByName(spot)!.getWorldDirection(new THREE.Vector3());
    return Math.atan2(v.x, v.z);
  }

  resolve(p: THREE.Vector3) {
    const { min, max } = this.bounds;
    const r = .35, clamp = THREE.MathUtils.clamp;
    p.y = 0;
    for (let i = 0; i < 2; i++) {
      for (const box of this.obstacles) {
        const x = clamp(p.x,box.min.x,box.max.x), z = clamp(p.z,box.min.z,box.max.z);
        const d = Math.hypot(p.x-x, p.z-z);
        if (!d) {
          // At a sprint the last step can exceed the body radius by 2 cm.
          const side = [p.x-box.min.x, box.max.x-p.x, p.z-box.min.z, box.max.z-p.z];
          const i = side.indexOf(Math.min(...side));
          if (i < 2) p.x = i ? box.max.x+r : box.min.x-r;
          else p.z = i === 3 ? box.max.z+r : box.min.z-r;
        } else if (d < r) {
          p.x = x + (p.x-x)*r/d;
          p.z = z + (p.z-z)*r/d;
        }
      }
      p.x = clamp(p.x, min.x+r, max.x-r);
      p.z = clamp(p.z, min.z+r, max.z-r);
    }
  }

  camera(aspect: number, player: Point) {
    const size = this.bounds.getSize(new THREE.Vector3());
    const d = Math.max(size.z * 1.86, size.x * 2.22 / aspect);
    const look = new THREE.Vector3(player.x * .12, .85, player.z * .1);
    return { pos: look.clone().add(new THREE.Vector3(0, .62*d, .785*d)), look };
  }
}

export async function fade(change: () => void) {
  const curtain = document.createElement("div");
  curtain.style.cssText = "position:fixed;inset:0;background:#201822;z-index:9999";
  document.body.append(curtain);
  try {
    await curtain.animate({ opacity: [0,1] }, 155).finished;
    change();
    await new Promise(requestAnimationFrame);
    await curtain.animate({ opacity: [1,0] }, 205).finished;
  } finally {
    curtain.remove();
  }
}

/** A furnished spare room, using the same markers and collision boxes as a GLB. */
export function placeholder() {
  const root = new THREE.Group(), room = new THREE.Group();
  room.name = "room";
  root.add(room);
  const beam = "#613d32", oak = "#aa6840", cream = "#e5b981", blue = "#487878";
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, name = "") {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshStandardMaterial({ color }));
    m.position.set(x,y,z);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    room.add(m);
  }
  function marker(name: string, x: number, z: number, yaw = 0, y = 0) {
    const o = new THREE.Object3D();
    o.name = name;
    o.position.set(x,y,z);
    o.rotation.y = yaw;
    root.add(o);
  }
  box(0,-.16,0,10,.3,8,beam,"floor");
  for (let i = 0; i < 16; i++) box(0,-.03,i*.5-3.75,10,.06,.485,i%3 ? "#bd8153" : "#bd7847");
  box(0,1.75,-4,10,3.5,.2,cream);
  for (const side of [-1,1]) {
    box(4.98*side,1,0,.18,2,8,cream);
    box(4.98*side,2,0,.24,.17,8,beam);
    box(3*side,.2,4,4,.4,.2,beam);
    for (const x of [1.8,4.86]) box(x*side,1.75,-3.84,.23,3.5,.2,beam);
    box(3.3*side,2,-3.82,1.7,1.75,.14,beam);
    for (const x of [-.35,.35]) for (const y of [1.65,2.35])
      box(3.3*side+x,y,-3.73,.61,.61,.1,"#ffda89");
    marker("light_window"+side,3.3*side,-3.2,0,2.3);
  }
  box(0,3.45,-3.85,10,.2,.25,beam);
  box(0,.015,.3,5.2,.02,4.4,"#903e37");
  box(0,.03,.3,4.95,.02,4.15,cream);
  box(0,.045,.3,4.78,.02,3.98,"#903e37");
  box(0,.46,-1,3,.92,.8,oak);
  box(0,.95,-1,3.22,.1,1,beam);
  box(0,.5,-1,3.22,1,1,beam,"col_counter");
  box(-3.8,.3,-2,1.6,.6,3,beam);
  box(-3.8,.67,-2,1.55,.18,2.9,blue);
  box(-3.8,.82,-3,1.15,.18,.55,cream);
  box(-3.8,.44,-2,1.6,.88,3,beam,"col_bed");
  box(0,.025,3.42,1.95,.04,1.12,blue);
  marker("door",0,3.35,Math.PI);
  marker("spot_host",0,-2);
  marker("spot_bed",-2.37,-2.7,1.5);
  guestSpots.forEach((s,i) => marker(s, i%2 ? 2.2 : -2.2, -1.65 + Math.floor(i/2)*1.14, i%2 ? -2 : 2));
  return root;
}
