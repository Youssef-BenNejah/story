import { useState } from "react";
import { Link } from "react-router";
import { own, rulesBy } from "../data/knowledge.ts";
import { nameOf } from "../data/people.ts";
import type { Codex } from "../data/schema.ts";
import { save, type Change } from "../data/useCodex.ts";
import { eventLink } from "../people/Around.tsx";
import { Editable, Form, OneFact } from "../people/Edit.tsx";
import { useChoice } from "../time/bits.tsx";
import { STAMP } from "../ui/Stamp.tsx";
import { Empty, Page, Shelf, type Seen } from "./Shelf.tsx";

export const Rules = () => <Shelf title="Rules">{(seen) => <Book {...seen} />}</Shelf>;
type Rule = Codex["rules"][number];

function Book({ codex, author, who }: Seen) {
  const [words, setWords] = useState(""), all = own(codex.rules), used = new Set(all.map((r) => r.rule.status));
  const statuses = author && used.size > 1 ? (["confirmed", "for-now", "proposed", "open", "to-check"] as const).filter((s) => used.has(s)) : [];
  const [{ status = "" }, choose] = useChoice({ status: [...statuses] }), sections = rulesBy(codex, { words, status }), n = sections.reduce((sum, s) => sum + s.rules.length, 0);
  return (
    <Page title="Rules">
      {all.length === 0 ? <Empty author={author}>No rules yet. They appear when the story has them.</Empty> : <>
        <div className="flex flex-wrap items-end gap-4">
          <label className="ask grow-search">Search the rules<input type="search" value={words} onChange={(e) => setWords(e.target.value)} /></label>
          {statuses.length > 0 && <label className="ask">Status<select value={status} onChange={(e) => choose("status", e.target.value)}><option value="">All</option>{statuses.map((s) => <option key={s} value={s}>{s === "confirmed" ? "Confirmed" : STAMP[s].charAt(0) + STAMP[s].slice(1).toLowerCase()}</option>)}</select></label>}
          <p role="status" className={n === all.length ? "sr-only" : "pb-2 text-steel"}>{n === 0 ? "No rule fits. Use other words, or choose All." : `${n} ${n === 1 ? "rule" : "rules"}`}</p>
        </div>
        {sections.length > 1 && <nav aria-label="Areas" className="areas">{sections.map((s) => <a key={s.area} href={`#${s.area}`}>{s.title}</a>)}</nav>}
        <div className="rule-book">{sections.map((s) => <section key={s.area} id={s.area} aria-labelledby={`${s.area}-t`}><h3 id={`${s.area}-t`} className="sign">{s.title}</h3>
          <ul className="sheet">{s.rules.map((r) => <li key={r.id} id={r.id}>
            <OneFact id={r.id} path={["rule"]} fact={r.rule} name={r.label} clear={false} />
            {author && <Tied rule={r} codex={codex} who={who} field="usedInIds" title="Used in" button="Link where it is used" />}
            {author && <Tied rule={r} codex={codex} who={who} field="brokenByIds" title="May be broken by" button="Link what may break it" />}
          </li>)}</ul></section>)}</div></>}
    </Page>
  );
}

/** The events that use a rule or may break it. I choose them: the app never guesses. */
function Tied({ rule, codex, who, field, title, button }: { rule: Rule; codex: Codex; who: string; field: "usedInIds" | "brokenByIds"; title: string; button: string }) {
  const events = own(codex.events), linked = events.filter((e) => rule[field].includes(e.id));
  return (
    <Editable button={linked.length ? "Change" : button} name={rule.label} form={(close) => <Pick rule={rule} events={events} field={field} title={title} onClose={close} />}>
      {linked.length > 0 && <p className="text-label"><strong>{title}</strong> {linked.map((e, i) => <span key={e.id}>{i > 0 && ", "}<Link className="tie-link" to={eventLink(e.id, who)}>{nameOf(e)}</Link></span>)}</p>}
    </Editable>
  );
}
function Pick({ rule, events, field, title, onClose }: { rule: Rule; events: Codex["events"]; field: "usedInIds" | "brokenByIds"; title: string; onClose: () => void }) {
  const [was] = useState(rule[field]), [now, setNow] = useState(new Set(rule[field]));
  // Only my own ticks change. A link that somebody else added meanwhile stays.
  const change: Change = { path: [field], next: (file) => [...(file as string[]).filter((id) => !was.includes(id) || now.has(id)), ...[...now].filter((id) => !was.includes(id) && !(file as string[]).includes(id))] };
  return (
    <Form onClose={onClose} onSave={() => save(rule.id, [change])}>
      <fieldset><legend className="sub">{title}</legend>{events.length === 0 ? <p>No events yet.</p> : <div className="ticks">{events.map((e) => <label key={e.id} className="tick"><input type="checkbox" checked={now.has(e.id)} onChange={(ev) => { const next = new Set(now); if (ev.target.checked) next.add(e.id); else next.delete(e.id); setNow(next); }} />{nameOf(e)}</label>)}</div>}</fieldset>
    </Form>
  );
}
