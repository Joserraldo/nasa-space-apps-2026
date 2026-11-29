import { describe, expect, it } from "vitest";
import { decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, responder, type Juego } from "../../src/game/flujo";
import { CAPITULOS } from "../../src/game/historia";
import { existe, traducir } from "../../src/game/i18n";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

const c2 = CAPITULOS[1]!;
const ESPERA = ["c2-viaje", "c2-tarea", "c2-respuesta"];

describe("la espera de la Tierra en C2", () => {
  it("va entre el envío de datos y el final, en 3 escenas", () => {
    const ids = c2.escenas.map((e) => e.id);
    const envio = ids.indexOf("c2-telemetria");
    expect(ids.slice(envio + 1)).toEqual(ESPERA);
    expect(c2.escenas.at(-1)!.respuestas.map((r) => r.hace.tipo)).toEqual(["esperar-final"]);
  });

  it("dice el retraso real con su fuente de NASA y la tarea tiene de 2 a 3 opciones", () => {
    const viaje = c2.escenas.find((e) => e.id === "c2-viaje")!;
    for (const idioma of ["en", "es"] as const) {
      expect(traducir(idioma, viaje.linea)).toContain("4");
      expect(traducir(idioma, viaje.linea)).toContain("20");
    }
    expect(existe(viaje.fuente!, "en") && existe(viaje.fuente!, "es")).toBe(true);
    const tarea = c2.escenas.find((e) => e.id === "c2-tarea")!;
    expect(tarea.respuestas.length).toBeGreaterThanOrEqual(2);
    expect(tarea.respuestas.length).toBeLessThanOrEqual(3);
  });

  it("ninguna escena de espera tiene cuenta regresiva ni límite de tiempo", () => {
    for (const e of c2.escenas.filter((x) => ESPERA.includes(x.id))) {
      expect(Object.keys(e).sort().filter((k) => /tiempo|limite|cuenta|reloj|timer|segundos/i.test(k)), e.id).toEqual([]);
      for (const idioma of ["en", "es"] as const)
        for (const clave of [e.linea, ...e.respuestas.map((r) => r.texto)])
          expect(traducir(idioma, clave), `${idioma} ${clave}`).not.toMatch(/countdown|hurry|quick|seconds left|cuenta regresiva|rápido|date prisa|segundos/i);
    }
  });

  it("el niño actúa entre el envío y la respuesta, y se llega al final", () => {
    let juego: Juego = empezarCapitulo({ ...decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio"), capitulo: 1, partida: nuevoJuego(DEFAULT_SETTINGS).partida });
    juego = { ...juego, capitulo: 1 };
    const antes = c2.escenas.findIndex((e) => e.id === "c2-telemetria");
    juego = { ...juego, fase: "escena", escena: antes };
    expect(escenaActual(juego).id).toBe("c2-telemetria");
    juego = responder(juego, "enviar").juego;
    const vistas: string[] = [];
    while (juego.fase === "escena") {
      const e = escenaActual(juego);
      // Esperar avanza un turno por toque y la escena se repite hasta que llega la respuesta de la Tierra.
      if (vistas.at(-1) !== e.id) vistas.push(e.id);
      if (e.id === "c2-tarea") expect(e.respuestas.length).toBeGreaterThan(0);
      juego = responder(juego, e.respuestas[0]!.id).juego;
    }
    expect(vistas).toEqual(ESPERA);
    expect(juego.fase).toBe("resultado");
  });
});
