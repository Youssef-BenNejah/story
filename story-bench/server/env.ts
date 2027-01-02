import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** The small copies of my pictures (see scripts/small.ts). Never inside the story folder. */
export const SMALL = fileURLToPath(new URL("../node_modules/.small", import.meta.url));

/** STORY_DIR from the environment (tests use this), or from .env.local. */
export function storyDir(): string {
  const file = fileURLToPath(new URL("../.env.local", import.meta.url));
  if (!process.env.STORY_DIR && existsSync(file)) process.loadEnvFile(file);
  const dir = process.env.STORY_DIR;
  if (!dir) throw new Error("STORY_DIR is missing. Add it to .env.local, for example STORY_DIR=D:/Projects/story");
  if (!existsSync(dir)) throw new Error(`STORY_DIR points to ${dir}, which does not exist.`);
  return dir;
}
