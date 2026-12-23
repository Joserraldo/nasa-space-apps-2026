/** Steps of the opening, apart from the drawing so they can be tested. */
export type PasoNave = "despertar" | "atrapar" | "brote" | "ventana" | "mirar" | "alarma" | "decidir" | "desenlace";
export type AccionNave = "seguir" | "atrapa" | "llega" | "decide";
const PASOS: Record<PasoNave, Partial<Record<AccionNave, PasoNave>>> = {
  despertar: { seguir: "atrapar" },
  atrapar: { atrapa: "brote" },
  brote: { seguir: "ventana" },
  ventana: { llega: "mirar" },
  mirar: { seguir: "alarma" },
  alarma: { seguir: "decidir" },
  decidir: { decide: "desenlace" },
  desenlace: {},
};
export const avanzarNave = (paso: PasoNave, accion: AccionNave): PasoNave => PASOS[paso][accion] ?? paso;
/** The child flies in these two; in the rest the body drifts by itself. */
export const vuelaEn = (paso: PasoNave): boolean => paso === "atrapar" || paso === "ventana" || paso === "brote";
