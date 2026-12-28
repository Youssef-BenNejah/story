import { useState } from "react";
import { blockedJobs, own, promptFor, readerQuestions, sayJob, todo, type Asked, type Question } from "../data/knowledge.ts";
import { CardForm, Editable, Marks, OneFact } from "../people/Edit.tsx";
import { useChoice } from "../time/bits.tsx";
import { tiltOf } from "../ui/Card.tsx";
import { Empty, Page, Shelf, type Seen } from "./Shelf.tsx";

export const ReaderQuestions = () => <Shelf title="Reader questions">{(seen) => <QuestionWall {...seen} />}</Shelf>;

function QuestionWall({ codex, author, chapter }: Seen) {
  const all = readerQuestions(codex, chapter), of = (s: Asked["state"]) => all.filter((a) => a.state === s);
  const open = of("open"), answered = of("answered"), later = of("later"), unplaced = of("unplaced"), oldest = Math.max(0, ...open.map((a) => (chapter ?? 0) - (a.opened ?? 0)));
  const placed = open.length + answered.length + later.length > 0;
  return (
    <Page title={chapter ? `What the reader asks in chapter ${chapter}` : "What the reader asks"}>
      {all.length === 0 && <Empty author={author}>No reader questions yet. They appear when the story has them.</Empty>}
      {placed && <p className="counts"><strong>{open.length + answered.length}</strong> opened, <strong>{open.length}</strong> still open, <strong>{answered.length}</strong> answered{chapter && oldest > 0 ? `. The oldest has been open for ${oldest} ${oldest === 1 ? "chapter" : "chapters"}` : ""}.</p>}
      <Notes title="Still open" list={open} author={author} hide={!placed} />
      <Notes title="Answered" list={answered} author={author} />
      {author && <Notes title="Asked later" list={later} author />}
      {author && <Notes title="In no chapter yet" list={unplaced} author lead="Choose Edit and set the chapter in which the reader begins to ask." />}
    </Page>
  );
}
function Notes({ title, list, author, lead, hide = false }: { title: string; list: Asked[]; author: boolean; lead?: string; hide?: boolean }) {
  if (list.length === 0 || hide) return null;
  return (
    <section className="mt-10"><h3 className="sign">{title}</h3>{lead && <p className="mt-2 max-w-prose text-steel">{lead}</p>}
      <ul className="asks">{list.map(({ question: q, opened, answered }) => (
        <li key={q.id} id={q.id} className="card" data-status={q.status === "open" ? "confirmed" : q.status} style={{ "--tilt": `${tiltOf(q.id) / 2}deg`, "--pin": "var(--color-violet)" } as React.CSSProperties}><span className="pin" aria-hidden="true" />
          <div className="ask-text"><OneFact id={q.id} path={["question"]} fact={q.question} name={`Question: ${q.question.text}`} clear={false} /></div>
          {(author || q.answer) && <div className="mt-3"><p className="sub">Answer</p><OneFact id={q.id} path={["answer"]} fact={q.answer} name={`Answer to: ${q.question.text}`} /></div>}
          {author && opened !== null && <p className="mt-2 text-label">Asked from chapter {opened}{answered ? `, answered in chapter ${answered}` : ""}</p>}
        </li>))}</ul>
    </section>
  );
}

export const Undecided = () => <Shelf title="Not decided yet" papers>{(seen) => <List {...seen} />}</Shelf>;

function List({ codex }: Seen) {
  const jobs = blockedJobs(codex), [{ job = "" }, choose] = useChoice({ job: jobs.map(([j]) => j) }), { open, forNow, decided } = todo(codex, job || null);
  return (
    <Page title="Not decided yet">
      {own(codex.questions).every((q) => q.kind !== "author") && <Empty author>No open question. They appear when the story has them.</Empty>}
      {jobs.length > 0 && <fieldset className="jobs"><legend>Show what holds up</legend>
        <label className="choice"><input type="radio" name="job" className="sr-only" checked={!job} onChange={() => choose("job", "")} />Everything</label>
        {jobs.map(([j, n]) => <label key={j} className="choice"><input type="radio" name="job" className="sr-only" checked={job === j} onChange={() => choose("job", j)} />{sayJob(j)}<span className="job-count">{n}</span></label>)}</fieldset>}
      {open.length > 0 && <><h3 className="sr-only">Still open</h3><ol className="sheet todo">{open.map((q) => <Todo key={q.id} q={q} />)}</ol></>}
      {open.length === 0 && jobs.length === 0 && decided.length > 0 && <p role="status" className="text-xl">Everything on this list is decided.</p>}
      {forNow.length > 0 && <section className="mt-12"><h3 className="sign mb-4">Decided for now</h3><ol className="sheet todo">{forNow.map((q) => <Todo key={q.id} q={q} />)}</ol></section>}
      {decided.length > 0 && <details className="drawer mt-12"><summary>Already decided: {decided.length}</summary><div><ol className="sheet todo">{decided.map((q) => <Todo key={q.id} q={q} done />)}</ol></div></details>}
    </Page>
  );
}
function Todo({ q, done = false }: { q: Question; done?: boolean }) {
  return (
    <li id={q.id}>
      <div className="min-w-0">
        <h4 className="name">{q.question.text}</h4>
        <Editable button="Edit this card" name={q.question.text} form={(close) => <CardForm ask="Short title" id={q.id} name={q.name} status={q.status} reveal={q.reveal} onClose={close} />}><Marks status={q.status === "open" ? "confirmed" : q.status} reveal="public"></Marks></Editable>
        {q.options.length > 0 && <><p className="sub mt-2">Ideas so far</p><ul className="ideas">{q.options.map((o) => <li key={o.text}>{o.text}</li>)}</ul></>}
        <div className="mt-2"><OneFact id={q.id} path={["answer"]} fact={q.answer} name={`Answer to: ${q.question.text}`} /></div>
      </div>
      {!done && <div className="todo-side">{q.blocks.length > 0 ? <p><strong className="sub">Holds up</strong><br />{q.blocks.map(sayJob).join(", ")}</p> : <p className="soft">Holds up nothing</p>}<CopyPrompt q={q} /></div>}
    </li>
  );
}
export function CopyPrompt({ q }: { q: Question }) {
  const [state, setState] = useState<"" | "copied" | "failed">(""), text = promptFor(q);
  const copy = async () => { try { await navigator.clipboard.writeText(text); setState("copied"); setTimeout(() => setState(""), 4000); } catch { setState("failed"); } };
  return <div><button type="button" className="act" aria-label={`Copy as prompt: ${q.question.text}`} onClick={() => void copy()}>{state === "copied" ? "Copied" : "Copy as prompt"}</button>
    <span role="status" className="sr-only">{state === "copied" ? "Copied. Paste it in the writer session." : ""}</span>
    {state === "failed" && <label className="ask mt-2">The browser did not allow copying. Copy this text yourself:<textarea readOnly rows={6} value={text} onFocus={(e) => e.target.select()} /></label>}</div>;
}
