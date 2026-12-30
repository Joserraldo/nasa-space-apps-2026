import { describe, expect, it } from "vitest";
import { crearMezcla } from "../../src/game/cultivo-hidroponico";
import { coloniaInicial, leer, serializar, type ColoniaGuardada } from "../../src/game/guardado-colonia";
import { hechos, pista, posibles, PASO_IDS, type PasoId } from "../../src/game/pasos-colonia";

const HACER: Record<PasoId, (c: ColoniaGuardada) => void> = {
  "abrir-panel": (c) => { c.paneles[0]!.desplegado = 1; },
  "conectar-manguera": (c) => { c.soporteVital.tubosConectados = true; },
  "abrir-llave": (c) => { c.soporteVital.llaveAbierta = true; },
  "encender-aire": (c) => { c.soporteVital.generadorEncendido = true; c.soporteVital.limpiezaEncendida = true; },
  "inflar-casa": (c) => { c.casa.inflada = 1; },
  "apuntar-antena": (c) => { c.antena = { azimutGrados: 120, elevacionGrados: 30 }; },
  "llenar-refugio": (c) => { c.refugio.columnas = [{ baja: 1, enganchada: true, llave: 0, agua: 3 }]; },
  "sembrar": (c) => { c.cultivo = crearMezcla(); },
};

describe("qué falta hacer en la colonia", () => {
  it("una colonia nueva no tiene nada hecho", () => {
    expect(hechos(coloniaInicial())).toEqual([]);
    expect(posibles(coloniaInicial())).toEqual(["abrir-panel", "conectar-manguera"]);
  });

  it("en cualquier orden posible se termina y nunca queda trabada", () => {
    const vistos = new Set<string>();
    const recorrer = (c: ColoniaGuardada): void => {
      const clave = hechos(c).join();
      if (vistos.has(clave)) return;
      vistos.add(clave);
      const quedan = posibles(c);
      if (quedan.length === 0) { expect(hechos(c)).toEqual(PASO_IDS); return; }
      for (const id of quedan) {
        const siguiente = structuredClone(c);
        HACER[id](siguiente);
        const guardada = leer(serializar(siguiente));
        expect(hechos(guardada)).toContain(id);
        recorrer(guardada);
      }
    };
    recorrer(coloniaInicial());
    expect(vistos.size).toBeGreaterThan(20);
  });

  it("la pista llega solo si pasan unos minutos sin avanzar", () => {
    expect(pista(coloniaInicial(), 1)).toBeNull();
    expect(pista(coloniaInicial(), 3)).toBe("abrir-panel");
  });
});
