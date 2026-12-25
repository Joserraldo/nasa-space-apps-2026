import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { estadoHud, estadoTarjeta } from "../../src/game/adaptador";
import {
  continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, partesDeCosto, responder, vistaDe, type Juego,
} from "../../src/game/flujo";
import { cargar, CLAVE_PARTIDA, guardar } from "../../src/game/guardado";
import { CAPITULOS } from "../../src/game/historia";
import { existe, traducir } from "../../src/game/i18n";
import { actuarSilencio, MISION_SILENCIO, partidaDeSilencio, REGLAS, RESERVAS_INICIALES, silencioVacio } from "../../src/game/silencio-c5";
import { SALAS } from "../../src/game/salas";
import { SEMILLA_DORADA } from "../../src/game/motor";
import { DESTINO_POLAR_DORADO, destinoPolar } from "../../src/game/variedad";
import { terrenoMarteNorte } from "../../src/game/puente-datos";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

const IDIOMAS = ["en", "es"] as const;
const C5 = CAPITULOS.find((c) => c.capitulo === 5)!;
const palabras = (t: string) => t.trim().split(/\s+/).length;

function pulsar(juego: Juego, id: string): Juego {
  const paso = responder(juego, id);
  expect(paso.rechazada, `${escenaActual(juego).id}:${id}`).toBe(false);
  return paso.juego;
}

/** Juega con la primera respuesta de cada escena (salvo `elecciones`); anota las escenas vistas. */
function seguir(juego: Juego, elecciones: Record<string, string> = {}, vistas: string[] = []): Juego {
  for (let pasos = 0; juego.fase === "escena" && pasos < 60; pasos++) {
    const escena = escenaActual(juego);
    vistas.push(escena.id);
    const clave = juego.confirmacion ? `${escena.id}#aviso` : escena.id;
    juego = pulsar(juego, elecciones[clave] ?? escena.respuestas[0]!.id);
  }
  return juego;
}

function tarjetaC5(semilla: string = SEMILLA_DORADA, antena = false): Juego {
  const c1 = decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS, semilla), "refugio");
  const c2 = continuar(seguir(empezarCapitulo(c1)), DEFAULT_SETTINGS);
  const c3 = continuar(seguir(empezarCapitulo(c2), antena ? { "c2-modulo2": "antena" } : {}), DEFAULT_SETTINGS);
  const c4 = continuar(seguir(empezarCapitulo(c3), { "c3-luz": "intensa" }), DEFAULT_SETTINGS);
  const fin4 = seguir(empezarCapitulo(c4), { "c4-bateria": "uno", "c4-ruta": "atajo" });
  expect(fin4.partida.resultado).toBe("exito");
  const c5 = continuar(fin4, DEFAULT_SETTINGS);
  expect(c5).toMatchObject({ fase: "tarjeta", capitulo: 4 });
  return c5;
}

const jugar = (equipo: "cargar" | "baterias", ruta: "cerca" | "lejos", vistas: string[] = [], base: Juego = tarjetaC5()) =>
  seguir(empezarCapitulo(base), { "c5-equipo": equipo, "c5-ruta": ruta, "c5-ruta#aviso": "confirmar" }, vistas);

