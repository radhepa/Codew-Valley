// Keys are home building ids, the same keys used by World and the chapter list.
// The last two columns are errands: alternate suppliers and friends each day.
const routines: Record<string, [start: number, breakAt: number, first: string, second: string]> = {
  tavern:      [6, 10, "bakery", "mill"],
  mill:        [5.5, 11, "bakery", "dock"],
  dock:        [5.25, 12, "library", "market"],
  market:      [7, 10.5, "bakery", "clocktower"],
  bakery:      [5, 9, "mill", "tavern"],
  forge:       [6.5, 13, "clocktower", "guildhall"],
  library:     [8, 11.5, "observatory", "apothecary"],
  apothecary:  [6.25, 10, "library", "market"],
  townhall:    [7.5, 12, "market", "guildhall"],
  clocktower:  [7, 11, "forge", "townhall"],
  guildhall:   [6, 9.5, "library", "forge"],
  observatory: [8, 12, "townhall", "library"], // Chuck in showcase
};

export interface Stop {
  place: string;
  /** Outdoor positions are numbered within each landmark. Indoor names match the GLB. */
  spot: string;
  inside: boolean;
}

// The inn seats the whole village for supper. Every other room guarantees four.
export const guestSpots = Array.from({ length: 10 }, (_,i) => "spot_guest_" + String(i+1).padStart(2,"0"));
export const capacity = (place: string) => place === "tavern" ? 10 : 4;

/** Pure, including the seating order. A caller may supply arrivals in any order. */
export function schedule(time: number, day: number, rain: boolean, finished: ReadonlySet<string>, arrived: ReadonlySet<string>) {
  const plan = new Map<string, Stop>();
  const booked = new Set<string>();
  const hour = time * 24;
  const order = Object.keys(routines);
  const ids = order.filter(id => arrived.has(id));
  // Seat lodgers first, even when the evening crowd is already at the inn.
  ids.sort((a, b) => Number(finished.has(a)) - Number(finished.has(b)));
  for (const id of ids) {
    const [rise, lunch, a, b] = routines[id];
    const index = order.indexOf(id);
    const shift = ((index * 7 + day * 3) % 9) / 12;
    const h = hour - shift;
    const home = finished.has(id) ? id : "tavern";
    const night = hour < rise || h >= 21;
    const book = (place: string, spot: string, inside: boolean) => {
      const key = place + "/" + spot;
      if (booked.has(key)) return false;
      booked.add(key);
      plan.set(id, { place, spot, inside });
      return true;
    };
    const visit = (place: string, seat = 0) => {
      if (!finished.has(place)) return false;
      const n = capacity(place);
      for (let i = 0; i < n; i++) if (book(place, guestSpots[(seat + i) % n], true)) return true;
      return false;
    };
    const work = () => id === home ? book(id, "spot_host", true) : visit(home);
    const outside = (place: string) => {
      if (rain) return false;
      if (place === id) return book(id, "yard", false);
      if (place === "square" && !finished.has("market")) return false;
      return [0, 1, 2].some(i => book(place, String(i), false));
    };
    const stroll = () => index % 2 ? outside("pond") || outside("lane") : outside("lane") || outside("pond");
    const errand = () => [a, b][(day + index) % 2];
    if (night) {
      if (id === home) book(id, "spot_bed", true);
      else visit(home);
    } else if (h < rise + 1.5) {
      if (id === "dock") outside("pond");
      else if (id === "bakery") work();
      else outside(id);
    } else if (h < lunch - 1) {
      if (id === "mill" || id === "market") outside(id);
      else if (id === home) work();
      else outside(id);
    } else if (h < lunch + .25) {
      outside("square") || stroll() || visit(home, 1);
    } else if (h < lunch + 1.75) {
      visit(errand()) || visit("tavern", 2) || stroll();
    } else if (h < 15) {
      outside(id);
    } else if (h < 16.5) {
      if (id === home) work();
      else outside(id);
    } else if (h < 18) {
      if (id === "forge" || id === "apothecary" || id === "dock") outside("pond");
      else if (id === "tavern") outside(id);
      else visit(errand()) || stroll();
    } else if (h < 20) {
      if (id !== "tavern") visit("tavern", (index + day) % capacity("tavern")) || outside("square") || stroll();
    } else if (id !== "tavern") {
      outside(id);
    }
    // Rain, a full dining room or an unopened shop sends people home.
    if (!plan.has(id)) work();
  }
  return plan;
}
