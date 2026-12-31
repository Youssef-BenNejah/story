// The Arabic side of the Workbench. The story stays written in English. What is shown on the screen passes through here.
// Nothing that is saved, compared or searched in the code is ever translated: only what React puts on the page.
export type Language = "en" | "ar";
const KEY = "workbench-language";
const read = (): Language => { try { return localStorage.getItem(KEY) === "ar" ? "ar" : "en"; } catch { return "en"; } };
export const language: Language = typeof localStorage === "undefined" ? "en" : read();
export const arabic = language === "ar";
/** The page opens again in the other language, at the same place. */
export function speak(next: Language) { try { localStorage.setItem(KEY, next); } catch { /* Then the choice only lasts until the next page. */ } location.reload(); }

// "{1| يحب| تحب}": the piece, then the verb for him or for her. These are the women, the girl and the groups of my story.
const SHE = /^(?:فيولا|إيلاريا|جيما|لوريدانا|أنييزي|والدة|جدة|مجموعة|مجموعتها|الجماعة)(?=\s|$)/;
type Pattern = { test: RegExp; to: string; size: number };
/** "Chapter {n} of {}": {n} is a number, {} is anything. The answer uses {1}, {2} for the pieces, in any order. */
export function translator(entries: Iterable<[string, string]>) {
  const whole = new Map<string, string>(), patterns: Pattern[] = [], known = new Map<string, string>(), missing = new Set<string>();
  const tidy = (s: string) => s.replace(/\s+/g, " ").trim(), esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const [en, ar] of entries) {
    if (/\{n?\}/.test(en)) patterns.push({ test: new RegExp(`^${en.split(/(\{n?\})/).map((p) => p === "{n}" ? "(\\d+(?:[.,]\\d+)?)" : p === "{}" ? "(.+?)" : esc(p)).join("")}$`, "s"), to: ar, size: en.replace(/\{n?\}/g, "").length });
    else whole.set(tidy(en), ar);
  }
  patterns.sort((a, b) => b.size - a.size);
  // A name that belongs to the files (hint_001, project.md, Escape) is the same in both languages.
  const same = (s: string) => /^[^A-Za-z]*[\u0600-\u06ff]/.test(s) || /^(?:[a-z]+(?:_[a-z0-9]+)+|[\w/.-]*\w\.(?:md|json|html|png|zip)|chapters|final|tests|codex|(?:[a-z-]+\/)+|npm run [\w:]+|SYNC|PNG|SVG|N|Ctrl|Tab|Esc|Z)$/.test(s);
  /** Facts in a row, "Dock, the storm. A loud joke": the longest known piece first. Only when every piece is known. */
  const row = (text: string, deep: number): string | null => {
    const parts = text.split(/([,;:.] )/), marks: Record<string, string> = { ", ": "، ", "; ": "؛ ", ": ": ": ", ". ": ". " };
    if (parts.length < 3 || parts.length > 160) return null;
    const dead = new Set<number>();
    const from = (i: number): string | null => {
      if (i >= parts.length) return "";
      if (dead.has(i)) return null;
      for (let end = Math.min(parts.length - 1, i + 18); end >= i; end -= 2) {
        if (i === 0 && end === parts.length - 1) continue;
        const piece = parts.slice(i, end + 1).join(""), now = whole.get(piece) ?? whole.get(`${piece}.`) ?? (same(piece) || !/[A-Za-z]/.test(piece) ? piece : end - i < 4 ? find(piece, deep + 2, true) : null);
        if (now === null || now === undefined) continue;
        const rest = from(end + 2); if (rest === null) continue;
        const cut = parts[end + 1] ?? ""; return (cut === ". " ? now.replace(/\.$/, "") : now) + (marks[cut] ?? cut) + rest;
      }
      dead.add(i); return null;
    };
    return from(0);
  };
  const find = (text: string, deep: number, sure = false): string | null => {
    const plain = tidy(text), exact = whole.get(plain); if (exact !== undefined) return exact;
    if (!/[A-Za-z]/.test(plain) || same(plain)) return text;
    if (deep > 5) return null;
    let half: string | null = null;
    for (const p of patterns) {
      const m = p.test.exec(plain); if (!m) continue;
      let all = true;
      const now = p.to.replace(/\{(\d)(?=[}|])\}?/g, (whole, i: string) => { const piece = m[Number(i)] ?? "", found = find(piece, deep + 1, true); if (found === null) all = false; return (whole.endsWith("}") ? "" : "{") + (found ?? piece); }).replace(/\{([^{}|]*)\|([^{}|]*)\|([^{}|]*)\}/g, (_, who: string, he: string, she: string) => `${who}${SHE.test(who.trim()) ? she : he}`);
      if (all) return now;
      half ??= now;
    }
    const facts = row(plain, deep); if (facts !== null) return facts;
    // Several facts in one line of text, or one fact on several lines.
    for (const cut of ["\n", " / "]) if (text.includes(cut)) { const cuts = text.split(cut), parts = cuts.map((s) => find(s, deep + 1, sure)); if (parts.every((s) => s !== null) || (!sure && parts.some((s) => s !== null))) return parts.map((s, i) => s ?? cuts[i]!).join(cut); }
    // A name or a sentence of mine that has no Arabic yet stays English inside an Arabic sentence.
    if (half !== null && !sure) { missing.add(plain); return half; }
    return null;
  };
  const put = (text: string, deep = 0): string => {
    if (!text || !/[A-Za-z]/.test(text) || /^[^A-Za-z]*[\u0600-\u06ff]/.test(text)) return text;
    const before = known.get(text); if (before !== undefined) return before;
    const [, start = "", core = "", end = ""] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text) ?? [], found = find(core, deep);
    if (found === null) missing.add(core);
    const now = found === null ? text : start + found + end;
    if (known.size > 20000) known.clear();
    known.set(text, now); return now;
  };
  return { say: (text: string) => put(text), missing };
}

let mine: ReturnType<typeof translator> | null = null;
/** The text in the chosen language. In English, and for words nobody has translated yet, it stays as it is. */
export const say = (text: string): string => (mine ? mine.say(text) : text);
export const notTranslated = () => [...(mine?.missing ?? [])];

/** One line for each text: English => Arabic. */
export const linesOf = (file: string): [string, string][] => file.split(/\r?\n/).flatMap((l) => { const at = l.indexOf(" => "); return at < 1 || l.startsWith("//") ? [] : [[l.slice(0, at), l.slice(at + 4)] as [string, string]]; });
export async function openLanguage(): Promise<void> {
  if (!arabic) return;
  document.documentElement.lang = "ar"; document.documentElement.dir = "rtl";
  const [screens, story] = await Promise.all([import("./ar.txt?raw").then((m) => linesOf(m.default)), fetch("/api/arabic").then(async (r) => (r.ok ? Object.entries((await r.json() as { words: Record<string, string> }).words) : [])).catch(() => [])]);
  mine = translator([...story, ...screens]);
  // For me and for the tests: which texts are still English.
  (window as { notTranslated?: unknown }).notTranslated = notTranslated;
}
