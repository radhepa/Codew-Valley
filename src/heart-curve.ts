// The friendship curve, on its own so the save reader and Node tests can use it.
export const MAX_HEARTS = 10;
/** Saves written before this curve used a flat 100 points a heart. */
export const CURVE = 2;

/** Points the nth heart costs: 120 for the first, 20 more for each one after. */
export const heartCost = (n: number) => 100 + 20 * n;
/** Points needed in all for n hearts. */
export const heartTotal = (n: number) => 110 * n + 10 * n * n;

/** Hearts these points fill. */
export function heartsFilled(points: number) {
  let n = 0;
  while (n < MAX_HEARTS && points >= heartTotal(n + 1)) n++;
  return n;
}

/** Points from the old flat scale, at the same heart and the same way along to the next. */
export function rescale(points: number) {
  const n = Math.min(MAX_HEARTS, Math.floor(points / 100));
  return n === MAX_HEARTS ? heartTotal(n) : heartTotal(n) + Math.floor((points % 100) / 100 * heartCost(n + 1));
}