describe("C5 · Silencio con la Tierra", () => {
  it("las cuatro combinaciones: cerca gana con cualquier equipo; lejos agota E o V según el equipo", () => {
    const e = (j: Juego) => j.partida.recursos.energia;
    const v = (j: Juego) => j.partida.recursos.soporte_vital;
    const cercaCarga = jugar("cargar", "cerca");
    expect(cercaCarga.partida.resultado).toBe("exito");
    expect([e(cercaCarga), v(cercaCarga)]).toEqual([26, 38]);
    const cercaBat = jugar("baterias", "cerca");
    expect(cercaBat.partida.resultado).toBe("exito");
    expect([e(cercaBat), v(cercaBat)]).toEqual([12, 52]);
    // Cargar en la estación conserva E pero gasta V; usar baterías, al revés.
    expect(e(cercaCarga)).toBeGreaterThan(e(cercaBat));
    expect(v(cercaBat)).toBeGreaterThan(v(cercaCarga));
    const lejosCarga = jugar("cargar", "lejos");
    expect(lejosCarga).toMatchObject({ fase: "resultado", partida: { resultado: "fallo" } });
    expect(v(lejosCarga)).toBeLessThanOrEqual(0);
    expect(e(lejosCarga)).toBeGreaterThan(0);
    const lejosBat = jugar("baterias", "lejos");
    expect(lejosBat).toMatchObject({ fase: "resultado", partida: { resultado: "fallo" } });
    expect(e(lejosBat)).toBeLessThanOrEqual(0);
    expect(v(lejosBat)).toBeGreaterThan(0);
  });

  it("con una reserva más amplia el hielo lejano gana y trae más agua que el cercano", () => {
    const correr = (ruta: "cerca" | "lejos") => {
      let partida = { ...partidaDeSilencio(MISION_SILENCIO, "amplia"), recursos: { energia: 90, soporte_vital: 90, blindaje: 55 } };
      let s = silencioVacio();
      for (const a of ["enviar", "plan", "traje", "volar", "cargar", ruta, "cargar-hielo", "volver", "muestra"] as const) {
        const r = actuarSilencio(partida, s, a)!;
        ({ partida, silencio: s } = r);
      }
      const antes = partida.recursos.soporte_vital;
      partida = actuarSilencio(partida, s, "tanque")!.partida;
      return partida.recursos.soporte_vital - antes;
    };
    expect(correr("cerca")).toBe(16);
    expect(correr("lejos")).toBe(34);
  });

  it("el aviso aparece antes de gastar la última reserva y se puede cambiar a la ruta cercana o retirarse", () => {
    let juego = empezarCapitulo(tarjetaC5());
    while (escenaActual(juego).id !== "c5-equipo") juego = pulsar(juego, escenaActual(juego).respuestas[0]!.id);
    juego = pulsar(juego, "baterias");
    const antes = juego.partida;
    const aviso = pulsar(juego, "lejos");
    expect(aviso.partida).toEqual(antes);
    expect(escenaActual(aviso).linea).toBe("c5.aviso.energia");
    const vuelto = pulsar(aviso, "volver");
    expect(escenaActual(vuelto).id).toBe("c5-ruta");
    expect(seguir(pulsar(vuelto, "cerca")).partida.resultado).toBe("exito");
    // Retirada: devuelve lo del equipo, no cuesta nada y se prepara otra vez.
    const retirado = pulsar(juego, "retirada");
    expect(escenaActual(retirado).id).toBe("c5-equipo");
    expect(retirado.partida.recursos.energia).toBe(antes.recursos.energia + 18);
    expect(retirado.partida.recursos.soporte_vital).toBe(antes.recursos.soporte_vital + 4);
    expect(retirado.colonia!.silencio!.equipo).toBeNull();
  });

  it("Control habla hasta que llega el silencio y no vuelve hasta la respuesta; Iris está desconectada hasta el final", () => {
    const vistas: string[] = [];
    const fin = jugar("cargar", "cerca", vistas);
    const hablantes = vistas.map((id) => C5.escenas.find((e) => e.id === id)!.hablante);
    const iEnvio = vistas.findIndex((id) => id.startsWith("c5-antena"));
    const iRadio = vistas.indexOf("c5-radio");
    expect(hablantes[0]).toBe("control");
    expect(hablantes.slice(iEnvio + 1, iRadio)).not.toContain("control");
    expect(hablantes[iRadio]).toBe("control");
    // Iris: anillo vacío y desconectada; solo habla al conectarla.
    expect(hablantes.indexOf("iris")).toBe(vistas.indexOf("c5-iris-vuelve"));
    expect(hablantes.filter((h) => h === "iris")).toHaveLength(1);
    const inicio = empezarCapitulo(tarjetaC5());
    expect(inicio.partida.iaBase).toBe("offline");
    expect(estadoHud(vistaDe(inicio), "en", DEFAULT_SETTINGS).status).toMatchObject({ ringLevel: 0, role: traducir("en", "juego.iris.offline") });
    // La señal de la Tierra no la repara: tras la radio sigue offline; la repara conectar la pieza.
    let j = inicio;
    while (escenaActual(j).id !== "c5-radio") j = pulsar(j, escenaActual(j).respuestas[0]!.id);
    j = pulsar(j, "radio");
    expect(j.partida.iaBase).toBe("offline");
    expect(fin.partida.iaBase).toBe("pistas");
    expect(fin.partida.equipos.ia_base).toBe("ok");
  });

  it("el destino polar sale de la semilla (dos semillas, dos destinos) y la dorada es estable", () => {
    const sitiosDelDataset = new Set(terrenoMarteNorte.sitios.map((s) => s.id));
    const destinos = new Map<string, string>();
    for (const semilla of ["a", "b", "c", "d", "e", "f", "g", "h", "semilla-1", "semilla-2"]) {
      const d = destinoPolar(semilla);
      expect(sitiosDelDataset.has(d), d).toBe(true);
      expect(d).not.toBe("dunas-olympia-undae");
      expect(destinoPolar(semilla)).toBe(d);
      destinos.set(semilla, d);
    }
    expect(new Set(destinos.values()).size).toBeGreaterThanOrEqual(2);
    const [a, b] = [...destinos].filter(([, d], i, arr) => d !== arr[0]![1] || i === 0).map(([s]) => s);
    const escenaDeVuelo = (semilla: string) => {
      let j = empezarCapitulo(tarjetaC5(semilla));
      while (!escenaActual(j).id.startsWith("c5-vuelo")) j = pulsar(j, escenaActual(j).respuestas[0]!.id);
      return escenaActual(j).id;
    };
    expect(escenaDeVuelo(a!)).not.toBe(escenaDeVuelo(b!));
    expect(destinoPolar(SEMILLA_DORADA)).toBe(DESTINO_POLAR_DORADO);
    expect(escenaDeVuelo(SEMILLA_DORADA)).toBe("c5-vuelo-escorial");
  });

  it("los números reales de cada destino coinciden con data/terreno/marte-norte", () => {
    const redondeo = (km: number) => (km >= 100 ? Math.round(km / 10) * 10 : Math.round(km));
    for (const [id, suf] of [["crater-louth", "louth"], ["crater-escorial", "escorial"], ["canon-chasma-boreale", "chasma"]] as const) {
      const sitio = terrenoMarteNorte.sitios.find((s) => s.id === id)!;
      for (const idioma of IDIOMAS) {
        const texto = traducir(idioma, `c5.destino.${suf}`);
        expect(texto, `${idioma} ${id}`).toContain(`${Math.round(sitio.lat)}° N`);
        expect(texto, `${idioma} ${id}`).toContain(String(redondeo(sitio.nomenclatura.diametroKm)));
      }
    }
    // Fuente del dataset (Mars Trek) y los gaps de la misión se cuentan como «no lo sabemos».
    expect(terrenoMarteNorte.fuente.urls).toContain("https://trek.nasa.gov/mars/");
    expect(terrenoMarteNorte.fuente.pendientes).toEqual(expect.arrayContaining(["luz"]));
    expect(traducir("en", "c5.nosabemos")).toMatch(/don't know/);
    expect(traducir("es", "c5.nosabemos")).toMatch(/no sabemos/);
  });

  it("los datos de NASA llevan su fuente con URL y coinciden con lo consultado", () => {
    const e = (id: string) => C5.escenas.find((x) => x.id === id)!;
    expect(e("c5-nasa-demora").urlFuente).toBe("https://www.nasa.gov/centers-and-facilities/jpl/the-mars-relay-network-connects-us-to-nasas-martian-explorers/");
    expect(traducir("en", e("c5-nasa-demora").linea)).toContain("11 min 22 s");
    expect(e("c5-nasa-conjuncion").urlFuente).toBe("https://www.nasa.gov/solar-system/nasas-mars-fleet-will-still-conduct-science-while-lying-low/");
    expect(traducir("en", e("c5-nasa-conjuncion").linea)).toContain("2023");
    expect(e("c5-nasa-hielo").urlFuente).toBe("https://science.nasa.gov/photojournal/north-polar-cap/");
    expect(traducir("es", e("c5-nasa-hielo").linea)).toContain("hielo de agua");
    for (const x of C5.escenas.filter((s) => s.fuente)) expect(x.urlFuente, x.id).toMatch(/^https:\/\/(www\.nasa\.gov|science\.nasa\.gov)\//);
  });

  it("las decisiones muestran su costo frente a la otra opción, sin números", () => {
    const juego = empezarCapitulo(tarjetaC5());
    const dicho = (accion: keyof typeof REGLAS, idioma: "en" | "es") => partesDeCosto(juego, { tipo: "silencio", accion }, idioma);
    expect(dicho("cargar", "en")).toEqual(["More power", "Fewer supplies"]);
    expect(dicho("baterias", "en")).toEqual(["Less power", "More supplies"]);
    expect(dicho("cerca", "es")).toEqual(["Más energía", "Más reservas"]);
    expect(dicho("lejos", "es")).toEqual(["Menos energía", "Menos reservas"]);
    expect(dicho("tanque", "en")).toEqual([]);
  });

  it("la antena de C2 cambia la línea de Tess; sin ella se instala una nueva", () => {
    const linea = (antena: boolean) => {
      let j = empezarCapitulo(tarjetaC5(SEMILLA_DORADA, antena));
      while (!escenaActual(j).id.startsWith("c5-antena")) j = pulsar(j, escenaActual(j).respuestas[0]!.id);
      return escenaActual(j).linea;
    };
    expect(linea(false)).toBe("c5.antena.nueva");
    expect(linea(true)).toBe("c5.antena.c2");
  });

  it("sigue el diseño: ocho pasos, las salas del mapa de coherencia y ninguna escena huérfana", () => {
    expect(MISION_SILENCIO.pasos.map((p) => p.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    const salas = new Map<number, Set<string>>();
    for (const e of C5.escenas) salas.set(e.paso, (salas.get(e.paso) ?? new Set()).add(e.sala));
    expect(salas.get(1)).toEqual(new Set(["colonia-comunicaciones"]));
    expect(salas.get(4)).toEqual(new Set(["colonia-hielo"]));
    expect(salas.get(6)).toEqual(new Set(["colonia-laboratorio", "colonia-reciclador"]));
    expect(salas.get(7)).toEqual(new Set(["colonia-comunicaciones"]));
    expect(salas.get(8)).toEqual(new Set(["colonia-servidores"]));
    for (const e of C5.escenas) expect(e.sala in SALAS, e.id).toBe(true);
    const alcanzadas = new Set<string>([C5.escenas[0]!.id]);
    C5.escenas.forEach((e, i) => {
      for (const r of e.respuestas) {
        if (r.irA) alcanzadas.add(r.irA);
        else if (C5.escenas[i + 1]) alcanzadas.add(C5.escenas[i + 1]!.id);
      }
    });
    // Las tres variantes de destino se excluyen entre sí: el flujo salta a la que corresponde a la semilla.
    const variantes = C5.escenas.filter((e) => e.si?.startsWith("destino-")).map((e) => e.id);
    expect(variantes).toHaveLength(3);
    expect(variantes.some((id) => alcanzadas.has(id))).toBe(true);
    expect(C5.escenas.filter((e) => !alcanzadas.has(e.id) && !variantes.includes(e.id)).map((e) => e.id)).toEqual([]);
  });

  it("todas las claves existen en inglés y español, con 12 palabras como máximo", () => {
    const claves = new Set<string>([
      "juego.capitulo.c5", "juego.capitulo.c5.inicio", "juego.capitulo.c5.exito", "juego.capitulo.c5.fallo",
      "juego.capitulo.c5.fallo.energia", "juego.capitulo.c5.fallo.soporte_vital", "c5.aviso.energia", "c5.aviso.soporte_vital",
      "c5.costo.sube.energia", "c5.costo.baja.energia", "c5.costo.sube.reservas", "c5.costo.baja.reservas",
      "c5.estado.enviado", "c5.estado.sinRespuesta", "c5.estado.irisOffline", "c5.estado.carga",
      ...MISION_SILENCIO.pasos.map((p) => p.tituloKey),
    ]);
    for (const e of C5.escenas) {
      const sala = SALAS[e.sala];
      [e.linea, e.fuente, sala.nombre, sala.area, sala.objeto, ...e.respuestas.map((r) => r.texto)].forEach((c) => { if (c) claves.add(c); });
    }
    for (const clave of claves) for (const idioma of IDIOMAS) {
      expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
      expect(palabras(traducir(idioma, clave)), `${idioma} ${clave}`).toBeLessThanOrEqual(12);
    }
    // Las claves c5.* de los dos archivos son las mismas.
    const leer = (l: string) => Object.keys(JSON.parse(readFileSync(`data/story/i18n/c5-${l}.json`, "utf8"))).sort();
    expect(leer("en")).toEqual(leer("es"));
  });

  it("derrota y victoria usan sus textos; el reintento restaura la entrada de C5", () => {
    const perdida = jugar("baterias", "lejos");
    expect(estadoTarjeta(vistaDe(perdida), "en").texto).toBe(traducir("en", "juego.capitulo.c5.fallo.energia"));
    const otra = continuar(perdida, DEFAULT_SETTINGS);
    expect(otra).toMatchObject({ fase: "tarjeta", capitulo: 4, intento: 1 });
    expect(otra.partida.recursos).toEqual({ ...RESERVAS_INICIALES });
    expect(otra.partida.iaBase).toBe("offline");
    expect(otra.colonia!.silencio).toEqual(silencioVacio());
    expect(otra.colonia!.cultivo).toEqual(perdida.colonia!.cultivo);
    const ganada = jugar("cargar", "cerca");
    expect(estadoTarjeta(vistaDe(ganada), "es").texto).toBe("El tanque está listo. La Tierra e Iris volvieron.");
    // Tras C5 viene el Final (antes el juego terminaba aquí).
    expect(continuar(ganada, DEFAULT_SETTINGS)).toMatchObject({ fase: "tarjeta", capitulo: 5 });
  });

  it("el guardado de C5 se carga igual, también con el aviso pendiente", () => {
    let datos = "";
    const almacen = { setItem: (_: string, valor: string) => { datos = valor; }, getItem: (clave: string) => (clave === CLAVE_PARTIDA ? datos : null) };
    let juego = empezarCapitulo(tarjetaC5());
    while (escenaActual(juego).id !== "c5-ruta") juego = pulsar(juego, escenaActual(juego).id === "c5-equipo" ? "baterias" : escenaActual(juego).respuestas[0]!.id);
    guardar(almacen, juego);
    expect(cargar(almacen)).toEqual(juego);
    const aviso = pulsar(juego, "lejos");
    expect(aviso.confirmacion).toBe("lejos");
    guardar(almacen, aviso);
    expect(cargar(almacen)).toEqual(aviso);
  });

  it("variedad: las reservas y los costos son iguales en toda partida; solo cambia el destino", () => {
    const a = partidaDeSilencio(MISION_SILENCIO, "semilla-a");
    const b = partidaDeSilencio(MISION_SILENCIO, "semilla-b");
    expect(a.recursos).toEqual(b.recursos);
    expect([a.iaBase, a.equipos.ia_base]).toEqual(["offline", "averiado"]);
  });
});
