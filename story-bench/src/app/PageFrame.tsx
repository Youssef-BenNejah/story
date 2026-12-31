import { say } from "../i18n/say.ts";
import { useEffect, useMemo, type ReactNode } from "react";
import { useLocation } from "react-router";
import { useCodex, type Problem } from "../data/useCodex.ts";
import { storyFor } from "../data/time.ts";
import type { Viewer } from "../data/visibility.ts";
import { ProblemNote } from "./ProblemNote.tsx";
import { TopBar } from "./TopBar.tsx";
import { useViewer } from "./useViewer.ts";

/** The story as this viewer may know it (`whole`: the author always gets all chapters), and everything the frame of a page needs. */
export function useSeen(whole = false) {
  const { codex, problem, retry } = useCodex();
  const [viewer, setViewer] = useViewer();
  const { mode, chapter } = viewer;
  const seen = useMemo(() => codex && storyFor(codex, mode === "reader" ? { mode, chapter: chapter! } : { mode, chapter: whole ? undefined : chapter }), [codex, mode, chapter, whole]);
  return { seen, viewer, frame: { viewer, setViewer, problem, retry, loaded: codex !== null } };
}

export function PageFrame({ viewer, setViewer, problem, retry, loaded, title, children }: { viewer: Viewer; setViewer: (v: Viewer) => void; problem: Problem | null; retry: () => void; loaded: boolean; title: string; children: ReactNode }) {
  useEffect(() => { document.title = say(`${title}, Workbench`); return () => { document.title = say("Workbench"); }; }, [title]);
  // A search result can point at one line of a long page.
  const { hash } = useLocation();
  useEffect(() => {
    const line = loaded && hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (!line) return;
    for (let d = line.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true;
    if (/_|^chapter-/.test(line.id)) { line.tabIndex = -1; line.classList.add("pointed"); line.focus({ preventScroll: true }); }
    line.scrollIntoView({ block: "center" });
  }, [loaded, hash]);
  return (
    <>
      <TopBar viewer={viewer} onChange={setViewer} />
      {problem && <ProblemNote problem={problem} viewer={viewer} hasOldData={loaded} onRetry={retry} />}
      {!loaded && !problem && <p role="status" className="p-8">Opening the story data…</p>}
      {children}
    </>
  );
}
