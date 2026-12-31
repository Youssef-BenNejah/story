// The Arabic of the story: node scripts/arabic.ts [missing | stamp].
// "missing" lists every English text of the story data and of the clues that has no Arabic yet, and every paper whose English is newer than its Arabic.
// "stamp" writes down which English text each translated paper was made from. Do it right after translating a paper.
import { promises as fs } from "node:fs";
import path from "node:path";
import { storyDir } from "../server/env.ts";
import { fingerprint } from "../server/story-files.ts";
import { linesOf } from "../src/i18n/say.ts";

const root = storyDir(), home = path.join(root, "codex/arabic"), read = (p: string) => fs.readFile(p, "utf8").catch(() => null);
const SKIP = new Set(["id", "src", "kind", "status", "reveal", "type", "model", "area", "tier", "state", "url", "from", "to", "blocks", "source", "date", "eventId", "stage", "effect", "importance", "classic", "tryFail"]);
export function textsOf(value: unknown, out = new Set<string>(), key = ""): Set<string> {
  if (typeof value === "string") { if (/[A-Za-z]{2}/.test(value) && !SKIP.has(key) && !/Ids?$/.test(key)) out.add(value.replace(/\s+/g, " ").trim()); }
  else if (Array.isArray(value)) value.forEach((v) => textsOf(v, out, key));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) textsOf(v, out, k === "from" && typeof v === "object" ? "text" : k);
  return out;
}
export async function papers() {
  const out: string[] = [];
  for (const area of ["chapters", "final", "tests"]) for (const n of await fs.readdir(path.join(root, area)).catch(() => [])) if (n.endsWith(".md")) out.push(`${area}/${n}`);
  return out;
}
const job = process.argv[2] ?? "missing", from = JSON.parse((await read(path.join(home, "sources.json"))) ?? "{}") as Record<string, string>;
if (job === "stamp") {
  for (const p of await papers()) { const en = await read(path.join(root, p)); if (en !== null && (await read(path.join(home, p))) !== null) from[p] = fingerprint(en); }
  await fs.writeFile(path.join(home, "sources.json"), `${JSON.stringify(from, null, 2)}\n`);
  console.log(`${Object.keys(from).length} papers marked.`);
} else {
  const known = new Set([...Object.keys(JSON.parse((await read(path.join(home, "words.json"))) ?? "{}") as object), ...linesOf((await read(path.join(import.meta.dirname, "../src/i18n/ar.txt"))) ?? "").map(([en]) => en)]);
  const texts = textsOf(JSON.parse((await read(path.join(root, "codex/codex.json"))) ?? "{}"));
  textsOf(JSON.parse((await read(path.join(root, "wiki/hints.json"))) ?? "{}"), texts);
  const left = [...texts].filter((t) => !known.has(t));
  console.log(left.join("\n"));
  for (const p of await papers()) { const ar = await read(path.join(home, p)), en = await read(path.join(root, p)); if (ar === null) console.error(`No Arabic yet: ${p}`); else if (from[p] !== fingerprint(en!)) console.error(`The English is newer: ${p}`); }
  console.error(`${left.length} texts of the story have no Arabic yet.`);
}
