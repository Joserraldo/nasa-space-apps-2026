import { describe, expect, it } from "vitest";
import artemisJson from "../../../data/ciencia/artemis.json";
import curadaGannon from "../../../data/curated/2024-05-10-gannon.json";
import extraOutpost from "../../data/story/extra-outpost.json";
import en from "../../data/story/i18n/extra-outpost-en.json";
import es from "../../data/story/i18n/extra-outpost-es.json";
import { MISION_LUNA_POLO_SUR, MISION_LUNA_VISIBLE, MISION_OUTPOST_SORPRESA } from "../../../missions/src/index";
import { estadoDialogo, estadoTarjeta, motivoDe } from "../../src/game/adaptador";
import { empezarExtra, indiceDeExtra, listaDeExtras, tarjetaDeEscenaExtra } from "../../src/game/extras";
import { costoDeExtra, perdidaPanelMedio } from "../../src/game/extras-reglas";
import {
  continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, partesDeCosto, responder, vistaDe, type Juego,
} from "../../src/game/flujo";
import { MISIONES_EXTRA, misionesExtraDesbloqueadas } from "../../src/game/final-familias";
import { cargar, CLAVE_PARTIDA, guardar } from "../../src/game/guardado";
import { capituloEn, CAPITULOS, CAPITULOS_EXTRA, esIndiceExtra, validarCapitulo } from "../../src/game/historia";
import { existe, traducir } from "../../src/game/i18n";
import { modulosColocados, partidaDeMision, SEMILLA_DORADA } from "../../src/game/motor";
import { SALAS } from "../../src/game/salas";
import { textosDeTarjeta } from "../../src/game/tarjetas";
import { consejosDeZonasNave, opinionesOutpost, vocesMicrometeorito, vocesSorpresaOutpost } from "../../src/game/tripulacion";
import { gruposDeTormenta, tormentaDeCapitulo, tormentaDeOutpost } from "../../src/game/variedad";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

const IDIOMAS = ["en", "es"] as const;
const CURADAS = import.meta.glob("../../../data/curated/20*.json", { eager: true, import: "default" }) as Record<string, typeof curadaGannon>;
/** La tormenta curada de data/curated por su id. */
const curadaDe = (id: string): typeof curadaGannon => CURADAS[`../../../data/curated/${id}.json`]!;
const EXTRA = CAPITULOS_EXTRA.find((c) => c.mision.id === MISION_OUTPOST_SORPRESA.id)!;
const palabras = (t: string) => t.trim().split(/\s+/).length;
const marcas = (t: string) => (t.match(/\{[a-zA-Z]+\}/g) ?? []).sort();
const SEMILLAS = [SEMILLA_DORADA, ...Array.from({ length: 60 }, (_, i) => `semilla-${i}`)];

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

/** A: cabina, panel + antena, el micrometeorito golpea el panel y se arregla con una salida, refugio con provisiones. */
const RUTA_REFUGIO: Record<string, string> = {
  "out-zona": "cabina", "out-modulo1": "panel_solar", "out-modulo2": "antena", "out-micro-panel": "salida", "out-iris": "revisar", "out-dilema": "refugio_con_provisiones",
};
/** B: la misma nave pero sube el escudo en vez de refugiarse. */
const RUTA_ESCUDO: Record<string, string> = { ...RUTA_REFUGIO, "out-dilema": "subir_escudo" };
/** C: centro, panel + antena, deja el panel a la mitad y aguanta (gana por poco). */
const RUTA_AGUANTA: Record<string, string> = {
  "out-zona": "centro", "out-modulo1": "panel_solar", "out-modulo2": "antena", "out-micro-panel": "medio", "out-iris": "revisar", "out-dilema": "aguantar",
};
/** D: cabina, batería + reciclador (sin panel: el micrometeorito pasa lejos) y aguanta. */
const RUTA_LEJOS: Record<string, string> = {
  "out-zona": "cabina", "out-modulo1": "bateria", "out-modulo2": "reciclador_agua", "out-iris": "revisar", "out-dilema": "aguantar",
};
/** Una combinación que cuesta demasiada energía: la ruta B más reparar a Iris deja la ⚡ en cero. */
const RUTA_SIN_ENERGIA: Record<string, string> = { ...RUTA_ESCUDO, "out-iris": "reparar" };

