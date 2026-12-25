/** Evidence captures for UI v2 menus, loading and chapter cards in the live game (not part of the gate). */
import { expect, test, type Page } from "@playwright/test";

test.use({ headless: true });
const OUT = "docs/capturas/ui-v2";
const hook = (name: string) => `[data-ui="${name}"]`;

/** Saves a game at C1 success ("exito") or at the C2 start card ("inicio") and opens /play. */
async function openCard(page: Page, baseURL: string, which: "exito" | "inicio", lang: "en" | "es") {
  await page.goto(`${baseURL}/docs/diseno-ui/guia/index.html`);
  await page.evaluate(async ([which, lang]) => {
    const src = (file: string) => `/src/${file}`;
    const flow = await import(src("game/flujo.ts")) as typeof import("../../src/game/flujo");
    const { guardar } = await import(src("game/guardado.ts")) as typeof import("../../src/game/guardado");
    const { DEFAULT_SETTINGS, saveSettings } = await import(src("ui/state/settings.ts")) as typeof import("../../src/ui/state/settings");
    const settings = { ...DEFAULT_SETTINGS, language: lang, music: 0, sound: 0, voice: 0, readAloud: false } as const;
    const start = flow.empezarCapitulo(flow.decidirEnIntro(flow.nuevoJuego(settings), "refugio"));
    type G = typeof start;
    const win = (current: G): G | null => {
      if (current.fase !== "escena") return current.partida.resultado === "exito" ? current : null;
      for (const { id } of flow.escenaActual(current).respuestas) {
        const next = flow.responder(current, id);
        if (!next.rechazada) { const found = win(next.juego); if (found) return found; }
      }
      return null;
    };
    const done = win(start)!;
    saveSettings(localStorage, settings);
    guardar(localStorage, which === "exito" ? done : flow.continuar(done, settings));
  }, [which, lang] as const);
  await page.goto(`${baseURL}/play`);
}

for (const lang of ["es", "en"] as const) for (const [width, height] of [[1280, 720], [812, 375]] as const) {
  test(`menus v2 ${lang} ${width}x${height}`, async ({ page, baseURL }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    await openCard(page, baseURL!, "exito", lang);
    await expect(page.locator(hook("menu-continue"))).toBeVisible({ timeout: 60_000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/titulo-${lang}-${width}.png` });
    await page.locator(hook("menu-continue")).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/carga-${lang}-${width}.png` });
    await expect(page.locator(".juego__panel--tarjeta")).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${OUT}/resultado-${lang}-${width}.png` });

    await openCard(page, baseURL!, "inicio", lang);
    await page.locator(hook("menu-continue")).click();
    await expect(page.locator(".juego__panel--inicio")).toBeVisible({ timeout: 60_000 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/capitulo-${lang}-${width}.png` });
    await page.locator(".juego__panel--inicio .juego__boton").click();
    await expect(page.locator(hook("pause-button"))).toBeVisible({ timeout: 60_000 });
    await page.locator(hook("pause-button")).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/pausa-${lang}-${width}.png` });
    await page.locator('[data-pause-action="settings"]').click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${OUT}/ajustes-${lang}-${width}.png` });
  });
}
