import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { PLACEHOLDERS } from "./placeholders.ts";

// Loads public/models/<name>.glb when it exists (see ART.md), otherwise the
// procedural placeholder with the same node names.

const loader = new GLTFLoader();
const cache = new Map<string, Promise<THREE.Object3D | null>>();
const retryAt = new Map<string, number>();

// Share both the pending request and a short-lived failure. Several portraits
// and actors can ask for the same asset as a save resumes. A later visit is a
// chance to recover, without making every stand-in immediately retry.
function load(name: string) {
  if (Date.now() >= (retryAt.get(name) ?? Infinity)) {
    retryAt.delete(name);
    cache.delete(name);
  }
  let pending = cache.get(name);
  if (!pending) {
    pending = fetchGlb(name).then(scene => {
      if (scene) realModels.add(name);
      else retryAt.set(name, Date.now() + 10_000);
      return scene;
    });
    cache.set(name, pending);
  }
  return pending;
}

async function fetchGlb(name: string): Promise<THREE.Object3D | null> {
  try {
    const res = await fetch(`${import.meta.env?.BASE_URL ?? "/"}models/${name}.glb`, { cache: "no-cache" });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    // The dev server answers unknown paths with index.html; only real glTF
    // binaries start with the "glTF" magic.
    if (buf.byteLength < 4 || new TextDecoder().decode(new Uint8Array(buf, 0, 4)) !== "glTF") return null;
    const gltf = await loader.parseAsync(buf, "");
    const scene = gltf.scene;
    scene.name = name;
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mt of mats) {
          const std = mt as THREE.MeshStandardMaterial;
          if (std.map?.magFilter === THREE.NearestFilter) std.map.minFilter = THREE.NearestMipmapLinearFilter;
          if (std.name?.toLowerCase().startsWith("glow") && std.emissive) {
            // Painted models carry their hue in the emission channel and vertex colors.
            if (!std.emissive.getHex()) std.emissive.copy(std.color);
            std.emissiveIntensity = std.name === "glow_rune" ? .85 : 1.25;
          }
        }
      }
    });
    return scene;
  } catch (err) {
    console.warn(`model ${name}: could not load, using placeholder`, err);
    return null;
  }
}

/** A failed villager download must not hold up a chapter opening. */
export async function characterModel(name: string) {
  return model(name).catch(() => PLACEHOLDERS.player());
}

/** True once the real model for `name` has been found. */
export const realModels = new Set<string>();

export async function preload(names: string[], progress?: (fraction: number) => void) {
  let settled = 0;
  await Promise.all(
    names.map((n) => {
      const pending = load(n);
      return progress ? pending.then(() => progress(++settled / names.length)) : pending;
    }),
  );
}

/**
 * A fresh instance of a model. Call preload() first; seed varies the
 * placeholder's shape and colours so repeated trees and rocks differ.
 */
export async function model(name: string, seed = 1): Promise<THREE.Object3D> {
  const real = await load(name);
  if (real) return real.getObjectByName("ValleyRig") ? cloneSkinned(real) : real.clone(true);
  const make = PLACEHOLDERS[name];
  if (!make) throw new Error(`no model or placeholder for ${name}`);
  return make(seed);
}
