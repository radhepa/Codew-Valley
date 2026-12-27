# Sword trials

Use **T** or the sword medallion to enter the ring south of the guild hall. You
can also walk into the ring and press **E**. The trials are open from the first
day. The village keeps its usual controls outside the ring.

Choose with **← / →** or the twelve diamonds. **Enter** starts a bout.
**Esc** pauses a fight or leaves the selection screen. Each attempt starts
with five hearts. A loss costs nothing. A first win gives two wood and two
stone. A first win at full health adds one of each, even on a later visit.
The guild records a green diamond for a clear and a gold one for a flawless
clear. Showcase mode keeps those changes in memory only.

[View all twenty creatures in the guild field guide](art/screens/sword-trials.png).
To render the guide again after changing a model, open
[`art/ui/roster.html`](art/ui/roster.html) through Vite and capture the full page
at 1500 pixels wide.

## Finding the rhythm

- **WASD / arrows** move. Tap **J** to cut toward your movement, or stand
  still to face the nearest enemy. Left-click aims a cut at the pointer.
- When a cut connects, let the sword come around. **Tap on the gold glint**
  for a stronger return stroke. An early extra tap spends the opening.
- **Hold J or left-click** through the first cut. At the bright tip and chime,
  release for a full spin. You can reposition while charging.
- **K / right-click** guards in front. Time it just before impact to parry,
  then cut back. Parrying a shot sends it back along its path.
- **Space** steps in the movement direction, or backward from rest. The mint
  line below your hearts refills when the next step is ready.
- A red lane fixes the direction of a charge or shot. Step across it.
  A filling red circle warns of an unblockable slam. A blue arc marks frontal
  armour. Go around, charge a spin or wait for recovery.

## What the footage changed

I sampled three silent gameplay captures on [Nintendo’s Link’s Awakening
gameplay page](https://zelda.nintendo.com/links-awakening/ca/gameplay/),
then looked at short windows around contact. Times are relative to the
individual clips. These are visible changes in the recording at roughly
30 frames per second. Input latency and internal hitboxes cannot be inferred
from the footage.

| Observed in the recording | Decision for Codew Valley |
| --- | --- |
| [Horizontal slash](https://zelda.nintendo.com/links-awakening/assets/video/gameplay_horizontalSlash.mp4), 0.93–1.17 s. The first arc leads into a flash near 1.00 s. The target is already flying away by 1.10 s while the attacker stays planted. | A short advancing step, a narrow contact flash, brief impact pause and immediate recoil separate the two figures. A miss stays quiet and never primes a return. |
| [Whirling blade](https://zelda.nintendo.com/links-awakening/assets/video/gameplay_spinAttack.mp4), 1.63–2.10 s. The player repositions before releasing. The lower target reacts near 1.80 s and the upper one near 1.90 s. | Holding leaves movement available. On release, the blade sweeps around the player and hits each target when it crosses them. |
| [Blocking](https://zelda.nintendo.com/links-awakening/assets/video/gameplay_blocking.mp4), 5.30–5.71 s. A narrow incoming projectile meets a short blue burst around 5.44 s, then tumbles away. | The guard has a clear facing and a separate blue impact cue. Good timing reflects the shot or opens a counter. |

The return cut, counters, enemy designs and values below are original tuning
choices for this game. No reference media ships in the game.

## Tuning

| Move | Windup | Blade active | Total | Damage |
| --- | ---: | ---: | ---: | ---: |
| Cut | 55 ms | 145 ms | 395 ms | 1 |
| Return | 50 ms | 160 ms | 480 ms | 2 |
| Counter | 35 ms | 155 ms | 450 ms | 3 |
| Spin | 40 ms | 290 ms | 590 ms | 3 |

The simulation advances at 120 Hz. A single input may be queued in the
last 100 ms of recovery. The return window extends 165 ms past recovery,
and a full charge takes 680 ms. The first 150 ms of a fresh guard can parry.
Impact pauses consume simulation time only for the combatants. Weather,
particles and the camera continue independently.

[duel.ts](src/combat/duel.ts) owns timing, arcs, movement and collisions.
[roster.ts](src/combat/roster.ts) pairs species and sets attack sequences.
[blade.ts](src/combat/blade.ts) drives the founder’s pose and sword using the
same angle as the damage check. [grove.ts](src/combat/grove.ts) and
[hollow.ts](src/combat/hollow.ts) build twenty low-poly creatures from
geometry and nearest-sampled paint, with one shared material per creature.
[view.ts](src/combat/view.ts) animates their joints, effects and camera.
[index.ts](src/combat/index.ts) handles input, the trial screens and rewards.

Run `npm run test:combat` for the combat and geometry tests. Run
`npm run build` for the type check and production bundle.
