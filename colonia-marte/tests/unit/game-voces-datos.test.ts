import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { existe, traducir, type Idioma } from "../../src/game/i18n";
import { MISION_JEZERO, partidaDeMision, type GameState } from "../../src/game/motor";
import {
  controlDesdeLaTierra, FUENTE_RETRASO_SENAL, niaSegunFactor, teoDisponible, teoQueSi, TEXTOS_VOCES, textosDeVoz, USOS_TEO_POR_CAPITULO,
  veraCuentaLaTormenta, type VozDato,
} from "../../src/game/voces-datos";
import { gruposDeTormenta, tormentaDeCapitulo } from "../../src/game/variedad";
import { tormentasCuradas } from "../../src/game/puente-datos";

const IDIOMAS: Idioma[] = ["en", "es"];
/** El json del dataset, leído directo del disco (no por el código bajo prueba). */
const json = (id: string) => JSON.parse(readFileSync(new URL(`../../../data/curated/${id}.json`, import.meta.url), "utf8"));
const estado = (): GameState => partidaDeMision(MISION_JEZERO, "voces");
const todas = tormentasCuradas.map((t) => t.id);
const texto = (v: VozDato, i: Idioma = "en") => textosDeVoz(v, i).join(" ");

/** Toda clave de la voz existe en EN y ES (en los textos propios o en los del juego). */
function claves(v: VozDato) {
  for (const l of v.lineas) {
    for (const idioma of IDIOMAS) {
      const propia = Object.hasOwn(TEXTOS_VOCES[idioma], l.clave);
      expect(propia || existe(l.clave, idioma), `${l.clave} (${idioma})`).toBe(true);
      expect(texto(v, idioma)).not.toContain(l.clave);
      expect(texto(v, idioma)).not.toMatch(/\{\w+\}/);
    }
  }
}

describe("voces con datos: textos", () => {
  it("EN y ES tienen exactamente las mismas claves y ninguna choca con el juego", () => {
    expect(Object.keys(TEXTOS_VOCES.es).sort()).toEqual(Object.keys(TEXTOS_VOCES.en).sort());
    for (const k of Object.keys(TEXTOS_VOCES.en)) expect(existe(k, "en"), k).toBe(false);
  });
  it("todas las voces de todas las tormentas traducen sus claves", () => {
    for (const id of todas) for (const v of [veraCuentaLaTormenta(id), niaSegunFactor(id, estado()), controlDesdeLaTierra(id)]) claves(v);
    const { voz } = teoQueSi(estado(), [{ tipo: "refugiarse" }, { tipo: "subir_escudo", nivel: 2 }], 2);
    claves(voz);
  });
});

describe("Vera cuenta su tormenta", () => {
  it("fecha, clase y velocidad coinciden con el json; la fuente es DONKI", () => {
    for (const id of ["2017-09-10-x82", "2024-05-10-gannon", "2024-10-10-g4"]) {
      const j = json(id);
      const flr = j.fases.find((f: { tipo: string }) => f.tipo === "FLR");
      const cme = j.fases.find((f: { tipo: string }) => f.tipo === "CME");
      const v = veraCuentaLaTormenta(id);
      const vars = v.lineas[0]!.vars!;
      expect(vars.clase).toBe(flr.claseGoes);
      expect(vars.velocidad).toBe(new Intl.NumberFormat("en").format(cme.velocidadKmS));
      expect(texto(v)).toContain(flr.claseGoes);
      expect(v.fuente?.url).toBe(flr.url);
      expect(v.fuente?.url).toContain("DONKI");
      expect(v.fuente?.estadoDato).toBe("curado");
    }
  });
  it("sin FLR solo cuenta la nube", () => {
    const v = veraCuentaLaTormenta("2024-05-20-marte");
    expect(v.lineas[0]!.clave).toBe("voces.vera.cuenta.cme");
    expect(texto(v)).toContain("1,927");
  });
  it("dice \"modelo\" solo en los eventos modelados, y entonces predice la hora de llegada", () => {
    for (const id of todas) {
      const j = json(id);
      for (const idioma of IDIOMAS) {
        const t = texto(veraCuentaLaTormenta(id, idioma), idioma);
        expect(/model/i.test(t), `${id} ${idioma}`).toBe(j.marcoMarte === "modelado");
      }
      const predice = veraCuentaLaTormenta(id).lineas.find((l) => l.clave === "voces.vera.predice");
      if (j.marcoMarte === "modelado") {
        expect(predice?.vars?.hora).toBe(j.llegadaMarte.hora.slice(11, 16));
        expect(veraCuentaLaTormenta(id).fuentes.map((f) => f.url)).toContain(j.llegadaMarte.url);
      } else expect(predice).toBeUndefined();
    }
    expect(texto(veraCuentaLaTormenta("2024-05-11-x58"))).toContain("06:18");
  });
});

