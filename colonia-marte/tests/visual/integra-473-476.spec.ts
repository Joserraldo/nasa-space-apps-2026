/** Evidence for "integra: #473 #476" (not part of the gate). Run: PLAYWRIGHT_BASE_URL=... npx playwright test integra-473-476 */
import { expect, test, type Page } from "@playwright/test";

test.use({ headless: true });
const OUT = "docs/capturas/integra";
const hook = (name: string) => `[data-ui="${name}"]`;

async function prepare(page: Page, baseURL: string, lang: "en" | "es", seed: string, stopAt?: string) {
  await page.goto(`${baseURL}/play`);
  await page.evaluate(async ({ lang, seed, stopAt }) => {
    const src = (file: string) => `/src/${file}`;
    const flow = await import(src("game/flujo.ts")) as typeof import("../../src/game/flujo");
    const { guardar, borrar } = await import(src("game/guardado.ts")) as typeof import("../../src/game/guardado");
    const { DEFAULT_SETTINGS, saveSettings } = await import(src("ui/state/settings.ts")) as typeof import("../../src/ui/state/settings");
    const settings = { ...DEFAULT_SETTINGS, language: lang, music: 0, sound: 0, voice: 0, readAloud: false } as const;
    saveSettings(localStorage, settings);
    if (!stopAt) { borrar(localStorage); return; }
    let game = flow.empezarCapitulo(flow.decidirEnIntro(flow.nuevoJuego(settings, seed), "refugio"));
    for (let i = 0; i < 40 && game.fase === "escena" && flow.escenaActual(game).id !== stopAt; i++) {
      game = flow.responder(game, flow.escenaActual(game).respuestas[0]!.id).juego;
    }
    guardar(localStorage, game);
  }, { lang, seed, stopAt });
}

for (const [width, height] of [[1280, 720], [812, 375]] as const) {
  for (const lang of ["en", "es"] as const) {
    test(`aviso de tormenta distinta ${lang} ${width}x${height}`, async ({ page, baseURL }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width, height });
      await prepare(page, baseURL!, lang, "partida-0", "c1-aviso");
      await page.goto(`${baseURL}/play`);
      await page.locator(hook("menu-continue")).click();
      await expect(page.locator(hook("mission"))).toBeVisible({ timeout: 60_000 });
      await page.locator(hook("beacon")).click();
      await expect(page.locator(hook("crew-popup"))).toBeVisible();
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${OUT}/c1-aviso-partida0-${lang}-${width}.png` });
      const text = await page.locator(hook("crew-popup")).innerText();
      expect(text).toMatch(/2017/);
    });

    test(`costo visible en el plan de la intro ${lang} ${width}x${height}`, async ({ page, baseURL }) => {
      test.setTimeout(240_000);
      await page.setViewportSize({ width, height });
      await prepare(page, baseURL!, lang, "partida-0");
      await page.goto(`${baseURL}/play?semilla=partida-0`);
      await page.getByRole("button", { name: lang === "es" ? /nueva/i : /new/i }).first().click();
      const plan = page.locator(".juego__boton");
      for (let i = 0; i < 60 && !(await plan.first().isVisible().catch(() => false)); i++) {
        await page.keyboard.press("Enter");
        await page.waitForTimeout(500);
      }
      await expect(plan.first()).toBeVisible({ timeout: 10_000 });
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${OUT}/intro-plan-costo-${lang}-${width}.png` });
      const labels = await plan.allInnerTexts();
      expect(labels.join(" | ")).toMatch(lang === "es" ? /energ/i : /power/i);
    });
  }
}
