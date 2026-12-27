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
- **Hold K or right-click** to block attacks in the arc in front of you.
  K tracks threats while you strafe or retreat. Right-click fixes your aim.
  The blade absorbs the impact and returns to guard. Raise it just before
  contact to parry. A gold flash opens an immediate **J** counter. Parrying
  a shot sends it back along its path.
- **Space** dodges in the movement direction, or backward from rest. The mint
  line below your hearts refills when the next dodge is ready.
- A red lane fixes the direction of a charge or shot. Step across it.
  A filling red circle warns of an unblockable slam. A blue arc marks frontal
  armour. Go around, charge a spin or wait for recovery.

## How the cut works

See the [matched sword comparison](art/reviews/sword-trials/sword-carry.mp4),
[quarter-speed swing study](art/reviews/sword-trials/swing-study.mp4)
and [transitions between moves](art/reviews/sword-trials/transitions.mp4).
The guard keeps the sword arm bent. The forearm turns the blade, the hand
leads the stroke and the point follows through as the elbow slows.
Each cut starts from the side where the sword rests. A settled block leads
into a backhand. A quick second cut after a miss sweeps back across the
body for ordinary damage. Only a timed return earns the damage bonus.
The leading boot steps out during windup, the
hips turn ahead of the shoulders and the trailing boot gathers after contact.
Holding a movement key brakes the approach during windup and brings steering
back during recovery. Hold guard through the sweep or step after it to defend
before the fighter has fully returned to ready.

The [combat audit](art/reviews/sword-trials/AUDIT.md) includes references,
[slow motion](art/reviews/sword-trials/footwork.mp4), [bout footage](art/reviews/sword-trials/trials.mp4)
and [the four rebuilt enemies beside the Founder](art/reviews/sword-trials/rebuilt-three-quarter.png).

## Turning and defending

Watch the [close-ups](art/reviews/sword-trials/defense.mp4),
[guard footwork](art/reviews/sword-trials/guard-footwork.mp4) and
[arena recordings](art/reviews/sword-trials/defense-arena.mp4). The close-ups
show each move for 1.5 seconds. The spin, directional dodge, block and parry
begin at 0, 1.5, 3 and 4.5 seconds respectively.

The spin gathers the feet during the charge. The hips start the turn and
the sword follows its own damage arc. The free leg clears the ground and
catches the turn before the stance opens back up.

From rest the dodge covers 2.08 m in 350 ms. It carries running momentum into
takeoff and restores steering on landing. The first 185 ms evade damage. The
720 ms cooldown starts at takeoff. Tap in the last 150 ms to queue the next
dodge in the direction you pressed. Dodging spends your charge. Keep holding
J or the mouse button to start charging again on landing.

A frontal block pushes you back 11.5 cm as your rear foot catches the impact.
A timed parry holds ground. A fresh guard can parry for 150 ms, with 470 ms
between attempts.
The counter is available for 850 ms. Press J to strike back at the opponent
you parried even while retreating. Click to aim elsewhere. Holding through a
deflection or an unblockable hit restores the block without awarding a second
parry window.

## Tuning

| Move | Windup | Blade active | Total | Damage |
| --- | ---: | ---: | ---: | ---: |
| Cut | 75 ms | 175 ms | 408 ms | 1 |
| Return | 75 ms | 183 ms | 458 ms | 2 |
| Counter | 83 ms | 175 ms | 450 ms | 3 |
| Spin | 67 ms | 325 ms | 600 ms | 2 |

The spin cracks shields and hits all around the player. A heavy opponent
can finish its attack through a spin and takes only one damage from the
front while armored. A parry, counter or reflected shot can interrupt it.

The simulation advances at 120 Hz. One action can be queued. Attack inputs
have a 100 ms buffer and defensive inputs can be saved for up to 200 ms
before a cancel. The return window extends 165 ms past recovery,
and a full charge takes 680 ms. The first 150 ms of a fresh guard can parry.
During a brief impact pause, the pose, trail and damage clock all stop together.
Weather and particles continue.

[duel.ts](src/combat/duel.ts) owns timing, arcs, movement and collisions.
[roster.ts](src/combat/roster.ts) pairs species and sets attack sequences.
[blade.ts](src/combat/blade.ts) drives the founder’s pose and sword using the
same angle as the damage check. [grove.ts](src/combat/grove.ts) and
[hollow.ts](src/combat/hollow.ts) build twenty low-poly creatures from
geometry and nearest-sampled paint, with one shared material per creature.
[sculpt.ts](src/combat/sculpt.ts) provides joint geometry and paint for both
the Grove and the Hollow. A `Sculpture` keeps one mesh per moving part
directly under the root for the standard stride, wingbeat and attack poses.
Snapbud, Fern lynx, Hammerstone and The Old Bough use `Carving` for nested
joints and their own poses.
[view.ts](src/combat/view.ts) animates the actors, effects and camera.
[index.ts](src/combat/index.ts) handles input, the trial screens and rewards.

The [Grove comparison sheet](art/reviews/sword-trials/grove-faces.png) shows
the models from three angles and in the ring at rest, during windup and
mid-attack. Hopcap has two hollows under its spotted cap. Amberwing's
compound eyes wrap around its head. Bristletusk's bristles shelter small
amber eyes, while Bramblehart's eyes follow the sides of its long muzzle.
Briar pod aims a single seed through a ring of thorns. Buckler beetle peers
under the rim of its shell, and Morel sage's eyes glow beneath its hood.

The [Hollow comparison sheet](art/reviews/sword-trials/hollow-faces.png)
shows the same views for the nine remodelled Hollow creatures. Pebbleclaw's
short eye stalks sit under a ledge of stone. Moon moth has dark compound
eyes and pale crescents on its wings. Slate ram's horizontal pupils sit
below curled horns. Fire shows through Kiln imp's clay vents. Geode snail
has two pairs of tentacles, with eyes on the longer pair. Cinder newt's
ember slits sit ahead of its flared gills. Hushbell's arched rim frames
a glow above the swinging clapper. Basalt drake peers out from under
stone ridges. The Night Regent's facial discs curve around its hooked
beak, with the upper feathers shading its eyes.

Run `npm run test:combat` for the combat and geometry tests. Run
`npm run build` for the type check and production bundle.
