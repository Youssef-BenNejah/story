import { describe, expect, it } from "vitest";
import { checkCodex, type Hint } from "../../src/data/checks.ts";
import type { Codex } from "../../src/data/schema.ts";
import { firstCodex } from "../helpers.ts";

const rules = (change: (c: Codex) => void, hints: Hint[] | null = null) => { const c = firstCodex(); change(c); return checkCodex(c, hints).map((f) => `${f.level} ${f.rule} ${f.id}`); };
const event = (c: Codex, id: string) => c.events.find((e) => e.id === id)!;

describe("Appendix A", () => {
  it("loads with the counts that BUILD.md promises", () => {
    const c = firstCodex();
    expect([c.characters, c.groups, c.relations, c.events, c.arcs, c.chapters, c.places, c.creatures, c.weapons, c.rules, c.questions, c.loveStories].map((l) => l.length))
      .toEqual([11, 6, 15, 13, 7, 1, 6, 7, 1, 39, 14, 2]);
  });
  it("has no errors", () => expect(checkCodex(firstCodex(), null).filter((f) => f.level === "error")).toEqual([]));
  it("has complete rule labels", () => {
    const labels = firstCodex().rules.map((r) => r.label);
    expect(labels).toContain("99.9% of bitten people turn");
    for (const r of firstCodex().rules) expect(r.rule.text.startsWith(r.label)).toBe(true);
  });
});

describe("each check finds its problem", () => {
  it("1: repeated ID", () => expect(rules((c) => { c.places[1]!.id = c.places[0]!.id; })).toContain("error 1 place_city"));
  it("1: broken link", () => expect(rules((c) => { event(c, "event_dog").placeId = "place_nowhere"; })).toContain("error 1 event_dog"));
  it("2: one-way cause", () => expect(rules((c) => { event(c, "event_boat").causeIds = []; })).toContain("warning 2 event_call"));
  it("3: cause after result", () => expect(rules((c) => { event(c, "event_call").order = 25; })).toContain("warning 3 event_call"));
  const kill = (c: Codex) => { c.characters.find((x) => x.id === "char_hero")!.states.push({ from: 1, state: "dead", note: null }); event(c, "event_mother").chapters = [3]; };
  it("4: acts after death", () => expect(rules(kill)).toContain("warning 4 event_mother"));
  it("4: may act after coming back", () => expect(rules((c) => { kill(c); c.characters.find((x) => x.id === "char_hero")!.states.push({ from: 2, state: "came-back", note: null }); })).not.toContain("warning 4 event_mother"));
  it("5: weapon before its invention", () => expect(rules((c) => { c.weapons[0]!.inventedInEventId = "event_dog"; event(c, "event_birds").weaponIds = ["weapon_signature"]; })).toContain("warning 5 event_birds"));
  it("6: payoff before planting", () => expect(rules(() => {}, [{ id: "hint_001", planted: { chapter: 8 }, resolved: { chapter: 3 } }])).toContain("warning 6 hint_001"));
  it("7: twist with too few clues", () => expect(rules((c) => {
    c.twists.push({ id: "twist_x", label: "X", name: null, status: "open", reveal: "author", source: "", images: [], sample: false, type: null, readerBelieves: null, truth: null, whoHidesIt: null, clueIds: [], redHerrings: [], revealChapter: null, scenesThatChange: [], cost: null, tests: [] });
  }).filter((x) => x === "warning 7 twist_x")).toHaveLength(2));
  it("9: public fact that repeats a secret", () => expect(rules((c) => { c.characters.find((x) => x.id === "char_mother")!.background = { text: "The girl's mother turns and the girl sees it, then the hero saves her", status: "confirmed", reveal: "public" }; })).toContain("warning 9 char_mother"));
});
