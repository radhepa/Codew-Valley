import { version } from "../../package.json";
import { store, type SaveData } from "../state.ts";
import { MAX_SAVE_BYTES, packVillage, readVillage } from "../save-format.ts";
import { el } from "./md.ts";
import "./saves.css";

function download(contents: string, name = "Codew-Valley") {
  const file = document.createElement("a");
  file.href = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
  file.download = `${name}-${new Date().toISOString().slice(0, 10)}.json`;
  file.click();
  setTimeout(() => URL.revokeObjectURL(file.href), 1000);
}

function describe(data: SaveData) {
  const parts = data.done.length;
  const programs = Object.keys(data.drafts).length;
  return `${parts} ${parts === 1 ? "part" : "parts"} built · ${programs} code ${programs === 1 ? "draft" : "drafts"}`;
}

export function storageNotice() {
  const notice = el(`<div role="alert" class="storage-notice"></div>`);
  document.body.append(notice);
  store.onStorage(() => {
    notice.textContent = store.warning;
    notice.hidden = !store.warning;
  });
}

export function savePanel() {
  const root = el(`<div class="save-panel">
    <p class="save-stats">${describe(store.data)}</p>
    <p>Keep a copy of this village, including your Python programs, letters, friendships and bag.</p>
    <button class="btn rune export-save">Download village</button>
    <button class="btn line import-save">Load from a file</button>
    <input type="file" accept="application/json,.json" hidden>
    <div class="save-backup"></div>
    <div class="save-review" tabindex="-1" role="status"></div>
  </div>`);
  const file = root.querySelector("input")!;
  const message = root.querySelector<HTMLElement>(".save-review")!;
  const backup = root.querySelector<HTMLElement>(".save-backup")!;
  const original = store.original;
  function confirmLoad(data: SaveData, origin: string) {
    message.innerHTML = `<h3>Use this ${origin}?</h3>
      <p>${describe(data)}</p>
      <p>${original ? "The unreadable original will be replaced. Download it first if you want to keep it." : "Your current village will be backed up here before the game reloads. One backup is kept."}</p>
      <button class="btn rune accept">Load village</button>
      <button class="btn line cancel">Cancel</button>`;
    message.querySelector<HTMLButtonElement>(".accept")!.onclick = () => {
      if (store.replace(data)) location.reload();
      else message.textContent = "There wasn’t room to safely replace your village. Download a copy first. Your current village is unchanged.";
    };
    message.querySelector<HTMLButtonElement>(".cancel")!.onclick = () => {
      message.replaceChildren();
      root.querySelector<HTMLButtonElement>(".import-save")!.focus();
    };
    message.focus();
  }
  root.querySelector<HTMLButtonElement>(".export-save")!.onclick = () => download(packVillage(store.data, version));
  root.querySelector<HTMLButtonElement>(".import-save")!.onclick = () => { file.value = ""; file.click(); };
  file.onchange = async () => {
    const chosen = file.files?.[0];
    if (!chosen) return;
    message.textContent = "Checking village…";
    try {
      if (chosen.size > MAX_SAVE_BYTES) throw new Error("This file is too large for a Codew Valley save.");
      const data = readVillage(await chosen.text());
      if (root.isConnected) confirmLoad(data, "file");
    } catch (err) {
      message.textContent = err instanceof Error ? err.message : "The file could not be read.";
    }
  };
  if (original) {
    const rescue = el<HTMLButtonElement>(`<button class="btn line">Download unreadable original</button>`);
    rescue.onclick = () => download(original, "Codew-Valley-recovery");
    backup.append(rescue);
  }
  const last = store.backup;
  if (last) {
    const restore = el<HTMLButtonElement>(`<button class="btn gold restore">Restore previous village</button>`);
    restore.onclick = () => confirmLoad(last, "backup");
    backup.append(restore);
  }
  return root;
}
