/** Opens the print window of the browser, where "Save as PDF" makes the file. Nothing leaves this PC. The title becomes the name of the file. */
export async function exportPdf(name: string): Promise<void> {
  // A picture far down the page has not been loaded yet.
  const pictures = [...document.images].map((i) => { i.loading = "eager"; return i.decode().catch(() => undefined); });
  await Promise.race([Promise.all(pictures), new Promise((ok) => setTimeout(ok, 8000))]);
  const before = document.title; document.title = name.replace(/[\\/:*?"<>|]/g, " ");
  try {
    await new Promise<void>((done) => { addEventListener("afterprint", () => done(), { once: true }); window.print(); setTimeout(done, 10_000); });
  } finally { document.title = before; }
}
