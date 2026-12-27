import type { weatherState } from "./weather-state.ts";

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 1 in daylight, 0 at night, easing through dawn and dusk. */
export function daylight(tod: number) {
  return smoothstep(.2, .3, tod) * (1 - smoothstep(.7, .8, tod));
}

/** The clocktower's boarded lean-to ends where the flagstones start. */
export function roomFloor(id: string, x: number) {
  return id === "tavern" || id === "dock" || id === "library" || id === "guildhall" ||
    (id === "clocktower" && x < -1.6) ? "wood" : "stone";
}

/** Targets for the existing beds. Position and weather keep changing under the roof. */
export function natureLevels(w: typeof weatherState, inside: boolean, eaves: number, pondNear: number, warmth: number) {
  const day = daylight(w.timeOfDay);
  const rain = Math.min(1, Math.max(0, w.rain));
  const wind = Math.min(1, Math.max(0, w.wind));
  const downpour = smoothstep(.32, .96, rain);
  const shower = Math.pow(rain, .61);
  const runoff = .12 * w.wet * w.wet;
  return {
    birds: day * (1 - shower * .95) * (inside ? .11 : .55),
    crickets: (1 - day) * (1 - shower * .87) * (inside ? .1 : .5),
    pond: inside ? 0 : (.04 + pondNear * pondNear * .55) * (1 - rain * .4),
    hearth: warmth * .64 * (inside ? 1 : 1 - rain * .25),
    leaves: shower * (.86 - .26 * downpour) * (inside ? .1 : 1 - .39 * eaves),
    rain: downpour * .69 * (inside ? .23 : 1 - .22 * eaves),
    roof: (inside ? .63 : eaves) * (.9 * shower + runoff),
    wind: (.04 + wind * wind * .49 + downpour * .12) * (inside ? .12 : 1 - .25 * eaves),
  };
}
