import type { SucesoRefugio } from "../scenes/colonia/refugio/escena";
import { MUESTRAS_CASA as casa } from "./casa";
import { MUESTRAS_ENTRADA as entrada } from "./entrada";
import type { Muestras } from "./muestras";

// Un golpe por aviso. Puede soltar la llave antes de llenar la bolsa.
const sonidos: Record<Exclude<SucesoRefugio, "paso">, [string, number, number]> = {
  // Grabación, volumen y ritmo [D].
  toma: [entrada.toma, 0.4, 1],
  engancha: [entrada.traba, 0.5, 1],
  abre: [casa.gira, 0.36, 1.15],
  llena: [casa.llena, 0.4, 1],
  sienta: [casa.cruje, 0.26, 0.9],
  levanta: [casa.cruje, 0.23, 1.12],
  descuelga: [entrada.toma, 0.34, 1.12],
  cuelga: [entrada.deja, 0.38, 1.1],
  sacaComida: [casa.cruje, 0.32, 1.3],
  guardaComida: [casa.cruje, 0.24, 1.08],
  sacaJuego: [entrada.toma, 0.32, 0.92],
  guardaJuego: [entrada.deja, 0.36, 0.96],
  cajon: [entrada.abre, 0.29, 1.25],
  cierra: [entrada.tope, 0.32, 1.15],
  abreRetrete: [entrada.suelta, 0.3, 1.2],
  cierraRetrete: [entrada.traba, 0.32, 1.2],
  traba: [entrada.traba, 0.6, 0.9],
  destraba: [entrada.suelta, 0.5, 0.95],
};

export const archivosRefugio: readonly string[] = [
  ...new Set([...entrada.pasos, ...Object.values(sonidos).map(([archivo]) => archivo)]),
];

export function crearSonidoRefugio(m: Muestras) {
  let paso = 0;
  return (aviso: SucesoRefugio): void => {
    if (aviso === "paso") {
      m.una(entrada.pasos[paso++ % entrada.pasos.length]!, { volumen: 0.4 });
      return;
    }
    const [archivo, volumen, ritmo] = sonidos[aviso];
    m.una(archivo, { volumen, ritmo });
  };
}
