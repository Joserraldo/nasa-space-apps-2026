import { MUESTRAS_CASA as casa } from "./casa";
import { MUESTRAS_ENTRADA as entrada } from "./entrada";
import type { Muestras } from "./muestras";

import type { SucesoVital } from "../scenes/colonia/vital/escena";
const sonidos: Record<Exclude<SucesoVital, "paso">, [string, number, number]> = {
  // Grabación, volumen y ritmo [D]. La llave solo avisa al terminar el giro.
  toma: [entrada.toma, 0.4, 1],
  conecta: [entrada.traba, 0.5, 1.05],
  desconecta: [entrada.suelta, 0.44, 1.05],
  abre: [casa.gira, 0.36, 1.15],
  cierra: [casa.gira, 0.36, 0.95],
};

export const archivosVital: readonly string[] = [
  ...new Set([...entrada.pasos, ...Object.values(sonidos).map(([archivo]) => archivo)]),
];

export function crearSonidoVital(m: Muestras) {
  let paso = 0;
  return (aviso: SucesoVital): void => {
    if (aviso === "paso") {
      m.una(entrada.pasos[paso++ % entrada.pasos.length]!, { volumen: 0.4 });
      return;
    }
    const [archivo, volumen, ritmo] = sonidos[aviso];
    m.una(archivo, { volumen, ritmo });
  };
}
