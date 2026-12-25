import { describe, expect, it } from "vitest";
import { continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, responder, type Juego, type Plan } from "../../src/game/flujo";
import { cargar, CLAVE_PARTIDA, guardar } from "../../src/game/guardado";
import { existe, traducir, type Idioma } from "../../src/game/i18n";
import { MEMORIA_TRIPULACION_INICIAL, type Voz } from "../../src/game/tripulacion";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

/** Generador determinista pequeño (mulberry32) para elegir respuestas «al azar» sin que el test sea inestable. */
function azar(semilla: number): () => number {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

interface Dicha { capitulo: number; origen: "apertura" | "reaccion"; voz: Voz }
interface Partida { final: Juego; dichas: Dicha[]; aperturas: Array<Voz | undefined>; capitulosJugados: number[] }

/** Juega una partida (C1 en adelante, reintentando lo que se pierda) eligiendo respuestas con `rng`. */
function jugarPartida(semilla: string, plan: Plan, rng: () => number): Partida {
  let juego = decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS, semilla), plan);
  const dichas: Dicha[] = [];
  const aperturas: Array<Voz | undefined> = [];
  const capitulosJugados: number[] = [];
  for (let vuelta = 0; vuelta < 12 && juego.fase !== "terminado"; vuelta++) {
    juego = empezarCapitulo({ ...juego, fase: "tarjeta" });
    capitulosJugados.push(juego.capitulo);
    if (juego.apertura) dichas.push({ capitulo: juego.capitulo, origen: "apertura", voz: juego.apertura });
    if ((juego.capitulo === 1 || juego.capitulo === 2) && juego.intento === 0) aperturas.push(juego.apertura);
    for (let n = 0; juego.fase === "escena" && n < 60; n++) {
      const respuestas = escenaActual(juego).respuestas;
      const paso = responder(juego, respuestas[Math.floor(rng() * respuestas.length)]!.id);
      expect(paso.rechazada).toBe(false);
      if (paso.reaccion) dichas.push({ capitulo: juego.capitulo, origen: "reaccion", voz: paso.reaccion });
      juego = paso.juego;
    }
    if (juego.fase === "resultado") juego = continuar(juego, DEFAULT_SETTINGS);
  }
  return { final: juego, dichas, aperturas, capitulosJugados };
}

const claves = (p: Partida) => p.dichas.flatMap((d) => d.voz.lineas.map((l) => l.clave));
const textos = (p: Partida, idioma: Idioma) => p.dichas.flatMap((d) => d.voz.lineas.map((l) => traducir(idioma, l.clave, l.vars)));
const PLANES: Plan[] = ["refugio", "escudo"];
const partidas = Array.from({ length: 48 }, (_, i) => jugarPartida(`orquesta-${i}`, PLANES[i % 2]!, azar(i + 1)));

describe("orquesta: la tripulación comenta lo que decide el niño", () => {
  it("las partidas completas llegan a C2 y C3 y la tripulación habla en todas", () => {
    expect(partidas.some((p) => p.capitulosJugados.includes(1))).toBe(true);
    expect(partidas.some((p) => p.capitulosJugados.includes(2))).toBe(true);
    for (const p of partidas) expect(p.dichas.length).toBeGreaterThan(0);
  });

  it("ninguna clave de línea de la tripulación se repite en la partida", () => {
    for (const [i, p] of partidas.entries()) {
      const lista = claves(p);
      expect(new Set(lista).size, `partida ${i}: ${lista.join(", ")}`).toBe(lista.length);
      // Lo que quedó anotado en la memoria es justo lo que se dijo.
      for (const c of lista) expect(p.final.tripulacion.dichas).toContain(c);
    }
  });

  it("cada capítulo C2 y C3 que se empieza por primera vez abre con un recuerdo de una decisión anterior", () => {
    let aperturas = 0;
    for (const p of partidas) for (const a of p.aperturas) {
      expect(a, "falta el recuerdo de apertura").toBeDefined();
      expect(a!.lineas[0]!.clave).toMatch(/^agentes\.recuerdo\./);
      aperturas++;
    }
    expect(aperturas).toBeGreaterThan(20);
  });

  it("toda línea tiene texto en inglés y en español (nada de claves a la vista)", () => {
    for (const p of partidas) for (const d of p.dichas) for (const l of d.voz.lineas) {
      for (const idioma of ["en", "es"] as const) {
        expect(existe(l.clave, idioma), `${l.clave} ${idioma}`).toBe(true);
        expect(traducir(idioma, l.clave, l.vars)).not.toBe(l.clave);
      }
    }
  });

  it("la reacción propone pero no aplica: solo comenta, y habla un miembro con voz propia", () => {
    for (const p of partidas) for (const d of p.dichas) {
      expect(["tess", "nia", "vera"]).toContain(d.voz.hablante);
      expect(d.voz.lineas).toHaveLength(1);
    }
  });

  it("variedad: dos partidas con decisiones o semillas distintas dicen cosas distintas", () => {
    const conjuntos = new Set(partidas.map((p) => claves(p).join("|")));
    expect(conjuntos.size).toBeGreaterThan(20);
    // Mismas respuestas, semillas distintas: cambia quién comenta (la tormenta y la rotación dependen de la semilla).
    const mismas = Array.from({ length: 12 }, (_, i) => jugarPartida(`semilla-${i}`, "escudo", azar(7)));
    expect(new Set(mismas.map((p) => claves(p).join("|"))).size).toBeGreaterThan(1);
    // Mismas semilla y respuestas: idéntico (determinista).
    expect(claves(jugarPartida("semilla-3", "escudo", azar(7)))).toEqual(claves(mismas[3]!));
    // Muestra legible de dos partidas.
    const [a, b] = [partidas[0]!, partidas[1]!];
    console.info("PARTIDA A:", textos(a, "en"), "\nPARTIDA B:", textos(b, "en"));
  });

  it("la reacción llega en el paso que decide el niño y el recuerdo en el juego, y se borra al jugar", () => {
    let j = decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "escudo");
    expect(j.tripulacion.decisiones).toEqual([{ tipo: "subir_escudo", nivel: 2 }]);
    j = empezarCapitulo(j);
    expect(j.apertura).toBeUndefined();
    const paso = responder(j, escenaActual(j).respuestas[0]!.id);
    expect(paso.juego.apertura).toBeUndefined();
  });
});

describe("orquesta: guardado", () => {
  const almacen = () => { const m = new Map<string, string>(); return { setItem: (k: string, v: string) => void m.set(k, v), getItem: (k: string) => m.get(k) ?? null, m }; };

  it("una partida vieja sin `tripulacion` carga con la memoria vacía", () => {
    const a = almacen();
    const { tripulacion: _quitada, ...vieja } = decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio");
    a.setItem(CLAVE_PARTIDA, JSON.stringify(vieja));
    expect(cargar(a)?.tripulacion).toEqual(MEMORIA_TRIPULACION_INICIAL);
  });

  it("una memoria con forma rara también se vacía", () => {
    const a = almacen();
    a.setItem(CLAVE_PARTIDA, JSON.stringify({ ...decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio"), tripulacion: { dichas: 3 } }));
    expect(cargar(a)?.tripulacion).toEqual(MEMORIA_TRIPULACION_INICIAL);
  });

  it("se conserva al guardar y cargar, y al continuar de capítulo", () => {
    const p = partidas.find((x) => x.final.tripulacion.dichas.length > 1 && x.final.fase !== "intro")!;
    const a = almacen();
    guardar(a, p.final);
    expect(cargar(a)?.tripulacion).toEqual(p.final.tripulacion);
  });
});
