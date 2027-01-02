import { small } from "../data/picture.ts";
import { online } from "../online.ts";
import { useState, type ReactNode } from "react";
import type { Person } from "../data/people.ts";
import { Marks, OneFact, useWhoLooks } from "./Edit.tsx";
import { Details } from "./Portrait.tsx";

type Shot = { image: Person["images"][number]; at: number };

/** The model sheet: the same person from every side, and the same face in every mood. */
export function Looks({ person, children }: { person: Person; children: ReactNode }) {
  const shots = person.images.map((image, at) => ({ image, at })).filter((s) => s.image.label !== null);
  const faces = shots.filter((s) => s.image.kind === "expression"), views = shots.filter((s) => s.image.kind !== "expression");
  const written = person.details.some((d) => d.area === "look");
  if (shots.length === 0 && !written) return null;
  return (
    <section className="sheet looks" aria-labelledby="looks">
      <h3 id="looks" className="sign">Model sheet</h3>
      {views.length > 0 && <><h4 className="sub">From every side</h4><ul className="views">{views.map((s) => <Card key={s.image.src} shot={s} id={person.id} />)}</ul></>}
      {faces.length > 0 && <><h4 className="sub">Expressions</h4><ul className="faces">{faces.map((s) => <Card key={s.image.src} shot={s} id={person.id} />)}</ul></>}
      {written && <><h4 className="sub">Body and clothes</h4>{children}</>}
    </section>
  );
}

function Card({ shot: { image, at }, id }: { shot: Shot; id: string }) {
  const author = useWhoLooks().mode === "author";
  const [open, setOpen] = useState(false);
  return (
    <li>
      <div className="shot"><img src={small(image.src, 300)} alt={image.alt} loading="lazy" draggable={false} /></div>
      <h5 className="name">{image.label}</h5>
      {image.note && <OneFact id={id} path={["images", at, "note"]} fact={image.note} name={`${image.label}, face and body`} />}
      {author && image.reveal !== "public" && <Marks status="confirmed" reveal={image.reveal} />}
      {author && !online && !open && <button type="button" className="tool add" aria-label={`Picture details: ${image.label}`} onClick={() => setOpen(true)}>Picture details</button>}
      {open && <Details image={image} id={id} onClose={() => setOpen(false)} />}
    </li>
  );
}
