// How a hand moves the map. Only numbers here: where the camera looks, and where it goes after a drag, a pinch or a turn of the wheel.

/** The camera looks at a point on the ground (`e`, `n`) from `far` metres away. `turn` goes round, `tilt` 0 is straight down. */
export type View = { e: number; n: number; far: number; turn: number; tilt: number };
export const LIMIT = { near: 9, far: 9500, flat: 0.02, low: 1.52, west: -6000, east: 7500, south: -5000, north: 6500 };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** From far away the middle stays nearer to the city, so that I never end up looking past the edge of the land. */
export const inside = (v: View): View => ({ e: clamp(v.e, LIMIT.west + v.far * 0.5, LIMIT.east - v.far * 0.5), n: clamp(v.n, LIMIT.south + v.far * 0.35, LIMIT.north - v.far * 0.45), far: clamp(v.far, LIMIT.near, LIMIT.far), turn: v.turn, tilt: clamp(v.tilt, LIMIT.flat, LIMIT.low) });

/** Half the angle of the camera, as a slope, and the height of the picture in points. */
export type Lens = { slope: number; height: number };
/** Metres for one point of the screen, in the middle of the picture. */
const scale = (v: View, l: Lens) => (2 * v.far * l.slope) / l.height;
/** The ground follows my finger. */
export function pan(v: View, x: number, y: number, l: Lens): View {
  const m = scale(v, l), right = -x * m, ahead = (y * m) / Math.max(0.35, Math.cos(v.tilt));
  return inside({ ...v, e: v.e + Math.cos(v.turn) * right - Math.sin(v.turn) * ahead, n: v.n + Math.sin(v.turn) * right + Math.cos(v.turn) * ahead });
}
/** The ground under a point of the screen, counted from the middle. The sky gives no point. */
export function under(v: View, x: number, y: number, l: Lens): { e: number; n: number } | null {
  const k = l.slope / (l.height / 2), s = Math.sin(v.tilt), c = Math.cos(v.tilt), up = -y * k, side = x * k, fall = c - up * s;
  if (fall < 0.05) return null;
  const t = (v.far * c) / fall, ahead = t * (s + up * c) - v.far * s, right = t * side;
  if (Math.hypot(ahead, right) > v.far * 3) return null;
  return { e: v.e + Math.cos(v.turn) * right - Math.sin(v.turn) * ahead, n: v.n + Math.sin(v.turn) * right + Math.cos(v.turn) * ahead };
}
/** Closer (`by` under 1) or farther. The point under my finger stays there. At the closest distance the map still walks towards it. */
export function zoom(v: View, by: number, x: number, y: number, l: Lens): View {
  const far = clamp(v.far * by, LIMIT.near, LIMIT.far), at = under(v, x, y, l), k = far / v.far; if (!at) return inside({ ...v, far });
  const keep = by < 1 && far === LIMIT.near ? Math.min(k, 0.85) : k;
  return inside({ ...v, far, e: at.e + (v.e - at.e) * keep, n: at.n + (v.n - at.n) * keep });
}
/** Turns round the point under my fingers. */
export function spin(v: View, by: number, x: number, y: number, l: Lens): View {
  const at = under(v, x, y, l) ?? v, c = Math.cos(by), s = Math.sin(by), e = v.e - at.e, n = v.n - at.n;
  return inside({ ...v, turn: v.turn + by, e: at.e + e * c - n * s, n: at.n + e * s + n * c });
}
export const lean = (v: View, by: number): View => inside({ ...v, tilt: v.tilt + by });

