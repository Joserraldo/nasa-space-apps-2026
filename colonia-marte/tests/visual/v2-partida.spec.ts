/**
 * Evidence captures of the UI v2 in-play screens in the live game: loading, chapter result, decisions,
 * dialogue and notices. Not part of the gate. Run:
 * PLAYWRIGHT_BASE_URL=http://127.0.0.1:5193 npx playwright test -c tools/playwright.headless.config.ts v2-partida
 */
import { expect, test, type Page } from "@playwright/test";

test.use({ headless: true });
const OUT = "docs/capturas/ui-v2";
const hook = (name: string) => `[data-ui="${name}"]`;
type Lang = "es" | "en";
type Mode = "inicio" | "decision" | "ruta" | "bajo" | "tormenta" | "resultado";
const SHOTS: [Lang, number, number][] = [["es", 1280, 720], ["es", 812, 375], ["en", 1280, 720], ["es", 1700, 1100]];

async function shot(page: Page, name: string, wait = 700) {
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${OUT}/${name}.png` });
}

/** Saves a game in the wanted state (real flow functions only), then continues it from the title. */
async function enter(page: Page, baseURL: string, lang: Lang, chapter: 1 | 2, mode: Mode, before?: () => Promise<void>) {
  await page.goto(`${baseURL}/docs/diseno-ui/guia/index.html`);
  await page.evaluate(async ({ lang, chapter, mode }) => {
    const src = (file: string) => `/src/${file}`;
    const flow = await import(src("game/flujo.ts")) as typeof import("../../src/game/flujo");
    const { guardar } = await import(src("game/guardado.ts")) as typeof import("../../src/game/guardado");
    const { DEFAULT_SETTINGS, saveSettings } = await import(src("ui/state/settings.ts")) as typeof import("../../src/ui/state/settings");
    type Juego = import("../../src/game/flujo").Juego;
    const settings = { ...DEFAULT_SETTINGS, language: lang, music: 0, sound: 0, voice: 0, readAloud: false } as const;
    function win(current: Juego): Juego | null {
      if (current.fase !== "escena") return current.partida.resultado === "exito" ? current : null;
      for (const { id } of flow.escenaActual(current).respuestas) {
        const next = flow.responder(current, id);
        const found = next.rechazada ? null : win(next.juego);
        if (found) return found;
      }
      return null;
    }
    function advance(current: Juego, stop: (game: Juego) => boolean): Juego {
      let game = current;
      for (let i = 0; i < 60 && game.fase === "escena" && !stop(game); i++) {
        const next = flow.escenaActual(game).respuestas.map(r => flow.responder(game, r.id)).find(r => !r.rechazada);
        if (!next) break;
        game = next.juego;
      }
      return game;
    }
    let game = flow.empezarCapitulo(flow.decidirEnIntro(flow.nuevoJuego(settings), "refugio"));
    if (chapter === 2) {
      const done = win(game);
      if (!done) throw new Error("Could not finish Chapter 1");
      game = flow.empezarCapitulo(flow.continuar(done, settings));
    }
    if (mode === "resultado") game = win(game) ?? game;
    if (mode === "decision") game = advance(game, g => flow.escenaActual(g).respuestas.length >= 2);
    if (mode === "ruta") game = advance(game, g => flow.escenaActual(g).id === "c2-ruta");
    if (mode === "bajo") game = { ...game, partida: { ...game.partida, recursos: { ...game.partida.recursos, energia: 20 } } };
    if (mode === "tormenta") {
      game = advance(game, g => flow.vistaDe(g).paso >= 5);
      const mission = flow.vistaDe(game).mision;
      if ("tickTormenta" in mission) game = { ...game, partida: { ...game.partida, tick: mission.tickTormenta } };
    }
    saveSettings(localStorage, settings);
    guardar(localStorage, game);
  }, { lang, chapter, mode });
  await page.goto(`${baseURL}/play`);
  await page.evaluate(() => document.fonts.ready);
  await before?.();
  await page.locator(hook("menu-continue")).click();
}

async function ready(page: Page) {
  await expect(page.locator(hook("mission"))).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
}

/** Opens the talk with the scene's speaker and pages to the replies. */
async function talk(page: Page) {
  await page.locator(hook("beacon")).click();
  await page.waitForTimeout(400);
  for (let i = 0; i < 6 && await page.locator(hook("crew-next")).isVisible(); i++) await page.locator(hook("crew-next")).click();
}

for (const [lang, width, height] of SHOTS) {
  test.describe(`${lang} ${width}x${height}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width, height });
      // The machine is shared and busy: stretch the notice timers and the loading yield so a capture can catch them.
      await page.addInitScript(() => {
        const original = window.setTimeout.bind(window);
        const stretched = (ms?: number) => (ms === 30 ? 4000 : ms !== undefined && [1800, 5000, 15000].includes(ms) ? ms * 8 : ms);
        window.setTimeout = ((handler: TimerHandler, ms?: number, ...args: unknown[]) =>
          original(handler, stretched(ms), ...args)) as typeof window.setTimeout;
      });
    });

    test("loading", async ({ page, baseURL }) => {
      test.setTimeout(240_000);
      await enter(page, baseURL!, lang, 2, "inicio");
      await expect(page.locator(".juego-carga")).toBeVisible({ timeout: 30_000 });
      await shot(page, `carga-${lang}-${width}`, 1200);
    });

    test("chapter result", async ({ page, baseURL }) => {
      test.setTimeout(240_000);
      await enter(page, baseURL!, lang, 2, "resultado", async () => {
        await page.evaluate(() => sessionStorage.setItem("solar-shield.datos.v1", JSON.stringify({ 2: ["c2-ruta"] })));
      });
      await expect(page.locator(".ui-result")).toBeVisible({ timeout: 60_000 });
      await shot(page, `resultado-${lang}-${width}`, 3000);
    });

    test("dialogue and decision", async ({ page, baseURL }) => {
      test.setTimeout(240_000);
      await enter(page, baseURL!, lang, 2, "inicio");
      await ready(page);
      await page.locator(hook("beacon")).click();
      await expect(page.locator(hook("crew-popup"))).toBeVisible();
      await shot(page, `dialogo-${lang}-${width}`);
      await enter(page, baseURL!, lang, 2, "decision");
      await ready(page);
      await talk(page);
      await expect(page.locator(".ui-decision").first()).toBeVisible();
      await shot(page, `decidir-${lang}-${width}`);
    });

    test("notices", async ({ page, baseURL }) => {
      test.setTimeout(300_000);
      await enter(page, baseURL!, lang, 2, "inicio");
      await ready(page);
      await talk(page);
      await page.locator(hook("crew-reply")).click();
      await expect(page.locator(".ui-notice--stamp")).toBeVisible({ timeout: 15_000 });
      await shot(page, `aviso-bien-${lang}-${width}`, 650);

      await enter(page, baseURL!, lang, 2, "bajo");
      await expect(page.locator(".ui-notice--alert")).toBeVisible({ timeout: 60_000 });
      await shot(page, `aviso-alerta-${lang}-${width}`, 900);

      await enter(page, baseURL!, lang, 2, "tormenta");
      await expect(page.locator(".ui-notice--alert")).toBeVisible({ timeout: 60_000 });
      await shot(page, `aviso-tormenta-${lang}-${width}`, 900);

      await enter(page, baseURL!, lang, 2, "ruta");
      await ready(page);
      await talk(page);
      await page.locator(hook("crew-reply")).click();
      await expect(page.locator(".ui-fact")).toBeVisible({ timeout: 20_000 });
      await shot(page, `aviso-dato-${lang}-${width}`, 700);
    });
  });
}
