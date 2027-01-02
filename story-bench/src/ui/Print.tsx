import { small, type Size } from "../data/picture.ts";
import { useState } from "react";
import type { Figure, Life } from "../board/graph.ts";

/** Paper cut-outs. They show only what is known: a grown person, a child, a dog. */
export const FIGURE: Record<Figure, string> = {
  adult: "M100 28c-17 0-28 13-28 31 0 13 6 25 14 31v9c-26 6-46 18-50 61h128c-4-43-24-55-50-61v-9c8-6 14-18 14-31 0-18-11-31-28-31Z",
  child: "M100 62c-16 0-27 12-27 28 0 11 5 20 13 25v6c-18 4-30 14-33 39h94c-3-25-15-35-33-39v-6c8-5 13-14 13-25 0-16-11-28-27-28Z",
  dog: "M58 76 50 48l24 14c8-3 17-3 25 0l24-14-7 29 28 12c5 3 5 12-1 15l-27 8c4 18 12 26 24 48H48c6-22 14-32 14-50-7-9-9-22-4-34Z",
};
export const LIFE: Record<Life, string> = { alive: "Alive", missing: "Missing", bitten: "Bitten", turned: "Turned", dead: "Dead", unknown: "Fate unknown", "came-back": "Came back" };

/** The picture on a photo: my own image, or the paper figure. `lost` leaves the frame of a missing person empty. */
export function Print({ life, figure, image, lost = true, sign = true, size = 300 }: { life: Life; figure: Figure; image: { src: string; alt: string } | null; lost?: boolean; sign?: boolean; size?: Size }) {
  const [failed, setFailed] = useState<string | null>(null); // a picture file that is gone: the paper figure stands in
  return (
    <div className="print" data-lost={lost && life === "missing" && (!image || image.src === failed)}>
      {image && image.src !== failed ? <img src={small(image.src, size)} alt={image.alt} draggable={false} decoding="async" onError={() => setFailed(image.src)} /> : (
        <svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d={FIGURE[figure]} /></svg>
      )}
      {sign && life !== "alive" && <span className="life">{LIFE[life]}</span>}
    </div>
  );
}
