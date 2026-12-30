/** Revisa el juego ya publicado. `npx playwright test -c playwright.publicado.config.ts` (otra dirección: URL_PUBLICADA). */
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/publicado",
  workers: 1,
  retries: 1,
  timeout: 180_000,
  reporter: "list",
  use: {
    baseURL: process.env.URL_PUBLICADA ?? "https://hackaton-nasa.trakatra.lat",
    viewport: { width: 1280, height: 720 },
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
  },
});
