import { resolve } from "node:path";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { empaquetarEfectos } from "./tools/empaquetar-audio";

/** Al terminar el build, los efectos de cada área pasan a un solo archivo con su índice (ver `src/audio/paquetes.ts`). */
function paquetesDeAudio(): Plugin {
  let salida = "";
  return {
    name: "paquetes-de-audio",
    apply: "build",
    configResolved(config) { salida = resolve(config.root, config.build.outDir); },
    closeBundle() { empaquetarEfectos(salida); },
  };
}

export default defineConfig({
  plugins: [paquetesDeAudio()],
  server: { host: "127.0.0.1", port: 5190, strictPort: true },
  optimizeDeps: { entries: ["index.html"] },
  build: { target: "es2022" },
  test: { include: ["tests/unit/**/*.test.ts"], pool: "threads" },
});
