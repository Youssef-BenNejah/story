import { useRouteError } from "react-router";

/** Stands in when a page breaks while it is drawn. The story files are safe: a page never writes them by itself. */
export function Crash() {
  const error = useRouteError(), query = new URLSearchParams(window.location.search), reader = query.get("as") === "reader";
  const wall = reader ? `/?as=reader&chapter=${Number(query.get("chapter")) || 1}` : "/";
  return (
    <main role="alert" className="p-8">
      <h1 className="font-title text-4xl font-extrabold">This page broke while it was opening</h1>
      <p className="mt-3 max-w-prose">Your story files were not changed. Load the page again. If it breaks again, open the wall, and show the message below to Claude Code.</p>
      {/* A message can hold a piece of the story, so a reader does not see it. */}
      {!reader && <p className="mt-4 max-w-prose bg-sail p-4 text-ink">{error instanceof Error ? error.message : "No message was given."}</p>}
      <p className="mt-5 flex flex-wrap gap-4"><button type="button" className="act" onClick={() => window.location.reload()}>Load the page again</button><a className="act inline-flex items-center" href={wall}>Open the wall</a></p>
    </main>
  );
}
