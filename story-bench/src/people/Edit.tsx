// Changing one fact at a time. Only the author gets these buttons.
import { online } from "../online.ts";
import { arabic, say } from "../i18n/say.ts";
import { createContext, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Fact, Status } from "../data/selectors.ts";
import { add, CONFLICT, overwrite, replace, save, swap, type Change, type Path, type Result } from "../data/useCodex.ts";
import type { Reveal, Viewer } from "../data/visibility.ts";
import { FactLine, SecrecyNote } from "../ui/FactLine.tsx";
import { Stamp } from "../ui/Stamp.tsx";

const Who = createContext<Viewer>({ mode: "author" });
export const WhoLooks = Who.Provider;
export const useWhoLooks = () => useContext(Who);

type Known = Fact & { learnsInChapter?: number | null };
const STATUS: { value: Status; label: string }[] = [
  { value: "confirmed", label: "Confirmed" }, { value: "for-now", label: "For now" }, { value: "proposed", label: "Proposed" }, { value: "open", label: "Not decided" }, { value: "to-check", label: "To check" },
];
const words = (v: unknown): string => Array.isArray(v) ? v.map(words).join(" / ") : v && typeof v === "object" && "text" in v ? String(v.text) : typeof v === "string" ? v : "";

export function RevealPicker({ value, onChange }: { value: Reveal; onChange: (r: Reveal) => void }) {
  const kind = typeof value === "number" ? "chapter" : value;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="ask">Who may know it
        <select value={kind} onChange={(e) => onChange(e.target.value === "chapter" ? 1 : e.target.value as Reveal)}>
          <option value="unset">Only me: chapter not set yet</option>
          <option value="author">Only me: never shown</option>
          <option value="public">Every reader</option>
          <option value="chapter">Readers, from a chapter on</option>
        </select>
      </label>
      {typeof value === "number" && <NumberAsk label="Chapter" value={value} onChange={(n) => onChange(n ?? 1)} />}
    </div>
  );
}
function NumberAsk({ label, value, onChange }: { label: string; value: number | null; onChange: (n: number | null) => void }) {
  return <label className="ask">{label}<input type="number" min={1} step={1} className="w-28" value={value ?? ""} onChange={(e) => onChange(Number.isInteger(e.target.valueAsNumber) && e.target.valueAsNumber > 0 ? e.target.valueAsNumber : null)} /></label>;
}

/** Shows a form, keeps my text until it is really saved, and shows both versions when the file is newer. */
export function Form({ onSave, onClose, children, extra, ready = true }: { onSave: (force: boolean) => Promise<Result>; onClose: () => void; children: ReactNode; extra?: ReactNode; ready?: boolean }) {
  const [trouble, setTrouble] = useState<Extract<Result, { ok: false }> | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async (force: boolean) => {
    if (busy || !ready) return;
    setBusy(true);
    const result = await onSave(force);
    setBusy(false);
    if (result.ok) onClose(); else setTrouble(result);
  };
  return (
    <form className="edit" onSubmit={(e: FormEvent) => { e.preventDefault(); void send(false); }}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void send(false); } }}>
      {arabic && <p className="soft">The story is written in English. Save here in English: the Arabic shows it after the next translation.</p>}
      {children}
      {trouble && (
        <div role="alert" className="trouble">
          <p>{trouble.message}</p>
          {trouble.conflict && <p className="mt-1"><strong>In the file now:</strong> {words(trouble.now) || "Not decided yet"}</p>}
          {trouble.conflict && <div className="mt-2 flex flex-wrap gap-2"><button type="button" className="act" onClick={() => void send(true)}>Save mine instead</button><button type="button" className="act" onClick={onClose}>Keep the one in the file</button></div>}
        </div>
      )}
      {!trouble?.conflict && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" className="act" disabled={busy || !ready}>{busy ? "Saving…" : "Save"}</button>
          <button type="button" className="quiet" onClick={onClose}>Cancel</button>
          {extra}
        </div>
      )}
    </form>
  );
}

function FactForm({ name, start, knowledge = false, clear, onSave, onClose }: { name: string; start: Known | null; knowledge?: boolean; clear: string | null; onSave: (fact: Known | null, force: boolean) => Promise<Result>; onClose: () => void }) {
  const [text, setText] = useState(start?.text ?? "");
  const [status, setStatus] = useState<Status>(start?.status ?? "confirmed");
  const [reveal, setReveal] = useState<Reveal>(start?.reveal ?? "unset");
  const [learns, setLearns] = useState<number | null>(start?.learnsInChapter ?? null);
  const [empty, setEmpty] = useState(false); // "Remove" was pressed
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const b = box.current; if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }, []);
  const value = (): Known | null => empty ? null : { text: text.trim(), status, reveal, ...(knowledge ? { learnsInChapter: learns } : {}) };
  return (
    <Form onClose={onClose} onSave={(force) => onSave(value(), force)} ready={empty || text.trim() !== ""}
      extra={start && clear && <label className="tick ms-auto"><input type="checkbox" checked={empty} onChange={(e) => setEmpty(e.target.checked)} />{clear}</label>}>
      <label className="ask">{name}<textarea ref={box} rows={Math.min(8, Math.max(2, Math.ceil(text.length / 60)))} value={text} disabled={empty} onChange={(e) => setText(e.target.value)} /></label>
      <div className="flex flex-wrap items-end gap-3">
        <label className="ask">How sure<select value={status} disabled={empty} onChange={(e) => setStatus(e.target.value as Status)}>{STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
        <RevealPicker value={reveal} onChange={setReveal} />
        {knowledge && <NumberAsk label="Learns it in chapter" value={learns} onChange={setLearns} />}
      </div>
    </Form>
  );
}

