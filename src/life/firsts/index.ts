import * as THREE from "three";
import type { Spot } from "../../game/world.ts";
import type { LifeCtx } from "../context.ts";
import { runeSolved } from "../save.ts";
import { FIRSTS } from "./runes.ts";

// Both wings fold at the spine. The two lobes have separate raised ridges,
// so the wings still have a little volume when seen from above.
function wing(tint: number) {
  const colour = new THREE.Color(tint);
  const silk = colour.clone().lerp(new THREE.Color(0xfff8d9), .64);
  const edge = colour.clone().multiplyScalar(.5);
  const vertices: number[] = [], colours: number[] = [];
  type Point = [number, number, number];
  function fan(ridge: Point, outline: Point[]) {
    const shades = [silk, colour, edge, colour];
    outline.forEach((p, i) => {
      vertices.push(...ridge, ...p, ...outline[(i + 1) % outline.length]);
      const c = shades[i];
      colours.push(c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b);
    });
  }
  fan([.23, .125, .08], [[0, .04, 0], [.41, .32, -.02], [.35, .06, .01], [0, -.06, 0]]);
  fan([.15, -.11, .06], [[0, -.04, 0], [.28, .02, 0], [.24, -.16, 0], [.08, -.29, -.04]]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  return geometry;
}

const gold = wing(0xffb316);
const silk = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true, toneMapped: false });
const jewel = new THREE.OctahedronGeometry(1);
const amber = new THREE.MeshStandardMaterial({ color: 0x924216, emissive: 0x5a2606, flatShading: true });
const shine = new THREE.MeshBasicMaterial({ color: 0xfff4b0, toneMapped: false });
const touch = new THREE.SphereGeometry(.63, 8, 6);
const clear = new THREE.MeshBasicMaterial({ visible: false });

function moth(colour: number) {
  const root = new THREE.Group();
  const insect = new THREE.Group();
  const keepsake = wing(colour);
  const left = new THREE.Mesh(gold, silk);
  const right = new THREE.Mesh(gold, silk);
  left.scale.x = -1;
  const body = new THREE.Mesh(jewel, amber);
  body.scale.set(.078, .19, .08);
  const head = new THREE.Mesh(jewel, shine);
  head.scale.setScalar(.077);
  head.position.set(0, .143, .036);
  // A player can tap the space between flapping wings, even on a phone.
  insect.add(left, right, body, head, new THREE.Mesh(touch, clear));
  const dust = [0, 1, 2].map(() => new THREE.Mesh(jewel, shine));
  root.add(insect, ...dust);

  function animate(t: number, found: boolean) {
    left.geometry = right.geometry = found ? keepsake : gold;
    const drift = Math.sin(t * 1.54);
    insect.position.set(.17 * drift, 1.21 + .105 * Math.sin(t * 2.5), .09 * Math.cos(t));
    insect.rotation.set(-.56, .32 * Math.cos(t * 1.54), -.15 * drift);
    const flap = .46 + .55 * Math.sin(t * (found ? 7 : 12) + .8 * drift);
    left.rotation.y = flap;
    right.rotation.y = -flap;
    dust.forEach((spark, i) => {
      const age = (t * .57 + i / dust.length) % 1;
      const angle = t * 1.76 + i * 2.09;
      spark.position.set(.36 * Math.cos(angle), .54 + age * 1.08, .26 * Math.sin(angle));
      const size = Math.sin(age * Math.PI) * (found ? .018 : .036);
      spark.scale.set(size, 1.9 * size, size);
    });
  }
  return { root, animate };
}

/** Each stop can be visited on foot, by tapping the moth, or via the map. */
export function installFirsts({ world, app }: LifeCtx): (index: number) => boolean {
  const roaming = () => world.withPip && !world.indoors;
  const stops = FIRSTS.map((rune, i) => {
    const pos = new THREE.Vector3(rune.x, 0, rune.z);
    const { root, animate } = moth(rune.color);
    root.name = rune.id;
    root.position.copy(pos);
    root.visible = roaming();
    world.scene.add(root);

    function visit() {
      if (!roaming()) return;
      if (runeSolved(rune.id)) {
        void app.say([{ who: "Pip", text: rune.memory }]);
        return;
      }
      void app.say([{ who: "Pip", text: rune.greeting }], [
        {
          label: "Try the rune",
          action: () => app.openRune(rune, () => {
            // The workbench marks the rune and updates the scarf before this callback.
            const count = FIRSTS.filter(r => runeSolved(r.id)).length;
            app.toast(`**${rune.part}** · Pip’s Firsts ${count}/${FIRSTS.length}`);
            const lines = [{ who: "Pip", text: rune.done }];
            if (count === FIRSTS.length) {
              lines.push({ who: "Pip", text: "Six little beads. I used to think I'd want to go everywhere all at once. Do you know what I want now? The same walk again tomorrow. With you." });
            }
            void app.say(lines);
          }),
        },
        { label: "Keep walking", cls: "quiet", action: () => {} },
      ]);
    }

    const spot: Spot = {
      id: rune.id, pos, radius: .48, height: 1.95, obj: root,
      label: () => !roaming() ? null : runeSolved(rune.id) ? "Remember with Pip" : "Look with Pip",
      use: visit,
    };
    world.addSpot(spot);
    function update(time: number) {
      root.visible = roaming();
      if (root.visible) animate(time + i * 1.73, runeSolved(rune.id));
    }
    update(0);
    return { spot, update };
  });
  world.onFrame((_, time) => {
    for (const stop of stops) stop.update(time);
  });
  return index => {
    const stop = stops[index];
    return !!stop && roaming() && world.walkTo(stop.spot.pos, stop.spot);
  };
}
