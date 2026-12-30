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

for (const [index, teacher] of COUNCIL.entries()) {
  const id = masterModel(index);
  const { doc, view, attribute } = read(id);
  const joints = doc.skins[0].joints.map(i => doc.nodes[i].name);
  for (const bone of ["hips","skull","grip_r","grip_l","toe_l","toe_r"]) {
    assert(joints.includes(bone), `${teacher.name} missing ${bone}`);
  }
  assert(doc.samplers.every(s => s.magFilter === 9728), "Pixel art requires nearest sampling");
  assert.equal(doc.images.length, 1);
  const png = view(doc.images[0].bufferView);
  assert.equal(png.readUInt32BE(16), 512);
  assert.equal(png.readUInt32BE(20), 640);
  const parts = new Set();
  for (const mesh of doc.meshes) {
    parts.add(mesh.name);
    for (const p of mesh.primitives) {
      const name = `${teacher.name} / ${mesh.name}`;
      const count = doc.accessors[p.attributes.POSITION].count;
      for (const a of ["COLOR_0","TEXCOORD_0","JOINTS_0","WEIGHTS_0"]) {
        assert.equal(doc.accessors[p.attributes[a]]?.count, count, name + " lost " + a);
      }
      const weights = attribute(p, "WEIGHTS_0", 4);
      const uv = attribute(p, "TEXCOORD_0", 2);
      const eye = doc.materials[p.material].name === "eye_dark";
      const ink = new Set();
      let face = 0, hair = 0, cloth = 0, lash = 0;
      for (let i = 0; i < count; i++) {
        const w = i * 4, sum = weights[w]+weights[w+1]+weights[w+2]+weights[w+3];
        assert(Math.abs(sum-1)<1e-4, name + " has an unweighted vertex");
        const x = uv[2*i]*512, y = uv[2*i+1]*640;
        assert(x >= 0 && x < 512 && y >= 0 && y < 640, name + " left its atlas");
        if (eye) {
          assert(y >= 600 && ((x>8 && x<54) || (x>202 && x<248)), name + " misplaced eye");
          if (y >= 633) lash++;
        } else if (y < 128 && x < 256) {
          assert(["head","body"].includes(mesh.name), name + " touches the face");
          face++;
        } else {
          assert(y < 600, name + " overlaps the lash strip");
          if (y < 128) hair++;
          else cloth++;
          ink.add(Math.floor(x) + Math.floor(y)*512);
        }
      }
      if (eye) {
        assert(lash >= 2, name + " cannot close both eyes");
        parts.add("lids");
      } else {
        assert(ink.size > 10, name + " lost its paint");
        if (mesh.name === "head") assert(face && hair && cloth, name + " lost a portrait island");
      }
    }
  }
  for (const piece of ["regalia","head","body","arm_l","arm_r","leg_l","leg_r","lids"]) {
    assert(parts.has(piece), `${id} missing ${piece}`);
  }
}
for (const suffix of ["tower","tower_far"]) {
  const { doc } = read("wizard_" + suffix);
  const names = doc.nodes.map(n => n.name);
  for (const id of ["tower","heart","ecliptic","watch_serpents"]) assert(names.includes(id));
}
console.log(`Verified ${COUNCIL.length} teachers, their paint, expression UVs and rig weights, and both tower models.`);
