// The local file API (BUILD.md 7.3). Development only, on 127.0.0.1 only.
import { watch } from "chokidar";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import type { Plugin } from "vite";
import { z } from "zod";
import { SIZES } from "../src/data/picture.ts";
import { ApiError, StoryFiles } from "./story-files.ts";

const IMAGE_LIMIT = 15 * 1024 * 1024;
const JSON_LIMIT = 5 * 1024 * 1024;
const Patch = z.object({
  baseVersion: z.string(),
  changes: z.array(z.object({ path: z.array(z.union([z.string(), z.number()])).min(1), value: z.unknown() })).min(1),
});

async function readBody(req: IncomingMessage, limit: number): Promise<Buffer> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of req as AsyncIterable<Buffer>) {
    size += part.length;
    if (size > limit) throw new ApiError(413, `This is too large. The limit is ${limit / 1024 / 1024} MB.`);
    parts.push(part);
  }
  return Buffer.concat(parts);
}
async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  if (!req.headers["content-type"]?.startsWith("application/json")) throw new ApiError(415, "Send this as application/json.");
  try { return JSON.parse((await readBody(req, JSON_LIMIT)).toString("utf8")); }
  catch (e) { throw e instanceof ApiError ? e : new ApiError(400, "The request is not valid JSON."); }
}

/** Other websites must not reach the story through my browser. */
function refuseStrangers(req: IncomingMessage): void {
  const host = req.headers.host ?? "";
  if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) throw new ApiError(403, "Only this computer can use the Workbench.");
  const origin = req.headers.origin;
  if (origin && origin !== `http://${host}`) throw new ApiError(403, "Other websites cannot use the Workbench.");
}

export function createApi(root: string) {
  const files = new StoryFiles(root, !process.env.VITE_CACHE);
  const listeners = new Set<ServerResponse>();

  const announce = (file: string) => { for (const res of listeners) res.write(`data: ${JSON.stringify({ file })}\n\n`); };

  async function answer(req: IncomingMessage, res: ServerResponse): Promise<unknown> {
    refuseStrangers(req);
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const [, , name = "", ...rest] = url.pathname.split("/");
    let tail: string;
    try { tail = rest.map(decodeURIComponent).join("/"); } catch { throw new ApiError(400, "This address is not valid."); }
    const route = `${req.method} ${name}`;

    if (route === "GET codex" && !tail) { const { codex, version } = await files.readCodex(); return { codex, version, waiting: await files.countWaiting() }; }
    if (route === "PATCH codex" && tail) {
      const body = Patch.safeParse(await readJsonBody(req));
      if (!body.success) throw new ApiError(400, "The change is not written correctly.");
      return { ...(await files.patchEntity(tail, body.data.baseVersion, body.data.changes)), waiting: await files.countWaiting() };
    }
    if (route === "DELETE codex" && tail) return { ...(await files.removeSample(tail)), waiting: await files.countWaiting() };
    if (route === "GET changes") return { edits: await files.readChanges() };
    if (route === "GET hints") return files.readJson("wiki", "hints.json", { hints: [] });
    if (route === "GET gps" && !tail) return files.readJson("wiki/places", "gps.json", null);
    if (route === "GET papers" && !tail) return { files: await files.readPapers(url.searchParams.get("in") === "ar") };
    if (route === "GET arabic" && !tail) return { words: await files.readArabic() };
    if (route === "GET wiki") return { text: await files.readStoryText(url.searchParams.get("file") ?? "") };
    if (route === "GET board") return files.readJson("codex", "board.json", {});
    if (route === "PUT board") { await files.writeBoard(await readJsonBody(req)); return { saved: true }; }
    if (route === "POST images" && tail) return { src: await files.addImage(tail, await readBody(req, IMAGE_LIMIT)) };
    if (route === "GET images" && tail) {
      const { data, mime } = await files.readImage(tail);
      res.writeHead(200, { "content-type": mime, "x-content-type-options": "nosniff" }).end(data);
      return undefined;
    }
    if (route === "GET small" && tail) {
      const size = SIZES.find((s) => tail.startsWith(`${s}/`)), src = tail.slice(String(size).length + 1).replace(/\.webp$/, "");
      if (!size) throw new ApiError(404, "This image does not exist.");
      const { data, mime } = await files.readSmall(src, size);
      res.writeHead(200, { "content-type": mime, "x-content-type-options": "nosniff" }).end(data);
      return undefined;
    }
    if (route === "GET events") {
      res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" });
      res.write(": connected\n\n");
      listeners.add(res);
      res.on("close", () => listeners.delete(res));
      return undefined;
    }
    throw new ApiError(404, "This address does not exist.");
  }

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const send = (status: number, body: unknown) => {
      if (res.headersSent) return void res.end();
      res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }).end(JSON.stringify(body));
    };
    try {
      const body = await answer(req, res);
      if (body !== undefined) send(200, body);
    } catch (e) {
      if (e instanceof ApiError) send(e.status, { error: e.message, ...e.details });
      else { console.error(e); send(500, { error: "The story files could not be read or saved. The terminal shows the details." }); }
    }
  }

  function startWatching() {
    const dir = files.root.replaceAll("\\", "/");
    const watcher = watch([`${dir}/codex/codex.json`, `${dir}/codex/board.json`, `${dir}/codex/changes.json`, `${dir}/wiki/hints.json`, `${dir}/wiki/places/gps.json`, `${dir}/chapters`, `${dir}/tests`, `${dir}/final`], { ignoreInitial: true });
    watcher.on("all", (_event, file) => announce(path.basename(file)));
    watcher.on("error", (e) => console.error("Watching the story files failed:", e));
    return watcher;
  }
  return { handle, startWatching };
}

export function codexPlugin(root: string): Plugin {
  return {
    name: "workbench-codex",
    apply: "serve",
    configureServer(server) {
      const api = createApi(root);
      const watcher = api.startWatching();
      server.httpServer?.on("close", () => void watcher.close());
      server.middlewares.use((req, res, next) => { if (req.url?.startsWith("/api/")) void api.handle(req, res); else next(); });
    },
  };
}
