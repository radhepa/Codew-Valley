import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { tile } from "../game/landscape.ts";
import { seeded } from "../game/atmosphere.ts";
import { RADIUS } from "./duel.ts";

export const CENTRE = new T.Vector3(-30, 0, 19.5);
const tau = 2 * Math.PI;

/** Turf and scuffed ochre clay, with a winding band of guild stonework.
 * Bake the individual cobbles, pennants and inlays into one painted mesh. */
export function yard() {
  const group = new T.Group();
  group.position.copy(CENTRE);
  const rnd = seeded(732);
  const shapes: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, color: number) {
    const c = new T.Color(color);
    const rgb = [];
    for (let i = 0; i < g.attributes.position.count; i++) rgb.push(c.r, c.g, c.b);
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    shapes.push(g);
  }
  function ring(r: number, w: number, color: number, y = .009) {
    add(new T.RingGeometry(r - w, r, 96).rotateX(-Math.PI / 2).translate(0, y, 0), color);
  }
  function block(x: number, y: number, z: number, w: number, h: number, d: number, color: number, yaw = 0, roll = 0) {
    add(new T.BoxGeometry(w, h, d).rotateZ(roll).rotateY(yaw).translate(x, y, z), color);
  }
  const ground = new T.CircleGeometry(RADIUS + .23, 96).rotateX(-Math.PI / 2).translate(0, .004, 0);
  const { position, uv } = ground.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / 6, position.getZ(i) / 6);
  const sand = new T.Mesh(ground, new T.MeshStandardMaterial({ map: tile("trail"), color: 0xe3c693, roughness: 1 }));
  sand.receiveShadow = true;
  group.add(sand);
  ring(RADIUS + .32, .4, 0x755740);
  ring(RADIUS - .12, .078, 0xf7d29b);
  ring(RADIUS - .29, .03, 0xf7d29b);
  ring(1.14, .045, 0xdeae75);
  ring(.94, .025, 0xdeae75);
  for (let i = 0; i < 64; i++) {
    const a = tau * i / 64;
    const polar = (r: number) => [Math.sin(a) * r, Math.cos(a) * r] as const;
    const [x, z] = polar(RADIUS + .14);
    const c = i % 4 ? [0xad9381, 0xbba48c, 0x947d70][i % 3] : 0x3b7371;
    block(x, .027, z, .49 + rnd() * .045, .079 + rnd() * .035, .35 + .09 * rnd(), c, a);
    if (i % 4 === 0) {
      const [u, v] = polar(RADIUS - .25);
      block(u, .01, v, .26, .003, .26, 0xf8de9b, a + Math.PI / 4);
      block(x, .09, z, .16, .02, .16, 0xffcb67, a + Math.PI / 4);
    }
    if (i % 8 === 0) {
      const [u, v] = polar(.65);
      block(u, .008, v, .19, .002, .19, 0xdeae75, a + Math.PI / 4);
    }
    const [u, v] = polar(6 + .6 * rnd());
    block(u, .025, v, .09 + rnd() * .14, .1 * rnd(), .14, c, a);
  }
  // The two gate standards carry the same brass crossguard as the player's sword.
  for (const side of [-1, 1]) {
    const x = 2.2 * side, z = -5.85;
    block(x, 1.18, z, .14, 2.36, .14, 0x693d2e);
    for (const y of [.19, 2.23]) block(x, y, z, .23, .13, .23, 0xdc973d);
    block(x, 2.04, z, 1.08, .1, .12, 0x9b6139);
    block(x, 1.44, z + .09, .84, 1.21, .05, 0x145d61);
    block(x, .84, z + .09, .59, .59, .05, 0x145d61, 0, Math.PI / 4);
    for (const s of [-1, 1]) block(x + s * .35, 1.42, z + .12, .039, 1.17, .013, 0xffc156);
    block(x, 1.48, z + .13, .095, .59, .02, 0xfff0bc);
    block(x, 1.18, z + .14, .43, .072, .02, 0xffb83a);
    block(x, 1.05, z + .13, .084, .25, .02, 0xffb83a);
    block(x, .97, z + .14, .15, .15, .02, 0xfcd279, 0, Math.PI / 4);
  }
  const trim = new T.Mesh(mergeGeometries(shapes), new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }));
  trim.castShadow = trim.receiveShadow = true;
  group.add(trim);
  return group;
}
