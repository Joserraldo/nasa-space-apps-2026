import { describe, expect, it } from "vitest";
import { empezarExtra } from "../../src/game/extras";
import { finalVacio, MISIONES_EXTRA } from "../../src/game/final-familias";
import { cerrarViaje, continuar, empezarCapitulo, enViaje, escenaActual, nuevoJuego, reiniciar, responder } from "../../src/game/flujo";
import { cargar, guardar } from "../../src/game/guardado";
import { coloniaVacia } from "../../src/game/colonia";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

/** What only shows when the playable ship, the extra missions and the crew live together. */
describe("nave, misiones extra y tripulación juntas", () => {
  const viaje = (bolsas: boolean[]) => cerrarViaje(enViaje(nuevoJuego(DEFAULT_SETTINGS)), { bolsas } as never, DEFAULT_SETTINGS);
  const guardado = { ...viaje([true]), colonia: { ...coloniaVacia(), final: { ...finalVacio(), completo: true } } };

  it("C2 abre con un comentario sobre el refugio que se construyó en el viaje", () => {
    expect(empezarCapitulo(viaje([true])).apertura?.lineas[0]?.clave).toMatch(/^agentes\.recuerdo\./);
    expect(empezarCapitulo(viaje([false])).apertura).toBeUndefined();
  });

  it("reiniciar C2 olvida lo que se construyó en ese intento, pero no el refugio del viaje", () => {
    let j = empezarCapitulo(viaje([true]));
    for (let i = 0; j.fase === "escena" && i < 40 && !j.tripulacion.decisiones.some((d) => d.tipo !== "refugiarse"); i++) j = responder(j, escenaActual(j).respuestas[0]!.id).juego;
    expect(j.tripulacion.decisiones.length).toBeGreaterThan(1);
    expect(reiniciar(j, DEFAULT_SETTINGS).tripulacion.decisiones).toEqual([{ tipo: "refugiarse" }]);
    expect(reiniciar({ ...j, viaje: { plan: null, aplicado: null } }, DEFAULT_SETTINGS).tripulacion.decisiones).toEqual([]);
  });

  it("cada misión extra se puede empezar, guardar y reiniciar sin salir de ella ni perder el desbloqueo", () => {
    for (const id of MISIONES_EXTRA) {
      const tarjeta = empezarExtra(guardado, id, DEFAULT_SETTINGS)!;
      let j = empezarCapitulo(tarjeta);
      j = responder(j, escenaActual(j).respuestas[0]!.id).juego;
      let datos = "";
      guardar({ setItem: (_k, v) => { datos = v; } }, j);
      const cargado = cargar({ getItem: () => datos });
      expect(cargado, id).toEqual(j);
      const otra = reiniciar(cargado!, DEFAULT_SETTINGS);
      expect(otra, id).toMatchObject({ fase: "tarjeta", capitulo: tarjeta.capitulo, escena: 0, intento: 0, viaje: guardado.viaje });
      expect(otra.partida, id).toEqual(tarjeta.partida);
      expect(otra.colonia!.final!.completo, id).toBe(true);
    }
  });

  it("al ganar una extra el juego termina y las otras siguen abiertas", () => {
    const extra = empezarExtra(guardado, MISIONES_EXTRA[0]!, DEFAULT_SETTINGS)!;
    const fin = continuar({ ...extra, fase: "resultado", partida: { ...extra.partida, resultado: "exito" } }, DEFAULT_SETTINGS);
    expect(fin.fase).toBe("terminado");
    expect(empezarExtra(fin, MISIONES_EXTRA[1]!, DEFAULT_SETTINGS)).not.toBeNull();
  });
});
