import type { CSSProperties } from "react";
import type { Kind, Row } from "../data/selectors.ts";
import type { Viewer } from "../data/visibility.ts";
import { FactLine, SecrecyNote } from "./FactLine.tsx";
import { Stamp } from "./Stamp.tsx";

const PIN: Partial<Record<Kind, string>> = { characters: "coral", loveStories: "coral", groups: "foam", places: "foam", events: "orange", creatures: "violet", weapons: "hull-deep" };

/** Up to 1.5 degrees, decided by the ID, so a card never changes its angle. */
export function tiltOf(id: string): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ((h % 31) - 15) / 10;
}

/** Yellow and larger: something here is new. */
export const Pin = ({ fresh }: { fresh: boolean }) => <><span className="pin" data-fresh={fresh} aria-hidden="true" />{fresh && <span className="sr-only">Changed</span>}</>;

export function Card({ row, viewer, fresh = false }: { row: Row; viewer: Viewer; /** The writer changed it, and I have not opened it yet. */ fresh?: boolean }) {
  const style = { "--tilt": `${tiltOf(row.id)}deg`, "--pin": `var(--color-${PIN[row.kind] ?? "steel"})` } as CSSProperties;
  return (
    <li className="card" data-kind={row.kind} data-status={row.status} style={style}>
      <Pin fresh={fresh} />
      <h3 className="font-title text-2xl leading-tight font-bold">{row.title}</h3>
      <div className="mt-1.5"><FactLine fact={row.line} viewer={viewer} /></div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 empty:hidden">
        <Stamp status={row.status} />
        <SecrecyNote reveal={row.reveal} viewer={viewer} />
        {row.lineReveal && <SecrecyNote reveal={row.lineReveal} viewer={viewer} about="This line: " />}
      </div>
    </li>
  );
}
