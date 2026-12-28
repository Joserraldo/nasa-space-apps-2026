import { describe, expect, it } from "vitest";
import { continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, reiniciar, responder, type Juego } from "../../src/game/flujo";
import { cargar, guardar } from "../../src/game/guardado";
import { traducir } from "../../src/game/i18n";
import { MISION_JEZERO, MISION_VIAJE_MARTE, SEMILLA_DORADA, semillaDelDia } from "../../src/game/motor";
import { tormentasCuradas } from "../../src/game/puente-datos";
import {
  datosDeTormenta, fichaDeTormenta, gruposDeTormenta, lineaDeAviso, misionConTormenta, regionSugerida, semillaDeReto, tormentaDeCapitulo,
} from "../../src/game/variedad";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

const semillas = Array.from({ length: 60 }, (_, i) => `partida-${i}`);

describe("variedad: grupos derivados de los datos", () => {
  it("C1 son los eventos con SEP y C2 los que tienen medición RAD", () => {
    const g = gruposDeTormenta();
    expect(g.c1).toEqual(["2017-09-06-x93", "2017-09-10-x82", "2024-05-10-gannon", "2024-05-11-x58", "2024-10-10-g4"].sort((a, b) =>
      tormentasCuradas.findIndex((t) => t.id === a) - tormentasCuradas.findIndex((t) => t.id === b)));
    expect(g.c2.sort()).toEqual(["2017-09-06-x93", "2017-09-10-x82", "2024-05-10-gannon", "2024-05-11-x58", "2024-05-14-x87", "2024-05-20-marte"]);
    expect(g.c1).toContain(MISION_VIAJE_MARTE.tormentaId);
    expect(g.c2).toContain(MISION_JEZERO.tormentaId);
  });

  it("la semilla dorada conserva las tormentas de siempre", () => {
    expect(tormentaDeCapitulo("c1", SEMILLA_DORADA)).toBe("2024-05-10-gannon");
    expect(tormentaDeCapitulo("c2", SEMILLA_DORADA)).toBe("2024-05-20-marte");
    expect(lineaDeAviso("c1", SEMILLA_DORADA, "en")).toBeNull();
    expect(lineaDeAviso("c2", SEMILLA_DORADA, "es")).toBeNull();
  });

  it("es determinista, siempre cae en su grupo y varía entre semillas", () => {
    const g = gruposDeTormenta();
    for (const s of semillas) {
      expect(tormentaDeCapitulo("c1", s)).toBe(tormentaDeCapitulo("c1", s));
      expect(g.c1).toContain(tormentaDeCapitulo("c1", s));
      expect(g.c2).toContain(tormentaDeCapitulo("c2", s));
    }
    expect(new Set(semillas.map((s) => tormentaDeCapitulo("c1", s))).size).toBe(g.c1.length);
    expect(new Set(semillas.map((s) => tormentaDeCapitulo("c2", s))).size).toBe(g.c2.length);
  });

  it("C2 nunca repite la tormenta de C1 y sigue cubriendo sus 6 eventos", () => {
    for (const s of semillas) expect(tormentaDeCapitulo("c2", s), s).not.toBe(tormentaDeCapitulo("c1", s));
    expect(new Set(semillas.map((s) => tormentaDeCapitulo("c2", s))).size).toBe(6);
  });

  it("el reto de la clase: la misma fecha da las mismas tormentas", () => {
    expect(semillaDeReto("2026-12-01")).toBe(semillaDelDia("2026-12-01"));
    expect(tormentaDeCapitulo("c1", semillaDeReto("2026-12-01"))).toBe(tormentaDeCapitulo("c1", semillaDeReto("2026-12-01")));
  });

  it("misionConTormenta no muta la misión original", () => {
    const antes = MISION_JEZERO.tormentaId;
    const otra = misionConTormenta(MISION_JEZERO, "2017-09-10-x82");
    expect(otra.tormentaId).toBe("2017-09-10-x82");
    expect(MISION_JEZERO.tormentaId).toBe(antes);
    expect(otra.sitiosCandidatos).toBe(MISION_JEZERO.sitiosCandidatos);
  });

  it("regionSugerida es uno de los 4 sitios y cambia entre semillas", () => {
    const ids = MISION_JEZERO.sitiosCandidatos.map((s) => s.id);
    const vistas = new Set(semillas.map(regionSugerida));
    for (const r of vistas) expect(ids).toContain(r);
    expect(vistas.size).toBe(4);
  });
});

