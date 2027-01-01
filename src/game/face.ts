import * as THREE from "three";
import { Blinker } from "./blink.ts";

export type Mood = "neutral" | "happy" | "laughing" | "sad" | "worried" | "surprised" | "stern" | "thinking" | "sleepy" | "smug"
  | "angry" | "excited" | "proud" | "bashful" | "confused" | "suspicious" | "content" | "wink" | "tearful" | "wince";

interface Features {
  rest: Mood;
  lip: number; // mouth centre on the face island, in atlas pixels
  brow: number; // lowest point of the sculpted brow in mm
  count: number;
}

const faces: Record<string, Features> = {
  player:         { rest: "neutral",  lip: 99,  brow: 1289, count: 144 },
  innkeeper:      { rest: "happy",    lip: 91,  brow: 1354, count: 144 },
  miller:         { rest: "happy",    lip: 106, brow: 1306, count: 144 },
  fisher:         { rest: "sleepy",   lip: 100, brow: 1309, count: 144 },
  merchant:       { rest: "neutral",  lip: 101, brow: 1365, count: 144 },
  baker:          { rest: "happy",    lip: 97,  brow: 1284, count: 144 },
  smith:          { rest: "thinking", lip: 104, brow: 1344, count: 176 },
  librarian:      { rest: "thinking", lip: 111, brow: 1284, count: 216 },
  herbalist:      { rest: "neutral",  lip: 103, brow: 1316, count: 144 },
  mayor:          { rest: "worried",  lip: 109, brow: 1191, count: 320 },
  tinker:         { rest: "smug",     lip: 103, brow: 1164, count: 144 },
  captain:        { rest: "stern",    lip: 88,  brow: 1366, count: 112 },
  lord_vane:      { rest: "smug",     lip: 116, brow: 1410, count: 144 },
  orchard_keeper: { rest: "happy",    lip: 101, brow: 1259, count: 144 },
  wizard_briar:   { rest: "happy",    lip: 102, brow: 1202, count: 144 },
  wizard_flint:   { rest: "neutral",  lip: 110, brow: 1207, count: 144 },
  wizard_kite:    { rest: "smug",     lip: 112, brow: 1388, count: 144 },
  wizard_maris:   { rest: "content",  lip: 108, brow: 1287, count: 144 },
  wizard_nix:     { rest: "thinking", lip: 100, brow: 1152, count: 144 },
  wizard_orrin:   { rest: "thinking", lip: 113, brow: 1422, count: 144 },
  wizard_solenne: { rest: "neutral",  lip: 111, brow: 1510, count: 144 },
};

