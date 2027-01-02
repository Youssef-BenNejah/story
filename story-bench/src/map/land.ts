// The shape of the land. The street is exact; the land, the coast and the sea around it are only a drawing.
import { climb } from "../data/atlas.ts";

const soft = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const chance = (i: number, j = 0) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), u = soft(0, 1, x - i), v = soft(0, 1, y - j);
  return mix(mix(chance(i, j), chance(i + 1, j), u), mix(chance(i, j + 1), chance(i + 1, j + 1), u), v) * 2 - 1;
}
const hilly = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 9, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 5) * 0.15;

/** From west to east, with the land on the left hand. It follows the lane, the lighthouse and the quay, which have a position. */
export const COAST: [number, number][] = [
  [-12000, 900], [-5200, 420], [-3600, 60], [-2500, 190], [-1500, -60], [-900, 90], [-520, 8], [-300, 66], [-170, 20], [-100, 34], [-62, 10], [-38, 15], [-20, -2], [-8, -1], [13, -5.5], [85, -6], [300, 1], [474, 20], [505, 38],
  [614, 172], [752, 452], [858, 620], [921, 622], [924, 838], [1010, 905], [1290, 940], [1620, 1010], [1990, 980], [2190, 760], [2290, 500], [2470, 330], [2750, 170], [3200, 30], [4100, -260], [5600, -420], [12000, -1200],
];
/** Metres to the coast: more than 0 on land, less than 0 in the water. */
export function inland(e: number, n: number): number {
  let best = Infinity, sign = 1;
  for (let i = 0; i < COAST.length - 1; i++) {
    const [ax, ay] = COAST[i]!, [bx, by] = COAST[i + 1]!, dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((e - ax) * dx + (n - ay) * dy) / (dx * dx + dy * dy))), x = e - ax - t * dx, y = n - ay - t * dy, d = x * x + y * y;
    if (d < best - 1e-9) { best = d; sign = dx * (n - ay) - dy * (e - ax) >= 0 ? 1 : -1; }
  }
  return Math.sqrt(best) * sign;
}
/** Metres above the dock. The sea lies at -1.2. */
export function ground(e: number, n: number, d = inland(e, n)): number {
  if (d < 0) return Math.max(-16, -1.5 + d * 0.16);
  const ridge = n < 106 ? climb(n) : 31.8 + (Math.min(n, 2600) - 106) * 0.078;
  const east = soft(620, 190, e), west = soft(-2600, -500, e), wide = soft(1000, 2300, n);
  const body = ridge * Math.max(mix(0.12, 1, Math.min(east, mix(0.45, 1, west))), wide * 0.85);
  const far = soft(140, 900, Math.hypot(e, n - 60));
  const crest = 1 - Math.abs(hilly(e / 760 + 4, n / 620)) * 2.1, hills = soft(700, 2600, n + hilly(e / 900, n / 900) * 500) * (190 + 330 * crest * soft(0, 500, Math.hypot(e - 40, n - 2056) - 90));
  let h = body + hills * far + hilly(e / 240, n / 240) * 24 * far * soft(500, 1300, n) + hilly(e / 26, n / 26) * 2.2 * soft(16, 40, Math.abs(e));
  // Both sides of the street fall away a little, in terraces with a wall, as on this coast.
  if (Math.abs(e) > 16 && Math.hypot(e, n - 50) < 260) { h -= soft(16, 90, Math.abs(e)) * 5; const t = h / 3.6, k = Math.floor(t); h = mix(h, (k + soft(0.8, 1, t - k)) * 3.6, 0.92 * soft(16, 26, Math.abs(e)) * soft(260, 190, Math.hypot(e, n - 50))); }
  h *= soft(0, mix(7, 70, soft(200, 700, Math.abs(e))), d);
  h = Math.max(0.0, h);
  // Under the steps and the houses the ground is exactly the slope of the street, a little lower so that the stone covers it.
  const street = Math.max(soft(17, 12.5, Math.abs(e)) * soft(-3, 0, n) * soft(118, 108, n), 0);
  h = mix(h, climb(n) - 0.55, street);
  // The lane to the port stays flat. So does the quay.
  if (e > 9 && n < 4) h = mix(h, -0.12, soft(1.5, -1.5, n) * soft(700, 400, e));
  // Behind the wall of the lane the land is as high as the wall.
  if (e > 11.5 && e < 95 && n > -0.6) h = Math.max(h, 4.7 * soft(-0.6, 0.5, n) * soft(95, 80, e) * soft(11.5, 14, e));
  if (e > 700 && e < 1000 && n > 560 && n < 900) h = mix(h, -0.1, soft(150, 90, Math.hypot(e - 850, (n - 725) * 0.8)));
  return h;
}

/** Small cells at the street, wide ones far away. */
/** A phone or a tablet draws the same land with fewer triangles and fewer trees. */
export const LIGHT = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
export const SPREAD = { cells: LIGHT ? 150 : 250, size: 26, far: 9500, middle: 50 };
export const spread = (i: number) => { const u = (i / SPREAD.cells) * 2 - 1, b = Math.asinh(SPREAD.far / SPREAD.size); return SPREAD.size * Math.sinh(b * u); };
const unspread = (x: number) => ((Math.asinh(x / SPREAD.size) / Math.asinh(SPREAD.far / SPREAD.size) + 1) / 2) * SPREAD.cells;
/** The height of the land as it is drawn: flat triangles between the points of the net. A road lies on this, not on the exact ground. */
export function drawnGround(e: number, n: number): number {
  const i = Math.floor(unspread(e)), j = Math.floor(unspread(n - SPREAD.middle)), x0 = spread(i), x1 = spread(i + 1), y0 = spread(j) + SPREAD.middle, y1 = spread(j + 1) + SPREAD.middle, u = (e - x0) / (x1 - x0), v = (n - y0) / (y1 - y0);
  const a = ground(x1, y0), b = ground(x0, y1); if (u + v <= 1) { const o = ground(x0, y0); return o + (a - o) * u + (b - o) * v; }
  const o = ground(x1, y1); return o + (b - o) * (1 - u) + (a - o) * (1 - v);
}
/** Metres from a point to a line of points. */
export const beside = (points: { e: number; n: number }[], e: number, n: number) => points.reduce((best, a, i) => { const b = points[i + 1]; if (!b) return best; const dx = b.e - a.e, dy = b.n - a.n, t = Math.min(1, Math.max(0, ((e - a.e) * dx + (n - a.n) * dy) / (dx * dx + dy * dy))); return Math.min(best, Math.hypot(e - a.e - t * dx, n - a.n - t * dy)); }, Infinity);
/** A way that follows the ground. */
export function drape(points: { e: number; n: number }[], gap: number): { e: number; n: number; h: number }[] {
  return points.flatMap((a, i) => { const b = points[i + 1]; if (!b) return [{ ...a, h: ground(a.e, a.n) }]; const k = Math.max(1, Math.round(Math.hypot(a.e - b.e, a.n - b.n) / gap)); return Array.from({ length: k }, (_, j) => { const e = mix(a.e, b.e, j / k), n = mix(a.n, b.n, j / k); return { e, n, h: ground(e, n) }; }); });
}
