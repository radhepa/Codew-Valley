# Sword trials · motion audit

Start with the [front and side views at one-third speed](footwork.mp4). Watch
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
the head. The spin and the quick dodge remain stylized.

Run `npm run test:combat` for the attack windows, foot planting, pivot
recovery, socket alignment, hammer contact, button timing, defenses, fixed
step consistency, blind mashing and a scripted win in each of the twelve bouts.
