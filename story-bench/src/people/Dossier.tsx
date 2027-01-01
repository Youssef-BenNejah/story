import { online } from "../online.ts";
import { Fragment, useMemo, type ReactNode } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { groupOf, lifeOf } from "../board/graph.ts";
import { decidedOf, fieldsOf, isEmpty, lifeEvents, nameOf, tiesOf, twistsOf, valueOf, type FieldArea, type Person, type Scene, type Tie } from "../data/people.ts";
import type { Codex } from "../data/schema.ts";
import type { Fact } from "../data/selectors.ts";
import { knowledgeAt } from "../data/time.ts";
import { replace, save } from "../data/useCodex.ts";
import { LIFE } from "../ui/Print.tsx";
import { Around, eventLink, personLink, wallLink } from "./Around.tsx";
import { Circles } from "./Circle.tsx";
import { DecidedRing } from "./DecidedRing.tsx";
import { CardForm, Editable, ManyFacts, Marks, OneFact, WhoLooks } from "./Edit.tsx";
import { Looks } from "./Looks.tsx";
import { Portrait } from "./Portrait.tsx";
import "./people.css";

export function Dossier() {
  const { id = "" } = useParams();
  const { seen, viewer, frame } = useSeen();
  const [params] = useSearchParams();
  const person = seen?.characters.find((c) => c.id === id && !c.sample);
  // The address of a hidden person must not stay on the reader's screen.
  if (seen && !person && viewer.mode === "reader") return <Navigate to={`/people${whoIn(params)}`} replace />;
  return (
    <PageFrame {...frame} title={person ? nameOf(person) : "People"}>
      <WhoLooks value={viewer}>
        {seen && person && <Page key={person.id} person={person} codex={seen} author={viewer.mode === "author"} chapter={viewer.chapter ?? null} />}
        {seen && !person && <main className="p-8"><h2 className="font-title text-4xl font-extrabold">Nobody has this address</h2><Link to="/people" className="mt-4 inline-block py-3 underline">See all people</Link></main>}
      </WhoLooks>
    </PageFrame>
  );
}