function jugarExtra(elecciones: Record<string, string>, guardado: Juego = GUARDADO) {
  const inicio = empezarExtra(guardado, "outpost-sorpresa", DEFAULT_SETTINGS)!;
  const vistas: string[] = [];
  const fin = seguir(empezarCapitulo(inicio), elecciones, vistas);
  return { inicio, vistas, fin };
}

function hastaEscena(id: string, elecciones: Record<string, string>, guardado: Juego = GUARDADO): Juego {
  let j = empezarCapitulo(empezarExtra(guardado, "outpost-sorpresa", DEFAULT_SETTINGS)!);
  while (escenaActual(j).id !== id) j = pulsar(j, elecciones[escenaActual(j).id] ?? escenaActual(j).respuestas[0]!.id);
  return j;
}

describe("Extra · Puesto sorpresa: puerta y registro", () => {
  it("bloqueada sin el Final completo; con él, las tres extras son jugables y nada del resto cambia", () => {
    expect(empezarExtra(null, "outpost-sorpresa", DEFAULT_SETTINGS)).toBeNull();
    const sinTerminar = { ...GUARDADO, colonia: { ...GUARDADO.colonia!, final: { ...GUARDADO.colonia!.final!, completo: false } } };
    expect(empezarExtra(sinTerminar, "outpost-sorpresa", DEFAULT_SETTINGS)).toBeNull();
    expect(CAPITULOS.map((c) => c.capitulo)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(CAPITULOS_EXTRA.map((c) => c.capitulo)).toEqual([7, 8, 9]);
    const lista = listaDeExtras(GUARDADO);
    expect(lista.map((e) => e.id)).toEqual([...MISIONES_EXTRA]);
    expect(lista.map((e) => [e.desbloqueada, e.jugable])).toEqual([[true, true], [true, true], [true, true]]);
    expect(lista.map((e) => e.nombreKey)).toEqual([MISION_LUNA_POLO_SUR.nombreKey, MISION_LUNA_VISIBLE.nombreKey, MISION_OUTPOST_SORPRESA.nombreKey]);
    expect(empezarExtra(GUARDADO, "no-existe", DEFAULT_SETTINGS)).toBeNull();
    const inicio = empezarExtra(GUARDADO, "outpost-sorpresa", DEFAULT_SETTINGS)!;
    expect(inicio).toMatchObject({ fase: "tarjeta", capitulo: CAPITULOS.length + 2, escena: 0, intento: 0, partida: { sitio: "outpost_sorpresa", resultado: "en_curso" } });
    expect(indiceDeExtra("outpost-sorpresa")).toBe(CAPITULOS.length + 2);
    expect(esIndiceExtra(inicio.capitulo)).toBe(true);
    expect(capituloEn(inicio.capitulo)).toBe(EXTRA);
    expect(misionesExtraDesbloqueadas(inicio)).toEqual([...MISIONES_EXTRA]);
    expect(inicio.viaje).toEqual(GUARDADO.viaje);
  });
});

describe("Extra · Puesto sorpresa: recorridos", () => {
  it("ruta refugio: pasos en orden, salas de la nave, retraso de 3 turnos, victoria y fin del juego", () => {
    const { vistas, fin } = jugarExtra(RUTA_REFUGIO);
    expect(fin).toMatchObject({ fase: "resultado", capitulo: CAPITULOS.length + 2, partida: { resultado: "exito" } });
    // La última escena se repite mientras llega el informe (3 turnos).
    expect([...new Set(vistas)]).toEqual([
      "out-sorpresa", "out-rumbo", "out-zona", "out-modulo1", "out-modulo2", "out-micro-panel", "out-aviso",
      "out-vera", "out-nia", "out-iris", "out-dilema", "out-telemetria", "out-respuesta",
    ]);
    const escenas = vistas.map((id) => EXTRA.escenas.find((e) => e.id === id)!);
    expect([...new Set(escenas.map((e) => e.paso))]).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const e of escenas) expect(Object.keys(SALAS), e.id).toContain(e.sala);
    expect(new Set(EXTRA.escenas.map((e) => e.sala))).toEqual(new Set(["nave-puente", "nave-comun", "nave-refugio"]));
    expect(modulosColocados(fin.partida).sort()).toEqual(["antena", "panel_solar"]);
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "refugiarse")).toBe(true);
    expect(fin.partida.equipos.panel_solar).toBe("ok");
    expect(estadoTarjeta(vistaDe(fin), "en").capitulo).toBe("Chapter 9: Surprise Outpost: the deep-space ship");
    expect(estadoTarjeta(vistaDe(fin), "es").texto).toBe("La Tierra recibió tu informe. ¡Buen trabajo, tripulación!");
    expect(continuar(fin, DEFAULT_SETTINGS).fase).toBe("terminado");
  });

  it("el informe tarda 3 turnos en llegar (RETRASO_COMUNICACIONES de la nave)", () => {
    const j = hastaEscena("out-telemetria", RUTA_REFUGIO);
    const enviado = pulsar(j, "enviar").partida;
    const llegada = enviado.efectosPendientes.find((e) => e.descripcionKey === "causa.enviar_telemetria")!;
    expect(llegada.aplicaEnTick - enviado.tick).toBe(3);
  });

  it("ruta escudo: sube el escudo en vez de refugiarse y se gana", () => {
    const { fin } = jugarExtra(RUTA_ESCUDO);
    expect(fin).toMatchObject({ fase: "resultado", partida: { resultado: "exito" } });
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "subir_escudo")).toBe(true);
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "refugiarse")).toBe(false);
  });

  it("ruta sin panel: el micrometeorito pasa lejos de la nave y no hay daño", () => {
    const { vistas, fin } = jugarExtra(RUTA_LEJOS);
    expect(fin).toMatchObject({ fase: "resultado", partida: { resultado: "exito" } });
    expect(vistas).toContain("out-micro-lejos");
    expect(vistas).not.toContain("out-micro-panel");
    expect(modulosColocados(fin.partida).sort()).toEqual(["bateria", "reciclador_agua"]);
  });

  it("ruta aguanta: el panel queda a la mitad y la misión se gana igual", () => {
    const { fin } = jugarExtra(RUTA_AGUANTA);
    expect(fin).toMatchObject({ fase: "resultado", partida: { resultado: "exito" } });
    expect(fin.partida.equipos.panel_solar).toBe("averiado");
  });

  it("las tres rutas y las tres salidas del dilema dejan estados distintos", () => {
    const finales = [RUTA_REFUGIO, RUTA_AGUANTA, RUTA_LEJOS].map((r) => jugarExtra(r).fin.partida);
    expect(new Set(finales.map((p) => JSON.stringify(p.recursos))).size).toBe(3);
    const salidas = ["refugio_con_provisiones", "subir_escudo", "aguantar"].map((o) => jugarExtra({ ...RUTA_REFUGIO, "out-dilema": o }).fin.partida);
    expect(new Set(salidas.map((p) => JSON.stringify(p.recursos))).size).toBe(3);
    // La zona de la nave cambia el aterrizaje (tres estados distintos).
    const zonas = ["cabina", "centro", "fondo"].map((z) => {
      const j = pulsar(pulsar(pulsar(empezarCapitulo(empezarExtra(GUARDADO, "outpost-sorpresa", DEFAULT_SETTINGS)!), "ok"), "ok"), z);
      return JSON.stringify([j.partida.recursos, j.partida.efectosPendientes.map((e) => [e.recurso, e.delta])]);
    });
    expect(new Set(zonas).size).toBe(3);
  });

  it("una mala combinación pierde sin castigo oculto: el motivo lo dice y la misión se repite", () => {
    const { fin } = jugarExtra(RUTA_SIN_ENERGIA);
    expect(fin).toMatchObject({ fase: "resultado", partida: { resultado: "fallo" } });
    expect(motivoDe(fin.partida)).toMatch(/^juego\.motivo\./);
    expect(estadoTarjeta(vistaDe(fin), "en").tipo).toBe("fallo");
    expect(continuar(fin, DEFAULT_SETTINGS)).toMatchObject({ fase: "tarjeta", capitulo: CAPITULOS.length + 2, intento: 1 });
  });

  it("el guion valida: pasos en orden, última escena espera a la Tierra, 1 a 3 respuestas y la vista las acepta", () => {
    expect(validarCapitulo(extraOutpost).escenas).toHaveLength(EXTRA.escenas.length);
    const pasos = EXTRA.escenas.map((e) => e.paso);
    expect(pasos).toEqual([...pasos].sort((x, y) => x - y));
    expect(EXTRA.escenas.at(-1)!.respuestas.map((r) => r.hace.tipo)).toEqual(["esperar-final"]);
    expect(EXTRA.escenas.every((e) => e.respuestas.length >= 1 && e.respuestas.length <= 3)).toBe(true);
    for (const e of EXTRA.escenas) expect(() => estadoDialogo(e, "es")).not.toThrow();
  });
});

