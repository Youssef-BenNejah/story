import { full } from "../data/picture.ts";
import { useEffect, useRef } from "react";

type Shot = { src: string; alt: string };

/** One picture, as large as the screen. The arrow keys turn the pages. */
export function Large({ title, shots, shot, turn, onClose }: { title: string; shots: Shot[]; shot: Shot; turn: (by: number) => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), many = shots.length > 1;
  useEffect(() => { const d = box.current; d?.showModal(); return () => d?.close(); }, []);
  return (
    <dialog ref={box} className="large" aria-label={`${title}, large picture`} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === box.current) onClose(); }}
      onKeyDown={(e) => { if (many && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); turn(e.key === "ArrowRight" ? 1 : -1); } }}>
      <img src={full(shot.src)} alt={shot.alt} />
      <div className="large-bar"><p><strong>{title}</strong> <span>{shot.alt}</span></p>
        {many && <><button type="button" className="act" onClick={() => turn(-1)}>Previous</button><button type="button" className="act" onClick={() => turn(1)}>Next</button></>}
        <button type="button" className="act" onClick={onClose}>Close</button></div>
    </dialog>
  );
}
