# Codew Valley audit and roadmap

November 11, 2026

Codew Valley already delivers on its opening promise. I gathered wood, tried an incomplete program, got a specific hint from Pip, and watched my first successful Python program turn into survey stakes. The same action teaches a skill and changes the valley. The strongest direction for the next updates is to make that change carry forward into what the buildings do, how the villagers behave, and what players can choose to do on a return visit.

## What the current game needs most

| Priority | Finding | Improvement |
| --- | --- | --- |
| P0 | **Gathering can interrupt the learning loop.** The first rune costs two wood and immediately leads to a four-stone trip. The tavern's 12 stages total 33 wood and 19 stone. Across the campaign, the authored costs total 688 wood and 609 stone, and a normal gathering hit yields one unit. The Rune Stone also locks the workbench until the player can afford the stage. | Let players read, run, and check the next challenge before gathering. Charge materials when they build. Prototype one early delivery from Pip and a chapter-sized supply cache or gather bonus after the tavern. Keep the opening chop as a short tutorial. |
| P0 | **The save is a single browser-local record.** The title can erase it through New Game, and storage failures are silent. A player moving from the desktop launcher to a hosted copy has a different browser origin and needs a way to bring the village over. | Add versioned JSON export and import, a recoverable backup before reset or replacement, and an explicit save failure message. Preserve existing saves, including drafts and friendship. |
| P1 | **The opening explains the next step, but the player has little choice about what to do.** Pip gives directions, the HUD updates, and click-to-gather works. Cooking opens after the tavern, Daria's practice after the mill, and fishing after the dock and rod handoff. | Highlight the next landmark during onboarding and add one early optional errand with a visible payoff. Give returning players a short recap and a choice between their next rune, a social visit, or an available village activity. |
| P1 | **Villagers react convincingly when approached, but spend ordinary time at fixed spots.** There are hearts, varied dialogue, questions, gifts, and milestone lines. Most encounters still start with the player walking up to the same place. | Pilot a two-stop routine for Bram and Daria, with a shared evening moment and clear location hints in the Friends journal. Build heart events on that daily life. |
| P1 | **The finale promises a physical change that the world has yet to show.** The Observatory already has a capstone, finale dialogue, and a last Chronicle page. The dialogue describes Pip leaving the stone, while Pip's model and interaction remain tied to its original position. The HUD ends on “More of the valley is coming soon.” | Stage Pip's first walk, save a completed-campaign state, and let players find Pip at a new spot afterward. Give the final Chronicle page a writable entry and the HUD a completed-village objective. |
| P1 | **A fresh load prepares late-game assets before the title screen.** The startup preload names 39 available GLBs totaling about 61 MB on disk, alongside the separately booted Python worker. That is the referenced asset size, with actual network transfer and load times dependent on caching and device. | Measure title-to-play and first Python readiness on a cold load. Load models for the opening and current save first, warm nearby chapters afterward, and add a graphics preset and clear loading progress. |

The strongest parts to build on are the real Python workbench, Pip's specific feedback, the progressive construction, and the existing side activities. Daria's practice already revisits older topics, and cooking already has villager dish requests. Both can support new goals with less new content than a second curriculum or a separate quest economy.

## Release order

### 1. Make the first session and returning to a save feel good

- Open the next lesson even when materials are short. Keep the cost visible and reserve **Build** for the moment the player can place the object. The workbench currently says **Check & build**, then offers a separate build button. **Check code** followed by **Build the survey stakes** would make that distinction clear.
- Make the first objective easy to locate with a subtle cue for a harvestable tree and the Rune Stone. Add a return path to the same draft from the HUD or Rune Stone. Give experienced players a quick way into the task and keep the guided lesson easy to discover for beginners.
- Add save export, import, backup, and basic browser smoke coverage. Exercise a fresh start, a failed check, a successful build, a reload with a draft, and a save round trip. Validate one existing 1.0 save in the same pass.
- Check the first build with keyboard alone and on a small touch display. Prioritize focus returning to the right control after a panel closes, readable text scaling, and an option to reduce the 3D construction camera movement. The game already has keyboard shortcuts, click-to-walk, and some reduced-motion CSS to build on.
- Playtest the first 15 minutes with five Python beginners. Record time to first successful build, where people ask for help, and how many gathering trips interrupt the first three runes. A useful initial target is four of five players completing the first build within ten minutes without coaching.

### 2. Give players people they want to come back for

