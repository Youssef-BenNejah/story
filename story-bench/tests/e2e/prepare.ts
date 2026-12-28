import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { firstCodex } from "../helpers.ts";

const dir = process.env.STORY_DIR;
if (!dir?.includes("story-bench-e2e")) throw new Error("The browser tests need their own story folder.");
mkdirSync(join(dir, "codex"), { recursive: true });
rmSync(join(dir, "codex", "board.json"), { force: true });
rmSync(join(dir, "codex", "changes.json"), { force: true });
writeFileSync(join(dir, "codex", "codex.json"), JSON.stringify(firstCodex(), null, 2));
