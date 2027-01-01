# Codew Valley interface

The village builds its own interface. Every panel is made from something that already stands in the world: the inn's oxblood timber and plaster, cedar signposts, hanging shop tags, shuttered windows and the slate of the rune stone. The menu camera, portraits and item tiles use the same models as the village.

## Materials

| Class | Use | Made of |
| --- | --- | --- |
| `.sheet` with `.modal-head` | Bag, friends, rune stone, codex, journals and lessons | Plaster in an oxblood frame under a cedar crossbeam with brass straps |
| `.plate` | HUD, dialogue, prompts, cooking and fishing | Plaster in a cedar sign frame. Text uses the dark ink tokens. |
| `.bench-right.dark` and code samples | Anywhere Python is written | Slate tablet with dark glass. Only the main editor has the full frame and gold inlay. |
| `.btn` | Panel actions | Painted boards: `.rune` emerald, `.gold`, `.line` pale, `.red` for destructive actions, `.quiet` text only |
| `.icon-btn` | HUD shortcuts | Wooden tags on a rail. The name shows on hover and focus, and replaces the key letter on touch screens. |
| `.sign` | Title and pause menus | Planks on a signpost |
| `.window` | Portraits, and the dialogue speaker on a phone | Inn window with emerald shutters |
| `.dialog .speaker` | Dialogue speaker on wider screens | Fills the left end of the sign, behind a cedar post |

## Rules

- Emerald means "go on". Show one emerald action at a time. Gold marks where the player is, gifts and rewards.
- Structural timber goes on the outside. Slots and cards get a light rim, and previews get no frame.
- A selected item has an emerald rim and a honey floor. Keyboard focus is a dark ring, so the two never look alike.
- Headings come first and small facts sit below them.
- Python lines never wrap in the editor, because a wrapped line looks like a new statement.
- "Not quite yet" is amber. Red is only for real Python errors.
- The dialogue text starts at a fixed place because it types itself out.
- Toasts wait while a sheet is open and appear when it closes.

`src/style.css` holds the tokens, materials and main surfaces. The styles in `src/life` and `src/combat/trials.css` apply them to activities. Alegreya is the display face, Alegreya Sans is for reading and JetBrains Mono is for code.

## Scale

`--ui` scales the whole interface from 1 to 1.16 as the window grows to 1920×1080. Size sheets with `--vw` and `--vh`, which already account for it. Divide by the scale when placing something at a point in the 3D world.

## Art

- `python art/ui/make_ui_art.py` draws every piece in `src/ui/kit/`. Pieces are drawn at twice their CSS size with a grain that repeats every 128 CSS pixels, and `border-image` stretches them by repeating whole tiles.
- `src/ui/px/crest.svg` is the title artwork.
- `src/ui/portrait.ts` renders each speaker from their character model. `src/ui/icons.ts` holds the solid symbols.
- `src/ui/sprites.ts` maps inventory IDs to tiles, including tool pictures such as `ui_bag` and `ui_heart`. `itemIcon()` in `src/life/bagbook.ts` falls back to the item's vector drawing when a sprite is missing.
- To rebuild the item tiles, run the development server and open `/art/ui/inventory.html`. Click the completed grid to download both files. Save `inventory.webp` in `src/ui/kit/` and `inventory.json` in `src/ui/` together.

## Interaction checks

The title and pause screens share `src/ui/menu.ts`. Up and down arrows change selection, Enter activates the focused option and Escape leaves a submenu. Hovering a button also moves keyboard focus. With a temporary save, verify that **Keep my village** returns to the menu with progress intact.

Check the layout at 1366×768, 1920×1080 and 600×900. Keep the player's path clear, the current chapter visible in scrollable tabs and the editor controls reachable. Opening a sheet should move focus into it, and closing it should return focus to the control that opened it. Dialogue should hide the HUD, and returning to play should restore it. Test with reduced motion enabled as well.
