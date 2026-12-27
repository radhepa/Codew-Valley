import * as THREE from "three";
import { model, realModels } from "../src/game/models.ts";
import { lanternStrength, villageLights } from "../src/game/lanterns.ts";

// One fixed view down the lane between the trading and pottery stalls.
// Cache the square on resize. Only the two actors need rendering each frame.
export async function market(canvas: HTMLCanvasElement, scenery: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const camera = new THREE.PerspectiveCamera(37, 1, .04, 55);
  camera.position.set(0, 1.04, 3.35);
  camera.lookAt(0, .805, 0);
  const square = new THREE.Scene();
  const scene = new THREE.Scene();
  const [stalls, tree, inn, founder, myriam] = await Promise.all(
    ["market", "tree_pine", "tavern", "player", "merchant"].map(id => model(id)),
  );
  if (!["market", "player", "merchant"].every(id => realModels.has(id))) {
    throw new Error("The market or character models could not be loaded.");
  }
  square.fog = new THREE.FogExp2(0x966884, .075);
  stalls.position.set(-2.16, -.1, .85);
  square.add(stalls);
  inn.position.set(6, -.25, -15);
  inn.rotation.y = -.42;
  square.add(inn);
  for (let i = 0; i < 15; i++) {
    const pine = tree.clone();
    pine.position.set(i * 1.68 - 13, -.55, -8.5 - (i % 3) * 1.7);
    pine.scale.setScalar(.74 + .28 * Math.sin(i * 44));
    square.add(pine);
  }
  square.add(new THREE.HemisphereLight(0xffdaf2, 0x996c89, 1.08));
  const sun = new THREE.DirectionalLight(0xffac6d, 1.8);
  sun.position.set(-5, 3, 2);
  square.add(sun);

  const lights = villageLights(square, []);
  lanternStrength.value = 1;
  lights.refresh();
  lights.tick(0);
  for (const x of [-4.17, .41, 3.55]) {
    const lamp = new THREE.PointLight(0xff9040, 4.8, 4);
    lamp.position.set(x, 1.5, -2.6);
    square.add(lamp);
  }

  scene.add(founder, myriam, new THREE.HemisphereLight(0xffeee9, 0xdfada3, 1.6));
  const key = new THREE.DirectionalLight(0xffdaae, 2.1);
  key.position.set(1, 2, 3);
  const rim = new THREE.DirectionalLight(0xffbd77, 3.6);
  rim.position.set(-2, 1.7, -3);
  scene.add(key, rim);

  const patch = document.createElement("canvas");
  patch.width = patch.height = 128;
  const ctx = patch.getContext("2d")!;
  const shade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  shade.addColorStop(0, "#180e23e0");
  shade.addColorStop(.55, "#200f2355");
  shade.addColorStop(1, "#21102200");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.05, .72),
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: new THREE.CanvasTexture(patch) }));
  shadow.rotation.x = -Math.PI / 2;
  founder.add(shadow);
  myriam.add(shadow.clone());

  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.render(square, camera);
    scenery.width = canvas.width;
    scenery.height = canvas.height;
    scenery.getContext("2d")!.drawImage(canvas, 0, 0);
    renderer.render(scene, camera);
  }
  resize();
  window.addEventListener("resize", resize);
  return { founder, myriam, render: () => renderer.render(scene, camera) };
}
