// Before anything leaves the Workbench, I see the whole list of what goes into the file.
import { useMemo, useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import type { Codex } from "../data/schema.ts";
import { sharedAt, sharePage, type Part } from "../data/share.ts";
import { canOpenPapers } from "../data/visibility.ts";
import { Page } from "../knowledge/Shelf.tsx";
import { pictureData, saveFile } from "./files.ts";
import "../people/people.css";
import "../knowledge/knowledge.css";

export function Share() {
  const { seen, viewer, frame } = useSeen(true), [params] = useSearchParams();
  if (!canOpenPapers(viewer)) return <Navigate to={`/${whoIn(params)}`} replace />;
  return <PageFrame {...frame} title="Share safely">{seen && <Choose codex={seen} start={viewer.chapter ?? 1} />}</PageFrame>;
}

function Choose({ codex, start }: { codex: Codex; start: number }) {
  const [chapter, setChapter] = useState(start), [touched, setTouched] = useState<Map<string, boolean>>(new Map()), [withPictures, setPictures] = useState(true), [says, setSays] = useState("");
  const parts = useMemo(() => sharedAt(codex, chapter), [codex, chapter]);
  // Planning notes and possible leaks wait for my yes.
  const goes = (i: Part["items"][number]) => touched.get(i.id) ?? !(i.planning || i.warning);
  const set = (items: Part["items"], on: boolean) => { setSays(""); setTouched((old) => new Map([...old, ...items.map((i) => [i.id, on] as const)])); };
  const chosen = parts.map((p) => ({ ...p, items: p.items.filter(goes) })).filter((p) => p.items.length), n = chosen.reduce((s, p) => s + p.items.length, 0);
  const pictures = withPictures ? chosen.flatMap((p) => p.items.flatMap((i) => i.pictures.map((x) => x.src))) : [];
  const make = async () => {
    setSays("Making the file…");
    try {
      const data = new Map<string, string>();
      for (const src of pictures) data.set(src, await pictureData(src, 900));
      saveFile(`story-up-to-chapter-${chapter}.html`, new Blob([sharePage(chosen, chapter, data)], { type: "text/html" }));
      setSays("Saved in your downloads. Nothing was sent to anybody.");
    } catch (e) { setSays(`The file was not made. ${e instanceof Error ? e.message : ""} Load this page again, then try once more.`); }
  };
  return (
    <Page title="Share safely" lead={<p>This makes one file with only what a reader knows at the chapter you choose. Read the list first: what is ticked goes into the file.</p>}>
      <div className="share-bar">
        <label className="ask">The reader has read up to chapter<input type="number" min={1} value={chapter} className="w-28" onChange={(e) => { const c = e.target.valueAsNumber; if (Number.isInteger(c) && c > 0) { setChapter(c); setSays(""); } }} /></label>
        <label className="tick"><input type="checkbox" checked={withPictures} onChange={(e) => setPictures(e.target.checked)} />With pictures</label>
        <button type="button" className="act" disabled={n === 0} onClick={() => void make()}>Save the file</button>
        <p role="status">{says || `${n} ${n === 1 ? "card" : "cards"}${pictures.length ? ` and ${pictures.length} ${pictures.length === 1 ? "picture" : "pictures"}` : ""} will go into the file.`}</p>
      </div>
      {parts.map((p) => { const on = p.items.filter(goes).length; return (
        <section key={p.kind} className="mt-10" aria-label={p.title}>
          <div className="share-head"><h3 className="sign">{p.title}</h3><p className="text-steel">{on} of {p.items.length}</p><button type="button" className="quiet" aria-label={`${on ? "Leave out" : "Take"} all: ${p.title}`} onClick={() => set(p.items, on === 0)}>{on ? "Leave out all" : "Take all"}</button></div>
          {p.items[0]!.planning && <p className="mb-3">These are your planning notes. They stay out unless you tick them.</p>}
          <ul className="sheet share-list">{p.items.map((i) => <li key={i.id}><label className="tick"><input type="checkbox" checked={goes(i)} onChange={(e) => set([i], e.target.checked)} /><strong>{i.title}</strong></label>
            <div className="share-lines">{i.warning && <p className="share-warning">{i.warning}</p>}{i.lines.map((l, k) => <p key={k}>{l.label && <span className="soft">{l.label}: </span>}{l.text}</p>)}{i.pictures.length > 0 && <p className="soft">{i.pictures.length === 1 ? "1 picture" : `${i.pictures.length} pictures`}: {i.pictures.map((x) => x.alt).join("; ")}</p>}</div></li>)}</ul>
        </section>); })}
    </Page>
  );
}