describe("Nia según el factor medido", () => {
  it("cambia de consejo entre ×19,4 (refugio) y ×0,9 (aguantar)", () => {
    const alta = niaSegunFactor("2024-05-20-marte", estado());
    const baja = niaSegunFactor("2024-05-14-x87", estado());
    expect(alta.lineas[0]!.clave).toBe("voces.nia.alto");
    expect(baja.lineas[0]!.clave).toBe("voces.nia.bajo");
    expect(alta.propuesta).toEqual({ tipo: "refugiarse" });
    expect(baja.propuesta).toBeUndefined();
    expect(texto(alta)).toMatch(/shelter/);
    expect(texto(baja)).toMatch(/barely moved/);
    expect(texto(baja)).not.toMatch(/shelter/);
  });
  it("las cifras (fondo, pico, factor) son las del json y la fuente es RadLab", () => {
    const m = json("2024-05-20-marte").medicionMarte;
    const v = niaSegunFactor("2024-05-20-marte", estado());
    expect(v.lineas[0]!.vars).toEqual({ fondo: String(m.fondo), pico: String(m.pico), factor: String(m.factor) });
    expect(v.fuente?.url).toBe(m.url);
    expect(v.fuente?.nombreKey).toBe("fuente.radlab");
    const m2 = json("2024-05-14-x87").medicionMarte;
    expect(niaSegunFactor("2024-05-14-x87", estado()).lineas[0]!.vars).toEqual({ fondo: String(m2.fondo), pico: String(m2.pico) });
  });
  it("el corte es 1,5 sobre el factor del json en todas las tormentas; sin medición, prudencia sin cifras", () => {
    for (const id of todas) {
      const m = json(id).medicionMarte;
      const v = niaSegunFactor(id, estado());
      const clave = m ? (m.factor >= 1.5 ? "voces.nia.alto" : "voces.nia.bajo") : "voces.nia.sinMedicion";
      expect(v.lineas[0]!.clave, id).toBe(clave);
      expect(v.propuesta !== undefined, id).toBe(clave !== "voces.nia.bajo");
      if (!m) expect(v.fuentes).toEqual([]);
    }
  });
  it("cita la dosis máxima de la tripulación del estado", () => {
    const s = estado();
    const con: GameState = { ...s, tripulacion: s.tripulacion.map((t, i) => (i === 0 ? { ...t, dosisMSv: 12.5 } : t)) };
    expect(niaSegunFactor("2024-05-20-marte", con).lineas[1]!.vars).toEqual({ dosis: "12.5" });
  });
});

describe("Control desde la Tierra", () => {
  it("dice el Kp del GST del json, con auroras, y la fuente es la fase GST", () => {
    for (const id of todas) {
      const gst = json(id).fases.find((f: { tipo: string }) => f.tipo === "GST");
      const v = controlDesdeLaTierra(id);
      if (gst) {
        expect(v.lineas[0]!.clave).toBe("voces.control.kp");
        expect(v.lineas[0]!.vars!.kp).toBe(new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(gst.kpMax));
        expect(texto(v)).toMatch(/auroras/);
        expect(v.fuentes[0]!.url).toBe(gst.url);
      } else {
        expect(v.lineas[0]!.clave).toBe("voces.control.sinKp");
        expect(texto(v)).not.toMatch(/Kp \d/);
        expect(v.lineas.some((l) => l.clave === "voces.control.kp")).toBe(false);
      }
    }
    expect(texto(controlDesdeLaTierra("2024-10-03-x90"))).toContain("Kp 7.33");
    expect(texto(controlDesdeLaTierra("2024-05-20-marte"))).not.toContain("Kp ");
  });
  it("el retraso es el 4 a 20 de c2.viaje, con la misma fuente (no el cálculo de data/)", () => {
    const v = controlDesdeLaTierra("2024-05-20-marte");
    const l = v.lineas.find((x) => x.clave === "voces.control.retraso")!;
    expect(l.vars).toEqual({ min: "4", max: "20" });
    expect(texto(v)).toContain("4 to 20 minutes");
    expect(texto(v, "es")).toContain("unos 4 a 20 minutos");
    expect(v.fuentes.at(-1)!.nombreKey).toBe("fuente.nasa.retrasoSenal");
    expect(v.fuentes.at(-1)!.url).toBe(FUENTE_RETRASO_SENAL);
    expect(traducir("en", v.fuentes.at(-1)!.nombreKey)).toContain("Deep Space Atomic Clock");
    // c2.viaje dice lo mismo: coherencia entre la voz y la historia.
    expect(traducir("en", "c2.viaje")).toContain("4 to 20 minutes");
  });
});

