// Small pieces that the time screens share.
import { useEffect, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { whoIn } from "../app/useViewer.ts";
import { eventLink } from "../people/Around.tsx";
import { nameOf } from "../data/people.ts";
import type { StoryEvent } from "../data/time.ts";

export const Soft = ({ children }: { children: ReactNode }) => <p className="soft">{children}</p>;
export const Row = ({ label, children }: { label: string; children: ReactNode }) => <div className="field"><dt>{label}</dt><dd>{children}</dd></div>;

/** An engine tag that opens the page of its event. */
export function EventTag({ event, note, className = "" }: { event: StoryEvent; note?: string | null; className?: string }) {
  const [params] = useSearchParams();
  return (
    <Link to={eventLink(event.id, whoIn(params))} className={`etag ${className}`} data-status={event.status}>
      <span className="etag-face"><strong>{nameOf(event)}</strong>{note && <span>{note}</span>}</span>
    </Link>
  );
}

/** Choices that live in the address. One that this viewer may not know is taken out of it. */
export function useChoice(options: Record<string, string[]> | null): [Record<string, string>, (key: string, value: string) => void] {
  const [params, setParams] = useSearchParams();
  const change = (edit: (p: URLSearchParams) => void) => setParams((old) => { const next = new URLSearchParams(old); edit(next); return next; }, { replace: true });
  const wrong = options ? Object.keys(options).filter((k) => params.has(k) && !options[k]!.includes(params.get(k)!)).join() : "";
  useEffect(() => { if (wrong) change((p) => wrong.split(",").forEach((k) => p.delete(k))); }); // eslint-disable-line
  const now = Object.fromEntries(Object.entries(options ?? {}).map(([k, list]) => [k, list.includes(params.get(k)!) ? params.get(k)! : ""]));
  return [now, (key, value) => change((p) => { if (value) p.set(key, value); else p.delete(key); })];
}
