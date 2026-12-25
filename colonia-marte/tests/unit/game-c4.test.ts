import { describe, expect, it } from "vitest";
import { estadoHud, estadoTarjeta } from "../../src/game/adaptador";
import {
  continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, partesDeCosto, responder, vistaDe, type Juego,
} from "../../src/game/flujo";
import { cargar, CLAVE_PARTIDA, guardar } from "../../src/game/guardado";
import { CAPITULOS } from "../../src/game/historia";
import { existe, traducir } from "../../src/game/i18n";
import { MISION_POLVO, partidaDePolvo, REGLAS, RESERVAS_INICIALES } from "../../src/game/polvo-c4";
import { SALAS } from "../../src/game/salas";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

const IDIOMAS = ["en", "es"] as const;
const C4 = CAPITULOS.find((c) => c.capitulo === 4)!;
const palabras = (t: string) => t.trim().split(/\s+/).length;

function pulsar(juego: Juego, id: string): Juego {
  const paso = responder(juego, id);
  expect(paso.rechazada, `${escenaActual(juego).id}:${id}`).toBe(false);
  return paso.juego;
}

/** Juega un capítulo con la primera respuesta de cada escena (salvo `elecciones`). */
function seguir(juego: Juego, elecciones: Record<string, string> = {}): Juego {
  for (let pasos = 0; juego.fase === "escena" && pasos < 30; pasos++) {
    const escena = escenaActual(juego);
    // Con el aviso en pantalla (misma escena), la clave lleva «#aviso»: «volver» o «confirmar».
    const clave = juego.confirmacion ? `${escena.id}#aviso` : escena.id;
    juego = pulsar(juego, elecciones[clave] ?? escena.respuestas[0]!.id);
  }
  return juego;
}

/** C1 y C2 sin errores, C3 jugada y ganada, y la tarjeta de C4. */
function tarjetaC4(): Juego {
  const c1 = decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio");
  const c2 = continuar(seguir(empezarCapitulo(c1)), DEFAULT_SETTINGS);
  const c3 = continuar(seguir(empezarCapitulo(c2)), DEFAULT_SETTINGS);
  const fin3 = seguir(empezarCapitulo(c3), { "c3-luz": "intensa" });
  expect(fin3.partida.resultado).toBe("exito");
  const c4 = continuar(fin3, DEFAULT_SETTINGS);
  expect(c4).toMatchObject({ fase: "tarjeta", capitulo: 3 });
  return c4;
}

function jugar(estantes: "uno" | "ambos", ruta: "atajo" | "balizas"): Juego {
  return seguir(empezarCapitulo(tarjetaC4()), { "c4-bateria": estantes, "c4-ruta": ruta });
}

