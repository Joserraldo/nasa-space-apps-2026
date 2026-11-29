import { describe, expect, it } from "vitest";
import curada from "../../../data/curated/2024-05-10-gannon.json";
import lunaJson from "../../../data/ciencia/luna.json";
import terrenoJson from "../../../data/terreno/luna-visible/luna-visible.json";
import extraVisible from "../../data/story/extra-luna-visible.json";
import en from "../../data/story/i18n/extra-luna-visible-en.json";
import es from "../../data/story/i18n/extra-luna-visible-es.json";
import { AVERIA_ANTENA_LUNA_VISIBLE, FUENTES_PENDIENTES_LUNA_VISIBLE, MISION_LUNA_POLO_SUR, MISION_LUNA_VISIBLE, MISION_OUTPOST_SORPRESA } from "../../../missions/src/index";
import { estadoDialogo, estadoTarjeta, motivoDe } from "../../src/game/adaptador";
import { empezarExtra, indiceDeExtra, listaDeExtras, tarjetaDeEscenaExtra } from "../../src/game/extras";
import { antenaBloquea, costoDeExtra, sitioSugeridoVisible } from "../../src/game/extras-reglas";
import {
  continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, partesDeCosto, responder, vistaDe, type Juego,
} from "../../src/game/flujo";
import { MISIONES_EXTRA, misionesExtraDesbloqueadas } from "../../src/game/final-familias";
import { cargar, CLAVE_PARTIDA, guardar } from "../../src/game/guardado";
import { capituloEn, CAPITULOS, CAPITULOS_EXTRA, validarCapitulo } from "../../src/game/historia";
import { existe, traducir } from "../../src/game/i18n";
import { modulosColocados, SEMILLA_DORADA } from "../../src/game/motor";
import { SALAS } from "../../src/game/salas";
import { tarjetaTresLugares, textosDeTarjeta } from "../../src/game/tarjetas";
import { opinionesLunaVisible, vocesAntena, vocesTresLugares } from "../../src/game/tripulacion";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

const IDIOMAS = ["en", "es"] as const;
const EXTRA = CAPITULOS_EXTRA.find((c) => c.mision.id === MISION_LUNA_VISIBLE.id)!;
const palabras = (t: string) => t.trim().split(/\s+/).length;
const marcas = (t: string) => (t.match(/\{[a-zA-Z]+\}/g) ?? []).sort();

function pulsar(juego: Juego, id: string): Juego {
  const paso = responder(juego, id);
  expect(paso.rechazada, `${escenaActual(juego).id}:${id}`).toBe(false);
  return paso.juego;
}

function seguir(juego: Juego, elecciones: Record<string, string> = {}, vistas: string[] = []): Juego {
  for (let pasos = 0; juego.fase === "escena" && pasos < 80; pasos++) {
    const escena = escenaActual(juego);
    vistas.push(escena.id);
    const clave = juego.confirmacion ? `${escena.id}#aviso` : escena.id;
    juego = pulsar(juego, elecciones[clave] ?? escena.respuestas[0]!.id);
  }
  return juego;
}

/** Juega C1 a C6 con las decisiones por defecto y devuelve el guardado del Final ya completo. */
function finalCompleto(semilla: string = SEMILLA_DORADA): Juego {
  let j = decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS, semilla), "refugio");
  j = continuar(seguir(empezarCapitulo(j)), DEFAULT_SETTINGS);
  j = continuar(seguir(empezarCapitulo(j)), DEFAULT_SETTINGS);
  j = continuar(seguir(empezarCapitulo(j), { "c3-luz": "intensa" }), DEFAULT_SETTINGS);
  j = continuar(seguir(empezarCapitulo(j), { "c4-bateria": "uno", "c4-ruta": "atajo" }), DEFAULT_SETTINGS);
  j = continuar(seguir(empezarCapitulo(j), { "c5-equipo": "cargar", "c5-ruta": "cerca", "c5-ruta#aviso": "confirmar" }), DEFAULT_SETTINGS);
  const fin = seguir(empezarCapitulo(j));
  expect(fin.colonia!.final!.completo).toBe(true);
  return fin;
}

const GUARDADO = finalCompleto();

