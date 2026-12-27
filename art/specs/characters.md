# Codew Valley cast

The cast uses faceted forms, rounded human ears and nearest-sampled painted textures.
The 14 human characters use 512 x 640 atlases.
Each rebuilt character has one base skin colour across the face, neck, ears, hands and exposed arms.
Cheeks, jaws, noses and ear folds have real depth. The upper 128 rows of the atlas hold tint, brows,
freckles, mouth detail and hair streaks. The curved eyes use separate UV islands for blinking.
The imported drawings supply fabric and hair detail. Their faces are removed before export.
Facets show: planes stay hard, and brows, noses, locks, folds and buckles are geometry, not paint.
Pip keeps the original 128 x 128 texture and mesh, and is the reference for the whole cast. Do not change Pip.
Base colours and ambient occlusion in COLOR_0 multiply the atlas.

## Cast

These are the exported triangle counts and rest bounds in metres, including carried items.
Asha is an orchard character model with no village spawn.

| Model | Character | Triangles | Width × depth × height | Design |
|---|---|---:|---|---|
| `player` | Founder | 6,518 | 0.63 × 0.52 × 1.64 | Slim face, swept blue locks, teal scarf knotted behind with embroidered tails, bracers, belt pouch and stitched hem |
| `pip` | Pip | 4,118 | 0.50 × 0.40 × 0.63 | Gold-edged fins, an amber brow crystal, pale belly scales and a leaf at the tip of the tail |
| `innkeeper` | Bram | 5,744 | 0.87 × 0.49 × 1.55 | Bald crown, full beard and moustache, broad shoulders, red apron and bar towel |
| `miller` | Daria | 7,594 | 0.59 × 0.53 × 1.66 | Tall red cap with a golden feather, long blond braid, red neckerchief and a pleated blue dress |
| `fisher` | Marlo | 7,760 | 1.04 × 1.01 × 1.61 | Wide straw hat, indigo cowl, rod and tackle box |
| `merchant` | Myriam | 6,610 | 0.55 × 0.51 × 1.67 | Corded head wrap and veil, turquoise jewel, plum bodice and rose brocade |
| `baker` | Hazel | 5,500 | 0.78 × 0.50 × 1.59 | Flour-coloured cap, cream apron and rolling pin |
| `smith` | Ingrid | 7,850 | 0.81 × 0.64 × 1.67 | Cropped copper spikes, gold hoops, laced leather and a steel hammer |
| `librarian` | Otto | 5,576 | 0.65 × 0.48 × 1.47 | Round spectacles, bald crown with white tufts, green robe with a gold braid |
| `herbalist` | Luciana | 7,994 | 0.54 × 0.58 × 1.55 | Violet blossom in long dark hair, mint cowl, lilac gown and belt vials |
| `mayor` | Thistle | 6,848 | 0.80 × 0.50 × 1.38 | Bald crown with a white fringe, curled moustache, purple robe, gold collar, chain of office and cane |
| `tinker` | Emil | 7,222 | 0.54 × 0.46 × 1.41 | Olive beret with a tiny clock, copper bob, freckles, tool pouch and a strap with a gear |
| `captain` | Rook | 5,038 | 0.83 × 0.51 × 1.71 | Swept bright white hair, red tunic, plated shoulders and greaves |
| `lord_vane` | Lord Chuck | 7,830 | 0.74 × 0.53 × 1.79 | Navy spikes tied with a ribbon, one raised brow, waxed moustache, red scarf, split coat and a riveted ledger |
| `orchard_keeper` | Asha | 7,643 | 0.65 × 0.48 × 1.49 | Twin red ponytails, green ties, seed pouch and a strapped bedroll |

## Rebuilding a character

Run Blender 5.3.1 in background mode from the repository root. Substitute the model ID from the table.

```sh
blender -b --factory-startup --python-exit-code 1 -P art/scripts/innkeeper.py
```

