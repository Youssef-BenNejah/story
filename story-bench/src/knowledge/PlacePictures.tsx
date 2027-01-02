import { small } from "../data/picture.ts";
import { useState } from "react";
import type { Place } from "../data/knowledge.ts";
import { nameOf } from "../data/people.ts";
import { Large } from "../ui/Large.tsx";

/** The real picture of a place. A click opens it as large as the screen; the arrow keys turn the pages. */
export function PlacePictures({ place, author }: { place: Place; author: boolean }) {
  const [at, setAt] = useState(0), [large, setLarge] = useState(false), [gone, setGone] = useState<string[]>([]);
  const shots = place.images.filter((i) => !gone.includes(i.src)), shot = shots[Math.min(at, shots.length - 1)];
  if (!shot) return author ? <p className="no-picture">No picture of this place yet.</p> : null;
  return (
    <div className="place-pictures">
      <button type="button" className="place-photo" onClick={() => setLarge(true)}>
        <img src={small(shot.src, 600)} alt={shot.alt} draggable={false} onError={() => setGone((g) => [...g, shot.src])} />
        <span className="see-large">See it large</span>
      </button>
      {shots.length > 1 && <ul className="place-strip">{shots.map((s, i) => <li key={s.src}><button type="button" aria-label={s.alt} aria-pressed={s === shot} onClick={() => setAt(i)}><img src={small(s.src, 120)} alt="" draggable={false} /></button></li>)}</ul>}
      {large && <Large title={nameOf(place)} shots={shots} shot={shot} turn={(by) => setAt((shots.indexOf(shot) + by + shots.length) % shots.length)} onClose={() => setLarge(false)} />}
    </div>
  );
}
