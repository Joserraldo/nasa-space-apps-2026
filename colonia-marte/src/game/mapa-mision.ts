/**
 * Mission map routes (UI v2 map, mapa-sw). Each chapter is a route of places over its map; each place
 * groups mission steps. C2 grouping chosen by María Paula on 2026-11-29 (six places); C1 and C3 follow
 * the same rule and await review. Coordinates are in the mockup's 1280x720 frame. Words between
 * *asterisks* are printed in mustard, as in the mockup.
 */
import type { Idioma } from "./i18n";

export type IconoLugar = "orbita" | "sitio" | "aterrizar" | "habitat" | "refugio" | "antena" | "nave"
  | "tripulacion" | "agua" | "semilla" | "brote" | "cosecha";
export type LadoEtiqueta = "above" | "below" | "left" | "right";
export type EstadoLugar = "done" | "now" | "next";

interface TextoLugar { nombre: string; titulo: string; texto: string }

interface Lugar {
  id: string;
  icono: IconoLugar;
  x: number;
  y: number;
  /** Index of the path vertex this place sits on or after (to draw the mustard part of the route). */
  tramo: number;
  lado: LadoEtiqueta;
  /** Mission step numbers (`paso.n`) this place covers; empty for a place passed on the way (landing). */
  pasos: number[];
  /** Picture key: the UI shows `/ui/v2/<key>.webp` (no paths or digits in the HUD state). */
  imagen: string;
  texto: Record<Idioma, TextoLugar>;
}
type DatosLugar = Omit<Lugar, "x" | "y" | "tramo" | "lado">;

/** The mockup's route (mapa-sw): an open path that spirals into the crater and ends at its center. */
export const CAMINO: [number, number][] = [
  [500, 262], [580, 262], [660, 180], [740, 180], [820, 260], [820, 400],
  [820, 460], [760, 520], [690, 520], [610, 440], [610, 360],
];

type Posicion = [x: number, y: number, vertice: number, lado?: LadoEtiqueta];
/** The mockup's five places. */
const RUTA5: Posicion[] = [[500, 262, 0], [660, 180, 2], [820, 400, 5], [690, 520, 8], [610, 360, 10]];
/**
 * Six places on the same path: habitat moves to the previous vertex and the shelter sits on the inner
 * diagonal, so every pair of nodes stays apart on a phone (44 px targets); the last two names go sideways.
 */
const RUTA6: Posicion[] = [
  [500, 262, 0], [660, 180, 2], [820, 400, 5], [760, 520, 7], [650, 480, 8, "left"], [610, 360, 10, "right"],
];

function ruta(posiciones: Posicion[], lugares: DatosLugar[]): Lugar[] {
  return lugares.map((lugar, i) => {
    const [x, y, tramo, lado] = posiciones[i]!;
    return { ...lugar, x, y, tramo, lado: lado ?? (y < 230 ? "above" : "below") };
  });
}

const t = (nombre: string, titulo: string, texto: string): TextoLugar => ({ nombre, titulo, texto });
function lugar(id: string, icono: IconoLugar, pasos: number[], imagen: string, es: TextoLugar, en: TextoLugar) {
  return { id, icono, pasos, imagen: `lugar-${imagen}`, texto: { es, en } };
}

const REFUGIO = (pasos: number[]) => lugar("refugio", "refugio", pasos, "habitat",
  t("Refugio", "Resiste la tormenta", "Llega una *tormenta solar*. Todos al refugio y a decidir *juntos*."),
  t("Shelter", "Ride out the storm", "A *solar storm* is coming. Everyone to the shelter to decide *together*."));
const ANTENA = (pasos: number[]) => lugar("antena", "antena", pasos, "antena",
  t("Antena", "Llama a la Tierra", "Enviamos lo que *aprendimos* y esperamos la *respuesta*."),
  t("Antenna", "Call Earth", "We send what we *learned* and wait for the *answer*."));

