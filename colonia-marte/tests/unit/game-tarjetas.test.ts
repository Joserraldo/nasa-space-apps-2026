import { describe, expect, it } from "vitest";
import artemisJson from "../../../data/ciencia/artemis.json";
import csaJson from "../../../data/ciencia/csa.json";
import lunaJson from "../../../data/ciencia/luna.json";
import radiacionJson from "../../../data/ciencia/radiacion.json";
import c1 from "../../data/story/c1.json";
import c2 from "../../data/story/c2.json";
import c3 from "../../data/story/c3.json";
import textosEn from "../../data/story/i18n/tarjetas-en.json";
import textosEs from "../../data/story/i18n/tarjetas-es.json";
import { existe, traducir } from "../../src/game/i18n";
import {
  catalogoTarjetas, COLECCION_VACIA, listaColeccion, momentoDeEscena, MOMENTOS, mostrarTarjeta, registrarVista,
  tarjetaDelMomento, tarjetasLunaDe, textosDeTarjeta, varsDeTarjeta, TEXTOS_TARJETAS, type TarjetaDato,
} from "../../src/game/tarjetas";

const valor = (t: TarjetaDato, nombre: string) => t.valores.find((v) => v.nombre === nombre)?.valor;
const marcas = (s: string) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort();

describe("tarjetas de ciencia: cada momento", () => {
  it("C1 refugio: Artemis I con pico, mediana y veces del dataset", () => {
    const t = tarjetaDelMomento("c1-refugio")!;
    expect(t.id).toBe("artemis-i");
    expect(valor(t, "pico")).toBe(artemisJson.pico.valor);
    expect(valor(t, "mediana")).toBe(artemisJson.medianaCrucero);
    expect(valor(t, "veces")).toBe(artemisJson.vecesPicoSobreCrucero);
    expect(valor(t, "desde")).toBe(artemisJson.desde.slice(0, 10));
    expect(artemisJson.instrumento).toContain(String(valor(t, "instrumento")));
  });

  it("C1 cierre: crucero frente a superficie, 0,64 ± 0,12 de radiacion.json", () => {
    const t = tarjetaDelMomento("c1-cierre")!;
    const sup = radiacionJson.referencias.find((r) => r.id === "marte-superficie")!;
    const cru = radiacionJson.referencias.find((r) => r.id === "marte-crucero")!;
    expect([valor(t, "superficie"), valor(t, "superficieInc")]).toEqual([0.64, 0.12]);
    expect([valor(t, "superficie"), valor(t, "superficieInc"), valor(t, "crucero"), valor(t, "cruceroInc")]).toEqual([sup.valor, sup.incertidumbre, cru.valor, cru.incertidumbre]);
    expect(t.fuente.url).toBe(sup.url);
    expect(textosDeTarjeta(t, "es").texto).toContain("0,64 ± 0,12 mSv");
    expect(textosDeTarjeta(t, "en").texto).toContain("1.84 ± 0.3 mSv");
  });

  it("C3: despensa y granja de la CSA, lechuga OSD-269; los chiles OSD-772 no se repiten", () => {
    expect(tarjetaDelMomento("c3-despensa")!.id).toBe("csa-comer-en-la-estacion");
    expect(tarjetaDelMomento("c3-invernadero")!.id).toBe("csa-granja-espacial");
    expect(tarjetaDelMomento("c3-cultivo")!.id).toBe("OSD-269");
    expect(catalogoTarjetas().some((t) => t.id === "OSD-772")).toBe(false);
    // C3 ya cuenta los chiles en la escena c3-nasa-chiles (mapa).
    expect(c3.escenas.some((e) => e.id === "c3-nasa-chiles")).toBe(true);
  });

  it("final: la Luna de la tormenta jugada, con los números de luna.json", () => {
    const m = lunaJson.mediciones.find((x) => x.id === "2024-05-10-gannon")!;
    const t = tarjetaDelMomento("final-luna", { tormentaId: m.id })!;
    expect(t.id).toBe(`luna-${m.id}`);
    expect([valor(t, "fondo"), valor(t, "pico"), valor(t, "factor"), valor(t, "dia")]).toEqual([m.fondo, m.pico, m.factor, m.diaPico]);
    expect(t.fuente.url).toBe(m.url);
    expect(t.textoKey).toBe("tarjetas.luna.texto");
  });

  it("la Luna respeta sinDatos y las tormentas desconocidas", () => {
    expect(lunaJson.sinDatos.length).toBeGreaterThan(0);
    for (const id of lunaJson.sinDatos) expect(tarjetaDelMomento("final-luna", { tormentaId: id })).toBeNull();
    expect(tarjetaDelMomento("final-luna", { tormentaId: "no-existe" })).toBeNull();
    expect(tarjetaDelMomento("final-luna")).toBeNull();
    const ids = tarjetasLunaDe(["2024-05-10-gannon", ...lunaJson.sinDatos, "2024-05-10-gannon", "2017-09-10-x82"]).map((t) => t.id);
    expect(ids).toEqual(["luna-2024-05-10-gannon", "luna-2017-09-10-x82"]);
  });

  it("si el fondo no era tranquilo, la tarjeta lunar no afirma un factor", () => {
    const m = lunaJson.mediciones.find((x) => !x.fondoTranquilo)!;
    const t = tarjetaDelMomento("final-luna", { tormentaId: m.id })!;
    expect(t.textoKey).toBe("tarjetas.luna.textoRevuelto");
    expect(textosDeTarjeta(t, "en").texto).not.toMatch(/times more/);
  });
});

