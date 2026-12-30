import { describe, expect, it } from "vitest";
import { avanzar as avanzarCultivo, crearMezcla } from "../../src/game/cultivo-hidroponico";
import { crearPanel } from "../../src/game/energia-solar";
import { borrar, CLAVE_PARTIDA } from "../../src/game/guardado";
import {
  borrarColonia, cargarColonia, CAMPOS_VITAL, CLAVE_COLONIA, coloniaInicial, cultivoValido, guardarColonia, leer, limpiar, MAX_BYTES,
  serializar, VERSION_COLONIA, type ColoniaGuardada,
} from "../../src/game/guardado-colonia";

const almacen = () => {
  const m = new Map<string, string>();
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

/** Una colonia con algo hecho en cada parte. */
function colonia(): ColoniaGuardada {
  return {
    version: VERSION_COLONIA,
    paneles: [crearPanel({ desplegado: 0.4, azimutGrados: 250, inclinacionGrados: 35, polvo: 0.3 }), crearPanel({ polvo: 0.05 })],
    casa: { inflada: 0.75 },
    antena: { azimutGrados: 123.5, elevacionGrados: 41 },
    soporteVital: { limpiaL: 812.5, filtroAire: 0.4, tubosConectados: false, llaveAbierta: true, personas: 5 },
    refugio: { columnas: [{ baja: 1, enganchada: true, llave: 1, agua: 3 }, { baja: 0.2, enganchada: false, llave: 0, agua: 0.5 }] },
    cultivo: avanzarCultivo(crearMezcla(undefined, 0.5), 30),
    piedras: [{ id: "china-12", x: 3.25, z: -8.5 }],
  };
}

describe("guardado de la colonia", () => {
  it("guardar y cargar devuelve exactamente lo mismo", () => {
    const a = almacen(), c = colonia();
    guardarColonia(a, c);
    expect(cargarColonia(a)).toEqual(c);
  });

  it("el cultivo guardado sigue funcionando al cargarlo", () => {
    const a = almacen(), c = colonia();
    guardarColonia(a, c);
    const vuelto = cargarColonia(a).cultivo!;
    expect(avanzarCultivo(vuelto, 24)).toEqual(avanzarCultivo(c.cultivo!, 24));
  });

  it("sin nada guardado, o con la clave vacía, da la colonia inicial", () => {
    expect(cargarColonia(almacen())).toEqual(coloniaInicial());
    expect(leer("")).toEqual(coloniaInicial());
    expect(leer(null)).toEqual(coloniaInicial());
  });

  it("un guardado roto no rompe el juego", () => {
    const bueno = serializar(colonia());
    for (const roto of [bueno.slice(0, 40), "{", "null", "[]", "42", '"hola"', "{\"paneles\":7}", "x".repeat(MAX_BYTES + 1)]) {
      expect(() => leer(roto)).not.toThrow();
      expect(leer(roto).version).toBe(VERSION_COLONIA);
    }
    const a = { getItem: () => { throw new Error("bloqueado"); } };
    expect(cargarColonia(a)).toEqual(coloniaInicial());
    expect(() => guardarColonia({ setItem: () => { throw new Error("lleno"); } }, colonia())).not.toThrow();
  });

  it("una partida vieja se abre y lo que falta vuelve a su valor inicial", () => {
    const vieja = JSON.stringify({ version: 1, casa: { inflada: 1 } });
    const c = leer(vieja);
    expect(c.casa.inflada).toBe(1);
    expect(c.paneles).toEqual(coloniaInicial().paneles);
    expect(c.cultivo).toBeNull();
    expect(c.piedras).toEqual([]);
    expect(leer(JSON.stringify({ casa: { inflada: 0.5 } })).casa.inflada).toBe(0.5);   // sin número de versión
  });

  it("un guardado de una versión más nueva no se lee a medias", () => {
    expect(leer(JSON.stringify({ ...colonia(), version: VERSION_COLONIA + 1 }))).toEqual(coloniaInicial());
  });

  it("los valores imposibles se recortan o se descartan", () => {
    const c = limpiar({
      paneles: [{ desplegado: 7, polvo: -3, azimutGrados: 450, inclinacionGrados: Infinity, areaM2: "mucha" }],
      casa: { inflada: NaN }, antena: { azimutGrados: -90, elevacionGrados: 400 },
      soporteVital: { filtroAire: 9, limpiaL: -5, tubosConectados: "sí", inventado: 1 },
      refugio: { columnas: [{ baja: 5, llave: -1, agua: 99, enganchada: "sí" }, null] },
      piedras: [{ id: "a", x: 1, z: 2 }, { id: "", x: 0, z: 0 }, { id: "b", x: NaN, z: 0 }, 5],
    });
    expect(c.paneles[0]).toMatchObject({ desplegado: 1, polvo: 0, azimutGrados: 90, inclinacionGrados: crearPanel().inclinacionGrados, areaM2: crearPanel().areaM2 });
    expect(c.casa.inflada).toBe(0);
    expect(c.antena).toEqual({ azimutGrados: 270, elevacionGrados: 90 });
    expect(c.soporteVital).toEqual({ filtroAire: 1, limpiaL: 0 });
    expect(c.refugio.columnas).toEqual([{ baja: 1, enganchada: false, llave: 0, agua: 3 }, { baja: 0, enganchada: false, llave: 0, agua: 0 }]);
    expect(c.piedras).toEqual([{ id: "a", x: 1, z: 2 }]);
  });

  it("un cultivo con la forma rota se descarta y no deja números inválidos", () => {
    const bueno = colonia().cultivo!;
    expect(cultivoValido(bueno)).toBe(true);
    const roto = structuredClone(bueno); roto.sala.co2ppm = NaN;
    expect(cultivoValido(roto)).toBe(false);
    expect(limpiar({ cultivo: roto }).cultivo).toBeNull();
    expect(limpiar({ cultivo: { bandejas: 1 } }).cultivo).toBeNull();
  });

  it("no guarda campos que no conoce ni deja pasar más de lo previsto", () => {
    const c = limpiar({ ...colonia(), pirata: "x", paneles: Array(50).fill({}), piedras: Array.from({ length: 999 }, (_, i) => ({ id: `p${i}`, x: i, z: i })) });
    expect(c).not.toHaveProperty("pirata");
    expect(c.paneles.length).toBe(12);
    expect(c.piedras.length).toBe(200);
    expect(Object.keys(limpiar({ soporteVital: { ...Object.fromEntries(Object.keys(CAMPOS_VITAL).map((k) => [k, true])), otro: 1 } }).soporteVital)
      .every((k) => k in CAMPOS_VITAL)).toBe(true);
  });

  it("guardar no toca lo que recibe", () => {
    const c = colonia(), copia = structuredClone(c);
    serializar(c);
    expect(c).toEqual(copia);
  });

  it("«borrar el avance» también borra la colonia, y la clave cuelga de colonia.progress.", () => {
    expect(CLAVE_COLONIA.startsWith("colonia.progress.")).toBe(true);
    const a = almacen();
    guardarColonia(a, colonia()); a.setItem(CLAVE_PARTIDA, "{}");
    borrar(a);
    expect(a.m.has(CLAVE_COLONIA)).toBe(false);
    expect(a.m.has(CLAVE_PARTIDA)).toBe(false);
    guardarColonia(a, colonia()); borrarColonia(a);
    expect(cargarColonia(a)).toEqual(coloniaInicial());
  });
});
