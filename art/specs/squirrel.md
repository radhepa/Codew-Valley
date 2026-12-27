# Woodland squirrel

An original Codew Valley wildlife model, using the existing `common.py` and
`villagers_common.py` pipeline. Its proportions, glossy oval eyes with a single
highlight, smooth rounded surfaces, muted russet colours, cream bib and muzzle,
and baked vertex-colour ambient occlusion follow the existing Pip and villager
models. The large curled tail supplies the readable squirrel silhouette. A
small acorn is a separate optional prop. No external assets or image textures.

## Files

- `public/models/squirrel.glb`: model only; no preview scenery, camera or lights.
- `art/blend/squirrel.blend`: editable source with the standard meadow preview rig.
- `art/scripts/squirrel.py`: deterministic, rerunnable construction script.
- `art/previews/squirrel.png`: three-quarter view.
- `art/previews/squirrel_side.png`: side silhouette and tail contour.
- `art/previews/squirrel_front.png`: face and front paws.

Rebuild from the project root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File art/blender.ps1 art/scripts/squirrel.py
```

The script runs in its own background Blender process. It resets that process's
scene, builds the model, bakes AO, exports, renders, validates and saves.

## Geometry and scale

40,480 triangles; 10 mesh objects. Approximately **0.437 m wide × 0.876 m deep
× 0.988 m tall**, including the tail. Ear tips are about 0.78 m above the ground.
The lowest foot surface is 0.001 m above the ground to avoid clipping. The origin
is at the centre of the footprint, on the ground. The character faces **-Y in
Blender**, which becomes **+Z in glTF**. One unit is one metre; object rotation
and scale are applied. Materials contain flat base colours and roughness;
`COLOR_0` contains the baked AO and a gentle height tint.

The tail is a single continuous surface, avoiding shading seams between rigid
sections. Its shallow lengthwise flutes suggest fur without hair particles or
texture maps. The acorn cap and toe marks use small pieces of geometry.

## Animation nodes

Blender-space pivots, in metres. Character left is +X. Every node is a mesh;
`body` is the root. These are artist-friendly rigid parts, without an armature
or baked animation clips.

| Node | Parent | Pivot | Intended movement |
|---|---|---|---|
| `body` | — | `(0, 0, 0)` | Whole-character translation, turn, small idle bob |
| `head` | `body` | `(0, -0.027, 0.395)` | Neck tilt and turn |
| `arm_l` | `body` | `(0.109, -0.043, 0.350)` | Left shoulder |
| `arm_r` | `body` | `(-0.109, -0.043, 0.350)` | Right shoulder |
| `leg_l` | `body` | `(0.108, 0.016, 0.160)` | Left hip |
| `leg_r` | `body` | `(-0.108, 0.016, 0.160)` | Right hip |
| `eye_l` | `head` | `(0.096, -0.20765, 0.531)` | Optional blink; squash local Blender Z / glTF Y |
| `eye_r` | `head` | `(-0.096, -0.20765, 0.531)` | Optional blink; squash local Blender Z / glTF Y |
| `tail` | `body` | `(0, 0.094, 0.137)` | Small sway at the rump; Blender Y / glTF Z |
| `acorn` | `body` | `(0, -0.192, 0.290)` | Optional prop; hide for an empty-paw variant |

The acorn is parented to the body because both paws support it. Animate the
forelegs together while holding it, or hide the prop before using a running
pose. Larger tail swings should be checked for head and ground intersections.

The asset is available for the game's existing `model("squirrel")` loader.
Spawning it into the world or adding wildlife behaviour is separate work;
this asset adds no gameplay or save-format changes.