Each entry script writes an editable `art/blend/<model>.blend`, a packed `public/models/<model>.glb`
and `art/textures/<model>.png`. The Blender scenes contain the armature and skinned meshes.
Use Material Preview to see paint. The stock previews in `art/previews` are stills from the game assets.

Run `blender -b --factory-startup --python-exit-code 1 -P art/scripts/check_cast.py`
to reopen all 15 sources and check the skeletons, skin weights, paint and game exports.

- `valley_cast.py` routes the character ID to its builder.
- `drawn_cast.py` builds Hazel and Rook facet by facet from `art/specs/sheets/<id>.png`. `drawn_player.py`, `drawn_bram.py` and `drawn_sable.py` build the founder, Bram and Myriam the same way.
- The other nine each have two files of their own: `drawn_<id>.py` for the mesh and `paint_<id>.py` for the paint. `drawn_parts.py` holds what they share.
- `drawn_sheets.py` writes every human atlas, and `drawn_paint.py` holds the painted cloth, hair and faces of the founder, Bram and Myriam, and the shared brushes. Run `python art/scripts/drawn_sheets.py [ids]` before Blender when the paint changes.
- Pip sets the style: pixel art on a 3D model. The 14 human characters follow it with hard-edged pixels about 7 mm wide, a small fixed palette and ragged horizontal streaks where two tones meet. Do not blur, dither or smooth the paint.
- `FIGURE` in `drawn_cast.py` gives the six women their bust, waist and hips after the costume is built, so cloth, beads, straps and braids move together. Myriam has the fullest chest, which is part of her design; her bodice covers it.
- `check_hair.py` looks at each human head from 144 directions. It fails if skin shows where hair belongs or touches the rim of a hat, or if hair comes through a hat. Run it after any change to a head.
- `turn_patterns.py` stores the drawing landmarks and world heights. The sagittal plane is at X = 0. `turn_models.py` and the portrait functions in `valley_cast.py` are the previous builders and no longer make any character.
- `check_cast.py` checks the skin colour on the saved mesh after accounting for ambient occlusion.
- The 512 x 640 PNGs in `art/textures` are written by `drawn_sheets.py`. The drawings it reads are in `art/specs/sheets`.
- `pip.py` defines the serpent’s head, fin fan, spine path and cross-sections.
- `valley_mesh.py` builds sections, bakes ambient occlusion and exports materials and meshes.
- `weave.py` draws the texture islands and maps their UVs.
- `valley_rig.py` builds bones and normalised skin weights. Model coordinates are in millimetres
  during construction, then converted to metres. Blender −Y faces forward and +X is character left.

## Animation contract

Each character has a `ValleyRig` armature. Use a skeleton-aware clone for each instance.
`src/game/anim.ts` supplies poses to `src/game/rig.ts` at runtime. There are no baked clips.
The six human mesh names stay available for selection and inspection. Rotate the bones to pose them.

- Humans have 28 joints. The root carries hips, spine, chest, neck and skull. Each side adds
  collar, upper arm, forearm, hand, grip, thigh, shin, foot, toe and two hem controls.
  The front hem follows the leading knee. The rear hem swings from the waist with the thigh, so set `m.hem` at the real edge of the cloth.
  Line a skirt on the inside instead of closing it with a flat lid: a lid pokes through when a knee lifts the hem.
  Trousers need `m.seat`, or their seat moves like a skirt.
  Marlo carries a rod and tackle box. Hazel, Ingrid, Thistle and Chuck carry one item each.
  These six meshes follow the hand. Attach temporary gameplay tools to `grip_r` or `grip_l`.
- Pip has 16 joints. Six rise bones carry the skull and crest. Six curl bones move the free
  tail independently of the grounded coil. The eight body meshes `seg_01` through `seg_08`
  share rim normals and weights. The head mesh is `pip_head`.
- The two painted patches on `head` or `pip_head` use `eye_dark`. Keep them on opposite
  sides of X = 0. `src/game/blink.ts` closes each eye onto the dark upper row of its UV island.
