import { describe, expect, it } from "vitest";
import { fiveRules, hasFigure, lostAt, matchupsOf, movedBy, toolsOf, weakSpot, type Weapon } from "../../src/data/objects.ts";
import { visibleCodex } from "../../src/data/visibility.ts";
import { demoLamp, SKETCHES } from "../../src/objects/lamp.ts";
import { JOINTS, poseOf } from "../../src/three/pose.ts";
import { rigOf, type Bone, type Piece } from "../../src/three/rig.ts";
import { firstCodex } from "../helpers.ts";

const fact = (text: string, reveal: "public" | "author" | "unset" | number = "public") => ({ text, status: "confirmed" as const, reveal });
const story = (change: Partial<Weapon> = {}) => { const c = firstCodex(), w = c.weapons[0]!; Object.assign(w, change); return { c, w }; };
const reader = (c: ReturnType<typeof firstCodex>, chapter = 5) => visibleCodex(c, { mode: "reader", chapter });

describe("taking apart", () => {
  const parts = demoLamp.parts;
  it("starts together and ends fully apart", () => {
    for (const p of parts) { expect(movedBy(p, parts, 0).every((v) => v === 0)).toBe(true); expect(movedBy(p, parts, 1)).toEqual(p.explode); }
  });
  it("moves the first stage first, and never moves a part back", () => {
    const handle = parts.find((p) => p.id === "handle")!, battery = parts.find((p) => p.id === "battery")!;
    expect(movedBy(handle, parts, 0.2)[1]).toBeCloseTo(handle.explode[1]);
    expect(movedBy(battery, parts, 0.2)[1]).toBe(0);
    for (const p of parts) for (let i = 1; i <= 50; i++) expect(movedBy(p, parts, i / 50)[1]).toBeGreaterThanOrEqual(movedBy(p, parts, (i - 1) / 50)[1]);
  });
  it("works with one stage", () => expect(movedBy({ stage: 3, explode: [0, 2, 0] }, [{ stage: 3 }], 0.5)[1]).toBe(1));
  it("has a drawing for every part", () => expect(Object.keys(SKETCHES[demoLamp.model!]!).sort()).toEqual(parts.map((p) => p.id).sort()));
});

describe("the tool wall", () => {
  it("never shows the demo as a tool, and filters", () => {
    const { c, w } = story({ matchups: [{ creatureId: "creature_rock", effect: "strong", why: fact("x") }] });
    c.weapons.push(demoLamp);
    expect(toolsOf(c, null).map((x) => x.id)).toEqual([w.id]);
    expect(toolsOf(c, null, { against: "creature_rock" })).toHaveLength(1);
    expect(toolsOf(c, null, { against: "creature_classic" })).toHaveLength(0);
    expect(toolsOf(c, null, { owner: "char_nobody" })).toHaveLength(0);
  });
  it("knows from which chapter a weapon is lost", () => {
    const { c, w } = story({ lostInEventId: "event_dog" });
    c.events.find((e) => e.id === "event_dog")!.chapters = [4];
    expect([null, 3, 4, 9].map((n) => lostAt(c, w, n) !== null)).toEqual([false, false, true, true]);
    expect(toolsOf(c, 4, { use: "used" })).toHaveLength(0);
    expect(toolsOf(c, 4, { use: "lost" })).toHaveLength(1);
  });
  it("counts the five rules, and asks about every zombie type except animals", () => {
    const { c, w } = story();
    expect(fiveRules(w).map((r) => r.done)).toEqual([w.problem, w.parts.length || null, w.principle, w.weakness, w.dayItFails].map(Boolean));
    expect(matchupsOf(c, w).map((m) => m.creature.id)).not.toContain("creature_animals");
    expect(matchupsOf(c, w).every((m) => m.effect === "unknown")).toBe(true);
  });
});

