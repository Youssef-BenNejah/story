// The online copy of the Workbench is only for reading. There is no server behind it: `npm run online` packs the story as plain files.
export const online = import.meta.env.VITE_ONLINE === "yes";

if (online) {
  const ask = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url, method = init?.method ?? "GET";
    if (url.startsWith("/api/") && method !== "GET") {
      // Cards on the wall can be moved to look around. Nothing is kept.
      if (url === "/api/board") return Promise.resolve(Response.json({ saved: true }));
      return Promise.resolve(Response.json({ error: "The online Workbench is only for reading. Change the story on your computer." }, { status: 403 }));
    }
    return ask(url === "/api/papers?in=ar" ? "/api/papers-ar" : input, init);
  };
  // Nothing changes while the page is open, so there is no news to wait for.
  window.EventSource = class extends EventTarget { onmessage = null; onerror = null; onopen = null; close() { /* nothing to close */ } } as unknown as typeof EventSource;
}
