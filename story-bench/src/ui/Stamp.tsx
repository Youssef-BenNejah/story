import type { Status } from "../data/selectors.ts";

export const STAMP: Record<Exclude<Status, "confirmed">, string> = { "for-now": "FOR NOW", proposed: "PROPOSED", open: "NOT DECIDED", "to-check": "CHECK" };

/** Confirmed is the normal state, so it has no stamp. */
export function Stamp({ status }: { status: Status }) {
  return status === "confirmed" ? null : <span className="stamp" data-status={status}>{STAMP[status]}</span>;
}
