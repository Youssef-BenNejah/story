// The wall as a real drawing: an SVG with text and lines, not a photo of the screen (BUILD.md 9.8).
// It gets only the cards and threads that hang there now, so a reader's wall gives a safe picture.
import { FIGURE, LIFE } from "../ui/Print.tsx";
import { STAMP } from "../ui/Stamp.tsx";
import { tiltOf } from "../ui/Card.tsx";
import { secrecyNote } from "../data/visibility.ts";
import type { CardData } from "./cards.tsx";
import { around, type Box } from "./layout.ts";
import type { ThreadData } from "./ThreadEdge.tsx";
import { DASH, hang, LOOK } from "./threads.ts";

export type Shot = { cards: { data: CardData; box: Box }[]; threads: ThreadData[]; ends: (id: string) => Box; labels: boolean; caption: string };
export type Tools = { color: (name: string) => string; width: (text: string, font: string) => number; pictures: Map<string, string>; fonts: string };
const TITLE = "'Big Shoulders Variable','Arial Narrow',sans-serif", SIGN = "'Big Shoulders Stencil Variable','Arial Narrow',sans-serif", READ = "'Atkinson Hyperlegible Next Variable',Verdana,sans-serif";
const safe = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), n = (v: number) => v.toFixed(1);

export function wrap(text: string, room: number, most: number, width: (t: string) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const longer = line ? `${line} ${word}` : word;
    if (!line || width(longer) <= room) line = longer; else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  if (lines.length <= most) return lines;
  let last = lines[most - 1]!;
  while (last && width(`${last}…`) > room) last = last.slice(0, -1).trimEnd();
  return [...lines.slice(0, most - 1), `${last}…`];
}

