import type { Problem } from "../data/useCodex.ts";
import type { Viewer } from "../data/visibility.ts";

export function ProblemNote({ problem, viewer, hasOldData, onRetry }: { problem: Problem; viewer: Viewer; hasOldData: boolean; onRetry: () => void }) {
  return (
    <div role="alert" className="m-4 max-w-3xl bg-sail p-5 text-ink lg:mx-8">
      <h2 className="font-title text-2xl font-bold">The newest story data could not be opened</h2>
      {/* Field names can give secrets away, so only the author sees them. */}
      {viewer.mode === "author" ? (
        <>
          <p className="mt-1">{problem.message}</p>
          {problem.message.startsWith("codex.json") && <p className="mt-1">Repair the file, or copy the newest one from codex/backups over it. This page then opens it by itself.</p>}
          {problem.issues.length > 0 && <ul className="mt-2 list-disc ps-5">{problem.issues.slice(0, 10).map((i) => <li key={i.path + i.message}><strong>{i.path}</strong>: {i.message}</li>)}</ul>}
        </>
      ) : <p className="mt-1">Switch to Author to see the reason.</p>}
      {hasOldData && <p className="mt-2">You are looking at the last version that worked. Your file was not changed.</p>}
      <button type="button" onClick={onRetry} className="mt-4 min-h-11 cursor-pointer bg-hull-deep px-4 text-sail hover:bg-hull">Try again</button>
    </div>
  );
}
