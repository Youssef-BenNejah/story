import { useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import { PageFrame, useSeen } from "../app/PageFrame.tsx";
import { whoIn } from "../app/useViewer.ts";
import { figureOf, lifeOf } from "../board/graph.ts";
import { fieldsOf, isEmpty, nameOf, valueOf, type Field, type Person } from "../data/people.ts";
import type { Fact } from "../data/selectors.ts";
import { Print } from "../ui/Print.tsx";
import { personLink } from "./Around.tsx";
import { FactView, WhoLooks } from "./Edit.tsx";
import "./people.css";

// Voice and want first: these two must never be the same.
const ORDER: Field[] = [...fieldsOf("voice"), ...fieldsOf("inside"), ...fieldsOf("abilities"), ...fieldsOf("change"), ...fieldsOf("tastes"), ...fieldsOf("facts")];
const plain = (v: Fact | null | Fact[]) => (Array.isArray(v) ? v : v ? [v] : []).map((f) => f.text.trim().toLowerCase()).sort().join("|");

export function Compare() {
  const { seen, viewer, frame } = useSeen();
  const [params, setParams] = useSearchParams(), who = whoIn(params);
  const author = viewer.mode === "author", chapter = viewer.chapter ?? null;
  const people = seen?.characters.filter((c) => !c.sample) ?? [];
  const a = people.find((p) => p.id === params.get("a")) ?? people[0];
  const b = people.find((p) => p.id === params.get("b") && p !== a) ?? people.find((p) => p !== a);
  const choose = (side: "a" | "b", id: string) => setParams((old) => { const next = new URLSearchParams(old); next.set("a", side === "a" ? id : a!.id); next.set("b", side === "b" ? id : b!.id); return next; }, { replace: true });
  // The address always names the two people on the screen, never someone hidden.
  const right = a && b ? `${a.id} ${b.id}` : "";
  useEffect(() => { if (right && right !== `${params.get("a")} ${params.get("b")}`) setParams((old) => { const next = new URLSearchParams(old), [x, y] = right.split(" "); next.set("a", x!); next.set("b", y!); return next; }, { replace: true }); }, [right, params, setParams]);

  return (
    <PageFrame {...frame} title="Compare">
      <WhoLooks value={viewer}>
        {seen && !(a && b) && <main className="p-8"><p>Two people are needed to compare.</p></main>}
        {seen && a && b && (
          <main className="px-4 pt-6 pb-24 lg:px-8">
            <h2 className="sr-only">Compare two people</h2>
            <div className="sheet compare" data-side={author ? "table" : "lists"}>
              {([["a", a, b], ["b", b, a]] as const).map(([side, p, other]) => (
                <div key={side} className="head">
                  <div className="mini"><Print life={lifeOf(p, chapter)} figure={figureOf(p)} image={p.images.find((i) => i.kind === "portrait") ?? null} sign={false} /></div>
                  <div className="min-w-0">
                    <h3 className="font-title text-3xl leading-tight font-extrabold"><Link className="inline-flex min-h-11 items-center" to={personLink(p.id, who)}>{nameOf(p)}</Link></h3>
                    <label className="ask"><span className="sr-only">{side === "a" ? "First person" : "Second person"}</span><select value={p.id} onChange={(e) => choose(side, e.target.value)}>{people.filter((x) => x !== other).map((x) => <option key={x.id} value={x.id}>{nameOf(x)}</option>)}</select></label>
                  </div>
                </div>
              ))}
              {author ? ORDER.map((f) => <Pair key={f.label} field={f} a={a} b={b} />)
                // For a reader, an empty place beside a full one would be a hint. So each side is its own list.
                : [a, b].map((p) => <dl key={p.id} aria-label={nameOf(p)}>{ORDER.filter((f) => !isEmpty(valueOf(p, f))).map((f) => <div key={f.label} className="field"><dt>{f.label}</dt><dd><Value value={valueOf(p, f)} /></dd></div>)}</dl>)}
            </div>
          </main>
        )}
      </WhoLooks>
    </PageFrame>
  );
}

function Pair({ field, a, b }: { field: Field; a: Person; b: Person }) {
  const x = valueOf(a, field), y = valueOf(b, field), equal = plain(x) !== "" && plain(x) === plain(y);
  return (
    <section className="pair" aria-label={field.label}>
      <h4 className="sub">{field.label}{equal && <span className="same">The same for both</span>}{isEmpty(x) && isEmpty(y) && <span className="soft"> Not decided yet for either</span>}</h4>
      {!(isEmpty(x) && isEmpty(y)) && <><div><span className="sr-only">{nameOf(a)}: </span><Value value={x} /></div><div><span className="sr-only">{nameOf(b)}: </span><Value value={y} /></div></>}
    </section>
  );
}
function Value({ value }: { value: Fact | null | Fact[] }) {
  const list = Array.isArray(value) ? value : value ? [value] : [];
  if (list.length === 0) return <p className="soft">Not decided yet</p>;
  return list.map((f, i) => <div key={i} className="mb-1"><FactView fact={f} /></div>);
}