describe("tarjetas de ciencia: enfermería (C2)", () => {
  it("dosis alta (>= la mitad del límite, como el dosímetro del HUD): radiación OSD-360", () => {
    expect(tarjetaDelMomento("c2-enfermeria", { semilla: "a", tormentaId: "x", dosis: 2, limiteDosis: 4 })!.id).toBe("OSD-360");
    expect(tarjetaDelMomento("c2-enfermeria", { semilla: "b", tormentaId: "y", dosis: 3.9, limiteDosis: 4 })!.id).toBe("OSD-360");
  });

  it("dosis baja: huesos o músculo, nunca OSD-360", () => {
    for (const s of ["a", "b", "c", "d", "e", "f"]) {
      const id = tarjetaDelMomento("c2-enfermeria", { semilla: s, tormentaId: "t", dosis: 0.5, limiteDosis: 4 })!.id;
      expect(["OSD-546", "OSD-326"]).toContain(id);
    }
  });

  it("es determinista: mismos datos, misma tarjeta", () => {
    const ctx = { semilla: "colonia-c2-0", tormentaId: "2024-05-20-marte" };
    expect(tarjetaDelMomento("c2-enfermeria", ctx)!.id).toBe(tarjetaDelMomento("c2-enfermeria", ctx)!.id);
  });

  it("variedad: semillas o tormentas distintas cambian la tarjeta", () => {
    const base = { dosis: 0.5, limiteDosis: 4 };
    const porSemilla = new Set(["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"].map((s) => tarjetaDelMomento("c2-enfermeria", { ...base, semilla: s, tormentaId: "2024-05-20-marte" })!.id));
    const porTormenta = new Set(lunaJson.mediciones.map((m) => tarjetaDelMomento("c2-enfermeria", { ...base, semilla: "s", tormentaId: m.id })!.id));
    const porDosis = new Set([0.5, 3].map((dosis) => tarjetaDelMomento("c2-enfermeria", { semilla: "s", tormentaId: "t", dosis, limiteDosis: 4 })!.id));
    expect(porSemilla.size).toBeGreaterThan(1);
    expect(porTormenta.size).toBeGreaterThan(1);
    expect(porDosis.size).toBe(2);
  });

  it("sin dosis se sortea entre las tres", () => {
    const ids = new Set(Array.from({ length: 40 }, (_, i) => tarjetaDelMomento("c2-enfermeria", { semilla: `s${i}` })!.id));
    expect([...ids].sort()).toEqual(["OSD-326", "OSD-360", "OSD-546"]);
  });
});