export function expression(id: string, text: string): Mood {
  // Match phrases before punctuation. A question about a loss and
  // an invitation to share a secret need very different deliveries.
  if (!/per regulation/i.test(text) && /\b(crying man|i cried|i wept|i miss (him|her|them)|tears|never came back|miss you|made me cry)\b/i.test(text)) return "tearful";
  if (/\b(drain the pond|ledgers i hate|i hate waste|i refuse|outrage|furious with|angry with|no more of|in MY tavern)\b/i.test(text)) return "angry";
  if (/\b(how dare you, chuck|ha ha|haha|hahaha|heh|ho ho|ha!|laughed|funniest|straight face|laughing my|best joke)/i.test(text)) return "laughing";
  if (/\b(ouch|ugh|stinks?|stank|rotten|horrible|tastes? like regret|makes? me wince|sore|my poor|blisters?)\b/i.test(text)) return "wince";
  if (/\b(embarrass\w*|blush\w*|i feel awkward|i admit|i confess|i may have|don't look at me|terrible at saying|red in the face|checking the weather)\b/i.test(text)) return "bashful";
  if (/\b(don't tell (?:a|anyone|the|him|her|them|Pip|Bram|Hazel)|keep (?:that|it) (?:quiet|between)|our secret|between (?:us|you and me)|wink|just between|you didn't hear|off the record)\b/i.test(text)) return "wink";
  if (/\b(suspicious|don't trust|something's off|a trick|what's the catch|i suspect|so he says|up to something|what are you doing|what are you up to|hid(?:ing|den) something|i have my doubts)\b/i.test(text)) return "suspicious";
  if (/\b(confused|how on earth|what on earth|how come|i have no idea|i don't understand|makes? no sense|can't figure|why would|what does that mean|i'm not sure)\b/i.test(text)) return "confused";
  if (/\b(proud|finest|best in|made that|my best|i built|i made (?:it|this|that)|all by myself|my first|official|quite the|not bad|highest praise)\b/i.test(text)) return "proud";
  if (/\b(we did it|look at (?:that|it|this)|you did it|wonderful|it works|it worked|brilliant|amazing|finally|first time|favourite|can't wait|here we go|at last)\b/i.test(text)) return "excited";
  if (/\b(sorry|i miss|sad|grief|lonely|alas|ashamed|i lost|we lost|my fault)\b/i.test(text)) return "sad";
  if (/\b(afraid|worried|danger|careful|trouble|broken|frightened|scared|what if|gone wrong)\b/i.test(text)) return "worried";
  if (/\b(orders|forbidden|mustn't|rules are|don't you dare|enough!|stop!|listen carefully|no arguing)/i.test(text)) return "stern";
  if (/\b(what|oh|wow|whoa|really|wait)\b.*!|[!?]{2}|\b(you mean|surprise|didn't expect|would you believe|can you believe|never thought)\b/i.test(text)) return "surprised";
  if (/\b(yawn|sleep|sleepy|tired|bedtime|nap|drowsy|keep my eyes open)\b/i.test(text)) return "sleepy";
  if (/\b(content|warm|home now|quiet hour|perfect|peace|peaceful|lovely|just right|a good day|sunset|safe here|could sit|i like the|happy here)\b/i.test(text)) return "content";
  if (/\b(obviously|naturally|of course|told you|knew it|i was right|told you so|as i said)\b/i.test(text)) return "smug";
  if (/\b(thanks?|thank you|welcome|excellent|love|good|glad|beautiful|cheers)\b|!/i.test(text)) return "happy";
  if (/\?|\b(hmm|think|suppose|perhaps|wonder)\b/i.test(text)) return "thinking";
  return faces[id]?.rest ?? "neutral";
}

// Inside and outside brow offsets in mm, one raised arch, upper-lid compression.
// The eyes stay open enough to see where the character is looking.
const shapes: Record<Mood, [number, number, number, number]> = {
  neutral: [0, 0, 0, 0], happy: [8, 3, 0, .17], laughing: [15, 8, 0, .9],
  sad: [21, -10, 0, .32], worried: [24, -5, 3, 0], surprised: [27, 24, 0, 0],
  stern: [-13, 14, 0, .27], thinking: [2, 1, 14, .19], sleepy: [-5, -9, 0, .59],
  smug: [-4, 5, 14, .31],
  angry: [-19, 21, 0, .14], excited: [21, 16, 0, 0], proud: [0, 9, 7, .4],
  bashful: [13, -6, -4, .29], confused: [7, -2, 21, .07], suspicious: [-7, 6, -10, .34],
  content: [-2, -3, 0, .97], wink: [8, 5, 7, 0], tearful: [23, -13, 0, .14],
  wince: [-6, 10, -5, .92],
};

// Mouth drawings in the original atlas coordinates. Half width, centre
// below the corners, tilt, jaw opening. Positive curvature is a smile.
const mouths: Record<Mood, [number, number, number, number]> = {
  neutral: [18, 2, 0, 0], happy: [21, 7, -.5, 0], laughing: [21, 4, 0, 14],
  sad: [16, -6, .5, 0], worried: [15, -3, 1.7, 2.4], surprised: [8, 0, 0, 15],
  stern: [18, -2.8, 0, 0], thinking: [12, -.5, -2.1, 0], sleepy: [13, 1, 0, 0],
  smug: [17, 3.8, -3.8, 0],
  angry: [20, -4, 0, 9], excited: [21, 7, 0, 14], proud: [22, 6, -2, 0],
  bashful: [11, 2.4, 1.4, 0], confused: [11, -1, 3.4, 5], suspicious: [14, -.5, -3.1, 0],
  content: [16, 5, 0, 0], wink: [19, 6, -4, 4], tearful: [11, -5, 0, 2], wince: [19, -4, 3, 7],
};

// The sign picks a favourite side. The last two numbers are the
// expressiveness of the brows and the width of a grin.
const manner: Record<string, [number, number, number]> = {
  player: [1, 1, 1], innkeeper: [-1, 1.04, 1.06], miller: [1, 1.1, 1.09],
  fisher: [-1, .76, .9], merchant: [1, .8, .94], baker: [-1, .92, 1.08],
  smith: [1, .94, .94], librarian: [-1, .84, .86], herbalist: [-1, 1, .94],
  mayor: [1, .85, .88], tinker: [-1, .83, 1.12], captain: [1, .96, .84],
  lord_vane: [-1, 1.04, .91], orchard_keeper: [1, .88, 1.08],
  wizard_briar: [-1, 1.02, 1.04], wizard_flint: [1, .88, 1.12],
  wizard_kite: [1, 1.08, 1.15], wizard_maris: [-1, .85, .97],
  wizard_nix: [-1, .91, 1.03], wizard_orrin: [1, .7, .88],
  wizard_solenne: [-1, .77, .93],
};

// Each person keeps three sets of channels, so even an interrupted
// expression starts from the last rendered shape.
class Drawing {
  inner = 0; outer = 0; arch = 0; shut = 0; smile = 0;
  cheek = 0; squint = 0; iris = 1; blush = 0; tear = 0;
  width = 0; curve = 0; tilt = 0; open = 0; round = 0;
}
const channels = Object.keys(new Drawing()) as (keyof Drawing)[];

// Filter just the face and eye islands.
function repaint(material: THREE.MeshStandardMaterial, map: THREE.Texture, y: number, height: number) {
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.flipY = false;
  map.anisotropy = 4;
  map.repeat.set(2, 640 / height);
  map.offset.y = -y / height;
  map.needsUpdate = true;
  const mat = material.clone();
  // Three copies userData on clone, but not onBeforeCompile. Let the
  // world's material traversal attach its weather lighting to this copy.
  delete mat.userData.weather;
  mat.map = map;
  return mat;
}

function board(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d", { willReadFrequently: height <= 128 })!;
}

/** Part of the atlas as pixels. */
function crop(image: CanvasImageSource, x: number, y: number, height: number) {
  const ctx = board(256, height);
  ctx.drawImage(image, x, y, 256, height, 0, 0, 256, height);
  return new Uint32Array(ctx.getImageData(0, 0, 256, height).data.buffer);
}

// Separate only the UV island of the cheeks and chin. No extra vertices, one
// extra group. The clone retains the original geometry for the other instances.
function skinGroup(mesh: THREE.Mesh) {
  const source = mesh.geometry;
  const g = new THREE.BufferGeometry();
  for (const k in source.attributes) g.setAttribute(k, source.attributes[k]);
  const pos = source.attributes.position.clone() as THREE.BufferAttribute;
  g.setAttribute("position", pos);
  const uv = g.attributes.uv, index = source.index!;
  const face: number[] = [], head: number[] = [];
  const onFace = (i: number) => uv.getY(i) < .2 && uv.getX(i) < .5;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    const skin = onFace(a) && onFace(b) && onFace(c) && (uv.getX(a) !== uv.getX(b) || uv.getX(b) !== uv.getX(c));
    (skin ? face : head).push(a, b, c);
  }
  g.setIndex(head.concat(face));
  g.addGroup(0, head.length, 0);
  g.addGroup(head.length, face.length, 1);
  mesh.geometry = g;
  return { pos, base: source.attributes.position };
}

// UV seams can renumber vertices on a repaint. Find the two contiguous
// strips above the sockets by height and symmetry, never by a saved index.
// If a future sculpt has different topology leave its geometry alone.
function browStart(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, f: Features) {
  if (!f.count) return -1;
  const floor = f.brow / 1000 - .001;
  let run = 0;
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)), y = p.getY(i);
    run = x > .018 && x < .14 && y >= floor && y <= floor + .07 && p.getZ(i) > .12 ? run + 1 : 0;
    if (run < f.count) continue;
    const start = i + 1 - f.count;
    const half = start + f.count / 2;
    if (p.getX(half - 1) * p.getX(half) < 0) return start;
  }
  return -1;
}

const isInk = (c: number) => (c & 255) < 185 || (c >>> 8 & 255) < (c & 255) * .86;
const css = (c: number) => `rgb(${c & 255} ${c >>> 8 & 255} ${c >>> 16 & 255})`;

export class Face {
  readonly rest: Mood;
  readonly eyes: Blinker;
  readonly height: number;
  private readonly image: CanvasImageSource;
  private readonly skin: CanvasRenderingContext2D;
  private readonly skinMap: THREE.CanvasTexture;
  private readonly gaze: CanvasRenderingContext2D;
  private readonly gazeMap: THREE.CanvasTexture;
  private readonly brows;
  private readonly profile;
  private readonly start;
  private readonly ink: string;
  private readonly lip: string;
  // Reuse the same centre line and opening for the lips, tongue and teeth.
  private readonly contour = new Float64Array(25 * 3);
  private iris = 23; // its middle on the patch
  private span = 1;
  private mood?: Mood;
  private from = new Drawing();
  private now = new Drawing();
  private goal = new Drawing();
  private change = 1;
  private since = 0;
  private glance = 0;
  private flick = 0;
  private dart = 0;
  private irisSize = -1;
  private vowel = -1;
  private x = 0;
  private y = 0;

  static on(root: THREE.Object3D, id: string) {
    if (!faces[id] || typeof document === "undefined") return null;
    const head = root.getObjectByName("head");
    const mesh = head?.getObjectByName("head_1") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    const eye = head?.getObjectByName("head_2") as typeof mesh;
    if (!mesh?.material.map || eye?.material.name !== "eye_dark") return null;
    return new Face(id, mesh, eye);
  }

  private constructor(private id: string, mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>, eye: typeof mesh) {
    const f = this.profile = faces[id];
    this.rest = f.rest;
    this.glance = 1 + (f.brow % 29) * .085;
    const image = mesh.material.map!.image as CanvasImageSource;
    this.image = image;
    // Twice the size of the island, so that the lips stay sharp up close.
    this.skin = board(512, 256);
    this.skin.lineCap = this.skin.lineJoin = "round";
    this.skin.drawImage(image, 0, 0, 256, 128, 0, 0, 512, 256);
    this.skinMap = new THREE.CanvasTexture(this.skin.canvas);
    const skin = repaint(mesh.material, this.skinMap, 0, 128);
    this.gaze = board(256, 40);
    this.gazeMap = new THREE.CanvasTexture(this.gaze.canvas);
    const eyeball = crop(image, 108, 600, 32);
    let from = 46, to = 0;
    for (let i = 16 * 256; i < 16 * 256 + 46; i++) {
      if ((eyeball[i] & 255) > 200) continue;
      from = Math.min(from, i & 255);
      to = Math.max(to, i & 255);
    }
    this.iris = (from + to + 1) / 2;
    this.brows = skinGroup(mesh);
    this.start = browStart(this.brows.base, f);
    (mesh as THREE.Mesh).material = [mesh.material, skin];
    eye.material = repaint(eye.material, this.gazeMap, 600, 40);
    this.eyes = Blinker.on(eye)!;
    this.height = this.eyes.describe()[0].pivot;
    const src = crop(image, 0, 0, 128);
    // Pick up each artist's line colour, width and lower lip accent.
    let left = 255, right = 0, ink = 0xffffffff, lip = 0xffffffff;
    for (let y = f.lip - 5; y <= f.lip + 4; y++) {
      for (let x = 96; x < 155; x++) {
        const c = src[y * 256 + x];
        if (!isInk(c)) continue;
        if ((c & 255) < (ink & 255)) ink = c;
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
    this.span = THREE.MathUtils.clamp((right - left) / 39, .8, 1.16);
    for (let y = f.lip + 5; y <= f.lip + 9; y++) {
      const c = src[y * 256 + 128];
      if ((c & 255) < (lip & 255) && (c >>> 8 & 255) < 215) lip = c;
    }
    this.ink = css(ink);
    this.lip = lip === 0xffffffff ? this.ink : css(lip);
    this.update(0, f.rest);
  }

  private aim(mood: Mood) {
    const s = shapes[mood], m = mouths[mood], a = this.goal;
    const [side, lift, grin] = manner[this.id];
    a.inner = s[0] * lift;
    a.outer = s[1] * lift;
    a.arch = s[2] * side * lift;
    a.shut = s[3];
    a.smile = mood === "laughing" ? .94 : mood === "content" ? .85 : 0;
    a.cheek = mood === "happy" || mood === "proud" || mood === "wink" ? .68 * grin : 0;
    a.squint = side * (mood === "wink" ? 1 : mood === "suspicious" ? .5 : mood === "confused" ? -.39 : 0);
    a.iris = mood === "surprised" || mood === "worried" || mood === "angry" ? .77 :
      mood === "excited" || mood === "tearful" ? 1.14 : 1;
    a.blush = mood === "bashful" ? .66 : mood === "angry" ? .28 : mood === "excited" ? .22 : 0;
    a.tear = mood === "tearful" ? 1 : 0;
    a.width = m[0] * (m[1] > 2 ? grin : 1);
    a.curve = m[1] * (m[1] > 2 ? grin : 1);
    a.tilt = m[2] * side;
    a.open = m[3];
    a.round = Number(mood === "surprised" || mood === "confused");
    // Myriam rests on a soft, even smile, with her lids a little low.
    if (mood === "neutral" && this.id === "merchant") {
      a.curve = 4.6;
      a.shut = shapes.smug[3];
    }
    // A conspiratorial smile from Myriam and Chuck, a quieter one from Rook.
    if (mood === "wink" || mood === "proud") {
      if (this.id === "lord_vane" || this.id === "merchant") a.arch += 7 * side;
      if (this.id === "captain") a.open = 0;
      if (this.id === "tinker" || this.id === "innkeeper") a.open += 3;
    }
    if (mood === "angry" && (this.id === "smith" || this.id === "captain")) a.shut = .37;
    if (mood === "bashful" && (this.id === "baker" || this.id === "miller")) a.smile = .88;
  }

  update(dt: number, mood: Mood, yaw = 0, pitch = 0, vowel = 0, shut = 0, joy = 0) {
    const a = this.now;
    if (this.mood !== mood) {
      Object.assign(this.from, a);
      this.aim(mood);
      this.change = 0;
      this.since = 0;
      this.mood = mood;
    }
    this.since += dt;
    // Hold the wink for a beat, then let both eyes join the conversation.
    if (mood === "wink" && this.since > .52 && this.goal.squint) {
      Object.assign(this.from, a);
      this.goal.squint = 0;
      this.change = 0;
    }
    const changing = this.change < 1;
    if (changing) {
      this.change = dt ? Math.min(1, this.change + dt / .26) : 1;
      const t = this.change;
      const k = 1 - (1 - t) ** 2 * (1 - 1.95 * t);
      for (const c of channels) a[c] = this.from[c] + (this.goal[c] - this.from[c]) * k;
    }
    // Brief saccades and a little eyebrow movement between larger glances.
    const idle = mood === this.rest && !vowel && Math.abs(yaw) < .28 && Math.abs(pitch) < .25;
    this.glance -= dt;
    if (this.glance < 0) {
      this.dart = (this.dart > 0 ? -1 : 1) * (2 + Math.abs(Math.sin(this.since * 4)) * 2);
      this.glance = 2.6 + Math.sin(this.since * 2.2 + this.profile.brow);
      this.flick = idle ? .37 : 0;
    }
    const twitch = this.flick > 0;
    this.flick = Math.max(0, this.flick - dt);
    const dart = idle && this.flick > .14 ? this.dart : 0;
    const x = Math.round(THREE.MathUtils.clamp(yaw * 12 + dart, -9, 9));
    const y = Math.round(THREE.MathUtils.clamp(pitch * 18, -6, 6));
    const size = Math.round(a.iris * 50) / 50;
    if (x !== this.x || y !== this.y || size !== this.irisSize) {
      this.x = x;
      this.y = y;
      this.irisSize = size;
      this.look(x, y, size);
    }
    if (changing || twitch) this.arch(idle ? Math.sin(this.flick * 8.49) * 5 : 0);
    if (changing || this.vowel !== vowel) {
      this.paint(vowel);
      this.vowel = vowel;
    }
    this.eyes.update(dt, Math.min(1, Math.max(shut, a.shut)), Math.min(1, Math.max(joy, a.smile)),
      THREE.MathUtils.clamp(a.squint, -1, 1), Math.max(0, a.cheek));
  }

  private look(dx: number, dy: number, size: number) {
    const { gaze: ctx, image } = this;
    ctx.drawImage(image, 0, 600, 256, 40, 0, 0, 256, 40);
    // The atlas keeps the lids and the iris apart. The iris moves beneath the lids, which stay still.
    for (let side = 0; side < 2; side++) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(side ? 202 : 8, 0, 46, 32);
      ctx.clip();
      ctx.save();
      if (side) ctx.transform(-1, 0, 0, 1, 256, 0);
      ctx.drawImage(image, 58, 600, 46, 32, 8, 0, 46, 32);
      ctx.restore();
      ctx.globalCompositeOperation = "multiply";
      const x = (side ? 202 + 46 - this.iris : 8 + this.iris) + dx;
      ctx.drawImage(image, 108 + this.iris - 20, 600, 40, 32, x - 20 * size, 16 + dy - 16 * size, 40 * size, 32 * size);
      ctx.restore();
    }
    this.gazeMap.needsUpdate = true;
  }

  private arch(twitch: number) {
    if (this.start < 0) return;
    const { pos, base } = this.brows, a = this.now;
    for (let i = this.start; i < this.start + this.profile.count; i++) {
      const x = base.getX(i);
      const lift = THREE.MathUtils.lerp(a.inner, a.outer, THREE.MathUtils.clamp((Math.abs(x) - .025) / .08, 0, 1)) +
        (x > 0 ? a.arch + twitch : -a.arch * .55);
      pos.setXYZ(i, x, base.getY(i) + lift * .001, base.getZ(i) + Math.abs(lift) * .00014);
    }
    pos.needsUpdate = true;
  }

  private paint(vowel: number) {
    const { lip } = this.profile;
    const ctx = this.skin;
    ctx.drawImage(this.image, 0, 0, 256, 128, 0, 0, 512, 256);
    const cx = 128 + (this.id === "captain" ? -6 : 0);
    // The atlas keeps a strip of this face without its lips.
    this.skin.drawImage(this.image, 256 + cx - 30, 602, 60, 34, cx * 2 - 60, lip * 2 - 24, 120, 68);
    const whiskers = this.id === "mayor" || this.id === "lord_vane";
    const y = (lip - (whiskers ? 30 : this.id === "innkeeper" ? 23 : 20)) * 2;
    if (this.now.blush > .01) {
      ctx.globalAlpha = this.now.blush * .14;
      ctx.fillStyle = "#ff555b";
      for (let side = -1; side <= 1; side += 2) {
        for (let k = 0; k < 8; k++) {
          ctx.beginPath();
          ctx.ellipse(256 + side * 95, y, 41 - k * 3.6, 20 - k * 1.8, side * -.18, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    if (this.now.tear > .01) {
      const x = 256 + manner[this.id][0] * 89;
      ctx.globalAlpha = Math.min(1, this.now.tear);
      ctx.fillStyle = "#bcefff";
      ctx.beginPath();
      ctx.moveTo(x, y - 15);
      ctx.bezierCurveTo(x - 6, y - 3, x - 21, y + 11, x, y + 14);
      ctx.bezierCurveTo(x + 19, y + 10, x + 4, y - 3, x, y - 15);
      ctx.fill();
      ctx.fillStyle = "#f5ffff";
      ctx.beginPath();
      ctx.arc(x - 3, y + 4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    this.drawMouth(vowel, cx);
    this.skinMap.needsUpdate = true;
  }

  /** Draw a bowed lip with round ends and an elliptical opening.
   * Use the same thin stroke as the resting drawing. The corners keep
   * their expression as the jaw moves, including during speech. */
  private drawMouth(vowel: number, cx: number) {
    const form = this.now;
    const whiskers = this.id === "innkeeper" || this.id === "lord_vane" || this.id === "mayor";
    const scale = whiskers ? .72 : this.id === "librarian" ? .8 : 1;
    const width = (vowel === 3 ? 8 : vowel === 2 ? 17 : vowel ? 13 : form.width) * this.span;
    const opening = (vowel === 3 ? 10 : vowel === 2 ? 11 : vowel ? 5 : Math.max(0, form.open)) * scale;
    const curve = form.curve * (vowel === 3 ? .18 : vowel ? .64 : 1) * scale;
    const centre = Math.min(122 - opening * .55, this.profile.lip + (this.id === "innkeeper" ? 1 : 0));
    const round = vowel === 3 ? 1 : form.round;
    const ctx = this.skin;
    for (let i = 0; i <= 24; i++) {
      const u = i / 12 - 1, shape = 1 - u * u;
      this.contour[3 * i] = cx + u * width;
      this.contour[3 * i + 1] = centre + curve * (.45 - u * u) + form.tilt * u;
      this.contour[3 * i + 2] = opening * THREE.MathUtils.lerp(shape, Math.sqrt(shape), round);
    }
    ctx.strokeStyle = ctx.fillStyle = this.ink;
    ctx.lineWidth = 4.8;
    if (this.id === "merchant") this.fullLips(cx, width, opening);
    if (!opening) {
      this.trace(.38);
      if (this.id === "merchant") ctx.lineWidth = 2.6;
      ctx.stroke();
      if (this.lip !== this.ink && centre < 118 && this.id !== "merchant") {
        this.trace(.38, 6, false, 9);
        ctx.strokeStyle = this.lip;
        ctx.lineWidth = 3.4;
        ctx.stroke();
      }
      return;
    }
    this.trace(0);
    this.trace(1, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.clip();
    if (opening >= 7) {
      this.trace(1, -3.4); // tongue
      this.trace(1, 0, true);
      ctx.fillStyle = this.lip;
      ctx.fill();
      if (round < .5) {
        this.trace(0, .6); // upper teeth
        this.trace(0, 3.8, true);
        ctx.fillStyle = "#fffaf2";
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /** A bow over the top edge and a fuller curve under the bottom one, both closing at the corners. */
  private fullLips(cx: number, width: number, opening: number) {
    const ctx = this.skin, line = this.contour;
    for (const lower of [false, true]) {
      ctx.beginPath();
      for (let j = 0; j < 50; j++) {
        const i = j < 25 ? j : 49 - j;
        const u = i / 12 - 1, body = 1 - u * u;
        const edge = line[i * 3 + 1] + line[i * 3 + 2] * ((lower ? 1 : 0) - .38);
        const out = j < 25 ? 0 : lower ? 4.3 * body ** .8 : -3.3 * body ** .7 + 1.2 * Math.exp(-u * u * 30);
        ctx.lineTo(2 * (cx + u * (width + .8)), 2 * Math.min(125, edge + out));
      }
      ctx.closePath();
      ctx.fillStyle = lower ? "#dca4cc" : "#c48cbe";
      ctx.fill();
    }
    if (!opening) {
      ctx.fillStyle = "#ffffff38";
      ctx.beginPath();
      ctx.ellipse(2 * cx, 2 * (line[37] + 3.1), width * .5, 1.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = this.ink;
  }

  /** Follow the top edge outward, then the bottom edge back to the start. */
  private trace(depth: number, inset = 0, reverse = false, trim = 0) {
    const line = this.contour;
    if (!reverse) this.skin.beginPath();
    for (let i = trim; i <= 24 - trim; i++) {
      const j = (reverse ? 24 - i : i) * 3;
      const u = i / 12 - 1;
      const y = line[j + 1] + line[j + 2] * (depth - .38) + inset * (1 - u * u);
      this.skin.lineTo(line[j] * 2, Math.min(123, y) * 2);
    }
  }
}
