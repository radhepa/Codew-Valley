# Heart events (archived)

Heart events were short cutscenes that played at 2, 4, 6, 8 and 10 hearts
with a villager. They were taken out of the game on 2026-10-27: writing and
staging five for each of thirteen villagers was too much. Friendship itself
(hearts, daily chats, questions, gifts, milestone lines and the Friends
journal) is still in the game.

Nothing here is built or tested. It sits outside `src/`, so TypeScript, Vite
and `npm test` never see it, and its imports still point at the old
`src/` paths.

## What's here

- `HEARTS.md`: the plan for every villager's five events, and how to write
  a scene.
- `content/`: the scenes as data. `bram.ts` holds Bram's five finished events
  (The Ledger, Gorran's Song, Letters to Nowhere, A Reply, The Long Table).
  `runes.ts` holds their personal runes, and `types.ts` the step format. These
  were `src/content/scenes/`.
- `engine/`: the player for them. `engine.ts` (the Director), `index.ts`
  (walk-in triggers, the keepsake shelf, dev hooks), props, gestures, emotes,
  the hummed tunes, `scenes.css`, and the theater (`theater.ts`/`.css`). The
  theater was a `?theater` page for watching any scene on a save of its own.
  These were `src/scenes/`.
- `bram-sayings.ts`: Bram's sayings that remembered choices made in his
  scenes (each needed a `flag`).

## What was taken out of the game with them

Bringing them back means putting these back too:
- `world.ts`: `stage` (the actors and camera a scene was driving, and the
  checks on it in the frame loop, camera and click-to-walk), `actor()` and
  `villagerHome()`.
- `state.ts`: `scenes`, `flags` and `keepsakes` in the save, and
  `store.flagged()`.
- `content/types.ts` and `friends.ts`: the `flag` field on a saying.
- `life/index.ts`: `SCENES_SYSTEM` in `SYSTEMS`.
- `ui/friendsbook.ts`: the keepsake shelf (`keepsakeShelf`).
- `main.ts`: the `__pv.scene`, `flags` and `scenes` dev hooks and the
  theater (`__pv.hearts` stayed).
- `scripts/test-content.mjs`: the personal-rune checks (`npm test -- scenes`)
  and the check that every saying's flag is one a scene sets.

The last commit with all of it working is the one before the commit that
added this folder.
