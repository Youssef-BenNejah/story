// A large invented codex for speed tests only (BUILD.md 17.3). It is never written to the story folder.
import type { Codex } from "../src/data/schema.ts";
import { firstCodex } from "./helpers.ts";

export function bigCodex(): Codex {
  const small = firstCodex();
  let seed = 11;
  const pick = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  const fact = (text: string) => ({ text, status: "confirmed" as const, reveal: "public" as const });
  const person = small.characters[0]!, group = small.groups[0]!, event = small.events[0]!, relation = small.relations[0]!;
  const types = ["family", "love", "friend", "protects", "distrusts", "hates", "betrays", "hides-from"] as const;
  const who = (i: number) => `char_t${i}`, what = (i: number) => `event_t${i}`;
  return {
    ...small, loveStories: [], twists: [], questions: [], movements: [], weapons: [],
    groups: Array.from({ length: 10 }, (_, i) => ({ ...group, id: `group_t${i}`, label: `Test group ${i}`, placeId: null, leaderId: null })),
    characters: Array.from({ length: 120 }, (_, i) => ({ ...person, id: who(i), label: `Test person ${i}`, tier: i < 2 ? "lead" as const : "minor" as const, weaponIds: [], storyCircle: [], groups: i % 6 ? [{ groupId: `group_t${i % 10}`, from: null, to: null, role: null }] : [] })),
    relations: Array.from({ length: 400 }, (_, i) => ({ ...relation, id: `rel_t${i}`, from: who(i % 120), to: who((i % 120 + 1 + pick(118)) % 120), type: types[pick(8)]!, text: fact(`Test relation ${i}`), eventId: null })),
    events: Array.from({ length: 300 }, (_, i) => ({ ...event, id: what(i), label: `Test event ${i}`, reveal: "public" as const, action: fact(`Test action ${i}`), placeId: null, chapters: [1 + (i % 100)], people: [0, 1].map((n) => ({ characterId: who((i * 7 + n * 31) % 120), role: n ? "affected" as const : "acts" as const, want: null })), causeIds: i % 5 ? [what(i - 1)] : [], resultIds: [] })),
  };
}
