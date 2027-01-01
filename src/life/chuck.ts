import { Vector3 } from "three";
import type { World } from "../game/world.ts";
import { store } from "../state.ts";

/** Lord Chuck has no building. He nails up his writ on market day, then stays by the square to see it obeyed. */
export const CHUCK_AT = new Vector3(3.6, 0, 16.6);
export const chuckHere = () => store.data.opened.includes("bakery");

export function installChuck(world: World, talk: () => void) {
  let here = false;
  const arrive = (unseen = false) => {
    if (here || !chuckHere()) return;
    here = true;
    if (unseen) return stand();
    // Nobody should see him appear.
    const stop = world.onFrame(() => {
      if (world.sees(CHUCK_AT)) return;
      stop();
      stand();
    });
  };
  const stand = () => {
    void world.stand("lord_vane", "lord_vane", CHUCK_AT, -2.6).then(obj => {
      if (obj) world.addSpot({ id: "chuck", pos: CHUCK_AT, obj, radius: .5, label: () => "Talk to Chuck", use: talk });
    });
  };
  store.on(() => arrive());
  arrive(true);
}
