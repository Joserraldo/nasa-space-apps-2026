/** Partida guardada en `colonia.progress.*` (Ajustes la borra con «Reset progress»). */
import { CLAVE_BROTE } from "../scenes/llegada/recorrido";
import { GameStateSchema } from "../../../contracts/src/index";
import { ColoniaSchema, recuperarColonia } from "./colonia";
import { borrarColonia } from "./guardado-colonia";
import { borrarRecorrido } from "./guardado-recorrido";
import { CAPITULOS, capituloEn } from "./historia";
import { avisoDeHecho, irisAntesDeTormenta, type Juego } from "./flujo";
import { esHechoSala, MAXIMO_PENDIENTES } from "./hechos-sala";
import { esMisionCultivo } from "./motor";
import { esMisionPolvo } from "./polvo-c4";
import { esMisionFinal } from "./final-familias";
import { esMisionSilencio } from "./silencio-c5";
import { MEMORIA_TRIPULACION_INICIAL, type MemoriaTripulacion } from "./tripulacion";

export const CLAVE_PARTIDA = "colonia.progress.partida";

export function guardar(almacen: Pick<Storage, "setItem">, juego: Juego): void {
  // La intro no se guarda: al volver se ve desde el principio.
  if (juego.fase === "intro") return;
  try { almacen.setItem(CLAVE_PARTIDA, JSON.stringify(juego)); } catch { /* Sin espacio o bloqueado: se sigue jugando. */ }
}

/** La partida guardada, o null si no hay o no sirve. */
export function cargar(almacen: Pick<Storage, "getItem">): Juego | null {
  try {
    const j = JSON.parse(almacen.getItem(CLAVE_PARTIDA) ?? "null") as Juego | null;
    if (!j || j.version !== 1 || !["tarjeta", "escena", "resultado", "terminado"].includes(j.fase)) return null;
    const capitulo = capituloEn(j.capitulo);
    if (!capitulo || !Number.isInteger(j.escena) || !capitulo.escenas[j.escena]) return null;
    if (![null, "refugio", "escudo"].includes(j.plan) || !Number.isInteger(j.intento)) return null;
    if (j.semilla !== undefined && typeof j.semilla !== "string") return null;
    const partida = GameStateSchema.safeParse(j.partida);
    if (!partida.success) return null;
    const colonia = ColoniaSchema.optional().safeParse(j.colonia);
    if (!colonia.success) return null;
    const datos = colonia.data ?? (capitulo.capitulo === 2
      ? recuperarColonia(partida.data, j.escena > capitulo.escenas.findIndex(e => e.id === "c2-iris"))
      : undefined);
    if (esMisionCultivo(capitulo.mision) && !datos?.cultivo) return null;
    if (esMisionPolvo(capitulo.mision) && !datos?.polvo) return null;
    if (esMisionSilencio(capitulo.mision) && !datos?.silencio) return null;
    if (esMisionFinal(capitulo.mision) && !datos?.final) return null;
    if (j.viaje !== undefined && !(typeof j.viaje === "object" && j.viaje !== null && [null, "refugio", "escudo"].includes(j.viaje.plan) && [null, "refugio", "escudo"].includes(j.viaje.aplicado))) return null;
    if (j.reservas !== undefined && ![j.reservas?.energia, j.reservas?.soporte_vital].every(n => typeof n === "number" && n >= 0 && n <= 100)) return null;
    if (j.confirmacion !== undefined) {
      const hace = capitulo.escenas[j.escena]!.respuestas.find(r => r.id === j.confirmacion)?.hace;
      if (j.fase !== "escena" || !hace || !avisoDeHecho(partida.data, hace, datos?.silencio)) return null;
    }
    // Una partida que terminó cuando había menos capítulos sigue con el siguiente.
    const fase = j.fase === "terminado" && j.capitulo < CAPITULOS.length - 1 && partida.data.resultado === "exito" ? "resultado" : j.fase;
    const estado = esMisionCultivo(capitulo.mision) ? partida.data : irisAntesDeTormenta(partida.data, capitulo.mision, capitulo.capitulo);
    // Avisos de sala pendientes: lo que no se entienda se descarta, sin perder la partida.
    const hechos = Array.isArray(j.hechos) ? j.hechos.filter(esHechoSala).slice(0, MAXIMO_PENDIENTES) : [];
    delete j.hechos;
    return { ...j, ...(hechos.length && { hechos }), fase, tripulacion: memoriaValida(j.tripulacion), partida: estado, ...(datos && { colonia: datos }) };
  } catch {
    return null;
  }
}

/** Memoria de la tripulación de un guardado: si falta o no tiene la forma esperada (partidas viejas), vacía. */
export function memoriaValida(m: unknown): MemoriaTripulacion {
  const t = m as Partial<MemoriaTripulacion> | null | undefined;
  const ok = t && typeof t === "object" && Array.isArray(t.dichas) && t.dichas.every((d) => typeof d === "string")
    && Array.isArray(t.decisiones) && t.decisiones.every((d) => d && typeof (d as { tipo?: unknown }).tipo === "string")
    && typeof t.vecesFallaIris === "number" && (t.ultimaMs === null || typeof t.ultimaMs === "number");
  return ok ? (t as MemoriaTripulacion) : MEMORIA_TRIPULACION_INICIAL;
}

export function borrar(almacen: Pick<Storage, "removeItem">): void {
  try { almacen.removeItem(CLAVE_PARTIDA); almacen.removeItem(CLAVE_BROTE); } catch { /* Nada que hacer. */ }
  borrarColonia(almacen); borrarRecorrido(almacen);
}
