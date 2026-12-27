"""Validate the saved cast. Run in a background Blender with --python-exit-code 1."""
import json
import struct
import sys
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from valley_cast import CAST
from valley_mesh import ART
from turn_patterns import patterns


CARRIED = {
    "baker": {"rolling_pin": "r"},
    "fisher": {"rod": "r", "tackle_box": "l"},
    "smith": {"hammer": "r"},
    "mayor": {"cane": "r"},
    "lord_vane": {"ledger": "l"},
}


def check_skin(name):
    """Catch a projected portrait or a second complexion on an exported rig."""
    image = bpy.data.images[name + ".png"]
    assert tuple(image.size) == (512, 640), (name, image.size[:])
    white = (6 / 512, 1 - 6 / 640)
    offset = ((640 - 6) * 512 + 6) * 4
    assert min(image.pixels[offset:offset + 3]) > .99, (name, "skin base")
    base = [(v / 255) ** 2.2 for v in bytes.fromhex(patterns[name].skull[3])]
    for part in ["head", "body", "arm_l", "arm_r"]:
        mesh = bpy.data.objects[part].data
        paint = mesh.color_attributes["COLOR_0"].data
        corners = mesh.uv_layers.active.data
        skin = details = 0
        for i, corner in enumerate(corners):
            u, v = corner.uv
            ink = part == "head" and 0.08 < u < .43 and v > .8
            plain = (abs(u-white[0]) < 1e-5 and abs(v-white[1]) < 1e-5
                     or 364 <= u*512 <= 436 and 2 <= (1-v)*640 <= 126)  # GRAIN["skin"] in drawn_sheets.py
            if not (ink or plain):
                continue
            # Reverse the ambient occlusion factor from Mesh.light. Check
            # the two other channels without requiring identical brightness.
            r, g, b, _ = paint[i].color
            ao = r / base[0]
            matches = (.51 < ao < (1.5 if name == "merchant" else 1.02) and abs(g-base[1]*ao**1.2) < .012
                       and abs(b-base[2]*ao) < .012)
            if ink:
                assert matches, (name, "face pigment", i)
                details += 1
            elif matches:
                skin += 1
        if part == "head":
            assert details > 75, (name, "facial UVs", details)
        if part != "arm_l" or name != "smith":  # Ingrid's leather glove
            assert skin > 12, (name, part, "shared skin pigment", skin)


def check(name):
    source = ART / "blend" / (name + ".blend")
    bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False)
    rig = bpy.data.objects["ValleyRig"]
    bones = set(rig.data.bones.keys())
    assert len(bones) == (16 if name == "pip" else 28), name
    if name == "pip":
        assert {"rise_6", "curl_6", "crest", "coil"} <= bones
    else:
        assert {"grip_l", "grip_r", "hem_l", "hem_r", "trail_l", "trail_r", "toe_l", "toe_r"} <= bones
        meshes = {o.name for o in bpy.context.scene.objects if o.type == "MESH"}
        core = {"arm_l", "arm_r", "leg_l", "leg_r", "body", "head"}
        assert meshes == core | set(CARRIED.get(name, {})), (name, meshes)
        for prop, side in CARRIED.get(name, {}).items():
            obj = bpy.data.objects[prop]
            hand = obj.vertex_groups["hand_" + side]
            assert all(hand.weight(v.index) > .999 for v in obj.data.vertices), (name, prop)
    assert bpy.data.images[name + ".png"].packed_file, name
    if name in patterns:
        check_skin(name)
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        assert obj.find_armature() == rig and obj.data.uv_layers.active, obj.name
        assert "COLOR_0" in obj.data.color_attributes
        for v in obj.data.vertices:
            assert abs(sum(g.weight for g in v.groups) - 1) < .0001, (name, obj.name, v.index)
            assert all(obj.vertex_groups[g.group].name in bones for g in v.groups)

    data = (ART.parent / "public" / "models" / (name + ".glb")).read_bytes()
    magic, version, size, length, chunk = struct.unpack_from("<4sIII4s", data)
    assert (magic, version, size, chunk) == (b"glTF", 2, len(data), b"JSON")
    gltf = json.loads(data[20:20+length])
    nodes = gltf["nodes"]
    if name != "pip":
        assert {n["name"] for n in nodes if "mesh" in n} == meshes, name
    assert len(gltf["skins"]) == 1
    assert {nodes[j]["name"] for j in gltf["skins"][0]["joints"]} == bones
    assert all(n.get("skin") == 0 for n in nodes if "mesh" in n)
    assert {m["name"] for m in gltf["materials"]} == {"Atlas", "eye_dark"}
    assert len(gltf["images"]) == 1 and "bufferView" in gltf["images"][0]
    assert all(s["magFilter"] == 9728 for s in gltf["samplers"])
    tris = 0
    for mesh in gltf["meshes"]:
        for p in mesh["primitives"]:
            assert {"TEXCOORD_0", "COLOR_0", "JOINTS_0", "WEIGHTS_0"} <= p["attributes"].keys()
            tris += gltf["accessors"][p["indices"]]["count"] // 3
    print("Checked", name, len(bones), "joints", tris, "triangles", flush=True)


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Use background mode. This check opens each character file in turn.")
    ids = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    for model in ids or [*CAST, "pip"]:
        check(model)
