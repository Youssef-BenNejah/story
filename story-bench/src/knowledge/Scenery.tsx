import { memo } from "react";

// The drawing under the pins: hills at the top, houses in rows, the stepped street, the dock and the sea.
// Only the direction comes from the story (sea at the bottom, hills at the top). Every house is only a drawing.
const COAST = "M0 505C60 490 110 520 175 512S290 488 350 505S450 520 482 508L484 548H572L574 508C620 500 680 522 740 514L742 548H960V505L1000 498";
const RAILS = "M838 498C846 440 940 400 930 320S830 200 768 142";
const STREET: [number, number][] = [[128, 510], [180, 500], [240, 520], [300, 545], [360, 520], [420, 498], [470, 515], [540, 528]];
const streetAt = (y: number) => { const i = Math.max(1, STREET.findIndex(([sy]) => sy >= y)), [y0, x0] = STREET[i - 1]!, [y1, x1] = STREET[i]!; return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0); };
const WAY = `M${STREET.map(([y, x]) => `${x} ${y}`).join("L")}`;
const STEPS = Array.from({ length: 50 }, (_, i) => { const y = 132 + i * 8, x = streetAt(y); return `M${x - 13} ${y}H${x + 13}`; }).join("");

/** The same numbers every time, so that the town never changes. */
const wild = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
type House = { x: number; y: number; w: number; h: number; tone: number };
const HOUSES: House[] = [];
for (let row = 0; row < 9; row++) {
  const floor = 178 + row * 39, edge = 190 - row * 28;
  for (let x = Math.max(8, edge), i = 0; x < 992 - Math.max(0, edge * 0.7); i++) {
    const n = row * 100 + i, w = 21 + wild(n) * 9, h = 27 + wild(n + 0.5) * 17, middle = streetAt(Math.min(floor, 538));
    if (x + w < middle - 17 || x > middle + 17) HOUSES.push({ x, y: floor, w, h, tone: Math.floor(wild(n + 0.3) * 4) });
    x += w + (wild(n + 0.7) > 0.86 ? 13 : 1.5);
  }
}
const windows = ({ x, y, w, h }: House) => { let d = ""; for (let r = 0; r < Math.floor((h - 8) / 9); r++) for (const c of [0.27, 0.73]) d += `M${(x + w * c - 1.7).toFixed(1)} ${(y - h + 6 + r * 9).toFixed(1)}h3.4v4.6h-3.4z`; return d; };
const TREES = Array.from({ length: 74 }, (_, i) => { const x = wild(i + 900) * 700, y = 62 + wild(i + 950) * 92 + Math.max(0, x - 420) * 0.02; return { x, y, r: 5 + wild(i + 990) * 6 }; }).filter((t) => t.y > 74 + Math.abs(t.x - 260) * 0.06).sort((a, b) => a.y - b.y);
const waves = Array.from({ length: 34 }, (_, i) => `M${(wild(i + 400) * 980).toFixed(0)} ${(566 + wild(i + 450) * 66).toFixed(0)}q5-5 10 0t10 0`).join("");
const crane = (x: number) => `M${x} 546V496M${x + 22} 546V496M${x - 26} 496H${x + 44}M${x + 6} 496V480L${x - 24} 496M${x + 6} 480L${x + 42} 496M${x} 546L${x + 22} 520M${x - 18} 496V514`;

export const Scenery = memo(function Scenery() {
  return (
    <>
      <rect width="1000" height="640" className="far" />
      <path className="hill-3" d="M0 96C80 40 150 22 220 44S360 96 430 62S560 20 640 58S780 92 860 60S960 48 1000 62V220H0Z" />
      <path className="hill-2" d="M0 128C100 82 210 76 300 108S470 128 560 96S720 88 800 118V230H0Z" />
      <path className="dry" d="M690 230C710 140 760 96 850 92S970 104 1000 98V240Z" />
      <path className="cracks" d="M770 134l22 10 6 18M792 144l26-8M906 112l-10 20 16 14M896 132l-24 6M958 128l-16 14 8 18M828 116l14 12" />
      {TREES.map((t, i) => <path key={i} className="tree" d={`M${t.x} ${t.y}v${-t.r}M${t.x - t.r} ${t.y - t.r * 1.5}a${t.r} ${t.r} 0 1 1 ${t.r * 2} 0a${t.r} ${t.r} 0 1 1 ${-t.r * 2} 0`} />)}
      <path className="hill-1" d="M0 166C120 128 240 136 360 146S560 130 700 146S900 176 1000 160V560H0Z" />
      {HOUSES.map((h) => <g key={`${h.x}-${h.y}`} className="house" data-tone={h.tone}><path d={`M${h.x} ${h.y}v${-h.h}h${h.w}v${h.h}z`} /><path className="roof" d={`M${h.x - 1.5} ${h.y - h.h}l4-6h${h.w - 5}l4 6z`} /><path className="shutters" d={windows(h)} /></g>)}
      <path className="rails" d={RAILS} /><path className="ties" d={RAILS} />
      <path className="water" d={`${COAST}V640H0Z`} />
      {[14, 32, 56].map((d, i) => <path key={d} d="M0 508C60 494 110 524 175 516S290 492 350 509S450 540 484 552H572C620 520 680 534 742 552H960L1000 502" className="depth" transform={`translate(0 ${d})`} strokeDasharray={i === 2 ? "3 8" : i === 1 ? "12 7" : undefined} />)}
      <path className="waves" d={waves} />
      <path d={COAST} className="coast" />
      <path className="quay" d="M484 510H572V548H484ZM742 514H960V548H742Z" />
      <path className="cranes" d={crane(775) + crane(925)} />
      <path className="ferry" d="M610 604h96l-12 18h-72zM626 604v-11h60v11M640 593v-9h30v9M676 584v-10" />
      <path className="climb" d={WAY} /><path className="stairs" d={STEPS} />
      <g transform="translate(957 600) scale(0.46)" className="compass"><circle r="52" /><circle r="44" /><path d="M0-66 9-9 66 0 9 9 0 66-9 9-66 0-9-9Z" /><path className="north" d="M0-66 9-9 0 0-9-9Z" /><text y="-74" textAnchor="middle">N</text></g>
    </>
  );
});
