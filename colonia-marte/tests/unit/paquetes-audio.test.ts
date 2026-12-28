import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { describe, expect, it } from "vitest";
import { ARCHIVOS } from "../../src/audio/grabados";
import { abrirPaquete, codificarPaquete, crearCargador, paqueteDe, sacar } from "../../src/audio/paquetes";
import { empaquetarEfectos } from "../../tools/empaquetar-audio";

const RAIZ = join(__dirname, "..", "..");
const EFECTOS = join(RAIZ, "public", "audio", "efectos");
const bytes = (...n: number[]) => new Uint8Array(n);
const abuf = (u: Uint8Array): ArrayBuffer => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer;
const todosM4a = (dir: string): string[] => readdirSync(dir).flatMap((n) => statSync(join(dir, n)).isDirectory() ? todosM4a(join(dir, n)).map((x) => join(n, x)) : n.endsWith(".m4a") ? [n] : []);

describe("formato del paquete", () => {
  it("lo que se mete sale igual", () => {
    const p = abrirPaquete(abuf(codificarPaquete([{ nombre: "a.m4a", datos: bytes(1, 2, 3) }, { nombre: "b.m4a", datos: bytes(9) }, { nombre: "ñ é.m4a", datos: bytes(7, 7) }])))!;
    expect(new Uint8Array(sacar(p, "a.m4a")!)).toEqual(bytes(1, 2, 3));
    expect(new Uint8Array(sacar(p, "b.m4a")!)).toEqual(bytes(9));
    expect(new Uint8Array(sacar(p, "ñ é.m4a")!)).toEqual(bytes(7, 7));
    expect(sacar(p, "no-esta.m4a")).toBeNull();
    expect(sacar(p, "__proto__")).toBeNull();
    expect(sacar(p, "constructor")).toBeNull();
  });

  it("un paquete roto o cortado no se abre y no lanza", () => {
    const bueno = codificarPaquete([{ nombre: "a.m4a", datos: bytes(1, 2, 3, 4, 5, 6) }]);
    expect(abrirPaquete(new ArrayBuffer(0))).toBeNull();
    expect(abrirPaquete(abuf(bytes(1, 2)))).toBeNull();
    expect(abrirPaquete(abuf(bytes(255, 255, 255, 255, 1)))).toBeNull();
    expect(abrirPaquete(abuf(new TextEncoder().encode("<html>404</html>")))).toBeNull();
    const cortado = abrirPaquete(abuf(bueno.slice(0, bueno.length - 3)))!;   // el índice es válido pero faltan datos
    expect(sacar(cortado, "a.m4a")).toBeNull();
  });

  it("reconoce qué ruta está en un paquete", () => {
    expect(paqueteDe("/audio/efectos/entrada/puerta.m4a")).toEqual({ paquete: "/audio/efectos/entrada.pak", nombre: "puerta.m4a" });
    expect(paqueteDe("/audio/voz/es/c1.m4a")).toBeNull();
    expect(paqueteDe("/audio/musica/calma.m4a")).toBeNull();
    expect(paqueteDe("/audio/efectos/suelto.m4a")).toBeNull();
  });
});

