/** Partida guardada en `colonia.progress.*` (Ajustes la borra con «Reset progress»). */
import { GameStateSchema } from "../../../contracts/src/index";
import { ColoniaSchema, recuperarColonia } from "./colonia";
import { CAPITULOS } from "./historia";
import { irisAntesDeTormenta, type Juego } from "./flujo";
import { MEMORIA_TRIPULACION_INICIAL, type MemoriaTripulacion } from "./tripulacion";
import { avisoCultivo, esMisionCultivo } from "./motor";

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
    const capitulo = CAPITULOS[j.capitulo];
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
    if (j.confirmacion !== undefined) {
      const hace = capitulo.escenas[j.escena]!.respuestas.find(r => r.id === j.confirmacion)?.hace;
      if (j.fase !== "escena" || hace?.tipo !== "cultivo" || !avisoCultivo(partida.data, hace.accion)) return null;
    }
    const fase = j.fase === "terminado" && capitulo.capitulo === 2 && partida.data.resultado === "exito" ? "resultado" : j.fase;
    const estado = esMisionCultivo(capitulo.mision) ? partida.data : irisAntesDeTormenta(partida.data, capitulo.mision, capitulo.capitulo);
    return { ...j, fase, tripulacion: memoriaValida(j.tripulacion), partida: estado, ...(datos && { colonia: datos }) };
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
  try { almacen.removeItem(CLAVE_PARTIDA); } catch { /* Nada que hacer. */ }
}
