/**
 * S1: en el invernadero del capítulo 3, Iris nombra el lugar donde la niña plantó el brote del viaje.
 * El lugar ya lo guarda la llegada (`guardarBrote`, clave `colonia.progress.brote`); aquí solo se elige qué línea dice Iris.
 * Es una función pura: no toca el guion ni el estado de la partida.
 */
import { LUGAR_IDS, type LugarId } from "../scenes/llegada/recorrido";

/** Escenas de Iris del capítulo 3 que se dicen con el lugar (c3.json, paso 3). */
const ESCENAS_CON_LUGAR: ReadonlySet<string> = new Set(["c3-iris-reparada", "c3-iris-estable"]);

/** Clave de texto de cada escena con cada lugar: `c3.iris.reparada.agua`, `c3.iris.estable.luz`, etc. */
export const lineasDeIris = (): string[] =>
  [...ESCENAS_CON_LUGAR].flatMap((id) => LUGAR_IDS.map((lugar) => claveDeLinea(id, lugar)));

const claveDeLinea = (escenaId: string, lugar: LugarId): string => `c3.iris.${escenaId.replace("c3-iris-", "")}.${lugar}`;

/** La línea de la escena: la de siempre si no hay lugar guardado, o la que nombra el lugar. */
export function lineaDeIris(escenaId: string, lineaBase: string, lugar: LugarId | null): string {
  if (!lugar || !ESCENAS_CON_LUGAR.has(escenaId)) return lineaBase;
  return claveDeLinea(escenaId, lugar);
}