describe("Extra · Puesto sorpresa: micrometeorito (mala suerte)", () => {
  it("con el panel colocado lo avería; reparar, salida o dejarlo a la mitad cuestan distinto", () => {
    const j = hastaEscena("out-micro-panel", RUTA_REFUGIO);
    expect(j.partida.equipos.panel_solar).toBe("averiado");
    expect(escenaActual(j).respuestas.map((r) => r.id)).toEqual(["reparar", "salida", "medio"]);
    // Igual que en la Luna: ⚡ −7 = aporte del panel (14, MODULOS) × (1 − rendimientoPanel 0,5 de la misión).
    expect(MISION_OUTPOST_SORPRESA.eventoPolvo.rendimientoPanel).toBe(0.5);
    expect(perdidaPanelMedio(MISION_OUTPOST_SORPRESA)).toBe(7);
    // La salida es la de la misión (eventoPolvo.limpiar): 🛡 −12, 🫁 −5 y ⚡ +15 con retraso.
    expect(MISION_OUTPOST_SORPRESA.eventoPolvo.limpiar).toEqual({ tipo: "salida_exterior", objetivo: "panel_solar" });
    expect(costoDeExtra("panel-salida", MISION_OUTPOST_SORPRESA)).toEqual({ energia: 15, soporte_vital: -5, blindaje: -12 });
    for (const id of ["reparar", "salida"]) expect(pulsar(j, id).partida.equipos.panel_solar).toBe("ok");
    expect(pulsar(j, "medio").partida.equipos.panel_solar).toBe("averiado");
    const hace = (id: string) => escenaActual(j).respuestas.find((r) => r.id === id)!.hace;
    expect(partesDeCosto(j, hace("medio"), "en")).toHaveLength(1);
    expect(partesDeCosto(j, hace("salida"), "en").length).toBeGreaterThanOrEqual(2);
    expect(partesDeCosto(j, hace("reparar"), "en").length).toBeGreaterThanOrEqual(2);
  });

  it("las acciones de salida y de la mitad se rechazan si el panel no está averiado", () => {
    const j = hastaEscena("out-micro-panel", RUTA_REFUGIO);
    const sano = { ...j, partida: { ...j.partida, equipos: { ...j.partida.equipos, panel_solar: "ok" as const } } };
    expect(responder(sano, "medio").rechazada).toBe(true);
    expect(responder(sano, "salida").rechazada).toBe(true);
  });
});

