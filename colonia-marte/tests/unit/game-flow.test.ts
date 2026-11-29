import { describe, expect, it } from "vitest";
import { cargar, CLAVE_PARTIDA, guardar } from "../../src/game/guardado";
import { continuar, decidirEnIntro, empezarCapitulo, escenaActual, misionDe, nuevoJuego, responder, vistaDe, type Juego, type Plan } from "../../src/game/flujo";
import { esMisionCultivo, partidaDeMision } from "../../src/game/motor";
import { estadoDialogo, estadoHud, estadoPausa, estadoTarjeta } from "../../src/game/adaptador";
import { DEFAULT_SETTINGS, resetProgress, type SettingsState } from "../../src/ui/state/settings";

const AJUSTES: Record<string, SettingsState> = { facil: DEFAULT_SETTINGS, media: { ...DEFAULT_SETTINGS, difficulty: "medium" } };

interface Ruta { final: Juego; elegidas: string[] }

/** Recorre todas las decisiones posibles de un capítulo. */
function rutas(inicio: Juego): Ruta[] {
  const fin: Ruta[] = [];
  const seguir = (juego: Juego, elegidas: string[]) => {
    if (juego.fase !== "escena") { fin.push({ final: juego, elegidas }); return; }
    expect(elegidas.length, "el capítulo no termina").toBeLessThan(30);
    const escena = escenaActual(juego);
    expect(escena.respuestas.length).toBeGreaterThan(0);
    // Dos respuestas «seguir» dejan la partida idéntica: contarlas como rutas distintas inflaría las proporciones.
    const soloSeguir = escena.respuestas.every((r) => r.hace.tipo === "seguir");
    for (const r of soloSeguir ? escena.respuestas.slice(0, 1) : escena.respuestas) {
      const paso = responder(juego, r.id);
      expect(paso.rechazada, `${escena.id} ${r.id}`).toBe(false);
      seguir(paso.juego, [...elegidas, `${escena.id}:${r.id}`]);
    }
  };
  seguir(empezarCapitulo(inicio), []);
  return fin;
}

const ganadas = (lista: Ruta[]) => lista.filter((r) => r.final.partida.resultado === "exito").length / lista.length;

function elegir(juego: Juego, ...ids: string[]): Juego {
  for (const id of ids) {
    const paso = responder(juego, id);
    expect(paso.rechazada, `${escenaActual(juego).id}:${id}`).toBe(false);
    juego = paso.juego;
  }
  return juego;
}

function enCapitulo2(ajustes: SettingsState): Juego {
  const c1 = rutas(decidirEnIntro(nuevoJuego(ajustes), "refugio")).find((r) => r.final.partida.resultado === "exito")!;
  return continuar(c1.final, ajustes);
}

