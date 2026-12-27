// Numbers in metres and seconds. The windup fixes the aim, even for a charge.
// Each guardian alternates techniques. A heavy can finish its tell through a light cut.
export const MOVES = {
  bite:   { range: 1.65, tell: .54, travel: .58, active: .15, rest: .72 },
  pounce: { range: 3.2,  tell: .52, travel: 2.7, active: .29, rest: .75 },
  lance:  { range: 4.6,  tell: .71, travel: 4.7, active: .37, rest: 1.06 },
  slam:   { range: 2.3,  tell: .81, travel: 0,   active: .17, rest: 1.1 },
  seed:   { range: 6,    tell: .64, travel: 0,   active: .15, rest: .94 },
  fan:    { range: 6.8,  tell: .82, travel: 0,   active: .18, rest: 1.2 },
};
export type Move = keyof typeof MOVES;
export interface Creature {
  id: string;
  name: string;
  hp: number;
  speed: number;
  pattern: Move[];
  trait?: "guard" | "flank" | "heavy";
  flying?: boolean;
}

function foe(id: string, name: string, hp: number, speed: number, pattern: Move[], trait?: Creature["trait"], flying = false): Creature {
  return { id, name, hp, speed, pattern, trait, flying };
}

export interface Trial { name: string; hint: string; foes: Creature[] }

export const TRIALS: Trial[] = [
  {
    name: "First leaves",
    hint: "Land a cut, then tap again at the gold glint for a stronger return cut.",
    foes: [foe("bud", "Snapbud", 3, 1.65, ["bite"])],
  },
  {
    name: "Hop & sting",
    hint: "Step across a charge. Once the red trail appears, the attacker can’t turn.",
    foes: [foe("cap", "Hopcap", 3, 1.6, ["pounce"]), foe("wasp", "Amberwing", 2, 2.6, ["lance"], "flank", true)],
  },
  {
    name: "The thorn hedge",
    hint: "Face a seed and guard just before impact to send it back.",
    foes: [foe("tusk", "Bristletusk", 4, 2, ["lance", "bite"], "heavy"), foe("briar", "Briar pod", 3, 1.7, ["seed"])],
  },
  {
    name: "Under cover",
    hint: "Get behind the beetle, parry its charge or break its guard with a spin.",
    foes: [foe("buckler", "Buckler beetle", 4, 1.75, ["lance", "bite"], "guard"), foe("morel", "Morel sage", 3, 1.4, ["fan", "seed"])],
  },
  {
    name: "The hunt",
    hint: "Keep both in front. A last-second parry opens a powerful counter.",
    foes: [foe("lynx", "Fern lynx", 4, 3, ["pounce", "bite"], "flank"), foe("antler", "Bramblehart", 5, 2.1, ["lance", "pounce"], "heavy")],
  },
  {
    name: "Heartwood",
    hint: "Dodge out of a red circle. A ground slam goes through your guard.",
    foes: [foe("timber", "The Old Bough", 12, 1.9, ["slam", "fan", "lance", "slam"], "heavy")],
  },
  {
    name: "Moon tide",
    hint: "The crab circles as it approaches. Hold J to charge a spin.",
    foes: [foe("crab", "Pebbleclaw", 4, 2.1, ["bite", "pounce"], "flank"), foe("moth", "Moon moth", 3, 2, ["seed", "fan"], undefined, true)],
  },
  {
    name: "The potter’s pass",
    hint: "Let the ram run past, then turn its partner’s shots against it.",
    foes: [foe("ram", "Slate ram", 5, 2.4, ["lance", "slam"], "heavy"), foe("kiln", "Kiln imp", 4, 1.6, ["seed", "seed", "fan"])],
  },
  {
    name: "Hot springs",
    hint: "A spin reaches both sides and cracks the snail’s shell.",
    foes: [foe("shell", "Geode snail", 5, 1.55, ["slam", "lance"], "guard"), foe("newt", "Cinder newt", 4, 2.95, ["pounce", "seed", "bite"], "flank")],
  },
  {
    name: "The bell tower",
    hint: "Slip between the bell’s shots. Save your quickstep for the drake.",
    foes: [foe("bell", "Hushbell", 4, 1.82, ["fan"], undefined, true), foe("drake", "Basalt drake", 6, 2.3, ["pounce", "fan", "lance"], "heavy")],
  },
  {
    name: "The deep forge",
    hint: "Step through the hammer’s shock and hit back during recovery.",
    foes: [foe("anvil", "Hammerstone", 9, 2.35, ["lance", "slam", "bite"], "heavy"), foe("wasp", "Amberwing", 3, 2.6, ["pounce", "lance"], "flank", true)],
  },
  {
    name: "Midnight court",
    hint: "Reflect a feather, sidestep the dive and watch for the landing circle.",
    foes: [foe("crown", "The Night Regent", 16, 2.75, ["fan", "lance", "slam", "pounce", "seed"], "heavy", true)],
  },
];
