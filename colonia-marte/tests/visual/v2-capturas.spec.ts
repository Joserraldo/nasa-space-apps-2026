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
async function openDecision(page: Page, baseURL: string, lang: "en" | "es") {
  await page.goto(`${baseURL}/docs/diseno-ui/guia/index.html`);
  await page.evaluate(async lang => {
    const src = (file: string) => `/src/${file}`;
    const flow = await import(src("game/flujo.ts")) as typeof import("../../src/game/flujo");
    const { guardar } = await import(src("game/guardado.ts")) as typeof import("../../src/game/guardado");
    const { DEFAULT_SETTINGS, saveSettings } = await import(src("ui/state/settings.ts")) as typeof import("../../src/ui/state/settings");
    const settings = { ...DEFAULT_SETTINGS, language: lang, music: 0, sound: 0, voice: 0, readAloud: false } as const;
    let game = flow.empezarCapitulo(flow.decidirEnIntro(flow.nuevoJuego(settings), "refugio"));
    for (let i = 0; i < 20 && game.fase === "escena" && flow.escenaActual(game).respuestas.length < 2; i++) {
      game = flow.responder(game, flow.escenaActual(game).respuestas[0].id).juego;
    }
    saveSettings(localStorage, settings);
    guardar(localStorage, game);
  }, lang);
  await page.goto(`${baseURL}/play`);
  await page.locator(hook("menu-continue")).click();
  await expect(page.locator(hook("mission"))).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
}

/** Map with four places done, like the mockup's capture (C2 advanced to step 5). */
for (const [width, height] of [[1280, 720], [812, 375]] as const) {
  test(`map v2 advanced ${width}x${height}`, async ({ page, baseURL }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    await openGame(page, baseURL!, "es", 2);
    await page.evaluate(async () => {
      const src = (file: string) => `/src/${file}`;
      const flow = await import(src("game/flujo.ts")) as typeof import("../../src/game/flujo");
      const { cargar, guardar } = await import(src("game/guardado.ts")) as typeof import("../../src/game/guardado");
      let game = cargar(localStorage)!;
      for (let i = 0; i < 60 && game.fase === "escena" && flow.vistaDe(game).paso < 5; i++) {
        const next = flow.escenaActual(game).respuestas.map(r => flow.responder(game, r.id)).find(r => !r.rechazada);
        if (!next) break;
        game = next.juego;
      }
      guardar(localStorage, game);
    });
    await page.goto(`${baseURL}/play`);
    await page.locator(hook("menu-continue")).click();
    await expect(page.locator(hook("mission"))).toBeVisible({ timeout: 60_000 });
    await page.locator(hook("map-button")).click();
    await expect(page.locator(hook("map-dialog"))).toBeVisible();
    await shot(page, `c2-mapa-avanzado-es-${width}`);
  });
}

/** Mission switch and "Go there": C2 at step 3; Mission 1 shows every place done, Mission 3 is locked. */
for (const [width, height] of [[1280, 720], [812, 375]] as const) {
  test(`map missions ${width}x${height}`, async ({ page, baseURL }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    await openGame(page, baseURL!, "es", 2);
    await page.evaluate(async () => {
      const src = (file: string) => `/src/${file}`;
      const flow = await import(src("game/flujo.ts")) as typeof import("../../src/game/flujo");
      const { cargar, guardar } = await import(src("game/guardado.ts")) as typeof import("../../src/game/guardado");
      let game = cargar(localStorage)!;
      for (let i = 0; i < 60 && game.fase === "escena" && flow.vistaDe(game).paso < 3; i++) {
        const next = flow.escenaActual(game).respuestas.map(r => flow.responder(game, r.id)).find(r => !r.rechazada);
        if (!next) break;
        game = next.juego;
      }
      guardar(localStorage, game);
    });
    await page.goto(`${baseURL}/play`);
    await page.locator(hook("menu-continue")).click();
    await expect(page.locator(hook("mission"))).toBeVisible({ timeout: 60_000 });
    await page.locator(hook("map-button")).click();
    await expect(page.locator(hook("map-mission-2"))).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(hook("map-mission-3"))).toHaveAttribute("aria-disabled", "true");
    await shot(page, `c2-mapa-misiones-es-${width}`);
    await page.locator(hook("map-mission-1")).click();
    await expect(page.locator(hook("map-done"))).toBeVisible();
    await expect(page.locator(hook("map-go"))).toBeHidden();
    await shot(page, `c2-mapa-mision1-es-${width}`);
    await page.locator(hook("map-mission-2")).click();
    await page.locator(hook("map-go")).click();
    await expect(page.locator(hook("map-dialog"))).toBeHidden();
    await expect(page.locator(".ui-world-beacon.is-guided")).toBeVisible();
    await page.waitForTimeout(300);
    await shot(page, `c2-ir-alla-es-${width}`);
  });
}

