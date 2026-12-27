import * as THREE from "three";

// One low-resolution light field for the whole village. A lantern warms the
// path, steps, visitors and grass without adding a real-time light per post.
const size = 384;
const scale = 4; // texels per metre, centred on the 92 m playable area
const pixels = new Uint8Array(size * size);
const light = new THREE.DataTexture(pixels, size, size, THREE.RedFormat);
light.magFilter = light.minFilter = THREE.LinearFilter;
export const lanternMap = { value: light };
export const lanternStrength = { value: 0 };
export const lanternSpan = size / scale;

function pool(x: number, z: number) {
  const u = size / 2 + x * scale, v = size / 2 + z * scale;
  const r = 3.2 * scale;
  for (let y = Math.max(0, Math.floor(v-r)); y <= Math.min(size-1, v+r); y++) {
    for (let i = Math.max(0, Math.floor(u-r)); i <= Math.min(size-1, u+r); i++) {
      const d = ((i+.5-u)**2 + (y+.5-v)**2) / (r*r);
      if (d >= 1) continue;
      const index = y*size+i;
      pixels[index] = Math.min(255, pixels[index] + 216*(1-d)**3);
    }
  }
}

// Exporters group several glass lanterns into a single glow mesh. Find the
// separate bulbs once in world coordinates, then follow their stage visibility.
export function villageLights(scene: THREE.Scene) {
  const bulbs: { mesh: THREE.Mesh; positions: THREE.Vector3[] }[] = [];
  scene.updateMatrixWorld(true);
  const pos = new THREE.Vector3();
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material) || mesh.material.name !== "glow") return;
    const positions: THREE.Vector3[] = [];
    const vertices = mesh.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      pos.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld);
      if (pos.y < .5 || pos.y > 3.7 || positions.some(p => p.distanceToSquared(pos) < .81)) continue;
      positions.push(pos.clone());
    }
    bulbs.push({ mesh, positions });
  });
  return () => {
    pixels.fill(0);
    for (const { mesh, positions } of bulbs) {
      if ((mesh.material as THREE.Material).userData.glow <= .15) continue;
      let o: THREE.Object3D | null = mesh;
      while (o && o.visible) o = o.parent;
      if (!o) for (const p of positions) pool(p.x, p.z);
    }
    light.needsUpdate = true;
  };
}