describe("variedad: datos de cada tormenta", () => {
  it("lee del evento curado", () => {
    expect(datosDeTormenta("2017-09-10-x82")).toEqual({
      id: "2017-09-10-x82", fecha: "2017-09-10", claseGoes: "X8.2", velocidadKmS: 2650, marte: { tipo: "medido", factor: 2.3, aumento: true },
    });
    expect(datosDeTormenta("2024-05-14-x87").marte).toEqual({ tipo: "medido", factor: 0.9, aumento: false });
    expect(datosDeTormenta("2024-10-10-g4")).toMatchObject({ kpMax: 8.67, marte: { tipo: "modelado" } });
    expect(datosDeTormenta("2024-05-20-marte").claseGoes).toBeUndefined();
    expect(() => datosDeTormenta("no-existe")).toThrow();
  });

  it("hay ficha de fuente para cada tormenta de los grupos", () => {
    for (const id of new Set([...gruposDeTormenta().c1, ...gruposDeTormenta().c2])) expect(fichaDeTormenta(id)?.url, id).toMatch(/^https:/);
  });

  it("la línea de aviso trae fecha, clase y factor reales en los dos idiomas", () => {
    const s = semillas.find((x) => tormentaDeCapitulo("c1", x) === "2017-09-10-x82")!;
    expect(traducir("en", ...(Object.values(lineaDeAviso("c1", s, "en")!) as [string, never]))).toBe("A real storm from September 10, 2017! The Sun let out a X8.2 flare.");
    const c2 = semillas.find((x) => tormentaDeCapitulo("c2", x) === "2017-09-10-x82")!;
    const l = lineaDeAviso("c2", c2, "es")!;
    expect(traducir("es", l.clave, l.vars)).toBe("¡Una tormenta real del 10 de septiembre de 2017! Curiosity midió 2,3 veces más radiación en Marte.");
    const x87 = semillas.find((x) => tormentaDeCapitulo("c2", x) === "2024-05-14-x87")!;
    expect(lineaDeAviso("c2", x87, "en")!.clave).toBe("c2.aviso.sinAumento");
  });
});

describe("variedad: dos partidas con semillas distintas", () => {
  const A = SEMILLA_DORADA;
  const B = semillas.find((s) => tormentaDeCapitulo("c1", s) !== "2024-05-10-gannon" && tormentaDeCapitulo("c2", s) !== "2024-05-20-marte")!;

  it("cambia la tormenta de C1 y C2 y la región, y la dorada queda igual", () => {
    const a = nuevoJuego(DEFAULT_SETTINGS, A);
    const b = nuevoJuego(DEFAULT_SETTINGS, B);
    expect(nuevoJuego(DEFAULT_SETTINGS).partida).toEqual(a.partida);
    expect(a.partida.tormenta?.id).toBe("2024-05-10-gannon");
    expect(b.partida.tormenta?.id).not.toBe(a.partida.tormenta?.id);
    const c2 = (j: Juego) => continuar({ ...j, fase: "resultado", partida: { ...j.partida, resultado: "exito" } }, DEFAULT_SETTINGS);
    const a2 = c2(a), b2 = c2(b);
    expect(a2.partida.tormenta?.id).toBe("2024-05-20-marte");
    expect(b2.partida.tormenta?.id).not.toBe("2024-05-20-marte");
    expect(b2.semilla).toBe(B);
    expect(regionSugerida(B)).not.toBe(regionSugerida(A));
    console.log(`semilla ${A}: C1 ${a.partida.tormenta?.id} | C2 ${a2.partida.tormenta?.id} | región ${regionSugerida(A)}`);
    console.log(`semilla ${B}: C1 ${b.partida.tormenta?.id} | C2 ${b2.partida.tormenta?.id} | región ${regionSugerida(B)}`);
  });

  it("empezar de nuevo un capítulo conserva la tormenta de la partida", () => {
    const j = nuevoJuego(DEFAULT_SETTINGS, B);
    expect(reiniciar(j, DEFAULT_SETTINGS).semilla).toBe(B);
    const c2 = continuar({ ...j, fase: "resultado", partida: { ...j.partida, resultado: "exito" } }, DEFAULT_SETTINGS);
    const otra = reiniciar(c2, DEFAULT_SETTINGS);
    expect(otra.capitulo).toBe(1);
    expect(otra.semilla).toBe(B);
    expect(otra.partida.tormenta).toEqual(c2.partida.tormenta);
  });

  it("la semilla sobrevive a guardar y cargar; sin ella se asume la dorada", () => {
    const m = new Map<string, string>();
    const alm = { setItem: (k: string, v: string) => void m.set(k, v), getItem: (k: string) => m.get(k) ?? null };
    const j = decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS, B), "refugio");
    guardar(alm, j);
    expect(cargar(alm)?.semilla).toBe(B);
    const { semilla: _s, ...sinSemilla } = j;
    guardar(alm, sinSemilla as Juego);
    expect(cargar(alm)?.semilla).toBeUndefined();
    guardar(alm, { ...j, semilla: 5 } as unknown as Juego);
    expect(cargar(alm)).toBeNull();
  });
});

