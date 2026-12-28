import { describe, expect, it } from "vitest";
import { estadoHud, estadoTarjeta } from "../../src/game/adaptador";
import { continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, responder, vistaDe, type Juego } from "../../src/game/flujo";
import { cargar, CLAVE_PARTIDA, guardar } from "../../src/game/guardado";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

function seguir(juego: Juego, elecciones: Record<string, string> = {}): Juego {
  for (let pasos = 0; juego.fase === "escena" && pasos < 25; pasos++) {
    const escena = escenaActual(juego);
    juego = pulsar(juego, elecciones[escena.id] ?? escena.respuestas[0]!.id);
  }
  return juego;
}

function pulsar(juego: Juego, id: string): Juego {
  const paso = responder(juego, id);
  expect(paso.rechazada, `${escenaActual(juego).id}:${id}`).toBe(false);
  return paso.juego;
}

function c3(): Juego {
  const c1 = decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio");
  const c2 = continuar(seguir(empezarCapitulo(c1)), DEFAULT_SETTINGS);
  const fin = seguir(empezarCapitulo(c2));
  expect(fin.partida.resultado).toBe("exito");
  return empezarCapitulo(continuar(fin, DEFAULT_SETTINGS));
}

function hastaLuz(): Juego {
  let juego = c3();
  expect(escenaActual(juego).id).toBe("c3-mapa");
  for (let pasos = 0; escenaActual(juego).id !== "c3-luz" && pasos < 12; pasos++) {
    juego = pulsar(juego, escenaActual(juego).respuestas[0]!.id);
  }
  expect(escenaActual(juego).id).toBe("c3-luz");
  return juego;
}

describe("C3 · cultivo", () => {
  it("permite revisar una bandeja seca sin gastar y muestra qué reserva se usa", () => {
    let juego = c3();
    while (escenaActual(juego).id !== "c3-riego") juego = pulsar(juego, escenaActual(juego).respuestas[0]!.id);
    const antes = juego.partida;
    const aviso = pulsar(juego, "revisar");
    expect(escenaActual(aviso).linea).toBe("c3.falta.agua");
    juego = pulsar(aviso, "volver");
    expect(juego.partida).toEqual(antes);
    expect(estadoHud(vistaDe(juego), "es", DEFAULT_SETTINGS).status.resources?.[1]?.label).toBe("Agua y comida");
  });

  it.each([
    ["intensa", 14, 0, 1],
    ["suave", 7, 6, 2],
  ] as const)("%s: aplica sus costos y permite guardar la misma cosecha", (luz, energia, reservas, turnos) => {
    const antes = hastaLuz();
    let despues = pulsar(antes, luz);
    if (luz === "suave") despues = pulsar(despues, "esperar");
    expect(despues.partida.recursos.energia).toBe(antes.partida.recursos.energia - energia);
    expect(despues.partida.recursos.soporte_vital).toBe(antes.partida.recursos.soporte_vital - reservas);
    expect(despues.partida.tick - antes.partida.tick).toBe(turnos);

    let datos = "";
    const a = { setItem: (clave: string, valor: string) => { expect(clave).toBe(CLAVE_PARTIDA); datos = valor; }, getItem: () => datos };
    const cosechado = pulsar(despues, "cosechar");
    guardar(a, cosechado);
    const fin = seguir(cargar(a)!);
    expect(fin).toMatchObject({ fase: "resultado", partida: { resultado: "exito" }, colonia: { cultivo: { bandeja: "cosechada", siguiente: "brote", cosechas: 1 } } });
    expect(estadoTarjeta(vistaDe(fin), "es").texto).toBe("Guardamos la primera cosecha. Están creciendo más hojas.");
    // C3 ya no es el último capítulo: ganar lleva a la tarjeta de C4, con la bandeja de C3 heredada.
    expect(continuar(fin, DEFAULT_SETTINGS)).toMatchObject({ fase: "tarjeta", capitulo: 3, colonia: { cultivo: { cosechas: 1 } } });
  });

  it.each([
    ["otro-ciclo", "energia", "Las lámparas se apagaron. La tripulación usó la energía de emergencia."],
    ["regar-otra-vez", "soporte_vital", "Los cultivos agotaron las reservas. Abrimos la despensa de emergencia."],
  ] as const)("se puede agotar %s por los controles normales", (accion, recurso, texto) => {
    let juego = pulsar(hastaLuz(), "intensa");
    for (let turnos = 0; !juego.confirmacion && turnos < 20; turnos++) {
      juego = pulsar(pulsar(juego, "revisar"), accion);
    }
    expect(juego.confirmacion).toBe(accion);
    const vuelta = pulsar(juego, "volver");
    expect(vuelta.partida).toEqual(juego.partida);
    const fin = pulsar(juego, "confirmar");
    expect(fin).toMatchObject({ fase: "resultado", partida: { recursos: { [recurso]: 0 } } });
    expect(estadoTarjeta(vistaDe(fin), "es")).toMatchObject({ tipo: "fallo", texto });
    expect(continuar(fin, DEFAULT_SETTINGS)).toMatchObject({
      fase: "tarjeta", intento: 1, colonia: { sitio: juego.colonia!.sitio, modulos: juego.colonia!.modulos, cultivo: { bandeja: "vacia", cosechas: 0 } },
    });
  });
});