/** Opens a form in place, and gives the keyboard back to the button afterwards. */
export function Editable({ button, name, className = "tool", children, form }: { button: string; name: string; className?: string; children?: ReactNode; form: (close: () => void) => ReactNode }) {
  const author = useWhoLooks().mode === "author";
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  if (!author || online) return <>{children}</>;
  if (open) return <>{form(() => { setOpen(false); requestAnimationFrame(() => ref.current?.focus({ preventScroll: true })); })}</>;
  return <div className="fact"><div className="what">{children}</div><button ref={ref} type="button" className={className} aria-label={`${button}: ${name}`} onClick={() => setOpen(true)}>{button}</button></div>;
}

export function Marks({ status, reveal, children }: { status: Status; reveal: Reveal; children?: ReactNode }) {
  const viewer = useWhoLooks();
  return <div className="marks-row"><Stamp status={status} /><SecrecyNote reveal={reveal} viewer={viewer} />{children}</div>;
}
export function FactView({ fact, voice }: { fact: Known; voice?: string }) {
  return (
    <>
      {voice ? <p className={voice}>“{fact.text}”</p> : <p>{fact.text}</p>}
      <Marks status={fact.status} reveal={fact.reveal}>{fact.learnsInChapter ? <span className="text-label">Learns it in chapter {fact.learnsInChapter}</span> : null}</Marks>
    </>
  );
}

/** One fact. `clear` is false when the thing has no meaning without it. */
export function OneFact({ id, path, fact, name, clear = true }: { id: string; path: Path; fact: Fact | null; name: string; clear?: boolean }) {
  const viewer = useWhoLooks();
  const first = useRef<Fact | null>(fact); // what I saw when I opened the form
  return (
    <Editable name={name} button={fact ? "Edit" : "Decide this"} className={fact ? "tool" : "decide"}
      form={(close) => <Remember value={fact} into={first}><FactForm name={name} start={fact} clear={clear ? "Make it undecided again" : null} onClose={close}
        onSave={(value, force) => save(id, [force ? overwrite(path, value) : replace(path, first.current, value)])} /></Remember>}>
      {fact ? <FactView fact={fact} /> : <FactLine fact={null} viewer={viewer} />}
    </Editable>
  );
}
/** Keeps the value from the moment the form opened, even when newer data arrives behind it. */
function Remember<T>({ value, into, children }: { value: T; into: { current: T }; children: ReactNode }) {
  const done = useRef(false);
  if (!done.current) { into.current = value; done.current = true; }
  return children;
}

export function ManyFacts({ id, path, facts, name, knowledge = false, voice, adding = true }: { id: string; path: Path; facts: Known[]; name: string; knowledge?: boolean; voice?: string; adding?: boolean }) {
  const viewer = useWhoLooks(), list = useId();
  const blank = (f: Known): Known => (knowledge ? { ...f, learnsInChapter: f.learnsInChapter ?? null } : f);
  return (
    <>
      {facts.length > 0 && <ul className="facts" aria-label={name}>{facts.map((f, i) => <li key={`${list}${i}`}><Item id={id} path={path} fact={f} name={name} knowledge={knowledge} voice={voice} /></li>)}</ul>}
      {adding && viewer.mode === "author" && (
        <Editable name={name} button={facts.length ? "Add" : "Decide this"} className={facts.length ? "tool add" : "decide"}
          form={(close) => <FactForm name={name} start={null} knowledge={knowledge} clear={null} onClose={close} onSave={(value) => save(id, [add(path, blank(value!))])} />}>
          {facts.length === 0 && <FactLine fact={null} viewer={viewer} />}
        </Editable>
      )}
    </>
  );
}
function Item({ id, path, fact, name, knowledge, voice }: { id: string; path: Path; fact: Known; name: string; knowledge: boolean; voice?: string }) {
  const first = useRef(fact);
  const change = (value: Known | null, force: boolean): Change => {
    if (!force) return swap(path, first.current, value);
    return value ? add(path, value) : { path, next: (now) => now ?? CONFLICT }; // someone already removed it
  };
  return (
    <Editable name={`${name}: ${say(fact.text).slice(0, 40)}`} button="Edit"
      form={(close) => <Remember value={fact} into={first}><FactForm name={name} start={fact} knowledge={knowledge} clear="Remove it" onClose={close} onSave={(value, force) => save(id, [change(value, force)])} /></Remember>}>
      <FactView fact={fact} voice={voice} />
    </Editable>
  );
}

/** The card itself: its real name, how sure it is, and who may know that it exists. */
export function CardForm({ id, name, status, reveal, ask = "Real name", onClose }: { id: string; ask?: string; name: string | null; status: Status; reveal: Reveal; onClose: () => void }) {
  const [was] = useState({ name, status, reveal });
  const [now, setNow] = useState({ name: name ?? "", status, reveal });
  const next = { ...now, name: now.name.trim() || null };
  const changes = (force: boolean) => (["name", "status", "reveal"] as const).filter((k) => next[k] !== was[k]).map((k) => (force ? overwrite([k], next[k]) : replace([k], was[k], next[k])));
  return (
    <Form onClose={onClose} onSave={async (force) => { const c = changes(force); return c.length ? save(id, c) : { ok: true }; }}>
      <label className="ask">{ask}<input type="text" autoFocus value={now.name} placeholder="Not chosen yet" onChange={(e) => setNow({ ...now, name: e.target.value })} /></label>
      <p className="soft text-label">Readers see this name everywhere this card is shown.</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="ask">How sure<select value={now.status} onChange={(e) => setNow({ ...now, status: e.target.value as Status })}>{STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
        <RevealPicker value={now.reveal} onChange={(r) => setNow({ ...now, reveal: r })} />
      </div>
    </Form>
  );
}
