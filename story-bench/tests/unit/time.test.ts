import { describe, expect, it } from "vitest";
import { buildGraph, groupOf } from "../../src/board/graph.ts";
import { balanceOf, believedBy, chainOf, dayOf, differences, filterEvents, knowledgeAt, lineUp, saySpan, storyFor, TAG, worldAt } from "../../src/data/time.ts";
import { visibleCodex } from "../../src/data/visibility.ts";
import { bigCodex } from "../big-codex.ts";
import { firstCodex } from "../helpers.ts";

const fact = (text: string, reveal: "public" | "author" | number = "public") => ({ text, status: "confirmed" as const, reveal });
const story = () => { const c = firstCodex(); return { c, event: (id: string) => c.events.find((e) => e.id === id)!, person: (id: string) => c.characters.find((p) => p.id === id)! }; };

describe("dates in words", () => {
  it.each([["Day 0", 0], ["Day 12", 12], ["day 1, 18:00", 1.75], ["3 weeks before", -21], ["1 week before", -7], ["Two days later", 2], ["In winter", null], [null, null]])("%s", (text, day) => expect(dayOf(text)).toBe(day));
  it.each([[1, "1 day"], [14, "2 weeks"], [2, "2 days"], [0.25, "6 hours"], [730, "2 years"]])("%s days", (n, say) => expect(saySpan(n)).toBe(say));
});

describe("the timeline", () => {
  it("keeps the real order, shows known distances, and never guesses an unknown one", () => {
    const { c, event } = story();
    event("event_signs").dateText = fact("3 weeks before"); event("event_birds").dateText = fact("1 week before");
    const line = lineUp(c.events, "days");
    const orders = line.spots.map((s) => s.event.order!);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));
    expect(line.gaps.filter((g) => g.days !== null)).toEqual([expect.objectContaining({ days: 14 })]);
    const known = line.gaps.find((g) => g.days === 14)!;
    expect(known.to - known.from).toBe(14 * 260);
    expect(line.waiting.every((e) => e.order === null)).toBe(true);
    expect(line.waiting.length + line.spots.length).toBe(c.events.length);
  });
  it("never lets two tags cover each other, at every zoom", () => {
    for (const zoom of ["years", "months", "weeks", "days", "hours"] as const) {
      const spots = lineUp(bigCodex().events.map((e, i) => ({ ...e, order: Math.floor(i / 3) })), zoom).spots;
      expect(new Set(spots.map((s) => `${s.x}|${s.lane}|${s.row}`)).size).toBe(spots.length);
      const xs = [...new Set(spots.map((s) => s.x))];
      expect(xs.every((x, i) => i === 0 || x - xs[i - 1]! >= TAG.w)).toBe(true);
    }
  });
  it("finds what is told later than it happens", () => {
    const { c, event } = story();
    event("event_boat").chapters = [9];
    expect([...lineUp(c.events, "weeks").flashbacks]).toEqual(["event_boat"]);
    const at = lineUp(c.events, "weeks").chapters;
    expect(at.map((x) => x.number)).toEqual([1, 9]);
    expect(at[1]!.x).toBeGreaterThan(at[0]!.x);
  });
  it("filters by person, group, place and step", () => {
    const { c, event } = story();
    event("event_dog").structure.classic = "exposition";
    expect(filterEvents(c, { person: "char_dog" }).map((e) => e.id)).toEqual(["event_dog"]);
    expect(filterEvents(c, { step: "exposition" }).map((e) => e.id)).toEqual(["event_dog"]);
    expect(filterEvents(c, { place: "place_sea" }).map((e) => e.id)).toEqual(["event_boat"]);
    expect(filterEvents(c, { arc: "arc_1" }).map((e) => e.id)).toEqual(["event_birds", "event_dog"]);
    expect(filterEvents(c, { group: "group_love" }).length).toBeGreaterThan(0);
  });
  it("follows causes that are written on one side only", () => {
    const { c, event } = story();
    event("event_boat").causeIds = [];
    expect(chainOf(c, event("event_boat")).causes.map((e) => e.id)).toEqual(["event_call"]);
    expect(chainOf(c, event("event_call")).results.map((e) => e.id)).toEqual(["event_boat"]);
  });
});

