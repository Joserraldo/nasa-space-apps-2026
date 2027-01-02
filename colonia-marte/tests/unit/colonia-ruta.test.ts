import { describe, expect, it } from "vitest";
import en from "../../data/story/i18n/en.json";
import es from "../../data/story/i18n/es.json";
import { continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, responder, type Juego } from "../../src/game/flujo";
import { avisar, type HechoSala } from "../../src/game/hechos-sala";
import { pasoCampo, pasoDentro, pasoEsclusa, pasoLlega, pasoRefugio, pasoSale, pasoSello, selloFirme, tarda, teclaEntrada, tramoDe, type Tramo, type VeEntrada } from "../../src/ui/organisms/colonia-ruta";
import { Esclusa, haciaDonde } from "../../src/scenes/colonia/entrada/esclusa";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

type Dificultad = typeof DEFAULT_SETTINGS.difficulty;
/** The first game, trying the answers in order, that `vale`. */
function busca(j: Juego, vale: (j: Juego) => boolean): Juego | null {
  if (vale(j)) return j; if (j.fase !== "escena") return null;
  for (const { id } of escenaActual(j).respuestas) { const r = responder(j, id), x = r.rechazada ? null : busca(r.juego, vale); if (x) return x; }
  return null;
}
function alLlegar(difficulty: Dificultad): Juego {
  const ajustes = { ...DEFAULT_SETTINGS, difficulty }, uno = busca(empezarCapitulo(decidirEnIntro(nuevoJuego(ajustes), "refugio")), (j) => j.fase !== "escena" && j.partida.resultado === "exito")!;
  return busca(empezarCapitulo(continuar(uno, ajustes)), (j) => j.fase === "escena" && j.colonia?.sitio === "llanura-central" && tramoDe(escenaActual(j).id) === "llega")!;
}
/** What she does in each stretch, in the order in which the walk tells it. */
const CAMINO: [Tramo, HechoSala][] = [["llega", { tipo: "panel-abierto" }], ["campo", { tipo: "antena-apuntada" }], ["esclusa", { tipo: "iris-revisada" }], ["refugio", { tipo: "refugio-cerrado" }], ["informe", { tipo: "informe-enviado" }], ["sello", { tipo: "sello-revisado", donde: "puerta" }], ["sello", { tipo: "respuesta-leida" }]];

