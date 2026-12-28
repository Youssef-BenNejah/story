// Flat drawings made from the same data as the 3D models. They also stand in when 3D does not work.
import { Fragment } from "react";
import { movedBy, type Kind3D, type Weapon } from "../data/objects.ts";
import type { Sketch } from "./lamp.ts";

const SIZE = 60; // pixels for one unit
/** The shape on the tool wall, in front of its painted outline. A lost tool leaves only the paint. */
export function Outline({ sketch, lost = false }: { sketch: Sketch | null; lost?: boolean }) {
  if (!sketch) return <svg viewBox="0 0 160 200" aria-hidden="true" className="tool-shape" data-empty="true"><rect x="30" y="26" width="100" height="150" /><text x="80" y="118" textAnchor="middle">?</text></svg>;
  const shape = Object.entries(sketch).map(([id, s]) => <path key={id} transform={`translate(${s.at[0] * SIZE} ${-s.at[1] * SIZE}) scale(${SIZE})`} d={s.d} />);
  return <svg viewBox="-80 -180 160 200" aria-hidden="true" className="tool-shape"><g className="painted">{shape}</g>{!lost && <g>{shape}</g>}</svg>;
}
/** A page of the workshop notebook: every part drawn by hand, with its name. */
export function NotebookPage({ weapon, sketch, apart = 1 }: { weapon: Weapon; sketch: Sketch; apart?: number }) {
  const parts = weapon.parts.map((p) => { const [x, y] = movedBy(p, weapon.parts, apart), s = sketch[p.id]!; return { p, d: s.d, x: (s.at[0] + x) * SIZE, y: -(s.at[1] + y) * SIZE }; });
  // A part at the side has its name on that side. The others take turns, so that no two lines cross.
  const sides: [typeof parts, typeof parts] = [[], []];
  for (const p of [...parts].sort((a, b) => a.y - b.y)) sides[Math.abs(p.x) > SIZE / 2 ? (p.x < 0 ? 0 : 1) : sides[0].length <= sides[1].length ? 0 : 1].push(p);
  return (
    <svg viewBox="-330 -345 660 370" className="notebook-page" role="img" aria-label={`Workshop drawing. Parts: ${weapon.parts.map((p) => p.name).join(", ")}`}>
      {parts.map(({ p, d, x, y }) => <path key={p.id} className="ink" transform={`translate(${x} ${y}) scale(${SIZE})`} d={d} />)}
      {sides.map((list, right) => list.map(({ p, x, y }, i) => {
        const ty = -315 + (i + 0.5) * (330 / list.length), tx = right ? 185 : -185;
        return <Fragment key={p.id}><path className="lead" d={`M${tx + (right ? -6 : 6)} ${ty}L${x} ${y}`} /><text x={tx} y={ty + 6} textAnchor={right ? "start" : "end"}>{p.name}</text></Fragment>;
      }))}
    </svg>
  );
}
/** The figures from the front. The two colossal ones have a picture of their own. */
export function FigureDrawing({ type }: { type: Kind3D }) {
  if (type === "colossal-crowd") return (
    <svg viewBox="0 0 300 300" className="figure-drawing" aria-hidden="true"><path d="M30 280Q20 150 80 80T200 40Q270 90 275 280Z" />
      {[[70, 230, -20], [120, 235, 12], [180, 240, -8], [235, 225, 25], [85, 160, 30], [145, 165, -15], [205, 160, 18], [115, 100, -35], [180, 95, 22]].map(([x, y, turn]) => <g key={`${x}${y}`} className="small" transform={`translate(${x} ${y}) rotate(${turn})`}><ellipse cy="-30" rx="9" ry="12" /><path d="M-13-16H13L9 14H-9Z" /><path className="limb" d="M-15-12-30 6M15-12 28-26M-5 18-8 42M5 18 9 42" /></g>)}
    </svg>
  );
  if (type === "colossal-whale") return (
    <svg viewBox="0 0 560 200" className="figure-drawing" aria-hidden="true"><path d="M20 120Q30 60 130 52L240 50V160Q90 185 20 120ZM248 51 330 62V152L248 160ZM338 64 405 82V136L338 151ZM413 85 470 100V122L413 134ZM476 104 540 70 520 111 540 152 476 118ZM190 150 250 195 220 145Z" /></svg>
  );
  const wide = type === "rock" ? 12 : type === "fast" ? -6 : 4, bent = type === "classic" ? "rotate(7 80 160)" : type === "fast" ? "rotate(20 80 150)" : undefined;
  return (
    <svg viewBox="0 0 160 300" className="figure-drawing" data-dark={type === "rock"} data-thin={type === "fast"} aria-hidden="true">
      <g transform={bent}>
        <ellipse cx="80" cy="34" rx="17" ry="23" transform={type === "classic" ? "rotate(-18 80 60)" : undefined} /><path d="M54 66Q80 56 106 66L98 118Q80 126 62 118Z" />
        <path d={`M50 72 ${46 - wide} 116M${44 - wide} 122 ${42 - wide} 160M110 72 ${114 + wide} 116M${116 + wide} 122 ${118 + wide} 160`} className="limb" />
        {type === "rock" && <path className="bone" d="M38 58 58 52 62 76 42 82ZM122 60 104 50 98 74 116 84ZM26 122 40 118 42 148 28 152ZM132 120 120 122 122 154 136 146ZM72 82 94 78 98 100 76 106Z" />}
        {type === "chemical" && <path className="wet" d="M66 40Q70 84 74 40ZM88 62Q93 130 98 62ZM62 80Q66 122 70 80ZM34 120Q38 190 42 120ZM118 130Q122 196 126 130Z" />}
      </g>
      <path d="M62 128Q80 122 98 128L94 146Q80 152 66 146Z" /><path d={`M70 150 ${68 - wide / 2} 204M${68 - wide / 2} 212 ${66 - wide / 2} 264M90 150 ${92 + wide / 2} 204M${92 + wide / 2} 212 ${94 + wide / 2} 264`} className="limb" />
      {type === "rock" && <path className="bone" d="M54 216 72 214 70 246 56 250ZM88 164 104 168 100 196 88 190Z" />}
      {type === "chemical" && <ellipse className="wet" cx="80" cy="284" rx="62" ry="9" />}
      <path d={`M${54 - wide / 2} 274H${74 - wide / 2}M${86 + wide / 2} 274H${106 + wide / 2}`} className="limb" />
    </svg>
  );
}