describe("the story at a chapter", () => {
  it("leaves out what comes later, and keeps what has no chapter", () => {
    const { c, event } = story();
    event("event_mother").chapters = [4];
    c.relations[0]!.fromChapter = 6; c.relations[1]!.toChapter = 2;
    const at3 = worldAt(c, 3);
    expect(at3.events.some((e) => e.id === "event_mother")).toBe(false);
    expect(at3.events.some((e) => e.id === "event_boat")).toBe(true);
    expect(at3.relations).toHaveLength(c.relations.length - 2);
    expect(storyFor(c, { mode: "author" })).toBe(c);
    expect(buildGraph(c, 3).threads.some((t) => t.id === c.relations[0]!.id)).toBe(false);
  });
  it("moves people between groups at the right chapter", () => {
    const { person } = story(), hero = person("char_hero");
    hero.groups = [{ groupId: "group_neighbours", from: null, to: 5, role: null }, { groupId: "group_love", from: 6, to: null, role: null }];
    expect([groupOf(hero, 5), groupOf(hero, 6)]).toEqual(["group_neighbours", "group_love"]);
  });
  it("moves a fact from unknown to known when it is learned", () => {
    const { person } = story(), girl = person("char_girl");
    girl.knows = [{ ...fact("a"), learnsInChapter: 8 }]; girl.doesNotKnow = [{ ...fact("b"), learnsInChapter: 3 }];
    const say = (n: number | null) => { const k = knowledgeAt(girl, n); return [[...k.knows, ...k.learned].map((x) => x.text).join(""), [...k.not, ...k.later].map((x) => x.text).join("")]; };
    expect([say(1), say(3), say(8)]).toEqual([["", "ba"], ["b", "a"], ["ab", ""]]);
  });
  it("compares belief and truth", () => {
    const { c, event } = story();
    event("event_dog").readerBelieves = fact("A happy ending", "author"); event("event_dog").truth = fact("Danger", "author");
    const d = differences(c, 1);
    expect(d.wrong.map((e) => e.id)).toEqual(["event_dog"]);
    expect(d.people.map((p) => p.id)).toContain("char_love");
    expect(believedBy(c, 1).events.find((e) => e.id === "event_dog")!.action.text).toBe("A happy ending");
    expect(believedBy(c, 1).events.some((e) => e.id === "event_boat")).toBe(false);
  });
  it("never tells the reader that a belief is wrong, or how tense a chapter is", () => {
    const { c, event } = story();
    event("event_dog").readerBelieves = fact("X"); c.chapters[0]!.tension = 9; c.chapters[0]!.pages = 40;
    const seen = visibleCodex(c, { mode: "reader", chapter: 100 });
    expect([seen.events.find((e) => e.id === "event_dog")!.readerBelieves, seen.chapters[0]!.tension, seen.chapters[0]!.pages]).toEqual([null, null, null]);
  });
});

it("never tells the reader how sure the author is", () => {
  const seen = visibleCodex(firstCodex(), { mode: "reader", chapter: 100 });
  expect([...JSON.stringify(seen).matchAll(/"status":"([^"]+)"/g)].filter((m) => !["confirmed", "open"].includes(m[1]!))).toEqual([]);
});

it("measures the balance of the saga", () => {
  const { c, event } = story();
  c.storyLines = ["a", "b", "c"].map((n) => ({ ...structuredClone(c.loveStories[0]!), id: `line_${n}`, people: [], truthPiece: null, connectsBy: null, crossesInChapter: null }));
  ["event_boat", "event_silence", "event_mother"].forEach((id, i) => Object.assign(event(id), { chapters: [2, 4], storyLineId: `line_${"abc"[i]}`, people: [{ characterId: "char_love", role: "acts", want: null }] }));
  const b = balanceOf(c);
  expect([b.chapters, b.withHome, b.mostStories]).toEqual([3, 1, 3]);
  expect(b.away.find((a) => a.person.id === "char_hero")!.ago).toBe(3);
  expect(b.never.map((p) => p.id)).toContain("char_mother");
});