describe("tarjetas de ciencia: sin repetir y colección", () => {
  it("una tarjeta ya vista no vuelve a salir; la enfermería pasa a la siguiente y luego se agota", () => {
    let col = COLECCION_VACIA;
    const vistos: string[] = [];
    for (let i = 0; i < 4; i++) {
      const r = mostrarTarjeta(col, "c2-enfermeria", { semilla: "s", tormentaId: "t" });
      col = r.coleccion;
      if (r.tarjeta) vistos.push(r.tarjeta.id);
    }
    expect(vistos).toHaveLength(3);
    expect(new Set(vistos).size).toBe(3);
    expect(mostrarTarjeta(col, "c2-enfermeria").tarjeta).toBeNull();
    const otra = mostrarTarjeta(COLECCION_VACIA, "c1-refugio");
    expect(mostrarTarjeta(otra.coleccion, "c1-refugio").tarjeta).toBeNull();
    expect(mostrarTarjeta(otra.coleccion, "c1-refugio").coleccion).toBe(otra.coleccion);
  });

  it("una partida completa no repite ninguna tarjeta", () => {
    let col = COLECCION_VACIA;
    const ids: string[] = [];
    for (const momento of [...MOMENTOS, ...MOMENTOS]) {
      const r = mostrarTarjeta(col, momento, { semilla: "s", tormentaId: "2024-05-10-gannon", dosis: 1, limiteDosis: 4 });
      col = r.coleccion;
      if (r.tarjeta) ids.push(r.tarjeta.id);
    }
    // El segundo pase solo trae una tarjeta más: la enfermería pasa a otro estudio; el resto ya se vio.
    expect(ids).toHaveLength(MOMENTOS.length + 1);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("la colección lista las vistas en el orden del catálogo y cuenta el total", () => {
    let col = registrarVista(COLECCION_VACIA, "OSD-269");
    col = registrarVista(col, "artemis-i");
    col = registrarVista(col, "artemis-i");
    expect(col.vistas).toEqual(["OSD-269", "artemis-i"]);
    const l = listaColeccion(col);
    expect(l.vistas.map((t) => t.id)).toEqual(["artemis-i", "OSD-269"]);
    expect(l.total).toBe(8 + lunaJson.mediciones.length);
    expect(JSON.parse(JSON.stringify(col))).toEqual(col);
  });
});

describe("tarjetas de ciencia: créditos, fuentes y textos", () => {
  it("toda tarjeta CSA lleva el crédito, y solo ellas", () => {
    const csaIds = csaJson.tarjetas.map((t) => t.id);
    const catalogo = catalogoTarjetas();
    for (const id of csaIds) {
      const t = catalogo.find((x) => x.id === id)!;
      expect(t.creditoKey, id).toBe("datos.credito.csa");
      expect(textosDeTarjeta(t, "en").credito).toBe(csaJson.credito);
      expect(textosDeTarjeta(t, "es").credito).toContain(csaJson.credito);
      expect(t.fuente.url.startsWith("https://www.asc-csa.gc.ca/")).toBe(true);
    }
    for (const t of catalogo.filter((x) => !csaIds.includes(x.id))) expect(t.creditoKey, t.id).toBeUndefined();
  });

  it("toda tarjeta tiene fuente con url y textos en inglés y español, sin claves ni variables sueltas", () => {
    for (const t of catalogoTarjetas()) {
      expect(t.fuente.url, t.id).toMatch(/^https:\/\//);
      expect(existe(t.fuente.nombreKey, "en"), t.fuente.nombreKey).toBe(true);
      for (const idioma of ["en", "es"] as const) {
        const x = textosDeTarjeta(t, idioma);
        expect(x.titulo, `${t.id} ${idioma}`).not.toBe(t.tituloKey);
        expect(x.texto, `${t.id} ${idioma}`).not.toBe(t.textoKey);
        expect(x.texto, `${t.id} ${idioma}`).not.toMatch(/\{|\}/);
        expect(x.fuente).not.toBe(t.fuente.nombreKey);
      }
      expect(textosDeTarjeta(t, "es").texto, t.id).not.toBe(textosDeTarjeta(t, "en").texto);
    }
  });

  it("los textos nuevos tienen las mismas claves y variables en inglés y español", () => {
    expect(Object.keys(textosEs).sort()).toEqual(Object.keys(textosEn).sort());
    for (const [k, v] of Object.entries(textosEn)) expect(marcas((textosEs as Record<string, string>)[k]!), k).toEqual(marcas(v));
    expect(TEXTOS_TARJETAS.es).toBe(textosEs);
  });

  it("los números salen formateados por idioma", () => {
    const t = tarjetaDelMomento("c1-cierre")!;
    expect(varsDeTarjeta(t, "es").superficie).toBe("0,64");
    expect(varsDeTarjeta(t, "en").superficie).toBe("0.64");
    expect(varsDeTarjeta(tarjetaDelMomento("c1-refugio")!, "en").desde).toBe("November 16, 2022");
  });

  it("los textos OSDR/CSA reutilizados existen en data/i18n", () => {
    for (const id of ["OSD-360", "OSD-546", "OSD-326", "OSD-269", "csa-comer-en-la-estacion", "csa-granja-espacial"])
      expect(traducir("en", `datos.ciencia.${id}.titulo`)).not.toContain("datos.ciencia");
  });
});

describe("tarjetas de ciencia: escenas de la historia", () => {
  const escenas = new Map([...c1.escenas, ...c2.escenas, ...c3.escenas].map((e) => [e.id, e]));

  it("cada escena mapeada existe en el guion y en la sala esperada", () => {
    const esperado: [string, string, string][] = [
      ["c1-nia", "c1-refugio", "nave-refugio"], ["c1-iris", "c1-refugio", "nave-refugio"], ["c1-dilema", "c1-refugio", "nave-refugio"],
      ["c1-espera", "c1-cierre", "nave-puente"], ["c2-nia", "c2-enfermeria", "colonia-exterior"], ["c3-despensa", "c3-despensa", "colonia-despensa"],
      ["c3-invernadero-nuevo", "c3-invernadero", "colonia-invernadero"], ["c3-invernadero-reactivado", "c3-invernadero", "colonia-invernadero"],
      ["c3-cosecha", "c3-cultivo", "colonia-invernadero"],
    ];
    for (const [escena, momento, sala] of esperado) {
      expect(escenas.get(escena)?.sala, escena).toBe(sala);
      expect(momentoDeEscena(escena), escena).toBe(momento);
    }
    expect(momentoDeEscena("c3-mapa")).toBeNull();
  });

  it("todos los momentos tienen alguna escena", () => {
    const usados = new Set([...escenas.keys()].map(momentoDeEscena));
    for (const m of MOMENTOS.filter((x) => x !== "final-luna")) expect(usados.has(m), m).toBe(true);
  });
});
