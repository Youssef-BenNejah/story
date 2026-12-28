import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { codexPlugin } from "./server/codex-plugin.ts";
import { storyDir } from "./server/env.ts";

export default defineConfig(({ command }) => ({
  // Known from the start, so that opening the first 3D page does not make the app reload.
  optimizeDeps: { include: ["three", "@react-three/fiber", "@react-three/drei", "three/addons/environments/RoomEnvironment.js"] },
  plugins: [react(), tailwindcss(), ...(command === "serve" ? [codexPlugin(storyDir())] : [])],
  cacheDir: process.env.VITE_CACHE ?? "node_modules/.vite",
  server: { host: "127.0.0.1", port: 5180, strictPort: true, watch: { ignored: ["**/tests/**"] } }, // test results must not reload the open app
}));