/** Una combinación que cuesta demasiada energía: batería, reparar la antena, reparar a Iris y subir el escudo la dejan en cero. */
const RUTA_SIN_ENERGIA: Record<string, string> = {
  ...{ "vis-sitio": "llanura-tranquilidad", "vis-modulo1": "bateria", "vis-modulo2": "antena", "vis-antena": "reparar-antena" },
  "vis-iris": "reparar", "vis-consulta": "decidir", "vis-dilema": "subir_escudo",
};
/** A: Tranquilidad, panel + antena, la antena se avería y se arregla con una salida, escudo y refugio. */
const RUTA_ANTENA: Record<string, string> = {
  "vis-sitio": "llanura-tranquilidad", "vis-modulo1": "panel_solar", "vis-modulo2": "antena", "vis-antena": "salida-antena",
  "vis-iris": "revisar", "vis-consulta": "decidir", "vis-dilema": "refugio",
};
/** B: Descartes, escudo + reciclador (sin antena, no se avería) y se llama a la Tierra antes de decidir. */
const RUTA_TIERRA: Record<string, string> = {
  "vis-sitio": "tierras-altas-descartes", "vis-modulo1": "escudo", "vis-modulo2": "reciclador_agua", "vis-iris": "revisar", "vis-consulta": "llamar",
};
/** C: Hadley, batería + antena, deja la antena rota para después y ahorra la batería; el informe exige repararla. */
const RUTA_LUEGO: Record<string, string> = {
  "vis-sitio": "borde-rima-hadley", "vis-modulo1": "bateria", "vis-modulo2": "antena", "vis-antena": "luego",
  "vis-iris": "revisar", "vis-consulta": "decidir", "vis-dilema": "ahorrar_bateria",
};

function jugarExtra(elecciones: Record<string, string>, guardado: Juego = GUARDADO) {
  const inicio = empezarExtra(guardado, "luna-lado-visible", DEFAULT_SETTINGS)!;
  const vistas: string[] = [];
  const fin = seguir(empezarCapitulo(inicio), elecciones, vistas);
  return { inicio, vistas, fin };
}

function hastaEscena(id: string, elecciones: Record<string, string>): Juego {
  let j = empezarCapitulo(empezarExtra(GUARDADO, "luna-lado-visible", DEFAULT_SETTINGS)!);
  while (escenaActual(j).id !== id) j = pulsar(j, elecciones[escenaActual(j).id] ?? escenaActual(j).respuestas[0]!.id);
  return j;
}

