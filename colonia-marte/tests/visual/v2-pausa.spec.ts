/** Evidence captures for the UI v2 pause, settings and exit confirm in the live game (not part of the gate). */
import { expect, test, type Page } from "@playwright/test";
import { openGame } from "./round-one-game";

test.use({ headless: true });
const OUT = "docs/capturas/ui-v2";
const hook = (name: string) => `[data-ui="${name}"]`;

async function shot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}.png` });
}

for (const [lang, width, height] of [["es", 1280, 720], ["es", 812, 375], ["en", 1280, 720]] as const) {
  test(`pause, settings and exit ${lang} ${width}x${height}`, async ({ page, baseURL }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width, height });
    await openGame(page, baseURL!, lang, 2);
    // The child has seen three real-data facts of this mission (same module instance as the running game).
    await page.evaluate(async () => {
      const url = performance.getEntriesByType("resource").map(entry => entry.name).find(name => name.includes("/game/datos-aprendidos"));
      const facts = await import(url ?? "/src/game/datos-aprendidos.ts") as typeof import("../../src/game/datos-aprendidos");
      for (const dato of facts.datosDeCapitulo(2, "es").slice(0, 3)) facts.registrarDato(2, dato.id);
    });
    // Resume repaints the scene, so the next pause shows the updated recap.
    await page.locator(hook("pause-button")).click();
    await page.locator('[data-pause-action="resume"]').click();
    await expect(page.locator(".ui-v2-sheet--pause")).toBeHidden();
    await page.locator(hook("pause-button")).click();
    await expect(page.locator(".ui-v2-sheet--pause")).toBeVisible();
    await expect(page.locator(".ui-v2-recap__learned")).toBeVisible();
    await shot(page, `pausa-${lang}-${width}`);

    // Settings: the real SettingsState is bound to the controls and persisted.
    await page.locator('[data-pause-action="settings"]').click();
    await expect(page.locator(".ui-v2-sheet--settings")).toBeVisible();
    await shot(page, `ajustes-sonido-${lang}-${width}`);
    await page.getByRole("tab").nth(1).click();
    const big = page.locator('.ui-v2-sheet--settings [data-row="bigText"] [role="switch"]');
    await big.click();
    await expect(big).toHaveAttribute("aria-checked", "true");
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("colonia.settings.v1")!).bigText)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.classList.contains("ui-big-text"))).toBe(true);
    await shot(page, `ajustes-${lang}-${width}`);
    const calm = page.locator('.ui-v2-sheet--settings [data-row="reducedMotion"] [role="switch"]');
    await calm.click();
    expect(await page.evaluate(() => document.documentElement.classList.contains("ui-reduced-motion"))).toBe(true);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("colonia.settings.v1")!).reducedMotion)).toBe(true);
    await calm.click();
    expect(await page.evaluate(() => document.documentElement.classList.contains("ui-reduced-motion"))).toBe(false);
    await page.getByRole("tab").nth(2).click();
    await shot(page, `ajustes-controles-${lang}-${width}`);
    await page.getByRole("tab").nth(3).click();
    await shot(page, `ajustes-idioma-${lang}-${width}`);
    await page.locator(".ui-v2-settings__done").click();
    await expect(page.locator(".ui-v2-sheet--settings")).toBeHidden();

    // Map: opens the real mission map (the HUD map) over the pause.
    await page.locator('[data-pause-action="map"]').click();
    await expect(page.locator(hook("map-dialog"))).toBeVisible();
    await shot(page, `pausa-mapa-${lang}-${width}`);
    await page.keyboard.press("Escape");
    await expect(page.locator(hook("map-dialog"))).toBeHidden();

    // Exit: confirm first; "Keep playing" resumes, "Exit" goes to the main menu.
    await page.locator('[data-pause-action="menu"]').click();
    await expect(page.locator(".ui-v2-sheet--exit")).toBeVisible();
    await shot(page, `salir-${lang}-${width}`);
    await page.locator('[data-exit-action="exit"]').click();
    await expect(page.locator(hook("menu-continue"))).toBeVisible({ timeout: 30_000 });
  });
}
