import { Link, Navigate, useParams, useSearchParams } from "react-router";
import { whoIn } from "../app/useViewer.ts";
import { figureOf, lifeOf } from "../board/graph.ts";
import { conflictsOf, lastOf, membersOf, own, staysAt, type Group } from "../data/knowledge.ts";
import { nameOf } from "../data/people.ts";
import type { Fact } from "../data/selectors.ts";
import { personLink, wallLink } from "../people/Around.tsx";
import { CardForm, Editable, FactView, ManyFacts, Marks, OneFact } from "../people/Edit.tsx";
import { Row, Soft } from "../time/bits.tsx";
import { Print } from "../ui/Print.tsx";
import { along, Empty, Now, Page, Ruler, Shelf, type Seen } from "./Shelf.tsx";

const KIND: Record<Group["kind"], string> = { survivors: "Survivors", enemy: "Enemies", community: "Community", hidden: "Hidden", distant: "Distant story" };

export const Groups = () => <Shelf title="Groups">{({ codex, author, who }) => {
  const groups = own(codex.groups);
  return (
    <Page title="Groups">
      {groups.length === 0 && <Empty author={author}>No groups yet. They appear when the story has them.</Empty>}
      <ul className="tarps">{groups.map((g) => { const members = membersOf(codex, g.id, null), line = g.belief ?? g.facts[0] ?? g.goal ?? g.rule; return (
        <li key={g.id} className="tarp-card" data-status={g.status}>
          <p className="text-label">{KIND[g.kind]}</p>
          <h3><Link className="name" to={`/groups/${g.id}${who}`}>{nameOf(g)}</Link></h3>
          <Marks status={g.status} reveal={g.reveal} />
          {line ? <div className="mt-2">{line.status === g.status && String(line.reveal) === String(g.reveal) ? <p>{line.text}</p> : <FactView fact={line} />}</div> : author && <p className="soft mt-2">Not decided yet</p>}
          {members.length > 0 && <p className="mt-2 text-label">{members.map((m) => nameOf(m.person)).join(", ")}</p>}
        </li>); })}</ul>
    </Page>
  );
}}</Shelf>;

export function GroupPage() {
  const { id = "" } = useParams(), [params] = useSearchParams();
  const find = (codex: Seen["codex"]) => codex.groups.find((g) => g.id === id && !g.sample);
  return <Shelf title={(c) => { const g = find(c); return g ? nameOf(g) : "Groups"; }}>{(seen) => {
    const g = find(seen.codex);
    if (g) return <Sheet key={g.id} g={g} {...seen} />;
    return seen.author ? <Page title="No group has this address"><Link to="/groups" className="inline-block py-3 underline">See all groups</Link></Page> : <Navigate to={`/groups${whoIn(params)}`} replace />;
  }}</Shelf>;
}

