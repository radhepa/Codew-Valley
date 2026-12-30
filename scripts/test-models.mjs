// Check the shipped binary, including the expression islands expected by Face.
// No Blender install is needed to catch an accidental untextured re-export.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COUNCIL, masterModel } from "../src/order/council.ts";

function read(model) {
  const data = readFileSync(new URL(`../public/models/${model}.glb`, import.meta.url));
  assert.equal(data.toString("ascii", 0, 4), "glTF");
  assert.equal(data.readUint32LE(4), 2);
  assert.equal(data.readUint32LE(8), data.length);
  const end = 20 + data.readUint32LE(12);
  const doc = JSON.parse(data.toString("utf8", 20, end));
  const view = i => {
    const { byteOffset = 0, byteLength, byteStride } = doc.bufferViews[i];
    assert(!byteStride, "Expected the Blender export to use separate buffers");
    return data.subarray(end + 8 + byteOffset, end + 8 + byteOffset + byteLength);
  };
  const attribute = (primitive, key, width) => {
    const a = doc.accessors[primitive.attributes[key]];
    assert.equal(a.componentType, 5126);
    const bytes = view(a.bufferView);
    return new Float32Array(bytes.buffer, bytes.byteOffset + (a.byteOffset ?? 0), width * a.count);
  };
  assert(doc.images.every(i => i.bufferView != null && view(i.bufferView).length));
  return { doc, view, attribute };
}

// The features Face looks for by height: read them from its own table.
const table = readFileSync(new URL("../src/game/face.ts", import.meta.url), "utf8");
function features(id) {
  const row = table.match(new RegExp(`\\b${id}:\\s*\\{ rest: "(\\w+)",\\s*lip: (\\d+),\\s*brow: (\\d+),\\s*count: (\\d+) \\}`));
  assert(row, `${id} has no expressions`);
  return { rest: row[1], lip: +row[2], brow: +row[3], count: +row[4] };
}

// The same search as browStart in face.ts: a mirrored run of vertices above the eyes.
function browStart(p, { brow, count }) {
  const floor = brow / 1000 - .001;
  let run = 0;
  for (let i = 0; i < p.length / 3; i++) {
    const x = Math.abs(p[3*i]), y = p[3*i+1];
    run = x > .018 && x < .14 && y >= floor && y <= floor + .07 && p[3*i+2] > .12 ? run + 1 : 0;
    if (run < count) continue;
    const start = i + 1 - count, half = start + count / 2;
    if (p[3*(half-1)] * p[3*half] < 0) return start;
  }
  return -1;
}

const PIECES = ["head","body","arm_l","arm_r","leg_l","leg_r"];
const PROPS = ["rosewood","kiln","weather_vane","tuning_fork","dream_lamp","folio","meridian"];
const town = read("player").doc;
const skeleton = doc => doc.skins[0].joints.map(i => doc.nodes[i].name).sort();

for (const [index, teacher] of COUNCIL.entries()) {
  const id = masterModel(index);
  const { doc, view, attribute } = read(id);
  // One skeleton for the whole valley, or the shared gestures stop fitting.
  assert.deepEqual(skeleton(doc), skeleton(town), `${teacher.name} left the village rig`);
  assert(doc.samplers.every(s => s.magFilter === 9728), "Pixel art requires nearest sampling");
  assert.equal(doc.images.length, 1);
  const png = view(doc.images[0].bufferView);
  assert.equal(png.readUInt32BE(16), 512);
  assert.equal(png.readUInt32BE(20), 640);
  assert.deepEqual(doc.meshes.map(m => m.name).sort(), [...PIECES, PROPS[index]].sort(), `${id} has the wrong pieces`);
  const head = doc.meshes.find(m => m.name === "head");
  assert.deepEqual(head.primitives.map(p => doc.materials[p.material].name), ["Atlas","eye_dark"], `${id} head order`);
  let triangles = 0;
  for (const mesh of doc.meshes) {
    for (const p of mesh.primitives) {
      const name = `${teacher.name} / ${mesh.name}`;
      const count = doc.accessors[p.attributes.POSITION].count;
      triangles += doc.accessors[p.indices].count / 3;
      for (const a of ["NORMAL","COLOR_0","TEXCOORD_0","JOINTS_0","WEIGHTS_0"]) {
        assert.equal(doc.accessors[p.attributes[a]]?.count, count, name + " lost " + a);
      }
      const position = attribute(p, "POSITION", 3);
      const weights = attribute(p, "WEIGHTS_0", 4);
      const uv = attribute(p, "TEXCOORD_0", 2);
      const eye = doc.materials[p.material].name === "eye_dark";
      assert(!eye || mesh.name === "head", name + " has eyes");
      const ink = new Set(), sides = new Set();
      let face = 0, hair = 0, cloth = 0, lash = 0;
      for (let i = 0; i < count; i++) {
        assert([0,1,2].every(k => Number.isFinite(position[3*i+k])), name + " has a broken vertex");
        const w = i * 4, sum = weights[w]+weights[w+1]+weights[w+2]+weights[w+3];
        assert(Math.abs(sum-1)<1e-4, name + " has an unweighted vertex");
        const x = uv[2*i]*512, y = uv[2*i+1]*640;
        assert(x >= 0 && x < 512 && y >= 0 && y < 640, name + " left its atlas");
        if (eye) {
          assert(y >= 600 && ((x>8 && x<54) || (x>202 && x<248)), name + " misplaced eye");
          // Each eye is painted for its own side of the face.
          assert.equal(x < 54, position[3*i] < 0, name + " swapped its eyes");
          sides.add(x < 54);
          if (y >= 633) lash++;
        } else {
          assert(y < 600, name + " overlaps the lash strip");
          if (y < 128 && x < 256) face++;
          else if (y < 128) hair++;
          else cloth++;
          ink.add(Math.floor(x) + Math.floor(y)*512);
        }
      }
      if (eye) {
        assert.equal(sides.size, 2, name + " lost an eye");
        assert(lash >= 2, name + " cannot close both eyes");
      } else {
        assert(ink.size > 40, name + " lost its paint");
        if (mesh.name === "head") {
          assert(face && hair && cloth, name + " lost a portrait island");
          assert(browStart(position, features(id)) >= 0, name + " cannot raise the brows");
        }
      }
    }
  }
  assert(triangles < 13_000, `${id} is too heavy: ${triangles} triangles`);
}
for (const suffix of ["tower","tower_far"]) {
  const { doc } = read("wizard_" + suffix);
  const names = doc.nodes.map(n => n.name);
  for (const id of ["tower","heart","ecliptic","watch_serpents"]) assert(names.includes(id));
}
console.log(`Verified ${COUNCIL.length} teachers, their paint, brows, expression UVs and rig weights, and both tower models.`);