describe("Extra · Base lunar, la noche larga: puerta y registro", () => {
  it("bloqueada sin el Final completo; ahora es jugable y ni los capítulos ni el guardado cambian", () => {
    expect(empezarExtra(null, "luna-lado-visible", DEFAULT_SETTINGS)).toBeNull();
    const sinTerminar = { ...GUARDADO, colonia: { ...GUARDADO.colonia!, final: { ...GUARDADO.colonia!.final!, completo: false } } };
    expect(empezarExtra(sinTerminar, "luna-lado-visible", DEFAULT_SETTINGS)).toBeNull();
    expect(CAPITULOS.map((c) => c.capitulo)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(CAPITULOS_EXTRA.map((c) => c.capitulo)).toEqual([7, 8]);
    const lista = listaDeExtras(GUARDADO);
    expect(lista.map((e) => e.id)).toEqual([...MISIONES_EXTRA]);
    expect(lista.map((e) => e.jugable)).toEqual([true, true, false]);
    expect(lista.map((e) => e.nombreKey)).toEqual([MISION_LUNA_POLO_SUR.nombreKey, MISION_LUNA_VISIBLE.nombreKey, MISION_OUTPOST_SORPRESA.nombreKey]);
    expect(empezarExtra(GUARDADO, "outpost-sorpresa", DEFAULT_SETTINGS)).toBeNull();
    const inicio = empezarExtra(GUARDADO, "luna-lado-visible", DEFAULT_SETTINGS)!;
    expect(inicio).toMatchObject({ fase: "tarjeta", capitulo: CAPITULOS.length + 1, escena: 0, intento: 0, partida: { sitio: "luna_lado_visible", resultado: "en_curso" } });
    expect(indiceDeExtra("luna-lado-visible")).toBe(CAPITULOS.length + 1);
    expect(capituloEn(inicio.capitulo)).toBe(EXTRA);
    expect(misionesExtraDesbloqueadas(inicio)).toEqual([...MISIONES_EXTRA]);
    expect(inicio.viaje).toEqual(GUARDADO.viaje);
    // La tormenta de la partida es la de la misión (Gannon).
    expect(inicio.partida.tormenta?.id).toBe("2024-05-10-gannon");
  });
});

describe("Extra · Base lunar, la noche larga: recorridos", () => {
  it("ruta A: la antena se avería, se arregla con una salida al exterior y se gana; el juego termina", () => {
    const { vistas, fin } = jugarExtra(RUTA_ANTENA);
    expect(fin).toMatchObject({ fase: "resultado", capitulo: CAPITULOS.length + 1, partida: { resultado: "exito" } });
    expect(vistas).toEqual([
      "vis-tierra", "vis-ruta", "vis-sitio", "vis-modulo1", "vis-modulo2", "vis-antena", "vis-aviso",
      "vis-nia", "vis-vera", "vis-control", "vis-iris", "vis-consulta", "vis-dilema", "vis-telemetria", "vis-respuesta",
    ]);
    const escenas = vistas.map((id) => EXTRA.escenas.find((e) => e.id === id)!);
    expect([...new Set(escenas.map((e) => e.paso))]).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const e of escenas) expect(Object.keys(SALAS), e.id).toContain(e.sala);
    expect(fin.partida.equipos.antena).toBe("ok");
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "salida_exterior" && c.accion.objetivo === "antena")).toBe(true);
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "refugiarse")).toBe(true);
    expect(modulosColocados(fin.partida).sort()).toEqual(["antena", "panel_solar"]);
    expect(estadoTarjeta(vistaDe(fin), "en").capitulo).toBe("Chapter 8: Moon Base: The Long Night");
    expect(estadoTarjeta(vistaDe(fin), "es").texto).toBe("La Tierra recibió tu informe. ¡Lo lograron!");
    expect(continuar(fin, DEFAULT_SETTINGS).fase).toBe("terminado");
  });

  it("ruta B: sin antena no hay avería; llamar a la Tierra desde la consulta envía el informe y el motor da la misión por ganada", () => {
    const { vistas, fin } = jugarExtra(RUTA_TIERRA);
    expect(fin).toMatchObject({ fase: "resultado", partida: { resultado: "exito" } });
    expect(vistas).not.toContain("vis-antena");
    expect(vistas).not.toContain("vis-dilema");
    expect(vistas).not.toContain("vis-telemetria");
    // La respuesta de la Tierra llega al instante (retraso 1 tick), así que el motor cierra la misión sin pasar por el dilema (ver docs/EXTRAS.md).
    expect(vistas.at(-1)).toBe("vis-consulta");
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "enviar_telemetria")).toBe(true);
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "refugiarse")).toBe(false);
  });

  it("ruta C: la antena rota bloquea llamar a la Tierra hasta repararla, y ahorrar la batería también gana", () => {
    const { vistas, fin } = jugarExtra(RUTA_LUEGO);
    expect(fin).toMatchObject({ fase: "resultado", partida: { resultado: "exito" } });
    expect(vistas).toContain("vis-antena");
    // Con la antena rota «llamar» no se ofrece; el informe pide arreglarla y vuelve a la misma escena.
    expect(vistas.filter((id) => id === "vis-telemetria").length).toBeGreaterThanOrEqual(2);
    expect(fin.partida.equipos.antena).toBe("ok");
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "reparar" && c.accion.equipo === "antena")).toBe(true);
  });

  it("las tres rutas terminan en estados distintos, y las cuatro salidas del dilema también", () => {
    const [a, b, c] = [RUTA_ANTENA, RUTA_TIERRA, RUTA_LUEGO].map((r) => jugarExtra(r).fin.partida);
    expect(new Set([a, b, c].map((p) => JSON.stringify(p!.recursos))).size).toBe(3);
    const salidas = ["refugio", "subir_escudo", "ahorrar_bateria"].map((o) => jugarExtra({ ...RUTA_ANTENA, "vis-dilema": o }).fin.partida);
    const preguntar = jugarExtra({ ...RUTA_ANTENA, "vis-consulta": "llamar" }).fin.partida;
    expect(new Set([...salidas, preguntar].map((p) => JSON.stringify(p.recursos))).size).toBe(4);
  });

  it("una mala combinación pierde sin castigo oculto: se queda sin energía, el motivo lo dice y la misión se repite", () => {
    const { fin } = jugarExtra(RUTA_SIN_ENERGIA);
    expect(fin).toMatchObject({ fase: "resultado", partida: { resultado: "fallo" } });
    expect(fin.partida.recursos.energia).toBe(0);
    expect(motivoDe(fin.partida)).toBe("juego.motivo.energia");
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "reparar" && c.accion.equipo === "ia_base")).toBe(true);
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "subir_escudo")).toBe(true);
    expect(estadoTarjeta(vistaDe(fin), "en").tipo).toBe("fallo");
    expect(continuar(fin, DEFAULT_SETTINGS)).toMatchObject({ fase: "tarjeta", capitulo: CAPITULOS.length + 1, intento: 1 });
  });

  it("el guion valida: pasos en orden, última escena espera a la Tierra, 1 a 3 respuestas y la vista las acepta", () => {
    expect(validarCapitulo(extraVisible).escenas).toHaveLength(EXTRA.escenas.length);
    const pasos = EXTRA.escenas.map((e) => e.paso);
    expect(pasos).toEqual([...pasos].sort((x, y) => x - y));
    expect(EXTRA.escenas.at(-1)!.respuestas.map((r) => r.hace.tipo)).toEqual(["esperar-final"]);
    expect(EXTRA.escenas.every((e) => e.respuestas.length >= 1 && e.respuestas.length <= 3)).toBe(true);
    for (const e of EXTRA.escenas) expect(() => estadoDialogo(e, "es")).not.toThrow();
  });
});

