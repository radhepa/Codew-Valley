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

## How the cut works

The sword sits along the palm. The leading boot steps out during windup, the
hips turn ahead of the shoulders and the trailing boot gathers after contact.
Holding a movement key brakes the approach during windup and brings steering
back during recovery. Hold guard through the sweep or step after it to defend
before the fighter has fully returned to ready.

The [combat audit](art/reviews/sword-trials/AUDIT.md) includes references,
[slow motion](art/reviews/sword-trials/footwork.mp4), [bout footage](art/reviews/sword-trials/trials.mp4)
and [the four rebuilt enemies beside the Founder](art/reviews/sword-trials/rebuilt-three-quarter.png).

## Tuning

| Move | Windup | Blade active | Total | Damage |
| --- | ---: | ---: | ---: | ---: |
| Cut | 75 ms | 175 ms | 408 ms | 1 |
| Return | 75 ms | 183 ms | 458 ms | 2 |
| Counter | 83 ms | 175 ms | 450 ms | 3 |
| Spin | 67 ms | 325 ms | 600 ms | 3 |

The simulation advances at 120 Hz. A single input may be queued in the
last 100 ms of recovery. The return window extends 165 ms past recovery,
and a full charge takes 680 ms. The first 150 ms of a fresh guard can parry.
During a brief impact pause, the pose, trail and damage clock all stop together.
Weather and particles continue.

[duel.ts](src/combat/duel.ts) owns timing, arcs, movement and collisions.
[roster.ts](src/combat/roster.ts) pairs species and sets attack sequences.
[blade.ts](src/combat/blade.ts) drives the founder’s pose and sword using the
same angle as the damage check. [grove.ts](src/combat/grove.ts) and
[hollow.ts](src/combat/hollow.ts) build twenty low-poly creatures from
geometry and nearest-sampled paint, with one shared material per creature.
[sculpt.ts](src/combat/sculpt.ts) provides the joint geometry and phase timing
for Snapbud, Fern lynx, Hammerstone and The Old Bough.
[view.ts](src/combat/view.ts) animates the actors, effects and camera.
[index.ts](src/combat/index.ts) handles input, the trial screens and rewards.

Run `npm run test:combat` for the combat and geometry tests. Run
`npm run build` for the type check and production bundle.
