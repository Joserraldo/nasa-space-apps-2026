import { describe, expect, it } from "vitest";
import { claveDeAviso, elegirAviso, memoriaVacia, PRIORIDAD, type AvisoId } from "../../src/game/avisos-colonia";
import { avanzarDia, crearColonia, type Colonia } from "../../src/game/dia-colonia";
import { existe, traducir } from "../../src/game/i18n";

describe("qué dice Iris en la colonia", () => {
  it("cada aviso tiene texto en los dos idiomas, sin números", () => {
    for (const id of PRIORIDAD) for (const idioma of ["en", "es"] as const) {
      expect(existe(claveDeAviso(id), idioma), `${idioma} ${id}`).toBe(true);
      expect(traducir(idioma, claveDeAviso(id))).not.toMatch(/\d/);
    }
  });

  it("dice lo más urgente primero, y lo demás una hora después", () => {
    const c = crearColonia("a");
    c.vital.limpiaL = 100; c.vital.filtroAire = 0.9;
    const primero = elegirAviso(c, memoriaVacia());
    expect(primero.aviso).toBe("agua-baja");
    expect(elegirAviso({ ...c, horas: 0.5 }, primero.memoria).aviso).toBeNull();
    expect(elegirAviso({ ...c, horas: 1 }, primero.memoria).aviso).toBe("filtro-gastado");
  });

  it("en 30 días: nunca más de uno por hora y ninguno urgente se pierde", { timeout: 120_000 }, () => {
    let c: Colonia = crearColonia("c"), memoria = memoriaVacia();
    // Un descuido de cada tipo, para que haya de qué avisar.
    c.vital.llaveAbierta = false; c.vital.bolsaSalmuera = 0.85;
    const dichos: { id: AvisoId; h: number }[] = [];
    let faltaDesde: number | null = null;
    for (let h = 0; h < 30 * 24; h++) {
      const r = elegirAviso(c, memoria);
      memoria = r.memoria;
      if (r.aviso) dichos.push({ id: r.aviso, h: c.horas });
      const urgente = c.vital.limpiaL < 0.25 * c.vital.limpiaMaxL || c.cultivo.sala.co2ppm > 5000;
      if (!urgente) faltaDesde = null;
      else {
        faltaDesde ??= c.horas;
        const oido = dichos.some((d) => (d.id === "agua-baja" || d.id === "aire-cargado") && d.h >= faltaDesde!);
        if (!oido) expect(c.horas - faltaDesde).toBeLessThan(2);
      }
      c = avanzarDia(c, 1).colonia;
    }
    expect(dichos.some((d) => d.id === "aire-cargado")).toBe(true);
    for (let i = 1; i < dichos.length; i++) expect(dichos[i]!.h - dichos[i - 1]!.h).toBeGreaterThanOrEqual(1);
  });
});
