/** Dev server for evidence captures: ignores room layout edits so other agents' saves don't reload the page. */
import { defineConfig } from "vite";

export default defineConfig({
  server: { host: "127.0.0.1", port: 5193, strictPort: true, watch: { ignored: ["**/data/layouts/**", "**/docs/capturas/**", "**/src/materials/**", "**/src/kit/**", "**/src/scenes/**"] } },
  optimizeDeps: { entries: ["index.html"] },
});
