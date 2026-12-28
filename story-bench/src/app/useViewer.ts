import { useSearchParams } from "react-router";
import type { Viewer } from "../data/visibility.ts";

/** Who is looking stays the same when I change screen. */
export function whoIn(params: URLSearchParams): string {
  const kept = new URLSearchParams([...params].filter(([k]) => ["as", "chapter", "at"].includes(k)));
  return kept.size ? `?${kept}` : "";
}

/** Who is looking is part of the address: ?as=reader&chapter=3. The author can stand at a chapter too: ?at=3 */
export function useViewer(): [Viewer, (v: Viewer) => void] {
  const [params, setParams] = useSearchParams();
  const read = (key: string) => { const n = Number(params.get(key)); return Number.isInteger(n) && n > 0 ? n : undefined; };
  const viewer: Viewer = params.get("as") === "reader" ? { mode: "reader", chapter: read("chapter") ?? 1 } : { mode: "author", chapter: read("at") };
  const setViewer = (v: Viewer) => setParams((old) => {
    const next = new URLSearchParams(old);
    next.delete("as"); next.delete("chapter"); next.delete("at");
    if (v.mode === "reader") { next.set("as", "reader"); next.set("chapter", String(v.chapter)); }
    else if (v.chapter) next.set("at", String(v.chapter));
    return next;
  }, { replace: true });
  return [viewer, setViewer];
}
