/** Steps of the first chapter, apart from the drawing so they can be tested. The ship is open from the moment she holds her sprout. */
export type PasoNave = "despertar" | "atrapar" | "libre" | "cierre";
export type AccionNave = "seguir" | "atrapa" | "cuenta";
const PASOS: Record<PasoNave, Partial<Record<AccionNave, PasoNave>>> = {
  despertar: { seguir: "atrapar" },
  atrapar: { atrapa: "libre" },
  libre: { cuenta: "cierre" },
  cierre: {},
};
export const avanzarNave = (paso: PasoNave, accion: AccionNave): PasoNave => PASOS[paso][accion] ?? paso;
/** She can always move, except while the last page is on the table. */
export const vuelaEn = (paso: PasoNave): boolean => paso !== "cierre";
