import type { Intro, LineaIntro } from "./intro";
import type { Voz } from "../audio/voz";

const PANELES = new Map([
  ["espacio", "intro-01"],
  ["puente", "intro-02"],
  ["iris", "intro-03"],
  ["tripulacion", "intro-04"],
  ["mapa", "intro-05"],
  ["alarma", "intro-06"],
  ["decision", "intro-07"],
]);

interface Cue {
  panel: string;
  segundo: number;
  toma: Intro["tomas"][number];
  linea?: LineaIntro;
}

export function crearSecuenciaIlustrada(intro: Intro): Cue[] {
  return intro.tomas.flatMap(toma => {
    const panel = PANELES.get(toma.id);
    if (!panel) throw new Error(`intro: falta ilustración para ${toma.id}`);
    return [
      { panel, toma, segundo: toma.inicio },
      ...toma.lineas.map(linea => ({ panel, toma, segundo: toma.inicio + linea.en, linea })),
    ];
  });
}

export function siguienteLinea(secuencia: readonly Cue[], indice: number): number {
  const siguiente = secuencia.findIndex((cue, i) => i > indice && cue.linea);
  return siguiente < 0 ? indice : siguiente;
}

export function crearAvanceIntro(voz: Pick<Voz, "decir" | "callar">) {
  let turno = 0;
  let espera: ReturnType<typeof setTimeout> | undefined;
  function detener() {
    turno++;
    clearTimeout(espera);
    voz.callar();
  }
  return {
    detener,
    leer(texto: string, quien: LineaIntro["hablante"] | null, avanzar?: () => void) {
      detener();
      const actual = turno;
      const alTerminar = () => {
        if (actual === turno && avanzar) espera = setTimeout(avanzar, 800);
      };
      if (!voz.decir(texto, quien, alTerminar) && avanzar) {
        clearTimeout(espera);
        const palabras = texto.trim().split(/\s+/u).length;
        espera = setTimeout(avanzar, Math.max(1800, palabras * 240 + 800));
      }
    },
  };
}