function Page({ person, codex, author, chapter }: { person: Person; codex: Codex; author: boolean; chapter: number | null }) {
  const mind = knowledgeAt(person, chapter);
  const [params] = useSearchParams(), who = whoIn(params);
  const ties = useMemo(() => tiesOf(codex, person.id), [codex, person.id]);
  const scenes = useMemo(() => lifeEvents(codex, person.id), [codex, person.id]);
  const { twists, clueIds } = useMemo(() => twistsOf(codex, person.id), [codex, person.id]);
  const life = lifeOf(person, chapter), state = person.states.filter((s) => s.from === null || chapter === null || s.from <= chapter).at(-1);
  const stateAt = state ? person.states.indexOf(state) : -1;
  const groups = person.groups.map((g) => ({ ...g, group: codex.groups.find((x) => x.id === g.groupId), now: g.groupId === groupOf(person, chapter) })).filter((g) => g.group);
  const weapons = codex.weapons.filter((w) => !w.sample && person.weaponIds.includes(w.id));
  const decided = decidedOf(codex, person);
  const voice = person.id === "char_hero" ? "quote font-hero" : person.id === "char_girl" ? "quote font-girl" : "quote";
  const said = person.answers;
  /** The words of the sheet beside the links. Without both, a button to decide it. */
  const answer = (key: keyof Person["answers"], name: string, linked: boolean) => (said[key] || (author && !linked)) && <OneFact id={person.id} path={["answers", key]} fact={said[key]} name={name} />;
  const fields = (area: FieldArea) => <Fields area={area} person={person} author={author} voice={voice} />;
  const has = (area: FieldArea) => author || fieldsOf(area).some((f) => !isEmpty(valueOf(person, f)));
  const love = ties.filter((t) => t.relation.type === "love"), family = ties.filter((t) => t.relation.type === "family");
  const hiddenPerson = person.lossAndGain !== null || groups.some((g) => g.group!.kind === "hidden");

  return (
    <main className="dossier">
      <article className="sheet job" data-status={person.status} aria-labelledby="who">
        <header>
          <div className="min-w-0">
            <p className="print-only">{author ? "Author's copy. It contains secrets." : `What a reader knows in chapter ${chapter}.`}</p>
            <h2 id="who" className="who">{nameOf(person)}</h2>
            {person.name && person.label !== person.name && <p className="soft">{person.label}</p>}
            <Editable button="Edit this card" name={nameOf(person)} form={(close) => <CardForm id={person.id} name={person.name} status={person.status} reveal={person.reveal} onClose={close} />}>
              {author && !person.name && <p className="soft">Real name not chosen yet</p>}
              <Marks status={person.status} reveal={person.reveal} />
            </Editable>
          </div>
          <div className="tools">
            {author && <DecidedRing {...decided} />}
            <Link to={wallLink(person.id, who)} className="quiet">Show on the wall</Link>
            <Link to={`/people/compare${who ? `${who}&` : "?"}a=${person.id}`} className="quiet">Compare</Link>
            <button type="button" className="quiet" onClick={() => void printPage()}>Print or save as PDF</button>
          </div>
        </header>

        <div className="left">
          <Portrait person={person} life={life} />
          <dl>
            {(author || state || said.state) && <Row label="State now">
              {state && <p>{LIFE[state.state]}{state.from ? `, since chapter ${state.from}` : ""}</p>}
              {state?.note && <OneFact id={person.id} path={["states", stateAt, "note"]} fact={state.note} name="Note about the state" />}
              {answer("state", "State now", !!state)}
            </Row>}
            {(author || groups.length > 0 || said.group) && <Row label="Group">
              {groups.map((g) => <p key={`${g.groupId}${g.from}`}><Link to={`/groups/${g.groupId}${who}`} className="tie-link">{nameOf(g.group!)}</Link>{g.role ? `, ${g.role}` : ""}{g.now || !g.to ? "" : ` until chapter ${g.to}`}</p>)}
              {answer("group", "Group", groups.length > 0)}
            </Row>}
            {(author || love.length > 0 || said.love) && <Row label="Love"><TieLinks ties={love} who={who} />{answer("love", "Love", love.length > 0)}</Row>}
            {(author || family.length > 0 || said.family) && <Row label="Family"><TieLinks ties={family} who={who} />{answer("family", "Family", family.length > 0)}</Row>}
            {(author || weapons.length > 0 || said.weapon) && <Row label="Weapon">
              {weapons.map((w) => <Fragment key={w.id}><p><Link className="tie-link" to={`/weapons/${w.id}${who}`}>{nameOf(w)}</Link></p><Marks status={w.status} reveal={w.reveal} /></Fragment>)}
              {answer("weapon", "Weapon", weapons.length > 0)}
            </Row>}
          </dl>
          {fields("tastes")}
        </div>

        <div className="right">
          {fields("facts")}
          {has("inside") && <Part title="Inside">{fields("inside")}<More person={person} area="inside" /></Part>}
          {hiddenPerson && author && (person.lossAndGain || !online) && <Part title="What the infection did">
            {person.lossAndGain ? <dl>{([["loss", "It took"], ["gain", "It gave"], ["price", "The price"]] as const).map(([k, label]) => <Row key={k} label={label}><OneFact id={person.id} path={["lossAndGain", k]} fact={person.lossAndGain![k]} name={label} /></Row>)}</dl>
              : <button type="button" className="quiet" onClick={() => void save(person.id, [replace(["lossAndGain"], null, { loss: null, gain: null, price: null })])}>Start this part</button>}
          </Part>}
          {has("voice") && <Part title="Voice">{fields("voice")}</Part>}
          {has("abilities") && <Part title="Strong and weak">{fields("abilities")}</Part>}
          {(has("change") || person.details.some((d) => d.area === "change")) && <Part title="Change">{fields("change")}<More person={person} area="change" /></Part>}
          {(author || person.storyCircle.some((c) => c.steps.some(Boolean))) && <Part title="Story circle"><Circles person={person} codex={codex} /></Part>}
        </div>
      </article>

      <Looks person={person}><More person={person} area="look" /></Looks>

      <div className="below">
        {(author || ties.length > 0) && <Hung title="Relations">{ties.length ? <Around ties={ties} /> : <p className="soft">No thread is tied to this person yet.</p>}</Hung>}
        {(author || scenes.length > 0) && <Hung title="Life, in real order">{scenes.length ? <Scenes scenes={scenes} who={who} /> : <p className="soft">This person is in no event yet.</p>}</Hung>}
        {(author || mind.knows.length + mind.learned.length > 0) && <Hung title={author && chapter ? `Knows in chapter ${chapter}` : "Knows"}>
          {mind.learned.length > 0 && <div className="mb-2"><ManyFacts id={person.id} path={["doesNotKnow"]} facts={mind.learned} name="Learned" knowledge adding={false} /></div>}
          <ManyFacts id={person.id} path={["knows"]} facts={mind.knows} name="Knows" knowledge />
        </Hung>}
        {(author || mind.not.length + mind.later.length > 0) && <Hung title={author && chapter ? `Does not know in chapter ${chapter}` : "Does not know"}>
          {mind.later.length > 0 && <div className="mb-2"><ManyFacts id={person.id} path={["knows"]} facts={mind.later} name="Learns later" knowledge adding={false} /></div>}
          <ManyFacts id={person.id} path={["doesNotKnow"]} facts={mind.not} name="Does not know" knowledge />
        </Hung>}
        {(author || twists.length > 0) && <Hung title="Twists and clues">
          {twists.length > 0 && <ul className="facts">{twists.map((t) => <li key={t.id}><p><Link className="tie-link" to={`/twists/${t.id}${who}`}>{nameOf(t)}</Link></p><Marks status={t.status} reveal={t.reveal} /></li>)}</ul>}
          {clueIds.length > 0 && <p>Clues in these scenes: {clueIds.join(", ")}</p>}
          {twists.length === 0 && clueIds.length === 0 && <p className="soft">Nothing yet.</p>}
        </Hung>}
      </div>
    </main>
  );
}

