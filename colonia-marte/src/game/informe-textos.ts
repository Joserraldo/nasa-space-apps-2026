/** Informe de textos entre inglés y español y claves sin uso en el código fuente. */

export type Diccionario = Record<string, string>;

export interface InformeTextos {
  faltanEnEs: string[];
  faltanEnEn: string[];
  iguales: string[];
  sinUso: string[];
}

/** Prefijos de plantilla de una clave: "a.b.c" da ["a.", "a.b."]. */
function prefijos(clave: string): string[] {
  const partes = clave.split(".");
  return partes.slice(0, -1).map((_, i) => partes.slice(0, i + 1).join(".") + ".");
}

/** Una clave se usa si aparece tal cual o si el código la arma como plantilla con su prefijo. */
function seUsa(clave: string, codigo: string): boolean {
  return codigo.includes(clave) || prefijos(clave).some((p) => codigo.includes(p + "${"));
}

export function informeTextos(en: Diccionario, es: Diccionario, codigoFuente: string): InformeTextos {
  const clavesEn = Object.keys(en);
  const clavesEs = Object.keys(es);
  const todas = [...new Set([...clavesEn, ...clavesEs])].sort();
  const tiene = (d: Diccionario, k: string) => Object.hasOwn(d, k);
  return {
    faltanEnEs: clavesEn.filter((k) => !tiene(es, k)).sort(),
    faltanEnEn: clavesEs.filter((k) => !tiene(en, k)).sort(),
    iguales: todas.filter((k) => tiene(en, k) && tiene(es, k) && en[k] === es[k]),
    sinUso: todas.filter((k) => !seUsa(k, codigoFuente)),
  };
}
