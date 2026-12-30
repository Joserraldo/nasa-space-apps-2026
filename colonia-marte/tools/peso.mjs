/**
 * Cuánto baja un teléfono: la primera carga y cada escena, con los diez archivos más pesados.
 *
 *   npm run build && npx vite preview --port 4190 &
 *   node tools/peso.mjs http://127.0.0.1:4190          # escribe docs/colonia-real/PESO.md
 *   node tools/peso.mjs http://127.0.0.1:4190 --anotar # además guarda la primera carga como referencia
 *
 * Sale con error si la primera carga creció más de 10 % respecto de la anotada en data/peso-primera-carga.json.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const base = process.argv[2] ?? "http://127.0.0.1:4190";
const referencia = new URL("../data/peso-primera-carga.json", import.meta.url);
const partida = readFileSync(new URL("../tests/publicado/partida-llegada.js", import.meta.url), "utf8");
const MB = (b) => (b / 1e6).toFixed(2);

const navegador = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });

/** Juega los pasos en un navegador vacío y devuelve lo que bajó en cada uno. */
async function medir(pasos, preparar) {
  const contexto = await navegador.newContext({ viewport: { width: 812, height: 375 }, hasTouch: true, serviceWorkers: "block" });
  const pagina = await contexto.newPage();
  await preparar?.(pagina);
  let actual = new Map(), pendientes = [];
  pagina.on("requestfinished", (pedido) => pendientes.push((async () => {
    const { responseBodySize } = await pedido.sizes();
    const ruta = new URL(pedido.url()).pathname;
    if (responseBodySize > 0) actual.set(ruta, responseBodySize);
  })()));
  const salida = [];
  for (const [nombre, paso] of pasos) {
    actual = new Map(); pendientes = [];
    await paso(pagina);
    await pagina.waitForLoadState("networkidle");
    await pagina.waitForTimeout(3000);
    await Promise.all(pendientes);
    salida.push([nombre, actual]);
  }
  await contexto.close();
  return salida;
}

const abrir = ["Primera carga (hasta el menú)", async (p) => {
  await p.goto(base);
  await p.getByRole("button", { name: "English" }).click();
  await p.locator('[data-ui^="menu-"]').first().waitFor({ timeout: 120_000 });
}];
const entrar = (menu, lista) => async (p) => {
  await p.locator(`[data-ui="${menu}"]`).click();
  await p.locator(lista).waitFor({ timeout: 180_000 });
};

const nave = await medir([abrir, ["Nave", entrar("menu-play", ".llegada__dice")]]);
const llegada = await medir([abrir, ["Llegada", entrar("menu-continue", ".llegada--lista")]], async (p) => {
  await p.addInitScript(partida);
  await p.addInitScript(() => localStorage.setItem("colonia.progress.partida", JSON.stringify(window.partida)));
});
await navegador.close();

const escenas = [...nave, llegada[1]];
const suma = (m) => [...m.values()].reduce((s, x) => s + x, 0);
const tabla = escenas.map(([n, m]) => `| ${n} | ${MB(suma(m))} | ${m.size} |`).join("\n");
const detalle = escenas.map(([n, m]) => `## ${n}: los diez más pesados\n\n| Archivo | MB |\n|---|---|\n`
  + [...m].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([r, b]) => `| \`${r}\` | ${MB(b)} |`).join("\n")).join("\n\n");
writeFileSync(new URL("../docs/colonia-real/PESO.md", import.meta.url), `# Cuánto baja un teléfono

Lo escribe \`node tools/peso.mjs\`; no se edita a mano. Medido en un navegador con pantalla de teléfono, sin nada guardado.
Cada escena cuenta solo lo que baja además de la primera carga.

| Parte | MB | Archivos |
|---|---|---|
${tabla}

${detalle}
`);
console.log(tabla);

const primera = suma(nave[0][1]);
if (process.argv.includes("--anotar") || !existsSync(referencia)) writeFileSync(referencia, `${JSON.stringify({ bytes: primera }, null, 2)}\n`);
const { bytes } = JSON.parse(readFileSync(referencia, "utf8"));
if (primera > bytes * 1.1) {
  console.error(`La primera carga creció de ${MB(bytes)} a ${MB(primera)} MB (más de 10 %).`);
  process.exit(1);
}
