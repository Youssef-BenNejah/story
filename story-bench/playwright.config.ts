import { defineConfig } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The browser tests use their own story folder, never the real one.
// TEST_PORT gives a second run its own server and story folder, so two runs can work side by side.
const PORT = process.env.TEST_PORT ?? "5199";
export const TEST_STORY = join(tmpdir(), PORT === "5199" ? "story-bench-e2e" : `story-bench-e2e-${PORT}`);
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: `tests/.results/${PORT}`,
  timeout: 20_000,
  workers: 3,
  fullyParallel: true,
  use: { baseURL: `http://127.0.0.1:${PORT}`, channel: "chrome" },
  projects: [
    { name: "reading", testIgnore: /files\.spec/, grepInvert: /speed/ },
    // Alone, so that other tests do not slow the measurement down.
    { name: "alone", testMatch: /(wall|objects|map)\.spec/, grep: /speed/, dependencies: ["files"], fullyParallel: false },
    { name: "files", testMatch: /files\.spec/, dependencies: ["reading"], fullyParallel: false },
  ],
  // The app may be open during tests. A separate cache keeps the two servers apart, so the lock is not needed.
  webServer: { command: `node tests/e2e/prepare.ts && npx vite --port ${PORT} --bypass-lock`, url: `http://127.0.0.1:${PORT}`, env: { STORY_DIR: TEST_STORY, VITE_CACHE: `node_modules/.vite-tests-${PORT}` }, reuseExistingServer: false },
});