export function drawWall({ cards, threads, ends, labels, caption }: Shot, { color, width, pictures, fonts }: Tools): { svg: string; w: number; h: number } {
  const all = around(cards.map((c) => c.box))!, pad = 90, x0 = all.x - pad, y0 = all.y - pad, w = all.w + pad * 2, h = all.h + pad * 2 + 70;
  const text = (t: string, x: number, y: number, size: number, weight: number, family: string, fill: string, more = "") => `<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}"${more}>${safe(t)}</text>`;
  const lines = (list: string[], x: number, y: number, size: number, step: number, weight: number, family: string, fill: string) => list.map((l, i) => text(l, x, y + i * step, size, weight, family, fill)).join("");
  const fit = (t: string, room: number, most: number, size: number, weight: number, family: string) => wrap(t, room, most, (s) => width(s, `${weight} ${size}px ${family}`));
  const pin = (x: number, y: number, name: string) => `<circle cx="${n(x)}" cy="${n(y)}" r="11" fill="${color(name)}" stroke="#000" stroke-opacity=".35" stroke-width="2"/>`;
  const stamp = (status: CardData["card"]["status"], x: number, y: number, fill: string) => {
    if (status === "confirmed") return "";
    const word = STAMP[status], room = width(word, `800 20px ${TITLE}`) + 14, check = status === "to-check";
    return `<g transform="rotate(-3 ${n(x)} ${n(y)})"><rect x="${n(x)}" y="${n(y - 21)}" width="${n(room)}" height="27" fill="${check ? color("signal") : "none"}" stroke="${check ? color("ink") : fill}" stroke-width="2"${status === "for-now" ? ' stroke-dasharray="6 4"' : ""}/>${text(word, x + 7, y - 1, 20, 800, TITLE, check ? color("ink") : fill)}</g>`;
  };
  const secret = ({ card, viewer }: CardData, x: number, y: number, fill: string) => { const note = secrecyNote(card.reveal, viewer); return note ? text(note, x, y, 14, 400, READ, fill) : ""; };

  const photo = ({ data, box }: Shot["cards"][number], i: number) => {
    const { card } = data, open = card.status === "open", ink = color(open ? "sail" : "ink"), room = box.w - 24;
    const title = fit(card.title, room, 3, 28, 700, TITLE), line = fit(card.line?.text ?? (data.viewer.mode === "author" ? "Not decided yet" : ""), room, 3, 16, 400, READ).filter(Boolean);
    const marks = (card.status !== "confirmed" ? 34 : 0) + (secrecyNote(card.reveal, data.viewer) ? 20 : 0);
    const under = title.length * 29 + line.length * 20 + marks + 14, tall = Math.max(70, box.h - 24 - under), top = box.y + 12, dark = card.life === "turned";
    const image = card.image && pictures.get(card.image.src);
    let y = top + tall + 28, out = `<rect x="${n(box.x)}" y="${n(box.y)}" width="${box.w}" height="${box.h}" fill="${color(open ? "hull" : "sail")}"${card.status === "proposed" ? ' fill-opacity=".8"' : ""}${open ? ` stroke="${color("steel")}" stroke-width="3" stroke-dasharray="12 8"` : ""}/>`;
    if (card.status === "for-now") out += `<rect x="${n(box.x + 7)}" y="${n(box.y + 7)}" width="${box.w - 14}" height="${box.h - 14}" fill="none" stroke="${color("ink-soft")}" stroke-width="3" stroke-dasharray="12 8"/>`;
    const frame = `x="${n(box.x + 12)}" y="${n(top)}" width="${room}" height="${n(tall)}"`;
    if (card.life === "missing") out += `<rect ${frame} fill="none" stroke="${color("ink-soft")}" stroke-width="3" stroke-dasharray="12 8"/>`;
    else out += `<rect ${frame} fill="${color(dark ? "ink" : "steel")}"/>${image ? `<image ${frame} preserveAspectRatio="xMidYMid slice" href="${image}"${dark ? ' opacity=".35"' : ""}/>` : `<svg ${frame} viewBox="0 0 200 160" preserveAspectRatio="xMidYMax slice"><path d="${FIGURE[card.figure]}" fill="${color(dark ? "ink-soft" : "hull")}"/></svg>`}`;
    if (card.life !== "alive") { const word = LIFE[card.life]; out += `<rect x="${n(box.x + 12)}" y="${n(top + tall - 36)}" width="${n(width(word, `700 28px ${TITLE}`) + 16)}" height="36" fill="${color("hull-deep")}"/>${text(word, box.x + 20, top + tall - 8, 28, 700, TITLE, color("sail"))}`; }
    out += lines(title, box.x + 12, y, 28, 29, 700, TITLE, ink); y += title.length * 29 - 6;
    out += lines(line, box.x + 12, y, 16, 20, 400, READ, card.line ? ink : color(open ? "steel" : "ink-soft")); y += line.length * 20 + 14;
    if (card.status !== "confirmed") { out += stamp(card.status, box.x + 12, y, ink); y += 26; }
    out += secret(data, box.x + 12, y - 4, color(open ? "violet" : "violet-ink"));
    const cut = card.life === "dead" ? `<clipPath id="cut${i}"><path d="M${box.x} ${box.y}h${box.w - 48}l48 48v${box.h - 48}h${-box.w}z"/></clipPath>` : "";
    return `${cut}<g opacity="${data.faded ? 0.15 : 1}" transform="rotate(${tiltOf(card.id)} ${n(box.x + box.w / 2)} ${n(box.y)})"><g${cut ? ` clip-path="url(#cut${i})"` : ""}>${out}</g>${pin(box.x + box.w / 2, box.y, "coral")}</g>`;
  };
  const tag = ({ data, box }: Shot["cards"][number]) => {
    const { card } = data, x = box.x + 58, room = box.w - 72, ink = color("ink"), top = box.y + 26, tall = box.h - 26;
    const title = fit(card.title, room, 2, 28, 700, TITLE), date = card.date ? fit(card.date, room, 1, 20, 600, TITLE) : [], line = fit(card.line?.text ?? "", room, 2, 16, 400, READ).filter(Boolean);
    const total = title.length * 28 + date.length * 24 + line.length * 20 + (card.status === "confirmed" ? 0 : 34);
    let y = top + Math.max(8, (tall - total) / 2) + 23;
    let out = `<path d="M${n(box.x + 26)} ${n(top)}H${n(box.x + box.w)}v${tall}H${n(box.x + 26)}l-26-26v${tall - 52}z" fill="none"/><path d="M${n(box.x + 26)} ${n(top)}H${n(box.x + box.w)}V${n(top + tall)}H${n(box.x + 26)}L${n(box.x)} ${n(top + tall - 26)}V${n(top + 26)}Z" fill="${color("steel")}"/>`;
    out += `<circle cx="${n(box.x + 30)}" cy="${n(top + tall / 2)}" r="14" fill="${color("hull")}" stroke="${color("ink-soft")}" stroke-width="4"/><path d="M${n(box.x + 30)} ${n(top + tall / 2)}C${n(box.x + 30)} ${n(box.y + 10)} ${n(box.x + 60)} ${n(box.y)} ${n(box.x + box.w / 2)} ${n(box.y)}" fill="none" stroke="${ink}" stroke-width="3"/>`;
    out += lines(title, x, y, 28, 28, 700, TITLE, ink); y += title.length * 28;
    out += lines(date, x, y - 3, 20, 24, 600, TITLE, ink); y += date.length * 24 - 5;
    out += lines(line, x, y, 16, 20, 400, READ, ink); y += line.length * 20 + 14;
    return `<g opacity="${data.faded ? 0.15 : 1}" transform="rotate(${tiltOf(card.id)} ${n(box.x + box.w / 2)} ${n(box.y)})">${out}${stamp(card.status, x, y, ink)}${pin(box.x + box.w / 2, box.y, "orange")}</g>`;
  };
  const tarp = ({ data, box }: Shot["cards"][number]) => `<g opacity="${data.faded ? 0.15 : 1}"><rect x="${n(box.x)}" y="${n(box.y)}" width="${n(box.w)}" height="${n(box.h)}" fill="${color("sail")}" fill-opacity=".13"/><rect x="${n(box.x + 26)}" y="${n(box.y + 26)}" width="${n(box.w - 52)}" height="${n(box.h - 52)}" fill="none" stroke="${color("sail")}" stroke-opacity=".38" stroke-width="2" stroke-dasharray="10 7"/>${pin(box.x + box.w / 2, box.y, "foam")}</g>`;
  const tarpName = ({ data, box }: Shot["cards"][number]) => { const list = fit(data.card.title, box.w - 96, 2, 48, 800, SIGN); return `<g opacity="${data.faded ? 0.15 : 1}">${lines(list, box.x + 48, box.y + 84, 48, 48, 800, SIGN, color("sail"))}${data.folded ? text(data.members === 1 ? "1 member" : `${data.members} members`, box.x + 48, box.y + 84 + list.length * 40, 28, 700, TITLE, color("sail")) : ""}</g>`; };

  const strips: string[] = [], taken: Box[] = cards.filter((c) => c.data.card.kind !== "tarp").map(({ box: b, data }) => data.card.kind === "photo" ? { x: b.x, y: b.y + b.h * 0.6, w: b.w, h: b.h * 0.4 } : { x: b.x + 40, y: b.y + 26, w: b.w - 40, h: b.h - 26 });
  const free = (b: Box) => !taken.some((t) => b.x < t.x + t.w && t.x < b.x + b.w && b.y < t.y + t.h && t.y < b.y + b.h);
  const thread = ({ thread: t, fan, faded, over, avoid }: ThreadData) => {
    const look = LOOK[t.kind], stroke = color(t.blood ? "rust" : look.color), thick = (t.blood ? 4 : look.width) * (t.status === "for-now" ? 0.6 : 1), a = ends(t.from), b = ends(t.to);
    const pa = { x: a.x + a.w / 2, y: a.y }, pb = { x: b.x + b.w / 2, y: b.y }, cover = (p: typeof pa, s: ThreadData["over"][number]) => s && { x: p.x - s.w / 2, y: p.y, ...s };
    const { paths, middle, tip } = hang({ a: pa, b: pb, from: cover(pa, over[0]), to: cover(pb, over[1]), avoid, fan, loose: t.status === "open" || t.kind === "unknown" }, look.pattern);
    const d = paths.join(""), dash = DASH[look.pattern] ? ` stroke-dasharray="${DASH[look.pattern]}"` : "";
    if (labels && !faded) { const room = width(t.label, `500 16px ${READ}`) + 16, first = middle.y + (look.symbol ? 22 : 9), spot = (y: number): Box => ({ x: middle.x - room / 2, y, w: room, h: 24 });
      const y = [0, 26, -66, 52, -92, 78, -118].map((d) => first + d).find((v) => free(spot(v))) ?? first;
      taken.push(spot(y)); strips.push(`<rect x="${n(middle.x - room / 2)}" y="${n(y)}" width="${n(room)}" height="24" fill="${color("sail")}"/>${text(t.label, middle.x, y + 17, 16, 500, READ, color("ink"), ' text-anchor="middle"')}`); }
    return `<g opacity="${faded ? 0.15 : 1}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#000" stroke-opacity=".3" stroke-width="${thick}" transform="translate(2 5)"${dash}/><path d="${d}" stroke="${stroke}" stroke-width="${thick}"${dash}/>${!t.mutual && t.kind !== "unknown" && t.status !== "open" ? `<path d="M-17-8 0 0-17 8Z" fill="${stroke}" transform="translate(${n(tip.x)} ${n(tip.y)}) rotate(${n(tip.angle)})"/>` : ""}${look.symbol ? `<g transform="translate(${n(middle.x)} ${n(middle.y)})"><circle r="17" fill="${color("hull-deep")}" stroke="${stroke}" stroke-width="2"/><path d="${look.symbol}" stroke="${stroke}" stroke-width="1.5" transform="translate(-11 -11) scale(1.375)"/></g>` : ""}</g>`;
  };
  const of = (kind: string) => cards.filter((c) => c.data.card.kind === kind);
  const body = [...of("tarp").map(tarp), ...threads.map(thread), ...of("tarp").map(tarpName), ...of("tag").map(tag), ...of("photo").map(photo), ...strips].join("\n");
  return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(x0)} ${n(y0)} ${n(w)} ${n(h)}" width="${n(w)}" height="${n(h)}"><style>${fonts}</style><rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(h)}" fill="${color("hull")}"/>\n${body}\n${text(caption, x0 + 40, y0 + h - 34, 34, 800, SIGN, color("steel"))}</svg>` };
}
