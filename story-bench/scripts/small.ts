// Small copies of my pictures, so that a phone does not load a whole page of a manga for a face as big as a thumb.
// The copies live in `node_modules/.small`. The story folder is only read. Chrome does the shrinking, so nothing new is installed.
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import { SMALL, storyDir } from "../server/env.ts";
import { SIZES } from "../src/data/picture.ts";

const from = path.join(storyDir(), "codex/images"), to = SMALL;
/** Makes the copies that are missing or older than their picture. Gives back how many it made. */
export async function makeSmall(): Promise<number> {
  const names = (await fs.readdir(from, { recursive: true, withFileTypes: true })).filter((f) => f.isFile() && /\.(webp|png|jpe?g)$/i.test(f.name)).map((f) => path.relative(from, path.join(f.parentPath, f.name)).replaceAll("\\", "/"));
  const age = async (file: string) => (await fs.stat(file).catch(() => null))?.mtimeMs ?? 0, late: string[] = [];
  for (const n of names) { const mine = await age(path.join(from, n)); for (const s of SIZES) if ((await age(path.join(to, String(s), `${n}.webp`))) < mine) { late.push(n); break; } }
  if (late.length === 0) return 0;
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    for (const n of late) {
      const data = (await fs.readFile(path.join(from, n))).toString("base64");
      const made = await page.evaluate(async ({ data, sizes }) => {
        const image = await createImageBitmap(await (await fetch(`data:application/octet-stream;base64,${data}`)).blob());
        return sizes.map((most) => {
          const k = Math.min(1, most / Math.min(image.width, image.height)), c = document.createElement("canvas"); c.width = Math.round(image.width * k); c.height = Math.round(image.height * k);
          const pen = c.getContext("2d")!; pen.imageSmoothingQuality = "high"; pen.drawImage(image, 0, 0, c.width, c.height); return c.toDataURL("image/webp", 0.82).split(",")[1]!;
        });
      }, { data, sizes: [...SIZES] });
      for (const [i, s] of SIZES.entries()) { const file = path.join(to, String(s), `${n}.webp`); await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, Buffer.from(made[i]!, "base64")); }
    }
  } finally { await browser.close(); }
  return late.length;
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) console.log(`${await makeSmall()} pictures made small.`);
