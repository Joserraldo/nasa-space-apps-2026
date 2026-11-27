import type { Intro, LineaIntro } from "./intro";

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
