# Sword trials · motion audit

## The cut, frame by frame

The [quarter-speed comparison](swing-study.mp4) shows the original cut on
the left, the first revision with the new grip in the middle, and the current
cut on the right. The camera switches overhead at 6.4 s. Both views show
the same 96 frames at 15 fps, preserving every frame of the 60 fps capture.

The first revision improved the carry but kept the fist near the chest
through contact. Watch frames 25–32. The revised arm extends in front of
the body, the fist descends toward the belt and the free hand opens away
from the blade. The elbow starts folding while the point is still moving.

| Measurement on the player rig | Original | Previous pass | Revised |
| --- | ---: | ---: | ---: |
| Elbow bend on frame 29 | 19° | 48° | 23° |
| Largest elbow change in one frame during recovery, frames 33–42 | 15.5° | 28.3° | 5.3° |
| Largest wrist travel in one recovery frame, relative to the player | 56 mm | 95 mm | 48 mm |
| Elbow bend in settled guard | 18° | 54° | 54° |

The two Astra 6.3 Extra High reviews focused on the carry, grip and body
motion. The Opus 5.6 High review caught a turning cuff during hit-stop, a
wind-up faster than the strike and a sudden elbow fold during recovery.
The animation now holds the entire sword arm still on a frozen tick.
Drawing a paused pose repeatedly also leaves the forearm rotation unchanged.

In the scripted attack from guard the point's peak travel during wind-up
fell from 624 to 352 mm per frame. The strike itself peaks at 444 mm per
frame. The sweep starts on the side where the sword rests. This changes
which side can make contact first. Attack duration, reach and damage stay
the same.

At 1.53–1.70 s in the [matched comparison](sword-carry.mp4), the rear
boot keeps its landing spot as the run blends into a cut. Horizontal drift
at the ankle fell from 88 mm to under 1 mm. The heel lifts for the recovery
step after contact. The regression test checks the player rig at 30, 60
and 120 fps.

## How the Founder carries the sword

The [matched comparison](sword-carry.mp4) shows the original build on the left
and the revision on the right. Both use the same player model, camera, input
frames and floor grid. The demonstration runs at 60 fps. The clock on the
arena recording advances in fixed steps. These silent recordings show body
mechanics and game timing. They cannot establish live input or audio latency.

| Time | What to look for |
| --- | --- |
| 0–2 s | Follow the pommel as the Founder starts running. The elbow folds and the blade drops alongside the stride, then rises after the feet slow. |
| 2–4 s | Follow the space between the sword hand and ribs. The free hand stays clear. On stopping, the moving boot lands before the other adjusts its stance. |
| 4–6 s | Watch the elbow extend through the cut and the point finish after the hand brakes. The scripted return opportunity keeps the two takes in sync. |

The previous attachment test proved the hilt stayed inside the hand. It
missed a near-straight guard elbow and a wrist folded back on itself. The new
check reads the joint transforms directly from the exported player model.
It measures the angle between the upper arm and forearm, and the angle
between the forearm and the wrist-to-palm line. Zero means straight in each
case. These are measurements of the stylized rig, not human joint limits.

- In a settled guard at 2.42 s, the elbow bends about 54°, up from 18°.
  The sword and crossguard rotate with the palm. The forearm turns about
  its own axis before the wrist takes the remaining bend.
- In the [transition study](transitions.mp4), watch an attack out of guard
  at 0.70 s, a second attempt after a miss at 1.13 s, a spin into guard
  at 3.30 s and a dodge with guard held at 4.82 s. The first attack opens
  with a backhand. The second starts where the backhand finished.
- The sword tip tracks the attack direction during the active sweep.
  The late part of a wide stroke can still reach a target through the
  game's collision allowance. The radius is not a mesh contact test.

