import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type XYZ = [number, number, number];
type View = [eye: XYZ, aim: XYZ];

// Metres relative to the site. Frame the full rotating sail disc, steeples,
// chimney pots and front steps. The mill is seen down the gap by the inn.
const views: Record<string, View> = {
  tavern:      [[5.4, 8, 19.6],     [0, 4, 1.2]],
  mill:        [[.75, 11.9, 24.3],  [-1.5, 5, 1.5]],
  dock:        [[9, 8.2, 20.8],     [0, 1.45, 5.1]],
  market:      [[-3.7, 9.4, 20.3],  [0, 1.4, 1.55]],
  bakery:      [[5.4, 6.2, 15.7],   [.77, 2.6, 1.17]],
  forge:       [[-5.4, 6.2, 15.7],  [0, 2.8, 1]],
  library:     [[.75, 8.2, 22.8],   [.17, 4.6, 1.56]],
  apothecary:  [[4.9, 6.3, 16.5],   [-.43, 2.62, 1.1]],
  townhall:    [[7.1, 12, 28.5],    [.83, 5.75, 1.87]],
  clocktower:  [[-7.2, 11.1, 26.8], [-.9, 6.94, .5]],
  guildhall:   [[4.75, 8.9, 21.6],  [-1.17, 3.1, 1.83]],
  observatory: [[3.85, 9.4, 22.5],  [0, 4.57, 1.79]],
};

export function constructionView(id: string, stage: number): View {
  if (id === "mill" && stage >= 11 && stage <= 13) return [[-2, 10, 13], [-5, .8, 0]];
  const [eye, aim] = views[id];
  // Look down on the initial survey, floor and footings. Retain the full
  // footprint of the three broad plots even before their walls go up.
  if (stage <= 3 && id !== "market" && id !== "dock" && id !== "guildhall") {
    return [[eye[0]*.67, 10, Math.min(eye[2], 14)], [aim[0], 1.1, .8]];
  }
  return [eye, aim];
}

const trim = new Set(["street_detail", "standard", "attic", "inn_ridge", "inn_shutters",
  "inn_pip", "mill_crown", "bakery_loft", "stacks_loft", "herb_spire", "star_points", "well_cap"]);

// Walls, floors and roofs use the same small set of tiles across many stages.
// Keep the individual parts for construction, then draw the settled stages as
// one indexed range per material. Animated children keep their original pivots.
export function batchArchitecture(root: THREE.Object3D, stages: THREE.Object3D[]) {
  type Part = { mesh: THREE.Mesh; stage: number };
  const groups = new Map<THREE.Material, Part[]>();
  root.updateWorldMatrix(true, true);
  const local = root.matrixWorld.clone().invert();
  stages.forEach((stage, i) => {
    for (const fixed of stage.children) {
      if (fixed.name !== stage.name + "_mesh" && !trim.has(fixed.name)) continue;
      fixed.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || !mesh.geometry.index || Array.isArray(mesh.material)) return;
        if (!mesh.material.name.startsWith("Valley_")) return;
        if (!groups.has(mesh.material)) groups.set(mesh.material, []);
        groups.get(mesh.material)!.push({ mesh, stage: i + 1 });
      });
    }
  });
  const batches: { parts: Part[]; mesh: THREE.Mesh }[] = [];
  for (const [mat, parts] of groups) {
    if (parts.length < 2) continue;
    const geometry = mergeGeometries(parts.map(({ mesh }) =>
      mesh.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(local, mesh.matrixWorld)),
    ));
    if (!geometry) continue;
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    batches.push({ parts, mesh });
  }
  return (settled: number) => {
    for (const { parts, mesh } of batches) {
      let count = 0;
      for (const part of parts) {
        part.mesh.visible = part.stage > settled;
        if (part.stage <= settled) count += part.mesh.geometry.index!.count;
      }
      mesh.visible = count > 0;
      mesh.geometry.setDrawRange(0, count);
    }
  };
}

// Only cut through architecture along the viewing ray to the player. A stepped
// edge keeps the opening readable without transparent layers sorting incorrectly.
export function revealPlayer(root: THREE.Object3D, target: THREE.Vector3, minHeight: number) {
  const materials = new Set<THREE.Material>();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) for (const m of [mesh.material].flat()) materials.add(m);
  });
  for (const m of materials) {
    if (m.userData.reveal || !(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) continue;
    m.userData.reveal = true;
    const previous = m.onBeforeCompile;
    m.onBeforeCompile = (program, renderer) => {
      previous.call(m, program, renderer);
      program.uniforms.founder = { value: target };
      program.uniforms.cutHeight = { value: minHeight };
      program.fragmentShader = "uniform vec3 founder; uniform float cutHeight;\n" + program.fragmentShader
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          vec3 focus = (viewMatrix * vec4(founder, 1.)).xyz;
          vec3 surface = cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition;
          vec2 ray = founder.xz - cameraPosition.xz;
          if (surface.y > cutHeight && dot(surface.xz - founder.xz, ray) < -.16 * length(ray)) {
            vec2 delta = focus.xy + vViewPosition.xy * (-focus.z / max(vViewPosition.z, .001));
            float radius = dot(delta, delta);
            float threshold = mod(gl_FragCoord.x + gl_FragCoord.y * 2., 4.) * .25;
            if (radius < 2.75 + threshold * 1.65) discard;
          }`);
    };
  }
}
