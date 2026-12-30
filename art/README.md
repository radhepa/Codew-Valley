# Codew Valley art

Models for the game, built and refined with Blender Python scripts (Blender 5.3.1). The contract
for names, pivots and budgets is `ART.md` at the repo root.

## Look

The cast and village share a late-1990s console style with faceted outlines,
painted low-resolution textures and baked vertex colour. Keep `COLOR_0`
and `TEXCOORD_0` on the meshes. Three.js multiplies the painted textures
by the vertex colours, then applies daylight, weather and shadows.

## Order of the Venom

The supplied draft scenes keep their file and bone names for compatibility. The
seven teachers, in floor order, are Fig (`briar`), Tonko (`flint`), Kite (`kite`),
Skim (`maris`), Io (`nix`), Docket (`orrin`) and Noon (`solenne`).
Their finished Blender files live in `blend/` and contain their own packed
textures. These can be opened on their own. To repeat the fitting and painting
steps from the unmodified source archive, run this from the project root.

```sh
blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P art/scripts/order_refit.py -- /path/to/Order-of-the-Venom-Blender.zip
npm run test:models
```

Append one or more model keys to rebuild a subset. For a first look, add
`--review` after the archive name. Review writes GLBs under `art/logs/venom/review/`
and updates the corresponding PNGs without overwriting the finished scenes.
The refit preserves the draft skeletons, fits the seams to the original skin
weights and uses a separate set of meshes for the tower's distant view.

The order paint script unrolls the robes, sleeves, mantles and crowns. Hair,
leather and smaller carved pieces have separate swatches. An expression sheet
is 512 × 640. Its top left corner is the face, with the gaze layers, blink strip
and a clean patch for speech along the bottom edge. Keep the distinct
`eye_dark` material so the expressions work in the game.

## Layout

| Path | What |
|---|---|
| `scripts/common.py` | Palette, `Part` mesh builder, AO bake, export, preview rig (meadow, hills, clouds, fog) |
| `scripts/tavern.py` | `tavern.glb`, 12 cumulative stages + per-stage previews |
| `scripts/mill.py` | `mill.glb`, 14 cumulative stages (`sails` spins on the hub, `wheat_01..24` sway) + per-stage previews |
| `scripts/valley_cast.py`, `valley_costume.py`, `pip.py` | Cast, garments and serpent geometry |
| `scripts/weave.py`, `valley_mesh.py`, `valley_rig.py` | Pixel textures, mesh export and character rigging |
| `textures/` | Character atlases, also embedded in the Blender and GLB files |
| `scripts/sculpt.py` | Fused forms, mesh markings, painted corners and tinted AO |
| `scripts/world_paint.py` | Reproducible pixel tiles in `textures/valley/` and terrain maps in `../public/textures/` |
| `scripts/valley_scenery.py` | Trees, ore, rocks, plants, fixtures, architectural details and village crests |
| `scripts/valley_finish.py` | Street-facing vines, signs and trade ornaments added once to each building's last stage |
| `scripts/valley_world.py` | World mesh processing, material packing and export |
| `scripts/scene_preview.py` | preview-only village scene that imports the exported `.glb`s |
| `blend/` | source `.blend` per model |
| `previews/` | one render per model, `tavern_stage_01..12.png`, `mill_stage_01..14.png`, `village_scene*.png` |

## Rebuilding a model

### Characters

See [the cast sheet](specs/characters.md) for the full roster and animation contract.
Run the individual entry script in background Blender 5.3.1 from the repository root.

```sh
blender -b --factory-startup --python-exit-code 1 -P art/scripts/pip.py
blender -b --factory-startup --python-exit-code 1 -P art/scripts/innkeeper.py
```

### Village and landscape

Run from the repository root. This example rebuilds the oak and exports the inn.

```sh
python art/scripts/world_paint.py
blender -b --factory-startup --python-exit-code 1 -P art/scripts/valley_world.py -- tree_oak tavern
```

Omit the names to process all 39 world assets. The 14 nature and fixture
models regenerate from geometry in `valley_scenery.py` on each run. The
buildings and smaller items use the files in `art/blend/`. Painted files
retain edits to their meshes and packed images on re-export.

To rebuild a building from its construction script, run that script first in
background Blender and then run the world exporter on the same name. This
applies the architectural details and the new texture pass once. The exporter
also accepts `--source <directory>` before the names to read unpainted
Blender files from another folder. Back up manual edits before regenerating
a source model. Each export writes a game GLB and `art/blend/<name>.blend`.
