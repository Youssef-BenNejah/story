import { expect, it } from "vitest";
import fs from "node:fs";
import { chaptersWithPictures, facesOf, scenesOf } from "../../src/data/gallery.ts";
import { Codex } from "../../src/data/schema.ts";
import { visibleCodex } from "../../src/data/visibility.ts";

const fact = (text: string, reveal: "public" | "author" | number = 1) => ({ text, status: "confirmed" as const, reveal });
const picture = (src: string, more: object) => ({ src, alt: src, kind: "scene" as const, reveal: 1 as const, label: null, note: null, chapters: [1], onPages: null, people: [], ...more });
const face = { src: "x.webp", alt: "x", kind: "portrait" as const, reveal: "public" as const, label: null, note: null, chapters: [], onPages: null, people: [] };
function sample(): Codex {
  const all = Codex.parse(JSON.parse(fs.readFileSync("D:/Projects/Story/codex/codex.json", "utf8")));
  const [a, b] = all.characters, [p, q] = all.places;
  return { ...all, characters: [{ ...a!, reveal: "public", images: [face] }, { ...b!, reveal: 5, images: [face] }], places: [
    { ...p!, reveal: "public", images: [picture("late", { onPages: "40-42" }), picture("early", { onPages: "9, 50", people: [{ characterId: a!.id, how: fact("here") }, { characterId: b!.id, how: fact("here too") }, { characterId: a!.id, how: fact("a secret", "author") }] }), picture("two", { chapters: [2], reveal: 2 }), picture("model", { chapters: [] })] },
    { ...q!, reveal: "author", images: [picture("hidden", {})] }] };
}
const names = (c: Codex, n: number | null) => scenesOf(c, n).map((s) => s.image.src);

it("puts the pictures of a chapter in the order of its pages", () => {
  const c = sample();
  expect(names(c, 1)).toEqual(["hidden", "early", "late"]); // no page: the opening
  expect(names(c, null)).toEqual(["model"]); expect(chaptersWithPictures(c)).toEqual([1, 2]);
  expect(facesOf(c, scenesOf(c, 1))).toHaveLength(2);
});
it("a reader gets no hidden picture, person, sentence or chapter", () => {
  const c = visibleCodex(sample(), { mode: "reader", chapter: 1 });
  expect(names(c, 1)).toEqual(["early", "late"]); expect(chaptersWithPictures(c)).toEqual([1]);
  expect(scenesOf(c, 1)[0]!.people.map((p) => p.how.text)).toEqual(["here"]);
  expect(facesOf(c, scenesOf(c, 1))).toHaveLength(1);
});
