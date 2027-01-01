// The same map without 3D: drawn lines from the same positions, for a browser that cannot show 3D, and for who prefers it.
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { boxOf, type Atlas, type Stop } from "../data/atlas.ts";
import { COAST } from "./land.ts";

const STREET = { e0: -45, e1: 45, n0: -22, n1: 116 }, CITY = { e0: -1500, e1: 3700, n0: -900, n1: 2500 };
type Frame = typeof STREET;
const wide = (f: Frame) => f.e1 - f.e0, tall = (f: Frame) => f.n1 - f.n0;
const coast = (f: Frame, grow: number) => `M${COAST.map(([e, n]) => `${e} ${-n}`).join("L")}L${f.e1 + grow} ${-f.n0 + grow}L${f.e0 - grow} ${-f.n0 + grow}Z`;

export function FlatMap({ atlas, night, before, pin }: { atlas: Atlas; night: boolean; before: boolean; pin: (s: Stop, style: React.CSSProperties) => ReactNode }) {
  const near = atlas.stops.filter((s) => !s.far), far = atlas.stops.filter((s) => s.far && s.at.n > CITY.n0);
  const at = (s: Stop, f: Frame) => ({ left: `${((s.at.e - f.e0) / wide(f)) * 100}%`, top: `${((f.n1 - s.at.n) / tall(f)) * 100}%` });
  // The sign of a house stands outside its row, and a line leads to the exact point.
  const beside = (s: Stop): React.CSSProperties => { if (!s.house) return at(s, STREET); const b = houses.find((h) => h.id === s.house), e = !b ? s.at.e : s.at.e < 0 ? b.e0 - 2 : b.e1 + 2; return { ...at({ ...s, at: { ...s.at, e } }, STREET), "--stem": `${(Math.abs(e - s.at.e) / wide(STREET)) * 100}cqw`, "--lean": s.at.e < 0 ? "0rad" : "3.1416rad" } as React.CSSProperties; };
  const houses = useMemo(() => atlas.buildings.map((b) => ({ ...boxOf(b), id: b.id, wall: b.wall })), [atlas]);
  const root = useRef<HTMLDivElement>(null);
  // A name goes to the right, to the left or under its sign, never over another name. If nothing is free, it waits for the pointer.
  useLayoutEffect(() => {
    const place = () => { for (const part of root.current!.querySelectorAll(".flat-part")) {
      const box = part.getBoundingClientRect(), pins = [...part.querySelectorAll<HTMLElement>(".map-pin")].map((el) => ({ el, b: el.getBoundingClientRect(), w: el.querySelector<HTMLElement>(".pin-name")!.offsetWidth })), taken = pins.map(({ b }) => [b.left, b.top, b.right, b.bottom] as const) as (readonly [number, number, number, number])[];
      for (const { el, b, w } of pins) {
        const y = (b.top + b.bottom) / 2, x = (b.left + b.right) / 2, r: [string, readonly [number, number, number, number]] = ["right", [b.right + 2, y - 13, b.right + w + 4, y + 13]], l: typeof r = ["left", [b.left - w - 4, y - 13, b.left - 2, y + 13]], u: typeof r = ["under", [x - w / 2, b.bottom + 2, x + w / 2, b.bottom + 29]];
        const good = (el.style.getPropertyValue("--lean") === "0rad" ? [l, r, u] : [r, l, u]).find(([, q]) => q[0] >= box.left && q[2] <= box.right && !taken.some((t) => q[0] < t[2] && t[0] < q[2] && q[1] < t[3] && t[1] < q[3]));
        el.dataset.name = good ? good[0] : "off"; if (good) taken.push(good[1]);
      }
    } };
    const watch = new ResizeObserver(place); watch.observe(root.current!); document.fonts.ready.then(() => root.current && place()); return () => watch.disconnect();
  }, [atlas]);
  return (
    <div ref={root} className="flat" data-night={night}>
      <div className="flat-part" style={{ aspectRatio: `${wide(STREET)} / ${tall(STREET)}` }}>
        <svg viewBox={`${STREET.e0} ${-STREET.n1} ${wide(STREET)} ${tall(STREET)}`} aria-hidden="true">
          <path className="flat-sea" d={coast(STREET, 20)} />
          <path className="flat-stone" d="M-1 0H12V13H-1ZM-7.6-.5H-6.5V13H-7.6ZM2.5-54H9.6V-46H2.5Z" />
          {before && <path className="flat-boat" d="M-3.1 3.5q1.3 2 1 7h-2q-.3-5 1-7Z" />}
          {houses.map((h) => <g key={h.id} className="flat-house" data-wall={h.wall}><rect x={h.e0} y={-h.n1} width={h.e1 - h.e0} height={h.n1 - h.n0} /><path d={`M${(h.e0 + h.e1) / 2} ${-h.n1}V${-h.n0}`} /></g>)}
          <rect className="flat-steps" x="-2.5" y="-106" width="5" height="106" /><path className="flat-lines" d={Array.from({ length: 212 }, (_, i) => `M-2.5 ${-(i + 1) / 2}H2.5`).join("")} /><rect className="flat-bricks" x="-.4" y="-106" width=".8" height="106" />
          {atlas.lines.filter((l) => l.id === "lane" || l.id === "funicular").map((l) => { const d = `M${l.points.map((p) => `${p.e} ${-p.n}`).join("L")}`; return <g key={l.id} className={l.id === "lane" ? "flat-road" : "flat-track"}><path d={d} /><path d={d} /></g>; })}
          {atlas.lines.filter((l) => ["hill-path", "narrow-road"].includes(l.id)).map((l) => <path key={l.id} className="flat-way" d={`M${l.points.map((p) => `${p.e} ${-p.n}`).join("L")}`} />)}
        </svg>
        {near.map((s) => pin(s, beside(s)))}
      </div>
      <div className="flat-part flat-city" style={{ aspectRatio: `${wide(CITY)} / ${tall(CITY)}` }}>
        <svg viewBox={`${CITY.e0} ${-CITY.n1} ${wide(CITY)} ${tall(CITY)}`} aria-hidden="true">
          <path className="flat-sea" d={coast(CITY, 900)} />
          {[[-700, 1700], [300, 2200], [1300, 1900], [2700, 2050], [-1200, 1100]].map(([e, n]) => <path key={e} className="flat-hill" d={`M${e! - 330} ${-n! + 150}q330-420 660 0`} />)}
          {atlas.lines.filter((l) => l.id === "lane" || l.id === "funicular").map((l) => { const d = `M${l.points.map((p) => `${p.e} ${-p.n}`).join("L")}`; return <g key={l.id} className={l.id === "lane" ? "flat-road" : "flat-track"}><path d={d} /><path d={d} /></g>; })}
          {atlas.lines.filter((l) => l.id === "hill-path").map((l) => <path key={l.id} className="flat-way" d={`M${l.points.map((p) => `${p.e} ${-p.n}`).join("L")}`} />)}
          <path className="flat-street" d="M0 0V-106" />
        </svg>
        {far.map((s) => pin(s, at(s, CITY)))}
      </div>
    </div>
  );
}