describe("Extra · Puesto sorpresa: variedad (la tormenta no repite la de C1)", () => {
  it("con cualquier semilla, incluida la dorada, la tormenta del outpost es del grupo SEP y distinta de la de C1", () => {
    const sep = gruposDeTormenta().c1;
    const vistas = new Set<string>();
    for (const semilla of SEMILLAS) {
      const outpost = tormentaDeOutpost(semilla);
      expect(outpost, semilla).not.toBe(tormentaDeCapitulo("c1", semilla));
      expect(sep, semilla).toContain(outpost);
      expect(tormentaDeOutpost(semilla)).toBe(outpost);
      vistas.add(outpost);
    }
    expect(vistas.size).toBeGreaterThanOrEqual(3);
    // La dorada: C1 cuenta Gannon, así que el outpost cuenta otra.
    expect(tormentaDeCapitulo("c1", SEMILLA_DORADA)).toBe(MISION_OUTPOST_SORPRESA.tormentaId);
    expect(tormentaDeOutpost(SEMILLA_DORADA)).not.toBe(MISION_OUTPOST_SORPRESA.tormentaId);
  });

  it("la partida usa esa tormenta (la de C1 de su guardado no se repite) y la misión del motor no se muta", () => {
    for (const semilla of SEMILLAS.slice(0, 12)) {
      const guardado = { ...GUARDADO, semilla };
      const inicio = empezarExtra(guardado, "outpost-sorpresa", DEFAULT_SETTINGS)!;
      expect(inicio.partida.tormenta?.id, semilla).toBe(tormentaDeOutpost(semilla));
      expect(inicio.partida.tormenta?.id, semilla).not.toBe(tormentaDeCapitulo("c1", semilla));
    }
    expect(MISION_OUTPOST_SORPRESA.tormentaId).toBe("2024-05-10-gannon");
    // C1 y C2 siguen contando la suya con la misma semilla.
    const c1 = nuevoJuego(DEFAULT_SETTINGS, "semilla-3");
    expect(c1.partida.tormenta?.id).toBe(tormentaDeCapitulo("c1", "semilla-3"));
  });

  it("la fuente del aviso y la de las partículas son las de la tormenta de la partida, con cifras del dataset", () => {
    for (const semilla of ["semilla-1", "semilla-2", "semilla-5", "semilla-8", "semilla-13"]) {
      const j = hastaEscena("out-aviso", RUTA_ESCUDO, { ...GUARDADO, semilla });
      const id = j.partida.tormenta!.id;
      const curada = curadaDe(id);
      const flr = curada.fases.find((f) => f.tipo === "FLR")!;
      const cme = curada.fases.find((f) => f.tipo === "CME")!;
      const sep = curada.fases.find((f) => f.tipo === "SEP")!;
      const aviso = escenaActual(j);
      expect(aviso.urlFuente, id).toBe(flr.url);
      expect(aviso.fuente, id).toBe(`extra.outpost.fuente.${id}`);
      expect(traducir("en", aviso.fuente!), id).toContain(flr.claseGoes);
      expect(traducir("en", aviso.fuente!), id).toContain(new Intl.NumberFormat("en").format(cme.velocidadKmS!));
      expect(traducir("es", aviso.fuente!), id).toContain(String(cme.velocidadKmS));
      expect(traducir("es", aviso.fuente!), id).toContain(flr.claseGoes!.replace(".", ","));
      const particulas = escenaActual(pulsar(j, "ok"));
      expect(particulas.id).toBe("out-vera");
      expect(particulas.urlFuente, id).toBe(sep.url);
      expect(sep.observadoEn, id).toBe("Tierra");
    }
  });

  it("cada tormenta posible tiene su fuente en EN y ES con la fecha, la clase y la nube del dataset", () => {
    for (const id of gruposDeTormenta().c1) {
      const curada = curadaDe(id);
      expect(curada, id).toBeDefined();
      const flr = curada.fases.find((f) => f.tipo === "FLR")!;
      const cme = curada.fases.find((f) => f.tipo === "CME")!;
      for (const idioma of IDIOMAS) expect(existe(`extra.outpost.fuente.${id}`, idioma), `${idioma} ${id}`).toBe(true);
      const texto = traducir("en", `extra.outpost.fuente.${id}`);
      expect(texto).toContain(flr.claseGoes);
      expect(texto).toContain(new Intl.NumberFormat("en").format(cme.velocidadKmS!));
      const dia = String(Number(flr.hora.slice(8, 10)));
      expect(texto).toContain(` ${dia}, ${flr.hora.slice(0, 4)}`);
    }
  });
});