/** Pictures far down the page are not loaded yet, and paper cannot wait for them. */
async function printPage() {
  const pictures = [...document.querySelectorAll<HTMLImageElement>(".dossier img")];
  for (const p of pictures) p.loading = "eager";
  await Promise.all(pictures.map((p) => p.decode().catch(() => undefined)));
  print();
}
const Row = ({ label, children }: { label: string; children: ReactNode }) => <div className="field"><dt>{label}</dt><dd>{children}</dd></div>;
const Part = ({ title, children }: { title: string; children: ReactNode }) => <section className="part"><h3>{title}</h3>{children}</section>;
const Hung = ({ title, children }: { title: string; children: ReactNode }) => <section className="hung-part"><h3 className="sign">{title}</h3>{children}</section>;

function Fields({ area, person, author, voice }: { area: FieldArea; person: Person; author: boolean; voice: string }) {
  const list = fieldsOf(area).map((f) => ({ ...f, value: valueOf(person, f) })).filter((f) => author || !isEmpty(f.value));
  if (list.length === 0) return null;
  return <dl className={area === "facts" ? "facts" : undefined}>{list.map((f) => (
    <Row key={f.label} label={f.label}>
      {f.list ? <ManyFacts id={person.id} path={f.path} facts={f.value as Fact[]} name={f.label} voice={f.label === "Sample lines" ? voice : undefined} /> : <OneFact id={person.id} path={f.path} fact={f.value as Fact | null} name={f.label} />}
    </Row>
  ))}</dl>;
}

/** What a full character file says beyond the fixed fields. */
function More({ person, area }: { person: Person; area: Person["details"][number]["area"] }) {
  const mine = person.details.map((d, at) => ({ d, at })).filter((x) => x.d.area === area);
  return mine.length > 0 && <dl className={area === "look" ? "body-facts" : undefined}>{mine.map(({ d, at }) => <Row key={d.title} label={d.title}><ManyFacts id={person.id} path={["details", at, "facts"]} facts={d.facts} name={d.title} /></Row>)}</dl>;
}

function TieLinks({ ties, who }: { ties: Tie[]; who: string }) {
  return ties.map((t) => <Fragment key={t.relation.id}><p><Link to={t.other.person ? personLink(t.other.id, who) : `/groups/${t.other.id}${who}`} className="tie-link">{t.other.title}</Link></p><Marks status={t.relation.text.status} reveal={t.relation.text.reveal} /></Fragment>);
}

function Scenes({ scenes, who }: { scenes: Scene[]; who: string }) {
  const placed = scenes.filter((s) => s.order !== null), loose = scenes.filter((s) => s.order === null);
  const item = (s: Scene) => (
    <li key={s.id}>
      <Link to={eventLink(s.id, who)} className="name">{s.title}</Link>
      <p className="text-label">{[s.roles.join(", "), s.date, s.chapters.length ? `chapter ${s.chapters.join(", ")}` : null].filter(Boolean).join(", ")}</p>
      <p>{s.action.text}</p>
      <Marks status={s.status} reveal={s.reveal} />
    </li>
  );
  return (
    <>
      {placed.length > 0 && <ol className="course">{placed.map(item)}</ol>}
      {loose.length > 0 && <><h4 className="sub mt-5">Not placed in time yet</h4><ul className="course loose">{loose.map(item)}</ul></>}
    </>
  );
}
