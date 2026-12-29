import { describe, expect, it } from "vitest";
import { CHART, clueRows, clueWarnings, conflictsOf, decisionsOf, homesOf, lanesOf, membersOf, placeLabels, promptFor, readAgain, readerQuestions, rulesBy, staysAt, tipStatus, todo, twinsOf } from "../../src/data/knowledge.ts";
import { Clue } from "../../src/data/schema.ts";
import { visibleCodex } from "../../src/data/visibility.ts";
import { firstCodex } from "../helpers.ts";
import { clues, fullCodex } from "../knowledge-sample.ts";

describe("clues", () => {
  it("draws a planned payoff at the reveal, and a paid one where it happened", () => {
    const rows = clueRows(fullCodex(), clues);
    expect(rows.map((r) => r.clue.id)).toEqual(["H001", "H002", "H003"]);
    expect(rows[0]!.marks).toEqual([{ chapter: 1, kind: "planted" }, { chapter: 4, kind: "pay-planned" }]);
    expect(rows[1]!.marks.at(-1)).toEqual({ chapter: 20, kind: "paid" });
  });
  it("warns about forgotten clues, long silence, unknown clues and unfair twists", () => {
    const say = clueWarnings(fullCodex(), clues).map((w) => `${w.id} ${w.message}`).join("\n");
    expect(say).toMatch(/H001 Forgotten clue: its twist/); expect(say).toMatch(/H003 Forgotten clue: it is planted, but no twist/);
    expect(say).toMatch(/H002 Long silence: nothing about it for 19 chapters/); expect(say).toMatch(/twist_test Uses the clue H009/);
    expect(say).toMatch(/Has 1 red herring\./); expect(say).not.toMatch(/H004/);
  });
  it("reads a hint that has no answers yet", () => { expect(Clue.safeParse({ id: "H1", surface: "", status: "planned", planted: null, resolved: null }).success).toBe(true); });
  it("shows both meanings of an earlier scene", () => { const c = fullCodex(), [s] = readAgain(c, c.twists[0]!); expect(s!.event.id).toBe("event_dog"); expect(s!.first.text).not.toBe(s!.now?.text); });
});

describe("questions", () => {
  it("open, answered, or not asked yet, at each chapter", () => {
    const state = (n: number | null) => readerQuestions(fullCodex(), n).find((q) => q.question.id === "question_reader_a")!.state;
    expect([1, 2, 4, 5, null].map(state)).toEqual(["later", "open", "open", "answered", "answered"]);
  });
  it("puts the question that holds up the most work first, and the prompt invents nothing", () => {
    const open = todo(firstCodex()).open;
    expect(open.length).toBeGreaterThan(3);
    expect(open.map((q) => q.blocks.length)).toEqual(open.map((q) => q.blocks.length).sort((a, b) => b - a));
    const text = promptFor(open[0]!); expect(text).toContain(open[0]!.question.text); expect(text).toContain("Save nothing before I approve it.");
  });
});

describe("rules, decisions, notebook, love", () => {
  it("finds a rule with all my words, in any order", () => {
    const c = firstCodex(), r = c.rules.find((x) => x.rule.text.split(" ").length > 6)!, words = r.rule.text.split(" ");
    expect(rulesBy(c, { words: `${words[4]} ${words[0]}` }).flatMap((s) => s.rules)).toContain(r);
    expect(rulesBy(c, { words: "zzzz" })).toEqual([]);
  });
  it("puts the newest decision first", () => { expect(decisionsOf(fullCodex()).map((d) => d.id)).toEqual(["decision_b", "decision_a"]); });
  it("never trusts a tip without a source", () => { const t = { ...firstCodex().tips[0]!, sources: [] }; expect(tipStatus({ ...t, status: "confirmed" })).toBe("to-check"); });
  it("marks two love stories that say almost the same", () => {
    const c = firstCodex(), [a, b] = c.loveStories; a!.obstacle = b!.obstacle = { text: "Her brother forbids everything", status: "confirmed", reveal: "author" };
    expect(twinsOf(c, a!, "obstacle").map((x) => x.id)).toEqual([b!.id]);
  });
});

