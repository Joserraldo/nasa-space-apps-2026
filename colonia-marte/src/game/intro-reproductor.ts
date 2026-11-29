import { SequencePlayer, type CameraFrame } from "../camera/player";
import { momento, type EscenarioId, type Intro, type MomentoIntro } from "./intro";

interface EscenasIntro {
  estaListo(id: EscenarioId): boolean;
  preparar(id: EscenarioId): Promise<void>;
}

export async function iniciarIntro(intro: Intro, escenas: EscenasIntro, mostrar: () => void): Promise<void> {
  const [primera, ...resto] = new Set(intro.tomas.map((toma) => toma.escenario));
  if (!escenas.estaListo(primera!)) await escenas.preparar(primera!);
  mostrar();
  // Si una precarga falla, se reintenta y se notifica al pedir esa toma.
  for (const id of resto) void escenas.preparar(id).catch(() => {});
}

type Avance = { esperando: EscenarioId } | { cuadro: CameraFrame; ahora: MomentoIntro };

/** Solo confirma el tiempo de una toma cuando la escena puede mostrarse. */
export function crearReproductorIntro(intro: Intro, estaListo: EscenasIntro["estaListo"], sinMovimiento: boolean) {
  const player = new SequencePlayer(intro.secuencia);
  let destino: number | null = null;

  function avanzar(dt: number): Avance {
    const siguiente = destino ?? player.elapsed + dt;
    const ahora = momento(intro, siguiente);
    if (!estaListo(ahora.toma.escenario)) {
      destino = ahora.toma.inicio;
      return { esperando: ahora.toma.escenario };
    }

    const cuadro = player.seek(siguiente, sinMovimiento);
    destino = null;
    // No oscurecer la toma actual para una transición que todavía no puede empezar.
    if (cuadro.opacity > 0) {
      const proxima = momento(intro, ahora.toma.inicio + ahora.toma.plano.duration).toma;
      if (!estaListo(proxima.escenario)) {
        const transicion = ahora.toma.plano.transition;
        cuadro.opacity = transicion.type === "fade" ? Math.max(0, 1 - cuadro.localTime / transicion.duration) : 0;
      }
    }
    return { ahora, cuadro };
  }

  return { avanzar, saltar: () => { destino = intro.decisionEn; } };
}
