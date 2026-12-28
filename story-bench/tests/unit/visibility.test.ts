import { describe, expect, it, test } from "vitest";
import { Codex } from "../../src/data/schema.ts";
import { KINDS, rowsOf } from "../../src/data/selectors.ts";
import { canSee, secrecyNote, visibleCodex, type Reveal, type Viewer } from "../../src/data/visibility.ts";
import { firstCodex, secretTexts } from "../helpers.ts";

const author: Viewer = { mode: "author" };
const reader = (chapter: number): Viewer => ({ mode: "reader", chapter });

test.each<[Reveal, Viewer, boolean]>([
  ["public", author, true], ["author", author, true], ["unset", author, true], [5, author, true],
  ["public", reader(1), true], ["author", reader(999), false], ["unset", reader(999), false],
  [5, reader(4), false], [5, reader(5), true], [5, reader(6), true],
])("canSee(%s, %o) is %s", (reveal, viewer, expected) => expect(canSee(reveal, viewer)).toBe(expected));

describe("the filtered codex", () => {
  it("is complete for the author", () => { const c = firstCodex(); expect(visibleCodex(c, author)).toBe(c); });

  it.each([1, 100])("holds no secret text for a reader at chapter %i", (chapter) => {
    const codex = firstCodex();
    const secrets = secretTexts(codex, chapter);
    expect(secrets.length).toBeGreaterThan(50);
    const seen = JSON.stringify(visibleCodex(codex, reader(chapter))).toLowerCase();
    expect(secrets.filter((s) => seen.includes(JSON.stringify(s).slice(1, -1).toLowerCase()))).toEqual([]);
  });

  it("holds no hidden ID, and still fits the schema", () => {
    const codex = firstCodex();
    const seen = visibleCodex(codex, reader(1));
    expect(Codex.safeParse(seen).success).toBe(true);
    const kept = new Set(Object.values(seen).filter(Array.isArray).flat().map((e) => e.id));
    const gone = Object.values(codex).filter(Array.isArray).flat().map((e) => e.id).filter((id) => !kept.has(id));
    const text = JSON.stringify(seen);
    expect(gone.length).toBeGreaterThan(20);
    expect(gone.filter((id) => text.includes(`"${id}"`))).toEqual([]);
  });

  it("hides the state, not only its note: the mother turning", () => {
    const mother = visibleCodex(firstCodex(), reader(1)).characters.find((c) => c.id === "char_mother")!;
    expect(mother.states.map((s) => s.state)).toEqual(["alive"]);
  });

  it("removes a relation when one end is hidden", () => {
    const codex = firstCodex();
    codex.relations.find((r) => r.id === "rel_008")!.text.reveal = "public";
    expect(visibleCodex(codex, reader(1)).relations.map((r) => r.id)).not.toContain("rel_008");
  });

  it("does not tell the reader that sources and later chapters exist", () => {
    const codex = firstCodex();
    codex.chapters.push({ ...codex.chapters[0]!, id: "chapter_009", number: 9 });
    const seen = visibleCodex(codex, reader(1));
    expect(seen.chapters.map((c) => c.number)).toEqual([1]);
    expect(JSON.stringify(seen)).not.toContain("SECRET");
  });

  it("keeps an arc when only its question is hidden", () => {
    const codex = firstCodex();
    codex.arcs[0]!.question!.reveal = "author";
    const arc = visibleCodex(codex, reader(1)).arcs[0]!;
    expect([arc.id, arc.question]).toEqual(["arc_1", null]);
  });

  it("never gives the reader a secrecy note", () => {
    expect(secrecyNote("unset", reader(1))).toBeNull();
    expect(secrecyNote("unset", author)).toBe("Hidden, chapter not set");
  });
});

it("never lists or counts demo objects", () => {
  const codex = firstCodex();
  codex.characters[0]!.sample = true;
  expect(rowsOf(codex, "characters")).toHaveLength(10);
});

it("has a place on the page for every kind of entity", () => {
  expect(KINDS.map((k) => k.kind).sort()).toEqual(Object.keys(firstCodex()).filter((k) => k !== "version").sort());
});
