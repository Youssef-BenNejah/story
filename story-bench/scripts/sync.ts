// The tools of the SYNC job (BUILD.md 6.3). The steps are in CLAUDE.md. Only `applied` and `write` change anything, and only in codex/.
//   node scripts/sync.ts edits                      my edits that the wiki does not have yet, and the wiki lines they may belong to
//   node scripts/sync.ts applied <id> <id> ...      those edits are in the wiki now
//   node scripts/sync.ts compare <new.json>         what a new version would add, change and remove
//   node scripts/sync.ts write <new.json> <version> [--remove id,id]   backup, write, check
//   node scripts/sync.ts open                       what is still "Not decided yet"
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { storyDir } from "../server/env.ts";
import { ApiError, StoryFiles } from "../server/story-files.ts";
import { compareCodex, difference, editsOf, lostEdits, sayKey, sayPath, sayValue, thingsOf, titleOf } from "../src/data/changes.ts";
import { todo } from "../src/data/knowledge.ts";
import { Codex } from "../src/data/schema.ts";

const dir = storyDir(), files = new StoryFiles(dir), [job, ...args] = process.argv.slice(2);
const short = (v: unknown) => { const s = sayValue(v); return s.length > 160 ? `${s.slice(0, 157)}...` : s; };

/** Lines of the wiki that share the most words with this text. */
function linesFor(text: string): string[] {
  const words = (s: string) => new Set(s.toLowerCase().match(/\p{L}{4,}/gu) ?? []), mine = words(text);
  if (mine.size === 0) return [];
  return readdirSync(join(dir, "wiki"), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".md")).flatMap((f) => readFileSync(join(dir, "wiki", f), "utf8").split(/\r?\n/).map((line, i) => {
    const theirs = words(line), shared = [...mine].filter((w) => theirs.has(w)).length;
    return { at: `wiki/${f.replaceAll("\\", "/")}:${i + 1}`, line: line.trim(), score: shared / mine.size };
  })).filter((l) => l.score >= 0.5).sort((a, b) => b.score - a.score).slice(0, 3).map((l) => `${l.at}  ${l.line.slice(0, 140)}`);
}
function readNew(file: string | undefined): { raw: unknown; codex: Codex } {
  if (!file) throw new Error("Name the file with the new version.");
  const raw: unknown = JSON.parse(readFileSync(file, "utf8")), parsed = Codex.safeParse(raw);
  if (!parsed.success) throw new Error(`The new version does not match the schema.\n${parsed.error.issues.map((i) => `  ${i.path.join(" > ")}: ${i.message}`).join("\n")}`);
  return { raw, codex: parsed.data };
}

const jobs: Record<string, () => Promise<void>> = {
  async edits() {
    const { codex } = await files.readCodex(), things = thingsOf(codex), list = editsOf(await files.readChanges(), false);
    console.log(list.length ? `${list.length} not in the wiki yet.` : "Every edit is in the wiki.");
    for (const e of list) {
      const thing = things.get(e.entityId), [from, to] = difference(e.from, e.to);
      console.log(`\n${titleOf(thing)} (${e.entityId}), ${sayPath(e.path)}\n  was:  ${sayValue(from)}\n  now:  ${sayValue(to)}\n  from: ${thing?.source || "no heading"}\n  ids:  ${e.ids.join(" ")}`);
      const lines = linesFor(JSON.stringify(from)?.match(/"text":"([^"]+)"/)?.[1] ?? "");
      console.log(lines.length ? lines.map((l) => `  line: ${l}`).join("\n") : "  line: none found. It is new, or written in other words.");
    }
  },
  async applied() {
    if (args.length === 0) throw new Error("Name the edits, by the ids that `edits` shows.");
    console.log(`${await files.markApplied(args)} marked as in the wiki.`);
  },
  async compare() {
    const now = await files.readCodex(), next = readNew(args[0]).codex, list = compareCodex(now.codex, next);
    for (const what of ["added", "changed", "removed"] as const) {
      const mine = list.filter((d) => d.what === what);
      console.log(`\n${what.toUpperCase()}: ${mine.length}`);
      for (const d of mine) {
        console.log(`  ${d.title} (${d.id})`);
        for (const f of d.fields) { const [from, to] = difference(f.from, f.to); console.log(`    ${sayKey(f.field)}\n      was: ${short(from)}\n      new: ${short(to)}`); }
      }
    }
    for (const e of lostEdits(await files.readChanges(), now.codex, next)) console.log(`\nSTOP  This would undo my edit: ${e.entityId}, ${sayPath(e.path)}. Bring it to the wiki first.`);
    console.log(`\nVersion for writing: ${now.version}`);
  },
  async write() {
    const at = args.indexOf("--remove"), remove = at < 0 ? [] : (args[at + 1] ?? "").split(",");
    const list = await files.writeCodex(readNew(args[0]).raw, args[1] ?? "", remove);
    console.log(list.length ? `Written: ${list.length} cards added, changed or removed. The old version is in codex/backups.` : "Nothing is different, so nothing was written.");
    process.exitCode = spawnSync(process.execPath, [join(import.meta.dirname, "check-codex.ts")], { stdio: "inherit" }).status ?? 1;
  },
  async open() {
    const { open, forNow } = todo((await files.readCodex()).codex);
    console.log(`Not decided yet: ${open.length}`);
    for (const q of open) console.log(`  ${q.question.text}${q.blocks.length ? `  (holds up ${q.blocks.join(", ")})` : ""}`);
    console.log(`Decided for now: ${forNow.length}`);
    for (const q of forNow) console.log(`  ${q.question.text}`);
  },
};
try {
  if (!job || !Object.hasOwn(jobs, job)) throw new Error("Choose one: edits, applied, compare, write, open.");
  await jobs[job]!();
} catch (e) {
  console.error(e instanceof ApiError || e instanceof Error ? e.message : e);
  if (e instanceof ApiError && e.details.issues) for (const i of e.details.issues as { path: string; message: string }[]) console.error(`  ${i.path}: ${i.message}`);
  process.exitCode = 1;
}
