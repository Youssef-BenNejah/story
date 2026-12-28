import { useLayoutEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { figureOf, lifeOf } from "../board/graph.ts";
import { DASH, hang, LOOK } from "../board/threads.ts";
import { whoIn } from "../app/useViewer.ts";
import type { Tie } from "../data/people.ts";
import { Print } from "../ui/Print.tsx";
import { OneFact } from "./Edit.tsx";

export const personLink = (id: string, who: string) => `/people/${id}${who}`;
export const eventLink = (id: string, who: string) => `/events/${id}${who}`;
export const wallLink = (id: string, who: string) => `/${who ? `${who}&` : "?"}depth=all&focus=${id}`;

/** A small piece of the wall: every thread of this person hangs from one pin. */
export function Around({ ties }: { ties: Tie[] }) {
  const [params] = useSearchParams(), who = whoIn(params);
  const list = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState<number[]>([]);
  useLayoutEffect(() => {
    const ul = list.current!;
    const measure = () => setEnds([...ul.children].map((li) => (li as HTMLElement).offsetTop + 44));
    const watch = new ResizeObserver(measure);
    watch.observe(ul); measure();
    return () => watch.disconnect();
  }, [ties]);
  return (
    <div className="around">
      <span className="pin" aria-hidden="true" />
      <svg aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {ends.length === ties.length && ties.map(({ relation: r }, i) => {
          const look = LOOK[r.type], color = `var(--color-${look.color})`, y = ends[i]!;
          const { paths, middle } = hang({ a: { x: 14, y: 14 }, b: { x: 100, y }, from: null, to: null, fan: 0, loose: r.text.status === "open" || r.type === "unknown" }, look.pattern);
          const width = look.width * (r.text.status === "for-now" ? 0.6 : 1) * 0.8;
          return (
            <g key={r.id} data-kind={r.type}>
              <path d={paths.join("")} stroke="black" strokeOpacity="0.3" strokeWidth={width} transform="translate(1 3)" strokeDasharray={DASH[look.pattern]} />
              <path d={paths.join("")} stroke={color} strokeWidth={width} strokeDasharray={DASH[look.pattern]} />
              {look.symbol && <g transform={`translate(${middle.x + 14} ${middle.y + (y - middle.y) * 0.55})`}><circle r="12" fill="var(--color-hull-deep)" stroke={color} strokeWidth="1.5" /><path d={look.symbol} stroke={color} strokeWidth="1.6" transform="translate(-8 -8)" /></g>}
            </g>
          );
        })}
      </svg>
      <ul ref={list}>
        {ties.map(({ relation: r, other, words }) => (
          <li key={r.id}>
            <Link to={other.person ? personLink(other.id, who) : `/groups/${other.id}${who}`} className="mini" aria-label={other.title} tabIndex={-1}>
              {other.person ? <Print life={lifeOf(other.person, null)} figure={figureOf(other.person)} image={other.person.images.find((i) => i.kind === "portrait") ?? null} sign={false} /> : <span className="mini-tarp" />}
            </Link>
            <div className="min-w-0 flex-1">
              <Link to={other.person ? personLink(other.id, who) : `/groups/${other.id}${who}`} className="name">{other.title}</Link>
              <p className="text-label">{words}</p>
              <div className="mt-1"><OneFact id={r.id} path={["text"]} fact={r.text} name={`Relation with ${other.title}`} clear={false} /></div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
