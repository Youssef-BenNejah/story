/** How much of a person is decided. Information for the author, not a score. */
export function DecidedRing({ done, all }: { done: number; all: number }) {
  return (
    <span className="decided">
      <svg viewBox="0 0 36 36" width="30" height="30" aria-hidden="true" fill="none" strokeWidth="6"><circle cx="18" cy="18" r="13" stroke="currentColor" strokeOpacity="0.25" /><circle cx="18" cy="18" r="13" stroke="currentColor" pathLength={all} strokeDasharray={`${done} ${all}`} transform="rotate(-90 18 18)" /></svg>
      {done} of {all} decided
    </span>
  );
}
