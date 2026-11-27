import type { GameState, Resource } from "@solar-shield/contracts";
import type { MisionCultivo } from "@solar-shield/missions";
import { aplicarEfecto } from "./acciones.js";
import { crearPartida } from "./escenario.js";

export const ETAPAS_CULTIVO = ["vacia", "semilla", "brote", "creciendo", "madura", "cosechada"] as const;
type EtapaCultivo = typeof ETAPAS_CULTIVO[number];

export interface Cultivo {
  bandeja: EtapaCultivo;
  siguiente: "vacia" | "brote";
  cosechas: number;
}

export function cultivoVacio(): Cultivo {
  return { bandeja: "vacia", siguiente: "vacia", cosechas: 0 };
}

export function partidaDeCultivo(mision: MisionCultivo, semilla: string): GameState {
  const partida = crearPartida(semilla, {
    sitio: mision.sitio, dificultad: mision.dificultad, iaInicial: "pistas", averiaInicial: "ia_base",
  });
  return {
    ...partida,
    objetivo: mision.objetivo,
    recursos: { energia: 42, soporte_vital: 36, blindaje: 55 },
    equipos: { ...partida.equipos, ia_base: "ok" },
    tripulacion: partida.tripulacion.map(m => m.id === "matematico" ? { ...m, disponible: true } : m),
  };
}

interface Regla {
  costo: Partial<Record<Resource, number>>;
  desde: readonly EtapaCultivo[];
  etapa?: EtapaCultivo;
}

const REGLAS = {
  conectar: { costo: { energia: -8, soporte_vital: 12 }, desde: ["vacia"] },
  reciclar: { costo: { energia: -5, soporte_vital: 12 }, desde: ["vacia"] },
  sembrar: { costo: {}, desde: ["vacia"], etapa: "semilla" },
  regar: { costo: { soporte_vital: -8 }, desde: ["semilla"], etapa: "brote" },
  intensa: { costo: { energia: -14 }, desde: ["brote"], etapa: "madura" },
  suave: { costo: { energia: -7 }, desde: ["brote"], etapa: "creciendo" },
  mantenimiento: { costo: { soporte_vital: -6 }, desde: ["creciendo"], etapa: "madura" },
  "regar-otra-vez": { costo: { soporte_vital: -8 }, desde: ["madura"] },
  "otro-ciclo": { costo: { energia: -7 }, desde: ["madura"] },
  cosechar: { costo: { soporte_vital: 16 }, desde: ["madura"], etapa: "cosechada" },
  guardar: { costo: {}, desde: ["cosechada"] },
} as const satisfies Record<string, Regla>;

export type AccionCultivo = keyof typeof REGLAS;

export function esAccionCultivo(accion: string): accion is AccionCultivo {
  return Object.hasOwn(REGLAS, accion);
}

export function avisoCultivo(partida: GameState, accion: AccionCultivo): Resource | undefined {
  const costo: Regla["costo"] = REGLAS[accion].costo;
  return (["energia", "soporte_vital"] as const).find(r => partida.recursos[r] + (costo[r] ?? 0) <= 0);
}

export function actuarCultivo(partida: GameState, cultivo: Cultivo, accion: AccionCultivo): { partida: GameState; cultivo: Cultivo } | null {
  const regla: Regla = REGLAS[accion];
  if (partida.resultado !== "en_curso" || !regla.desde.includes(cultivo.bandeja)) return null;
  const agota = avisoCultivo(partida, accion);
  const gastaTurno = Object.values(regla.costo).some(delta => delta < 0);
  const estado = gastaTurno ? { ...partida, tick: partida.tick + 1 } : partida;
  const conCosto = aplicarEfecto(estado, { inmediato: regla.costo, retrasado: {} }, `causa.cultivo.${accion}`, accion);
  const guardada = accion === "guardar";
  return {
    partida: { ...conCosto, resultado: agota ? "fallo" : guardada ? "exito" : "en_curso" },
    cultivo: guardada ? { ...cultivo, siguiente: "brote", cosechas: cultivo.cosechas + 1 }
      : { ...cultivo, bandeja: agota ? cultivo.bandeja : regla.etapa ?? cultivo.bandeja },
  };
}
