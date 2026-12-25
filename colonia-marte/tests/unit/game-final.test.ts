import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MISION_LUNA_POLO_SUR, MISION_LUNA_VISIBLE, MISION_OUTPOST_SORPRESA } from "../../../missions/src/index";
import { estadoTarjeta } from "../../src/game/adaptador";
import {
  cerrarViaje, continuar, decidirEnIntro, empezarCapitulo, enViaje, escenaActual, nuevoJuego, partesDeCosto, reiniciar, responder, vistaDe,
  type Juego,
} from "../../src/game/flujo";
import {
  actuarFinal, fichaDelResultado, fichasDelFinal, finalVacio, MISION_FINAL, MISIONES_EXTRA, misionesExtraDesbloqueadas, partidaDeFinal,
  RECARGA_AL_APLAZAR, recuerdosDelFinal, tarjetaLunaDelFinal,
} from "../../src/game/final-familias";
import { cargar, CLAVE_PARTIDA, guardar } from "../../src/game/guardado";
import { CAPITULOS } from "../../src/game/historia";
import { existe, traducir } from "../../src/game/i18n";
import { estadoResultado } from "../../src/game/resultado";
import { SALAS } from "../../src/game/salas";
import { SEMILLA_DORADA } from "../../src/game/motor";
import { tarjetaDelMomento, textosDeTarjeta } from "../../src/game/tarjetas";
import { gruposDeTormenta, tormentaDeCapitulo } from "../../src/game/variedad";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

const IDIOMAS = ["en", "es"] as const;
const FINAL = CAPITULOS.find((c) => c.capitulo === 6)!;
const palabras = (t: string) => t.trim().split(/\s+/).length;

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

interface Decisiones {
  semilla?: string;
  plan?: "refugio" | "escudo";
  c2?: Record<string, string>;
  luz?: "intensa" | "suave";
  estantes?: "uno" | "ambos";
  ruta4?: "atajo" | "balizas";
  equipo?: "cargar" | "baterias";
}

/** Juega C1 a C5 con las decisiones dadas y devuelve el juego en la tarjeta del Final. */
function tarjetaFinal(d: Decisiones = {}): Juego {
  const semilla = d.semilla ?? SEMILLA_DORADA;
  const c1 = decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS, semilla), d.plan ?? "refugio");
  const c2 = continuar(seguir(empezarCapitulo(c1)), DEFAULT_SETTINGS);
  const c3 = continuar(seguir(empezarCapitulo(c2), d.c2 ?? {}), DEFAULT_SETTINGS);
  const c4 = continuar(seguir(empezarCapitulo(c3), { "c3-luz": d.luz ?? "intensa" }), DEFAULT_SETTINGS);
  const estantes = d.estantes ?? "uno";
  const ruta4 = d.ruta4 ?? (estantes === "uno" ? "atajo" : "balizas");
  const fin4 = seguir(empezarCapitulo(c4), { "c4-bateria": estantes, "c4-ruta": ruta4 });
  expect(fin4.partida.resultado).toBe("exito");
  const c5 = continuar(fin4, DEFAULT_SETTINGS);
  const fin5 = seguir(empezarCapitulo(c5), { "c5-equipo": d.equipo ?? "cargar", "c5-ruta": "cerca", "c5-ruta#aviso": "confirmar" });
  expect(fin5.partida.resultado).toBe("exito");
  const final = continuar(fin5, DEFAULT_SETTINGS);
  expect(final).toMatchObject({ fase: "tarjeta", capitulo: 5 });
  return final;
}

const PARTIDA_A: Decisiones = { plan: "refugio", luz: "intensa", estantes: "uno", ruta4: "atajo", equipo: "cargar" };
const PARTIDA_B: Decisiones = {
  semilla: "familias-b", plan: "escudo", luz: "suave", estantes: "ambos", ruta4: "balizas", equipo: "baterias",
  c2: { "c2-sitio": "pared", "c2-modulo1": "escudo", "c2-modulo2": "antena" },
};

