/**
 * Mission map data for the HUD (decision with María Paula, 2026-12-02): the map opens on the current mission and
 * lets the player switch to the other missions. Past missions show every place done, the current one its real
 * progress, and later missions stay locked until their chapter starts.
 */
import type { GameMapDetails, GameMapMission, GameMapStepState } from "../ui/organisms/game-map";
import { CAPITULOS } from "./historia";
import { traducir, type Idioma } from "./i18n";
import { CAMINO, lugaresDeMision, resumenDeMision, RUTAS } from "./mapa-mision";
import { SALAS } from "./salas";

interface Progreso {
  /** Current chapter (0 during the intro counts as the first mission). */
  capitulo: number;
  /** Current step number (`paso.n`). */
  pasoActual: number;
  /** The current mission has been won. */
  cumplida: boolean;
}

function estadoPaso(n: number, pasoActual: number, cumplida: boolean): GameMapStepState {
  if (cumplida || n < pasoActual) return "done";
  return n === pasoActual ? "now" : "next";
}

/** One mission of the map: its card texts, place name, patch and places with the state for this progress. */
export function misionDelMapa(numero: number, progreso: Progreso, idioma: Idioma, parche?: string): GameMapMission {
  const t = (clave: string) => traducir(idioma, clave);
  const actual = Math.max(1, progreso.capitulo);
  const capitulo = CAPITULOS.find(c => c.capitulo === numero);
  const cumplida = numero < actual || (numero === actual && progreso.cumplida);
  // A later mission has not started: every place is pending (step 0).
  const paso = numero === actual ? progreso.pasoActual : numero < actual ? Number.POSITIVE_INFINITY : 0;
  const primeraSala = capitulo?.escenas[0]?.sala;
  return {
    number: numero,
    title: t(`juego.capitulo.c${numero}`),
    summary: resumenDeMision(numero, idioma) ?? t(`juego.capitulo.c${numero}.inicio`),
    area: primeraSala ? t(SALAS[primeraSala].area) : "",
    hasPatch: Boolean(parche),
    locked: numero > actual,
    places: lugaresDeMision(numero, idioma, paso, cumplida).map(lugar => ({
      id: lugar.id,
      icon: lugar.icono,
      x: lugar.x,
      y: lugar.y,
      segment: lugar.tramo,
      labelSide: lugar.lado,
      picture: lugar.imagen,
      state: lugar.estado,
      name: lugar.nombre,
      title: lugar.titulo,
      text: lugar.texto,
      steps: (capitulo?.mision.pasos ?? [])
        .filter(p => lugar.pasos.includes(p.n))
        .map(p => ({ title: t(p.tituloKey), state: estadoPaso(p.n, paso, cumplida) })),
    })),
  };
}

/** Every mission that has a route on the map, with the current one selected. */
export function mapaDeMisiones(
  progreso: Progreso,
  idioma: Idioma,
  parches: Partial<Record<number, string>>,
): GameMapDetails {
  const numeros = Object.keys(RUTAS)
    .map(Number)
    .sort((a, b) => a - b);
  return {
    path: CAMINO,
    current: Math.max(1, progreso.capitulo),
    missions: numeros.map(n => misionDelMapa(n, progreso, idioma, parches[n])),
  };
}
