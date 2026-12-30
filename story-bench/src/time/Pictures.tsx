// Schematic pictures of scenes. Each one shows only what the story says, and names what it leaves open.
import type { ReactNode } from "react";

const Words = ({ x, y, children, anchor = "middle" }: { x: number; y: number; children: ReactNode; anchor?: "start" | "middle" | "end" }) => <text x={x} y={y} textAnchor={anchor}>{children}</text>;
/** A person from above: head and shoulders. */
const Person = ({ x, y, turn = 0 }: { x: number; y: number; turn?: number }) => <g transform={`translate(${x} ${y}) rotate(${turn})`} className="solid"><ellipse rx="13" ry="25" /><circle r="11" className="head" /></g>;
const Arrow = ({ d, dashed = false }: { d: string; dashed?: boolean }) => <path d={d} className="arrow" markerEnd="url(#head)" strokeDasharray={dashed ? "7 6" : undefined} />;

function Door({ name }: { name: (id: string) => string }) {
  return (
    <>
      <path className="wall-line" d="M400 20V118M400 212V310" /><path className="floor" d="M400 20H620V310H400Z" />
      <Words x={510} y={55}>Inside</Words><Words x={90} y={55}>Outside</Words>
      <g className="solid" transform="translate(400 165)"><ellipse rx="17" ry="38" /><circle cy="-42" r="13" /><path d="m-10-50-3-12 9 5M10-50l3-12-9 5" /></g>
      <Words x={432} y={160} anchor="start">{name("char_dog")}</Words><Words x={432} y={192} anchor="start">blocks the door</Words>
      <Person x={130} y={165} /><Words x={20} y={125} anchor="start">{name("char_neighbour_hills")}</Words><Arrow d="M165 165H345" dashed />
      <Person x={350} y={258} turn={-50} /><Words x={318} y={296} anchor="end">{name("char_hero")} holds {name("char_dog")}</Words><Arrow d="M368 240 390 214" />
    </>
  );
}
function Birds() {
  const birds = [70, 112, 154, 196, 238, 280];
  return (
    <>
      <path className="wall-line" d="M40 150H310M60 150V310M290 150V310" /><Words x={175} y={240}>One roof</Words>
      {birds.map((x) => <path key={x} className="solid" transform={`translate(${x} 150)`} d="M-15-9C-8-24 6-26 10-23l10 3-9 4C10-7 3-3-3-3l-1 3h-3l0-3Z" />)}
      <path className="wall-line" d="M470 60V310M470 60H640" /><rect className="glass" x="500" y="105" width="86" height="92" /><path className="thin" d="M543 105V197M500 151H586" />
      <Words x={540} y={244}>The same window</Words>
      <Arrow d="M310 118C370 92 425 100 484 138" dashed />
    </>
  );
}
const PICTURES: Record<string, { say: string; open: string; needs: string[]; draw: (name: (id: string) => string) => ReactNode }> = {
  event_dog: { say: "Seen from above: Barone in the doorway, Elvio outside who wants to go in, and Dario who holds Barone.", open: "The story does not say where each one stands, so the distances mean nothing.", needs: ["char_dog", "char_neighbour_hills", "char_hero"], draw: (name) => <Door name={name} /> },
  event_birds: { say: "Seen from the side: birds on one roof, all turned to the same window.", open: "The story says about thirty birds. The drawing shows only a few.", needs: [], draw: () => <Birds /> },
};

/** Null when there is no picture, or when it shows somebody this viewer does not know. */
export function pictureOf(id: string, names: Map<string, string>) {
  const p = PICTURES[id];
  return p && p.needs.every((n) => names.has(n)) ? p : null;
}
export function ScenePicture({ id, names, author }: { id: string; names: Map<string, string>; author: boolean }) {
  const p = pictureOf(id, names);
  if (!p) return null;
  return (
    <figure className="scene">
      <svg viewBox="0 0 660 330" role="img" aria-label={p.say}>
        <defs><marker id="head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M1 1 9 5 1 9" className="arrow" /></marker></defs>
        {p.draw((n) => names.get(n)!)}
      </svg>
      <figcaption>{p.say}{author && ` ${p.open}`}</figcaption>
    </figure>
  );
}