**Heart events are already planned. Start with Bram as the complete pilot.** His archived caravan arc contains five authored scenes, beginning with *The Ledger* and ending with *The Long Table*. Restore or adapt that arc against the current code before deciding how many full scenes each other villager needs. A practical pattern for later arcs is a few staged scenes supported by letters, remembered choices, and changed everyday dialogue. Daria is a strong second arc because her family mill connects her personal history to a place the player built.

- Give each major scene a later consequence the player can encounter during ordinary play. For Bram, the caravan ledger or long table can stay in the tavern, and a later greeting can recall a choice. For Daria, the blue mill door can mark the end of her story. Let one small Bram and Daria interaction happen outside any heart event so their friendship has a life of its own.
- Put invitations and location hints in the Friends journal. A high-heart save from 1.0 should get pending scenes in story order. A missed time window should lead to another invitation. Test skipping, reloading during a scene, and one-time rewards. Keep any personal Python rune optional so the emotional beat can finish for every player.
- Tune friendship pacing before putting the payoff behind 10 hearts. A chat gives 20 points and a loved gift gives 80, with both limited by real-world date. Practice and other activities use the valley day. Give the pilot enough progression through normal play, and make the timing rule explicit in the journal. Chapter work, requests, and scene follow-ups can carry more of the progression.
- Start with two or three predictable stops per pilot villager, such as Bram working at the hearth and visiting the mill path. Show where they are now and where to find them next. Keep the first routine and event triggers compatible with rain, night, and an unfinished building.

### 3. Deliver the ending and give the completed village a purpose

- Put the already-written Observatory ending on screen. Have Pip leave the stone and take a short walk with the player. Add a small gathering of the cast as the first celebration. Reuse that gathering as the foundation for a later festival.
- Open a single **Rune Workshop** project after the finale. For example, write a lantern plan, preview the order, and watch the town light up in that sequence at dusk. Run the player's Python in the existing worker on preview or apply, then save the validated schedule for the world to use. That gives the capstone an observable effect after the story ends.
- Bring a smaller version of that idea forward to the mill. A conditionals rune can pick a visible mill routine from the wind and weather. A player should be able to see a different result the next time the weather changes and explain which part of their program caused it.
- Extend existing dish requests into a small notice board once there are enough recurring activities to surface. Start with a handful of authored requests that connect fishing, cooking, gifts, and Daria's practice. Use rewards like a recipe, a relationship beat, or a visible addition to a building.

### 4. Expand after the core loop earns repeat visits

- Add one distinct community occasion, such as Lantern Night, with a player-made contribution and a scene that changes based on who has moved in. A calendar, seasonal variants, and more festivals can follow once one occasion is worth attending twice.
- Add a sketch map once villagers move. Mark the current story objective, major buildings, and villagers who have issued an invitation. Use the same map to guide a return visit after time away.
- Place a few discoveries along paths people already use. Marlo's old float or the carved millstone can open a short Chronicle note, give a character something to say, or become a keepsake. Start with objects that already appear in the story.
- Keep an orchard as a small option if Asha's existing art gets used. A single social space that supplies cooking ingredients and hosts a scene fits the current game. Farming was previously shelved, so the roadmap puts a full crop simulation on hold. Wildlife can make a place feel inhabited, such as a squirrel that visits the mill at dawn, with the existing model as a starting point.
- Revisit a second language after players are completing and returning to the Python campaign. The clearest expansion signal is that players finish a chapter and voluntarily use its idea elsewhere in the valley.

## Audit scope and references

- Live browser check on a fresh save through the first construction. I checked the title, Pip's intro, click-to-gather, keyboard gathering, the Rune Stone, the task and hint UI, Python feedback on an incomplete attempt, and the successful build. Later chapters were reviewed in source. Minigame balance, touch layouts, and low-end performance need hands-on testing.
- Progression, gathering, and finale evidence comes from [app.ts](src/ui/app.ts), [world.ts](src/game/world.ts), the [campaign content](src/content/index.ts), and [the Observatory](src/content/observatory.ts).
- Friendship and life evidence comes from [friends.ts](src/friends.ts), [gifts.ts](src/life/gifts.ts), [the village clock](src/life/clock.ts), [the installed life systems](src/life/index.ts), and [the heart-event archive](archive/heart-events/README.md).
- Save, startup, and test coverage evidence comes from [state.ts](src/state.ts), [main.ts](src/main.ts), [world.ts](src/game/world.ts), [models.ts](src/game/models.ts), and [test-content.mjs](scripts/test-content.mjs).