function Sheet({ g, codex, author, chapter, who }: { g: Group } & Seen) {
  const members = membersOf(codex, g.id, chapter), conflicts = conflictsOf(codex, g.id), name = nameOf(g);
  const leader = codex.characters.find((c) => c.id === g.leaderId), stay = staysAt(codex, chapter).find((s) => s.key === g.id), place = codex.places.find((p) => p.id === stay?.placeId);
  const weapons = own(codex.weapons).filter((w) => w.groupId === g.id), dated = members.some((m) => m.from !== null || m.to !== null), last = lastOf(members.flatMap((m) => [m.from, m.to]));
  const fact = (key: "belief" | "goal" | "rule" | "danger" | "weaponStyle", label: string) => (author || g[key]) && <Row key={key} label={label}><OneFact id={g.id} path={[key]} fact={g[key] as Fact | null} name={label} /></Row>;
  return (
    <main className="dossier">
      <article className="sheet job event-job" data-status={g.status} aria-labelledby="group-name">
        <header>
          <div className="min-w-0"><p className="soft">{KIND[g.kind]}</p><h2 id="group-name" className="who">{name}</h2>
            <Editable button="Edit this card" name={name} form={(close) => <CardForm id={g.id} name={g.name} status={g.status} reveal={g.reveal} onClose={close} />}><Marks status={g.status} reveal={g.reveal} /></Editable></div>
          <nav className="tools" aria-label="This group"><Link className="quiet" to={wallLink(g.id, who)}>Show on the wall</Link></nav>
        </header>
        <div className="left"><dl>
          {(author || leader) && <Row label="Leader">{leader ? <Link className="tie-link" to={personLink(leader.id, who)}>{nameOf(leader)}</Link> : <Soft>Not decided yet</Soft>}</Row>}
          {(author || place) && <Row label="Where">{place ? <Link className="tie-link" to={`/map${who ? `${who}&` : "?"}place=${place.id}`}>{nameOf(place)}</Link> : <Soft>Not decided yet</Soft>}</Row>}
          {weapons.length > 0 && <Row label="Weapons">{weapons.map((w) => <p key={w.id}><Link className="tie-link" to={`/weapons/${w.id}${who}`}>{nameOf(w)}</Link></p>)}</Row>}
        </dl></div>
        <div className="right">
          <dl>{fact("belief", "What it believes")}{fact("goal", "What it wants")}{fact("rule", "Its rule")}{fact("danger", "Its danger")}{fact("weaponStyle", "Its weapon style")}
            {(author || g.facts.length > 0) && <Row label="About it"><ManyFacts id={g.id} path={["facts"]} facts={g.facts} name={`About ${name}`} /></Row>}</dl>
          {(author || g.theirSide) && <section className="their-side"><h3>Their side of the story</h3><OneFact id={g.id} path={["theirSide"]} fact={g.theirSide} name="Their side of the story" /></section>}
        </div>
      </article>
      {(author || members.length > 0) && <section className="strip-part"><h3 className="sign">Members{chapter ? ` in chapter ${chapter}` : ""}</h3>
        {members.length === 0 ? <Soft>Nobody belongs to this group yet.</Soft> : <>
          <ul className="crew">{members.map((m) => <li key={`${m.person.id}${m.from}`} data-now={m.now}>
            <Link to={personLink(m.person.id, who)} className="mini" aria-hidden="true" tabIndex={-1}><Print life={lifeOf(m.person, chapter)} figure={figureOf(m.person)} image={m.person.images.find((i) => i.kind === "portrait") ?? null} sign={false} /></Link>
            <div className="min-w-0 flex-1"><Link to={personLink(m.person.id, who)} className="name">{nameOf(m.person)}</Link>{m.role && <p className="text-label">{m.role}</p>}
              {dated && <><p className="text-label">{m.from === null && m.to === null ? (author ? "Dates not decided yet" : "") : `${m.from ? `From chapter ${m.from}` : "From the start"}${m.to ? ` to chapter ${m.to}` : ""}`}{m.now ? "" : ", not here now"}</p><div className="spell"><span style={{ left: `${along(m.from ?? 1, last)}%`, right: `${100 - along(m.to ?? last, last)}%` }} /><Now chapter={chapter} last={last} /></div></>}</div>
          </li>)}</ul>
          {dated ? <Ruler last={last} /> : author && <Soft>In which chapters they join or leave is not decided yet.</Soft>}</>}
      </section>}
      {(author || conflicts.length > 0) && <section className="strip-part"><h3 className="sign">Conflicts</h3>
        {conflicts.length === 0 ? <Soft>No conflict yet. Threads such as hates, distrusts or betrays appear here.</Soft> : <ul className="papers">{conflicts.map((t) => <li key={t.relation.id} className="sheet paper"><p className="sub">{t.words}</p><OneFact id={t.relation.id} path={["text"]} fact={t.relation.text} name={t.words} clear={false} /></li>)}</ul>}
      </section>}
    </main>
  );
}
