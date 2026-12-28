import title from "@fontsource-variable/big-shoulders/files/big-shoulders-latin-wght-normal.woff2?url";
import sign from "@fontsource-variable/big-shoulders-stencil/files/big-shoulders-stencil-latin-wght-normal.woff2?url";
import reading from "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?url";
import { useRef, useState } from "react";
import { pictureData, saveFile } from "../desk/files.ts";
import type { Shot } from "./picture.ts";

const FONTS: [string, string, string][] = [["Big Shoulders Variable", title, "100 900"], ["Big Shoulders Stencil Variable", sign, "100 900"], ["Atkinson Hyperlegible Next Variable", reading, "200 800"]];
const asData = async (blob: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = () => no(new Error("A file could not be read.")); r.readAsDataURL(blob); });
const MOST = 8000; // pixels on the long side: a browser cannot draw much more

export function SavePicture({ shot, name }: { shot: () => Shot; name: string }) {
  const [says, setSays] = useState(""), box = useRef<HTMLDetailsElement>(null);
  const make = async (type: "png" | "svg") => {
    setSays("Drawing…");
    try {
      const { drawWall } = await import("./picture.ts"), it = shot(), root = getComputedStyle(document.documentElement), pen = document.createElement("canvas").getContext("2d")!;
      const pictures = new Map<string, string>();
      for (const c of it.cards) { const src = c.data.card.image?.src; if (src && c.data.card.life !== "missing") pictures.set(src, await pictureData(src, 500)); }
      const fonts = (await Promise.all(FONTS.map(async ([family, url, weight]) => `@font-face{font-family:'${family}';font-weight:${weight};src:url(${await asData(await (await fetch(url)).blob())})}`))).join("");
      const { svg, w, h } = drawWall(it, { color: (c) => root.getPropertyValue(`--color-${c}`).trim(), width: (t, font) => { pen.font = font; return pen.measureText(t).width; }, pictures, fonts });
      const file = new Blob([svg], { type: "image/svg+xml" });
      if (type === "svg") saveFile(`${name}.svg`, file);
      else {
        const k = Math.min(2, MOST / Math.max(w, h)), image = new Image(), canvas = document.createElement("canvas");
        image.src = await asData(file); await image.decode();
        canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
        canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
        const png = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/png"));
        if (!png) throw new Error("The view is too large for one PNG. Choose SVG.");
        saveFile(`${name}.png`, png);
      }
      setSays("Saved in your downloads.");
    } catch (e) { setSays(`Not saved. ${e instanceof Error ? e.message : ""}`); }
  };
  return (
    <details ref={box} className="save-picture" onToggle={() => setSays("")} onKeyDown={(e) => { if (e.key === "Escape" && box.current?.open) { e.stopPropagation(); box.current.open = false; box.current.querySelector("summary")?.focus(); } }}>
      <summary className="choice">Save as picture</summary>
      <div><button type="button" className="choice" onClick={() => void make("png")}>PNG</button><button type="button" className="choice" onClick={() => void make("svg")}>SVG</button><p role="status">{says || "What hangs here now"}</p></div>
    </details>
  );
}
