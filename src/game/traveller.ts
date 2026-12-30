import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Blinker } from "./blink.ts";
import type { Mood } from "./face.ts";

const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { smoothstep } = T.MathUtils;
const { sin, cos } = Math;

// Pip's original centreline in model space (art/scripts/pip.py). The GLB
// carries painted scales, gold bands and a leaf on the tip. Transport these
// cross sections onto the scarf without stretching a standing pose sideways.
const spine = [
  [0,-25,460],[-11,-3,422],[-29,16,376],[-47,26,325],[-45,18,280],[-21,-8,239],
  [9,-31,201],[18,-57,156],[1,-83,119],[-44,-97,91],[-115,-81,68],[-162,-19,61],
  [-148,68,59],[-75,120,56],[22,131,53],[109,108,50],[155,53,48],[158,-22,45],
  [121,-104,43],[123,-165,42],[177,-186,63],[235,-161,107],[258,-118,171],
  [249,-92,221],[222,-85,256],
].map(([x,y,z]) => vec(x,z,-y).multiplyScalar(.001));

// Relative to the chest bone. The pale scales face out under the chin.
// The last bend rises behind the opposite shoulder, clear of the tool hand.
const perch = [
  [322,332,90],[317,272,77],[301,230,79],[259,207,106],[211,183,143],
  [152,153,177],[82,136,200],[5,129,209],[-71,134,198],[-138,149,171],
  [-196,178,123],[-224,205,48],[-224,212,-38],[-192,196,-124],
  [-128,168,-181],[-46,144,-206],[43,125,-216],[128,111,-201],
  [191,83,-172],[210,26,-159],[200,-33,-174],[156,-72,-205],
  [111,-73,-231],[87,-45,-245],[94,-6,-248],
].map(([x,y,z]) => vec(x,y,z).multiplyScalar(.001));

function frames(points: T.Vector3[]) {
  const curve = new T.CatmullRomCurve3(points, false, "catmullrom", .5);
  const rows = curve.getPoints(192);
  let up = vec(0,0,1);
  return rows.map((p,i) => {
    const tangent = rows[Math.min(192,i+1)].clone().sub(rows[Math.max(0,i-1)]).normalize();
    const across = tangent.clone().cross(up).normalize();
    up = across.clone().cross(tangent);
    return { p, across, up, tangent };
  });
}

function wrap(source: T.Object3D) {
  const from = frames(spine), to = frames(perch);
  const pieces: T.BufferGeometry[] = [];
  const point = new T.Vector3(), offset = new T.Vector3(), normal = new T.Vector3();
  let paint: T.Material | T.Material[] | undefined;
  for (let k = 0; k < 8; ++k) {
    const seg = source.getObjectByName("seg_0" + (k+1)) as T.Mesh | undefined;
    if (!seg?.isMesh || !seg.geometry.attributes.skinIndex) return;
    paint = seg.material;
    const g = seg.geometry.clone();
    const { position, normal: normals, skinIndex, skinWeight } = g.attributes;
    for (let i = 0; i < position.count; ++i) {
      point.fromBufferAttribute(position, i);
      let best = Infinity, row = k*24;
      // Each strip owns 24 rings. Searching the whole coil here would
      // accidentally join parts that touch on the resting model.
      for (let j = k*24; j <= (k+1)*24; ++j) {
        const d = from[j].p.distanceToSquared(point);
        if (d < best) { best = d; row = j; }
      }
      const a = from[row], b = to[row];
      const rotate = (v: T.Vector3) => {
        const u = v.dot(a.up), w = v.dot(a.across), l = v.dot(a.tangent);
        return v.copy(b.up).multiplyScalar(u).addScaledVector(b.across, w).addScaledVector(b.tangent, l);
      };
      rotate(offset.copy(point).sub(a.p)).multiplyScalar(.89).add(b.p);
      position.setXYZ(i, offset.x, offset.y, offset.z);
      rotate(normal.fromBufferAttribute(normals,i)).normalize();
      normals.setXYZ(i, normal.x, normal.y, normal.z);
      const head = 1 - smoothstep(row, 1, 30);
      const tail = smoothstep(row, 140, 181);
      skinIndex.setXYZW(i, 0, 1, 2, 0);
      skinWeight.setXYZW(i, 1-head-tail, head, tail, 0);
    }
    pieces.push(g);
  }
  const geometry = mergeGeometries(pieces);
  for (const g of pieces) g.dispose();
  if (!geometry) return;
  const mesh = new T.SkinnedMesh(geometry, paint);
  const fixed = new T.Bone(), head = new T.Bone(), tail = new T.Bone();
  head.position.copy(perch[0]);
  tail.position.copy(perch[18]);
  fixed.add(head,tail);
  mesh.add(fixed);
  mesh.name = "Pip • travelling coil";
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.updateMatrixWorld();
  mesh.bind(new T.Skeleton([fixed,head,tail]));
  return { mesh, head, tail };
}

/** A second bind pose of the same character, carried by the player's chest
 * through walking, fishing, combat and room transitions. No idle NPC copy. */
export class Traveller {
  readonly root = new T.Group();
  private face = new T.Group();
  private head: T.Object3D;
  private tail: T.Object3D;
  private eyes: Blinker | null;
  private lifting = 1;
  private pace = 0;
  private talking = false;
  private attention = 0;
  private mood: Mood = "neutral";
  private glance = 0;
  private charms = new T.Group();
  private jewels?: T.InstancedMesh;
  private pattern = "";