/** Todas las rutas de un capítulo: ¿sigue habiendo forma de ganar con cada tormenta? */
function rutas(inicio: Juego): (Juego & { elegidas: string[] })[] {
  const fin: (Juego & { elegidas: string[] })[] = [];
  const seguir = (juego: Juego, n: number, elegidas: string[]) => {
    if (juego.fase !== "escena") { fin.push({ ...juego, elegidas }); return; }
    expect(n).toBeLessThan(30);
    for (const r of escenaActual(juego).respuestas) seguir(responder(juego, r.id).juego, n + 1, [...elegidas, `${escenaActual(juego).id}:${r.id}`]);
  };
  seguir(empezarCapitulo(inicio), 0, []);
  return fin;
}

describe("variedad: balance con cada tormenta", () => {
  const ganan = (l: Juego[]) => l.filter((j) => j.partida.resultado === "exito").length / l.length;
  for (const id of gruposDeTormenta().c1) {
    const s = semillas.find((x) => tormentaDeCapitulo("c1", x) === id)!;
    it(`C1 con ${id}: hay forma de ganar y no se gana siempre`, () => {
      const l = rutas(decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS, s), "refugio"));
      expect(ganan(l)).toBeGreaterThan(0.15);
      expect(ganan(l)).toBeLessThan(1);
    });
  }
  for (const id of gruposDeTormenta().c2) {
    const s = semillas.find((x) => tormentaDeCapitulo("c2", x) === id)!;
    it(`C2 con ${id} (factor ${datosDeTormenta(id).marte.tipo === "medido" ? (datosDeTormenta(id).marte as { factor: number }).factor : "-"}): hay forma de ganar`, () => {
      const c1 = rutas(decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS, s), "refugio")).find((j) => j.partida.resultado === "exito")!;
      const l = rutas(continuar(c1, DEFAULT_SETTINGS));
      expect(l.every((j) => j.partida.tormenta?.id === id)).toBe(true);
      expect(ganan(l)).toBeGreaterThan(0.15);
      const aguantar = l.filter((j) => j.elegidas.includes("c2-dilema:aguantar"));
      console.log(`C2 ${id}: gana ${(ganan(l) * 100).toFixed(0)}%, aguantar gana ${(ganan(aguantar) * 100).toFixed(0)}%`);
      // Hallazgo de balance: con los factores medidos bajos (x0,9 a x2,3) aguantar SIEMPRE gana. Solo la tormenta
      // del 20 de mayo (x19,4) castiga a quien no se protege. Se documenta en el PR; no se esconde.
      if (id === MISION_JEZERO.tormentaId) expect(ganan(aguantar)).toBeLessThan(0.2); // con #473 (costo visible) mide ~11%
      else expect(ganan(aguantar)).toBeGreaterThan(0.9);
    });
  }
});
