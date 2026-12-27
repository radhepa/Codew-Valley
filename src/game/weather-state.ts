/** One real-time day, in seconds. */
export const DAY_S = 24 * 60;

/** Real-time share of the day → time of day (0 midnight, 0.5 noon). Day gets most of it. */
export const DAY_SEGMENTS: [number, number, number, number][] = [
  [0, 0.7, 0.27, 0.75], // morning to early evening: about 17 minutes
  [0.7, 0.8, 0.75, 0.84], // golden hour and sunset
  [0.8, 0.92, 0.84, 1.2], // a short blue night
  [0.92, 1, 1.2, 1.27], // dawn
];

// The weather right now, shared between the visuals (weather.ts writes it
// every frame) and the sound (audio reads it for rain and wind loops).
// All values are 0 to 1.
export const weatherState = {
  /** How hard it is raining. */
  rain: 0,
  /** Water left on the ground, including after a shower. */
  wet: 0,
  /** Wind strength: grass, trees, cloth and the wind sound follow it. */
  wind: 0.3,
  /** Thunder flash this frame (sound can play a rumble when it goes above 0). */
  thunder: 0,
  /** 0 at midnight, 0.5 at noon, if a day cycle exists. */
  timeOfDay: 0.4,
};
