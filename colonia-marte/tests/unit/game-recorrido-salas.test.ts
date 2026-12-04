import { describe, expect, it } from "vitest";
import { ocupa } from "../../src/game/exploracion";
import { cargarTraslado, guardarTraslado, nuevoTraslado, salidaDeSala, siguienteMarca } from "../../src/game/recorrido-salas";
import type { SalaId } from "../../src/game/salas";
import { zonaDeSala } from "../../src/game/zonas-explorables";

const recorrido: SalaId[] = ["nave-puente", "nave-comun", "nave-refugio", "colonia-exterior", "colonia-refugio",
  "colonia-mapa", "colonia-reciclador", "colonia-invernadero", "colonia-despensa"];

describe("conexiones de la campaña", () => {
  it("no crea un traslado al cambiar solo el diálogo dentro de una sala", () => {
    expect(nuevoTraslado("nave-puente", "nave-puente", "c1-rumbo", "1")).toBeUndefined();
  });
  it("restaura solo el traslado que corresponde a la misión guardada", () => {
    const traslado = nuevoTraslado("nave-puente", "nave-comun", "c1-zona", "mision1");
    const datos = new Map<string, string>();
    const storage = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => datos.set(k, v),
      removeItem: (k: string) => datos.delete(k) };
    guardarTraslado(storage, traslado);
    expect(cargarTraslado(storage, "nave-comun", "c1-zona", "mision1")).toEqual(traslado);
    expect(cargarTraslado(storage, "nave-comun", "c1-zona", "otra partida")).toBeUndefined();
    expect(cargarTraslado(storage, "nave-refugio", "c1-zona", "mision1")).toBeUndefined();
    guardarTraslado(storage);
    expect(datos.size).toBe(0);
  });
  it.each(recorrido)("las guías producen un camino desde la entrada hasta la salida de %s", sala => {
    const zona = zonaDeSala(sala)!;
    const salida = salidaDeSala(sala)!;
    const [x, , z] = salida.ancla;
    let [a, y, b] = zona.inicio;
    let pasos = 0;
    while (Math.hypot(a - x, b - z) > salida.alcance && pasos++ < 70) {
      const [m, , n] = siguienteMarca(zona, [a, y, b], salida);
      const distancia = Math.hypot(m - a, n - b);
      expect(distancia).toBeGreaterThan(.001);
      const f = Math.min(1, .12 / distancia);
      a += (m - a) * f;
      b += (n - b) * f;
      expect(ocupa(zona, a, b), `paso ${pasos}: ${a},${b} hacia ${m},${n}`).toBe(true);
    }
    expect(Math.hypot(a - x, b - z)).toBeLessThanOrEqual(salida.alcance);
  });
});
