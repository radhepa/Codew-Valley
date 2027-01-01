import { PLACES } from "./projects/places.ts";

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
export function schedule(time: number, day: number, rain: boolean, finished: ReadonlySet<string>, arrived: ReadonlySet<string>,
    built: ReadonlySet<string> = new Set()) {
  const projects = PLACES.filter(p => built.has(p.id));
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
    const stroll = () => {
      const circuit = ["green", "pond", "lane"];
      const start = (index + day + Math.floor(h)) % 3;
      return circuit.some((_,i) => outside(circuit[(start+i)%3])) || outside(id);
    };
    // Everyone starts from the same project, so its regulars tend to meet there. Each
    // keeps to their own seat: nobody shuffles along when a neighbour goes home.
    const pastime = (round: number) => !rain && projects.some((_, i) => {
      const p = projects[(day * 3 + round * 4 + i) % projects.length];
      const fan = p.fans.indexOf(id);
      return fan >= 0 && (!p.evening || hour >= 17) && book(p.id, String(fan % p.uses.length), false);
    });
    const errand = [a, b][(day + index) % 2];
    if (night) {
      if (id === home) book(id, "spot_bed", true);
      else visit(home);
    } else if (h >= 20) {
      if (id !== "tavern") (hour < 20.75 && pastime(3)) || outside(id);
    } else if (h >= 18) {
      if (id !== "tavern") visit("tavern", (index + day) % capacity("tavern")) || stroll();
    } else if (rain) {
      if (h >= lunch && h < lunch + 1.25) visit(errand) || visit("tavern", 2);
      else if (h >= 16 && h < 17) visit("tavern", 3);
    } else if (id === "tavern") {
      // Bram delivers breakfast, buys supplies, then takes a turn by the
      // water while the stew simmers. Daria covers the green during prep.
      if (hour < 7) outside("green");
      else if (hour < 7.75) outside(id);
      else if (hour < 9.25) work();
      else if (hour < 10) outside("pond") || stroll();
      else if (hour < 10.75) outside("square") || outside("lane") || stroll();
      else if (hour < 11.75) visit(errand) || outside(id);
      else if (hour < 12.5) outside("green") || stroll();
      else if (hour < 13.25) pastime(0) || outside("lane") || stroll();
      else if (hour < 14.75) work();
      else if (hour < 16) outside("pond") || stroll();
      else if (hour < 17) pastime(1) || outside("green") || stroll();
      else outside(id);
    } else if (id === "mill") {
      if (hour < 7) outside("pond");
      else if (hour < 9.5) outside(id);
      else if (hour < 10.25) id === home ? work() : outside(id);
      else if (hour < 11) outside("green") || stroll();
      else if (hour < 12) outside("square") || stroll();
      else if (hour < 13) visit(errand) || visit("tavern", 2);
      else if (hour < 14) pastime(0) || outside("lane") || stroll();
      else if (hour < 15) outside(id);
      else if (hour < 16) id === home ? work() : outside(id);
      else if (hour < 17) pastime(1) || stroll();
      else outside(id);
    } else if (h < rise + 1) {
      if (id === "dock") outside("pond") || stroll();
      else if (id === "bakery" && id === home) work();
      else outside(id);
    } else if (h < lunch - 1.5) {
      if (id !== home || id === "market" || h < lunch - 3) outside(id);
      else work();
    } else if (h < lunch - .5) {
      outside("square") || stroll();
    } else if (h < lunch + .5) {
      pastime(0) || outside("green") || stroll();
    } else if (h < lunch + 1.5) {
      visit(errand) || visit("tavern", 2) || stroll();
    } else if (h < 15 + index % 3 * .5) {
      outside(id);
    } else if (h < 16 + index % 3 * .5 && id === home) {
      work();
    } else if (h < 17) {
      if (pastime(1)) continue;
      if (id === "forge" || id === "apothecary" || id === "dock") outside("pond") || stroll();
      else stroll();
    } else {
      pastime(2) || outside("lane") || stroll();
    }
    // Rain, a full dining room or an unopened shop sends people home.
    if (!plan.has(id)) work();
  }
  return plan;
}
