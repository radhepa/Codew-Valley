# Codew Valley interface

The menu camera, portraits and item tiles use the same models as the village. Dark enamel frames carry short interactions over the world. Journals and lessons use warm paper for longer reading.

## Shared surfaces

| Class | Use | Details |
| --- | --- | --- |
| `.plate` | HUD, dialogue, prompts, cooking and fishing | Dark woven panel with a gold edge. Use `--cream`, `--cream-2` and `--cream-3` for text and `--gold` or `--rune` for emphasis. |
| `.sheet` | Bag, friends, rune stone, codex, journals and lessons | Light panel with a dark `.modal-head`. Use `--ink`, `--ink-2` and `--ink-3` on paper, with `--rune-deep` and `--gold-deep` for accents. |
| `.bench-right.dark` | Editor, controls and output | Dark slate with syntax highlighting. CodeMirror's matching theme lives in `src/ui/editor.ts`. |
| `.btn` | Panel actions | Add `.rune` for a primary action, `.gold` for rewards, `.line` or `.quiet` for secondary actions and `.small` for compact buttons. |
| `.icon-btn` | HUD shortcuts | A medallion with a small key hint. Give each button a readable label for screen readers. |

`src/style.css` defines the shared palette, type and frame rules. `src/life/life.css` applies them to the inventory and village activities. Pixelify Sans is the display face, Figtree is the reading face and JetBrains Mono is for code.

## Art

- `src/ui/px/crest.svg` contains the title artwork. `inlay.svg` is a nine-slice border and `linen.svg` is the repeating weave shared by paper and enamel.
- `src/ui/portrait.ts` renders each speaker from their character model. `src/ui/icons.ts` holds line symbols and `art/ui/make_ui_art.py` draws the small pixel icons.
- `src/ui/sprites.ts` maps inventory IDs to 48-pixel tiles. `itemIcon()` in `src/life/bagbook.ts` falls back to the item’s vector drawing when a sprite is missing.
- To rebuild the inventory art, run the development server and open `/art/ui/inventory.html`. Click the completed grid to download both files. Save `inventory.png` in `src/ui/px/` and `inventory.json` in `src/ui/` together. The tool uses the local village models and draws pantry items directly.

## Interaction checks

The title and pause screens share `src/ui/menu.ts`. Up and down arrows change selection, Enter activates the focused option and Escape leaves a submenu. Hovering a button also moves keyboard focus. With a temporary save, verify that **Keep my village** returns to the menu with progress intact.

Check the layout at 1366×768 and on a larger desktop. Keep the player's path clear, the current chapter visible in scrollable tabs and the editor controls reachable. Dialogue should hide the HUD, and returning to play should restore it. Test with reduced motion enabled as well.
