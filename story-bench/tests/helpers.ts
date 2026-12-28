import { readFileSync } from "node:fs";
import { appendixCodex } from "../scripts/import-appendix.ts";
import type { Codex } from "../src/data/schema.ts";

export const firstCodex = (): Codex => appendixCodex(readFileSync(new URL("../BUILD.md", import.meta.url), "utf8"));

/** Every text that the reader may not know, except words that also appear in something public. */
export function secretTexts(codex: Codex, chapter: number): string[] {
  const open: string[] = [], secret: string[] = [];
  const sees = (r: unknown) => r === "public" || (typeof r === "number" && r <= chapter);
  const walk = (v: unknown, hidden: boolean): void => {
    if (Array.isArray(v)) return v.forEach((x) => walk(x, hidden));
    if (!v || typeof v !== "object") return;
    const o = v as Record<string, unknown>;
    const h = hidden || ("reveal" in o && !sees(o.reveal));
    for (const k of ["text", "label", "name"]) if (typeof o[k] === "string") (h ? secret : open).push(o[k]);
    Object.values(o).forEach((x) => walk(x, h));
  };
  walk(codex, false);
  const all = open.join("\n").toLowerCase();
  return [...new Set(secret)].filter((s) => !all.includes(s.toLowerCase()));
}
