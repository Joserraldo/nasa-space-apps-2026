/**
 * Real-data facts of the story (UI v2 fact card and chapter result): every scene of data/story that cites a
 * NASA source is one collectible fact. Read-only over the story; what the child has seen lives in the tab session.
 */
import { CAPITULOS, type Escena } from "./historia";
import { traducir, type Idioma } from "./i18n";
import { RUTAS } from "./mapa-mision";

export interface DatoReal {
  id: string;
  capitulo: number;
  /** The scene line that states the fact. */
  titulo: string;
  /** Translated source name, e.g. "NASA Mars Trek". */
  fuente: string;
  /** Picture key of the mission-map place where the fact happens (see `urlLugar`). */
  imagen: string;
  /** 1-based position among the chapter's facts, and how many there are. */
  n: number;
  total: number;
}

const FALLBACK_IMAGEN = "lugar-habitat";

/** Printed place art of the mission map; the key may or may not carry the `lugar-` prefix. */
export function urlLugar(imagen: string): string {
  return `/ui/v2/${imagen.startsWith("lugar-") ? imagen : `lugar-${imagen}`}.webp`;
}

function factsOf(capitulo: number): Escena[] {
  return CAPITULOS.find(c => c.capitulo === capitulo)?.escenas.filter(e => e.fuente) ?? [];
}

export function datosDeCapitulo(capitulo: number, idioma: Idioma): DatoReal[] {
  const lugares = RUTAS[capitulo] ?? [];
  const escenas = factsOf(capitulo);
  return escenas.map((escena, i) => ({
    id: escena.id,
    capitulo,
    titulo: traducir(idioma, escena.linea),
    fuente: traducir(idioma, escena.fuente!),
    imagen: lugares.find(lugar => lugar.pasos.includes(escena.paso))?.imagen ?? FALLBACK_IMAGEN,
    n: i + 1,
    total: escenas.length,
  }));
}

/** The fact of a scene, or null when the scene does not cite a real source. */
export function datoDeEscena(escena: Pick<Escena, "id">, capitulo: number, idioma: Idioma): DatoReal | null {
  return datosDeCapitulo(capitulo, idioma).find(dato => dato.id === escena.id) ?? null;
}

/** Facts seen per chapter live in the tab session: a reload keeps them, a new game clears them. */
export const CLAVE_DATOS = "solar-shield.datos.v1";
const respaldo = new Map<number, string[]>();

function leer(): Record<string, string[]> {
  try { return JSON.parse(sessionStorage.getItem(CLAVE_DATOS) ?? "{}") as Record<string, string[]>; } catch {
    return Object.fromEntries([...respaldo].map(([capitulo, ids]) => [String(capitulo), ids]));
  }
}

export function registrarDato(capitulo: number, id: string): void {
  const todos = leer();
  const ids = new Set(todos[capitulo] ?? []).add(id);
  todos[capitulo] = [...ids];
  respaldo.set(capitulo, todos[capitulo]);
  try { sessionStorage.setItem(CLAVE_DATOS, JSON.stringify(todos)); } catch { /* the in-memory copy remains */ }
}

/** Facts of the chapter the child has already seen, in story order. */
export function datosGanados(capitulo: number, idioma: Idioma): DatoReal[] {
  const vistos = new Set(leer()[capitulo] ?? []);
  return datosDeCapitulo(capitulo, idioma).filter(dato => vistos.has(dato.id));
}

export function olvidarDatos(): void {
  respaldo.clear();
  try { sessionStorage.removeItem(CLAVE_DATOS); } catch { /* nothing stored */ }
}
