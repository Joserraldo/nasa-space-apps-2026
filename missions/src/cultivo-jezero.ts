import type { Mision } from "./jezero.js";

export type MisionCultivo = Pick<Mision, "sitio" | "objetivo" | "dificultad" | "pasos"> & {
  id: "jezero-cultivo";
};

export const MISION_CULTIVO: MisionCultivo = {
  id: "jezero-cultivo",
  sitio: "marte_jezero",
  objetivo: "explorar",
  dificultad: "facil",
  pasos: ["mapa", "agua", "siembra", "riego", "luz", "cosecha", "despensa"].map((meta, i) =>
    ({ n: i + 1, tituloKey: `c3.objetivo.${meta}`, meta })),
};

export function esMisionCultivo(mision: Mision | MisionCultivo): mision is MisionCultivo {
  return mision.id === MISION_CULTIVO.id;
}
