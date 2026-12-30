/**
 * Abre el juego publicado, entra a la nave y a la llegada, y falla si hay errores o archivos que faltan.
 * No usa datos de nadie: cada prueba empieza en un navegador vacío.
 */
import { expect, test, type Page } from "@playwright/test";

/** Junta lo que sale mal mientras se juega. */
function vigilar(page: Page): string[] {
  const fallas: string[] = [];
  page.on("pageerror", (e) => fallas.push(`error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") fallas.push(`consola: ${m.text()}`); });
  page.on("response", (r) => { if (r.status() >= 400) fallas.push(`${r.status()} ${r.url()}`); });
  page.on("requestfailed", (r) => {
    // Lo que el navegador corta solo (un sonido que ya no hace falta) no es un archivo que falta.
    if (r.failure()?.errorText !== "net::ERR_ABORTED") fallas.push(`no llegó: ${r.url()}`);
  });
  return fallas;
}

/** Una partida al comienzo del capítulo de la llegada, sin nada personal. */
const PARTIDA_LLEGADA = async (page: Page) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("sembrada")) return;
    sessionStorage.setItem("sembrada", "1");
    localStorage.setItem("colonia.progress.partida", JSON.stringify((window as unknown as { partida: unknown }).partida));
  });
};

/** La primera vez el juego pregunta el idioma. */
async function abrir(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "English" }).click();
}

test("se entra a la nave", async ({ page }) => {
  const fallas = vigilar(page);
  await abrir(page);
  await page.locator('[data-ui="menu-play"]').click();
  // Iris saluda cuando la nave ya está dibujada.
  await expect(page.locator(".llegada__dice")).toBeVisible({ timeout: 120_000 });
  await page.waitForTimeout(3000);
  expect(fallas).toEqual([]);
});

test("se entra a la llegada", async ({ page }) => {
  const fallas = vigilar(page);
  await page.addInitScript({ path: "tests/publicado/partida-llegada.js" });
  await PARTIDA_LLEGADA(page);
  await abrir(page);
  await page.locator('[data-ui="menu-continue"]').click();
  await expect(page.locator(".llegada--lista")).toBeVisible({ timeout: 120_000 });
  await page.waitForTimeout(3000);
  expect(fallas).toEqual([]);
});
