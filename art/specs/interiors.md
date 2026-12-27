# Village interiors

Each layout lives in `art/scripts/interior_<buildingId>.py`. Run one at a time from the repo root.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File art/blender.ps1 art/scripts/interior_tavern.py
```

Set `$env:ROOM_DRAFT='1'` for small previews. Check `art/logs/interior_tavern.log` for triangle and byte counts and `HEADLESS_OK`. The kit writes the game GLB under `public/models/`, a packed source under `art/blend/`, and requested PNGs under `art/previews/`. Preview actors and lighting are added **after** export and save.

## Layout recipe

```python
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from interior_kit import Room

r = Room('mill', 9, 7.4)
r.shell(floor='flagstones', walls='stone', back=(-2, 1), left=(0,), trim='door')
r.bed(3.51, 2.32, quilt='cobalt')
r.table(-2, 1.5)
r.lamp(-2.5, 1.5, .76, light='work')
r.spot('host', -2, 2.55)
r.spot('bed', 3.51, .65, 180)
for i, x in enumerate((-3, -1, 1, 3), 1):
    r.spot(f'guest_{i:02d}', x, -.6, 180)
r.export({'spot_host': 'miller', 'spot_guest_02': 'player'})
```

- Use Blender metres, X right, Y toward the rear, Z up. The floor is centred at zero. In glTF the same point is `(x,z,-y)`. Yaw is degrees about Blender Z. Zero faces the viewer (local −Y, glTF +Z), 90 faces right, 180 faces inward.
- `shell` makes `floor` (9–12 × 7–9 m), `frame` (3.23 m) and `front_wall` (under .5 m with exit), plus the mat, threshold and `door`. Floors accept `planks`, `flagstones`, `tiles`. Walls take `timber` or `stone`. Window offsets are world X along the back and world Y on either side. Leave the ceiling open.
- Geometry batches sit under `room`. Use `table`, `chair`, `stool`, `cupboard`, `bed`, `barrel`, `crate`, `fireplace` for solids with automatic `col_*` boxes. Use `rug`, `shelf`, `books`, `pot`, `plant`, `lamp`, `candle` for dressing. Shelf Z is its top, Y its rear. Table tops default to .76 m. Use `plant(..., solid=True)` for large floor pots.
- For custom work use `with r.at(x,y,z,yaw,solid='press'):` around local `block`, `beam`, `timber`, `section`, `gem`, `loft` or `poly` calls. Omit `solid` for decoration. `r.collider(name, lo, hi)` takes world corners. Keep boxes simple and tight. The engine hides them and uses floor bounds for walls.
- Set `host`, `bed` and at least `guest_01` through `guest_04` with `spot`. Keep empties .9 m apart and leave .9 m passages. Export checks the nodes and flood-fills from the door on a .1 m grid with .35 and .45 m radii. Use up to four `light(name,x,y,z)` points including lamps and the hearth. Optional `marker('fire',x,y,z)` or `smoke` marks an effect.
- Use the building ID for district pigments. The kit bakes contact shade, packs the exterior pixel tiles, and checks exported UVs, vertex colour and names. Use `glass` for `Valley_glass` and `glow*` for lit surfaces. Aim below 25k triangles and 1.5 MB. Check the 36° vertical field of view from 12.4 m at 29° pitch. Pass `crowd={...}` to add actors for a second preview. Keep tall objects on the perimeter.

## Direction for the remaining rooms

**mill** — Chamfer the stone corners with grain bins around a low, rune-cut millstone. Show the timber drive coming down the rear wall, wheat left of the door and Daria's bunk to the right. Use sail blue, straw and red. Hang her old blue-door key beside the flour scoop.

**dock** — Marlo mends nets at a lamp under the left window. Run weathered boards toward a reed-lined bunk and a bench of split cane. Let the net sweep over the back wall with teal and red floats. Give Gran's single carved float a place of its own in a little brass cradle.

**market** — Build Myriam's trading pavilion on the square's cobbles. Dress the frame in raspberry and cream striped fabric, with a low U of sample trays around the bargaining space and a curtained cot behind. Set a brass balance among buttons, honey cakes and red-bound ledgers.

**bakery** — Put Hazel's dome oven against the right wall and a flour-whitened island across the centre. Keep the low bread display near the entrance and tuck a bed behind the sack rack. Repeat burnt clay, blue paint and cream stripes. Place the three-strand festival loaf on a long peel.

**forge** — Open the entrance wide. Set a slate-black anvil diagonally on pale flags between the rear-left orange hearth and right quench trough. Store charcoal on the left, with the bunk across the room. Ingrid's hammer rail has four distinct tool hooks, three waiting for her crew.

**library** — Tall leaded bays break cobalt-trimmed stone and walnut stacks. Curve low shelves around the right turret reading seat and hide the bed beyond. At Otto's left-hand writing desk, pile the unfinished history high beside cooling tea. Echo the outdoor vault seal in a brass book clasp.

**apothecary** — Lean the peach plaster bays toward a glass potting aisle on the right. Wind a path between sage cupboards, violet drying bundles and the bed on the dry side. Centre Luciana's open herbarium with pressed leaves and a few empty mounts beside the rain barrel.

**townhall** — Split parallel benches around a purple runner leading up to Thistle's broad hearing desk. Frame it with paired stone bays and plum banners. The right tower holds a private retiring nook. Stand a heavy brass stamp on the charter beside a little dish of striped humbugs.

**clocktower** — Keep the centre open below a brass pendulum against deep teal stone. Emil's workbench occupies the left lean-to with a pair of stools and two graduated sets of screwdrivers. Put the bed behind a partition of spare wheel rims opposite the workshop.

**guildhall** — Set a low pin-studded campaign map lengthwise between long timber benches. Face the training yard on the left with a boot rack. Repeat pine green, oxblood and the blue crossed-spear shield above Rook's bunk. A packed bag peeks out beneath it.

**observatory** — Suggest the drum with angled copper ribs and a ring of dark stone tiles. Leave a clear central rune circle around a flush brass star chart. A sighting tube at the back points up to the dome. Give Pip a sun-warmed cushion on the east side. Reserve turquoise glow for the Great Rune motif.
