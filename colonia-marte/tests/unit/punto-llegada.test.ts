import { describe, expect, it } from "vitest";
import { borrarPuntoLlegada, CLAVE_PUNTO_LLEGADA, guardarPuntoLlegada, leerPuntoLlegada, PASOS_LLEGADA, puntoDeReanudacion } from "../../src/game/punto-llegada";
import { avanzarLlegada, type Paso } from "../../src/scenes/llegada/recorrido";

const almacen = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };

describe("punto guardado de la llegada (S3)", () => {
  it("guarda y lee el punto donde seguir", () => {
    const a = almacen();
    expect(leerPuntoLlegada(a)).toBeNull();
    guardarPuntoLlegada(a, "dentro");
    expect(leerPuntoLlegada(a)).toBe("dentro");
    borrarPuntoLlegada(a);
    expect(leerPuntoLlegada(a)).toBeNull();
  });

  it("lo que se mira con las manos vuelve a su lugar de origen", () => {
    expect(puntoDeReanudacion("cosa")).toBe("hangar");
    expect(puntoDeReanudacion("ver")).toBe("elegir");
    expect(puntoDeReanudacion("gotas")).toBe("regar");
    expect(puntoDeReanudacion("asombro")).toBe("hangar");
    expect(puntoDeReanudacion("andar")).toBe("andar");
  });

  it("todo punto de reanudación es un paso real y estable: guardarlo dos veces da lo mismo", () => {
    for (const p of PASOS_LLEGADA) {
      const r = puntoDeReanudacion(p);
      expect(PASOS_LLEGADA).toContain(r);
      expect(puntoDeReanudacion(r)).toBe(r);
    }
  });

  it("los pasos de la lista son los mismos que recorre la escena", () => {
    const alcanzados = new Set<Paso>(["andar"]);
    for (let vuelta = 0; vuelta < 12; vuelta++) {
      for (const p of [...alcanzados]) for (const accion of ["llegar", "seguir", "cosa", "entrar", "lugar", "volver", "ir", "plantar", "regar"] as const) alcanzados.add(avanzarLlegada(p, accion));
    }
    expect([...alcanzados].sort()).toEqual([...PASOS_LLEGADA].sort());
  });

  it("un valor raro o un almacén roto no rompe nada", () => {
    const a = almacen();
    a.m.set(CLAVE_PUNTO_LLEGADA, "no-existe");
    expect(leerPuntoLlegada(a)).toBeNull();
    const roto = { getItem: () => { throw new Error("bloqueado"); }, setItem: () => { throw new Error("lleno"); }, removeItem: () => { throw new Error("x"); } };
    expect(() => guardarPuntoLlegada(roto, "hangar")).not.toThrow();
    expect(leerPuntoLlegada(roto)).toBeNull();
    expect(() => borrarPuntoLlegada(roto)).not.toThrow();
  });
});
