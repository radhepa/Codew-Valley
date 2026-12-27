import pieces from "./inventory.json";

/** 128 px tiles rendered from the original GLBs by art/ui/inventory.html. */
export function itemSprite(id: string, cls = ""): string {
  const seeds = id.endsWith("_seeds");
  const i = pieces.indexOf(seeds ? "seeds" : id === "grans_rod" ? "fishing_rod" : id);
  if (i < 0) return "";
  const style = `background-position:${(i % 8) * 100 / 7}% ${Math.floor(i / 8) * 100 / 7}%`;
  return `<i class="ico item-ico sprite ${cls}" aria-hidden="true" style="${style}">${seeds ? itemSprite(id.slice(0, -6), "seed-mark") : ""}</i>`;
}
