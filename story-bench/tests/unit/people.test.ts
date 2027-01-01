import { describe, expect, it } from "vitest";
import { castOf, decidedOf, FIELDS, lifeEvents, sectionsOf, tiesOf, valueOf } from "../../src/data/people.ts";
import { add, CONFLICT, replace, swap, toFront } from "../../src/data/useCodex.ts";
import { visibleCodex, type Viewer } from "../../src/data/visibility.ts";
import { firstCodex } from "../helpers.ts";

const reader = (chapter: number): Viewer => ({ mode: "reader", chapter });
const fact = (text: string, reveal: "public" | "author" | "unset" | number = "public") => ({ text, status: "confirmed" as const, reveal });
const who = (id: string, c = firstCodex()) => c.characters.find((p) => p.id === id)!;

describe("a person's page", () => {
  it("knows every field of every person", () => {
    for (const p of firstCodex().characters) for (const f of FIELDS) { const v = valueOf(p, f); expect(v, f.label).not.toBeUndefined(); expect(Array.isArray(v), f.label).toBe(f.list); }
  });
  it("counts 22 fields, and an open fact is not decided", () => {
    const c = firstCodex(), hero = who("char_hero", c);
    const before = decidedOf(c, hero);
    expect(before.all).toBe(22);
    hero.fear = { ...fact("x"), status: "open" };
    expect(decidedOf(c, hero).done).toBe(before.done);
    hero.fear = fact("x");
    expect(decidedOf(c, hero).done).toBe(before.done + 1);
  });
  it("counts an answer of the sheet without a link, also when it is None", () => {
    const c = firstCodex(), girl = who("char_girl", c), before = decidedOf(c, girl).done;
    girl.answers.weapon = fact("None, she's a child"); girl.answers.love = { ...fact("x"), status: "open" };
    expect(decidedOf(c, girl)).toEqual({ done: before + 1, all: 22 });
    girl.answers.family = fact("Her mother"); // already counted by a link
    expect(decidedOf(c, girl).done).toBe(before + 1);
  });
  it("keeps a secret answer from the reader", () => {
    const c = firstCodex(), dad = who("char_father", c);
    dad.answers.state = fact("Alive somewhere", "author"); dad.answers.weapon = fact("None");
    const seen = visibleCodex(c, reader(9)).characters.find((p) => p.id === "char_father")!;
    expect(seen.answers.state).toBeNull(); expect(seen.answers.weapon?.text).toBe("None");
  });
  it("says each tie in words, in the right direction, for both ends", () => {
    const words = (id: string) => tiesOf(firstCodex(), id).map((t) => t.words);
    expect(words("char_hero")).toContain("The Hero protects The Girl");
    expect(words("char_girl")).toContain("The Hero protects The Girl");
    expect(words("char_friend")).toContain("The Friend and The Hero: friends");
  });
  it("puts events in real order, and undated ones last", () => {
    const orders = lifeEvents(firstCodex(), "char_hero").map((e) => e.order);
    const dated = orders.filter((o) => o !== null);
    expect(dated).toEqual([...dated].sort((a, b) => a - b));
    expect(orders.slice(dated.length).every((o) => o === null)).toBe(true);
  });
  it.each(["group", "importance", "chapter", "decided"] as const)("sorting by %s loses nobody", (sort) => {
    const c = firstCodex(), rows = castOf(c, null);
    expect(sectionsOf(c, rows, sort).flatMap((s) => s.rows.map((r) => r.person.id)).sort()).toEqual(c.characters.map((p) => p.id).sort());
  });
});

describe("what a reader gets of a person", () => {
  it("never a picture that is not revealed", () => {
    const c = firstCodex();
    who("char_girl", c).images = (["unset", "author", 5, "public"] as const).map((reveal, i) => ({ src: `char_girl/${i}.png`, alt: `p${i}`, kind: "portrait" as const, reveal, label: null, note: null, chapters: [], onPages: null, people: [] }));
    expect(who("char_girl", visibleCodex(c, reader(1))).images.map((i) => i.src)).toEqual(["char_girl/3.png"]);
    expect(who("char_girl", visibleCodex(c, reader(5))).images).toHaveLength(2);
  });
  it("never the chapter in which something will end or be learned", () => {
    const c = firstCodex(), hero = who("char_hero", c);
    hero.groups[0]!.to = 40;
    hero.knows = [{ ...fact("learns later"), learnsInChapter: 30 }];
    hero.doesNotKnow = [{ ...fact("learned early"), learnsInChapter: 2 }];
    c.relations[0]!.toChapter = 40;
    const seen = visibleCodex(c, reader(3)), h = who("char_hero", seen);
    expect([h.groups[0]!.to, seen.relations[0]!.toChapter]).toEqual([null, null]);
    expect(h.knows.map((k) => k.text)).toEqual(["learned early"]);
    expect(h.doesNotKnow).toEqual([{ ...fact("learns later"), learnsInChapter: null }]);
  });
  it("never that somebody is one of the hidden people", () => {
    const c = firstCodex();
    who("char_girl", c).lossAndGain = { loss: fact("a"), gain: null, price: null };
    expect(who("char_girl", visibleCodex(c, reader(100))).lossAndGain).toBeNull();
  });
});

describe("saving never loses somebody else's work", () => {
  const a = fact("a"), b = fact("b"), c = fact("c");
  it("refuses to replace a value that changed", () => {
    expect(replace(["fear"], null, a).next(null)).toEqual(a);
    expect(replace(["fear"], null, a).next(b)).toBe(CONFLICT);
  });
  it("changes one item and keeps the newer neighbours", () => {
    expect(swap(["likes"], b, c).next([a, b])).toEqual([a, c]);
    expect(swap(["likes"], b, null).next([a, b, c])).toEqual([a, c]);
    expect(swap(["likes"], b, c).next([a])).toBe(CONFLICT);
    expect(add(["likes"], c).next([a, b])).toEqual([a, b, c]);
    expect(toFront(["images"], c).next([a, b, c])).toEqual([c, a, b]);
  });
});
