/** Informe de textos entre inglés y español y claves sin uso en el código fuente. */

export type Diccionario = Record<string, string>;

export interface InformeTextos {
  faltanEnEs: string[];
  faltanEnEn: string[];
  iguales: string[];
  sinUso: string[];
}

export function informeTextos(en: Diccionario, es: Diccionario, codigoFuente: string): InformeTextos {
  const clavesEn = Object.keys(en);
  const clavesEs = Object.keys(es);
  const todas = [...new Set([...clavesEn, ...clavesEs])].sort();
  // Una sola pasada por el código: las palabras enteras y los comienzos de las claves armadas con plantillas.
  const escritas = new Set(codigoFuente.match(/[\w.-]+/g));
  const comienzos = [...new Set([...codigoFuente.matchAll(/([\w-]+\.[\w.-]*)\$\{/g)].map((m) => m[1]!))];
  const seUsa = (k: string) => escritas.has(k) || comienzos.some((c) => k.startsWith(c));
  const tiene = (d: Diccionario, k: string) => Object.hasOwn(d, k);
  return {
    faltanEnEs: clavesEn.filter((k) => !tiene(es, k)).sort(),
    faltanEnEn: clavesEs.filter((k) => !tiene(en, k)).sort(),
    iguales: todas.filter((k) => tiene(en, k) && tiene(es, k) && en[k] === es[k]),
    sinUso: todas.filter((k) => !seUsa(k)),
  };
}