describe("chapter 2, walked", () => {
  it.each(["easy", "medium", "hard"] as Dificultad[])("what her hands do takes the story to its end (%s)", (dificultad) => {
    let j = alLlegar(dificultad);
    for (const [tramo, hecho] of CAMINO) {
      // `iris-revisada` is told from inside the shelter, before its own scene comes: it is kept.
      const donde = tramoDe(escenaActual(j).id); expect([tramo, "refugio"], hecho.tipo).toContain(donde);
      let r = avisar(j, hecho); for (let i = 0; r.estado === "no-alcanza" && i < 12; i++) r = avisar(r.juego, hecho);
      expect(["aplicado", "guardado"], hecho.tipo).toContain(r.estado); j = r.juego;
    }
    expect(j.fase).not.toBe("escena"); expect(j.partida.resultado).toBe("exito");
  });

  it("with the air halfway, what comes next, what the key says and what the valve does are the same thing", () => {
    const hoja = { abre: 0, seguros: 1 };
    for (let presion = .65; presion <= 65; presion += .05) for (const saliendo of [false, true]) {
      const e: VeEntrada = { presion, aguja: presion, silba: false, valvula: 0, saliendo, afuera: hoja, adentro: hoja, limpio: 1, conCasco: true, z: 1 }, p = saliendo ? pasoSale(e, true) : pasoDentro(e, false), pide = p?.clave ?? "adentro", aqui = `${presion.toFixed(2)} ${saliendo}`;
      if (p?.en === "valvula") { expect(teclaEntrada("valvula", e), aqui).toBe(pide); expect(haciaDonde(presion, saliendo), aqui).toBe(pide === "aire" ? 1 : -1); }
      // And whenever she is sent to a hatch, the air lets it open.
      else { const m = new Esclusa(); m.dejar(presion, false, false); expect(m.diferencia(saliendo ? "afuera" : "adentro"), aqui).toBeLessThanOrEqual(1); }
    }
  });

  const shut = { abre: 0, seguros: 1 }, open = { abre: 1, seguros: 0 }, full: VeEntrada = { presion: 65, aguja: 65, silba: false, valvula: 0, saliendo: false, afuera: shut, adentro: shut, limpio: 1, conCasco: true, z: 1 };
  it("at the seal, an open hatch is asked to be shut: the needle is only watched when it can tell something", () => {
    expect(pasoSello(full).clave).toBe("sello"); expect(selloFirme(full)).toBe(true);
    for (const adentro of [open, { abre: .3, seguros: 0 }, { abre: 0, seguros: .4 }]) { const e = { ...full, adentro }; expect(pasoSello(e)).toEqual({ clave: "cierraAdentro", en: "adentro" }); expect(selloFirme(e)).toBe(false); }
    expect(pasoSello({ ...full, afuera: open, presion: .7 }).clave).toBe("cerrar"); expect(pasoSello({ ...full, presion: 30 }).clave).toBe("aire");
    // Whatever the state, if there is nothing else to be done the seal holds: she never waits for nothing.
    for (const presion of [.7, 20, 46, 62, 63, 64, 65]) for (const afuera of [shut, open]) for (const adentro of [shut, open]) { const e = { ...full, presion, aguja: presion, afuera, adentro }; if (pasoSello(e).clave === "sello") expect(selloFirme(e), JSON.stringify(e)).toBe(true); }
  });
  it("in every place, one thing leads to the next", () => {
    const e = { ...full, afuera: open, presion: .7, limpio: .1 }; expect(pasoLlega(e, false)!.clave).toBe("cerrar"); expect(pasoLlega({ ...e, afuera: shut }, false)!.clave).toBe("limpiar"); expect(pasoLlega({ ...e, afuera: shut, limpio: .9 }, false)!.clave).toBe("aire");
    expect(pasoLlega(full, false)!.clave).toBe("adentro"); expect(pasoLlega({ ...full, adentro: open }, false)!.clave).toBe("cruza"); expect(pasoLlega({ ...full, adentro: open }, true)!.clave).toBe("casco"); expect(pasoLlega({ ...full, adentro: open, conCasco: false }, true)).toBeNull();
    expect(pasoEsclusa({ ...full, adentro: open }, true).clave).toBe("tunel");
    const p = (abre: number, deFrente: number, polvo: number) => ({ abre, deFrente, polvo }), campo = (...paneles: ReturnType<typeof p>[]) => ({ paneles, parte: 0, enlazada: false });
    expect(pasoCampo(campo(p(1, 1, 0), p(0, 1, 0)), false)).toEqual({ clave: "paneles", en: 1, n: 1 }); expect(pasoCampo(campo(p(1, .9, .2), p(1, .2, 0)), false)).toEqual({ clave: "girar", en: 1 }); expect(pasoCampo(campo(p(1, .9, .2), p(1, .9, .7)), false)).toEqual({ clave: "barrer", en: 1 });
    expect(pasoCampo(campo(), true)!.clave).toBe("antena"); expect(pasoCampo({ ...campo(), enlazada: true }, true)).toBeNull();
    const r = (llave: number, agua: number, puerta: number) => pasoRefugio({ columnas: [{ llave: 1, agua: 3 }, { llave, agua }], puerta }, 3)?.clave; expect([r(0, 0, 0), r(1, 1, 0), r(1, 3, .4), r(1, 3, 1)]).toEqual(["bolsas", "llenando", "puerta", undefined]);
  });

  it("with less motion the waits for a movement get short, and the time to read does not", () => {
    expect([tarda(640, true, false), tarda(100, true, false), tarda(9000, true, true), tarda(9000, false, false)]).toEqual([250, 100, 9000, 9000]);
  });

  it("every text of the walk is in both languages", () => {
    expect(Object.keys(es).filter((k) => k.startsWith("colonia.")).sort()).toEqual(Object.keys(en).filter((k) => k.startsWith("colonia.")).sort());
    for (const c of ["afuera", "adentro", "valvula", "casco", "cepillo", "aspiradora", "tunel"] as const) for (const h of [shut, open]) for (const v of [{}, { silba: true }, { saliendo: true }, { conCasco: false }]) { const k = `colonia.tecla.${teclaEntrada(c, { ...full, afuera: h, adentro: h, ...v })}`; expect(en, k).toHaveProperty([k]); }
    const mios = Object.keys(en).filter((k) => k.startsWith("colonia.")); expect(mios.length).toBeGreaterThan(70);
    for (const k of mios) expect((es as Record<string, string>)[k], k).toBeTruthy();
    // Every key the code can ask for exists: the literal ones, and those of the steps.
    const fuentes = Object.values(import.meta.glob("../../src/ui/organisms/colonia*.ts", { eager: true, query: "?raw", import: "default" }) as Record<string, string>).join("\n");
    const pide = [...fuentes.matchAll(/(?:paso(?:<[^>]*>)?\(|clave: )"(\w+)"/g)].map((m) => m[1]!), dice = [...fuentes.matchAll(/unaVez\("([\w.]+)"/g)].map((m) => `colonia.dice.${m[1]}`);
    expect(pide.length).toBeGreaterThan(15); for (const k of dice) expect(en, k).toHaveProperty([k]);
    for (const k of pide) expect(`colonia.paso.${k}` in en || `colonia.tecla.${k}` in en, k).toBe(true);
  });
});
