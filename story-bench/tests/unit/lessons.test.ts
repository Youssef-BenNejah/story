import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LESSONS, lessonsFor, lessonStep } from "../../src/data/lessons.ts";
import { visibleCodex } from "../../src/data/visibility.ts";
import { firstCodex } from "../helpers.ts";

const open = () => { const c = firstCodex(); for (const e of [...c.rules, ...c.creatures]) { e.reveal = "public"; for (const v of Object.values(e)) if (v && typeof v === "object" && "reveal" in v) (v as { reveal: string }).reveal = "public"; } return c; };
const inCreatures = (c: Parameters<typeof lessonsFor>[0]) => lessonsFor(c, "creatures");
/** The first story, with the rules about hordes that came later. */
const withHordes = () => { const c = firstCodex(); for (const [id, , text] of LESSONS[1]!.facts) if (!c.rules.some((r) => r.id === id)) c.rules.push({ ...c.rules[0]!, id, reveal: "unset", rule: { text, status: "confirmed", reveal: "unset" } }); return c; };
describe("lessons", () => {
  it("shows the horde to me, and to a reader only the lesson made of public rules", () => {
    expect(lessonsFor(withHordes()).map((l) => l.lesson.id)).toEqual(LESSONS.map((l) => l.id));
    expect(lessonsFor(visibleCodex(withHordes(), { mode: "reader", chapter: 100 })).map((l) => l.lesson.id)).toEqual(["missing-part"]);
  });
  it("a page that readers can open holds nothing from the other lessons", () => {
    const words = readFileSync("public/iso/missing-part.html", "utf8").split("window.__COURSE__")[1]!, own = words.slice(0, words.indexOf("</script>"));
    expect(own).not.toMatch(/rock|chemical|colossal|horde|highway/i);
    expect(readFileSync("lessons/figure.js", "utf8") + readFileSync("lessons/missing-part/drawing.js", "utf8")).not.toMatch(/\brock\b|chemical|colossal|horde|highway/i);
  });
  it("has a finished page and says exactly what the story says", () => {
    for (const l of LESSONS) { expect(existsSync(`public/iso/${l.id}.html`)).toBe(true); expect(readFileSync(`public/iso/${l.id}.html`, "utf8")).toContain(l.title); }
    expect(lessonsFor(firstCodex()).map((l) => [l.lesson.id, l.changed])).toEqual([["body-becomes-type", []], ["missing-part", []]]); // the first story had no rules about sound;
  });
  it("is not there for a reader until every fact in it is known", () => {
    expect(inCreatures(visibleCodex(firstCodex(), { mode: "reader", chapter: 100 }))).toEqual([]);
    expect(inCreatures(visibleCodex(open(), { mode: "reader", chapter: 1 }))).toHaveLength(1);
    const late = open(); late.creatures.find((c) => c.id === "creature_fast")!.weakPoint!.reveal = 40;
    expect(inCreatures(visibleCodex(late, { mode: "reader", chapter: 39 }))).toEqual([]);
    expect(inCreatures(visibleCodex(late, { mode: "reader", chapter: 40 }))).toHaveLength(1);
  });
  it("tells me when the story changed after it was made", () => {
    const c = firstCodex(); c.creatures.find((x) => x.id === "creature_rock")!.strength!.text = "Breaks a wombat";
    expect(inCreatures(c)[0]!.changed).toEqual(["Breaks a wombat"]);
  });
  it("points each type at its step", () => { expect(lessonStep(LESSONS[0]!, "creature_fast")).toBe(6); expect(lessonStep(LESSONS[0]!, "creature_classic")).toBeNull(); });
});