  constructor(player: T.Object3D, pip: T.Object3D) {
    const chest = player.getObjectByName("chest");
    this.root.name = "Pip • companion";
    (chest ?? player).add(this.root);
    if (!chest) this.root.position.y = .95;
    const coat = wrap(pip);
    if (coat) {
      this.root.add(coat.mesh);
      this.head = coat.head;
      this.tail = coat.tail;
    } else {
      this.head = new T.Group();
      this.tail = new T.Group();
      this.root.add(this.head, this.tail);
      const backup = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(perch),56,.046,8), new T.MeshStandardMaterial({ color:0x249768 }));
      this.root.add(backup);
    }
    const original = pip.getObjectByName("pip_head");
    original?.traverse(o => {
      if (!(o instanceof T.Mesh)) return;
      // The original skinned meshes are already expressed in rest space.
      const part = new T.Mesh(o.geometry, o.material);
      part.position.set(0,-.451,-.025);
      part.castShadow = part.receiveShadow = true;
      this.face.add(part);
    });
    if (!this.face.children.length) {
      const backup = new T.Mesh(new T.DodecahedronGeometry(.138),new T.MeshStandardMaterial({ color:0x219d75 }));
      this.face.add(backup);
    }
    this.face.scale.setScalar(.83);
    this.head.add(this.face);
    this.eyes = Blinker.on(this.face);
    this.root.add(this.charms);
    this.root.visible = false;
  }

  /** Each walk earns one enamel pendant. The order on the scarf always
   * matches the page in the map, even if you reach the hill first. */
  keepsakes(colors: (number | null)[]) {
    const key = colors.join(",");
    if (key === this.pattern) return;
    this.pattern = key;
    this.charms.visible = colors.some(c => c !== null);
    if (!this.charms.visible) return;
    this.jewels ??= new T.InstancedMesh(new T.OctahedronGeometry(1),
      new T.MeshStandardMaterial({ roughness:.49, metalness:.14 }),colors.length * 6);
    if (!this.jewels.parent) {
      this.jewels.frustumCulled = false;
      this.charms.add(this.jewels);
    }
    const m = this.jewels;
    m.count = 0;
    const pose = new T.Object3D();
    function bead(color: number,x:number,y:number,z:number,size:number,turn:number,tall=1.3) {
      pose.position.set(x,y,z);
      pose.rotation.set(0,turn,0);
      pose.scale.set(size,size * tall,size * .69);
      pose.updateMatrix();
      m.setMatrixAt(m.count,pose.matrix);
      m.setColorAt(m.count++,new T.Color(color));
    }
    colors.forEach((color,i) => {
      if (color === null) return;
      const t = i - (colors.length-1)/2;
      const x = -.048*t, y = .046 + t*t*.002, z = .231 - t*t*.003;
      bead(0xda8d33,x,y+.035,z-.004,.011,x*4,2.9);
      bead(0xffc04a,x,y,z,.024,x*4);
      bead(color,x+x*.045,y,z+.009,.017,x*4);
      // A second small clasp catches the light on the traveller's back.
      bead(0xfdc44a,-x,.121+t*.013,-.258+t*t*.004,.022,x*4);
      bead(color,-x-x*.05,.121+t*.013,-.268+t*t*.004,.015,x*4);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  arrive(animated: boolean) {
    this.root.visible = true;
    this.lifting = animated ? 0 : 1;
    this.update(0,0,0);
  }

  speak(active: boolean, mood: Mood) {
    if (active && !this.talking) this.eyes?.blink();
    this.talking = active;
    this.mood = mood;
  }

  lookBack() { this.glance = 2.6; }

  update(time: number, dt: number, speed: number) {
    if (!this.root.visible) return;
    this.lifting = Math.min(1, this.lifting + dt * .78);
    const lifted = smoothstep(this.lifting,0,1);
    this.root.scale.setScalar(.03 + .97 * smoothstep(lifted, 0, .72));
    this.root.position.y = (this.root.parent?.name === "chest" ? 0 : .95) - .55 * (1-lifted);
    this.root.rotation.y = (1-lifted) * -2.48;
    this.attention += (Number(this.talking)-this.attention) * (1-Math.exp(-7*dt));
    this.pace += (Math.min(1,speed/5)-this.pace) * (1-Math.exp(-5*dt));
    this.glance = Math.max(0,this.glance-dt);
    const turn = this.talking ? 0 : Math.max(smoothstep(this.glance,0,.6)*smoothstep(2.6-this.glance,0,.5),
      smoothstep(cos(.56*time),.78,.99));
    const a = this.attention, p = this.pace;
    const breath = sin(2.48*time);
    this.head.position.copy(perch[0]);
    this.head.position.x += .012 * sin(1.78*time) + .024*turn;
    this.head.position.y += .012 * breath + .015*a + .009*p*sin(13*time) + .043*(1-lifted);
    this.head.position.z -= .066*turn;
    this.face.rotation.set(-.13 - .21*turn + .045*breath + .09*a*sin(7.25*time),
      .19 + .22*sin(1.42*time) - .74*a + 1.78*turn, .088*sin(1.94*time) + .15*a, "YXZ");
    this.tail.rotation.x = sin(3.25*time-.5) * (.16 + p*.17);
    this.tail.rotation.z = sin(2.6*time-.8) * .22 + p * .28;
    if (this.charms.visible) this.charms.rotation.z = p * .035 * sin(10*time);
    const smile = this.mood === "happy" || this.mood === "excited" || this.mood === "laughing";
    this.eyes?.update(dt, 0, smile ? a * smoothstep(sin(time*2.85),.7,1) : 0);
  }
}
