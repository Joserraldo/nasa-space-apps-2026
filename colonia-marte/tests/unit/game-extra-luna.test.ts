import { describe, expect, it } from "vitest";
import curada from "../../../data/curated/2017-09-10-x82.json";
import lunaJson from "../../../data/ciencia/luna.json";
import terrenoJson from "../../../data/terreno/luna-polo-sur/luna-polo-sur.json";
import extraLuna from "../../data/story/extra-luna-sur.json";
import en from "../../data/story/i18n/extra-luna-sur-en.json";
import es from "../../data/story/i18n/extra-luna-sur-es.json";
import { MISION_LUNA_POLO_SUR, MISION_LUNA_VISIBLE, MISION_OUTPOST_SORPRESA } from "../../../missions/src/index";
import { estadoDialogo, estadoTarjeta, motivoDe } from "../../src/game/adaptador";
import { empezarExtra, indiceDeExtra, listaDeExtras, tarjetaDeEscenaExtra } from "../../src/game/extras";
import { perdidaPanelMedio, sitioSugeridoLuna } from "../../src/game/extras-reglas";
import {
  continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, partesDeCosto, responder, vistaDe, type Juego,
} from "../../src/game/flujo";
import { MISIONES_EXTRA, misionesExtraDesbloqueadas } from "../../src/game/final-familias";
import { cargar, CLAVE_PARTIDA, guardar } from "../../src/game/guardado";
import { capituloEn, CAPITULOS, CAPITULOS_EXTRA, esIndiceExtra, validarCapitulo } from "../../src/game/historia";
import { existe, traducir } from "../../src/game/i18n";
import { modulosColocados, SEMILLA_DORADA } from "../../src/game/motor";
import { SALAS } from "../../src/game/salas";
import { tarjetaLunaMarte, textosDeTarjeta } from "../../src/game/tarjetas";
import { opinionesLunaSur, vocesMicrometeorito, vozControlLuna } from "../../src/game/tripulacion";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

const IDIOMAS = ["en", "es"] as const;
const EXTRA = CAPITULOS_EXTRA[0]!;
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

/** Las dos rutas pedidas. A: sol, panel, repara, vuelve al refugio. B: sombra, sin panel, expedición al hielo. */
const RUTA_REFUGIO: Record<string, string> = {
  "luna-zona": "sol", "luna-sitio-sol": "nobile", "luna-modulo1": "panel_solar", "luna-modulo2": "bateria",
  "luna-micro-panel": "reparar", "luna-iris": "revisar", "luna-dilema": "volver_al_refugio",
};
const RUTA_EXPEDICION: Record<string, string> = {
  "luna-zona": "sombra", "luna-sitio-sombra": "faustini", "luna-modulo1": "reciclador_agua", "luna-modulo2": "bateria",
  "luna-iris": "revisar", "luna-dilema": "terminar_expedicion",
};
/** Una combinación que cuesta demasiada energía: Shackleton, Iris reparada y la expedición dejan la ⚡ en cero. */
const RUTA_SIN_ENERGIA: Record<string, string> = { ...RUTA_EXPEDICION, "luna-sitio-sombra": "shackleton", "luna-modulo2": "invernadero", "luna-iris": "reparar" };

function jugarExtra(elecciones: Record<string, string>, guardado: Juego = GUARDADO) {
  const inicio = empezarExtra(guardado, "luna-polo-sur", DEFAULT_SETTINGS)!;
  const vistas: string[] = [];
  const fin = seguir(empezarCapitulo(inicio), elecciones, vistas);
  return { inicio, vistas, fin };
}

function hastaEscena(id: string, elecciones: Record<string, string>): Juego {
  let j = empezarCapitulo(empezarExtra(GUARDADO, "luna-polo-sur", DEFAULT_SETTINGS)!);
  while (escenaActual(j).id !== id) j = pulsar(j, elecciones[escenaActual(j).id] ?? escenaActual(j).respuestas[0]!.id);
  return j;
}

