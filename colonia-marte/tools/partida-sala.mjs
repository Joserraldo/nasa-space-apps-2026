// En una página del servidor de desarrollo, crea una partida por el flujo real.
export async function prepararPartida(page, destino) {
  await page.locator('[data-ui="menu-new"], [data-ui="menu-continue"], button:visible').first().waitFor();
  return page.evaluate(async target => {
    const f = await import("/src/game/flujo.ts");
    const { guardar } = await import("/src/game/guardado.ts");
    const { DEFAULT_SETTINGS, saveSettings } = await import("/src/ui/state/settings.ts");
    const settings = { ...DEFAULT_SETTINGS, language:"es", music:0, sound:0, voice:0, readAloud:false };
    saveSettings(localStorage, settings);
    let game = f.empezarCapitulo(f.decidirEnIntro(f.nuevoJuego(settings), "refugio"));
    for (let i = 0; i < 120; i++) {
      if (game.fase === "terminado") break;
      if (game.fase !== "escena") {
        game = f.empezarCapitulo(f.continuar(game, settings));
        continue;
      }
      const scene = f.escenaActual(game);
      if (scene.id === target) {
        guardar(localStorage, game);
        return Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.startsWith("colonia.")));
      }
      game = f.responder(game, scene.respuestas[0].id).juego;
    }
    throw Error(`No se alcanzó ${target} por la ruta refugio`);
  }, destino);
}