describe("what a reader may know about objects", () => {
  const part = (id: string, reveal: "public" | "author") => ({ ...demoLamp.parts[0]!, id, name: `Zyx ${id}`, from: fact("Zyx from", reveal), otherUse: null });
  it("hides an effect without its reason, and the event of a hidden loss", () => {
    const { c } = story({ lostInEventId: "event_boat", matchups: [{ creatureId: "creature_classic", effect: "dangerous", why: fact("Zyx why", "author") }, { creatureId: "creature_classic", effect: "weak", why: null }] });
    const w = reader(c).weapons[0]!;
    expect(w.matchups).toEqual([]);
    expect(w.lostInEventId).toBeNull();
  });
  it("shows no model while one part is hidden", () => {
    const { c, w } = story({ model: "demo-lamp", parts: [part("a", "public"), part("b", "author")] });
    expect(reader(c).weapons[0]).toMatchObject({ model: null, parts: [] });
    w.parts = [part("a", "public")];
    expect(reader(c).weapons[0]!.parts).toHaveLength(1);
  });
  it("never shows the demo", () => { const { c } = story(); c.weapons.push(demoLamp); expect(JSON.stringify(reader(c, 999))).not.toContain("hand lamp"); });
  it("lights a weak point only when it is known", () => {
    const { c } = story(), type = (x: typeof c, id: string) => x.creatures.find((k) => k.id === id);
    expect(weakSpot(c, type(c, "creature_rock")!)?.at).toBe("joints");
    c.rules.push({ ...structuredClone(c.rules[0]!), id: "rule_test_brain", area: "zombies", reveal: "public", rule: fact("Destroy the brain.", "author") });
    expect(weakSpot(c, type(c, "creature_classic")!)?.at).toBe("head");
    expect(weakSpot(reader(c), type(reader(c), "creature_classic")!)).toBeNull();
  });
  it("lights only a place that the story gives", () => {
    const { c } = story(), at = (id: string) => weakSpot(c, c.creatures.find((k) => k.id === id)!)?.at;
    expect(["creature_chemical", "creature_fast", "creature_crowd", "creature_whale", "creature_animals"].map(at)).toEqual(["soaked", "body", undefined, undefined, undefined]);
  });
  it("has a figure for every type except animals, and none before the reader knows what happened", () => {
    const { c } = story();
    expect(c.creatures.filter((k) => !hasFigure(k)).map((k) => k.model)).toEqual(["animal"]);
    c.creatures.forEach((k) => { k.reveal = "public"; });
    expect(reader(c).creatures.filter(hasFigure).map((k) => k.model)).toEqual(["classic"]);
  });
});

describe("the wooden figure", () => {
  it("only Fast becomes thinner and longer, and what grew or dripped is gone at 0", () => {
    const pieces = (b: Bone): Piece[] => [...b.pieces, ...b.kids.flatMap(pieces)], thigh = (t: "human" | "rock" | "fast") => pieces(rigOf(t, 1)).find((p) => p.geo === "thigh")!.size!;
    expect(thigh("rock")).toEqual(thigh("human"));
    expect(thigh("fast")[0]).toBeLessThan(0.7); expect(thigh("fast")[1]).toBeGreaterThan(1);
    for (const t of ["classic", "rock", "chemical"] as const) { expect(pieces(rigOf(t, 0))).toEqual(pieces(rigOf("human", 0))); expect(pieces(rigOf(t, 1)).some((p) => p.kind === "grown" || p.kind === "wet")).toBe(true); }
  });
  it("is a normal person at 0, whatever the type", () => { for (const t of ["classic", "rock", "chemical", "fast"] as const) expect(poseOf(t, 0)).toEqual(poseOf("human", 0)); });
  it("walks in a loop without a jump, and Rock never bends its knees", () => {
    for (const t of ["human", "classic", "rock", "chemical", "fast"] as const) for (const j of JOINTS) poseOf(t, 1, 0)[j].forEach((v, i) => expect(poseOf(t, 1, 0.99999)[j][i]).toBeCloseTo(v, 2));
    for (let i = 0; i < 20; i++) expect(poseOf("rock", 1, i / 20).kneeL[0]).toBe(0);
  });
});