describe("Extra · Polo sur de la Luna: puerta y registro", () => {
  it("bloqueada sin el Final completo, y ningún capítulo ni el guardado cambian", () => {
    expect(empezarExtra(null, "luna-polo-sur", DEFAULT_SETTINGS)).toBeNull();
    expect(empezarExtra(undefined, "luna-polo-sur", DEFAULT_SETTINGS)).toBeNull();
    // Final empezado pero sin terminar: no abre nada.
    const sinTerminar = { ...GUARDADO, colonia: { ...GUARDADO.colonia!, final: { ...GUARDADO.colonia!.final!, completo: false } } };
    expect(misionesExtraDesbloqueadas(sinTerminar)).toEqual([]);
    expect(empezarExtra(sinTerminar, "luna-polo-sur", DEFAULT_SETTINGS)).toBeNull();
    expect(listaDeExtras(sinTerminar).every((e) => !e.desbloqueada)).toBe(true);
    expect(CAPITULOS.map((c) => c.capitulo)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(CAPITULOS_EXTRA.map((c) => c.capitulo)).toEqual([7]);
  });

  it("con el Final completo se abre solo esa extra; las otras dos están desbloqueadas pero sin historia", () => {
    const lista = listaDeExtras(GUARDADO);
    expect(lista.map((e) => e.id)).toEqual([...MISIONES_EXTRA]);
    expect(lista.map((e) => e.desbloqueada)).toEqual([true, true, true]);
    expect(lista.map((e) => e.jugable)).toEqual([true, false, false]);
    expect(lista.map((e) => e.nombreKey)).toEqual([MISION_LUNA_POLO_SUR.nombreKey, MISION_LUNA_VISIBLE.nombreKey, MISION_OUTPOST_SORPRESA.nombreKey]);
    for (const { nombreKey } of lista) for (const idioma of IDIOMAS) expect(existe(nombreKey, idioma), `${idioma} ${nombreKey}`).toBe(true);
    expect(empezarExtra(GUARDADO, "luna-lado-visible", DEFAULT_SETTINGS)).toBeNull();
    expect(empezarExtra(GUARDADO, "outpost-sorpresa", DEFAULT_SETTINGS)).toBeNull();
    expect(empezarExtra(GUARDADO, "no-existe", DEFAULT_SETTINGS)).toBeNull();
    const inicio = empezarExtra(GUARDADO, "luna-polo-sur", DEFAULT_SETTINGS)!;
    expect(inicio).toMatchObject({ fase: "tarjeta", capitulo: CAPITULOS.length, escena: 0, intento: 0, partida: { sitio: "luna_polo_sur", resultado: "en_curso" } });
    expect(indiceDeExtra("luna-polo-sur")).toBe(CAPITULOS.length);
    expect(esIndiceExtra(inicio.capitulo)).toBe(true);
    expect(esIndiceExtra(CAPITULOS.length - 1)).toBe(false);
    expect(capituloEn(inicio.capitulo)).toBe(EXTRA);
    // Conserva lo que el Final necesita para que las otras extras sigan abiertas y los recuerdos sigan vivos.
    expect(misionesExtraDesbloqueadas(inicio)).toEqual([...MISIONES_EXTRA]);
    expect(inicio.viaje).toEqual(GUARDADO.viaje);
  });
});

describe("Extra · Polo sur de la Luna: recorridos", () => {
  it("ruta refugio: pasos de la misión en orden, salas existentes, victoria y fin del juego", () => {
    const { vistas, fin } = jugarExtra(RUTA_REFUGIO);
    expect(fin).toMatchObject({ fase: "resultado", capitulo: CAPITULOS.length, partida: { resultado: "exito" } });
    expect(vistas).toEqual([
      "luna-satelite", "luna-ruta", "luna-zona", "luna-sitio-sol", "luna-modulo1", "luna-modulo2", "luna-micro-panel", "luna-aviso",
      "luna-nia", "luna-tess", "luna-vera", "luna-iris", "luna-dilema", "luna-telemetria", "luna-respuesta",
    ]);
    const escenas = vistas.map((id) => EXTRA.escenas.find((e) => e.id === id)!);
    expect([...new Set(escenas.map((e) => e.paso))]).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const e of escenas) expect(Object.keys(SALAS), e.id).toContain(e.sala);
    expect(new Set(escenas.map((e) => e.sala))).toEqual(new Set(["colonia-exterior", "colonia-refugio", "colonia-comunicaciones"]));
    expect(modulosColocados(fin.partida).sort()).toEqual(["bateria", "panel_solar"]);
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "refugiarse")).toBe(true);
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "enviar_telemetria")).toBe(true);
    // La tarjeta de resultado y el fin del juego (las extras no encadenan otro capítulo).
    expect(estadoTarjeta(vistaDe(fin), "en").capitulo).toBe("Chapter 7: Moon South Pole");
    expect(estadoTarjeta(vistaDe(fin), "es").texto).toBe("La Tierra recibió tu informe. ¡Buen trabajo, tripulación!");
    expect(continuar(fin, DEFAULT_SETTINGS).fase).toBe("terminado");
  });

  it("ruta expedición: sitio oscuro, sin panel y el viaje al hielo", () => {
    const { vistas, fin } = jugarExtra(RUTA_EXPEDICION);
    expect(fin).toMatchObject({ fase: "resultado", partida: { resultado: "exito" } });
    expect(vistas).toContain("luna-sitio-sombra");
    expect(vistas).not.toContain("luna-sitio-sol");
    // Sin panel solar, el micrometeorito cae lejos de la base.
    expect(vistas).toContain("luna-micro-lejos");
    expect(vistas).not.toContain("luna-micro-panel");
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "salida_exterior")).toBe(true);
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "refugiarse")).toBe(false);
    expect(modulosColocados(fin.partida).sort()).toEqual(["bateria", "reciclador_agua"]);
  });

  it("una mala combinación pierde sin castigo oculto: se queda sin energía y el motivo lo dice", () => {
    const { fin } = jugarExtra(RUTA_SIN_ENERGIA);
    expect(fin).toMatchObject({ fase: "resultado", partida: { resultado: "fallo" } });
    expect(fin.partida.recursos.energia).toBe(0);
    expect(motivoDe(fin.partida)).toBe("juego.motivo.energia");
    expect(fin.partida.causas.some((c) => c.accion?.tipo === "reparar" && c.accion.equipo === "ia_base")).toBe(true);
    expect(estadoTarjeta(vistaDe(fin), "en").tipo).toBe("fallo");
    expect(continuar(fin, DEFAULT_SETTINGS)).toMatchObject({ fase: "tarjeta", capitulo: CAPITULOS.length, intento: 1 });
  });

  it("las dos rutas terminan en estados distintos: sitio, módulos y dilema dejan huella", () => {
    const a = jugarExtra(RUTA_REFUGIO).fin.partida;
    const b = jugarExtra(RUTA_EXPEDICION).fin.partida;
    expect(a.recursos).not.toEqual(b.recursos);
    expect(a.causas.map((c) => c.descripcionKey)).not.toEqual(b.causas.map((c) => c.descripcionKey));
  });

  it("las tres salidas del dilema dejan tres estados distintos", () => {
    const finales = ["volver_al_refugio", "terminar_expedicion", "subir_escudo"].map((opcion) =>
      jugarExtra({ ...RUTA_REFUGIO, "luna-dilema": opcion }).fin.partida);
    expect(new Set(finales.map((p) => JSON.stringify(p.recursos))).size).toBe(3);
  });

  it("el guion valida: pasos en orden, última escena espera a la Tierra y la vista acepta cada respuesta", () => {
    expect(validarCapitulo(extraLuna).escenas).toHaveLength(EXTRA.escenas.length);
    const pasos = EXTRA.escenas.map((e) => e.paso);
    expect(pasos).toEqual([...pasos].sort((x, y) => x - y));
    expect(EXTRA.escenas.at(-1)!.respuestas.map((r) => r.hace.tipo)).toEqual(["esperar-final"]);
    expect(EXTRA.escenas.every((e) => e.respuestas.length >= 1 && e.respuestas.length <= 3)).toBe(true);
    for (const e of EXTRA.escenas) expect(() => estadoDialogo(e, "es")).not.toThrow();
  });
});