describe("el cargador del juego", () => {
  const paquete = abuf(codificarPaquete([{ nombre: "uno.m4a", datos: bytes(1) }, { nombre: "dos.m4a", datos: bytes(2, 2) }]));

  it("baja cada paquete una sola vez aunque se pidan varios efectos a la vez", async () => {
    const pedidos: string[] = [];
    const cargar = crearCargador(async (ruta) => { pedidos.push(ruta); if (ruta.endsWith(".pak")) return paquete; throw new Error("suelto"); });
    const [a, b] = await Promise.all([cargar("/audio/efectos/casa/uno.m4a"), cargar("/audio/efectos/casa/dos.m4a")]);
    expect(new Uint8Array(a)).toEqual(bytes(1));
    expect(new Uint8Array(b)).toEqual(bytes(2, 2));
    expect(pedidos).toEqual(["/audio/efectos/casa.pak"]);
  });

  it("las voces y la música se piden sueltas", async () => {
    const pedidos: string[] = [];
    const cargar = crearCargador(async (ruta) => { pedidos.push(ruta); return abuf(bytes(5)); });
    await cargar("/audio/voz/es/x.m4a"); await cargar("/audio/musica/calma.m4a");
    expect(pedidos).toEqual(["/audio/voz/es/x.m4a", "/audio/musica/calma.m4a"]);
  });

  it("si no hay paquete (desarrollo), abre el archivo suelto; y lo intenta una sola vez por paquete", async () => {
    const pedidos: string[] = [];
    const cargar = crearCargador(async (ruta) => { pedidos.push(ruta); if (ruta.endsWith(".pak")) throw new Error("404"); return abuf(bytes(8)); });
    expect(new Uint8Array(await cargar("/audio/efectos/nave/a.m4a"))).toEqual(bytes(8));
    await cargar("/audio/efectos/nave/b.m4a");
    expect(pedidos.filter((p) => p.endsWith(".pak"))).toHaveLength(1);
    expect(pedidos).toContain("/audio/efectos/nave/a.m4a");
  });

  it("si el paquete llega roto o sin ese archivo, abre el suelto", async () => {
    const cargar = crearCargador(async (ruta) => ruta.endsWith(".pak") ? abuf(new TextEncoder().encode("<html>")) : abuf(bytes(4)));
    expect(new Uint8Array(await cargar("/audio/efectos/pasos/a.m4a"))).toEqual(bytes(4));
    const sin = crearCargador(async (ruta) => ruta.endsWith(".pak") ? paquete : abuf(bytes(6)));
    expect(new Uint8Array(await sin("/audio/efectos/pasos/falta.m4a"))).toEqual(bytes(6));
  });

  it("si falla también el suelto, falla (el sonido no suena y el juego sigue)", async () => {
    const cargar = crearCargador(async () => { throw new Error("sin red"); });
    await expect(cargar("/audio/efectos/pasos/a.m4a")).rejects.toThrow();
  });
});

describe("empaquetado de los efectos reales", () => {
  it("cada efecto de public/ sale idéntico del paquete de su área y no queda ninguno suelto", () => {
    const tmp = mkdtempSync(join(tmpdir(), "paquetes-"));
    try {
      cpSync(EFECTOS, join(tmp, "audio", "efectos"), { recursive: true });
      const originales = todosM4a(EFECTOS);
      expect(originales.length).toBeGreaterThan(60);
      const areas = empaquetarEfectos(tmp);
      expect(areas.length).toBeGreaterThanOrEqual(8);
      expect(todosM4a(join(tmp, "audio", "efectos"))).toEqual([]);
      for (const rel of originales) {
        const [area, ...resto] = rel.split(/[\\/]/);
        const p = abrirPaquete(abuf(new Uint8Array(readFileSync(join(tmp, "audio", "efectos", `${area}.pak`)))))!;
        expect(Buffer.from(sacar(p, resto.join("/"))!).equals(readFileSync(join(EFECTOS, rel))), rel).toBe(true);
      }
      // todo efecto que nombra archivos.json está en su paquete
      for (const ruta of Object.values(ARCHIVOS.efectos)) {
        const m = paqueteDe(`/audio/${ruta}`)!;
        expect(m, ruta).not.toBeNull();
        const p = abrirPaquete(abuf(new Uint8Array(readFileSync(join(tmp, m.paquete.slice(1))))))!;
        expect(sacar(p, m.nombre), ruta).not.toBeNull();
      }
    } finally { rmSync(tmp, { recursive: true, force: true }); }
  });

  it("sin carpeta de efectos no hace nada", () => {
    const tmp = mkdtempSync(join(tmpdir(), "paquetes-vacio-"));
    try { expect(empaquetarEfectos(tmp)).toEqual([]); } finally { rmSync(tmp, { recursive: true, force: true }); }
  });
});

describe("npm run build", () => {
  it("no deja efectos sueltos en dist/ y sí los paquetes; las voces y la música siguen sueltas", { timeout: 600_000 }, async () => {
    const salida = mkdtempSync(join(tmpdir(), "dist-"));
    try {
      await build({ root: RAIZ, logLevel: "silent", configFile: join(RAIZ, "vite.config.ts"), build: { outDir: salida, emptyOutDir: true } });
      const efectos = join(salida, "audio", "efectos");
      expect(readdirSync(efectos).every((n) => n.endsWith(".pak")), "solo .pak en audio/efectos").toBe(true);
      expect(readdirSync(efectos).length).toBeGreaterThanOrEqual(8);
      expect(todosM4a(efectos)).toEqual([]);
      expect(existsSync(join(salida, "audio", "musica", "calma.m4a"))).toBe(true);
      expect(readdirSync(join(salida, "audio", "voz", "es")).length).toBeGreaterThan(50);
    } finally { rmSync(salida, { recursive: true, force: true }); }
  });
});
