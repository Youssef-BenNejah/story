import { Command } from "cmdk";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useViewer, whoIn } from "../app/useViewer.ts";
import { buildGraph, pathBetween, sayTie, type RelationType } from "../board/graph.ts";
import { commandsFor, docsOf, pathWords, searcher } from "../data/search.ts";
import { storyFor } from "../data/time.ts";
import { useClues, useStory } from "../data/useCodex.ts";
import { canOpenPapers } from "../data/visibility.ts";

/** Ctrl K. The browser's own dialog keeps the keyboard inside and closes with Escape. */
export default function Search({ onClose }: { onClose: () => void }) {
  const codex = useStory(), [viewer, setViewer] = useViewer(), [params] = useSearchParams(), who = whoIn(params), navigate = useNavigate();
  const author = canOpenPapers(viewer), clues = useClues(author), { mode, chapter } = viewer;
  const box = useRef<HTMLDialogElement>(null), [words, setWords] = useState("");
  useEffect(() => { const d = box.current!; d.showModal(); d.querySelector("input")!.focus(); return () => d.close(); }, []);

  const seen = useMemo(() => codex && storyFor(codex, mode === "reader" ? { mode, chapter: chapter! } : { mode }), [codex, mode, chapter]);
  const find = useMemo(() => (seen ? searcher(docsOf(seen, clues?.list ?? [], who)) : null), [seen, clues, who]);
  const commands = commandsFor(words, author, who), ends = pathWords(words);
  const hits = useMemo(() => (find && words.trim() && !ends ? find(words) : []), [find, words, ends === null]);
  const path = useMemo(() => {
    if (!ends || !find || !seen) return null;
    const graph = buildGraph(seen, chapter ?? null), [a, b] = ends.map((w) => find(w, 40).find((h) => graph.cards.has(h.id)));
    if (!a || !b) return { graph, a, b, way: null };
    return { graph, a, b, way: pathBetween(graph, a.id, b.id) };
  }, [ends?.join("\n"), find, seen, chapter]);
  const go = (to: string) => { onClose(); void navigate(to); };
  const say = (id: string) => path!.graph.cards.get(id)!.title;

  return (
    <dialog ref={box} className="finder" aria-label="Search" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === box.current) onClose(); }}>
      <Command shouldFilter={false} label="Search" loop>
        <Command.Input autoFocus value={words} onValueChange={setWords} placeholder="A name, a fact, or: path from ... to ..." />
        <Command.List>
          {path && <Command.Group heading="The path">
            {path.way ? <><Command.Item value="path" onSelect={() => go(`/${who ? `${who}&` : "?"}path=${path.a!.id}~${path.b!.id}`)}><strong>From {path.a!.title} to {path.b!.title}</strong><span className="hit-kind">Show it on the wall</span></Command.Item>
              <li className="way"><ol>{path.way.threads.map((t) => <li key={t.id}>{t.kind === "part" ? `${say(t.from)} and ${say(t.to)}: ${t.label}` : t.kind === "cause" ? `${say(t.from)} led to ${say(t.to)}` : sayTie(t.kind as RelationType, t.mutual, say(t.from), say(t.to))}{t.text && t.kind !== "part" && <span className="soft block">{t.text}</span>}</li>)}</ol></li></>
              : <li className="way">{path.a && path.b ? `No thread connects ${path.a.title} and ${path.b.title}.` : `No card has the name “${path.a ? ends![1] : ends![0]}”.`}</li>}
          </Command.Group>}
          {hits.length > 0 && <Command.Group heading="In the story">{hits.map((h) => <Command.Item key={h.id} value={h.id} onSelect={() => go(h.link)}><strong>{h.title}</strong><span className="hit-kind">{h.kind}</span>{h.line && <span className="hit-line">{h.line}</span>}</Command.Item>)}</Command.Group>}
          {commands.length > 0 && !ends && <Command.Group heading="Go and show">{commands.map((c) => <Command.Item key={c.id} value={`do ${c.id}`} onSelect={() => {
            if (c.go) return go(c.go);
            onClose();
            if (c.as) setViewer(c.as === "reader" ? { mode: "reader", chapter: chapter ?? 1 } : { mode: "author", chapter });
            else setViewer(author ? { mode: "author", chapter: c.chapter || undefined } : { mode: "reader", chapter: Math.max(1, c.chapter ?? 1) });
          }}>{c.label}</Command.Item>)}</Command.Group>}
          {words.trim() !== "" && !path && hits.length + commands.length === 0 && <li role="status" className="way">Nothing has these words. Try one shorter word.</li>}
        </Command.List>
      </Command>
      <button type="button" className="quiet" onClick={onClose}>Close</button>
    </dialog>
  );
}