The [Moscow bout](https://commons.wikimedia.org/wiki/File:Modern_Sword_Fighting_Moscow_VDNHA.webm)
at 5.4–6.4 s shows the red fighter recovering with a bent elbow, a low
weapon and an independent free hand. In the
[hand-and-a-half drill](https://commons.wikimedia.org/wiki/File:%22IMG_8252%22_Hand-and-a-half_sword_(Bastard_sword)_exercises.webm)
at 10.5–11.6 s, the elbows fold, extend and brake while the point continues
down. The Founder borrows the sequence and uses a one-handed grip.

## Follow-up on turns, dodges and defense

The original comparison below predates the second movement pass. Use
[the updated close-ups](defense.mp4) and [gameplay capture](defense-arena.mp4)
for the current spin and defense. The close-ups are scripted 60 fps shots
of the actual player rig. The arena uses keyboard input and the normal combat
simulation, recorded at 30 fps. Both are silent.

[Guard footwork](guard-footwork.mp4) shows a lateral shuffle followed by a
retreat with the blade still facing forward. These three recordings use the
taller Founder. The older cut and hammer comparisons retain the earlier model.

| Action | Close-up | Arena | What to watch |
| --- | --- | --- | --- |
| Spin | 0–1.5 s | 0–2 s | The heel rises during the pivot. The back foot catches the turn as the sword slows. |
| Dodge | 1.5–3 s | 2–4 s | The knees gather in transit. The outside foot lands first. The arena shows a dodge through a slam. |
| Block | 3–4.5 s | 4–6 s | The point dips into the blue spark as the legs take the weight. The fighter comes back to guard. |
| Parry | 4.5–6 s | 6–8 s | The gold ring marks contact. The point beats outward. The close-up shows a reflected shot and the arena shows a melee counter. |

The original spin could interrupt the strongest enemies for the same damage as
a counter. It now breaks shields for two damage and allows heavies to finish a
blow. The three-damage counter rewards a timed parry. Keyboard guard follows a
threat during a retreat. Pointer guard remains aimed. Holding through an
attack restores a block without granting a new parry window.

### Three design checks

1. Opus 5.6 found that repeating the spin could clear all twelve trials.
   Heavy enemies now resist it from the front during attacks. Old Bough
   has 14 health, up from 12. The dodge carries running speed into takeoff.
2. Astra 6.3 Extra High checked the revised fights. The counter now targets
   the parried enemy during a retreat, a held guard returns after a hit,
   and buffered inputs use the same recovery timing as fresh presses.
3. Opus 5.6 flagged a wide split during strafing. The revised guard uses
   shorter steps and shifts the hips over the supporting foot. Blocks push
   the fighter back slightly. Regular hits use a smaller flash. A dodge tap
   in the last 150 ms of cooldown keeps its direction, and holding the sword
   button through a dodge starts a fresh charge on landing.

The clips above show the changes made after the last review. Scripted input
and a stepped clock make the timing repeatable. They do not measure live
input latency or audio timing.

## Earlier cut and hammer comparison

Start with the [side-by-side comparison](comparison.mp4). The cameras match
in both columns. At 2.15 s watch the change of direction at the top. At 3.70 s
compare which surface of the hammer reaches the ground below.

In the [front and side views at one-third speed](footwork.mp4), watch
the front knee as the sword passes center, then the hammer head as it lands.
The timestamps **inside** the slow clip show simulation time. The [real-time
close-up](revised.mp4) and [earlier build](baseline.mp4) include a view down
the attack arc. [The playable bouts](trials.mp4) show the usual camera and HUD.

## What felt wrong

**The lead foot had no job.** A wide idle pose alone still let the entire
fighter slide forward on contact. In the new first cut, the right boot steps
forward while the hips load over the trailing leg. The body then passes
between the planted boots. The front knee bends and the left arm opens away
from the weapon. The rear boot comes forward only after the blade passes
center. The return winds from the other side. It keeps the same leading foot
so the legs never have to cross.

**The sword went through the right point at the wrong angle.** In the old
ready pose the hilt was centered at the grip socket but pointed about 72°
away from the socket's finger axis. The new wrist rotates in the forearm's
frame and the hilt follows the corrected palm. Grip center to tip is now
0.88 m, down from 1.39 m. Reach was reduced too. The visible trail records
the moving blade and dies away during recovery.

**The return broke continuity.** On frames 42–43 of the earlier close-up the
tip skipped 1.78 m relative to the player. The new attack inherits the last
pose. A hit leaves the sword on the finishing side while the return is
available. A miss recovers through a high guard. The first cut still takes a
fresh press, early repeated taps lose the bonus and holding charges a spin.

**Hammerstone swung the wrong surface into the ground.** The old maul turned
with a single rigid pose. Now the knees and trunk start down about 310 ms
before impact, the shoulder follows at 260 ms and the elbow opens over the
last 226 ms. The head trails the fist. At contact the haft is horizontal and
the striking face is down. The head rebounds as the torso stays low. The dust
comes from the hammer, while the red circle still describes the full shockwave.

## Frame checks

| What to inspect | Observation |
| --- | --- |
| First cut, 0.42–0.48 s | Both ankle centers stay within 1 mm of their planted positions. They are 42 cm apart laterally and staggered by 45 cm. The hips move about 11 cm forward and drop 2 cm over those four frame intervals. |
| Return transition, frames 36–47 at 60 fps | Maximum single-frame tip travel relative to the player fell from 1.78 m to 0.25 m. This includes the shorter blade and the new path. It measures a transition, not peak swing speed. |
| Grip, 192 samples | The new hilt tracks the palm center and the grip axis to within 0.001°. This checks the socket. Individual fingers are part of the exported mesh. |
| Slam, 1.23 s | At simulation age zero, the center of the striking face is 3.5 mm above the floor. Both boots stay level. The head lifts roughly 13 cm on the first rebound. |
| Spin into guard, 2.17–2.75 s | The support boot moves underneath the body and the free boot clears the floor. Guard can take over after the sweep. The pivot foot then steps back out over 128 ms. |

The comparison uses scripted 60 Hz renders with the same input frames. The
Founder and Hammerstone are isolated, with a return opportunity supplied to
repeat the transition and the slam clock controlled separately. The revised
front camera is angled to separate the boots. The measured coordinates are
independent of camera position. The baseline predates the grip and movement
fixes and already includes early versions of the new enemies.

The [16-second battle capture](trials.mp4) uses normal keyboard events and
game logic at 120 Hz, recorded at 30 fps. Snapbud opens at 0 s, Fern lynx at
3.07 s, The Old Bough at 6.40 s and Hammerstone at 10.20 s. These are short
excerpts. The captures are silent and frame-stepped. They show pose timing,
not live input latency, frame pacing on a player's machine or sound sync.

## Reference checks

- [Hand-and-a-half sword exercises](https://commons.wikimedia.org/wiki/File:%22IMG_8252%22_Hand-and-a-half_sword_(Bastard_sword)_exercises.webm),
  10–11.8 s and 14–16.5 s. Watch the point continue down after the hands
  have passed chest level. The torso turns through a wide, stable base. The
  Founder uses a one-handed weapon, so the free arm can counterbalance.
- [Sword fighting demonstration in Moscow](https://commons.wikimedia.org/wiki/File:Modern_Sword_Fighting_Moscow_VDNHA.webm),
  2.6–5.5 s. The nearer fighter widens his stance as distance closes, bends
  at the knees and brings the weapon back up after the low exchange. This
  informed the contrast between traveling, striking and recovering.
- [Blacksmithing at Étueffont](https://commons.wikimedia.org/wiki/File:2019-12-01_forge-musee-Etueffont.webm),
  3:29–3:31. The heavy head follows the hands and rebounds while the worker
  stays braced. Hammerstone's one-handed overhead blow exaggerates the lift.
- Secondary footwork check only. The [sabre stance photo](https://commons.wikimedia.org/wiki/File:Historical_fencing_sabre_bout.jpg)
  and [archived fencing footage](https://upload.wikimedia.org/wikipedia/commons/archive/0/07/20131109223907%21EVD-esgrima-001.ogv)
  at 39.75–41.5 s helped check which foot carries weight during a step.
- In the [TUNIC gameplay excerpt](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/553420/extras/b34886275bbf598febcffdecf03bd210.webm?t=1783359656)
  at 2.5–2.8 s, the downward strike and impact dust are easy to separate.
  In the [Hades gameplay excerpt](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145360/extras/c2cf4c126231549edecb3ef6b350ce5a.webm?t=1758127023)
  at 3.8–4.2 s, the sweep clears quickly enough to see the next movement.
  These informed effect placement and trail duration. All timing values
  here are specific to Sword trials. No reference media ships in the game.

## Reading the four enemies

See the [lineup at a common scale](rebuilt-three-quarter.png), [profile](rebuilt-profile.png),
[overhead](rebuilt-combat.png), [attack poses](rebuilt-windup.png) and
[ring views](rebuilt-arena.png). The earlier [design review](REVIEW.md) is
preserved for comparison.

Snapbud now signals the bite with a split husk. Fern lynx compresses its
hindquarters and reaches with its forepaws. Hammerstone has stepped, faceted
plates and a lower weapon-side shoulder. The Old Bough uses the mass of its
forearms and a split timber face. The other sixteen designs are unchanged.

## Limits and repeatable checks

At the normal camera distance the wrist and the exact angle of each boot are
small. The strongest cues there are the direction of the stroke, the stance
at impact, the fading trail and the target's response. Hit detection uses a
swept angular sector with radius allowances. A glancing hit can register
without exact mesh contact. The circular slam is intentionally wider than
the head. The spin still completes a full turn in less than half a second
and the dodge deliberately travels farther than a walking step.

Run `npm run test:combat` for the attack windows, foot planting, pivot
recovery, socket alignment, hammer contact, button timing, defenses, fixed
step consistency, blind mashing and a scripted win in each of the twelve bouts.
