import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer, request, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, test } from "vitest";
import { createApi } from "../../server/codex-plugin.ts";
import { StoryFiles } from "../../server/story-files.ts";
import { demoLamp } from "../../src/objects/lamp.ts";
import { firstCodex } from "../helpers.ts";

let box: string, root: string, server: Server, base: string;
const codexFile = () => join(root, "codex", "codex.json");
const json = (method: string, body: unknown, headers = {}) => ({ method, headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
const call = async (path: string, init?: RequestInit) => { const r = await fetch(base + path, init); return { status: r.status, body: await r.json() as any }; };
const job = (value: unknown, baseVersion: string, path: (string | number)[] = ["fear"]) => json("PATCH", { baseVersion, changes: [{ path, value }] });

beforeEach(async () => {
  box = mkdtempSync(join(tmpdir(), "bench-"));
  root = join(box, "story");
  mkdirSync(join(root, "codex"), { recursive: true });
  mkdirSync(join(root, "wiki"));
  writeFileSync(join(root, "wiki", "project.md"), "# Vision");
  writeFileSync(join(root, "private.md"), "TOP SECRET");
  writeFileSync(join(box, "outside.md"), "TOP SECRET");
  writeFileSync(codexFile(), JSON.stringify(firstCodex()));
  const api = createApi(root);
  server = createServer((q, s) => void api.handle(q, s));
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(async () => { server.closeAllConnections(); await new Promise((ok) => server.close(ok)); rmSync(box, { recursive: true, force: true }); });

test.each(["../outside.md", "../../outside.md", "wiki/../../outside.md", "wiki/../private.md", "wiki\\..\\..\\outside.md", "private.md", "C:/Windows/win.ini", "wiki/C:/Windows/win.ini", "/etc/passwd", "", "wiki/project.md:stream.md"])("refuses the path %j", async (file) => {
  const r = await call(`/api/wiki?file=${encodeURIComponent(file)}`);
  expect(r.status).toBe(403);
  expect(JSON.stringify(r.body)).not.toContain("TOP SECRET");
});
it("refuses a link that leaves the story folder", async () => {
  symlinkSync(box, join(root, "wiki", "door"), "junction");
  expect((await call("/api/wiki?file=wiki/door/outside.md")).status).toBe(403);
});
it("refuses encoded paths for images", async () => {
  expect((await call("/api/images/..%2f..%2f..%2foutside.md")).status).toBe(403);
});
it("reads a wiki file, and an empty hint list when there is none", async () => {
  expect((await call("/api/wiki?file=wiki/project.md")).body.text).toBe("# Vision");
  expect((await call("/api/hints")).body).toEqual({ hints: [] });
});

it("gives the chapter papers, and nothing else from those folders", async () => {
  expect((await call("/api/papers")).body).toEqual({ files: [] });
  for (const d of ["chapters", "tests"]) mkdirSync(join(root, d));
  writeFileSync(join(root, "chapters", "01-draft.md"), "# One"); writeFileSync(join(root, "chapters", "private.md"), "TOP SECRET"); writeFileSync(join(root, "tests", "01-blind-test.md"), "# Test");
  expect((await call("/api/papers")).body).toEqual({ files: [{ path: "chapters/01-draft.md", text: "# One" }, { path: "tests/01-blind-test.md", text: "# Test" }] });
  mkdirSync(join(root, "final")); writeFileSync(join(root, "final", "chapter-01-book.md"), "# Book"); writeFileSync(join(root, "final", "notes.md"), "TOP SECRET");
  expect((await call("/api/papers")).body.files).toContainEqual({ path: "final/chapter-01-book.md", text: "# Book" });
  expect((await call("/api/papers")).body.files).toHaveLength(3);
});

it("gives the Arabic words and papers, and says when the English is newer", async () => {
  expect((await call("/api/arabic")).body).toEqual({ words: {} });
  for (const d of ["chapters", "codex/arabic/chapters"]) mkdirSync(join(root, d), { recursive: true });
  writeFileSync(join(root, "codex", "arabic", "words.json"), JSON.stringify({ Wall: "الجدار" })); expect((await call("/api/arabic")).body).toEqual({ words: { Wall: "الجدار" } });
  writeFileSync(join(root, "chapters", "01-draft.md"), "# One"); writeFileSync(join(root, "chapters", "02-draft.md"), "# Two"); writeFileSync(join(root, "codex", "arabic", "chapters", "01-draft.md"), "# واحد");
  writeFileSync(join(root, "codex", "arabic", "sources.json"), JSON.stringify({ "chapters/01-draft.md": "of an older text" }));
  const { files } = (await call("/api/papers?in=ar")).body;
  expect(files[0]).toMatchObject({ path: "chapters/01-draft.md", text: "# واحد", old: true }); expect(files[1]).toMatchObject({ text: "# Two" });
  expect((await call("/api/papers")).body.files[0].text).toBe("# One");
  writeFileSync(join(root, "codex", "arabic", "words.json"), "{"); expect((await call("/api/arabic")).status).toBe(422);
});

it("refuses other websites and other host names", async () => {
  expect((await call("/api/codex", { headers: { origin: "http://evil.example" } })).status).toBe(403);
  const status = await new Promise((ok) => request(`${base}/api/codex`, { headers: { host: "evil.example" } }, (r) => { r.resume(); ok(r.statusCode); }).end());
  expect(status).toBe(403);
});

it("saves an edit, keeps a backup, and logs the old and new value", async () => {
  const before = readFileSync(codexFile(), "utf8");
  const { version } = (await call("/api/codex")).body;
  const fear = { text: "Test only", status: "proposed", reveal: "author" };
  const r = await call("/api/codex/char_hero", job(fear, version));
  expect(r.status).toBe(200);
  expect(JSON.parse(readFileSync(codexFile(), "utf8")).characters[0].fear).toEqual(fear);
  const log = JSON.parse(readFileSync(join(root, "codex", "changes.json"), "utf8"));
  expect(log).toMatchObject([{ entityId: "char_hero", path: ["fear"], oldValue: null, newValue: fear, applied: false }]);
  const backups = readdirSync(join(root, "codex", "backups"));
  expect(readFileSync(join(root, "codex", "backups", backups[0]!), "utf8")).toBe(before);
  expect(readdirSync(join(root, "codex")).filter((f) => f.endsWith(".tmp"))).toEqual([]);
});
it("refuses to save over a newer file, and sends both versions", async () => {
  const { version } = (await call("/api/codex")).body;
  const newer = firstCodex(); newer.characters[0]!.label = "Changed by the writer";
  writeFileSync(codexFile(), JSON.stringify(newer));
  const r = await call("/api/codex/char_hero", job(null, version));
  expect(r.status).toBe(409);
  expect(r.body.current.characters[0].label).toBe("Changed by the writer");
  expect(JSON.parse(readFileSync(codexFile(), "utf8"))).toEqual(newer);
});
it("lets only one of two edits at the same moment win", async () => {
  const { version } = (await call("/api/codex")).body;
  const f = (text: string) => ({ text, status: "proposed", reveal: "author" });
  const both = await Promise.all([call("/api/codex/char_hero", job(f("A"), version)), call("/api/codex/char_hero", job(f("B"), version))]);
  expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
});
it("refuses bad values, IDs and unknown fields without touching the file", async () => {
  const before = readFileSync(codexFile(), "utf8");
  const { version } = (await call("/api/codex")).body;
  const bad = await call("/api/codex/char_hero", job("just text", version));
  expect([bad.status, bad.body.issues[0].path]).toEqual([422, "char_hero > fear"]);
  for (const path of [["id"], ["feer"], ["__proto__", "x"], ["habits", 99]]) expect((await call("/api/codex/char_hero", job("x", version, path))).status).toBe(422);
  expect(readFileSync(codexFile(), "utf8")).toBe(before);
  expect(readdirSync(join(root, "codex"))).toEqual(["codex.json"]);
});
it("names the exact broken field and leaves a broken codex alone", async () => {
  const broken = firstCodex() as any; broken.characters[1].tier = "queen";
  const text = JSON.stringify(broken);
  writeFileSync(codexFile(), text);
  const r = await call("/api/codex");
  expect([r.status, r.body.issues[0].path]).toEqual([422, "char_girl > tier"]);
  writeFileSync(codexFile(), "{ half a file");
  expect((await call("/api/codex")).status).toBe(422);
  expect(readFileSync(codexFile(), "utf8")).toBe("{ half a file");
});
it("keeps only the last 30 backups, and never deletes a file it did not make", async () => {
  const dir = join(root, "codex", "backups"); mkdirSync(dir);
  writeFileSync(join(dir, "my own copy.json"), "mine");
  for (let i = 10; i < 45; i++) writeFileSync(join(dir, `codex-2020-01-01T00-00-${i}-000Z-aaaa.json`), "{}");
  const { version } = (await call("/api/codex")).body;
  await call("/api/codex/char_hero", job(null, version));
  const left = readdirSync(dir);
  expect(left).toHaveLength(31);
  expect(left).toContain("my own copy.json");
});
it("saves the board separately, and only accepts real images", async () => {
  expect((await call("/api/board")).body).toEqual({});
  await call("/api/board", json("PUT", { positions: { char_hero: [1, 2] } }));
  expect((await call("/api/board")).body).toEqual({ positions: { char_hero: [1, 2] } });
  expect((await call("/api/images/char_hero", { method: "POST", body: "<svg onload=alert(1)>" })).status).toBe(415);
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
  const { body } = await call("/api/images/char_hero", { method: "POST", body: png });
  expect((await fetch(`${base}/api/images/${body.src}`)).headers.get("content-type")).toBe("image/png");
  expect((await call("/api/images/char_hero", { method: "POST", body: Buffer.alloc(16 * 1024 * 1024) })).status).toBe(413);
});
it("counts the edits that the wiki does not have, and forgets an edit that was taken back", async () => {
  const first = (await call("/api/codex")).body;
  expect(first.waiting).toBe(0);
  const fear = { text: "Test only", status: "proposed", reveal: "author" };
  const one = (await call("/api/codex/char_hero", job(fear, first.version))).body;
  expect(one.waiting).toBe(1);
  const two = (await call("/api/codex/char_hero", job({ ...fear, text: "Again" }, one.version))).body;
  expect(two.waiting).toBe(1);
  expect((await call("/api/codex/char_hero", job(null, two.version))).body.waiting).toBe(0);
});
it("saves a field that is newer than the file", async () => {
  const first = (await call("/api/codex")).body;
  const value = { text: "Test only", status: "proposed", reveal: "author" };
  const res = await call("/api/codex/chapter_001", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ baseVersion: first.version, changes: [{ path: ["rhythm", "turn"], value }] }) });
  expect(res.body.codex.chapters[0].rhythm).toEqual({ introduce: null, develop: null, turn: value, resolve: null });
});

it("deletes the demo and nothing else, with a backup", async () => {
  const before = JSON.parse(readFileSync(codexFile(), "utf8"));
  await new StoryFiles(root).addSample("weapons", demoLamp);
  await expect(new StoryFiles(root).addSample("weapons", demoLamp)).rejects.toThrow("already exists");
  await expect(new StoryFiles(root).addSample("weapons", { ...demoLamp, id: "weapon_other", sample: false })).rejects.toThrow("Only demo");
  expect((await call("/api/codex/weapon_signature", { method: "DELETE" })).status).toBe(403);
  expect((await call("/api/codex/char_hero", { method: "DELETE" })).status).toBe(403);
  expect((await call("/api/codex/weapon_nothing", { method: "DELETE" })).status).toBe(404);
  expect((await call("/api/codex/weapon_demo_lamp", { method: "DELETE", headers: { origin: "http://evil.example" } })).status).toBe(403);
  const gone = await call("/api/codex/weapon_demo_lamp", { method: "DELETE" });
  expect(gone.status).toBe(200);
  expect(JSON.parse(readFileSync(codexFile(), "utf8"))).toEqual(before);
  expect(readdirSync(join(root, "codex", "backups")).length).toBe(2);
  expect(gone.body.waiting).toBe(0);
});
