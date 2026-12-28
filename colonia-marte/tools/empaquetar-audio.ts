/**
 * Junta los efectos de cada área de `<dist>/audio/efectos/<área>/` en `<dist>/audio/efectos/<área>.pak` y borra los sueltos,
 * para que lo publicado no lleve decenas de archivos de efectos. Lo llama `vite.config.ts` al terminar `npm run build`.
 * El formato y el cargador del juego están en `src/audio/paquetes.ts`.
 */
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { codificarPaquete } from "../src/audio/paquetes";

/** Empaqueta cada carpeta de efectos y devuelve las áreas hechas. Sin carpeta de efectos, no hace nada. */
export function empaquetarEfectos(dist: string): string[] {
  const raiz = join(dist, "audio", "efectos");
  if (!existsSync(raiz)) return [];
  const hechas: string[] = [];
  for (const area of readdirSync(raiz).sort()) {
    const carpeta = join(raiz, area);
    if (!statSync(carpeta).isDirectory()) continue;
    const archivos = readdirSync(carpeta).filter((n) => !n.startsWith(".") && statSync(join(carpeta, n)).isFile()).sort()
      .map((nombre) => ({ nombre, datos: new Uint8Array(readFileSync(join(carpeta, nombre))) }));
    if (archivos.length === 0) continue;
    writeFileSync(join(raiz, `${area}.pak`), codificarPaquete(archivos));
    rmSync(carpeta, { recursive: true });
    hechas.push(area);
  }
  return hechas;
}
