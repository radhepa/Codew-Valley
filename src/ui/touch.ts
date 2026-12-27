import "./touch.css";

// The .touch class follows whatever the player last used, so a laptop with
// a touch screen shows key hints or tap hints to match.
const root = document.documentElement;
root.classList.toggle("touch", matchMedia("(hover: none) and (pointer: coarse)").matches);
window.addEventListener("pointerdown", (e) => root.classList.toggle("touch", e.pointerType === "touch"), { capture: true });
window.addEventListener("keydown", (e) => {
  // a phone's own keyboard types into a field; anything else is a real one
  if (!(e.target as HTMLElement).closest?.("input, textarea, .cm-editor")) root.classList.remove("touch");
}, { capture: true });

/** A hint in two wordings: with a keyboard and mouse, and by touch. */
export const hint = (keys: string, tap: string) => `<span class="on-keys">${keys}</span><span class="on-touch">${tap}</span>`;
