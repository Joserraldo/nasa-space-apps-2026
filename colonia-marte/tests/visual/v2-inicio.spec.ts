/** Evidence captures of the UI v2 start screens (title, chapters, explorer profile) in the live game. */
import { expect, test, type Page } from "@playwright/test";

test.use({ headless: true });
test.setTimeout(120_000);
const OUT = "docs/capturas/ui-v2";
const hook = (name: string) => `[data-ui="${name}"]`;
const SIZES = [[1280, 720], [812, 375]] as const;

type Lang = "en" | "es";
interface Seed { lang: Lang; save: boolean; profiles: { name: string; color: string; best: number }[] }

/**
 * The capture server ignores src/scenes/** (tools/vite.capturas.config.ts), so after other agents edit those files
 * it can serve a stale module that lacks an export the game now imports. Patch that one export in the browser only
 * when it is missing; with a fresh server this is a pass-through.
 */
async function tolerateStaleScenes(page: Page) {
  await page.route("**/src/scenes/exterior-pilot.ts*", async route => {
    const response = await route.fetch();
    const body = await response.text();
    const fixed = /export (?:function|\{[^}]*)\s*buildColonyExclusions/.test(body) ? body : `${body}
export { buildColonyExclusions };
`;
    await route.fulfill({ response, body: fixed });
  });
}

async function shot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/${name}.png` });
}

/** Seeds localStorage (a game saved at the start of chapter 2, explorers) and opens /play on the title. */
async function openTitle(page: Page, baseURL: string, seed: Seed) {
  await page.goto(`${baseURL}/docs/diseno-ui/guia/index.html`);
  await page.evaluate(async seed => {
    localStorage.clear();
    const src = (file: string) => `/src/${file}`;
    const flow = await import(src("game/flujo.ts")) as typeof import("../../src/game/flujo");
    const { guardar, CLAVE_PARTIDA } = await import(src("game/guardado.ts")) as typeof import("../../src/game/guardado");
    const profiles = await import(src("ui/state/profiles.ts")) as typeof import("../../src/ui/state/profiles");
    const { DEFAULT_SETTINGS, saveSettings } = await import(src("ui/state/settings.ts")) as typeof import("../../src/ui/state/settings");
    const settings = { ...DEFAULT_SETTINGS, language: seed.lang, music: 0, sound: 0, voice: 0, readAloud: false } as const;
    saveSettings(localStorage, settings);
    if (seed.save) {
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
      guardar(localStorage, flow.continuar(win(start)!, settings));
    }
    // The first explorer adopts the guest save, the others start empty; the first one stays active at the end.
    const created = seed.profiles.map(p => profiles.createProfile(
      localStorage, CLAVE_PARTIDA, p.name, p.color as import("../../src/ui/state/profiles").ProfileColor,
    ));
    seed.profiles.forEach((p, i) => {
      const made = created[i];
      if (made?.ok) profiles.recordBest(localStorage, made.profile.id, p.best);
    });
    const first = created[0];
    if (first?.ok) profiles.selectProfile(localStorage, first.profile.id);
  }, seed);
  await tolerateStaleScenes(page);
  await page.goto(`${baseURL}/play`);
  await expect(page.locator(".ui-inicio--title")).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
}

const SOFIA = { name: "Sofía", color: "amber", best: 1 };
const CREW = [SOFIA, { name: "Mateo", color: "cyan", best: 3 }, { name: "Luz", color: "rust", best: 0 }];

for (const [width, height] of SIZES) {
  for (const lang of ["es", "en"] as const) {
    if (lang === "en" && width !== 1280) continue;
    test.describe(`start screens ${lang} ${width}x${height}`, () => {
      test.beforeEach(async ({ page }) => { await page.setViewportSize({ width, height }); });

      test("title with a save and an explorer", async ({ page, baseURL }) => {
        await openTitle(page, baseURL!, { lang, save: true, profiles: [SOFIA] });
        await shot(page, `titulo-${lang}-${width}`);
      });

      test("chapters: chapter 2 in progress, then a locked one", async ({ page, baseURL }) => {
        await openTitle(page, baseURL!, { lang, save: true, profiles: [SOFIA] });
        await page.locator(hook("menu-chapters")).click();
        await expect(page.locator(".ui-inicio--chapters")).toBeVisible();
        await shot(page, `capitulos-${lang}-${width}`);
        await page.keyboard.press("ArrowRight");
        await page.keyboard.press("ArrowRight");
        await expect(page.locator(`${hook("chapter-poster")}[aria-current="true"]`)).toHaveAttribute("data-chapter", "4");
        await expect(page.locator(hook("chapters-play"))).toBeHidden();
        await shot(page, `capitulos-bloqueado-${lang}-${width}`);
      });

      test("profile: choose and create", async ({ page, baseURL }) => {
        await openTitle(page, baseURL!, { lang, save: true, profiles: CREW });
        await page.locator(hook("profile-chip")).click();
        await expect(page.locator(hook("profile-badge"))).toHaveCount(3);
        await shot(page, `perfil-elegir-${lang}-${width}`);
        await page.locator(hook("profile-new")).click();
        await page.locator(hook("profile-name")).fill("Nico");
        await shot(page, `perfil-crear-${lang}-${width}`);
        await page.locator(hook("profile-name")).fill("Luz");
        await page.locator(hook("profile-create")).click();
        await expect(page.locator(".ui-create__error")).toBeVisible();
        await shot(page, `perfil-error-${lang}-${width}`);
      });
    });
  }
}

test.describe("start screens behavior", () => {
  test.beforeEach(async ({ page }) => { await page.setViewportSize({ width: 1280, height: 720 }); });

  test("first run: no explorer, no save", async ({ page, baseURL }) => {
    await openTitle(page, baseURL!, { lang: "es", save: false, profiles: [] });
    await expect(page.locator(hook("menu-play"))).toBeVisible();
    await shot(page, "titulo-nuevo-es-1280");
    await page.locator(hook("profile-chip")).click();
    await expect(page.locator(hook("profile-name"))).toBeFocused();
    await shot(page, "perfil-crear-vacio-es-1280");
  });

  test("a created explorer returns to the title with their credential, keeping the old save", async ({ page, baseURL }) => {
    await openTitle(page, baseURL!, { lang: "es", save: true, profiles: [] });
    await page.locator(hook("profile-chip")).click();
    await page.locator(hook("profile-name")).fill("Nico!!");
    await page.locator(hook("profile-create")).click();
    await expect(page.locator(hook("profile-chip"))).toHaveAttribute("aria-label", /Nico/);
    await expect(page.locator(hook("menu-continue"))).toBeVisible();
  });

  test("locked chapters cannot be played; the chapter in progress resumes the save", async ({ page, baseURL }) => {
    await openTitle(page, baseURL!, { lang: "es", save: true, profiles: [SOFIA] });
    await page.locator(hook("menu-chapters")).click();
    await page.locator(`${hook("chapter-poster")}[data-chapter="3"]`).click();
    await expect(page.locator(hook("chapters-play"))).toBeHidden();
    await page.locator(`${hook("chapter-poster")}[data-chapter="2"]`).click();
    await page.locator(hook("chapters-play")).click();
    await expect(page.locator(hook("mission")).or(page.locator(".juego__panel--tarjeta"))).toBeVisible({ timeout: 60_000 });
    await expect(page.locator(".juego__titulo")).toContainText("Jezero");
  });
});
