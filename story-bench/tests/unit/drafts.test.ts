import { expect, it } from "vitest";
import { beatOf, cluesOf, dogsIn, framesOf, openingOf, pagesIn, papersOf, pictureFor, planOf, wantsOf } from "../../src/data/drafts.ts";
import { PAPERS, PAPERS2 } from "../papers.ts";

const [one] = papersOf(PAPERS);
it("reads parts, pages and lines of a draft", () => {
  expect(one!.draft).toMatchObject({ title: "A Test Title", status: "First draft. Not approved." });
  expect(one!.draft!.parts.map((p) => [p.number, p.title, p.pages.map((x) => x.number)])).toEqual([[1, "THE FIRST PART", [1, 2]], [2, "THE END", [3]]]);
  expect(one!.draft!.parts[0]!.pages[0]!.beats).toEqual([{ kind: "do", text: "A small dock. A sign: OPEN." }, { kind: "say", who: "VIOLA", note: "loud", text: "Hello?" }, { kind: "say", who: "A WOMAN", note: "in French", text: "*Oui.*" }]);
  expect(one!.draft!.parts[1]!.pages[0]!.beats).toEqual([{ kind: "say", who: "RADIO", note: null, text: "kssh" }, { kind: "note", lines: ["*Dear diary.*", "*Bye.*"] }]);
});
it("does not take a sentence for a speaker", () => { for (const t of ["VIOLA has a notebook.", "A line across the flat: Viola first.", "The clock: 16:19."]) expect(beatOf(t).kind).toBe("do"); });
it("reads the plan, and carries a phase on to the next part", () => expect(planOf(one!.blueprint).map((p) => [p.number, p.phase, p.from, p.to, p.result])).toEqual([[1, "introduce", 1, 2, "Silence"], [2, "introduce", 3, 3, "The end"]]));
it("reads clues and their pages", () => { expect(cluesOf(one!.blueprint)[0]).toMatchObject({ id: "1", means: "TEST SECRET", pages: [1, 2], paid: "Day 1" }); expect(pagesIn("10, 38")).toEqual([10, 38]); });
it("gives each person their wish, or keeps the text whole", () => { expect(wantsOf("Viola: an answer. The dog: to sleep")).toEqual([{ who: "Viola", want: "an answer." }, { who: "The dog", want: "to sleep" }]); expect(wantsOf("Peace")).toBeNull(); });
const [two] = papersOf(PAPERS2);
it("reads a narrator, dates and remarks, and a plan without places", () => {
  expect(two!.draft!.parts[0]!.pages[0]!.beats.map((b) => b.kind)).toEqual(["mark", "do", "tell", "tell", "say"]);
  expect(two!.draft!.parts[0]!.pages[1]!.beats[0]).toEqual({ kind: "mark", text: "The narrator is silent.", aside: true });
  expect(openingOf(two!.draft!.parts[0])).toEqual({ when: "Monday. Later", sees: "A small dock." });
  expect(planOf(two!.blueprint)).toMatchObject([{ phase: "introduce", says: "INTRODUCE", title: "the start", from: 1, to: 2, where: "", wants: "Rex: to sleep", happens: "They talk", result: "Silence" }, { phase: "resolve", says: "RESOLVE, wrong note", title: "home" }]);
  expect(two!.blueprint!.sections[0]!.blocks.filter((b) => b.kind === "text")).toHaveLength(2);
  expect([...dogsIn(two!.blueprint)]).toEqual(["Rex"]);
  expect(two!.tests.map((t) => t.title)).toEqual(["The second test", "The first test"]);
});
it("loses no line when it makes frames", () => {
  for (const p of [one!, two!].flatMap((x) => x.draft!.parts).flatMap((x) => x.pages)) expect(framesOf(p.beats).flatMap((f) => [...(f.action ? [f.action] : []), ...f.said.map((s) => s.text), ...(f.note ?? []), ...(f.told ?? []), ...(f.mark ? [f.mark.text] : [])]).length).toBe(p.beats.reduce((n, b) => n + (b.kind === "note" ? b.lines.length : 1), 0));
});
it("uses a picture only when its words fit the place", () => {
  const places = [{ name: null, label: "x", images: [{ src: "a", alt: "The small dock" }] }];
  expect(pictureFor("Dock, morning", places)?.src).toBe("a"); expect(pictureFor("Nowhere, a small room", places)).toBeNull();
});