describe("Extra · Base lunar, la noche larga: antena averiada (mala suerte)", () => {
  it("la avería solo cae si la antena está colocada; cada arreglo tiene su costo y «luego» la deja rota", () => {
    const j = hastaEscena("vis-antena", RUTA_ANTENA);
    expect(AVERIA_ANTENA_LUNA_VISIBLE.bloquea).toBe("enviar_telemetria");
    expect(j.partida.equipos.antena).toBe("averiado");
    expect(antenaBloquea(j.partida, MISION_LUNA_VISIBLE)).toBe(true);
    expect(antenaBloquea(j.partida, MISION_LUNA_POLO_SUR)).toBe(false);
    expect(escenaActual(j).respuestas.map((r) => r.id)).toEqual(["reparar-antena", "salida-antena", "luego"]);
    const hace = (id: string) => escenaActual(j).respuestas.find((r) => r.id === id)!.hace;
    expect(partesDeCosto(j, hace("salida-antena"), "en").length).toBeGreaterThanOrEqual(2);
    // salida_exterior de COSTOS_ACCION (🛡 −12, 🫁 −5, ⚡ +15 con retraso): valores de juego.
    expect(costoDeExtra("antena-salida", MISION_LUNA_VISIBLE)).toEqual({ energia: 15, soporte_vital: -5, blindaje: -12 });
    expect(pulsar(j, "reparar-antena").partida.equipos.antena).toBe("ok");
    expect(pulsar(j, "salida-antena").partida.equipos.antena).toBe("ok");
    expect(pulsar(j, "luego").partida.equipos.antena).toBe("averiado");
    const sin = hastaEscena("vis-aviso", RUTA_TIERRA);
    expect(sin.partida.equipos.antena).not.toBe("averiado");
  });

  it("«llamar a la Tierra» desaparece de la consulta y el informe pide arreglar la antena", () => {
    const j = hastaEscena("vis-consulta", RUTA_LUEGO);
    expect(escenaActual(j).respuestas.map((r) => r.id)).toEqual(["decidir"]);
    expect(responder(j, "llamar").rechazada).toBe(true);
    const alInforme = hastaEscena("vis-telemetria", RUTA_LUEGO);
    const e = escenaActual(alInforme);
    expect(e.linea).toBe("extra.visible.antena.bloqueo");
    expect(e.respuestas.map((r) => r.id)).toEqual(["reparar-antena"]);
    const arreglada = pulsar(alInforme, "reparar-antena");
    expect(escenaActual(arreglada).id).toBe("vis-telemetria");
    expect(escenaActual(arreglada).respuestas.map((r) => r.id)).toEqual(["enviar"]);
  });
});

