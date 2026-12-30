/**
 * Cuándo empieza a sonar cada efecto, y recorte del silencio de antes.
 *
 *   node tools/inicio-sonidos.mjs             mide y reescribe data/inicio-sonidos.json
 *   node tools/inicio-sonidos.mjs --recortar  además recorta los que tardan más de LIMITE_MS
 *
 * Necesita ffmpeg. «Empieza» = primer tramo de 5 ms que llega a 20 dB bajo el pico del archivo.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const EFECTOS = join(RAIZ, "public", "audio", "efectos");
export const TABLA = join(RAIZ, "data", "inicio-sonidos.json");
export const LIMITE_MS = 30;
/** Se deja este poco antes del golpe para que no haga clic. */
const MARGEN_MS = 5;
/** Crecen de a poco a propósito. Los lazos («-lazo») tampoco se tocan: se repiten enteros. */
export const CRECEN = ["jezero/rafaga", "jezero/respiracion"];

export const nombres = () => readdirSync(EFECTOS).flatMap((area) =>
  readdirSync(join(EFECTOS, area)).filter((f) => f.endsWith(".m4a")).map((f) => `${area}/${f.slice(0, -4)}`)).sort();
export const esGolpe = (nombre) => !nombre.endsWith("-lazo") && !CRECEN.includes(nombre);
export const rutaDe = (nombre) => join(EFECTOS, `${nombre}.m4a`);
export const huella = (nombre) => createHash("sha256").update(readFileSync(rutaDe(nombre))).digest("hex").slice(0, 16);

export function inicioMs(nombre) {
  const HZ = 48000, TRAMO = HZ / 200;
  const crudo = execFileSync("ffmpeg", ["-v", "error", "-i", rutaDe(nombre), "-ac", "1", "-ar", String(HZ), "-f", "s16le", "-"], { maxBuffer: 1 << 26 });
  const tramos = [];
  for (let i = 0; i < crudo.length / 2; i += TRAMO) {
    let max = 0;
    for (let j = i; j < Math.min(i + TRAMO, crudo.length / 2); j++) max = Math.max(max, Math.abs(crudo.readInt16LE(j * 2)));
    tramos.push(max);
  }
  const umbral = Math.max(...tramos) / 10;
  return tramos.findIndex((v) => v >= umbral) * 5;
}

function recortar(nombre, desdeMs) {
  const ruta = rutaDe(nombre), nueva = `${ruta}.tmp.m4a`;
  const [hz, bits] = execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=sample_rate,bit_rate", "-of", "csv=p=0", ruta]).toString().trim().split(",");
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", ruta, "-af", `atrim=start=${desdeMs / 1000},asetpts=PTS-STARTPTS,afade=t=in:d=${MARGEN_MS / 1000}`,
    "-ac", "1", "-ar", hz, "-c:a", "aac", "-b:a", bits, "-movflags", "+faststart", "-map_metadata", "-1", nueva]);
  renameSync(nueva, ruta);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  if (process.argv.includes("--recortar")) {
    for (const nombre of nombres().filter(esGolpe)) {
      const antes = inicioMs(nombre);
      if (antes <= LIMITE_MS) continue;
      recortar(nombre, antes - MARGEN_MS);
      console.log(`${nombre}: ${antes} ms -> ${inicioMs(nombre)} ms`);
    }
  }
  const tabla = Object.fromEntries(nombres().filter(esGolpe).map((n) => [n, { huella: huella(n), ms: inicioMs(n) }]));
  writeFileSync(TABLA, `${JSON.stringify(tabla, null, 1)}\n`);
}