describe("Extra · Polo sur de la Luna: micrometeorito (mala suerte)", () => {
  it("con el panel colocado lo avería; reparar usa la acción del motor y dejarlo a la mitad cuesta ⚡ -7", () => {
    const j = hastaEscena("luna-micro-panel", RUTA_REFUGIO);
    expect(j.partida.equipos.panel_solar).toBe("averiado");
    expect(escenaActual(j).respuestas.map((r) => r.id)).toEqual(["reparar", "medio"]);
    // -7 = lo que da el panel (14, MODULOS) por (1 - rendimientoPanel 0,5 de la misión).
    expect(MISION_LUNA_POLO_SUR.eventoPolvo.rendimientoPanel).toBe(0.5);
    expect(perdidaPanelMedio()).toBe(7);
    expect(pulsar(j, "reparar").partida.equipos.panel_solar).toBe("ok");
    const aguantado = pulsar(j, "medio");
    expect(aguantado.partida.equipos.panel_solar).toBe("averiado");
    const perdida = [...aguantado.partida.efectosPendientes, ...aguantado.partida.causas].filter((e) => e.descripcionKey === "causa.extra.panel_medio");
    expect(perdida.map((e) => [e.recurso, "delta" in e ? e.delta : undefined])).toEqual([["energia", -7]]);
    // Las flechas de cada salida: dejarlo a la mitad solo baja la energía; reparar cambia más medidores.
    const hace = (id: string) => escenaActual(j).respuestas.find((r) => r.id === id)!.hace;
    expect(partesDeCosto(j, hace("medio"), "en")).toHaveLength(1);
    expect(partesDeCosto(j, hace("reparar"), "en").length).toBeGreaterThanOrEqual(2);
    for (const idioma of IDIOMAS) expect(existe("causa.extra.panel_medio", idioma)).toBe(true);
  });

  it("sin panel cae lejos de la base y no daña nada", () => {
    const j = hastaEscena("luna-micro-lejos", RUTA_EXPEDICION);
    expect(j.partida.equipos.panel_solar).not.toBe("averiado");
  });

  it("la acción extra se rechaza si el panel no está averiado", () => {
    const j = hastaEscena("luna-micro-panel", RUTA_REFUGIO);
    const sano = { ...j, partida: { ...j.partida, equipos: { ...j.partida.equipos, panel_solar: "ok" as const } } };
    expect(responder(sano, "medio").rechazada).toBe(true);
  });
});