describe("flujo del juego", () => {
  it("C2 suelta el satélite y abre su mapa antes de elegir sitio", () => {
    const lanzamiento = empezarCapitulo(enCapitulo2(DEFAULT_SETTINGS));
    const barrido = elegir(lanzamiento, "ok");
    expect(barrido.partida.tick).toBe(lanzamiento.partida.tick);
    expect(escenaActual(barrido)).toMatchObject({ id: "c2-ruta", respuestas: [{ id: "ok", texto: "c2.mapa.verSitios" }] });
    expect(escenaActual(elegir(barrido, "ok")).respuestas.map(r => r.id)).toEqual(["llanura", "rover", "pared"]);
  });

  it("C1 orienta el siguiente intento desde una derrota real por aire", () => {
    const inicio = decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio");
    const derrota = rutas(inicio).find(r => r.final.partida.resultado === "fallo" &&
      r.final.partida.recursos.soporte_vital === 0)!;
    expect(estadoTarjeta(vistaDe(derrota.final), "es").consejo).toBe("Prueba instalar el reciclador de aire primero.");
    expect(estadoTarjeta(vistaDe(derrota.final), "en").consejo).toBe("Try installing the air recycler first.");
  });

  it("compara los costos propios del sitio y del panel sin mezclarlos con el consumo del turno", () => {
    const sitio = elegir(empezarCapitulo(enCapitulo2(DEFAULT_SETTINGS)), "ok", "ok");
    const vista = (j: Juego, id: string, cifras: boolean) =>
      estadoDialogo(escenaActual(j), "es", undefined, cifras).replies.find(r => r.id === id)?.comparison;
    expect(vista(sitio, "llanura", true)).toMatchObject([
      { glyph: "battery", label: "Energía −3", direction: "loss", timing: "now", amount: 3 },
      { glyph: "shield", label: "Escudo −8", direction: "loss", timing: "now", amount: 8 },
    ]);
    expect(vista(sitio, "pared", false)?.map(r => r.label)).toContain("Luego: ganas un poco de escudo");
    const modulo = elegir(sitio, "llanura");
    expect(vista(modulo, "panel_solar", false)).toEqual([
      { glyph: "battery", label: "Usas algo de energía", shortLabel: "Energía", direction: "loss", timing: "now" },
      { glyph: "air", label: "Usas un poco de aire", shortLabel: "Aire", direction: "loss", timing: "now" },
      { glyph: "battery", label: "Luego: ganas mucha energía", shortLabel: "Energía", direction: "gain", timing: "later" },
    ]);
    expect(estadoDialogo(escenaActual(modulo), "en").replies[0]?.comparison?.map(effect => effect.shortLabel))
      .toEqual(["Energy", "Air", "Energy"]);
  });

  it("C2 elige el refugio desde fuera y pierde la producción del invernadero instalado", () => {
    const dilema = elegir(empezarCapitulo(enCapitulo2(DEFAULT_SETTINGS)), "ok", "ok", "llanura",
      "panel_solar", "invernadero", "ok", "ok", "ok", "revisar");
    expect(escenaActual(dilema).sala).toBe("colonia-refugio");
    expect(estadoDialogo(escenaActual(dilema), "es").replies[0]!.label).toBe("Refugio central: apagar invernadero");
    const refugio = elegir(dilema, "refugio_y_apagar_invernadero");
    expect(escenaActual(refugio).sala).toBe("colonia-refugio");
    expect(refugio.partida.causas).toContainEqual(expect.objectContaining({ descripcionKey: "causa.apagar_invernadero", delta: -10 }));
    expect(escenaActual(elegir(dilema, "subir_escudo")).sala).toBe("colonia-comunicaciones");
  });

  it("Iris guía al inicio de C1, da pistas al inicio de C2 y se daña con la tormenta", () => {
    const c1 = empezarCapitulo(decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio"));
    const c2 = empezarCapitulo(enCapitulo2(DEFAULT_SETTINGS));
    expect(c1.partida).toMatchObject({ iaBase: "tutorial", equipos: { ia_base: "ok" } });
    expect(c2.partida).toMatchObject({ iaBase: "pistas", equipos: { ia_base: "ok" } });
    const aviso1 = elegir(c1, "ok", "ok", "centro", "panel_solar", "escudo");
    const aviso2 = elegir(c2, "ok", "ok", "llanura", "panel_solar", "invernadero");
    for (const aviso of [aviso1, aviso2]) {
      expect(escenaActual(aviso).id).toMatch(/-aviso$/);
      expect(aviso.partida).toMatchObject({ iaBase: "danada", equipos: { ia_base: "averiado" } });
      expect(estadoHud(vistaDe(aviso), "es", DEFAULT_SETTINGS).status.role).toBe("Dañada");
    }
  });

  it.each(["en", "es"] as const)("C2 comprueba el escudo real en %s sin cobrar otro turno", (idioma) => {
    const iris = elegir(empezarCapitulo(enCapitulo2(DEFAULT_SETTINGS)), "ok", "ok", "llanura",
      "panel_solar", "invernadero", "ok", "ok", "ok");
    expect(escenaActual(iris).id).toBe("c2-iris");
    expect(iris.partida.recursos.blindaje).toBe(39);
    const lectura = elegir(iris, "revisar");
    expect(lectura.partida).toBe(iris.partida);
    expect(estadoHud(vistaDe(lectura), idioma, DEFAULT_SETTINGS).interaction.target)
      .toBe(idioma === "en" ? "Shield: low. Iris was wrong." : "Escudo: bajo. Iris se equivocó.");
  });

  it("C1 Difícil, intento 18: un informe sin aire se reintenta y no simula una respuesta", () => {
    const ajustes = { ...DEFAULT_SETTINGS, difficulty: "hard" } as const;
    const base = nuevoJuego(ajustes);
    const mision = misionDe(base);
    if (esMisionCultivo(mision)) throw new Error("Se esperaba C1");
    const inicio = { ...base, intento: 18, partida: partidaDeMision(mision, "colonia-c1-18") };
    const envio = elegir(empezarCapitulo(decidirEnIntro(inicio, "refugio")), "ok", "ok", "centro", "bateria",
      "panel_solar", "ok", "ok", "revisar", "agua", "ok", "energia_al_aire");
    expect(escenaActual(envio)).toMatchObject({ id: "c1-telemetria", linea: "juego.envio.aire" });
    expect(estadoHud(vistaDe(envio), "es", ajustes).objective.step).toBe("Turnos antes del límite: 5");
    expect(responder(envio, "enviar").rechazada).toBe(true);
    const siguiente = elegir(envio, "otro-turno");
    expect(siguiente.partida.tick).toBe(envio.partida.tick + 1);
    expect(escenaActual(siguiente).id).not.toBe("c1-espera");
  });

  it("distingue falta de aire de falta de energía cuando no se puede enviar el informe", () => {
    const inicio = empezarCapitulo(decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio"));
    const envio = elegir(inicio, "ok", "ok", "centro", "panel_solar", "escudo", "ok", "ok", "revisar", "agua", "ok", "energia_al_aire");
    const partida = { ...envio.partida, recursos: { ...envio.partida.recursos, energia: 5, soporte_vital: 50 } };
    expect(escenaActual({ ...envio, partida }).linea).toBe("juego.envio.energia");
  });

  it("empieza en la intro, la decisión lleva a la tarjeta y C1 no vuelve a preguntar el plan", () => {
    const juego = nuevoJuego(DEFAULT_SETTINGS);
    expect(juego.fase).toBe("intro");
    const tarjeta = decidirEnIntro(juego, "escudo");
    expect(tarjeta.fase).toBe("tarjeta");
    for (const r of rutas(tarjeta)) expect(r.elegidas.some((e) => e.startsWith("c1-plan:"))).toBe(false);
  });

  for (const dificultad of ["facil", "media"] as const) {
    for (const plan of ["refugio", "escudo"] as Plan[])
      it(`C1 en ${dificultad} con ${plan}: todas las rutas terminan y varias ganan`, () => {
        const lista = rutas(decidirEnIntro(nuevoJuego(AJUSTES[dificultad]!), plan));
        expect(lista.every((r) => r.final.fase === "resultado")).toBe(true);
        expect(ganadas(lista)).toBeGreaterThan(0.15);
        expect(ganadas(lista)).toBeLessThan(1);
      });

    it(`C2 en ${dificultad}: todas las rutas terminan, hay forma de ganar y aguantar pierde`, () => {
      const lista = rutas(enCapitulo2(AJUSTES[dificultad]!));
      expect(lista.every((r) => r.final.fase === "resultado")).toBe(true);
      expect(ganadas(lista)).toBeGreaterThan(0.15);
      expect(ganadas(lista.filter((r) => r.elegidas.includes("c2-dilema:aguantar")))).toBeLessThan(0.1);
    });
  }

  it("al ganar pasa al capítulo siguiente; al perder se repite con otra semilla", () => {
    const c2 = enCapitulo2(DEFAULT_SETTINGS);
    expect(c2).toMatchObject({ fase: "tarjeta", capitulo: 1, intento: 0, plan: null });
    const lista = rutas(c2);
    const exito = lista.find((r) => r.final.partida.resultado === "exito")!.final;
    expect(continuar(exito, DEFAULT_SETTINGS)).toMatchObject({ fase: "tarjeta", capitulo: 2 });
    const fallo = lista.find((r) => r.final.partida.resultado === "fallo")!.final;
    const otra = continuar(fallo, DEFAULT_SETTINGS);
    expect(otra).toMatchObject({ fase: "tarjeta", capitulo: 1, intento: 1 });
    expect(otra.partida.seed).not.toBe(fallo.partida.seed);
  });

  it("si se salta el plan, C1 lo pregunta", () => {
    const juego = empezarCapitulo({ ...nuevoJuego(DEFAULT_SETTINGS), fase: "tarjeta" });
    const a = responder(responder(juego, "ok").juego, "ok").juego;
    expect(escenaActual(a).id).toBe("c1-plan");
    expect(responder(a, "escudo").juego.plan).toBe("escudo");
  });

  it("una respuesta que no existe no cambia nada ni suena", () => {
    const juego = empezarCapitulo(decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio"));
    const paso = responder(juego, "no-existe");
    expect(paso).toMatchObject({ rechazada: true, sonidos: [] });
    expect(paso.juego).toBe(juego);
  });

  it("distingue diálogo, objetivo cumplido y llegada de la tormenta en C1", () => {
    let juego = empezarCapitulo(decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio"));
    const sonidosPorEscena = new Map<string, string[]>();
    while (juego.fase === "escena") {
      const escena = escenaActual(juego);
      const paso = responder(juego, escena.respuestas[0]!.id);
      sonidosPorEscena.set(escena.id, paso.sonidos);
      juego = paso.juego;
    }
    expect(sonidosPorEscena.get("c1-modulo1")).toEqual(["clic"]);
    expect(sonidosPorEscena.get("c1-zona")).toEqual(["confirmar"]);
    expect(sonidosPorEscena.get("c1-modulo2")).toEqual(["alerta"]);
    expect([...sonidosPorEscena.values()].flat().every(s => ["clic", "confirmar", "alerta"].includes(s))).toBe(true);
  });

  it("el adaptador pinta cada escena de una partida completa", () => {
    let juego = empezarCapitulo(decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio"));
    while (juego.fase === "escena") {
      estadoHud(vistaDe(juego), "es", DEFAULT_SETTINGS);
      estadoPausa(vistaDe(juego), "es");
      const escena = escenaActual(juego);
      estadoDialogo(escena, "es");
      juego = responder(juego, escena.respuestas[0]!.id).juego;
    }
    expect(estadoTarjeta(vistaDe(juego), "es").tipo).not.toBe("inicio");
  });
});

describe("guardado", () => {
  function almacen() {
    const datos = new Map<string, string>();
    return {
      datos,
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => void datos.set(k, v),
      removeItem: (k: string) => void datos.delete(k),
      key: (i: number) => [...datos.keys()][i] ?? null,
      get length() { return datos.size; },
      clear: () => datos.clear(),
    };
  }

  it("preserva el sitio y los módulos de C2", () => {
    const ruta = rutas(enCapitulo2(DEFAULT_SETTINGS)).find(({ final }) => final.partida.resultado === "exito")!;
    const decisiones = ruta.elegidas.map(e => e.split(":")[1]);
    const a = almacen();
    guardar(a, ruta.final);
    expect(cargar(a)).toMatchObject({
      colonia: {
        sitio: { llanura: "llanura-central", rover: "cerca-de-perseverance", pared: "pie-de-la-pared-sur" }[decisiones[2]!],
        modulos: decisiones.slice(3, 5),
        decisionIris: decisiones[8], tormenta: decisiones[9],
        irisC2: { nivel: ruta.final.partida.iaBase, equipo: ruta.final.partida.equipos.ia_base },
      },
    });
  });

  it("abre C3 desde una victoria guardada con el formato original de C2", () => {
    const { final } = rutas(enCapitulo2(DEFAULT_SETTINGS)).find(({ final, elegidas }) =>
      final.partida.resultado === "exito" && elegidas.includes("c2-sitio:rover") &&
      elegidas.includes("c2-iris:reparar"))!;
    const a = almacen();
    const { colonia, ...anterior } = final;
    a.setItem(CLAVE_PARTIDA, JSON.stringify({ ...anterior, fase: "terminado" }));
    const siguiente = continuar(cargar(a)!, DEFAULT_SETTINGS);
    expect(siguiente).toMatchObject({ capitulo: 2, fase: "tarjeta", colonia });
    expect(siguiente.partida.iaBase).toBe("pistas");
  });

  it("guarda y recupera la partida, pero no la intro", () => {
    const a = almacen();
    guardar(a, nuevoJuego(DEFAULT_SETTINGS));
    expect(cargar(a)).toBeNull();
    const juego = empezarCapitulo(decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio"));
    guardar(a, juego);
    expect(cargar(a)).toEqual(juego);
    resetProgress(a);
    expect(cargar(a)).toBeNull();
  });

  it("descarta datos rotos", () => {
    const a = almacen();
    for (const malo of ["{", "null", '{"version":2}', '{"version":1,"fase":"escena","capitulo":9}']) {
      a.setItem(CLAVE_PARTIDA, malo);
      expect(cargar(a), malo).toBeNull();
    }
    const juego = empezarCapitulo(decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS), "refugio"));
    a.setItem(CLAVE_PARTIDA, JSON.stringify({ ...juego, partida: { ...juego.partida, tick: -1 } }));
    expect(cargar(a)).toBeNull();
  });
});
