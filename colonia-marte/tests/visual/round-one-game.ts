import { expect, type Page } from "@playwright/test";
import type { Juego } from "../../src/game/flujo";

export const hook = (name: string) => `[data-ui="${name}"]`;
export type RoundLanguage = "en" | "es";
export type RoundChapter = 1 | 2;

export async function openGame(page: Page, baseURL: string, lang: RoundLanguage, chapter: RoundChapter, dose?: "event" | "high") {
  await page.goto(`${baseURL}/docs/diseno-ui/guia/index.html`);
  const scene = await page.evaluate(async ({ lang, chapter, dose }) => {
    const src = (file: string) => `/src/${file}`;
    const flow = await import(src("game/flujo.ts")) as typeof import("../../src/game/flujo");
    const { guardar } = await import(src("game/guardado.ts")) as typeof import("../../src/game/guardado");
    const { DEFAULT_SETTINGS, saveSettings } = await import(src("ui/state/settings.ts")) as typeof import("../../src/ui/state/settings");
    const settings = { ...DEFAULT_SETTINGS, language: lang, music: 0, sound: 0, voice: 0, readAloud: false } as const;
    let game = flow.empezarCapitulo(flow.decidirEnIntro(flow.nuevoJuego(settings), "refugio"));
    if (chapter === 2) {
      function win(current: Juego): Juego | null {
        if (current.fase !== "escena") return current.partida.resultado === "exito" ? current : null;
        for (const { id } of flow.escenaActual(current).respuestas) {
          const next = flow.responder(current, id);
          if (!next.rechazada) {
            const found = win(next.juego);
            if (found) return found;
          }
        }
        return null;
      }
      const completed = win(game);
      if (!completed) throw new Error("Could not reach Chapter 2 with the current story");
      game = flow.responder(flow.empezarCapitulo(flow.continuar(completed, settings)), "ok").juego;
    }
    if (dose) {
      const mission = flow.vistaDe(game).mision;
      if (!("tickTormenta" in mission)) throw new Error("The dose fixture needs a solar storm mission");
      game = { ...game, partida: {
        ...game.partida,
        tick: dose === "event" ? mission.tickTormenta : game.partida.tick,
        tripulacion: game.partida.tripulacion.map(person => ({
          ...person, dosisMSv: dose === "high" ? mission.limiteDosisMSv ?? 0 : 0,
        })),
      } };
    }
    saveSettings(localStorage, settings);
    guardar(localStorage, game);
    return flow.escenaActual(game).id;
  }, { lang, chapter, dose });
  await page.goto(`${baseURL}/play`);
  await page.locator(hook("menu-continue")).click();
  await expect(page.locator(hook("mission")), `C${chapter} ${lang} ${scene} should finish loading`).toBeVisible({ timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  return scene;
}