/** Long objective ("Dos expertos no están de acuerdo", C2 step 6) on a tall desktop window like María Paula's. */
for (const [width, height] of [[1700, 1100], [1360, 1050], [1600, 690], [1280, 720], [812, 375]] as const) test(`hud long objective ${width}x${height}`, async ({ page, baseURL }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width, height });
  await openGame(page, baseURL!, "es", 2);
  await page.evaluate(async () => {
    const src = (file: string) => `/src/${file}`;
    const flow = await import(src("game/flujo.ts")) as typeof import("../../src/game/flujo");
    const { cargar, guardar } = await import(src("game/guardado.ts")) as typeof import("../../src/game/guardado");
    let game = cargar(localStorage)!;
    for (let i = 0; i < 60 && game.fase === "escena" && flow.vistaDe(game).paso < 6; i++) {
      const next = flow.escenaActual(game).respuestas.map(r => flow.responder(game, r.id)).find(r => !r.rechazada);
      if (!next) break;
      game = next.juego;
    }
    guardar(localStorage, game);
  });
  await page.goto(`${baseURL}/play`);
  await page.locator(hook("menu-continue")).click();
  await expect(page.locator(hook("mission"))).toBeVisible({ timeout: 60_000 });
  await shot(page, `c2-hud-largo-es-${width}`);
  await page.locator(hook("beacon")).click();
  await page.waitForTimeout(400);
  // Walk the dialogue (next page or the single "continue") until the decision cards show up.
  for (let i = 0; i < 12 && await page.locator(".ui-decision").count() < 2; i++) {
    if (await page.locator(hook("crew-next")).isVisible()) await page.locator(hook("crew-next")).click();
    else if (await page.locator(hook("crew-reply")).isVisible()) await page.locator(hook("crew-reply")).click();
    else if (await page.locator(hook("beacon")).isVisible()) await page.locator(hook("beacon")).click();
    await page.waitForTimeout(500);
  }
  await expect(page.locator(".ui-decision").first()).toBeVisible();
  await shot(page, `c2-decidir-largo-es-${width}`);
});

/** Winning Chapter 1 opens the map with every place done, before the result card. */
test("map v2 complete 1280x720", async ({ page, baseURL }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await openGame(page, baseURL!, "es", 1);
  const winning = await page.evaluate(async () => {
    const src = (file: string) => `/src/${file}`;
    const flow = await import(src("game/flujo.ts")) as typeof import("../../src/game/flujo");
    const { cargar, guardar } = await import(src("game/guardado.ts")) as typeof import("../../src/game/guardado");
    type Juego = ReturnType<typeof cargar> & object;
    // Path of reply indexes that wins the chapter.
    function win(current: Juego): number[] | null {
      if (current.fase !== "escena") return current.partida.resultado === "exito" ? [] : null;
      const replies = flow.escenaActual(current).respuestas;
      for (const [i, { id }] of replies.entries()) {
        const next = flow.responder(current, id);
        const rest = next.rechazada ? null : win(next.juego);
        if (rest) return [i, ...rest];
      }
      return null;
    }
    let game = cargar(localStorage)!;
    const path = win(game)!;
    for (const i of path.slice(0, -1)) game = flow.responder(game, flow.escenaActual(game).respuestas[i]!.id).juego;
    guardar(localStorage, game);
    return path.at(-1)!;
  });
  await page.goto(`${baseURL}/play`);
  await page.locator(hook("menu-continue")).click();
  await expect(page.locator(hook("mission"))).toBeVisible({ timeout: 60_000 });
  await page.locator(hook("beacon")).click();
  await page.waitForTimeout(400);
  for (let i = 0; i < 6 && await page.locator(hook("crew-next")).isVisible(); i++) await page.locator(hook("crew-next")).click();
  await page.locator(".ui-hud-reply:not([data-ui='crew-next']) >> visible=true").nth(winning).click();
  await expect(page.locator(hook("map-dialog"))).toBeVisible({ timeout: 15_000 });
  await expect(page.locator(hook("map-done"))).toBeVisible();
  await shot(page, "c1-mapa-cumplida-es-1280");
  await page.locator(hook("map-close")).click();
  await page.waitForTimeout(4000);
  await shot(page, "c1-resultado-es-1280");
  // "Chapters" on the result keeps the progress and opens the chapters menu with Mission 2 in progress.
  await page.getByRole("button", { name: /Capítulos/ }).click();
  await expect(page.locator(hook("chapters-back"))).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(600);
  await shot(page, "c1-resultado-capitulos-es-1280");
});

for (const lang of ["es", "en"] as const) for (const [width, height] of [[1280, 720], [812, 375]] as const) {
  test(`HUD v2 ${lang} ${width}x${height}`, async ({ page, baseURL }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    for (const chapter of [1, 2] as const) {
      await openGame(page, baseURL!, lang, chapter);
      await shot(page, `c${chapter}-hud-${lang}-${width}`);
      await page.locator(hook("map-button")).click();
      await expect(page.locator(hook("map-dialog"))).toBeVisible();
      await shot(page, `c${chapter}-mapa-${lang}-${width}`);
      await page.keyboard.press("Escape");
      await page.locator(hook("beacon")).click();
      await expect(page.locator(hook("crew-popup"))).toBeVisible();
      await shot(page, `c${chapter}-dialogo-${lang}-${width}`);
    }
    await openDecision(page, baseURL!, lang);
    await page.locator(hook("beacon")).click();
    await page.waitForTimeout(400);
    for (let i = 0; i < 4 && await page.locator(hook("crew-next")).isVisible(); i++) await page.locator(hook("crew-next")).click();
    await shot(page, `c1-decidir-${lang}-${width}`);
  });
}
