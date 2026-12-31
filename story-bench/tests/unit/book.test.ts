import { describe, expect, it } from "vitest";
import { bookOf, lastOpen, openAt, pageOf, sidesOf, whereIs, wordsOf } from "../../src/data/book.ts";
import { papersOf } from "../../src/data/drafts.ts";
import { FINALS } from "../papers.ts";

const [one] = papersOf(FINALS), book = one!.book!;
describe("the final versions", () => {
  it("belong to the chapter of their file name", () => { expect(one!.number).toBe(1); expect(one!.manga!.title).toBe("A Test Title"); expect(one!.manga!.parts[0]!.pages).toHaveLength(1); expect(one!.draft!.parts).toHaveLength(2); });
  it("stay empty when there is no file", () => { const [p] = papersOf([{ path: "chapters/02-draft.md", text: "# Two" }]); expect(p!.book).toBeNull(); expect(p!.manga).toBeNull(); });
});
describe("bookOf", () => {
  it("reads the title, the parts, the scenes, a notebook and the end", () => {
    expect(book.title).toBe("A Test Title");
    expect(book.parts).toEqual([{ number: 1, title: "The First Part" }, { number: 2, title: "The Second Part" }]);
    expect(book.items.map((i) => i.kind).filter((k, i, all) => k !== all[i - 1])).toEqual(["head", "text", "break", "text", "head", "text", "note", "end"]);
    expect(book.items.filter((i) => i.kind === "note")).toHaveLength(2);
  });
  it("keeps every word and its style", () => {
    const text = 'He said *"No, wait,"* and **ran**.';
    expect(wordsOf(text).map((w) => w.t).join("")).toBe('He said "No, wait," and ran.');
    expect(wordsOf(text).filter((w) => w.style).map((w) => [w.t.trim(), w.style])).toEqual([['"No,', "em"], ["wait,\"", "em"], ["ran", "strong"]]);
  });
  it("reads Windows line ends, and a file without parts", () => { expect(bookOf("# Chapter 3: X\r\n\r\nOne\r\ntwo.\r\n").items).toEqual([{ kind: "text", words: [{ t: "One " }, { t: "two." }], opens: "part" }]); });
});
describe("the sheets", () => {
  it("an open book always closes: every page has a back", () => {
    for (let n = 1; n < 9; n++) { const s = sidesOf(n, true); expect(s.length % 2).toBe(0); expect(s.at(-1)!.kind).toBe("back"); expect(openAt(s, 0, true)).toEqual([undefined, { kind: "cover" }]); expect(openAt(s, lastOpen(s, true), true)).toEqual([{ kind: "back" }, undefined]); }
  });
  it("finds a page again, on one side or on two", () => {
    for (const wide of [true, false]) { const s = sidesOf(7, wide); for (let p = 0; p < 7; p++) expect(openAt(s, whereIs(s, p, wide), wide)).toContainEqual({ kind: "page", page: p }); }
  });
  it("a bookmark finds the page that holds its word", () => {
    const pages = [[{ item: 0, from: 0, to: 9 }], [{ item: 0, from: 9, to: 20 }, { item: 1, from: 0, to: 5 }], [{ item: 2, from: 0, to: 5 }]];
    expect([pageOf(pages, 0, 3), pageOf(pages, 0, 9), pageOf(pages, 1, 4), pageOf(pages, 2, 0), pageOf(pages, 99, 0)]).toEqual([0, 1, 1, 2, 2]);
  });
});