/** Avanza hasta una escena (por id) con la primera respuesta de cada una. */
function hasta(juego: Juego, id: string, elecciones: Record<string, string> = {}): Juego {
  while (escenaActual(juego).id !== id) juego = pulsar(juego, elecciones[escenaActual(juego).id] ?? escenaActual(juego).respuestas[0]!.id);
  return juego;
}

describe("Final · Llegan las familias", () => {
  it("recorrido completo: cinco pasos, salas del mapa aprobado, victoria y fin del juego", () => {
    const vistas: string[] = [];
    const fin = seguir(empezarCapitulo(tarjetaFinal(PARTIDA_A)), {}, vistas);
    expect(fin).toMatchObject({ fase: "resultado", partida: { resultado: "exito" } });
    expect(fin.colonia!.final).toMatchObject({ recorrido: true, cosecha: true, mesa: true, luces: "baterias", autorizado: true, puerta: true, completo: true });
    // Pasos 1 a 5, en orden, y las salas del mapa aprobado (#471, fila Final).
    const escenas = vistas.map((id) => FINAL.escenas.find((e) => e.id === id)!);
    expect([...new Set(escenas.map((e) => e.paso))]).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(escenas.map((e) => e.sala))).toEqual(new Set(["colonia-mapa", "colonia-invernadero", "colonia-despensa", "colonia-hangar", "colonia-esclusa"]));
    expect(vistas).toEqual([
      "final-mapa", "final-recuerdo-1", "final-recuerdo-2", "final-recuerdo-3", "final-recuerdo-4", "final-recuerdo-5", "final-luna",
      "final-cosecha", "final-mesa", "final-luces", "final-pista", "final-control", "final-esclusa", "final-insignias",
    ]);
    // La línea de Control solo se oye tras la autorización; Iris está reparada (nivel de pistas) todo el Final.
    expect(vistas.indexOf("final-control")).toBe(vistas.indexOf("final-pista") + 1);
    expect(fin.partida.iaBase).toBe("pistas");
    expect(estadoTarjeta(vistaDe(fin), "es").texto).toBe("Las familias están en casa. Tú e Iris ganaron sus insignias.");
    expect(estadoTarjeta(vistaDe(fin), "en").capitulo).toContain("The families arrive");
    expect(continuar(fin, DEFAULT_SETTINGS).fase).toBe("terminado");
  });

  it("empieza con las reservas reales con que se salió de C5", () => {
    const j = (equipo: "cargar" | "baterias") => tarjetaFinal({ equipo }).partida.recursos;
    expect([j("cargar").energia, j("cargar").soporte_vital]).toEqual([26, 38]);
    expect([j("baterias").energia, j("baterias").soporte_vital]).toEqual([12, 52]);
    expect(partidaDeFinal(MISION_FINAL, "x").iaBase).toBe("pistas");
  });

  it("los cinco recuerdos salen de las decisiones guardadas: dos partidas distintas, recuerdos distintos", () => {
    const a = tarjetaFinal(PARTIDA_A);
    const b = tarjetaFinal(PARTIDA_B);
    const ra = recuerdosDelFinal(a);
    const rb = recuerdosDelFinal(b);
    expect(ra.map((r) => r.capitulo)).toEqual([1, 2, 3, 4, 5]);
    expect(ra.map((r) => r.lineaKey)).toEqual([
      "final.recuerdo.c1.refugio", "final.recuerdo.c2", "final.recuerdo.c3.intensa", "final.recuerdo.c4.atajo", "final.recuerdo.c5.cerca",
    ]);
    expect(rb.map((r) => r.lineaKey)).toEqual([
      "final.recuerdo.c1.escudo", "final.recuerdo.c2", "final.recuerdo.c3.suave", "final.recuerdo.c4.balizas", "final.recuerdo.c5.cerca",
    ]);
    // Cada recuerdo cambia (línea o huella); C2 cambia por el sitio y los módulos reales.
    ra.forEach((r, i) => expect(JSON.stringify([r.lineaKey, r.huellas]), `recuerdo ${i + 1}`).not.toBe(JSON.stringify([rb[i]!.lineaKey, rb[i]!.huellas])));
    expect(ra[1]!.huellas.map((h) => h.claveKey)).toContain("historia.sitio.llanura-central");
    expect(rb[1]!.huellas.map((h) => h.claveKey)).toEqual(["historia.sitio.pie-de-la-pared-sur", "historia.modulo.escudo", "historia.modulo.antena"]);
    expect(rb[3]!.huellas.map((h) => h.tipo)).toEqual(["ruta", "rover", "estantes"]);
    expect(ra.every((r) => !r.neutro)).toBe(true);
    // Lo que el niño lee en cada escena es la línea de su rama, en los dos idiomas.
    for (const [juego, lineas] of [[a, ra], [b, rb]] as const) {
      let j = empezarCapitulo(juego);
      for (let n = 1; n <= 5; n++) {
        j = hasta(j, `final-recuerdo-${n}`);
        expect(escenaActual(j).linea).toBe(lineas[n - 1]!.lineaKey);
        for (const idioma of IDIOMAS) expect(existe(lineas[n - 1]!.lineaKey, idioma)).toBe(true);
      }
    }
    expect(traducir("es", ra[2]!.lineaKey)).toBe("La luz intensa gastó más energía. Tu lechuga creció antes.");
    expect(traducir("en", rb[3]!.lineaKey)).toBe("Markers saved power. The longer route used more supplies.");
  });

  it("si una decisión no consta en el guardado, el recuerdo usa el hecho compartido y no inventa beneficios", () => {
    const vacio = recuerdosDelFinal({});
    expect(vacio.every((r) => r.neutro && r.lineaKey === "final.recuerdo.neutro" && r.huellas.length === 0)).toBe(true);
    // Solo consta la elección de C1 (sin plan aplicado): tercera línea.
    expect(recuerdosDelFinal({ viaje: { plan: "escudo", aplicado: null } })[0]).toMatchObject({ lineaKey: "final.recuerdo.c1.eleccion", neutro: false });
    // Un guardado de C3 sin luz anotada: huella de la cosecha confirmada, sin línea de la rama.
    const sinLuz = recuerdosDelFinal({ colonia: { ...tarjetaFinal(PARTIDA_A).colonia!, luz: undefined } })[2]!;
    expect(sinLuz).toMatchObject({ neutro: true, lineaKey: "final.recuerdo.neutro" });
    expect(sinLuz.huellas.map((h) => h.tipo)).toEqual(["cosecha", "bandeja"]);
  });

  it("la prueba de luces gasta una reserva real; sin reserva suficiente se aplaza sin castigo", () => {
    const preparar = (energia: number, soporte_vital: number): Juego => {
      const base = hasta(empezarCapitulo(tarjetaFinal(PARTIDA_A)), "final-luces");
      return { ...base, partida: { ...base.partida, recursos: { ...base.partida.recursos, energia, soporte_vital } } };
    };
    // Con reserva: baterías = menos E; lámparas = menos V (y siempre queda un plan viable con las reservas de C5).
    const conBat = pulsar(preparar(26, 38), "baterias");
    expect([conBat.partida.recursos.energia, conBat.partida.recursos.soporte_vital]).toEqual([8, 34]);
    expect(escenaActual(conBat).id).toBe("final-pista");
    const conLam = pulsar(preparar(26, 38), "lamparas");
    expect([conLam.partida.recursos.energia, conLam.partida.recursos.soporte_vital]).toEqual([22, 20]);
    // Con E 12 (entrada de C5 con baterías) las baterías no alcanzan, pero las lámparas sí.
    const justo = preparar(12, 52);
    const aplazada = pulsar(justo, "baterias");
    expect(aplazada.partida.resultado).toBe("en_curso");
    expect(aplazada.partida.tick).toBe(justo.partida.tick);
    expect(aplazada.colonia!.final).toMatchObject({ luces: null, aplazo: "energia", aplazos: 1 });
    expect(aplazada.partida.recursos.energia).toBe(12 + RECARGA_AL_APLAZAR);
    expect(aplazada.partida.recursos.soporte_vital).toBe(52 + RECARGA_AL_APLAZAR);
    expect(escenaActual(aplazada)).toMatchObject({ id: "final-aplazo-energia", linea: "final.aplazo.energia" });
    for (const idioma of IDIOMAS) expect(traducir(idioma, "final.aplazo.energia")).toMatch(/\S/);
    // Se vuelve a la prueba y ya alcanza (la colonia recargó mientras esperaba).
    const otraVez = pulsar(aplazada, "reintentar");
    expect(escenaActual(otraVez).id).toBe("final-luces");
    expect(pulsar(otraVez, "baterias").colonia!.final!.luces).toBe("baterias");
    expect(pulsar(preparar(12, 52), "lamparas").colonia!.final!.luces).toBe("lamparas");
    // Sin provisiones para las lámparas: se aplaza por V, con su propia explicación.
    const sinV = pulsar(preparar(40, 10), "lamparas");
    expect(sinV.colonia!.final).toMatchObject({ luces: null, aplazo: "soporte_vital" });
    expect(escenaActual(sinV).id).toBe("final-aplazo-reservas");
    // Sin ninguna de las dos: nunca hay derrota; esperar basta para poder seguir.
    let j = preparar(5, 5);
    let aplazos = 0;
    for (let i = 0; i < 6 && j.colonia!.final!.luces === null; i++) {
      j = pulsar(j, "baterias");
      expect(j.partida.resultado).toBe("en_curso");
      if (j.colonia!.final!.aplazo) { aplazos++; j = pulsar(j, "reintentar"); }
    }
    expect(aplazos).toBeGreaterThanOrEqual(1);
    expect(j.colonia!.final!.luces).toBe("baterias");
    // La lógica pura no acepta el paso fuera de orden.
    expect(actuarFinal(partidaDeFinal(MISION_FINAL, "x"), finalVacio(), "autorizar")).toBeNull();
    // Las flechas de costo comparan las dos opciones, sin números.
    expect(partesDeCosto(justo, { tipo: "final", accion: "baterias" }, "en")).toEqual(["Less power", "More supplies"]);
    expect(partesDeCosto(justo, { tipo: "final", accion: "lamparas" }, "es")).toEqual(["Más energía", "Menos reservas"]);
  });

  it("la ficha de cada tormenta vivida sale de la partida: dos semillas, dos fichas", () => {
    const semillas = Array.from({ length: 40 }, (_, i) => `ficha-${i}`);
    const c1 = new Set(semillas.map((s) => fichaDelResultado(1, s)!.tituloKey + fichaDelResultado(1, s)!.url));
    const c2 = new Set(semillas.map((s) => fichaDelResultado(2, s)!.url));
    expect(c1.size).toBeGreaterThan(1);
    expect(c2.size).toBeGreaterThan(1);
    const [s1, s2] = semillas.filter((s) => tormentaDeCapitulo("c1", s) !== tormentaDeCapitulo("c1", semillas[0]!)).slice(0, 1).concat(semillas[0]!);
    expect(fichaDelResultado(1, s1!)).not.toEqual(fichaDelResultado(1, s2!));
    expect(fichaDelResultado(3, s1!)).toBeNull();
    const fichas = fichasDelFinal(s1!);
    expect(fichas.map((f) => f.capitulo)).toEqual([1, 2]);
    expect(fichas.map((f) => f.tormentaId)).toEqual([tormentaDeCapitulo("c1", s1!), tormentaDeCapitulo("c2", s1!)]);
    for (const f of fichas) {
      expect(f.ficha, f.tormentaId).not.toBeNull();
      expect(f.ficha!.url).toMatch(/^https:\/\//);
    }
    // La dorada conserva las tormentas de siempre.
    expect(fichasDelFinal(SEMILLA_DORADA).map((f) => f.tormentaId)).toEqual(["2024-05-10-gannon", "2024-05-20-marte"]);
  });

  it("tarjeta lunar: la de la tormenta jugada; con sinDatos se usa la otra o se omite", () => {
    const dorada = tarjetaLunaDelFinal(SEMILLA_DORADA)!;
    expect(dorada.id).toBe("luna-2024-05-10-gannon");
    expect(dorada.valores.find((v) => v.nombre === "factor")?.valor).toBe(206.3);
    expect(dorada.fuente.url).toMatch(/^https:\/\/visualization\.osdr\.nasa\.gov\/radlab\//);
    for (const idioma of IDIOMAS) expect(textosDeTarjeta(dorada, idioma).texto).toMatch(/\S/);
    // Una tormenta sin dato de CRaTER (sinDatos): sin tarjeta.
    expect(tarjetaDelMomento("final-luna", { tormentaId: "2024-10-10-g4" })).toBeNull();
    expect(tarjetaDelMomento("final-luna", { tormentaId: "2024-10-03-x90" })).toBeNull();
    // Si la tormenta de C1 no tiene dato, el final usa la de C2 (que sí lo tiene).
    const semillas = Array.from({ length: 200 }, (_, i) => `luna-${i}`);
    const sin = semillas.find((s) => tormentaDeCapitulo("c1", s) === "2024-10-10-g4");
    expect(gruposDeTormenta().c1).toContain("2024-10-10-g4");
    expect(sin, "alguna semilla da la tormenta sin datos en C1").toBeDefined();
    expect(tarjetaLunaDelFinal(sin!)!.id).toBe(`luna-${tormentaDeCapitulo("c2", sin!)}`);
    // La escena existe para toda semilla (CRaTER cubre al menos una de las dos).
    for (const s of semillas) expect(tarjetaLunaDelFinal(s), s).not.toBeNull();
    expect(FINAL.escenas.find((e) => e.id === "final-luna")!.si).toBe("con-luna");
  });

  it("el dato de Artemis lleva su fuente verificada (NASA, Moon to Mars)", () => {
    const e = FINAL.escenas.find((x) => x.id === "final-nasa-artemis")!;
    expect(e.urlFuente).toBe("https://www.nasa.gov/humans-in-space/artemis/");
    expect(traducir("en", e.linea)).toBe("NASA plans to learn on the Moon for Mars missions.");
    expect(traducir("es", e.linea)).toBe("NASA planea aprender en la Luna para futuras misiones a Marte.");
    expect(e.fuente).toBeTruthy();
  });

  it("las misiones extra se desbloquean solo tras ganar el Final", () => {
    expect(misionesExtraDesbloqueadas(null)).toEqual([]);
    expect(misionesExtraDesbloqueadas(undefined)).toEqual([]);
    const entrada = tarjetaFinal(PARTIDA_A);
    expect(misionesExtraDesbloqueadas(entrada)).toEqual([]);
    let j = empezarCapitulo(entrada);
    j = hasta(j, "final-insignias");
    expect(misionesExtraDesbloqueadas(j)).toEqual([]);
    expect(j.colonia!.final!.completo).toBe(false);
    j = pulsar(j, "insignias");
    expect(j.partida.resultado).toBe("exito");
    expect(misionesExtraDesbloqueadas(j)).toEqual([...MISIONES_EXTRA]);
    expect(MISIONES_EXTRA).toEqual([MISION_LUNA_POLO_SUR.id, MISION_LUNA_VISIBLE.id, MISION_OUTPOST_SORPRESA.id]);
    // Se mantiene al terminar el juego y al guardar y cargar.
    const terminado = continuar(j, DEFAULT_SETTINGS);
    expect(terminado.fase).toBe("terminado");
    expect(misionesExtraDesbloqueadas(terminado)).toEqual([...MISIONES_EXTRA]);
    let datos = "";
    const almacen = { setItem: (_: string, v: string) => { datos = v; }, getItem: (k: string) => (k === CLAVE_PARTIDA ? datos : null) };
    guardar(almacen, terminado);
    expect(misionesExtraDesbloqueadas(cargar(almacen))).toEqual([...MISIONES_EXTRA]);
    // Perder una prueba no desbloquea nada: un Final a medias no cuenta.
    const aMedias = hasta(empezarCapitulo(entrada), "final-pista");
    guardar(almacen, aMedias);
    expect(misionesExtraDesbloqueadas(cargar(almacen))).toEqual([]);
  });

  it("el guardado del Final (y el plan de C1) se carga igual, también con una prueba aplazada", () => {
    let datos = "";
    const almacen = { setItem: (_: string, v: string) => { datos = v; }, getItem: (k: string) => (k === CLAVE_PARTIDA ? datos : null) };
    const entrada = tarjetaFinal(PARTIDA_B);
    expect(entrada.viaje).toEqual({ plan: "escudo", aplicado: "escudo" });
    expect(entrada.colonia!.luz).toBe("suave");
    guardar(almacen, entrada);
    expect(cargar(almacen)).toEqual(entrada);
    const base = hasta(empezarCapitulo(entrada), "final-luces");
    const aplazada = pulsar({ ...base, partida: { ...base.partida, recursos: { ...base.partida.recursos, energia: 5 } } }, "baterias");
    guardar(almacen, aplazada);
    expect(cargar(almacen)).toEqual(aplazada);
    expect(recuerdosDelFinal(cargar(almacen)!).map((r) => r.lineaKey)).toEqual(recuerdosDelFinal(aplazada).map((r) => r.lineaKey));
    // Un guardado con el Final pero sin su estado no sirve.
    const roto = JSON.parse(datos) as { colonia: { final?: unknown } };
    delete roto.colonia.final;
    datos = JSON.stringify(roto);
    expect(cargar(almacen)).toBeNull();
  });

  it("todas las claves existen en inglés y español, con 12 palabras como máximo, y las salas existen", () => {
    const claves = new Set<string>([
      "juego.capitulo.c6", "juego.capitulo.c6.inicio", "juego.capitulo.c6.exito", "juego.capitulo.c6.fallo",
      "final.costo.sube.energia", "final.costo.baja.energia", "final.costo.sube.reservas", "final.costo.baja.reservas",
      "final.recuerdo.neutro", "final.recuerdo.c1.refugio", "final.recuerdo.c1.escudo", "final.recuerdo.c1.eleccion", "final.recuerdo.c2",
      "final.recuerdo.c3.intensa", "final.recuerdo.c3.suave", "final.recuerdo.c4.atajo", "final.recuerdo.c4.balizas",
      "final.recuerdo.c5.cerca", "final.recuerdo.c5.lejos",
      ...MISION_FINAL.pasos.map((p) => p.tituloKey),
    ]);
    for (const juego of [tarjetaFinal(PARTIDA_A), tarjetaFinal(PARTIDA_B)])
      for (const r of recuerdosDelFinal(juego)) for (const h of r.huellas) claves.add(h.claveKey);
    for (const e of FINAL.escenas) {
      expect(e.sala in SALAS, e.id).toBe(true);
      const sala = SALAS[e.sala];
      [e.linea, e.fuente, sala.nombre, sala.area, sala.objeto, ...e.respuestas.map((r) => r.texto)].forEach((c) => { if (c) claves.add(c); });
    }
    for (const clave of claves) for (const idioma of IDIOMAS) {
      expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
      expect(palabras(traducir(idioma, clave)), `${idioma} ${clave}`).toBeLessThanOrEqual(12);
    }
    const leer = (l: string) => Object.keys(JSON.parse(readFileSync(`data/story/i18n/final-${l}.json`, "utf8"))).sort();
    expect(leer("en")).toEqual(leer("es"));
    // Salas del mapa aprobado: mapa, invernadero y despensa, hangar y esclusa.
    expect(new Set(FINAL.escenas.map((e) => e.sala))).toEqual(new Set(["colonia-mapa", "colonia-invernadero", "colonia-despensa", "colonia-hangar", "colonia-esclusa"]));
  });

  it("registro: el Final es el capítulo 6, después de C5, y los guiones anteriores no cambian", () => {
    expect(CAPITULOS.map((c) => c.capitulo)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(MISION_FINAL.pasos.map((p) => p.n)).toEqual([1, 2, 3, 4, 5]);
    expect(vistaDe(empezarCapitulo(tarjetaFinal(PARTIDA_A))).capitulo).toBe(6);
  });
});

describe("Final sobre la nave jugable (S0)", () => {
  it("recuerda el refugio que ella construyó en el viaje, y solo si lo construyó", () => {
    const tras = (bolsas: boolean[]) => cerrarViaje(enViaje(nuevoJuego(DEFAULT_SETTINGS)), { bolsas } as never, DEFAULT_SETTINGS);
    expect(recuerdosDelFinal(tras([false, true]))[0]).toMatchObject({ neutro: false, lineaKey: "final.recuerdo.c1.refugio" });
    expect(recuerdosDelFinal(tras([false, false]))[0]).toMatchObject({ neutro: true });
  });

  it("empezar de nuevo un capítulo conserva el viaje; C2 empieza sin colonia", () => {
    const c2 = cerrarViaje(enViaje(nuevoJuego(DEFAULT_SETTINGS)), { bolsas: [true] } as never, DEFAULT_SETTINGS);
    const otra = reiniciar({ ...c2, colonia: tarjetaFinal(PARTIDA_A).colonia! }, DEFAULT_SETTINGS);
    expect(otra).toMatchObject({ capitulo: 1, viaje: c2.viaje });
    expect(otra.colonia).toBeUndefined();
  });

  it("empezar de nuevo el Final devuelve las reservas y los recuerdos con que se llegó, también tras guardar", () => {
    const llegada = tarjetaFinal(PARTIDA_A);
    const enLuces = hasta(empezarCapitulo(llegada), "final-pista");
    expect(enLuces.partida.recursos).not.toEqual(llegada.partida.recursos);
    const m = new Map<string, string>();
    const almacen = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    guardar(almacen, enLuces);
    const otra = reiniciar(cargar(almacen)!, DEFAULT_SETTINGS);
    expect(otra.capitulo).toBe(llegada.capitulo);
    expect(otra.partida.recursos).toEqual(llegada.partida.recursos);
    expect(recuerdosDelFinal(otra)).toEqual(recuerdosDelFinal(llegada));
    expect(otra.colonia!.final).toEqual(finalVacio());
    guardar(almacen, { ...enLuces, reservas: { energia: "x" } } as never);
    expect(cargar(almacen)).toBeNull();
  });

  it("una partida terminada cuando la historia acababa en C3 sigue con C4", () => {
    const m = new Map<string, string>();
    const almacen = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    const llegada = tarjetaFinal(PARTIDA_A);
    guardar(almacen, { ...llegada, capitulo: 2, fase: "terminado", partida: { ...llegada.partida, resultado: "exito" } });
    expect(continuar(cargar(almacen)!, DEFAULT_SETTINGS)).toMatchObject({ capitulo: 3, fase: "tarjeta" });
  });

  it("el resultado del Final no anuncia otro capítulo, y perder C4 o C5 explica qué se acabó", () => {
    const fin = seguir(empezarCapitulo(tarjetaFinal(PARTIDA_A)));
    const vista = vistaDe(fin);
    const resultado = estadoResultado(vista, "es", DEFAULT_SETTINGS, estadoTarjeta(vista, "es"), (c) => c);
    expect(resultado.action).toBe(traducir("es", "juego.accion.seguir"));
    for (const capitulo of [4, 5]) for (const medidor of ["energia", "soporte_vital"] as const) for (const idioma of IDIOMAS) {
      const partida = { ...vista.partida, resultado: "fallo" as const, recursos: { ...vista.partida.recursos, energia: 9, soporte_vital: 9, [medidor]: 0 } };
      expect(estadoTarjeta({ ...vista, capitulo, partida }, idioma).texto).toBe(traducir(idioma, `juego.capitulo.c${capitulo}.fallo.${medidor}`));
    }
  });
});
