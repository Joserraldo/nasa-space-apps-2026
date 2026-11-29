import { z } from "zod";
import { BaseAiLevelSchema, EquipmentSchema, EquipmentStatusSchema } from "../../../contracts/src/index";
import { ETAPAS_CULTIVO, MISION_JEZERO, type GameState } from "./motor";

const DecisionIris = z.enum(["revisar", "reparar"]);
const Tormenta = z.enum(["refugio_y_apagar_invernadero", "subir_escudo", "aguantar"]);

export const ColoniaSchema = z.object({
  sitio: z.string().refine(id => MISION_JEZERO.sitiosCandidatos.some(s => s.id === id)).nullable(),
  modulos: z.array(EquipmentSchema),
  ampliaciones: z.array(EquipmentSchema).optional(),
  decisionIris: DecisionIris.nullable(),
  tormenta: Tormenta.nullable(),
  irisC2: z.object({ nivel: BaseAiLevelSchema, equipo: EquipmentStatusSchema.nullable() }).nullable(),
  cultivo: z.object({
    bandeja: z.enum(ETAPAS_CULTIVO),
    siguiente: z.enum(["vacia", "brote"]),
    cosechas: z.number().int().nonnegative(),
  }).optional(),
  /** C3: la luz que eligió para la lechuga (el motor de cultivo no la guarda). */
  luz: z.enum(["intensa", "suave"]).optional(),
  /** C4: lo que decidió en la tormenta de polvo (polvo-c4.ts). */
  polvo: z.object({
    estantes: z.enum(["uno", "ambos"]).nullable(),
    medidor: z.boolean(),
    ruta: z.enum(["atajo", "balizas"]).nullable(),
    garaje: z.boolean(),
    refugio: z.boolean(),
  }).optional(),
  /** C5: lo que hizo en el silencio con la Tierra (silencio-c5.ts). */
  silencio: z.object({
    enviado: z.boolean(), plan: z.boolean(), traje: z.boolean(), volo: z.boolean(),
    equipo: z.enum(["cargar", "baterias"]).nullable(),
    ruta: z.enum(["cerca", "lejos"]).nullable(),
    hielo: z.boolean(), vuelta: z.boolean(), muestra: z.boolean(), tanque: z.boolean(), radio: z.boolean(), iris: z.boolean(),
  }).optional(),
  /** Final: lo que hizo en «Llegan las familias» (final-familias.ts). */
  final: z.object({
    recorrido: z.boolean(), cosecha: z.boolean(), mesa: z.boolean(),
    luces: z.enum(["baterias", "lamparas"]).nullable(),
    aplazo: z.enum(["energia", "soporte_vital"]).nullable(),
    aplazos: z.number().int().nonnegative(),
    autorizado: z.boolean(), puerta: z.boolean(), completo: z.boolean(),
  }).optional(),
});

export type Colonia = z.infer<typeof ColoniaSchema>;

export function coloniaVacia(): Colonia {
  return { sitio: null, modulos: [], decisionIris: null, tormenta: null, irisC2: null };
}

export function estadoIris(partida: GameState): NonNullable<Colonia["irisC2"]> {
  return { nivel: partida.iaBase, equipo: partida.equipos.ia_base ?? null };
}

export function recuperarColonia(partida: GameState, pasoIrisCompletado: boolean): Colonia {
  const llegada = partida.causas.find(c => c.descripcionKey === "causa.aterrizaje" && c.tick === 0 && c.recurso === "energia");
  const sitio = llegada && MISION_JEZERO.sitiosCandidatos.find(s => s.aterrizaje.inmediato.energia === llegada.delta);
  const modulos = new Map<number, Colonia["modulos"][number]>();
  let decisionIris: Colonia["decisionIris"] = pasoIrisCompletado ? "revisar" : null;
  let tormenta: Colonia["tormenta"] = null;
  for (const { accion, tick } of partida.causas) {
    if (accion?.tipo === "colocar_modulo") modulos.set(tick, accion.modulo);
    if (accion?.tipo === "reparar" && accion.equipo === "ia_base") decisionIris = "reparar";
    if (accion?.tipo === "refugiarse") tormenta = "refugio_y_apagar_invernadero";
    if (accion?.tipo === "subir_escudo") tormenta = "subir_escudo";
    if (accion?.tipo === "esperar") tormenta = "aguantar";
  }
  return { sitio: sitio?.id ?? null, modulos: [...modulos.values()], decisionIris, tormenta, irisC2: estadoIris(partida) };
}