export const RUTAS: Partial<Record<number, Lugar[]>> = {
  1: ruta(RUTA5, [
    lugar("puente", "nave", [1, 2], "puente",
      t("Puente", "Despierta la nave", "La nave *despierta* y ponemos rumbo a *Marte*."),
      t("Bridge", "Wake up the ship", "The ship *wakes up* and we set course for *Mars*.")),
    lugar("tripulacion", "tripulacion", [3], "nave",
      t("Tripulación", "Un lugar para todos", "Elegimos dónde *duerme* y *trabaja* la tripulación."),
      t("Crew", "A place for everyone", "We choose where the crew *sleeps* and *works*.")),
    lugar("modulos", "habitat", [4], "habitat",
      t("Módulos", "Arma los módulos", "Dos *módulos* nuevos para el viaje."),
      t("Modules", "Build the modules", "Two new *modules* for the trip.")),
    REFUGIO([5, 6]),
    ANTENA([7, 8]),
  ]),
  2: ruta(RUTA6, [
    lugar("orbita", "orbita", [1, 2], "orbita",
      t("Órbita", "Llega a Marte", "La nave viajó *meses* desde la Tierra. Ahora gira alrededor del *planeta rojo*."),
      t("Orbit", "Reach Mars", "The ship traveled for *months* from Earth. Now it circles the *red planet*.")),
    lugar("sitio", "sitio", [3], "sitio",
      t("Elegir sitio", "Elige dónde bajar", "Buscamos un suelo *plano* y cerca del *delta*."),
      t("Pick a site", "Choose where to land", "We look for *flat* ground close to the *delta*.")),
    lugar("aterrizar", "aterrizar", [], "aterrizar",
      t("Aterrizar", "Aterriza en el cráter", "La nave baja despacio y levanta *polvo* rojo."),
      t("Land", "Land in the crater", "The ship comes down slowly and lifts red *dust*.")),
    lugar("habitat", "habitat", [4], "habitat",
      t("Hábitat", "Arma tu casa", "La casa se *infla* como un globo y nos protege."),
      t("Habitat", "Build your home", "The home *inflates* like a balloon and keeps us safe.")),
    REFUGIO([5, 6]),
    ANTENA([7, 8]),
  ]),
  3: ruta(RUTA5, [
    lugar("colonia", "habitat", [1], "habitat",
      t("Colonia", "Revisa la colonia", "Miramos que todo esté *listo* para sembrar."),
      t("Colony", "Check the colony", "We check that everything is *ready* to plant.")),
    lugar("agua", "agua", [2], "delta",
      t("Agua", "Consigue agua", "Sacamos *agua* del hielo para las plantas."),
      t("Water", "Get water", "We get *water* from ice for the plants.")),
    lugar("siembra", "semilla", [3], "invernadero",
      t("Siembra", "Siembra lechuga", "Las primeras *semillas* en el invernadero."),
      t("Sowing", "Plant lettuce", "The first *seeds* in the greenhouse.")),
    lugar("brotes", "brote", [4, 5], "brotes",
      t("Brotes", "Cuida los brotes", "Con *agua* y *luz* los brotes crecen."),
      t("Sprouts", "Care for the sprouts", "With *water* and *light* the sprouts grow.")),
    lugar("cosecha", "cosecha", [6, 7], "invernadero",
      t("Cosecha", "La primera cosecha", "¡Lechuga de *Marte* para todos!"),
      t("Harvest", "The first harvest", "*Mars* lettuce for everyone!")),
  ]),
};

/** Mission card line on the map, with *mustard* words (C1 and C3 pending review by the story owner). */
const RESUMEN: Partial<Record<number, Record<Idioma, string>>> = {
  1: { es: "Prepara la *nave* para el viaje a *Marte*.", en: "Get the *ship* ready for the trip to *Mars*." },
  2: { es: "Conoce el *cráter* donde vivirá la *colonia*.", en: "Meet the *crater* where the *colony* will live." },
  3: { es: "Siembra la primera *lechuga* de *Marte*.", en: "Grow the first *lettuce* on *Mars*." },
};

export function resumenDeMision(capitulo: number, idioma: Idioma): string | undefined {
  return RESUMEN[capitulo]?.[idioma];
}

/**
 * State of one place. A completed mission marks every place done. A place with no steps of its own
 * (landing) is done once the next place has started, and is never the current place.
 */
export function estadoLugar(pasos: number[], siguiente: number[] | undefined, pasoActual: number, cumplida: boolean) {
  if (cumplida) return "done" satisfies EstadoLugar;
  if (pasos.length === 0) return (siguiente?.[0] ?? Infinity) <= pasoActual ? "done" : "next";
  if (pasos.every(n => n < pasoActual)) return "done";
  return pasos.includes(pasoActual) ? "now" : "next";
}

/** Places of the chapter with their state, given the current step number and whether the mission is complete. */
export function lugaresDeMision(capitulo: number, idioma: Idioma, pasoActual: number, cumplida = false) {
  const lugares = RUTAS[capitulo] ?? [];
  return lugares.map((lugar, i) => {
    const estado: EstadoLugar = estadoLugar(lugar.pasos, lugares[i + 1]?.pasos, pasoActual, cumplida);
    const { id, icono, x, y, tramo, lado, imagen, pasos } = lugar;
    return { id, icono, x, y, tramo, lado, imagen, pasos, estado, ...lugar.texto[idioma] };
  });
}
