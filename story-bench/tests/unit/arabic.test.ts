import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { linesOf, translator } from "../../src/i18n/say.ts";

const make = () => translator([["Wall", "الجدار"], ["Rex", "ريكس"], ["Ada", "فيولا"], ["The storm", "العاصفة"], ["It rains.", "ينهمر المطر."], ["Chapter {n}", "الفصل {1}"], ["Show {}", "عرض {1}"], ["{} protects {}", "{1| يحمي| تحمي} {2}"]]);
it("reads one text on each line, and leaves notes out", () => { expect(linesOf("// a note => no\nWall => الجدار\r\n\n{}: => {1}:\nno arrow")).toEqual([["Wall", "الجدار"], ["{}:", "{1}:"]]); });
it("translates a text, a number, a name inside a sentence, and facts in a row", () => {
  const { say, missing } = make();
  expect(say("Wall")).toBe("الجدار"); expect(say(" Wall ")).toBe(" الجدار "); expect(say("Chapter 12")).toBe("الفصل 12"); expect(say("Show Rex")).toBe("عرض ريكس");
  expect(say("Rex, Chapter 3")).toBe("ريكس، الفصل 3"); expect(say("The storm. It rains.")).toBe("العاصفة. ينهمر المطر.");
  expect([...missing]).toEqual([]);
});
it("uses the verb of a woman or of a man", () => { const { say } = make(); expect(say("Rex protects Ada")).toBe("ريكس يحمي فيولا"); expect(say("Ada protects Rex")).toBe("فيولا تحمي ريكس"); });
it("keeps an unknown text in English, whole, and remembers it", () => {
  const { say, missing } = make();
  expect(say("Nobody knows this")).toBe("Nobody knows this"); expect(say("Rex, an unknown fact")).toBe("Rex, an unknown fact");
  expect([...missing]).toEqual(["Nobody knows this", "Rex, an unknown fact"]);
});
it("leaves ids, files, numbers and Arabic alone", () => { const { say, missing } = make(); for (const t of ["hint_001", "wiki/world.md", "12", "«تبدأ بحرف V»", ""]) expect(say(t)).toBe(t); expect([...missing]).toEqual([]); });
it("has a place for every piece in the lines of the screens", () => {
  const lines = linesOf(readFileSync("src/i18n/ar.txt", "utf8")), bad: string[] = [];
  for (const [en, ar] of lines) { const pieces = en.match(/\{n?\}/g)?.length ?? 0, used = [...ar.matchAll(/\{(\d)[}|]/g)].map((m) => Number(m[1])); if (used.some((n) => n < 1 || n > pieces) || !ar.trim()) bad.push(en); }
  expect(bad).toEqual([]); expect(lines.length).toBeGreaterThan(900);
});
