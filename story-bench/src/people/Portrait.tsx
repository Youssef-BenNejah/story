import { small } from "../data/picture.ts";
import { online } from "../online.ts";
import { useEffect, useRef, useState } from "react";
import { figureOf, type Life } from "../board/graph.ts";
import { nameOf, type Person } from "../data/people.ts";
import { add, save, sendImage, swap, toFront } from "../data/useCodex.ts";
import { Print } from "../ui/Print.tsx";
import { Form, Marks, RevealPicker, useWhoLooks } from "./Edit.tsx";

type Image = Person["images"][number];

/** The photo. The first picture is the main one. Every older version stays below it. */
export function Portrait({ person, life }: { person: Person; life: Life }) {
  const author = useWhoLooks().mode === "author";
  const [picked, setPicked] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const image = person.images.find((i) => i.src === picked) ?? person.images.find((i) => i.kind === "portrait") ?? person.images[0] ?? null;

  // A face or a view with a title hangs in its own part of the page.
  const strip = person.images.filter((i) => i.label === null);

  // A picture that misses the frame must not replace the whole page.
  useEffect(() => {
    const stop = (e: DragEvent) => e.preventDefault();
    addEventListener("dragover", stop); addEventListener("drop", stop);
    return () => { removeEventListener("dragover", stop); removeEventListener("drop", stop); };
  }, []);

  const receive = async (files: FileList | null) => {
    const one = files?.[0];
    if (!one || busy) return;
    setBusy(true); setTrouble(null);
    const sent = await sendImage(person.id, one);
    if ("error" in sent) setTrouble(sent.error);
    else {
      const result = await save(person.id, [add(["images"], { src: sent.src, alt: `Portrait of ${nameOf(person)}`, kind: "portrait", reveal: "unset" }, true)]);
      if (result.ok) setPicked(null); else setTrouble(result.message);
    }
    setBusy(false);
  };
  const act = async (change: Parameters<typeof save>[1]) => { const r = await save(person.id, change); setTrouble(r.ok ? null : r.message); if (r.ok) setPicked(null); };

  return (
    <div className="portrait">
      <div className="frame" data-over={over} data-life={life} style={{ viewTransitionName: "person" }}
        onDragOver={(e) => { if (author) { e.preventDefault(); setOver(true); } }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); if (author) void receive(e.dataTransfer.files); }}>
        <span className="pin" aria-hidden="true" />
        <Print life={life} figure={figureOf(person)} image={image} lost={image === null} size={600} />
        {over && <p className="drop">Drop it here</p>}
      </div>
      {author && image && <Marks status="confirmed" reveal={image.reveal} />}
      {strip.length > 1 && (
        <ul className="versions" aria-label="All pictures">
          {strip.map((i, n) => <li key={i.src}><button type="button" aria-pressed={i === image} onClick={() => { setPicked(i.src); setAsking(false); }}><img src={small(i.src, 120)} alt={`${n === 0 ? "Main picture" : `Picture ${n + 1}`}: ${i.alt}`} /></button></li>)}
        </ul>
      )}
      {author && !online && !asking && (
        <div className="mt-3 flex flex-wrap gap-x-1">
          <button type="button" className="quiet" disabled={busy} onClick={() => file.current?.click()}>{busy ? "Saving the picture…" : "Add a picture"}</button>
          {image && image !== person.images[0] && <button type="button" className="quiet" onClick={() => void act([toFront(["images"], image)])}>Make it the main one</button>}
          {image && <button type="button" className="quiet" onClick={() => setAsking(true)}>Picture details</button>}
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-label="Choose a picture" onChange={(e) => { void receive(e.target.files); e.target.value = ""; }} />
        </div>
      )}
      {author && !image && <p className="soft text-label">Or drop a PNG, JPG or WebP on the frame.</p>}
      {asking && image && <Details key={image.src} image={image} id={person.id} onClose={() => setAsking(false)} />}
      {trouble && <p role="alert" className="trouble mt-2">{trouble}</p>}
    </div>
  );
}

export function Details({ image, id, onClose }: { image: Image; id: string; onClose: () => void }) {
  const [was] = useState(image);
  const [alt, setAlt] = useState(image.alt), [reveal, setReveal] = useState(image.reveal), [gone, setGone] = useState(false);
  return (
    <Form onClose={onClose} ready={gone || alt.trim() !== ""} onSave={async (force) => {
      const mine = { ...image, alt: alt.trim(), reveal };
      if (!force) return save(id, [swap(["images"], was, gone ? null : mine)]);
      return gone ? { ok: true } : save(id, [add(["images"], mine)]); // someone took it off or changed it: put my version back
    }}
      extra={<label className="tick"><input type="checkbox" checked={gone} onChange={(e) => setGone(e.target.checked)} />Take it off this card</label>}>
      <label className="ask">What it shows<input type="text" autoFocus value={alt} disabled={gone} onChange={(e) => setAlt(e.target.value)} /></label>
      <RevealPicker value={reveal} onChange={setReveal} />
      {gone && <p className="text-label">The file stays in codex/images.</p>}
    </Form>
  );
}