type Finger = { x: number; y: number };
type Hand = { view: () => View; go: (v: View) => void; lens: () => Lens; /** The middle of the picture on the screen. */ middle: () => Finger; begin: () => void; glide: (x: number, y: number) => void; on: () => boolean };
/** Mouse, pen and fingers on the map. Every finger is counted here, and a lost one is forgotten, so the map can never wait for a finger that is gone. */
export function listen(box: HTMLElement, hand: Hand): () => void {
  const fingers = new Map<number, Finger>(); let mode: "wait" | "pan" | "turn" | "two" | "lean" | "two?" | null = null, from: Finger = { x: 0, y: 0 }, last = { x: 0, y: 0, t: 0 }, speed = { x: 0, y: 0 }, pair: [Finger, Finger] | null = null, tap = { x: 0, y: 0, t: 0 };
  const mine = (e: Event) => (e.target as Element | null)?.closest?.(".map-world, .map-pins") && hand.on(), now = () => [...fingers.values()].slice(0, 2).map((f) => ({ ...f })) as [Finger, Finger];
  const forget = () => { fingers.clear(); mode = null; pair = null; };
  const away = (f: Finger): [number, number] => { const m = hand.middle(); return [f.x - m.x, f.y - m.y]; };
  const down = (e: PointerEvent) => {
    if (!mine(e)) return; if (e.isPrimary || e.pointerType === "mouse") forget();
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); from = { x: e.clientX, y: e.clientY }; last = { ...from, t: e.timeStamp }; speed = { x: 0, y: 0 };
    if (e.pointerType === "mouse" && e.button === 1) e.preventDefault();
    if (fingers.size >= 2) { mode = "two?"; pair = now(); hand.begin(); for (const id of fingers.keys()) hold(id); } else mode = "wait";
  };
  // From here on, the drag belongs to the map, also when it began on a picture. A tap is never touched.
  const hold = (id: number) => { try { box.setPointerCapture(id); } catch { /* this finger is already gone */ } };
  const move = (e: PointerEvent) => {
    const f = fingers.get(e.pointerId); if (!f || !mode) return;
    if (e.pointerType === "mouse" && e.buttons === 0) { forget(); return; }
    const x = e.clientX - f.x, y = e.clientY - f.y;
    if (mode === "wait") { if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < (e.pointerType === "mouse" ? 4 : 7)) return; mode = e.pointerType === "mouse" && (e.buttons & 6 || e.ctrlKey || e.shiftKey || e.metaKey) ? "turn" : "pan"; hand.begin(); hold(e.pointerId); }
    f.x = e.clientX; f.y = e.clientY; const v = hand.view(), l = hand.lens();
    if (mode === "pan") { hand.go(pan(v, x, y, l)); const t = Math.max(8, e.timeStamp - last.t), quick = (d: number, old: number) => clamp(old * 0.6 + (d / t) * 0.4, -1.2, 1.2); speed = { x: quick(x, speed.x), y: quick(y, speed.y) }; last = { x: f.x, y: f.y, t: e.timeStamp }; return; }
    if (mode === "turn") { hand.go(lean({ ...v, turn: v.turn - x * 0.0065 }, -y * 0.005)); return; }
    const [a, b] = now(), [p, q] = pair!; if (!b) return;
    if (mode === "two?") { // both fingers up or down together: the map leans. Anything else moves, turns and zooms.
      const da = { x: a.x - p.x, y: a.y - p.y }, db = { x: b.x - q.x, y: b.y - q.y }; if (Math.max(Math.hypot(da.x, da.y), Math.hypot(db.x, db.y)) < 9) return;
      const upright = (d: Finger) => Math.abs(d.y) > Math.abs(d.x) * 1.4, level = Math.abs(p.y - q.y) < Math.abs(p.x - q.x) * 1.2;
      if (level && upright(Math.abs(da.y) > Math.abs(db.y) ? da : db)) { if (Math.min(Math.abs(da.y), Math.abs(db.y)) < 3) { if (Math.max(Math.abs(da.y), Math.abs(db.y)) < 22) return; mode = "two"; } else mode = da.y * db.y > 0 ? "lean" : "two"; } else mode = "two";
    }
    pair = [a, b]; if (mode === "lean") { hand.go(lean(v, -((a.y + b.y - p.y - q.y) / 2) * 0.006)); return; }
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, old = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, wide = Math.hypot(a.x - b.x, a.y - b.y), was = Math.hypot(p.x - q.x, p.y - q.y), by = Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(q.y - p.y, q.x - p.x), at = away(mid);
    hand.go(spin(zoom(pan(v, mid.x - old.x, mid.y - old.y, l), was > 8 && wide > 8 ? was / wide : 1, ...at, l), Math.atan2(Math.sin(by), Math.cos(by)), ...at, l));
  };
  const up = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId)) return;
    if (fingers.size === 1) { mode = "pan"; pair = null; last = { ...now()[0], t: e.timeStamp }; speed = { x: 0, y: 0 }; return; }
    if (fingers.size) { pair = now(); return; }
    if (mode === "pan" && e.type === "pointerup" && e.timeStamp - last.t < 60 && Math.hypot(speed.x, speed.y) > 0.15) hand.glide(speed.x, speed.y);
    if (mode === "wait" && e.type === "pointerup" && (e.target as Element).closest(".map-world")) { // two quick taps: closer
      if (e.timeStamp - tap.t < 320 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 28) { hand.begin(); hand.go(zoom(hand.view(), 0.5, ...away({ x: e.clientX, y: e.clientY }), hand.lens())); tap.t = 0; } else tap = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    }
    mode = null;
  };
  const wheel = (e: WheelEvent) => { if (!mine(e)) return; e.preventDefault(); hand.begin(); const d = clamp(e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), -300, 300); hand.go(zoom(hand.view(), Math.exp(d * (e.ctrlKey ? 0.008 : 0.0021)), ...away({ x: e.clientX, y: e.clientY }), hand.lens())); };
  const stop = (e: Event) => { if (mine(e)) e.preventDefault(); };
  const all: [string, (e: never) => void][] = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["wheel", wheel], ["contextmenu", stop], ["gesturestart", stop], ["auxclick", stop], ["dragstart", stop]];
  for (const [name, f] of all) box.addEventListener(name, f as EventListener, { passive: false });
  addEventListener("blur", forget); document.addEventListener("visibilitychange", forget);
  return () => { for (const [name, f] of all) box.removeEventListener(name, f as EventListener); removeEventListener("blur", forget); document.removeEventListener("visibilitychange", forget); };
}
