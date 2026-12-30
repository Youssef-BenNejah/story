import type { Block, Paper } from "../data/drafts.ts";
import { Plain, Words } from "./bits.tsx";

/** The marks as rows of ten, and each problem beside what changed. The rest stays as it is written. */
export function ReaderTest({ paper }: { paper: Paper }) {
  const all = [{ title: "", blocks: paper.intro }, ...paper.sections];
  return <>{all.map((s, i) => <section key={i} className="dr-section">{s.title && <h3 className="sign">{s.title}</h3>}{s.blocks.map((b, k) => <Part key={k} block={b} />)}</section>)}</>;
}
function Part({ block: b }: { block: Block }) {
  if (b.kind === "text" && /^\*\*[^*]+\*\*$/.test(b.text)) return <h4 className="sub dr-chain-name">{b.text.slice(2, -2)}</h4>;
  if (b.kind !== "table") return <Plain block={b} />;
  const mark = b.head.findIndex((_, i) => b.rows.length > 0 && b.rows.every((r) => /^\d+(?:\.\d+)?\s*\/\s*10$/.test(r[i] ?? "")));
  if (mark > 0) return (
    <div className="dr-marks sheet"><h4>{b.head[mark]}</h4><ol>{b.rows.map((r, i) => { const n = Math.round(parseFloat(r[mark]!)); return <li key={i}><span>{r.filter((_, k) => k !== mark && !(k === 0 && /^\d+$/.test(r[0]!))).join(", ")}</span><span className="dr-ten" aria-hidden="true">{Array.from({ length: 10 }, (_, k) => <i key={k} data-on={k < n} />)}</span><b>{r[mark]}</b></li>; })}</ol></div>
  );
  if (b.head.length === 2 && /problem/i.test(b.head[0]!)) return (
    <ul className="dr-fixes">{b.rows.map((r, i) => <li key={i} className="sheet"><div><h5>{b.head[0]}</h5><p><Words text={r[0]!} /></p></div><div className="dr-result"><h5>{b.head[1]}</h5><p><Words text={r[1] ?? ""} /></p></div></li>)}</ul>
  );
  return <Plain block={b} />;
}
