import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
const partidas = JSON.parse(readFileSync(new URL("../fixtures/campana-primera-persona.json", import.meta.url), "utf8"));
const CLAVE_PARTIDA = "colonia.progress.partida";
const SETTINGS_KEY = "colonia.settings.v1";
const ajustes = { music: 0, voice: 0, sound: 0, language: "es" } as const;

const baliza = (page: Page) => page.locator("[data-ui=beacon]");
const turno = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).partida.tick, CLAVE_PARTIDA);

async function abrir(page: Page, juego: unknown) {
  await page.addInitScript(({ estado, clave, settings, config }) => {
    if (!localStorage.getItem(clave)) localStorage.setItem(clave, JSON.stringify(estado));
    localStorage.setItem(settings, JSON.stringify(config));
  }, { estado: juego, clave: CLAVE_PARTIDA, settings: SETTINGS_KEY, config: ajustes });
  await page.goto("/play?explorar=1&lang=es&diagnostico=1");
  await page.locator("[data-ui=menu-continue]").click();
  await expect(baliza(page)).toHaveAttribute("aria-label", /^Acércate:/, { timeout: 60_000 });
}

async function avanzarFisicamente(page: Page, patron: RegExp, lateral?: "a" | "d") {
  await page.keyboard.down("w");
  if (lateral) await page.keyboard.down(lateral);
  try { await expect(baliza(page)).toHaveAttribute("aria-label", patron, { timeout: 18_000 }); }
  finally { await page.keyboard.up("w"); if (lateral) await page.keyboard.up(lateral); }
}

test.describe("Campaña en primera persona", () => {
  test.use({ reducedMotion: "reduce" });
  test.setTimeout(100_000);

  test("C1: encuentra evidencia en el refugio antes de poder responderle a Iris", async ({ page }) => {
    await abrir(page, partidas.refugio);
    const antes = await turno(page);
    await page.keyboard.press("e");
    await expect(page.locator("[data-hablante=iris]")).toHaveCount(0);
    await avanzarFisicamente(page, /^Inspeccionar:/);
    await page.keyboard.press("e");
    await expect(page.getByRole("button", { name: /Los suministros cubren la pared/ })).toBeVisible();
    expect(await turno(page)).toBe(antes);
    await page.keyboard.press("e");
    await expect(page.locator("[data-hablante=iris]")).toBeVisible();
    await expect(page.locator(".ui-crew-dialogue__sentence").filter({ hasText: /lejos del agua/ })).toBeVisible();
    await page.getByRole("button", { name: /el agua frena los rayos/i }).click();
    await expect.poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).corrigioIris, CLAVE_PARTIDA)).toBe(true);
  });

  test("C2: camina por Jezero antes de activar el lanzamiento", async ({ page }) => {
    await abrir(page, partidas.jezero);
    const antes = await turno(page);
    await avanzarFisicamente(page, /^Toca para hablar:/);
    expect(await turno(page)).toBe(antes);
    await page.keyboard.press("e");
    await expect(page.locator(".ui-crew-dialogue").getByText(/Suelta el satélite/)).toBeVisible();
  });

  test("C3: llega a la bandeja en primera persona sin consumir reservas", async ({ page }) => {
    await abrir(page, partidas.riego);
    const antes = await turno(page);
    await avanzarFisicamente(page, /^Toca para hablar:/);
    expect(await turno(page)).toBe(antes);
    await page.keyboard.press("e");
    await expect(page.locator(".ui-crew-dialogue").getByText(/Las hojitas también tienen sed/)).toBeVisible();
    await page.getByRole("button", { name: /Riega la bandeja/i }).click();
    await expect.poll(() => turno(page)).toBe(antes + 1);
  });
});

test("NW15: guarda y cruza a la sala común por el acceso", async ({ page }) => {
  test.setTimeout(150_000);
  await abrir(page, partidas.rumbo);
  const inicial = await turno(page);
  await avanzarFisicamente(page, /^Toca para hablar:/);
  await page.keyboard.press("e");
  await page.locator(".ui-crew-dialogue [data-ui=crew-reply]").click();
  await expect(page.locator("[data-modo=traslado]")).toBeVisible();
  await expect(baliza(page)).toHaveAttribute("aria-label", /Sala común/i);
  // Recargar durante el traslado no permite saltarse la puerta.
  await page.reload();
  await page.locator("[data-ui=menu-continue]").click();
  await expect(page.locator("[data-modo=traslado]")).toBeVisible({ timeout: 50_000 });
  await page.keyboard.press("e");
  await expect(page.locator("[data-modo=traslado]")).toBeVisible();
  // Rodea la consola central por estribor. Con la cámara mirando al sur, A desplaza al este.
  async function andar(tecla: string, eje: "X" | "Z", hasta: number) {
    await page.keyboard.down(tecla);
    try {
      await expect.poll(() => page.locator("[data-modo=traslado]").evaluate((node, atributo) =>
        Number((node as HTMLElement).dataset[`recorrido${atributo}`]), eje), { timeout: 20_000 }).toBeGreaterThan(hasta);
    } finally { await page.keyboard.up(tecla); }
  }
  await andar("a", "X", 8.45);
  await andar("w", "Z", 7.19);
  await page.keyboard.down("d");
  try { await expect(baliza(page)).toHaveAttribute("aria-label", /^Cruzar:.*Sala común/i, { timeout: 16_000 }); }
  finally { await page.keyboard.up("d"); }
  await page.keyboard.press("e");
  await expect(page.locator("[data-modo=traslado]")).toHaveCount(0);
  await expect(baliza(page)).toHaveAttribute("aria-label", /mesa/i, { timeout: 40_000 });
  expect(await turno(page)).toBe(inicial);
});
