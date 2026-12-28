import type { Row } from "../data/selectors.ts";
import type { Viewer } from "../data/visibility.ts";
import { FactLine, SecrecyNote } from "./FactLine.tsx";
import { Stamp } from "./Stamp.tsx";

/** Long lists of sentences read better on one sheet than on forty cards. */
export function Sheet({ rows, viewer }: { rows: Row[]; viewer: Viewer }) {
  return (
    <ul className="sheet max-w-5xl px-5 py-2">
      {rows.map((row) => (
        <li key={row.id} data-status={row.status} className="grid gap-x-6 gap-y-1 border-b border-steel py-3 last:border-0 md:grid-cols-[1fr_auto] md:items-center">
          <div className="min-w-0 max-w-prose">
            {row.kind === "relations" && <h3 className="font-title text-xl leading-tight font-bold">{row.title}</h3>}
            <FactLine fact={row.line} viewer={viewer} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 empty:hidden md:justify-end">
            <SecrecyNote reveal={row.reveal} viewer={viewer} />
        {row.lineReveal && <SecrecyNote reveal={row.lineReveal} viewer={viewer} about="This line: " />}
            <Stamp status={row.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}
