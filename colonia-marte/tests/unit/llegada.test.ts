import { describe, expect, it } from "vitest";
import en from "../../data/story/i18n/en.json";
import es from "../../data/story/i18n/es.json";
import { avanzarLlegada, CLAVE_BROTE, COSA_IDS, EJE, guardarBrote, INICIO, BARANDA, ladoDe, leerBrote, LUGARES, LUGAR_IDS, pasoDeCaminata } from "../../src/scenes/llegada/recorrido";

describe("arrival", () => {
  it("lets the child look at every place before planting, and plants only after looking", () => {
    expect(avanzarLlegada("andar", "plantar")).toBe("andar");
    expect(avanzarLlegada("andar", "llegar")).toBe("asombro");
    expect(avanzarLlegada("asombro", "seguir")).toBe("hangar");
    expect(avanzarLlegada("hangar", "cosa")).toBe("cosa");
    expect(avanzarLlegada("cosa", "volver")).toBe("hangar");
    expect(avanzarLlegada("cosa", "entrar")).toBe("cosa");
    expect(avanzarLlegada("hangar", "entrar")).toBe("dentro");
    expect(avanzarLlegada("dentro", "seguir")).toBe("elegir");
    expect(avanzarLlegada("elegir", "plantar")).toBe("elegir");
    expect(avanzarLlegada("elegir", "lugar")).toBe("ver");
    expect(avanzarLlegada("ver", "volver")).toBe("elegir");
    expect(avanzarLlegada("ver", "ir")).toBe("sala");
    expect(avanzarLlegada("sala", "plantar")).toBe("sala");
    expect(avanzarLlegada("sala", "llegar")).toBe("plantar");
    expect(avanzarLlegada("plantar", "plantar")).toBe("regar");
    expect(avanzarLlegada("regar", "regar")).toBe("gotas");
    expect(avanzarLlegada("gotas", "seguir")).toBe("plantado");
  });
  it("takes a whole number of strides worth of steps along the balcony", () => {
    let fase = 0;
    for (let i = 0; i < 620; i++) fase = pasoDeCaminata(fase, 1, .001);
    expect(fase).toBeCloseTo(2 * Math.PI, 5);
    expect(INICIO).toBeGreaterThan(BARANDA);
  });
  it("remembers the chosen place and ignores anything else", () => {
    const m = new Map<string, string>();
    const a = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    expect(leerBrote(a)).toBeNull();
    for (const id of LUGAR_IDS) { guardarBrote(a, id); expect(leerBrote(a)).toBe(id); }
    m.set(CLAVE_BROTE, "toString");
    expect(leerBrote(a)).toBeNull();
  });
  it("keeps the free cups on the two sides of the greenhouse aisle", () => {
    for (const l of Object.values(LUGARES)) expect(Math.abs(l.cama[0] - EJE)).toBeCloseTo(.93);
    expect(new Set(Object.values(LUGARES).map(ladoDe)).size).toBe(2);
  });
  it("explains every place and machine in both languages", () => {
    for (const id of [...LUGAR_IDS, ...COSA_IDS]) for (const d of [en, es] as Record<string, string>[]) {
      expect(d[`llegada.${id}`]).toBeTruthy();
      expect(d[`llegada.${id}.porque`]).toBeTruthy();
    }
  });
});