describe("places and groups", () => {
  it("moves groups and hordes with the chapter", () => {
    const c = fullCodex(), horde = (n: number | null) => staysAt(c, n).some((s) => s.kind === "horde"), where = (n: number) => staysAt(c, n).find((s) => s.groupId === "group_neighbours")?.placeId;
    expect([2, 3, 5, 6].map(horde)).toEqual([false, true, true, false]);
    expect(where(6)).toBe(c.movements[1]!.placeId); expect(where(5)).toBe(c.groups.find((g) => g.id === "group_neighbours")!.placeId ?? undefined);
  });
  it("says who lives where, never invents a house, and hides a hidden person", () => {
    const c = firstCodex(), p = c.places[0]!; p.reveal = "public";
    p.residents = [{ characterId: "char_girl", role: "lives" }, { characterId: "char_hero", role: "works" }];
    const of = (id: string) => homesOf(c).find((h) => h.person.id === id);
    expect(of("char_girl")?.lives?.id).toBe(p.id); expect(of("char_hero")).toMatchObject({ lives: null, works: { id: p.id } });
    c.characters.find((x) => x.id === "char_girl")!.reveal = "unset";
    expect(visibleCodex(c, { mode: "reader", chapter: 100 }).places.find((x) => x.id === p.id)!.residents.map((r) => r.characterId)).toEqual(["char_hero"]);
  });
  it("keeps every name on the paper and off the other names", () => {
    const marks = Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, x: 400 + (i % 3) * 60, y: 300 + Math.floor(i / 3) * 45 }));
    const all = placeLabels(marks, marks.map((m) => ({ id: m.id, at: m.id, text: "A name of a place" }))), h = CHART.text * 1.25;
    for (const a of all) { expect(a.x).toBeGreaterThanOrEqual(0); expect(a.x + a.w).toBeLessThanOrEqual(CHART.w); }
    for (const a of all) for (const b of all) if (a !== b) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + h && b.y < a.y + h).toBe(false);
  });
  it("knows members and quarrels, each one once", () => {
    const c = firstCodex(); expect(membersOf(c, "group_neighbours", null).map((m) => m.person.id)).toContain("char_hero");
    const ids = conflictsOf(c, "group_neighbours").map((t) => t.relation.id); expect(new Set(ids).size).toBe(ids.length); expect(ids).toContain("rel_002");
  });
});

describe("distant stories and secrets", () => {
  it("one lane for the hero, one for each story, and the cause between them", () => {
    const l = lanesOf(fullCodex()); expect(l.lanes.map((x) => x.id)).toEqual([null, "line_a"]); expect(l.touches.map((t) => [t.from.id, t.to.id])).toEqual([["event_dog", "event_far"]]);
  });
  it("a reader never learns that the stories will meet, and gets no working notes", () => {
    const c = fullCodex(); c.rules[0]!.usedInIds = ["event_dog"];
    const seen = visibleCodex(c, { mode: "reader", chapter: 7 });
    expect(seen.storyLines[0]!.crossesInChapter).toBeNull(); expect(visibleCodex(c, { mode: "reader", chapter: 8 }).storyLines[0]!.crossesInChapter).toBe(8);
    expect(seen.twists.length + seen.decisions.length + seen.contradictions.length).toBe(0); expect(seen.rules.every((r) => r.usedInIds.length === 0)).toBe(true);
  });
  it("the title of a hidden detail and the text beside a face stay hidden too", () => {
    const c = firstCodex(), h = c.characters.find((x) => x.id === "char_hero")!, f = (text: string, reveal: "public" | "unset") => ({ text, status: "confirmed" as const, reveal });
    h.details = [{ area: "look", title: "Hidden title", facts: [f("a", "unset")] }, { area: "look", title: "Hair", facts: [f("b", "public"), f("c", "unset")] }];
    h.images = [{ src: "a.png", alt: "a", kind: "expression", reveal: "public", label: "Afraid", note: f("the clamp", "unset") }, { src: "b.png", alt: "b", kind: "expression", reveal: "unset", label: "Lying", note: null }];
    const s = visibleCodex(c, { mode: "reader", chapter: 100 }).characters.find((x) => x.id === "char_hero")!;
    expect(s.details).toMatchObject([{ title: "Hair", facts: [{ text: "b" }] }]); expect(s.images).toMatchObject([{ label: "Afraid", note: null }]);
  });
});
