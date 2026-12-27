import * as THREE from "three";

// One low-resolution light field for the whole village. A lantern warms the
// path, steps, visitors and grass without adding a real-time light per post.
const size = 384;
const scale = 4; // texels per metre, centred on the 92 m playable area
// R is warm light, G is the ambient shadow against a foundation. Both stay
// fixed as the camera moves and only need repainting after construction.
const pixels = new Uint8Array(size * size * 2);
const light = new THREE.DataTexture(pixels, size, size, THREE.RGFormat);
light.magFilter = light.minFilter = THREE.LinearFilter;
export const lanternMap = { value: light };
export const lanternStrength = { value: 0 };
export const lanternSpan = size / scale;
const time = { value: 0 };

function pool(x: number, z: number) {
  const u = size / 2 + x * scale, v = size / 2 + z * scale;
  const r = 3.85 * scale;
  for (let y = Math.max(0, Math.floor(v-r)); y <= Math.min(size-1, v+r); y++) {
    for (let i = Math.max(0, Math.floor(u-r)); i <= Math.min(size-1, u+r); i++) {
      const d = ((i+.5-u)**2 + (y+.5-v)**2) / (r*r);
      if (d >= 1) continue;
      const index = (y*size+i)*2;
      pixels[index] = Math.min(255, pixels[index] + 228*(1-d)**3);
    }
  }
}

interface Footprint { x: number; z: number; hw: number; hd: number; stages: () => number }

function foundation(box: Footprint) {
  const stage = box.stages();
  if (stage < 2) return;
  const x = size / 2 + box.x * scale, z = size / 2 + box.z * scale;
  const w = (box.hw + 1.9) * scale, h = (box.hd + 1.9) * scale;
  for (let j = Math.max(0, Math.floor(z-h)); j < Math.min(size, z+h); j++) {
    for (let i = Math.max(0, Math.floor(x-w)); i < Math.min(size, x+w); i++) {
      const dx = Math.max(0, Math.abs(i+.5-x)/scale - box.hw);
      const dz = Math.max(0, Math.abs(j+.5-z)/scale - box.hd);
      const ambient = 1 - THREE.MathUtils.smoothstep(Math.hypot(dx,dz), .06, 1.85);
      pixels[(j*size+i)*2+1] = Math.round(255 * ambient * Math.min(1, stage/5));
    }
  }
}

// One depth-tested point per flame. Project in world units, including when
// the lens changes. Depth testing keeps distant lights behind the rooftops.
function lampHalos(scene: THREE.Scene, bulbs: { mesh: THREE.Mesh; pos: THREE.Vector3 }[]) {
  const g = new THREE.BufferGeometry();
  const centers = new THREE.Float32BufferAttribute(bulbs.flatMap(b => b.pos.toArray()), 3);
  const power = new THREE.BufferAttribute(new Float32Array(bulbs.length), 1);
  g.setAttribute("position", centers);
  g.setAttribute("power", power);
  const viewport = new THREE.Vector4();
  const mat = new THREE.ShaderMaterial({
    uniforms: { time, strength: lanternStrength, viewport: { value: viewport } },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: `
      attribute float power;
      uniform float strength, time;
      uniform vec4 viewport;
      varying float intensity;
      void main() {
        vec4 p = modelViewMatrix * vec4(position,1.);
        float phase = dot(position.xz, vec2(3.3,7.6));
        float flicker = .94 + .04*sin(time*3.7+phase) + .025*sin(time*8.3+phase*2.);
        intensity = power * strength * flicker * (1. - smoothstep(26.,60.,-p.z));
        p.z += .18;
        gl_Position = projectionMatrix * p;
        gl_PointSize = clamp(1.28 * viewport.w * projectionMatrix[1][1] / max(1.,-p.z),1.,230.);
      }`,
    fragmentShader: `
      varying float intensity;
      void main() {
        vec2 uv = gl_PointCoord * 2. - 1.;
        float r = dot(uv,uv);
        if (r > 1. || intensity < .002) discard;
        float glow = (1.-r)*(1.-r) / (1. + 21.*r);
        gl_FragColor = vec4(1.,.41,.083, .57 * glow * intensity);
      }`,
  });
  const points = new THREE.Points(g, mat);
  points.name = "lantern_halos";
  points.renderOrder = 3;
  points.onBeforeRender = renderer => { renderer.getCurrentViewport(viewport); };
  scene.add(points);
  return { points, power };
}

export function villageLights(scene: THREE.Scene, foundations: Footprint[]) {
  const bulbs: { mesh: THREE.Mesh; pos: THREE.Vector3; active: boolean }[] = [];
  scene.updateMatrixWorld(true);
  const pos = new THREE.Vector3();
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material) || mesh.material.name !== "glow") return;
    // Several lanterns can share one primitive. Average the vertices of each
    // bulb rather than placing its reflection on the first corner of the glass.
    const groups: { center: THREE.Vector3; count: number }[] = [];
    const vertices = mesh.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      pos.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld);
      if (pos.y < .5 || pos.y > 3.7) continue;
      const group = groups.find(p => p.center.distanceToSquared(pos) < .81);
      if (group) group.center.lerp(pos, 1 / ++group.count);
      else groups.push({ center: pos.clone(), count: 1 });
    }
    for (const group of groups) bulbs.push({ mesh, pos: group.center, active: false });
  });
  const { points, power } = lampHalos(scene, bulbs);
  return {
    refresh() {
      pixels.fill(0);
      for (const box of foundations) foundation(box);
      for (const b of bulbs) {
        let o: THREE.Object3D | null = b.mesh;
        while (o && o.visible) o = o.parent;
        b.active = !o && ((b.mesh.material as THREE.Material).userData.glow ?? 1) > .15;
        if (b.active) pool(b.pos.x, b.pos.z);
      }
      light.needsUpdate = true;
    },
    tick(t: number) {
      time.value = t;
      points.visible = lanternStrength.value > .01;
      if (!points.visible) return;
      bulbs.forEach((b, i) => power.setX(i, b.active ? (b.mesh.material as THREE.Material).opacity : 0));
      power.needsUpdate = true;
    },
  };
}
