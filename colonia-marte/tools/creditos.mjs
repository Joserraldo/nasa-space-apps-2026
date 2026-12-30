/**
 * El texto de créditos, en inglés y español, a partir de data/procedencia.json.
 *
 *   node tools/creditos.mjs   escribe docs/creditos/CREDITS.en.md y CREDITS.es.md
 *
 * Cada entrada que obliga a dar crédito (CC BY o medios de NASA) lleva `credito`: [{ titulo, autor, licencia?, enlace? }].
 * `titulo` es un texto o { en, es } si no es un nombre propio.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
export const IDIOMAS = ["en", "es"];
const NASA = "NASA";

const TEXTOS = {
  en: {
    titulo: "Credits", obligados: "Made with work by", otros: "Also with thanks to", pendiente: "Still to be confirmed",
    de: "by", cambiado: "changed by us", nasa: "NASA media guidelines; NASA does not endorse this game",
    nota: "These files are in the game, but their author or license is not confirmed yet.",
  },
  es: {
    titulo: "Créditos", obligados: "Hecho con el trabajo de", otros: "También gracias a", pendiente: "Falta confirmar",
    de: "de", cambiado: "modificado por nosotros", nasa: "Guías de medios de NASA; NASA no respalda este juego",
    nota: "Estos archivos están en el juego, pero su autor o licencia todavía no están confirmados.",
  },
};

const esCcBy = (licencia) => /CC[ -]BY/.test(licencia);
const esNasa = (licencia) => /Medios de NASA/.test(licencia);
export const pideCredito = (e) => esCcBy(e.licencia) || esNasa(e.licencia);
const licenciaCorta = (licencia) => (esNasa(licencia) ? NASA : /CC0( 1\.0)?|CC[ -]BY( 4\.0)?/.exec(licencia)?.[0] ?? "");

/** { obligados, otros: [{ titulo, autor, licencia, enlace, modificado }], porConfirmar: [ruta] } */
export function creditos(entradas) {
  const vistos = new Map();
  for (const e of entradas) {
    for (const c of e.credito ?? []) {
      const uno = {
        titulo: c.titulo, autor: c.autor, licencia: licenciaCorta(c.licencia ?? e.licencia),
        enlace: c.enlace ?? e.enlace, modificado: (c.modificado ?? e.modificado) === true,
      };
      const clave = `${JSON.stringify(uno.titulo)}|${uno.autor}`;
      vistos.set(clave, { ...uno, modificado: uno.modificado || Boolean(vistos.get(clave)?.modificado) });
    }
  }
  const todos = [...vistos.values()];
  const obliga = (c) => c.licencia === NASA || esCcBy(c.licencia);
  const porConfirmar = entradas.filter((e) => e.autor === "sin confirmar" || /sin confirmar/.test(e.licencia)).map((e) => e.ruta);
  return { obligados: todos.filter(obliga), otros: todos.filter((c) => !obliga(c)), porConfirmar };
}

export function textoCreditos(entradas, idioma) {
  const t = TEXTOS[idioma], { obligados, otros, porConfirmar } = creditos(entradas);
  const linea = (c) => `- **${c.titulo[idioma] ?? c.titulo}** ${t.de} ${c.autor}`
    + (c.licencia ? ` (${c.licencia === NASA ? t.nasa : c.licencia})` : "")
    + `${c.modificado ? `, ${t.cambiado}` : ""}. <${c.enlace}>`;
  return [
    `# ${t.titulo}`, "", `## ${t.obligados}`, "", ...obligados.map(linea), "", `## ${t.otros}`, "", ...otros.map(linea), "",
    `## ${t.pendiente}`, "", t.nota, "", ...porConfirmar.map((ruta) => `- \`${ruta}\``), "",
  ].join("\n");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { entradas } = JSON.parse(readFileSync(join(RAIZ, "data", "procedencia.json"), "utf8"));
  mkdirSync(join(RAIZ, "docs", "creditos"), { recursive: true });
  for (const idioma of IDIOMAS) writeFileSync(join(RAIZ, "docs", "creditos", `CREDITS.${idioma}.md`), textoCreditos(entradas, idioma));
}
