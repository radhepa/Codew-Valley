import * as THREE from "three";
import type { Animator } from "./anim.ts";
import type { Mood } from "./face.ts";

/** A short push toward a nearby speaker. The walking camera keeps tracking
 * underneath, including the player's own zoom. Test the path once per shot. */
export class TalkCamera {
  private actor?: Animator;
  private subject?: THREE.Object3D;
  private start = new THREE.Vector3();
  private initialLook = new THREE.Vector3();
  private end = new THREE.Vector3();
  private aim = new THREE.Vector3();
  private target = new THREE.Vector3();
  private amount = 1;
  private open = false;

  line(id: string, mood: Mood, seconds: number, player: THREE.Object3D, pip: THREE.Object3D,
    cast: Map<string, Animator>, camera: THREE.PerspectiveCamera,
    sites: Map<string, { root: THREE.Object3D }>, trees: { obj: THREE.Object3D; bounds: THREE.Box3 }[], room?: THREE.Object3D) {
    this.actor?.speak(null);
    this.actor = undefined;
    if (!id) {
      if (this.open) {
        this.start.copy(camera.position);
        this.initialLook.copy(this.target);
        this.open = false;
        this.amount = 0;
      }
      return;
    }
    const shoulder = id === "pip" && !pip.visible;
    let subject = id === "pip" ? shoulder ? player : pip : undefined;
    for (const [key, a] of cast) {
      if (key.startsWith("dev:") || a.id !== id) continue;
      subject = a.root;
      this.actor = a;
      break;
    }
    // Off-screen lines keep the current shot. No cross-village flights.
    if (!subject?.visible || subject.parent !== player.parent || subject.position.distanceToSquared(player.position) > 25) return;
    this.actor?.speak(mood, seconds);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (this.subject === subject && this.open) return;
    const focus = subject.position.clone();
    if (shoulder) focus.add(new THREE.Vector3(.135,1.35,.04).applyQuaternion(player.quaternion));
    else focus.y += this.actor?.face?.height ?? .71;
    const dx = player.position.x - focus.x, dz = player.position.z - focus.z;
    const azimuth = shoulder ? player.rotation.y : Math.atan2(dx, dz);
    const ray = new THREE.Raycaster();
    const buildings: THREE.Object3D[] = [];
    for (const root of room ? [room] : Array.from(sites.values(), s => s.root)) {
      if (root.position.distanceToSquared(focus) < 26 ** 2) root.traverseVisible(o => {
        if ((o as THREE.Mesh).isMesh) buildings.push(o);
      });
    }
    const hit = new THREE.Vector3();
    const clear = (from: THREE.Vector3, to: THREE.Vector3) => {
      ray.ray.origin.copy(from);
      ray.far = ray.ray.direction.subVectors(to, from).length();
      ray.ray.direction.normalize();
      if (!room) for (const tree of trees) {
        if (tree.obj.visible && (tree.bounds.containsPoint(from) ||
          (ray.ray.intersectBox(tree.bounds, hit) && from.distanceTo(hit) < ray.far))) return false;
      }
      return !ray.intersectObjects(buildings, false).length;
    };
    const eye = new THREE.Vector3();
    const chest = focus.clone();
    chest.y -= .38;
    // Look just over either shoulder, favouring the side closest to the
    // walking view. A shorter shot is useful in a doorway.
    const side = Math.sin(azimuth) > 0 ? -1 : 1;
    const narrow = camera.aspect < .82;
    for (const dist of [narrow ? 2.44 : 2.16, 1.63, 1.43]) {
      for (const angle of shoulder ? [.26, 0, -.26, .64, -.55] : [.56, -.56, .82, -.82, .34, -.34, 1.04, -1.04]) {
        const yaw = azimuth + side * angle;
        const x = Math.sin(yaw), z = Math.cos(yaw);
        eye.set(x * dist, room ? .48 : this.actor ? .2 : .32, z * dist).add(focus);
        // At very short range a shoulder can cover the speaker even
        // when the camera itself is a comfortable distance away.
        const along = x * dx + z * dz;
        if (!shoulder && along > 0 && along < dist && Math.abs(z * dx - x * dz) < .42) continue;
        if (Math.hypot(eye.x - player.position.x, eye.z - player.position.z) < .55) continue;
        if (!clear(eye, focus) || !clear(camera.position, eye)) continue;
        // A lamp on a counter can clear the face and still fill half the shot.
        if (room && !clear(eye, chest)) continue;
        // Start from the last rendered frame, including an interrupted
        // pullback or a previous speaker in the same exchange.
        this.start.copy(camera.position);
        if (this.open || this.amount < 1) this.initialLook.copy(this.target);
        else this.initialLook.copy(camera.userData.look ?? focus);
        this.target.copy(this.initialLook);
        this.amount = 0;
        this.end.copy(eye);
        this.aim.copy(focus);
        // Keep room below the mouth for a nod, even on a short doorway shot.
        this.aim.y -= this.actor ? .3 : dist * (narrow ? .139 : .102);
        this.subject = subject;
        this.open = true;
        return;
      }
    }
  }

  apply(dt: number, camera: THREE.PerspectiveCamera, look: THREE.Vector3) {
    if (!this.open && this.amount === 1) return;
    this.amount = Math.min(1, this.amount + dt * (this.open ? .94 : 1.18));
    const k = THREE.MathUtils.smootherstep(this.amount, 0, 1);
    if (this.open) camera.position.lerpVectors(this.start, this.end, k);
    else camera.position.lerp(this.start, 1 - k);
    camera.lookAt(this.target.lerpVectors(this.initialLook, this.open ? this.aim : look, k));
  }
}
