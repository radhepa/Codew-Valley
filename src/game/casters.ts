import * as THREE from "three";

// The shadow map holds nothing but depth, so all the copies of a shape can go into it with one
// draw, whatever their paint. three.js draws every mesh on its own, and draw calls are what a
// frame waits for. A shape whose shadow can't reach the picture stays out of the map altogether.

interface Shape { copies: THREE.Mesh[]; one: THREE.Mesh; many?: THREE.InstancedMesh }

const depth = new THREE.MeshDepthMaterial();
const sides = [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide].map(side => new THREE.MeshBasicMaterial({ side }));
/** Nothing that catches a shadow lies lower than this. */
const FLOOR = -2;

/** The light's own frustum, less the shapes that cast their shadow outside the camera's view. */
class Reach extends THREE.Frustum {
  readonly view = new THREE.Frustum();
  readonly toSun = new THREE.Vector3();
  /** Metres to spare round a shape. */
  spare = 0;

  override intersectsSphere(s: THREE.Sphere) {
    if (!super.intersectsSphere(s)) return false;
    // The shadow stretches from the shape down to the lowest ground.
    const r = s.radius + this.spare, { toSun } = this;
    const length = toSun.y > 0 ? (s.center.y + r - FLOOR) / toSun.y : Infinity;
    for (const plane of this.view.planes) {
      const d = plane.distanceToPoint(s.center);
      if (d < -r && d - plane.normal.dot(toSun) * length < -r) return false;
    }
    return true;
  }
}

/** Take over the shadow pass of a renderer. */
export function poolShadows(renderer: THREE.WebGLRenderer) {
  const pass = renderer.shadowMap, draw = pass.render;
  const shapes = new WeakMap<THREE.BufferGeometry, Shape[]>();
  const stage = new THREE.Scene(), cast = stage.children;
  const reach = new Reach(), m = new THREE.Matrix4();
  const used: Shape[] = [];

  function gather(o: THREE.Object3D) {
    if (!o.visible) return;
    const mesh = o as THREE.Mesh, skinned = (mesh as THREE.SkinnedMesh).isSkinnedMesh;
    // Room for the soft edge of the shadow, and for limbs that swing out of the bounds of their first pose.
    reach.spare = skinned ? 2.5 : 1;
    if (mesh.isMesh && mesh.castShadow && (!mesh.frustumCulled || mesh.intersectsFrustum(reach))) {
      const { material, geometry } = mesh;
      if (Array.isArray(material) || material.alphaTest > 0 || mesh.customDepthMaterial || skinned ||
        // Children are gathered on their own, so three.js must not find them again.
        (mesh as THREE.InstancedMesh).isInstancedMesh) cast.push(mesh.children.length ? Object.create(mesh, { children: { value: [] } }) : mesh);
      else if (material.visible) {
        let kinds = shapes.get(geometry);
        if (!kinds) shapes.set(geometry, kinds = []);
        const mirrored = mesh.matrixWorld.determinantAffine() < 0;
        const shape = kinds[material.side * 2 + Number(mirrored)] ??= { copies: [], one: caster(new THREE.Mesh(geometry, sides[material.side])) };
        if (shape.copies.push(mesh) === 1) used.push(shape);
      }
    }
    for (const child of o.children) gather(child);
  }

  function caster<T extends THREE.Mesh>(mesh: T) {
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }

  /** All the copies of a shape as one mesh. */
  function together(shape: Shape, sun: THREE.Camera) {
    const { copies, one } = shape;
    let { many } = shape;
    if (!many || many.instanceMatrix.count < copies.length) {
      many?.dispose();
      const mesh = shape.many = many = caster(new THREE.InstancedMesh(one.geometry, one.material, copies.length + 4));
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.customDepthMaterial = depth;
      if (copies[0].matrixWorld.determinantAffine() < 0) mesh.matrixWorld.makeScale(-1, 1, 1);
      // Each copy's matrix already goes all the way to the light's view, rounded once like three.js does it.
      mesh.onBeforeShadow = () => mesh.modelViewMatrix.identity();
    }
    copies.forEach((copy, i) => many.setMatrixAt(i, m.multiplyMatrices(sun.matrixWorldInverse, copy.matrixWorld)));
    many.count = copies.length;
    many.instanceMatrix.addUpdateRange(0, copies.length * 16);
    many.instanceMatrix.needsUpdate = true;
    return many;
  }

  pass.render = (lights, scene, camera) => {
    const [light] = lights;
    if (lights.length !== 1 || !(light instanceof THREE.DirectionalLight)) return draw.call(pass, lights, scene, camera);
    const { shadow } = light, sun = shadow.camera;
    if (!shadow.map) sun.updateProjectionMatrix();
    shadow.updateMatrices(light);
    reach.copy(shadow.getFrustum());
    reach.view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    reach.toSun.setFromMatrixColumn(sun.matrixWorld, 2);
    cast.length = 0;
    gather(scene);
    for (const shape of used) {
      if (shape.copies.length === 1) {
        shape.one.matrixWorld = shape.copies[0].matrixWorld;
        cast.push(shape.one);
      } else cast.push(together(shape, sun));
      shape.copies.length = 0;
    }
    used.length = 0;
    draw.call(pass, lights, stage, camera);
  };
}
