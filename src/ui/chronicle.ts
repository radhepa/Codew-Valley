import type { Chronicle } from "../content/types.ts";
import { esc, md, el } from "./md.ts";
import { icon } from "./icons.ts";
import { itemSprite } from "./sprites.ts";
import { founderName } from "../founder.ts";
import { store } from "../state.ts";

/** A page of Dot Quine's Chronicle, on old paper. */
export function chronicleSheet(page: Chronicle, numeral: string, close: () => void): HTMLElement {
  const draft = page.program && store.data.drafts[page.program]?.trim();
  // A reset program is only its opening comment.
  const own = draft && /^\s*[^\s#]/m.test(draft) ? draft : "";
  const root = el(`<div class="sheet modal chronicle" role="dialog" aria-label="Chronicle page ${esc(numeral)}">
    <div class="modal-head">
      <span class="mark">${itemSprite("ui_book")}</span>
      <div class="titles"><h2>${esc(page.title)}</h2><div class="eyebrow">The Chronicle of Offby · Page ${esc(numeral)}</div></div>
      <button class="close" aria-label="Close">${icon("close")}</button>
    </div>
    <div class="chronicle-body">
      ${page.text.map((p) => `<p>${md(p).replace(/\*([^*]+)\*/g, "<em>$1</em>")}</p>`).join("")}
      ${own && `<pre class="code" tabindex="0" aria-label="Your program">${esc(own)}</pre>`}
      <div class="sign">${esc((own && founderName()) || (page.sign ?? "Dot Quine"))}</div>
    </div>
    <div class="chronicle-foot"><button class="btn rune">Close the Chronicle ${icon("arrow")}</button></div>
  </div>`);
  root.querySelector(".close")!.addEventListener("click", close);
  root.querySelector(".chronicle-foot .btn")!.addEventListener("click", close);
  return root;
}