describe("Extra · Polo sur de la Luna: variedad", () => {
  it("la semilla cambia el sitio que resalta el satélite; la misma semilla, el mismo", () => {
    const semillas = Array.from({ length: 40 }, (_, i) => `semilla-${i}`);
    const vistos = new Set(semillas.map(sitioSugeridoLuna));
    expect(vistos.size).toBeGreaterThanOrEqual(3);
    const ofrecidos = MISION_LUNA_POLO_SUR.sitiosCandidatos.map((s) => s.id as string);
    for (const id of vistos) expect(ofrecidos).toContain(id);
    expect(sitioSugeridoLuna("x")).toBe(sitioSugeridoLuna("x"));
    const lineaDe = (semilla: string) => {
      const j = empezarCapitulo(empezarExtra({ ...GUARDADO, semilla }, "luna-polo-sur", DEFAULT_SETTINGS)!);
      return escenaActual(pulsar(j, "ok")).linea;
    };
    const lineas = semillas.map(lineaDe);
    lineas.forEach((linea, i) => expect(linea).toBe(`extra.luna.ruta.${sitioSugeridoLuna(semillas[i]!)}`));
    expect(new Set(lineas).size).toBeGreaterThanOrEqual(3);
    for (const linea of lineas) for (const idioma of IDIOMAS) expect(existe(linea, idioma), `${idioma} ${linea}`).toBe(true);
  });

  it("el sitio elegido cambia el aterrizaje, y lo que dice cada línea es cierto en los datos del terreno", () => {
    const elegir = (zona: string, sitio: string) => {
      let j = empezarCapitulo(empezarExtra(GUARDADO, "luna-polo-sur", DEFAULT_SETTINGS)!);
      j = pulsar(pulsar(j, "ok"), "ok");
      return pulsar(pulsar(j, zona), sitio).partida;
    };
    const estados = [["sol", "nobile"], ["sol", "malapert"], ["sombra", "shackleton"], ["sombra", "faustini"]].map(([z, s]) => elegir(z!, s!));
    expect(new Set(estados.map((p) => JSON.stringify([p.recursos, p.efectosPendientes.map((e) => [e.recurso, e.delta])]))).size).toBe(4);
    // Hechos de data/terreno/luna-polo-sur (Moon Trek) que sostienen las líneas «El satélite ve ...».
    const sitios = terrenoJson.sitios.filter((s) => ["nobile", "malapert", "shackleton", "faustini"].includes(s.id));
    const mejor = (f: (s: (typeof sitios)[number]) => number) => sitios.reduce((a, b) => (f(b) > f(a) ? b : a)).id;
    expect(mejor((s) => s.puntajes.luz ?? 0)).toBe("nobile");
    expect(mejor((s) => s.puntajes.plano ?? 0)).toBe("faustini");
    expect(mejor((s) => s.pendienteGrados)).toBe("malapert");
    expect(mejor((s) => s.hieloSombra.senalHielo.puntosEnRecuadro)).toBe("shackleton");
    expect(sitios.find((s) => s.id === "nobile")!.hieloSombra.senalHielo.puntosEnRecuadro).toBe(0);
    expect(sitios.find((s) => s.id === "faustini")!.hieloSombra.sombraPermanenteLola.fraccion).toBe(1);
    expect(sitios.find((s) => s.id === "shackleton")!.puntajes.luz).toBeLessThanOrEqual(0.01);
  });
});

