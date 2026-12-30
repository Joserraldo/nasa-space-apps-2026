/**
 * Textos del juego en dos idiomas. Inglés es la base y el respaldo; el español se elige en Ajustes.
 * Portado de `ui/src/i18n.ts`, sin React.
 */
import agentesEn from "../../../agents/i18n/en.json";
import agentesEs from "../../../agents/i18n/es.json";
import datosEn from "../../../data/i18n/en.json";
import datosEs from "../../../data/i18n/es.json";
import disenoEn from "../../../design/i18n/en.json";
import disenoEs from "../../../design/i18n/es.json";
import juegoEn from "../../data/story/i18n/en.json";
import juegoEs from "../../data/story/i18n/es.json";
import c4En from "../../data/story/i18n/c4-en.json";
import c4Es from "../../data/story/i18n/c4-es.json";
import c5En from "../../data/story/i18n/c5-en.json";
import finalEn from "../../data/story/i18n/final-en.json";
import finalEs from "../../data/story/i18n/final-es.json";
import c5Es from "../../data/story/i18n/c5-es.json";
import extraLunaEn from "../../data/story/i18n/extra-luna-sur-en.json";
import extraLunaEs from "../../data/story/i18n/extra-luna-sur-es.json";
import extraVisibleEn from "../../data/story/i18n/extra-luna-visible-en.json";
import extraVisibleEs from "../../data/story/i18n/extra-luna-visible-es.json";
import extraOutpostEn from "../../data/story/i18n/extra-outpost-en.json";
import extraOutpostEs from "../../data/story/i18n/extra-outpost-es.json";
import avisosColoniaEn from "../../data/story/i18n/avisos-colonia-en.json";
import avisosColoniaEs from "../../data/story/i18n/avisos-colonia-es.json";
import variedadEn from "../../data/story/i18n/variedad-en.json";
import variedadEs from "../../data/story/i18n/variedad-es.json";
import { TEXTOS_JEZERO, TEXTOS_LUNA_POLO_SUR, TEXTOS_LUNA_VISIBLE, TEXTOS_OUTPOST_SORPRESA, TEXTOS_VIAJE_MARTE } from "../../../missions/src/textos";
import { getUiStrings } from "../ui/i18n";
import { SALAS_EXTRA_I18N } from "./salas-i18n";

export type Idioma = "en" | "es";
export type Vars = Record<string, string | number>;

const DICCIONARIOS: Record<Idioma, Record<string, string>> = {
  en: { ...agentesEn, ...datosEn, ...disenoEn, ...TEXTOS_JEZERO.en, ...TEXTOS_VIAJE_MARTE.en, ...TEXTOS_LUNA_POLO_SUR.en, ...TEXTOS_LUNA_VISIBLE.en, ...TEXTOS_OUTPOST_SORPRESA.en, ...SALAS_EXTRA_I18N.en, ...juegoEn, ...variedadEn, ...avisosColoniaEn, ...c4En, ...c5En, ...finalEn, ...extraLunaEn, ...extraVisibleEn, ...extraOutpostEn },
  es: { ...agentesEs, ...datosEs, ...disenoEs, ...TEXTOS_JEZERO.es, ...TEXTOS_VIAJE_MARTE.es, ...TEXTOS_LUNA_POLO_SUR.es, ...TEXTOS_LUNA_VISIBLE.es, ...TEXTOS_OUTPOST_SORPRESA.es, ...SALAS_EXTRA_I18N.es, ...juegoEs, ...variedadEs, ...avisosColoniaEs, ...c4Es, ...c5Es, ...finalEs, ...extraLunaEs, ...extraVisibleEs, ...extraOutpostEs },
};

export function existe(clave: string, idioma: Idioma = "en"): boolean {
  return Object.hasOwn(DICCIONARIOS[idioma], clave);
}

/**
 * Traduce una clave; si falta en el idioma pedido usa el inglés, y si tampoco está devuelve la clave.
 * Una variable cuyo nombre termina en `Key` es otra clave que también se traduce (convención de agents/).
 */
export function traducir(idioma: Idioma, clave: string, vars?: Vars): string {
  const texto = DICCIONARIOS[idioma][clave] ?? DICCIONARIOS.en[clave];
  if (texto === undefined) return clave;
  if (!vars) return texto;
  return Object.entries(vars).reduce((salida, [nombre, valor]) => {
    const puesto = nombre.endsWith("Key") && typeof valor === "string" ? traducir(idioma, valor) : String(valor);
    return salida.split(`{${nombre}}`).join(puesto);
  }, texto);
}

/**
 * Los textos fijos de los componentes (contrato de B1, docs/ui-i18n-contrato.md): el catálogo de la
 * vista y, encima, los `componente.*` del juego.
 */
export function textosDeComponentes(idioma: Idioma): Record<string, string> {
  const propios = Object.keys(juegoEn).filter((k) => k.startsWith("componente.")).map((k) => [k, traducir(idioma, k)]);
  return { ...getUiStrings(idioma), ...Object.fromEntries(propios) };
}

/** Idioma elegido en Ajustes; cualquier otro valor es inglés. */
export function idiomaDe(ajustes: object): Idioma {
  return (ajustes as { language?: unknown }).language === "es" ? "es" : "en";
}
