const cover = document.getElementById("waking")!;
const caption = document.getElementById("waking-caption")!;
const bar = cover.querySelector<HTMLElement>(".dawn-track")!;

export function opening(fraction: number) {
  const n = Math.round(fraction * 100);
  bar.style.setProperty("--filled", String(fraction));
  bar.setAttribute("aria-valuenow", String(n));
  const words = n < 55 ? "Waking Offby…" :
    n < 78 ? "Laying out the valley…" : n < 94 ? "Lighting the lanterns…" : "Good morning, Pip.";
  if (caption.textContent !== words) caption.textContent = words;
}

export function reveal() {
  opening(1);
  // Let the renderer complete its first frame beneath the cover.
  requestAnimationFrame(() => {
    cover.classList.add("awake");
    cover.addEventListener("transitionend", e => {
      if (e.target === cover) cover.remove();
    });
    window.setTimeout(() => cover.remove(), 620);
  });
}

export function stalled() {
  bar.hidden = true;
  caption.textContent = "Offby couldn’t open. Check your connection and that your browser supports WebGL 2.";
  const retry = cover.querySelector("button")!;
  retry.hidden = false;
  retry.onclick = () => window.location.reload();
  retry.focus();
}
