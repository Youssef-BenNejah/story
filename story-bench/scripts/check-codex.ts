import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { storyDir } from "../server/env.ts";
import { checkCodex, type Hint } from "../src/data/checks.ts";
import { Codex } from "../src/data/schema.ts";

const dir = storyDir();
const file = join(dir, "codex", "codex.json");
if (!existsSync(file)) { console.error(`${file} does not exist yet.`); process.exit(1); }
const parsed = Codex.safeParse(JSON.parse(readFileSync(file, "utf8")));
if (!parsed.success) {
  for (const i of parsed.error.issues) console.error(`ERROR  ${i.path.join(".")}: ${i.message}`);
  process.exit(1);
}
const hintFile = join(dir, "wiki", "hints.json");
const hints: Hint[] | null = existsSync(hintFile) ? JSON.parse(readFileSync(hintFile, "utf8")).hints ?? [] : null;
if (!hints) console.log("NOTE   wiki/hints.json does not exist yet, so clues were not checked.");
const findings = checkCodex(parsed.data, hints);
for (const f of findings) console.log(`${f.level.toUpperCase().padEnd(9)}rule ${f.rule}  ${f.id}: ${f.message}`);
const errors = findings.filter((f) => f.level === "error").length;
console.log(`Codex checked: ${errors} errors, ${findings.length - errors} warnings.`);
process.exit(errors ? 1 : 0);