describe("Extra · Puesto sorpresa: datos reales", () => {
  it("la tarjeta de Artemis I sale en la sorpresa con las cifras de artemis.json, y no se repite si C1 ya la mostró", () => {
    const t = tarjetaDeEscenaExtra("out-sorpresa")!;
    const v = (n: string) => t.valores.find((x) => x.nombre === n)!.valor;
    expect(t.id).toBe("artemis-i");
    expect([v("mediana"), v("pico"), v("veces")]).toEqual([artemisJson.medianaCrucero, artemisJson.pico.valor, artemisJson.vecesPicoSobreCrucero]);
    expect(t.fuente.url).toBe(artemisJson.fuente.url);
    const texto = textosDeTarjeta(t, "en").texto;
    expect(texto).toContain("16.68");
    expect(texto).toContain("8,012.58");
    expect(tarjetaDeEscenaExtra("out-sorpresa", { vistas: ["artemis-i"] })).toBeNull();
    expect(tarjetaDeEscenaExtra("out-sorpresa", { vistas: ["luna-2024-05-10-gannon"] })!.id).toBe("artemis-i");
    expect(tarjetaDeEscenaExtra("out-dilema")).toBeNull();
  });

  it("el refugio de Orion cita la página de NASA de data/ y no inventa números", () => {
    const e = EXTRA.escenas.find((x) => x.id === "out-nia")!;
    expect(e.fuente).toBe("fuente.nasa.orionRefugio");
    expect(e.urlFuente).toBe("https://www.nasa.gov/missions/artemis/orion/scientists-and-engineers-evaluate-orion-radiation-protection-plan/");
    for (const idioma of IDIOMAS) for (const clave of ["extra.outpost.refugio", "extra.outpost.particulas", "extra.outpost.telemetria"]) expect(traducir(idioma, clave), clave).not.toMatch(/\d/);
    for (const x of EXTRA.escenas) if (x.urlFuente) expect(x.urlFuente, x.id).toMatch(/^https:\/\//);
  });

  it("las voces de agents/ llegan por tripulacion.ts: Orion, zonas de la nave, micrometeorito y la cifra de CRaTER solo si es honesta", () => {
    const sorpresa = vocesSorpresaOutpost();
    expect(sorpresa.flatMap((v) => v.lineas.map((l) => l.clave))).toEqual(expect.arrayContaining(["agentes.outpost.sorpresa", "agentes.outpost.leccion", "agentes.outpost.orion"]));
    expect(sorpresa.find((v) => v.lineas.some((l) => l.clave === "agentes.outpost.orion"))!.fuente).toMatchObject({ url: artemisJson.fuente.url });
    const zonas = consejosDeZonasNave();
    expect(zonas.map((v) => v.hablante)).toEqual(["nia", "tess", "iris"]);
    const juego = hastaEscena("out-vera", RUTA_REFUGIO);
    const dilema = MISION_OUTPOST_SORPRESA.dilemaPaso6.opciones;
    const voces = opinionesOutpost(juego.partida, dilema);
    const claves = voces.flatMap((v) => v.lineas.map((l) => l.clave));
    expect(voces.length).toBeGreaterThanOrEqual(3);
    expect(claves).toContain("agentes.outpost.dilema.doctora");
    expect(claves).toContain("agentes.outpost.dilema.ingeniera");
    // La tormenta de la partida no es Gannon: su fondo de CRaTER no era tranquilo, así que no hay cifra.
    expect(claves).not.toContain("agentes.outpost.tormenta.doctora");
    // Con Gannon (fondo tranquilo, ×206) la Doctora da la cifra y dice que se midió en órbita lunar.
    const conGannon = { ...partidaDeMision(MISION_OUTPOST_SORPRESA, "gannon"), tick: MISION_OUTPOST_SORPRESA.tickTormenta };
    expect(conGannon.tormenta?.id).toBe(curadaGannon.id);
    const vocesGannon = opinionesOutpost(conGannon, dilema).flatMap((v) => v.lineas);
    expect(vocesGannon.find((l) => l.clave === "agentes.outpost.tormenta.doctora")!.vars).toEqual({ factor: 206 });
    for (const clave of [...claves, ...vocesGannon.map((l) => l.clave), ...sorpresa.flatMap((v) => v.lineas.map((l) => l.clave)), ...zonas.flatMap((v) => v.lineas.map((l) => l.clave))])
      for (const idioma of IDIOMAS) expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
    expect(vocesMicrometeorito(juego.partida, MISION_OUTPOST_SORPRESA)).toEqual([]);
    const golpeado = hastaEscena("out-micro-panel", RUTA_REFUGIO).partida;
    expect(vocesMicrometeorito(golpeado, MISION_OUTPOST_SORPRESA).flatMap((v) => v.lineas.map((l) => l.clave))).toContain("agentes.luna_sur.micrometeorito.alerta");
  });
});

describe("Extra · Puesto sorpresa: textos y guardado", () => {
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
      "juego.capitulo.c9", "juego.capitulo.c9.inicio", "juego.capitulo.c9.exito", "juego.capitulo.c9.fallo",
      ...MISION_OUTPOST_SORPRESA.pasos.map((p) => p.tituloKey),
    ]);
    for (const clave of claves) for (const idioma of IDIOMAS) {
      expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
      expect(palabras(traducir(idioma, clave)), `${idioma} ${clave}`).toBeLessThanOrEqual(12);
    }
    for (const e of EXTRA.escenas) if (e.fuente) for (const idioma of IDIOMAS) expect(existe(e.fuente, idioma), `${idioma} ${e.fuente}`).toBe(true);
    expect(traducir("es", "juego.capitulo.linea", { n: 9, tituloKey: "juego.capitulo.c9" })).toBe("Capítulo 9: Puesto sorpresa: la nave del espacio profundo");
  });

  it("cada zona, módulo y opción del dilema sale de la misión", () => {
    const hechos = EXTRA.escenas.flatMap((e) => e.respuestas.map((r) => r.hace));
    for (const h of hechos) {
      if (h.tipo === "aterrizar") expect(MISION_OUTPOST_SORPRESA.sitiosCandidatos.map((s) => s.id as string)).toContain(h.sitio);
      if (h.tipo === "modulo") expect(MISION_OUTPOST_SORPRESA.modulosDisponibles as readonly string[]).toContain(h.modulo);
    }
    expect(hechos.flatMap((h) => (h.tipo === "dilema" ? [h.opcion] : []))).toEqual(MISION_OUTPOST_SORPRESA.dilemaPaso6.opciones.map((o) => o.id));
    expect(hechos.flatMap((h) => (h.tipo === "aterrizar" ? [h.sitio] : [])).sort()).toEqual(MISION_OUTPOST_SORPRESA.sitiosCandidatos.map((s) => s.id as string).sort());
  });

  it("se guarda y se recupera a mitad de la misión; un índice inexistente no sirve y el guardado del Final sigue igual", () => {
    let j = empezarCapitulo(empezarExtra(GUARDADO, "outpost-sorpresa", DEFAULT_SETTINGS)!);
    for (let i = 0; i < 6; i++) j = pulsar(j, escenaActual(j).respuestas[0]!.id);
    const memoria: Record<string, string> = {};
    const almacen = { setItem: (k: string, v: string) => { memoria[k] = v; }, getItem: (k: string) => memoria[k] ?? null };
    guardar(almacen, j);
    const vuelto = cargar(almacen)!;
    expect(vuelto).not.toBeNull();
    expect(vuelto.capitulo).toBe(CAPITULOS.length + 2);
    expect(escenaActual(vuelto).id).toBe(escenaActual(j).id);
    expect(vuelto.partida.tormenta?.id).toBe(j.partida.tormenta?.id);
    expect(misionesExtraDesbloqueadas(vuelto)).toEqual([...MISIONES_EXTRA]);
    memoria[CLAVE_PARTIDA] = JSON.stringify({ ...JSON.parse(memoria[CLAVE_PARTIDA]!), capitulo: CAPITULOS.length + CAPITULOS_EXTRA.length, escena: 0 });
    expect(cargar(almacen)).toBeNull();
    guardar(almacen, GUARDADO);
    expect(cargar(almacen)).toMatchObject({ capitulo: 5 });
  });

  it("perder la misión la repite con el intento siguiente y conserva el desbloqueo", () => {
    const j = empezarCapitulo(empezarExtra(GUARDADO, "outpost-sorpresa", DEFAULT_SETTINGS)!);
    const perdida: Juego = { ...j, partida: { ...j.partida, resultado: "fallo" }, fase: "resultado" };
    const otra = continuar(perdida, DEFAULT_SETTINGS);
    expect(otra).toMatchObject({ fase: "tarjeta", capitulo: CAPITULOS.length + 2, intento: 1 });
    expect(misionesExtraDesbloqueadas(otra)).toEqual([...MISIONES_EXTRA]);
  });
});
