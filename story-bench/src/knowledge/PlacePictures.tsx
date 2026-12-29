import { useEffect, useRef, useState } from "react";
import type { Place } from "../data/knowledge.ts";
import { nameOf } from "../data/people.ts";

type Shot = Place["images"][number];

/** The real picture of a place. A click opens it as large as the screen; the arrow keys turn the pages. */
export function PlacePictures({ place, author }: { place: Place; author: boolean }) {
  const [at, setAt] = useState(0), [large, setLarge] = useState(false), [gone, setGone] = useState<string[]>([]);
  const shots = place.images.filter((i) => !gone.includes(i.src)), shot = shots[Math.min(at, shots.length - 1)];
  if (!shot) return author ? <p className="no-picture">No picture of this place yet.</p> : null;
  return (
    <div className="place-pictures">
      <button type="button" className="place-photo" onClick={() => setLarge(true)}>
        <img src={`/api/images/${shot.src}`} alt={shot.alt} draggable={false} onError={() => setGone((g) => [...g, shot.src])} />
        <span className="see-large">See it large</span>
      </button>
      {shots.length > 1 && <ul className="place-strip">{shots.map((s, i) => <li key={s.src}><button type="button" aria-label={s.alt} aria-pressed={s === shot} onClick={() => setAt(i)}><img src={`/api/images/${s.src}`} alt="" draggable={false} /></button></li>)}</ul>}
      {large && <Large title={nameOf(place)} shots={shots} shot={shot} turn={(by) => setAt((shots.indexOf(shot) + by + shots.length) % shots.length)} onClose={() => setLarge(false)} />}
    </div>
  );
}

function Large({ title, shots, shot, turn, onClose }: { title: string; shots: Shot[]; shot: Shot; turn: (by: number) => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), many = shots.length > 1;
  useEffect(() => { const d = box.current; d?.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={box} className="large" aria-label={`${title}, large picture`} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === box.current) onClose(); }}
      onKeyDown={(e) => { if (many && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); turn(e.key === "ArrowRight" ? 1 : -1); } }}>
      <img src={`/api/images/${shot.src}`} alt={shot.alt} />
      <div className="large-bar"><p><strong>{title}</strong> <span>{shot.alt}</span></p>
        {many && <><button type="button" className="act" onClick={() => turn(-1)}>Previous</button><button type="button" className="act" onClick={() => turn(1)}>Next</button></>}
        <button type="button" className="act" onClick={onClose}>Close</button></div>
    </dialog>
  );
}
