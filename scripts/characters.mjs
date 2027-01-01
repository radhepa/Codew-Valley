// Writes CHARACTERS.md: every character's personality and everything they say, straight
// from the game's own content. Run it again after changing any dialogue.
import { writeFileSync } from "node:fs";
import { PEOPLE } from "../src/content/people/index.ts";
import { TRAVELLING_PIP } from "../src/content/people/traveller.ts";
import { SHOULDER, CALLS } from "../src/content/people/shoulder.ts";
import { isWizard } from "../src/content/people/order.ts";
import { BUILDINGS } from "../src/content/index.ts";
import { COUNCIL, masterModel } from "../src/order/council.ts";
import { STORY } from "../src/order/story.ts";
import { LETTERS, stepsOf } from "../src/content/mending.ts";
import { LANTERN_LINES, HOME_LINES, TOWER_LINES } from "../src/content/interludes.ts";
import { PROJECTS } from "../src/life/projects/runes.ts";
import { LINES } from "../src/life/projects/lines.ts";
import { toLine } from "../src/ui/speakers.ts";

const out = [];
const add = (...s) => out.push(...s);
const list = (title, lines) => { if (lines?.length) add(`**${title}**`, "", ...lines.map(l => "- " + l), ""); };
const tiers = ["Strangers (0–1 hearts)", "Friendly (2–4)", "Close (5–7)", "Dear friends (8–10)"];
const home = p => isWizard(p.id) ? "The old tower" : p.id === "pip" ? "The rune stone, then your shoulder"
  : BUILDINGS.find(b => b.id === p.home)?.name ?? "The Lanternwild arch";
const slug = p => p.name.toLowerCase();

add("# The people of Offby", "",
  "Everyone who speaks in Codew Valley, who they are, and everything they say. This file is written by `npm run characters` from the game’s own text, so it always matches what players see.", "",
  "**To change someone:** edit their lines here, or leave a note under their name, and ask for the changes to go into the game. The text itself lives in `src/content/people/`.", "",
  "| Name | Who they are | Personality | What they want |", "|---|---|---|---|",
  ...PEOPLE.map(p => `| [${p.name}](#${slug(p)}) | ${p.title} | ${p.traits.join(", ")} | ${p.want} |`), "",
  "**Never on stage, but part of the story**", "",
  "- **Dot Quine** founded Old Offby 300 years ago. Dry, brave, honest about her mistakes. You only meet her in the Chronicle pages she wrote.",
  "- **Wick** is the fox who ran off with the orchard lights, to wake Switchback with them. He can’t talk. He does exactly what your code tells him.",
  "- **Switchback** is the great stag who carries the orchard through the winters. His shed antler becomes Asha’s house.",
  "- **Old When** is the serpent under the pond who keeps the hours. She hums.",
  "- **Edric Chuck** was Lord Chuck’s ancestor, and the last speaker to leave the valley.", "");

for (const p of PEOPLE) {
  add(`## ${p.name}`, "", `*${p.title} · ${home(p)}*`, "",
    `- **Traits:** ${p.traits.join(", ")}`, `- **Voice:** ${p.voice}`,
    `- **Likes:** ${p.likes.join(", ")}`, `- **Dislikes:** ${p.dislikes.join(", ")}`, `- **Wants:** ${p.want}`);
  if (CALLS[p.id]) add(`- **Calls you:** ${CALLS[p.id]}`);
  add("");
  const i = COUNCIL.findIndex((_, n) => masterModel(n) === p.id);
  if (i >= 0) {
    const m = COUNCIL[i];
    list("At the tower", [`First meeting: ${m.hello}`, `Before the duels: ${m.intro}`, `Their secret: ${m.secret}`, `After the duels: ${m.parting}`, `Once the clock is mended: ${m.since}`]);
  }
  tiers.forEach((t, n) => list(`Small talk · ${t}`, p.talk[n]));
  const waits = { drop: "their drop is back", dawn: "the end of Act V", order: "the wizards are back" };
  list("Heart moments (2, 4, 6, 8 and 10 hearts)", p.milestones.map((m, i) => {
    const after = p.milestoneAfter?.[i * 2 + 2];
    return after ? `${m} *(waits until ${waits[after] ?? `the ${after} is finished`})*` : m;
  }));
  list("In the rain", p.rain);
  list("In the evening", p.evening);
  const extra = p.id === "pip" ? [...(p.sayings ?? []), ...(TRAVELLING_PIP.sayings ?? []).filter(s => !p.sayings?.includes(s))] : p.sayings;
  list("Sayings tied to the story", extra?.map(s => {
    const when = [s.after && ({ order: "once the wizards are back", dawn: "after the end of Act V" }[s.after] ?? `after the ${s.after}`), s.before && `before the ${s.before}`, s.when, s.min && `${s.min}+ hearts`, s.max !== undefined && `up to ${s.max} hearts`].filter(Boolean).join(", ");
    return `${when ? `*(${when})* ` : ""}${[s.say].flat().join(" / ")}`;
  }));
  if (p.questions.length) {
    add("**Questions they ask you**", "");
    for (const q of p.questions) add(`- ${q.ask}`, ...q.choices.map(c => `  - *${c.label}* → ${c.reply}`));
    add("");
  }
  list("About Pip on your shoulder", SHOULDER[p.id]?.map(lines => lines.join(" / ")));
  const said = BUILDINGS.flatMap(b => [["arriving", b.opening], ["finishing", b.finale]].flatMap(([when, lines]) =>
    (lines ?? []).filter(s => toLine(s).who === p.name).map(s => `*(${b.name}, ${when})* ${toLine(s).text}`)));
  list("In the main story", said);
  list("Between the acts", [["Asha arrives", LANTERN_LINES], ["the orchard is lit", HOME_LINES], ["the wizards return", TOWER_LINES]]
    .flatMap(([when, lines]) => lines.filter(s => toLine(s).who === p.name).map(s => `*(${when})* ${toLine(s).text}`)));
  list("In Act V", STORY.flatMap(s => s.lines.filter(l => toLine(l).who === p.name).map(l => `*(${s.title})* ${toLine(l).text}`)));
  list("Town projects", [
    ...PROJECTS.filter(r => r.giver === p.id).flatMap(r => [`*(${r.title}, asking)* ${r.greeting}`, `*(${r.title}, done)* ${r.finished}`]),
    ...PROJECTS.flatMap(r => LINES[r.id]?.[p.home] && p.id !== "pip" ? [`*(using it: ${r.title})* ${LINES[r.id][p.home]}`] : []),
  ]);
  list("Letters", LETTERS.filter(l => l.from === p.id).flatMap(l => stepsOf(l).flatMap((s, i) => [`*(${l.title}, note ${i + 1})* ${s.note}`, `*(${l.title}, answer ${i + 1})* ${s.reply}`])));
}
writeFileSync(new URL("../CHARACTERS.md", import.meta.url), out.join("\n").trimEnd() + "\n");
console.log(`CHARACTERS.md: ${PEOPLE.length} people, ${out.length} lines.`);
