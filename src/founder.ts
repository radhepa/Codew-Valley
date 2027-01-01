import { store } from "./state.ts";

/** The name the player gave themselves on the tavern door, if they have written it (content/tavern.ts, t07-door). */
export function founderName(program = store.data.drafts["t07-door"] ?? ""): string | undefined {
  const name = /^[ \t]*founder[ \t]*=[ \t]*(["'])(.*?)\1/m.exec(program)?.[2].trim();
  return name && name !== "your name here" && /^\p{L}[\p{L}\p{M}' -]{0,23}$/u.test(name) ? name : undefined;
}