describe("C4 · La gran tormenta de polvo", () => {
  it("las cuatro combinaciones de decisiones: dos ganan, dos agotan E o V, y cruzar importa", () => {
    const e = (j: Juego) => j.partida.recursos.energia;
    const v = (j: Juego) => j.partida.recursos.soporte_vital;
    // El aviso aparece antes de gastar la última reserva: se confirma para ver la derrota.
    const jugarConfirmando = (estantes: "uno" | "ambos", ruta: "atajo" | "balizas") =>
      seguir(empezarCapitulo(tarjetaC4()), { "c4-bateria": estantes, "c4-ruta": ruta, "c4-ruta#aviso": "confirmar" });

    const unoAtajo = jugar("uno", "atajo");
    expect(unoAtajo.partida.resultado).toBe("exito");
    expect([e(unoAtajo), v(unoAtajo)]).toEqual([10, 23]);

    const ambosBalizas = jugar("ambos", "balizas");
    expect(ambosBalizas.partida.resultado).toBe("exito");
    expect([e(ambosBalizas), v(ambosBalizas)]).toEqual([20, 9]);

    const ambosAtajo = jugarConfirmando("ambos", "atajo");
    expect(ambosAtajo).toMatchObject({ fase: "resultado", partida: { resultado: "fallo" } });
    expect(e(ambosAtajo)).toBeLessThanOrEqual(0);
    expect(v(ambosAtajo)).toBeGreaterThan(0);

    const unoBalizas = jugarConfirmando("uno", "balizas");
    expect(unoBalizas).toMatchObject({ fase: "resultado", partida: { resultado: "fallo" } });
    expect(v(unoBalizas)).toBeLessThanOrEqual(0);
    expect(e(unoBalizas)).toBeGreaterThan(0);

    // Cada ruta gana con un estante distinto: la decisión del paso 2 cambia lo que sirve en el paso 5.
    expect(unoAtajo.partida.resultado).not.toBe(ambosAtajo.partida.resultado);
    expect(ambosBalizas.partida.resultado).not.toBe(unoBalizas.partida.resultado);
  });

  it("antes de gastar la última reserva hay un aviso, se puede volver y cambiar de ruta", () => {
    let juego = empezarCapitulo(tarjetaC4());
    while (escenaActual(juego).id !== "c4-bateria") juego = pulsar(juego, escenaActual(juego).respuestas[0]!.id);
    juego = pulsar(juego, "ambos");
    while (escenaActual(juego).id !== "c4-ruta") juego = pulsar(juego, escenaActual(juego).respuestas[0]!.id);
    const antes = juego.partida;
    const aviso = pulsar(juego, "atajo");
    expect(aviso.partida).toEqual(antes);
    expect(escenaActual(aviso)).toMatchObject({ linea: "c4.aviso.energia" });
    const vuelto = pulsar(aviso, "volver");
    expect(vuelto.partida).toEqual(antes);
    expect(escenaActual(vuelto).id).toBe("c4-ruta");
    expect(seguir(pulsar(vuelto, "balizas")).partida.resultado).toBe("exito");
  });

  it("Iris nivel 3 miente sin dañar: nada del juego depende de creerle y la lectura real sale del estado", () => {
    const inicio = empezarCapitulo(tarjetaC4());
    expect(inicio.partida.iaBase).toBe("danada");
    expect(estadoHud(vistaDe(inicio), "en", DEFAULT_SETTINGS).status.role).toBe(traducir("en", "juego.iris.danada"));
    // Ninguna regla pide haberle creído a Iris: solo ver la lectura (medidor o Tess).
    const sinLectura = { ...inicio.colonia!.polvo!, estantes: "uno" as const };
    expect(REGLAS.atajo.si(sinLectura)).toBe(false);
    expect(REGLAS.balizas.si(sinLectura)).toBe(false);
    expect(REGLAS.atajo.si({ ...sinLectura, medidor: true })).toBe(true);
    // Las dos formas de comprobar (mirar el medidor o preguntar a Tess) terminan en la misma lectura.
    const hasta = (id: string, eleccion: string) => {
      let j = inicio;
      while (escenaActual(j).id !== "c4-medidor") j = pulsar(j, escenaActual(j).id === "c4-bateria" ? "uno" : escenaActual(j).respuestas[0]!.id);
      j = pulsar(j, eleccion);
      while (escenaActual(j).id !== id) j = pulsar(j, escenaActual(j).respuestas[0]!.id);
      return j;
    };
    const directo = hasta("c4-lectura", "medidor");
    const conTess = hasta("c4-lectura", "tess");
    expect(directo.colonia!.polvo!.medidor).toBe(true);
    expect(conTess.colonia!.polvo!.medidor).toBe(true);
    expect(escenaActual(directo).linea).toBe("c4.lectura");
    expect(directo.partida.recursos).toEqual(conTess.partida.recursos);
    // Iris sigue dañada al terminar: C4 no la repara.
    expect(jugar("uno", "atajo").partida.iaBase).toBe("danada");
  });

  it("Iris dice que está llena y el medidor dice que está baja, en los dos idiomas", () => {
    for (const idioma of IDIOMAS) {
      expect(traducir(idioma, "c4.medidor.iris")).toMatch(/llena|full/);
      expect(traducir(idioma, "c4.lectura")).toMatch(/poca carga|low/);
    }
  });

  it("las decisiones muestran su costo frente a la otra opción, sin números", () => {
    const juego = empezarCapitulo(tarjetaC4());
    const dicho = (accion: keyof typeof REGLAS, idioma: "en" | "es") => partesDeCosto(juego, { tipo: "polvo", accion }, idioma);
    expect(dicho("estante-uno", "en")).toEqual(["More power", "Fewer supplies"]);
    expect(dicho("estante-ambos", "en")).toEqual(["Less power", "More supplies"]);
    expect(dicho("atajo", "es")).toEqual(["Menos energía", "Más reservas"]);
    expect(dicho("balizas", "es")).toEqual(["Más energía", "Menos reservas"]);
    expect(dicho("garaje", "en")).toEqual([]);
  });

  it("sigue el diseño: siete pasos, las salas del mapa de coherencia y ninguna escena huérfana", () => {
    expect(MISION_POLVO.pasos.map((p) => p.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    const salasPorPaso = new Map<number, Set<string>>();
    for (const e of C4.escenas) salasPorPaso.set(e.paso, (salasPorPaso.get(e.paso) ?? new Set()).add(e.sala));
    expect([...salasPorPaso.keys()]).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(salasPorPaso.get(1)).toEqual(new Set(["colonia-mapa"]));
    expect(salasPorPaso.get(2)).toEqual(new Set(["colonia-energia"]));
    expect(salasPorPaso.get(3)).toEqual(new Set(["colonia-garaje"]));
    expect(salasPorPaso.get(4)).toEqual(new Set(["colonia-trajes", "colonia-esclusa"]));
    expect(salasPorPaso.get(5)).toEqual(new Set(["colonia-exterior"]));
    expect(salasPorPaso.get(6)).toEqual(new Set(["colonia-garaje", "colonia-refugio"]));
    expect(salasPorPaso.get(7)).toEqual(new Set(["colonia-invernadero"]));
    for (const e of C4.escenas) expect(e.sala in SALAS, e.id).toBe(true);
    // Alcanzables: la primera, las que siguen a otra en orden y los destinos de `irA`.
    const alcanzadas = new Set<string>([C4.escenas[0]!.id]);
    C4.escenas.forEach((e, i) => {
      for (const r of e.respuestas) {
        if (r.irA) alcanzadas.add(r.irA);
        else if (C4.escenas[i + 1]) alcanzadas.add(C4.escenas[i + 1]!.id);
      }
    });
    expect(C4.escenas.filter((e) => !alcanzadas.has(e.id)).map((e) => e.id)).toEqual([]);
  });

  it("todas las claves existen en inglés y español, con 12 palabras como máximo", () => {
    const claves = new Set<string>([
      "juego.capitulo.c4", "juego.capitulo.c4.inicio", "juego.capitulo.c4.exito", "juego.capitulo.c4.fallo",
      "juego.capitulo.c4.fallo.energia", "juego.capitulo.c4.fallo.soporte_vital", "c4.aviso.energia", "c4.aviso.soporte_vital",
      "c4.costo.sube.energia", "c4.costo.baja.energia", "c4.costo.sube.reservas", "c4.costo.baja.reservas",
      ...MISION_POLVO.pasos.map((p) => p.tituloKey),
    ]);
    for (const e of C4.escenas) {
      const sala = SALAS[e.sala];
      [e.linea, e.fuente, sala.nombre, sala.area, sala.objeto, ...e.respuestas.map((r) => r.texto)].forEach((c) => { if (c) claves.add(c); });
    }
    for (const clave of claves) for (const idioma of IDIOMAS) {
      expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
      expect(palabras(traducir(idioma, clave)), `${idioma} ${clave}`).toBeLessThanOrEqual(12);
    }
  });

  it("el dato real de Opportunity lleva su fecha y sus dos fuentes de NASA", () => {
    const polvo = C4.escenas.find((e) => e.id === "c4-nasa-polvo")!;
    const ultima = C4.escenas.find((e) => e.id === "c4-nasa-ultima")!;
    expect(traducir("en", ultima.linea)).toContain("June 10, 2018");
    expect(traducir("es", ultima.linea)).toContain("10 de junio de 2018");
    expect(polvo.urlFuente).toBe("https://www.nasa.gov/missions/martian-dust-storm-grows-global-curiosity-captures-photos-of-thickening-haze/");
    expect(ultima.urlFuente).toBe("https://www.nasa.gov/news-release/nasas-record-setting-opportunity-rover-mission-on-mars-comes-to-end/");
  });

  it("la tarjeta de derrota y de victoria usan sus textos y el reintento restaura la entrada", () => {
    const entrada = empezarCapitulo(tarjetaC4());
    const perdida = seguir(entrada, { "c4-bateria": "ambos", "c4-ruta": "atajo", "c4-ruta#aviso": "confirmar" });
    expect(estadoTarjeta(vistaDe(perdida), "en").texto).toBe(traducir("en", "juego.capitulo.c4.fallo.energia"));
    const otra = continuar(perdida, DEFAULT_SETTINGS);
    expect(otra).toMatchObject({ fase: "tarjeta", capitulo: 3, intento: 1 });
    expect(otra.partida.recursos).toEqual({ ...RESERVAS_INICIALES });
    expect(otra.colonia!.polvo).toEqual({ estantes: null, medidor: false, ruta: null, garaje: false, refugio: false });
    const ganada = jugar("uno", "atajo");
    expect(estadoTarjeta(vistaDe(ganada), "es").texto).toBe("El rover volvió. Las plantas también están a salvo.");
    // C4 ya no es el último capítulo: ganar lleva a la tarjeta de C5 (con la bandeja de C3 heredada).
    expect(continuar(ganada, DEFAULT_SETTINGS)).toMatchObject({ fase: "tarjeta", capitulo: 4 });
  });

  it("el último paso cambia con la decisión del paso 2", () => {
    const final = (e: "uno" | "ambos", r: "atajo" | "balizas") => {
      let j = empezarCapitulo(tarjetaC4());
      while (escenaActual(j).paso < 7) j = pulsar(j, escenaActual(j).id === "c4-bateria" ? e : escenaActual(j).id === "c4-ruta" ? r : escenaActual(j).respuestas[0]!.id);
      return escenaActual(j).linea;
    };
    expect(final("uno", "atajo")).toBe("c4.cultivo.uno");
    expect(final("ambos", "balizas")).toBe("c4.cultivo.ambos");
  });

  it("el guardado de C4 se carga igual, también con el aviso pendiente", () => {
    let datos = "";
    const almacen = { setItem: (_: string, valor: string) => { datos = valor; }, getItem: (clave: string) => (clave === CLAVE_PARTIDA ? datos : null) };
    let juego = empezarCapitulo(tarjetaC4());
    while (escenaActual(juego).id !== "c4-ruta") juego = pulsar(juego, escenaActual(juego).id === "c4-bateria" ? "ambos" : escenaActual(juego).respuestas[0]!.id);
    guardar(almacen, juego);
    expect(cargar(almacen)).toEqual(juego);
    const aviso = pulsar(juego, "atajo");
    expect(aviso.confirmacion).toBe("atajo");
    guardar(almacen, aviso);
    expect(cargar(almacen)).toEqual(aviso);
  });

  it("variedad: C4 es igual en todas las partidas (mismas reservas, misma Iris, mismos costos)", () => {
    const a = partidaDePolvo(MISION_POLVO, "semilla-a");
    const b = partidaDePolvo(MISION_POLVO, "semilla-b");
    expect(a.recursos).toEqual(b.recursos);
    expect([a.iaBase, a.equipos.ia_base]).toEqual([b.iaBase, b.equipos.ia_base]);
    expect(a.iaBase).toBe("danada");
  });
});
