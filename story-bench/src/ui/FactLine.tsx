import type { Fact } from "../data/selectors.ts";
import { secrecyNote, type Reveal, type Viewer } from "../data/visibility.ts";

export const EmptyFact = () => <span className="soft">Not decided yet</span>;

/** An undecided fact is shown to the author. The reader sees nothing at all, because a gap is a hint too. */
export function FactLine({ fact, viewer }: { fact: Fact | null; viewer: Viewer }) {
  if (fact) return <p>{fact.text}</p>;
  return viewer.mode === "author" ? <p><EmptyFact /></p> : null;
}

export function SecrecyNote({ reveal, viewer, about = "" }: { reveal: Reveal; viewer: Viewer; about?: string }) {
  const note = secrecyNote(reveal, viewer);
  if (!note) return null;
  return (
    <span className="secret inline-flex items-center gap-1.5 text-label">
      <svg aria-hidden="true" width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M1.5 3c4 5 11 5 15 0M4 6.5 2.8 9M9 7.5V10.5M14 6.5 15.2 9" /></svg>
      {about}{note}
    </span>
  );
}
