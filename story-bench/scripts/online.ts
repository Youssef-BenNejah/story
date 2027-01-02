// Builds the read-only copy for the web in `dist`: the app, and the story as plain files. The story folder is only read.
import { execSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { SMALL, storyDir } from "../server/env.ts";
import { StoryFiles } from "../server/story-files.ts";
import { makeSmall } from "./small.ts";

const files = new StoryFiles(storyDir()), out = path.resolve(import.meta.dirname, "../dist"), api = path.join(out, "api");
execSync("npx vite build", { stdio: "inherit", env: { ...process.env, VITE_ONLINE: "yes" } });
await fs.mkdir(api, { recursive: true });
const put = (name: string, body: unknown) => fs.writeFile(path.join(api, name), JSON.stringify(body));
await put("codex", { ...(await files.readCodex()), waiting: await files.countWaiting() });
await put("changes", { edits: await files.readChanges() });
await put("hints", await files.readJson("wiki", "hints.json", { hints: [] }));
await put("gps", await files.readJson("wiki/places", "gps.json", null));
await put("board", await files.readJson("codex", "board.json", {}));
await put("arabic", { words: await files.readArabic() });
await put("papers", { files: await files.readPapers() });
await put("papers-ar", { files: await files.readPapers(true) });
await fs.cp(path.join(storyDir(), "codex/images"), path.join(api, "images"), { recursive: true });
await makeSmall();
await fs.cp(SMALL, path.join(api, "small"), { recursive: true });
await fs.writeFile(path.join(out, "robots.txt"), "User-agent: *\nDisallow: /\n");
const json = ["codex", "changes", "hints", "gps", "board", "arabic", "papers", "papers-ar"].map((n) => `/api/${n}\n  Content-Type: application/json; charset=utf-8`).join("\n");
await fs.writeFile(path.join(out, "_headers"), `/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n${json}\n/api/images/*\n  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000\n/api/small/*\n  Cache-Control: public, max-age=86400, stale-while-revalidate=2592000\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
// A picture or a file that does not exist must not answer with the page of the app.
await fs.writeFile(path.join(out, "_redirects"), "/api/* /404.html 404\n/* /index.html 200\n");
await fs.writeFile(path.join(out, "404.html"), "<!doctype html><title>Not found</title><p>This file does not exist.</p>\n");
