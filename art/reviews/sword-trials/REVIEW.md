# Sword Trials enemy art review

This review covers the original roster. See the [motion audit](AUDIT.md) and
[updated lineup](rebuilt-three-quarter.png) for the first four rebuilds.

**Keep the 20 combat roles. Rework the visual language before calling the cast finished.** The player looks like someone who lives in the valley. Most opponents look like collectible companions because so much of each body is devoted to the same expressive face. The strongest exception, Hammerstone, has the fewest triangles in the roster.

## Two sequential reviews

1. **Claude Opus 5.6 High, blind** · [Blind creature art review](t3-thread://v2/afbabae8-78e1-4151-8f7f-afc8f239f885/thread:delegated-task:command%3Amcp%3A3d0550d7-1245-4fbb-aee0-76d3bf9551a1%3Adelegate-task%3Ad9af7eaa-4b56-420e-a22a-2658638a1f82)
   The reviewer saw the current Founder and all 20 enemies without the style critique or reference games. Opus judged roughly 14 viable, singled out Hammerstone, and flagged repeated faces, generic paint and disappearing silhouettes. It would keep large eyes on several small enemies and fix the snail, ram and tree first.
2. **GPT-6.3 Astra Extra High, informed** · [Player and enemy art direction](t3-thread://v2/afbabae8-78e1-4151-8f7f-afc8f239f885/thread:delegated-task:command%3Amcp%3A3d0550d7-1245-4fbb-aee0-76d3bf9551a1%3Adelegate-task%3A523c4267-0c15-4949-943e-99c94c60288a)
   Astra received the original critique, the Zelda and RuneScape references and the first findings. It judged Hammerstone, Bristletusk, Buckler beetle and The Old Bough the strongest starting points. It would approve none as final against the Founder. It especially challenged keeping the eyes on Snapbud, Hopcap, Amberwing and Fern lynx.

The first question was whether the cast held together. The second was whether it met the player's standard. A distinctive silhouette can pass the first test while the face, pose and paint fail the second. These judgments are qualitative, and only the first round was blind.

## What the player comparison shows

[Close detail](detail.png) · [All 20 at one scale](three-quarter.png) · [Profiles](profile.png) · [Overhead](combat.png)

- **Faces.** The Founder's eye follows the cheek and brow and is about 7.4 cm wide in the model. Snapbud's outer eye rim alone spans about 18 cm across the mesh, on a creature only 1.05 m tall. Nineteen creatures use variations on two [Grove](../../../src/combat/grove.ts#L94) and [Hollow](../../../src/combat/hollow.ts#L114) eye builders with dark rings, colored irises and paired glints. The eyes sit in front of the muzzle on several profiles. Choose sockets, lids, slits, compound plates or no visible eyes according to the species. Save strong highlights for one focal feature.
- **Weight.** The player's boots, knees, elbows and bracers give a clear sense of where limbs hinge. The lynx, boar and stag stand on much the same straight legs. Vary the skeleton and stance before changing total height. The boar can be shorter than the player and still feel dangerous if its shoulders carry its weight.
- **Paint.** The [cast specification](../../specs/characters.md) calls for deliberate pixel groups. The player's hair, fabric, straps and buckle each have a different surface rhythm. The two creature families repeat a [64 px tile](../../../src/combat/grove.ts#L12) and a [32 px tile](../../../src/combat/hollow.ts#L11) across unrelated materials. Use long split grain on wood, clumps following the spine on fur, flat chips along stone edges, and quiet broad plates on shell. Let the sharpest color change point to the attack or vulnerable joint.
- **Motion.** [Sampled attack poses](windup.png) show every body using the same [windup](../../../src/combat/view.ts#L121). At full strength the windup adds 14% width and subtracts 22% height on top of breathing. Those terms vanish together [when the attack starts](../../../src/combat/duel.ts#L359). Compare the two middle columns. The maul and tree fists are part of their torsos. Build a continuous windup, contact and recovery around a planted foot, shoulder, jaw or hip. Let soft tissue compress while rigid armor and bark keep their volume.

### What survives on the floor

In the [four-direction arena check](arena.png), the snail's spiral works side-on and disappears from the front and back. The ram's horn tips become almost invisible from the front. The bell loses its clapper from above. Hammerstone's maul stays distinct through every rotation, although the grip is hard to see. Keep that asymmetry when rebuilding the striking arm.

## Direction for the next pass

I interpret the references as the grounded side of N64-era Zelda and Old School RuneScape. Keep the valley's strong leaf shapes, mineral colors, guild brass and crisp painted facets. Give each creature an action the player can predict from the body. In [Nintendo's interview on boss and enemy design](https://iwataasks.nintendo.com/interviews/3ds/zelda-ocarina-of-time/2/2/), the designers describe starting with the encounter, including how the enemy attacks and how the player wins. For this game, a beetle's forward shield should invite a flank and a braced arm should warn of a slam.

**Prototype four before revising the rest.** Snapbud tests whether the opening bite reads without a human expression. Fern lynx tests jointed animal anatomy and the pounce. Hammerstone tests weapon weight and rigid armor. The Old Bough tests whether a huge, rooted creature can signal a slam without the whole trunk shrinking. These cover four different problems. Bristletusk and Buckler beetle are promising follow-ups.

### Grove

| Enemy | Design change |
| --- | --- |
| Snapbud | The eyes sit ahead of the mouth in profile. Replace the cheeks and small fangs with two serrated halves of a seed husk. Let them open before the bite. |
| Hopcap | Keep the spotted cap. Fold a fibrous stalk under it and let the stalk gather itself before the leap. |
| Amberwing | The round face leads while the stinger trails. Tuck the eyes into a chitin wedge and aim the sting before the dash. |
| Bristletusk | Keep the tusks and mane. Give the boar a longer snout, high shoulders and forelegs that can brace. |
| Briar pod | The seed barrel already explains the attack. Let a hinged ring of bracts open around it and lose the eyebrows. |
| Buckler beetle | Keep the shield. Put legs and mandibles beneath the rim and make the exposed rear joint easy to see. |
| Morel sage | The hat and staff survive at a distance. Give the cloak a bent, rooted body and a hand that grips the staff. |
| Fern lynx | The head and upright tail suggest a cub. Lower the shoulders, bend the hocks and extend the paws into the pounce. |
| Bramblehart | The antlers carry the design. A deep chest, folded hind legs and a lowered neck would make the charge believable. |
| The Old Bough | The canopy sits like a cap. Break the crown, sink the eyes into bark and let the heavy fists lift independently. |

### Hollow

| Enemy | Design change |
| --- | --- |
| Pebbleclaw | Split the round mitts into hinged pincers. A broad shell and a sideways stance would explain the flanking attack. |
| Moon moth | Keep the crescent wings. Shift the eye markings onto them and give the thorax a narrow, shadowed face. |
| Slate ram | The curl disappears head-on. Turn both horn tips out past the cheeks and lower the brow into the charge. |
| Kiln imp | Use a vent cut into fired clay for the face. Let the vent glow before the volley and cool as the imp recovers. |
| Geode snail | The spiral is visible in profile and vanishes head-on. Bring the foot and stalks forward and carry the seam over the shell. |
| Cinder newt | The eyes sit above the snout like goggles. Build a low, long jaw with splayed toes and a tail that steers the leap. |
| Hushbell | The dome hides the clapper from above. Tilt the rim and swing the clapper forward before the spread shot. |
| Basalt drake | The belly and tiny wings read as a hatchling. Move the weight to the forelimbs and build the spine from dark basalt plates. |
| Hammerstone | Keep the visor and offset maul. Expose the handle between the grip and the head. Give the shoulder and elbow their own pivots so the torso can brace while the hammer drops. |
| The Night Regent | Keep the crown and wing fan. Recess the eyes into a facial disc and lead the dive with reaching talons. |

## Acceptance checks for revised art

1. Put the armed Founder beside the enemy at actual scale on the arena floor. Check front, rear and both sides at the 59° combat pitch. Hide labels, bars and warnings. Can a viewer pick out its facing, dangerous end and intended action?
2. In profile, check how the feet or roots support the mass, how the eyes fit the skull or shell and which joint drives contact. Compare the resting and loaded silhouettes in grayscale.
3. Step through the last windup frame, first active frame, contact and recovery. A rigid part keeps its dimensions. The visible attack reaches where damage occurs. Recheck at normal speed with warnings, arena lighting and hit effects restored.
4. Compare paint beside the player under identical light. Look for readable changes in material at combat distance and intentional edge work close up. Use the field guide only for presentation, since it fits each creature to its tile and boosts color and contrast.

### Scope of the evidence

Both reviewers inspected the first four neutral sheets and the [field guide](../../screens/sword-trials.png). Neutral views use the current player model in combat stance, no sword, and unfiltered enemy models with common lighting and scale within each sheet. The gold reference line marks 1.64 m standing height. The overhead sheet approximates the combat pitch with an orthographic camera and one enemy heading.

The two additional checks use the current game renderer in a controlled scene. The windup sheet samples four stationary sequences from the pose code, holding horizontal travel in place. The arena sheet uses the game yard, sword, perspective camera and opponent models at four fixed headings under controlled light. Each cell is a crop of a 1920 × 1080 view. Warning overlays are hidden. These are sampled renders, with continuous live gameplay and final effects still to be checked. No models or gameplay were changed in this review.
