import { describe, expect, it } from "vitest";
import c1 from "../../data/story/c1.json";
import { decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, responder, type Juego } from "../../src/game/flujo";
import { costoDe, validarCapitulo, CAPITULOS } from "../../src/game/historia";
import { existe, traducir } from "../../src/game/i18n";
import { MISION_VIAJE_MARTE } from "../../src/game/motor";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

/** Avanza tocando la primera respuesta hasta que la escena en pantalla es `id`. */
function hasta(id: string): Juego {
  let juego = empezarCapitulo(decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio"));
  for (let i = 0; i < 20 && escenaActual(juego).id !== id; i++) {
    const escena = escenaActual(juego);
    // En los dilemas se elige el que protege el aire para no perder antes de llegar.
    const r = escena.respuestas.find((x) => x.id === "energia_al_aire") ?? escena.respuestas[0]!;
    juego = responder(juego, r.id).juego;
  }
  expect(escenaActual(juego).id).toBe(id);
  return juego;
}

describe("Iris se equivoca y el niño la corrige (C1)", () => {
  it("la escena existe, Iris se equivoca y hay una respuesta correcta y otra no", () => {
    const e = CAPITULOS[0]!.escenas.find((x) => x.id === "c1-iris-error")!;
    expect(e.hablante).toBe("iris");
    expect(e.respuestas.length).toBeLessThanOrEqual(3);
    expect(e.respuestas.map((r) => r.hace).map((h) => h.tipo === "corregir-iris" && h.correcta).sort()).toEqual([false, true]);
    for (const clave of [e.linea, ...e.respuestas.map((r) => r.texto)])
      for (const idioma of ["en", "es"] as const) {
        expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
        expect(traducir(idioma, clave).trim().split(/\s+/).length).toBeLessThanOrEqual(12);
      }
  });

  it("la respuesta incorrecta no avanza al resto del capítulo, no cuesta nada y puede reintentarse", () => {
    const antes = hasta("c1-iris-error");
    const paso = responder(antes, "lejos");
    expect(paso.rechazada).toBe(false);
    expect(paso.juego.partida).toBe(antes.partida);
    expect(paso.juego.corrigioIris).toBeUndefined();
    expect(escenaActual(paso.juego).id).toBe("c1-iris-pista");
    expect(escenaActual(paso.juego).hablante).toBe("tess");
    expect(costoDe({ tipo: "corregir-iris", correcta: false, vuelve: "c1-iris-pista" }, MISION_VIAJE_MARTE)).toBeNull();
    // Con la pista, el niño corrige y sigue; la escena de la pista no vuelve a salir.
    const corregido = responder(paso.juego, "agua").juego;
    expect(corregido.corrigioIris).toBe(true);
    expect(escenaActual(corregido).id).toBe("c1-iris-gracias");
  });

  it("la respuesta correcta avanza, salta la pista, recuerda la corrección y no cambia los medidores", () => {
    const antes = hasta("c1-iris-error");
    const paso = responder(antes, "agua");
    expect(paso.juego.corrigioIris).toBe(true);
    expect(paso.juego.partida).toBe(antes.partida);
    expect(escenaActual(paso.juego).id).toBe("c1-iris-gracias");
    expect(escenaActual(paso.juego).fuente).toBe("fuente.nasa.orionRefugio");
    expect(escenaActual(responder(paso.juego, "ok").juego).id).toBe("c1-dilema");
  });

  it("el guion rechaza una corrección fallida sin escena a la que volver", () => {
    const mala = structuredClone(c1) as { capitulo: number; mision: string; escenas: { id: string; respuestas: { hace: unknown }[] }[] };
    mala.escenas.find((e) => e.id === "c1-iris-error")!.respuestas[1]!.hace = { tipo: "corregir-iris", correcta: false, vuelve: "no-existe" };
    expect(() => validarCapitulo(mala)).toThrow(/escena desconocida/);
    mala.escenas.find((e) => e.id === "c1-iris-error")!.respuestas[1]!.hace = { tipo: "corregir-iris", correcta: false };
    expect(() => validarCapitulo(mala)).toThrow(/volver/);
  });
});
