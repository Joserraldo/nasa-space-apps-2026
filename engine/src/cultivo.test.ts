import { MISION_CULTIVO } from "@solar-shield/missions";
import { describe, expect, it } from "vitest";
import { actuarCultivo, avisoCultivo, cultivoVacio, partidaDeCultivo, type AccionCultivo } from "./cultivo.js";

function jugar(...acciones: AccionCultivo[]) {
  let estado = { partida: partidaDeCultivo(MISION_CULTIVO, "cultivo"), cultivo: cultivoVacio() };
  for (const accion of acciones) {
    const siguiente = actuarCultivo(estado.partida, estado.cultivo, accion);
    if (!siguiente) throw new Error(`Acción no disponible: ${accion}`);
    estado = siguiente;
  }
  return estado;
}

describe("cultivo en Jezero", () => {
  it("distingue el costo y el tiempo de ambas luces", () => {
    const lista = jugar("sembrar", "regar");
    const intensa = jugar("sembrar", "regar", "intensa");
    const suave = jugar("sembrar", "regar", "suave");
    const mantenida = jugar("sembrar", "regar", "suave", "mantenimiento");
    expect(intensa.partida.recursos.energia).toBe(lista.partida.recursos.energia - 14);
    expect(intensa.partida.recursos.soporte_vital).toBe(lista.partida.recursos.soporte_vital);
    expect(suave.cultivo.bandeja).toBe("creciendo");
    expect(mantenida.partida.recursos.energia).toBe(lista.partida.recursos.energia - 7);
    expect(mantenida.partida.recursos.soporte_vital).toBe(lista.partida.recursos.soporte_vital - 6);
    expect(mantenida.partida.tick).toBe(intensa.partida.tick + 1);
    expect(mantenida.cultivo.bandeja).toBe(intensa.cultivo.bandeja);
  });

  it("rechaza la cosecha temprana y registra una sola cosecha al guardarla", () => {
    const { partida, cultivo } = jugar("sembrar", "regar");
    expect(actuarCultivo(partida, cultivo, "cosechar")).toBeNull();
    const cosecha = jugar("sembrar", "regar", "intensa", "cosechar");
    const final = actuarCultivo(cosecha.partida, cosecha.cultivo, "guardar");
    expect(cosecha.cultivo.cosechas).toBe(0);
    expect(final?.cultivo).toEqual({ bandeja: "cosechada", siguiente: "brote", cosechas: 1 });
    expect(final?.partida.resultado).toBe("exito");
    expect(actuarCultivo(final!.partida, final!.cultivo, "guardar")).toBeNull();
  });

  it("avisa cuando el gasto agota el recurso y no madura la bandeja", () => {
    const { partida, cultivo } = jugar("sembrar", "regar");
    const limitada = { ...partida, recursos: { ...partida.recursos, energia: 14 } };
    expect(avisoCultivo(limitada, "intensa")).toBe("energia");
    const fallo = actuarCultivo(limitada, cultivo, "intensa");
    expect(fallo?.partida.resultado).toBe("fallo");
    expect(fallo?.partida.recursos.energia).toBe(0);
    expect(fallo?.cultivo.bandeja).toBe("brote");
    expect(limitada.recursos.energia).toBe(14);
  });
});