describe("Extra · Polo sur de la Luna: datos reales", () => {
  const crater = lunaJson.mediciones.find((m) => m.id === MISION_LUNA_POLO_SUR.tormentaId)!;

  it("la tarjeta de la pieza 11 trae las cifras de CRaTER de luna.json y las de Curiosity de la tormenta curada", () => {
    const t = tarjetaLunaMarte()!;
    const v = (n: string) => t.valores.find((x) => x.nombre === n)!.valor;
    expect([v("lunaFondo"), v("lunaPico"), v("lunaFactor")]).toEqual([722.2, 19481.6, 27]);
    expect([v("lunaFondo"), v("lunaPico"), v("lunaFactor")]).toEqual([crater.fondo, crater.pico, crater.factor]);
    expect(v("marteFactor")).toBe(2.3);
    expect(v("marteFactor")).toBe(curada.medicionMarte.factor);
    expect(crater.fondoTranquilo).toBe(false);
    expect(t.fuente.url).toBe(crater.url);
    expect(t.fuenteAparte!.url).toBe(curada.medicionMarte.url);
    expect(MISION_LUNA_POLO_SUR.tormentaId).toBe(curada.id);
    const textoEn = textosDeTarjeta(t, "en");
    expect(textoEn.texto).toContain("722.2");
    expect(textoEn.texto).toContain("19,481.6");
    expect(textoEn.texto).toContain("27 times");
    expect(textoEn.texto).toContain("2.3 times");
    expect(textoEn.texto).toContain("orbiting the Moon");
    expect(textoEn.fuenteAparte!.url).toBe(curada.medicionMarte.url);
    const textoEs = textosDeTarjeta(t, "es");
    expect(textoEs.texto).toContain("19.481,6");
    expect(textoEs.texto).toContain("2,3 veces");
    expect(tarjetaLunaMarte("2024-10-10-g4")).toBeNull();
    expect(tarjetaDeEscenaExtra("luna-nia")!.id).toBe(t.id);
    expect(tarjetaDeEscenaExtra("luna-dilema")).toBeNull();
  });

  it("las fuentes de las escenas son las del dataset: DONKI (X8.2 y 2650 km/s), CRaTER, RAD y NSSDC", () => {
    const escena = (id: string) => EXTRA.escenas.find((e) => e.id === id)!;
    const flr = curada.fases.find((f) => f.tipo === "FLR")!;
    const cme = curada.fases.find((f) => f.tipo === "CME")!;
    expect(flr.claseGoes).toBe("X8.2");
    expect(cme.velocidadKmS).toBe(2650);
    expect(flr.hora.slice(0, 10)).toBe("2017-09-10");
    expect(escena("luna-aviso").urlFuente).toBe(flr.url);
    expect(traducir("en", escena("luna-aviso").fuente!)).toMatch(/X8\.2.*2,650 km\/s/);
    expect(traducir("es", escena("luna-aviso").fuente!)).toMatch(/X8,2.*2650 km\/s/);
    expect(escena("luna-nia").urlFuente).toBe(crater.url);
    expect(escena("luna-vera").urlFuente).toBe(curada.medicionMarte.url);
    expect(escena("luna-telemetria").urlFuente).toBe("https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html");
    expect(traducir("en", escena("luna-vera").linea)).toContain(String(curada.medicionMarte.factor));
    expect(escena("luna-nia").fuente).toBe("fuente.crater");
    for (const e of EXTRA.escenas) if (e.urlFuente) expect(e.urlFuente, e.id).toMatch(/^https:\/\//);
  });

  it("las voces de agents/ llegan por tripulacion.ts: CRaTER en órbita, micrometeorito y Control a un segundo", () => {
    const juego = hastaEscena("luna-nia", RUTA_REFUGIO);
    const voces = opinionesLunaSur(juego.partida, MISION_LUNA_POLO_SUR.dilemaPaso6.opciones);
    expect(voces.length).toBeGreaterThanOrEqual(3);
    const claves = voces.flatMap((v) => v.lineas.map((l) => l.clave));
    expect(claves).toContain("agentes.luna_sur.tormenta.doctora");
    expect(claves).toContain("agentes.luna_sur.tormenta.sinAire");
    expect(claves).toContain("agentes.luna_sur.tormenta.marte");
    for (const clave of claves) for (const idioma of IDIOMAS) expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
    expect(vocesMicrometeorito(juego.partida)).toEqual([]);
    const golpeado = { ...juego.partida, equipos: { ...juego.partida.equipos, panel_solar: "averiado" as const } };
    expect(vocesMicrometeorito(golpeado).flatMap((v) => v.lineas.map((l) => l.clave))).toContain("agentes.luna_sur.micrometeorito.alerta");
    expect(vozControlLuna()).toMatchObject({ hablante: "control", lineas: [{ clave: "agentes.luna_sur.control.cerca" }, { clave: "agentes.luna_sur.control.costo" }] });
  });
});

describe("Extra · Polo sur de la Luna: textos y guardado", () => {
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
      // Las líneas que escoge la semilla, la tarjeta del capítulo y los objetivos de la misión.
      ...MISION_LUNA_POLO_SUR.sitiosCandidatos.map((s) => `extra.luna.ruta.${s.id}`),
      "juego.capitulo.c7", "juego.capitulo.c7.inicio", "juego.capitulo.c7.exito", "juego.capitulo.c7.fallo",
      ...MISION_LUNA_POLO_SUR.pasos.map((p) => p.tituloKey),
    ]);
    for (const clave of claves) for (const idioma of IDIOMAS) {
      expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
      expect(palabras(traducir(idioma, clave)), `${idioma} ${clave}`).toBeLessThanOrEqual(12);
    }
    // Las fuentes son rótulos de procedencia (algunos del dataset, largos): solo deben existir en los dos idiomas.
    for (const e of EXTRA.escenas) if (e.fuente) for (const idioma of IDIOMAS) expect(existe(e.fuente, idioma), `${idioma} ${e.fuente}`).toBe(true);
    expect(traducir("es", "juego.capitulo.linea", { n: 7, tituloKey: "juego.capitulo.c7" })).toBe("Capítulo 7: Polo sur de la Luna");
  });

  it("cada sitio, módulo y opción del dilema sale de la misión", () => {
    const hechos = EXTRA.escenas.flatMap((e) => e.respuestas.map((r) => r.hace));
    for (const h of hechos) {
      if (h.tipo === "aterrizar") expect(MISION_LUNA_POLO_SUR.sitiosCandidatos.map((s) => s.id as string)).toContain(h.sitio);
      if (h.tipo === "modulo") expect(MISION_LUNA_POLO_SUR.modulosDisponibles as readonly string[]).toContain(h.modulo);
    }
    const dilemas = hechos.flatMap((h) => (h.tipo === "dilema" ? [h.opcion] : []));
    expect(dilemas).toEqual(MISION_LUNA_POLO_SUR.dilemaPaso6.opciones.map((o) => o.id));
    const sitios = hechos.flatMap((h) => (h.tipo === "aterrizar" ? [h.sitio] : [])).sort();
    expect(sitios).toEqual(MISION_LUNA_POLO_SUR.sitiosCandidatos.map((s) => s.id as string).sort());
  });

  it("se guarda y se recupera a mitad de la misión; un índice inexistente no sirve y el guardado del Final sigue igual", () => {
    let j = empezarCapitulo(empezarExtra(GUARDADO, "luna-polo-sur", DEFAULT_SETTINGS)!);
    for (let i = 0; i < 6; i++) j = pulsar(j, escenaActual(j).respuestas[0]!.id);
    const memoria: Record<string, string> = {};
    const almacen = { setItem: (k: string, v: string) => { memoria[k] = v; }, getItem: (k: string) => memoria[k] ?? null };
    guardar(almacen, j);
    const vuelto = cargar(almacen)!;
    expect(vuelto).not.toBeNull();
    expect(vuelto.capitulo).toBe(CAPITULOS.length);
    expect(vuelto.escena).toBe(j.escena);
    expect(misionesExtraDesbloqueadas(vuelto)).toEqual([...MISIONES_EXTRA]);
    expect(escenaActual(vuelto).id).toBe(escenaActual(j).id);
    memoria[CLAVE_PARTIDA] = JSON.stringify({ ...JSON.parse(memoria[CLAVE_PARTIDA]!), capitulo: CAPITULOS.length + 1, escena: 0 });
    expect(cargar(almacen)).toBeNull();
    guardar(almacen, GUARDADO);
    expect(cargar(almacen)).toMatchObject({ capitulo: 5 });
  });

  it("perder la misión la repite con el intento siguiente y conserva el desbloqueo", () => {
    const j = empezarCapitulo(empezarExtra(GUARDADO, "luna-polo-sur", DEFAULT_SETTINGS)!);
    const perdida: Juego = { ...j, partida: { ...j.partida, resultado: "fallo" }, fase: "resultado" };
    const otra = continuar(perdida, DEFAULT_SETTINGS);
    expect(otra).toMatchObject({ fase: "tarjeta", capitulo: CAPITULOS.length, intento: 1 });
    expect(misionesExtraDesbloqueadas(otra)).toEqual([...MISIONES_EXTRA]);
  });
});
