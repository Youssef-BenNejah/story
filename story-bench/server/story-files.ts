// All reading and writing of story files. Every path is checked here.
import { createHash, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { compareCodex, editsOf, lostEdits, sayPath, type Difference, type LoggedEdit } from "../src/data/changes.ts";
import type { Size } from "../src/data/picture.ts";
import { Codex } from "../src/data/schema.ts";
import { SMALL } from "./env.ts";

export class ApiError extends Error {
  status: number;
  details: Record<string, unknown>;
  constructor(status: number, message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export type Edit = { path: (string | number)[]; value: unknown };
type Loaded = { codex: Codex; version: string; raw: string };

const KEEP_BACKUPS = 30;
const missing = (e: unknown) => (e as NodeJS.ErrnoException).code === "ENOENT";
const inside = (root: string, target: string) => {
  const rel = path.relative(root, target);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
};

export class StoryFiles {
  readonly root: string;
  private queue: Promise<unknown> = Promise.resolve();
  /** Only my own story has small copies. The tests use another folder. */
  private small: boolean;
  constructor(root: string, small = false) { this.root = path.resolve(root); this.small = small; }

  /** Turns a relative path into a real one, and refuses anything outside `area`, links included. */
  async resolve(area: string, relative: string): Promise<string> {
    const refuse = () => new ApiError(403, "This path is outside the story folder.");
    if (relative.includes("\0") || relative.includes(":") || path.isAbsolute(relative)) throw refuse();
    const root = await fs.realpath(this.root);
    const base = path.join(root, area);
    const target = path.resolve(base, relative);
    if (!inside(base, target)) throw refuse();
    // The file may not exist yet, so check its nearest existing parent.
    for (let p = target; ; p = path.dirname(p)) {
      try {
        const real = await fs.realpath(p);
        if (!(inside(base, real) || (p !== target && inside(real, base) && inside(root, real)))) throw refuse();
        return target;
      } catch (e) {
        if (!missing(e)) throw e;
      }
    }
  }

  /** Writes to a temporary file, then renames it, so a crash never leaves half a file. */
  private async writeSafely(file: string, data: string | Buffer): Promise<void> {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const temp = `${file}.${randomUUID()}.tmp`;
    try {
      await fs.writeFile(temp, data, { flush: true });
      await renameWithRetry(temp, file);
    } catch (e) {
      await fs.rm(temp, { force: true });
      throw e;
    }
  }

  private oneAtATime<T>(job: () => Promise<T>): Promise<T> {
    const run = this.queue.then(job, job);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async readText(area: string, name: string): Promise<string | null> {
    try { return await fs.readFile(await this.resolve(area, name), "utf8"); }
    catch (e) { if (missing(e)) return null; throw e; }
  }

  async readCodex(): Promise<Loaded> {
    const raw = await this.readText("codex", "codex.json");
    if (raw === null) throw new ApiError(404, "codex/codex.json does not exist yet.");
    let json: unknown;
    try { json = JSON.parse(raw); }
    catch (e) { throw new ApiError(422, "codex.json is not valid JSON.", { issues: [{ path: "codex.json", message: (e as Error).message }] }); }
    const parsed = Codex.safeParse(json);
    if (!parsed.success) throw new ApiError(422, "codex.json does not match the schema.", { issues: issuesOf(parsed.error, json) });
    return { codex: parsed.data, version: createHash("sha256").update(raw).digest("hex"), raw };
  }

  patchEntity(entityId: string, baseVersion: string, edits: Edit[]): Promise<{ codex: Codex; version: string }> {
    return this.oneAtATime(async () => {
      const now = await this.readCodex();
      if (now.version !== baseVersion) throw new ApiError(409, "The story data changed since you opened it. Nothing was saved.", { current: now.codex, version: now.version });
      const next = JSON.parse(now.raw) as Record<string, unknown>;
      const entity = Object.values(next).filter(Array.isArray).flat().find((e) => e.id === entityId);
      if (!entity) throw new ApiError(404, `${entityId} does not exist.`);

      // A field that is newer than this file has its empty value in the parsed copy.
      const full = Object.values(now.codex).filter(Array.isArray).flat().find((e) => e.id === entityId) as Record<string, unknown>;
      for (const { path: [key] } of edits) if (!Object.hasOwn(entity, key!) && Object.hasOwn(full, key!)) entity[key!] = structuredClone(full[key!]);

      const date = new Date().toISOString();
      const log: LoggedEdit[] = edits.map((edit) => ({ id: randomUUID(), date, entityId, path: edit.path, oldValue: setAt(entity, edit), newValue: edit.value, applied: false }));
      const parsed = Codex.safeParse(next);
      if (!parsed.success) throw new ApiError(422, "This change does not fit the story data. Nothing was saved.", { issues: issuesOf(parsed.error, next) });

      const changes = await this.readChanges();

      const file = await this.resolve("codex", "codex.json");
      await this.backup(now.raw, date);
      await this.writeSafely(file, JSON.stringify(next, null, 2) + "\n");
      try { await this.writeSafely(await this.resolve("codex", "changes.json"), JSON.stringify([...changes, ...log], null, 2) + "\n"); }
      catch (e) { await this.writeSafely(file, now.raw); throw e; } // never keep an edit that was not logged
      const { codex, version } = await this.readCodex();
      return { codex, version };
    });
  }

  /** Demo objects are not story, so they are not logged as edits. A backup is still made. */
  private changeSamples(change: (next: Record<string, { id: string; sample?: boolean }[]>) => void): Promise<{ codex: Codex; version: string }> {
    return this.oneAtATime(async () => {
      const now = await this.readCodex(), next = JSON.parse(now.raw);
      change(next);
      const parsed = Codex.safeParse(next);
      if (!parsed.success) throw new ApiError(422, "This demo object does not fit the story data. Nothing was saved.", { issues: issuesOf(parsed.error, next) });
      await this.backup(now.raw, new Date().toISOString());
      await this.writeSafely(await this.resolve("codex", "codex.json"), JSON.stringify(next, null, 2) + "\n");
      const { codex, version } = await this.readCodex();
      return { codex, version };
    });
  }
  addSample(kind: "weapons", entity: { id: string; sample: boolean }) {
    return this.changeSamples((next) => {
      if (!entity.sample) throw new ApiError(403, "Only demo objects can be added this way.");
      if (next[kind]!.some((e) => e.id === entity.id)) throw new ApiError(409, `${entity.id} already exists.`);
      next[kind]!.push(entity);
    });
  }
  removeSample(id: string) {
    return this.changeSamples((next) => {
      for (const list of Object.values(next)) if (Array.isArray(list)) {
        const i = list.findIndex((e) => e.id === id);
        if (i < 0) continue;
        if (list[i]!.sample !== true) throw new ApiError(403, "This belongs to the story. Only demo objects can be deleted here.");
        list.splice(i, 1);
        return;
      }
      throw new ApiError(404, `${id} does not exist.`);
    });
  }

  async readChanges(): Promise<LoggedEdit[]> {
    const text = await this.readText("codex", "changes.json");
    if (text === null) return [];
    let log: unknown;
    try { log = JSON.parse(text); } catch { /* handled below */ }
    if (!Array.isArray(log)) throw new ApiError(422, "changes.json is damaged. Nothing was saved, so your edit history stays safe.");
    return log;
  }
  /** Edits that the wiki does not have yet. An edit that I took back does not count. */
  async countWaiting(): Promise<number> { try { return editsOf(await this.readChanges(), false).length; } catch { return 0; } }

  /** SYNC, step 1: these edits are in the wiki now. */
  markApplied(ids: string[]): Promise<number> {
    return this.oneAtATime(async () => {
      const log = await this.readChanges(), wanted = new Set(ids);
      const unknown = ids.filter((id) => !log.some((e) => e.id === id));
      if (unknown.length) throw new ApiError(404, `There is no edit ${unknown.join(", ")}. Nothing was marked.`);
      await this.writeSafely(await this.resolve("codex", "changes.json"), JSON.stringify(log.map((e) => (wanted.has(e.id) ? { ...e, applied: true } : e)), null, 2) + "\n");
      return ids.length;
    });
  }
  /** SYNC, step 4: a whole new version from the wiki. It never drops a card, or one of my waiting edits, by accident. */
  writeCodex(next: unknown, baseVersion: string, mayRemove: string[] = []): Promise<Difference[]> {
    return this.oneAtATime(async () => {
      const now = await this.readCodex();
      if (now.version !== baseVersion) throw new ApiError(409, "codex.json changed since the comparison. Nothing was written. Compare again.");
      const parsed = Codex.safeParse(next);
      if (!parsed.success) throw new ApiError(422, "The new version does not match the schema. Nothing was written.", { issues: issuesOf(parsed.error, next) });
      const list = compareCodex(now.codex, parsed.data);
      const gone = list.filter((d) => d.what === "removed" && !mayRemove.includes(d.id)).map((d) => d.id);
      if (gone.length) throw new ApiError(409, `This would remove ${gone.join(", ")}. Nothing was written. An ID stays forever, unless the author agreed.`);
      const lost = lostEdits(await this.readChanges(), now.codex, parsed.data);
      if (lost.length) throw new ApiError(409, `This would undo edits that are not in the wiki yet: ${lost.map((e) => `${e.entityId}, ${sayPath(e.path)}`).join("; ")}. Nothing was written.`);
      if (list.length === 0) return list;
      await this.backup(now.raw, new Date().toISOString());
      await this.writeSafely(await this.resolve("codex", "codex.json"), JSON.stringify(next, null, 2) + "\n");
      return list;
    });
  }

  private async backup(raw: string, date: string): Promise<void> {
    const dir = await this.resolve("codex", "backups");
    await this.writeSafely(path.join(dir, `codex-${date.replace(/[:.]/g, "-")}-${randomUUID().slice(0, 4)}.json`), raw);
    const ours = (await fs.readdir(dir)).filter((f) => /^codex-\d{4}-\d\d-\d\dT[\d-]+Z-[0-9a-f]{4}\.json$/.test(f)).sort();
    for (const old of ours.slice(0, -KEEP_BACKUPS)) await fs.rm(path.join(dir, old));
  }

  async readJson(area: string, name: string, empty: unknown): Promise<unknown> {
    const text = await this.readText(area, name);
    if (text === null) return empty;
    try { return JSON.parse(text); } catch { throw new ApiError(422, `${name} is not valid JSON.`); }
  }

  async writeBoard(board: unknown): Promise<void> {
    if (typeof board !== "object" || board === null || Array.isArray(board)) throw new ApiError(422, "The board must be an object.");
    await this.oneAtATime(async () => this.writeSafely(await this.resolve("codex", "board.json"), JSON.stringify(board, null, 2) + "\n"));
  }

  async readStoryText(file: string): Promise<string> {
    const [area, ...rest] = file.replaceAll("\\", "/").split("/");
    if ((area !== "wiki" && area !== "chapters") || rest.length === 0) throw new ApiError(403, "Only files in wiki and chapters can be read.");
    if (!/\.(md|txt|json)$/i.test(file)) throw new ApiError(403, "Only text files can be read.");
    const text = await this.readText(area, rest.join("/"));
    if (text === null) throw new ApiError(404, `${file} does not exist.`);
    return text;
  }

  /** The drafts, blueprints, reader tests and final versions of the chapters. Read only: they belong to the writer session. */
  /** With `arabic`, each paper comes in Arabic when somebody has translated it. `old` says that the English changed after that. */
  async readPapers(arabic = false): Promise<{ path: string; text: string; english?: string; old?: boolean }[]> {
    const out: { path: string; text: string; english?: string; old?: boolean }[] = [], from: Record<string, string> = arabic ? await this.readList("sources.json") : {};
    for (const area of ["chapters", "tests", "final"]) {
      let names: string[];
      try { names = await fs.readdir(await this.resolve(area, ".")); } catch (e) { if (missing(e)) continue; throw e; }
      for (const name of names.filter((n) => (area === "final" ? /^chapter-\d+-(manga|book)\.md$/i : /^\d+-[\w-]+\.md$/i).test(n)).sort()) {
        const text = await this.readText(area, name), path = `${area}/${name}`; if (text === null) continue;
        const said = arabic ? await this.readText("codex/arabic", path) : null;
        out.push(said === null ? { path, text } : from[path] === fingerprint(text) ? { path, text: said, english: text } : { path, text: said, english: text, old: true });
      }
    }
    return out;
  }
  /** English text to Arabic text, for everything in codex.json and hints.json. */
  readArabic(): Promise<Record<string, string>> { return this.readList("words.json"); }
  private async readList(name: string): Promise<Record<string, string>> {
    const text = await this.readText("codex/arabic", name); if (text === null) return {};
    try { return z.record(z.string(), z.string()).parse(JSON.parse(text)); } catch { throw new ApiError(422, `codex/arabic/${name} cannot be read.`); }
  }

  async addImage(entityId: string, data: Buffer): Promise<string> {
    const { codex } = await this.readCodex();
    if (!Object.values(codex).filter(Array.isArray).flat().some((e) => e.id === entityId)) throw new ApiError(404, `${entityId} does not exist.`);
    const type = imageType(data);
    if (!type) throw new ApiError(415, "This is not a PNG, JPG or WebP image.");
    const name = `${entityId}/${new Date().toISOString().replace(/[:.]/g, "-")}-${randomUUID().slice(0, 4)}.${type}`;
    await this.writeSafely(await this.resolve("codex/images", name), data);
    return name;
  }

  /** The small copy, when `npm run small` made one that is not older than the picture. Otherwise the picture itself. */
  async readSmall(name: string, size: Size): Promise<{ data: Buffer; mime: string }> {
    const mine = await this.resolve("codex/images", name), copy = path.join(SMALL, String(size), `${name}.webp`);
    const [a, b] = await Promise.all([mine, copy].map((f) => fs.stat(f).catch(() => null)));
    return a && b && b.mtimeMs >= a.mtimeMs && this.small ? { data: await fs.readFile(copy), mime: "image/webp" } : this.readImage(name);
  }
  async readImage(name: string): Promise<{ data: Buffer; mime: string }> {
    try {
      const data = await fs.readFile(await this.resolve("codex/images", name));
      const type = imageType(data);
      if (!type) throw new ApiError(415, "This file is not an image.");
      return { data, mime: `image/${type === "jpg" ? "jpeg" : type}` };
    } catch (e) { if (missing(e)) throw new ApiError(404, "This image does not exist."); throw e; }
  }
}

/** Windows refuses a rename for a moment while another program reads the file. */
async function renameWithRetry(from: string, to: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try { return await fs.rename(from, to); }
    catch (e) {
      if (attempt === 6 || !["EPERM", "EACCES", "EBUSY"].includes((e as NodeJS.ErrnoException).code ?? "")) throw e;
      await new Promise((done) => setTimeout(done, attempt * 20));
    }
  }
}

function imageType(b: Buffer): "png" | "jpg" | "webp" | null {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

/** Names the entity as well as the field, because "characters.3.age" helps nobody. */
function issuesOf(error: { issues: { path: PropertyKey[]; message: string }[] }, json: unknown) {
  return error.issues.map((i) => {
    const [kind, index, ...rest] = i.path;
    const id = (json as Record<string, { id?: unknown }[]> | null)?.[String(kind)]?.[Number(index)]?.id;
    return { path: typeof id === "string" ? [id, ...rest].join(" > ") : i.path.join(" > "), message: i.message };
  });
}

/** Sets one existing field and returns its old value. */
function setAt(entity: Record<string, unknown>, { path: keys, value }: Edit): unknown {
  const bad = () => new ApiError(422, `The field ${keys.join(" > ")} cannot be changed.`);
  if (keys.length === 0 || keys[0] === "id") throw bad();
  let at: unknown = entity;
  for (const k of keys.slice(0, -1)) {
    if (typeof at !== "object" || at === null || !Object.hasOwn(at, k)) throw bad();
    at = (at as Record<string | number, unknown>)[k];
  }
  const last = keys.at(-1)!;
  if (typeof at !== "object" || at === null) throw bad();
  // The end of a list is allowed, so a new item can be added.
  if (Array.isArray(at) ? !(Number.isInteger(last) && Number(last) >= 0 && Number(last) <= at.length) : !Object.hasOwn(at, last)) throw bad();
  const holder = at as Record<string | number, unknown>;
  const old = holder[last] ?? null;
  holder[last] = value;
  return old;
}

/** Windows line ends do not make a text new. */
export const fingerprint = (text: string) => createHash("sha256").update(text.replaceAll("\r\n", "\n")).digest("hex").slice(0, 16);
