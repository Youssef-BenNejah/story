// The demo hand lamp: its data, and its drawing. It only tests the 3D page, and is no part of the story.
import type { Spot, Weapon } from "../data/objects.ts";
import type { Fact } from "../data/selectors.ts";

/** Where each part sits, and its outline seen from the front. One unit is 10 cm. */
export type Sketch = Record<string, { at: Spot; d: string; /** Half of its width. */ wide: number }>;
const box = (w: number, h: number) => `M${-w / 2} ${-h / 2}H${w / 2}V${h / 2}H${-w / 2}Z`;
export const LAMP: Sketch = {
  base: { at: [0, 0.06, 0], wide: 0.7, d: box(1.4, 0.12) },
  battery: { at: [0, 0.55, 0], wide: 0.35, d: `${box(0.7, 0.78)}M-.25-.39V-.48H-.08V-.39M.08-.39V-.48H.25V-.39` },
  housing: { at: [0, 0.6, 0], wide: 0.62, d: `${box(1.24, 0.96)}M-.62-.3H.62M-.62.3H.62` },
  switch: { at: [0.68, 0.72, 0], wide: 0.12, d: `${box(0.16, 0.3)}M.08-.08H.18V.08H.08` },
  seal: { at: [0, 1.12, 0], wide: 0.55, d: box(1.12, 0.1) },
  bulb: { at: [0, 1.45, 0], wide: 0.24, d: "M-.14.28V.02C-.3-.1-.24-.38 0-.38S.3-.1.14.02V.28Z" },
  glass: { at: [0, 1.62, 0], wide: 0.44, d: "M-.44.44V-.3Q-.44-.44-.3-.44H.3Q.44-.44.44-.3V.44Z" },
  cage: { at: [0, 1.62, 0], wide: 0.56, d: "M-.56.44V-.44H.56V.44ZM-.56 0H.56M-.2-.44V.44M.2-.44V.44" },
  cap: { at: [0, 2.17, 0], wide: 0.62, d: "M-.62.1V-.02L-.3-.16H.3L.62-.02V.1Z" },
  handle: { at: [0, 2.32, 0], wide: 0.42, d: "M-.42 0C-.42-.62.42-.62.42 0H.32C.32-.46-.32-.46-.32 0Z" },
};
export const SKETCHES: Record<string, Sketch> = { "demo-lamp": LAMP };

const f = (text: string): Fact => ({ text, status: "confirmed", reveal: "author" });
const part = (id: string, name: string, stage: number, explode: Spot, from: string, otherUse: string | null = null, shell = false) => ({ id, name, from: f(from), otherUse: otherUse === null ? null : f(otherUse), stage, explode, shell });
export const demoLamp: Weapon = {
  id: "weapon_demo_lamp", label: "Demo: a hand lamp", name: null, status: "confirmed", reveal: "author", source: "Demo", images: [], sample: true,
  ownerId: null, inventorId: null, groupId: null, inventedInEventId: null, lostInEventId: null, model: "demo-lamp", matchups: [], history: [],
  problem: f("It is dark below deck."), principle: f("One battery, one switch, one bulb."), weakness: f("Everyone can see the light from far away."), dayItFails: f("The day the battery is empty."), usefulOutsideFights: f("It is a lamp, so always."),
  parts: [
    part("handle", "Handle", 0, [0, 2.45, 0], "A bucket"),
    part("cap", "Cap", 1, [0, 2.05, 0], "A paint tin"),
    part("cage", "Wire cage", 2, [1.8, 1.5, 0], "An old deck light"),
    part("glass", "Glass", 3, [-1.8, 1.5, 0], "A jam jar", "One jar less to keep food in", true),
    part("bulb", "Bulb", 4, [0, 1.95, 0], "A boat cabin", "The cabin stays dark"),
    part("seal", "Rubber ring", 5, [0, 1.75, 0], "An engine"),
    part("switch", "Switch", 5, [0.75, 1.45, 0], "A dashboard"),
    part("housing", "Housing", 6, [0, 1.45, 0], "A metal tin", null, true),
    part("battery", "Battery", 7, [0, 0.3, 0], "The radio", "The radio has no power, so nobody can call for help"),
    part("base", "Base plate", 8, [0, 0, 0], "A floor board"),
  ],
};
