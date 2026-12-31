import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { codexPlugin } from "./server/codex-plugin.ts";
import { storyDir } from "./server/env.ts";

// "npm run dev" is for writing the story, so it runs React at full speed: four times quicker on a crowded wall.
// Changes in the story still appear at once. "npx vite", and the tests, keep React's slow extra checks for work on the code.
if (process.env.npm_lifecycle_event === "dev") process.env.NODE_ENV = "production";

// The React plugin wants to pack the JSX file as if it came from a package. It is my own file, and there must be only one of it.
type Packed = { optimizeDeps: { include?: string[] } };
const ownJsx = { name: "own-jsx", configResolved(c: Packed & { environments: Record<string, Packed> }) { for (const e of [c, ...Object.values(c.environments)]) { const list = e.optimizeDeps.include; if (list) for (let i = list.length - 1; i >= 0; i--) if (list[i]!.startsWith("workbench-jsx")) list.splice(i, 1); } } };

export default defineConfig(({ command }) => ({
  // Known from the start, so that opening the first 3D page does not make the app reload.
  optimizeDeps: { include: ["react/jsx-runtime", "react/jsx-dev-runtime", "three", "@react-three/fiber", "@react-three/drei", "three/addons/environments/RoomEnvironment.js"] },
  // Every element passes through src/i18n, where its words can become Arabic.
  resolve: { alias: { "workbench-jsx": path.resolve(import.meta.dirname, "src/i18n") } },
  plugins: [react({ jsxImportSource: "workbench-jsx" }), ownJsx, tailwindcss(), ...(command === "serve" ? [codexPlugin(storyDir())] : [])],
  cacheDir: process.env.VITE_CACHE ?? "node_modules/.vite",
  server: { host: "127.0.0.1", port: 5180, strictPort: true, watch: { ignored: ["**/tests/**"] } }, // test results must not reload the open app
}));
