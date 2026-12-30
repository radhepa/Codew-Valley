"""Build the Order in Blender background mode: seven teachers from order_cast.py, and the spire from its supplied draft.

python art/scripts/order_paint.py
blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
    -P art/scripts/order_refit.py -- path/to/Order-of-the-Venom-Blender.zip
An optional list of short names after the archive limits the rebuild. The archive is only read for the spire.
--review writes the models to art/logs/wizards/review and leaves the game alone.
"""
from pathlib import Path
from types import SimpleNamespace
import bpy
import sys
import tempfile
import zipfile
from math import radians
from mathutils import Euler

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
ART = HERE.parent
ORDER = ["briar", "flint", "kite", "maris", "nix", "orrin", "solenne", "tower", "tower_far"]
CAST = dict(zip(ORDER, ["Fig","Tonko","Kite","Skim","Io","Docket","Noon"]))


def export(name):
    path = ART / "blend" / (name + ".blend")
    scene = bpy.context.scene
    scene["collection"] = "The Order of the Venom"
    key = name.removeprefix("wizard_")
    if key in CAST:
        scene["character"] = CAST[key]
    scene["source"] = "Order-of-the-Venom-Blender.zip"
    scene["refit"] = "order_refit.py"
    # Never save a placeholder for a missing packed atlas.
    for image in bpy.data.images:
        if image.type == 'RENDER_RESULT':
            continue
        if not image.has_data:
            _ = image.pixels[0]
        textures = ART/"textures"
        if "tower" in name:
            textures = textures/"valley"
        if not image.packed_file:
            image.pack()
        assert image.size[0] and image.packed_file, image.name
        # Blender 4.3 stored each packed copy's own absolute path. Reset it
        # too so reopening in another checkout cannot repack stale textures.
        raw = bytes(image.packed_file.data)
        image.unpack(method='REMOVE')
        image.filepath_raw = "//../" + (textures/image.name).relative_to(ART).as_posix()
        image.pack(data=raw,data_len=len(raw))
    for o in scene.objects:
        if o.type != "MESH":
            continue
        assert o.data.uv_layers.active is not None and o.data.color_attributes.active_color
        if o.parent and o.parent.type == "ARMATURE":
            assert all(v.groups for v in o.data.vertices), o.name
        o.data.update()
    bpy.context.view_layer.update()
    dest = ART/"logs"/"wizards"/"review" if review else ART.parent/"public"/"models"
    dest.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(dest/(name+".glb")),
        export_format="GLB", export_vertex_color="ACTIVE", export_yup=True,
        export_animations=False, export_skins=True, export_cameras=False, export_lights=False)
    bpy.context.preferences.filepaths.save_version = 0
    for o in scene.objects:
        o.select_set(False)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != 'VIEW_3D':
                continue
            space = area.spaces.active
            space.overlay.show_overlays = False
            space.shading.type = 'MATERIAL'
            v = space.region_3d
            h = 28 if "tower" in name else 2.25
            v.view_location = (0,0,h*.47)
            v.view_distance = h*1.48
            v.view_rotation = Euler((radians(78),0,radians(12))).to_quaternion()
    if not review:
        bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True,relative_remap=False)
    print("Finished",name, sum(len(o.data.polygons) for o in scene.objects if o.type=='MESH'),"faces",flush=True)


def rebuild(root, names):
    for key in names:
        name = "wizard_" + key
        if key.startswith("tower"):
            source = root/(name + ".blend")
            if source.resolve() == (ART/"blend"/source.name).resolve():
                raise ValueError("Choose the unmodified drafts as the source.")
            bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
            bpy.data.use_autopack = False
            from order_spire import restore_tower
            restore_tower(key.endswith("_far"))
        else:
            from order_cast import build
            from valley_mesh import assemble
            bpy.ops.wm.read_factory_settings(use_empty=True)
            assemble(SimpleNamespace(id=name), build(key), True)
        export(name)


if __name__ == "__main__":
    if not bpy.app.background:
        raise RuntimeError("Run from background Blender so the current scene is untouched.")
    args = sys.argv[sys.argv.index("--")+1:]
    src = Path(args[0]).resolve()
    review = "--review" in args
    selected = [key for key in args[1:] if key!="--review"] or ORDER
    unknown = set(selected) - set(ORDER)
    if unknown:
        raise SystemExit("Unknown: " + ", ".join(sorted(unknown)))
    towers = [key for key in selected if key.startswith("tower")]
    if src.is_dir() or not towers:
        rebuild(src, selected)
    else:
        with tempfile.TemporaryDirectory() as temp, zipfile.ZipFile(src) as z:
            for key in towers:
                f = "wizard_" + key + ".blend"
                (Path(temp)/f).write_bytes(z.read("art/blend/" + f))
            rebuild(Path(temp), selected)