describe("Teo: ¿y si...?", () => {
  const acciones = [{ tipo: "refugiarse" as const }, { tipo: "subir_escudo" as const, nivel: 2 }];
  it("solo está disponible desde C3", () => {
    expect([1, 2, 3, 4, 5].map(teoDisponible)).toEqual([false, false, true, true, true]);
  });
  it("respeta los usos: gasta uno, avisa cuando quedan pocos y no calcula sin usos", () => {
    const s = estado();
    let usos = USOS_TEO_POR_CAPITULO;
    const a = teoQueSi(s, acciones, usos);
    usos = a.usosRestantes;
    expect(usos).toBe(1);
    expect(a.voz.lineas.map((l) => l.clave)).toContain("agentes.matematico.usos.pocos");
    expect(a.voz.lineas.map((l) => l.clave)).toContain("voces.teo.valoresDeJuego");
    expect(a.voz.lineas.filter((l) => l.clave === "agentes.matematico.opcion")).toHaveLength(2);
    expect(a.voz.hablante).toBe("teo");
    const b = teoQueSi(s, acciones, usos);
    expect(b.usosRestantes).toBe(0);
    expect(b.voz.lineas.map((l) => l.clave)).toContain("agentes.matematico.usos.ultimo");
    const c = teoQueSi(s, acciones, b.usosRestantes);
    expect(c.usosRestantes).toBe(0);
    expect(c.voz.lineas.map((l) => l.clave)).toEqual(["agentes.matematico.usos.ninguno"]);
  });
  it("los números son los del motor y no cambia el estado", () => {
    const s = estado();
    const copia = JSON.stringify(s);
    const { voz } = teoQueSi(s, acciones, 2);
    expect(JSON.stringify(s)).toBe(copia);
    const cambios = voz.lineas.filter((l) => l.clave.startsWith("agentes.matematico.sube") || l.clave.startsWith("agentes.matematico.baja"));
    for (const l of cambios) expect(typeof l.vars!.desde).toBe("number");
    expect(textosDeVoz(voz, "es").join(" ")).not.toMatch(/\{\w+\}/);
  });
});

describe("variedad: dos semillas, dos voces", () => {
  it("la tormenta de la partida cambia lo que dicen Vera, Nia y Control", () => {
    const grupo = gruposDeTormenta();
    const semillas = Array.from({ length: 40 }, (_, i) => `partida-${i}`);
    const par = semillas.flatMap((a) => semillas.map((b) => [a, b] as const)).find(([a, b]) =>
      tormentaDeCapitulo("c1", a) !== tormentaDeCapitulo("c1", b) && tormentaDeCapitulo("c2", a) !== tormentaDeCapitulo("c2", b))!;
    expect(par).toBeDefined();
    const [a, b] = par;
    const c1a = tormentaDeCapitulo("c1", a), c1b = tormentaDeCapitulo("c1", b);
    const c2a = tormentaDeCapitulo("c2", a), c2b = tormentaDeCapitulo("c2", b);
    expect(texto(veraCuentaLaTormenta(c1a))).not.toBe(texto(veraCuentaLaTormenta(c1b)));
    expect(texto(niaSegunFactor(c2a, estado()))).not.toBe(texto(niaSegunFactor(c2b, estado())));
    expect(grupo.c1).toContain(c1a);
    // Muestra legible de las dos partidas.
    console.log(`\n[${a}] Vera C1 (${c1a}): ${texto(veraCuentaLaTormenta(c1a))}\n[${a}] Nia C2 (${c2a}): ${texto(niaSegunFactor(c2a, estado()))}`);
    console.log(`[${b}] Vera C1 (${c1b}): ${texto(veraCuentaLaTormenta(c1b))}\n[${b}] Nia C2 (${c2b}): ${texto(niaSegunFactor(c2b, estado()))}`);
  });
  it("la misma semilla da las mismas voces", () => {
    const id = tormentaDeCapitulo("c2", "repetida");
    expect(niaSegunFactor(id, estado())).toEqual(niaSegunFactor(id, estado()));
  });
});
