// Phase 1, run once: copies Appendix A into story/codex/codex.json with the fixes approved on 27 December 2026.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { storyDir } from "../server/env.ts";
import { Codex } from "../src/data/schema.ts";

export function appendixCodex(markdown: string): Codex {
  const json = markdown.slice(markdown.indexOf("## Appendix A")).match(/```json\r?\n([\s\S]*?)```/)?.[1];
  if (!json) throw new Error("Appendix A was not found in BUILD.md.");
  const raw = JSON.parse(json);
  const get = (list: string, id: string) => raw[list].find((e: { id: string }) => e.id === id) ?? fail(`${id} is missing`);
  const fail = (m: string): never => { throw new Error(`Appendix A is not what this script expects: ${m}`); };
  const hide = (fact: { text: string; reveal: string }, start: string) => {
    if (!fact.text.startsWith(start) || fact.reveal !== "public") fail(start);
    fact.reveal = "unset";
  };
  const change = (o: Record<string, unknown>, key: string, from: unknown, to: unknown) => {
    if (!isDeepStrictEqual(o[key], from)) fail(`${o.id}.${key}`);
    o[key] = to;
  };

  // 1. Public facts that gave a hidden fact away.
  hide(get("characters", "char_girl").background, "Her father was lost with the boat");
  hide(get("characters", "char_girl").knows[0], "The only person she sees turn");
  hide(get("characters", "char_hero").change.start, "Cold and careless. He protects the girl out of guilt");
  hide(get("relations", "rel_001").text, "Starts as guilt");
  hide(get("places", "place_port").facts[0], "Fuel and toxic products");

  // 2. Things the story files do not say.
  change(get("events", "event_birds"), "resultIds", ["event_dog"], []);
  change(get("events", "event_dog"), "causeIds", ["event_birds"], []);
  change(get("events", "event_call"), "placeId", "place_port", null);
  change(get("events", "event_silence"), "placeId", "place_port", null);
  const love = { characterId: "char_love", role: "affected", want: null };
  change(get("events", "event_refusal"), "people", [love, { characterId: "char_hero", role: "witness", want: null }], [love]);

  // 3. Labels that were cut off: the full first sentence of the rule, or the full question.
  for (const r of raw.rules) r.label = r.rule.text.split(/(?<=[.?!])\s+(?=[A-Z])/)[0].replace(/\.$/, "");
  for (const q of raw.questions) q.label = q.question.text;

  return Codex.parse(raw);
}

if (import.meta.main) {
  const dir = join(storyDir(), "codex");
  const file = join(dir, "codex.json");
  if (existsSync(file)) { console.error(`${file} already exists. Nothing was changed.`); process.exit(1); }
  const codex = appendixCodex(readFileSync(new URL("../BUILD.md", import.meta.url), "utf8"));
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify(codex, null, 2) + "\n", { flag: "wx" });
  console.log(`Saved ${file}`);
}