describe("Extra · Base lunar, la noche larga: variedad", () => {
  it("la semilla cambia el sitio que resalta el satélite, y cada línea es cierta en los datos del terreno", () => {
    const semillas = Array.from({ length: 40 }, (_, i) => `semilla-${i}`);
    const vistos = new Set(semillas.map(sitioSugeridoVisible));
    expect(vistos.size).toBe(3);
    expect(sitioSugeridoVisible("x")).toBe(sitioSugeridoVisible("x"));
    const lineaDe = (semilla: string) => {
      const j = empezarCapitulo(empezarExtra({ ...GUARDADO, semilla }, "luna-lado-visible", DEFAULT_SETTINGS)!);
      return escenaActual(pulsar(j, "ok")).linea;
    };
    semillas.forEach((s) => expect(lineaDe(s)).toBe(`extra.visible.ruta.${sitioSugeridoVisible(s)}`));
    for (const id of vistos) for (const idioma of IDIOMAS) expect(existe(`extra.visible.ruta.${id}`, idioma)).toBe(true);
    // Hechos de data/terreno/luna-visible (Moon Trek) detrás de «El satélite ve ...».
    const sitio = (id: string) => terrenoJson.sitios.find((s) => s.id === id)!;
    const ids = MISION_LUNA_VISIBLE.sitiosCandidatos.map((s) => s.id as string);
    expect([...ids].sort()).toEqual(terrenoJson.sitios.map((s) => s.id).sort());
    const orden = (f: (id: string) => number) => [...ids].sort((a, b) => f(a) - f(b));
    expect(orden((id) => sitio(id).cieloTapado.fraccion)).toEqual(["llanura-tranquilidad", "tierras-altas-descartes", "borde-rima-hadley"]);
    expect(orden((id) => sitio(id).relieveM)).toEqual(["llanura-tranquilidad", "tierras-altas-descartes", "borde-rima-hadley"]);
    expect(sitio("llanura-tranquilidad").cieloTapado.fraccion).toBeLessThanOrEqual(0.01);
  });

  it("el sitio elegido cambia el aterrizaje (tres estados distintos)", () => {
    const elegir = (sitio: string) => {
      let j = empezarCapitulo(empezarExtra(GUARDADO, "luna-lado-visible", DEFAULT_SETTINGS)!);
      j = pulsar(pulsar(j, "ok"), "ok");
      return pulsar(j, sitio).partida;
    };
    const estados = MISION_LUNA_VISIBLE.sitiosCandidatos.map((s) => elegir(s.id));
    expect(new Set(estados.map((p) => JSON.stringify([p.recursos, p.efectosPendientes.map((e) => [e.recurso, e.delta])]))).size).toBe(3);
  });
});

