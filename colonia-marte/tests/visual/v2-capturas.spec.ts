/** Evidence captures for UI v2 in the live game (not part of the gate). Run: npx playwright test v2-capturas */
import { expect, test, type Page } from "@playwright/test";
import { openGame } from "./round-one-game";

test.use({ headless: true });
const OUT = "docs/capturas/ui-v2";
const hook = (name: string) => `[data-ui="${name}"]`;

async function shot(page: Page, name: string) {
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}.png` });
}

/** Opens Chapter 1 at the first scene that offers two or more replies (a real decision). */
async function openDecision(page: Page, baseURL: string) {
  await page.goto(`${baseURL}/docs/diseno-ui/guia/index.html`);
  await page.evaluate(async () => {
    const src = (file: string) => `/src/${file}`;
    const flow = await import(src("game/flujo.ts")) as typeof import("../../src/game/flujo");
    const { guardar } = await import(src("game/guardado.ts")) as typeof import("../../src/game/guardado");
    const { DEFAULT_SETTINGS, saveSettings } = await import(src("ui/state/settings.ts")) as typeof import("../../src/ui/state/settings");
    const settings = { ...DEFAULT_SETTINGS, language: "es", music: 0, sound: 0, voice: 0, readAloud: false } as const;
    let game = flow.empezarCapitulo(flow.decidirEnIntro(flow.nuevoJuego(settings), "refugio"));
    for (let i = 0; i < 20 && game.fase === "escena" && flow.escenaActual(game).respuestas.length < 2; i++) {
      game = flow.responder(game, flow.escenaActual(game).respuestas[0].id).juego;
    }
    saveSettings(localStorage, settings);
    guardar(localStorage, game);
  });
  await page.goto(`${baseURL}/play`);
  await page.locator(hook("menu-continue")).click();
  await expect(page.locator(hook("mission"))).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
}

for (const [width, height] of [[1280, 720], [812, 375]] as const) {
  test(`HUD v2 ${width}x${height}`, async ({ page, baseURL }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    for (const chapter of [1, 2] as const) {
      await openGame(page, baseURL!, "es", chapter);
      await shot(page, `c${chapter}-hud-${width}`);
      await page.locator(hook("map-button")).click();
      await expect(page.locator(hook("map-dialog"))).toBeVisible();
      await shot(page, `c${chapter}-mapa-${width}`);
      await page.keyboard.press("Escape");
      await page.locator(hook("beacon")).click();
      await expect(page.locator(hook("crew-popup"))).toBeVisible();
      await shot(page, `c${chapter}-dialogo-${width}`);
    }
    await openDecision(page, baseURL!);
    await page.locator(hook("beacon")).click();
    await page.waitForTimeout(400);
    for (let i = 0; i < 4 && await page.locator(hook("crew-next")).isVisible(); i++) await page.locator(hook("crew-next")).click();
    await shot(page, `c1-decidir-${width}`);
  });
}