describe("Extra · Base lunar, la noche larga: datos reales", () => {
  const crater = lunaJson.mediciones.find((m) => m.id === MISION_LUNA_VISIBLE.tormentaId)!;
  const escena = (id: string) => EXTRA.escenas.find((e) => e.id === id)!;

  it("la tarjeta «una tormenta, tres lugares» trae CRaTER, el Kp 9 y Curiosity del dataset", () => {
    const t = tarjetaTresLugares()!;
    const v = (n: string) => t.valores.find((x) => x.nombre === n)!.valor;
    const gst = curada.fases.find((f) => f.tipo === "GST")!;
    expect([v("lunaFondo"), v("lunaPico"), v("lunaFactor")]).toEqual([5.2, 1082.5, 206.3]);
    expect([v("lunaFondo"), v("lunaPico"), v("lunaFactor")]).toEqual([crater.fondo, crater.pico, crater.factor]);
    expect(crater.fondoTranquilo).toBe(true);
    expect(v("kp")).toBe(9);
    expect(v("kp")).toBe(gst.kpMax);
    expect(v("marteFactor")).toBe(curada.medicionMarte.factor);
    expect(t.fuente.url).toBe(crater.url);
    expect(t.fuenteAparte!.url).toBe(curada.medicionMarte.url);
    const textoEn = textosDeTarjeta(t, "en");
    for (const cifra of ["5.2", "1,082.5", "206.3", "Kp 9"]) expect(textoEn.texto).toContain(cifra);
    expect(textosDeTarjeta(t, "es").texto).toContain("1082,5");
    // Con un fondo no tranquilo, o sin dato, no hay tarjeta (no se inventa el factor).
    expect(tarjetaTresLugares("2017-09-10-x82")).toBeNull();
    expect(tarjetaTresLugares("no-existe")).toBeNull();
    expect(tarjetaDeEscenaExtra("vis-respuesta")!.id).toBe(t.id);
    expect(tarjetaDeEscenaExtra("vis-dilema")).toBeNull();
  });

  it("las líneas con cifra coinciden con el dataset: DONKI (X2.2, 1330 km/s, Kp 9) y CRaTER ×206", () => {
    const flr = curada.fases.find((f) => f.tipo === "FLR")!;
    const cme = curada.fases.find((f) => f.tipo === "CME")!;
    const gst = curada.fases.find((f) => f.tipo === "GST")!;
    expect([flr.claseGoes, cme.velocidadKmS, flr.hora.slice(0, 10)]).toEqual(["X2.2", 1330, "2024-05-09"]);
    expect(gst.hora.slice(0, 10)).toBe("2024-05-10");
    expect(escena("vis-aviso").urlFuente).toBe(flr.url);
    expect(traducir("en", escena("vis-aviso").fuente!)).toMatch(/May 9, 2024: X2\.2.*1,330 km\/s/);
    expect(traducir("es", escena("vis-aviso").fuente!)).toMatch(/9 may 2024: llamarada X2,2.*1330 km\/s/);
    expect(escena("vis-vera").urlFuente).toBe(gst.url);
    expect(traducir("en", escena("vis-vera").linea)).toContain(`Kp ${gst.kpMax}`);
    expect(traducir("en", escena("vis-vera").fuente!)).toContain("May 10, 2024");
    expect(escena("vis-nia").urlFuente).toBe(crater.url);
    expect(escena("vis-nia").fuente).toBe("fuente.crater");
    for (const idioma of IDIOMAS) expect(traducir(idioma, escena("vis-nia").linea)).toContain(String(Math.round(crater.factor)));
    expect(MISION_LUNA_VISIBLE.tormentaId).toBe(curada.id);
    for (const e of EXTRA.escenas) if (e.urlFuente) expect(e.urlFuente, e.id).toMatch(/^https:\/\//);
  });

  it("la duración de la noche no se inventa y la fuente pendiente (SVS) no se presenta como verificada", () => {
    expect(FUENTES_PENDIENTES_LUNA_VISIBLE).toEqual(["fuente.svs"]);
    for (const e of EXTRA.escenas) {
      expect(e.fuente, e.id).not.toBe("fuente.svs");
      expect(e.urlFuente ?? "", e.id).not.toMatch(/svs\.gsfc/);
    }
    for (const idioma of IDIOMAS) {
      const textos = Object.entries(idioma === "en" ? en : es).filter(([k]) => k.startsWith("extra.visible.")).map(([, t]) => t);
      for (const t of textos) expect(t, t).not.toMatch(/\d+\s*(d[ií]as?|days?|horas?|hours?)|SVS/i);
    }
    expect(traducir("en", "extra.visible.noche")).toContain("don't know");
    expect(traducir("es", "extra.visible.noche")).toContain("no lo sabemos");
  });

  it("las voces de agents/ llegan por tripulacion.ts: CRaTER en órbita, antena y tres lugares", () => {
    const juego = hastaEscena("vis-nia", RUTA_ANTENA);
    const voces = opinionesLunaVisible(juego.partida, MISION_LUNA_VISIBLE.dilemaPaso6.opciones);
    expect(voces.length).toBeGreaterThanOrEqual(3);
    const claves = voces.flatMap((v) => v.lineas.map((l) => l.clave));
    expect(claves).toContain("agentes.luna_visible.tormenta.doctora");
    expect(claves).toContain("agentes.luna_visible.dilema.ingeniera");
    for (const clave of claves) for (const idioma of IDIOMAS) expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
    expect(vocesAntena(juego.partida)).toEqual([]);
    const rota = { ...juego.partida, equipos: { ...juego.partida.equipos, antena: "averiado" as const } };
    expect(vocesAntena(rota).flatMap((v) => v.lineas.map((l) => l.clave))).toContain("agentes.luna_visible.antena.alerta");
    const tres = vocesTresLugares(juego.partida).flatMap((v) => v.lineas.map((l) => l.clave));
    expect(tres).toEqual(expect.arrayContaining(["agentes.luna_visible.tres.tierra", "agentes.luna_visible.tres.luna", "agentes.luna_visible.tres.cierre"]));
    for (const clave of tres) for (const idioma of IDIOMAS) expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
  });
});

describe("Extra · Base lunar, la noche larga: textos y guardado", () => {
  it("EN y ES tienen las mismas claves y variables, y cada línea y respuesta cabe en 12 palabras", () => {
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
    for (const [clave, texto] of Object.entries(en)) {
      const traducido = (es as Record<string, string>)[clave]!;
      expect(texto.trim(), clave).not.toBe("");
      expect(traducido.trim(), clave).not.toBe("");
      expect(marcas(traducido), clave).toEqual(marcas(texto));
    }
    const claves = new Set<string>([
      ...EXTRA.escenas.flatMap((e) => [e.linea, ...e.respuestas.map((r) => r.texto)]),
      ...MISION_LUNA_VISIBLE.sitiosCandidatos.map((s) => `extra.visible.ruta.${s.id}`),
      "extra.visible.antena.bloqueo", "juego.capitulo.c8", "juego.capitulo.c8.inicio", "juego.capitulo.c8.exito", "juego.capitulo.c8.fallo",
      ...MISION_LUNA_VISIBLE.pasos.map((p) => p.tituloKey),
    ]);
    for (const clave of claves) for (const idioma of IDIOMAS) {
      expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
      expect(palabras(traducir(idioma, clave)), `${idioma} ${clave}`).toBeLessThanOrEqual(12);
    }
    for (const e of EXTRA.escenas) if (e.fuente) for (const idioma of IDIOMAS) expect(existe(e.fuente, idioma), `${idioma} ${e.fuente}`).toBe(true);
    expect(traducir("es", "juego.capitulo.linea", { n: 8, tituloKey: "juego.capitulo.c8" })).toBe("Capítulo 8: Base lunar: la noche larga");
  });

  it("cada sitio, módulo y opción del dilema sale de la misión (las cuatro del dilema se ofrecen)", () => {
    const hechos = EXTRA.escenas.flatMap((e) => e.respuestas.map((r) => r.hace));
    for (const h of hechos) {
      if (h.tipo === "aterrizar") expect(MISION_LUNA_VISIBLE.sitiosCandidatos.map((s) => s.id as string)).toContain(h.sitio);
      if (h.tipo === "modulo") expect(MISION_LUNA_VISIBLE.modulosDisponibles as readonly string[]).toContain(h.modulo);
    }
    const dilemas = hechos.flatMap((h) => (h.tipo === "dilema" ? [h.opcion] : [])).sort();
    expect(dilemas).toEqual(MISION_LUNA_VISIBLE.dilemaPaso6.opciones.map((o) => o.id as string).sort());
    expect(hechos.flatMap((h) => (h.tipo === "aterrizar" ? [h.sitio] : [])).sort()).toEqual(MISION_LUNA_VISIBLE.sitiosCandidatos.map((s) => s.id as string).sort());
  });

  it("se guarda y se recupera a mitad de la misión; un índice inexistente no sirve y el guardado del Final sigue igual", () => {
    let j = empezarCapitulo(empezarExtra(GUARDADO, "luna-lado-visible", DEFAULT_SETTINGS)!);
    for (let i = 0; i < 6; i++) j = pulsar(j, escenaActual(j).respuestas[0]!.id);
    const memoria: Record<string, string> = {};
    const almacen = { setItem: (k: string, v: string) => { memoria[k] = v; }, getItem: (k: string) => memoria[k] ?? null };
    guardar(almacen, j);
    const vuelto = cargar(almacen)!;
    expect(vuelto).not.toBeNull();
    expect(vuelto.capitulo).toBe(CAPITULOS.length + 1);
    expect(escenaActual(vuelto).id).toBe(escenaActual(j).id);
    expect(misionesExtraDesbloqueadas(vuelto)).toEqual([...MISIONES_EXTRA]);
    memoria[CLAVE_PARTIDA] = JSON.stringify({ ...JSON.parse(memoria[CLAVE_PARTIDA]!), capitulo: CAPITULOS.length + CAPITULOS_EXTRA.length, escena: 0 });
    expect(cargar(almacen)).toBeNull();
    guardar(almacen, GUARDADO);
    expect(cargar(almacen)).toMatchObject({ capitulo: 5 });
  });

  it("perder la misión la repite con el intento siguiente y conserva el desbloqueo", () => {
    const j = empezarCapitulo(empezarExtra(GUARDADO, "luna-lado-visible", DEFAULT_SETTINGS)!);
    const perdida: Juego = { ...j, partida: { ...j.partida, resultado: "fallo" }, fase: "resultado" };
    const otra = continuar(perdida, DEFAULT_SETTINGS);
    expect(otra).toMatchObject({ fase: "tarjeta", capitulo: CAPITULOS.length + 1, intento: 1 });
    expect(misionesExtraDesbloqueadas(otra)).toEqual([...MISIONES_EXTRA]);
  });
});
