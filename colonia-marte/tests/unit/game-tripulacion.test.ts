import { describe, expect, it } from "vitest";
import { existe, traducir, type Idioma } from "../../src/game/i18n";
import { avanzarTick, MISION_JEZERO, partidaDeMision, tormentaActiva, type GameState } from "../../src/game/motor";
import {
  decisionDePlan, fallaDeIris, hablanteDe, lineaDeMemoria, LIMITE_ESPONTANEA_MS, MEMORIA_TRIPULACION_INICIAL, opinionesTripulacion,
  preguntaDeIris, recordarDecision, reaccionDeTripulacion, reparacionDeIris, respuestaDeIris, type Voz,
} from "../../src/game/tripulacion";

const IDIOMAS: Idioma[] = ["en", "es"];
const inicial = (): GameState => partidaDeMision(MISION_JEZERO, "tripulacion");
function conTormenta(): GameState {
  let s = inicial();
  for (let i = 0; i < 20 && !tormentaActiva(s, MISION_JEZERO); i++) s = avanzarTick(s, MISION_JEZERO);
  expect(tormentaActiva(s, MISION_JEZERO)).toBe(true);
  return s;
}
const conEnergia = (s: GameState, energia: number): GameState => ({ ...s, recursos: { ...s.recursos, energia } });

/** Toda clave de la voz (y las `...Key` de sus vars) existe y se traduce en los dos idiomas. */
function traducida(voz: Voz) {
  for (const l of voz.lineas) {
    for (const idioma of IDIOMAS) {
      expect(existe(l.clave, idioma), `${l.clave} (${idioma})`).toBe(true);
      expect(traducir(idioma, l.clave, l.vars)).not.toBe(l.clave);
      for (const [k, val] of Object.entries(l.vars ?? {})) if (k.endsWith("Key")) expect(traducir(idioma, String(val))).not.toBe(val);
    }
  }
}

describe("tripulación: experto a hablante", () => {
  it("cada experto tiene un personaje; Teo es el matemático y Control de Misión conserva el suyo", () => {
    expect(hablanteDe("ingeniera")).toBe("tess");
    expect(hablanteDe("doctora")).toBe("nia");
    expect(hablanteDe("meteorologa")).toBe("vera");
    expect(hablanteDe("matematico")).toBe("teo");
    expect(hablanteDe("ia_base")).toBe("iris");
    expect(hablanteDe("control_mision")).toBe("control");
  });
});

describe("tripulación: reacciones espontáneas", () => {
  it("energía baja: Tess lo dice con una clave agentes.* traducida en en y es", () => {
    const s = conEnergia(inicial(), 20);
    const { reaccion } = reaccionDeTripulacion(inicial(), s, MEMORIA_TRIPULACION_INICIAL, 0);
    expect(reaccion?.voz.hablante).toBe("tess");
    expect(reaccion?.voz.experto).toBe("ingeniera");
    expect(reaccion?.voz.lineas).toHaveLength(1);
    expect(reaccion?.voz.lineas[0]?.clave).toBe("agentes.ingeniera.energia.baja");
    traducida(reaccion!.voz);
  });

  it("sin nada que decir no habla", () => {
    const s = inicial();
    expect(reaccionDeTripulacion(s, s, MEMORIA_TRIPULACION_INICIAL, 0).reaccion).toBeNull();
  });

  it("llega la tormenta: Vera avisa con alerta, una línea y la tarjeta de fuente", () => {
    const despues = conTormenta();
    const antes = avanzarAntes(despues);
    const { reaccion } = reaccionDeTripulacion(antes, despues, MEMORIA_TRIPULACION_INICIAL, 0);
    expect(reaccion?.voz.hablante).toBe("vera");
    expect(reaccion?.voz.prioridad).toBe("alerta");
    expect(reaccion?.voz.lineas).toHaveLength(1);
    expect(reaccion?.voz.lineas[0]?.clave).toMatch(/^agentes\./);
    expect(reaccion?.voz.fuente).toBeDefined();
    traducida(reaccion!.voz);
  });

  it("límite de 60 s: el consejo espera, la alerta nueva pasa", () => {
    const bajo = conEnergia(inicial(), 20);
    const primera = reaccionDeTripulacion(inicial(), bajo, MEMORIA_TRIPULACION_INICIAL, 1000);
    expect(primera.reaccion).not.toBeNull();
    // Otro consejo (un equipo averiado) 10 s después: no habla.
    const roto = { ...bajo, equipos: { ...bajo.equipos, panel_solar: "averiado" as const } };
    const tarde = reaccionDeTripulacion(bajo, roto, primera.memoria, 11_000);
    expect(tarde.reaccion).toBeNull();
    expect(tarde.memoria).toBe(primera.memoria);
    // Pasados los 60 s sí habla (lo pendiente se dijo después).
    const luego = reaccionDeTripulacion(bajo, roto, primera.memoria, 1000 + LIMITE_ESPONTANEA_MS);
    expect(luego.reaccion?.voz.hablante).toBe("tess");
    // La tormenta, que es alerta nueva, se salta el límite.
    const storm = conTormenta();
    const alerta = reaccionDeTripulacion(avanzarAntes(storm), storm, primera.memoria, 2000);
    expect(alerta.reaccion?.voz.hablante).toBe("vera");
  });

  it("no repite la misma clave en la sesión", () => {
    const bajo = conEnergia(inicial(), 20);
    const a = reaccionDeTripulacion(inicial(), bajo, MEMORIA_TRIPULACION_INICIAL, 0);
    const b = reaccionDeTripulacion(bajo, bajo, a.memoria, 10 * LIMITE_ESPONTANEA_MS);
    expect(b.reaccion).toBeNull();
  });

  it("la memoria es inmutable", () => {
    const congelada = Object.freeze({ ...MEMORIA_TRIPULACION_INICIAL, dichas: Object.freeze([]) as unknown as string[] });
    const r = reaccionDeTripulacion(inicial(), conEnergia(inicial(), 20), congelada, 5);
    expect(congelada.dichas).toEqual([]);
    expect(r.memoria.dichas).toHaveLength(1);
    expect(r.memoria.ultimaMs).toBe(5);
  });

  it("equipo averiado: Tess propone reparar y la propuesta no se aplica", () => {
    const base = inicial();
    const roto: GameState = { ...base, equipos: { ...base.equipos, panel_solar: "averiado" } };
    const copia = JSON.stringify(roto);
    const { reaccion } = reaccionDeTripulacion(base, roto, MEMORIA_TRIPULACION_INICIAL, 0);
    expect(reaccion?.voz.hablante).toBe("tess");
    expect(reaccion?.voz.propuesta).toEqual({ tipo: "reparar", equipo: "panel_solar" });
    expect(JSON.stringify(roto)).toBe(copia);
    expect(roto.equipos.panel_solar).toBe("averiado");
    traducida(reaccion!.voz);
  });
});

/** Estado un tick antes del dado (tormenta aún no activa), con el mismo estado base. */
function avanzarAntes(despues: GameState): GameState {
  return { ...despues, tick: MISION_JEZERO.tickTormenta - 1 };
}

describe("tripulación: pregúntale a la tripulación", () => {
  it("con tormenta: opiniones distintas, una opción por experto, el estado no cambia", () => {
    const s = conTormenta();
    const copia = JSON.stringify(s);
    const voces = opinionesTripulacion(s);
    expect(voces.map((v) => v.hablante)).toEqual(expect.arrayContaining(["vera", "nia", "tess", "teo"]));
    const propuestas = voces.filter((v) => v.propuesta).map((v) => JSON.stringify(v.propuesta));
    expect(propuestas).toHaveLength(2);
    expect(new Set(propuestas).size).toBe(2);
    expect(voces.find((v) => v.hablante === "nia")?.propuesta?.tipo).toBe("refugiarse");
    expect(voces.find((v) => v.hablante === "tess")?.propuesta?.tipo).toBe("redistribuir_energia");
    expect(voces.find((v) => v.hablante === "teo")?.propuesta).toBeUndefined();
    voces.forEach(traducida);
    expect(JSON.stringify(s)).toBe(copia);
  });

  it("sin escena aplicable (sin tormenta visible) no inventa nada", () => {
    expect(opinionesTripulacion(inicial())).toEqual([]);
  });
});

describe("tripulación: Iris", () => {
  const danada = (): GameState => ({ ...conTormenta(), iaBase: "danada" });

  it("dañada dice un número equivocado y Tess lo verifica con el medidor y propone repararla", () => {
    const s = danada();
    const f = fallaDeIris(s, 0)!;
    expect(f.voz.hablante).toBe("iris");
    expect(f.falla.forma).toBe("numero_falso");
    expect(f.falla.valorDicho).not.toBe(f.falla.valorReal);
    traducida(f.voz);
    const rep = reparacionDeIris(f.falla, s);
    expect(rep.hablante).toBe("tess");
    expect(rep.propuesta).toEqual({ tipo: "reparar", equipo: "ia_base" });
    expect(rep.lineas[0]?.vars).toMatchObject({ dicho: f.falla.valorDicho, real: f.falla.valorReal });
    traducida(rep);
    expect(s.iaBase).toBe("danada");
  });

  it("sana no falla", () => {
    expect(fallaDeIris({ ...conTormenta(), iaBase: "pistas" }, 0)).toBeNull();
  });

  it("la pregunta de Iris solo sale en nivel 2, se puede saltar y se traduce", () => {
    expect(preguntaDeIris("escudo", "tutorial")).toBeNull();
    const p = preguntaDeIris("escudo", "pistas")!;
    expect(p.saltable).toBe(true);
    traducida(p.voz);
    for (const k of p.opcionesKeys) for (const i of IDIOMAS) expect(traducir(i, k)).not.toBe(k);
    const saltada = respuestaDeIris(p.pregunta, null);
    expect(saltada.lineas[0]?.clave).toBe("agentes.iris.pregunta.saltada");
    traducida(saltada);
    traducida(respuestaDeIris(p.pregunta, p.pregunta.correcta));
  });
});

describe("tripulación: memoria corta", () => {
  it("guarda solo las últimas 3 decisiones", () => {
    let m = MEMORIA_TRIPULACION_INICIAL;
    m = recordarDecision(m, decisionDePlan("refugio"));
    m = recordarDecision(m, { tipo: "sitio", sitio: "cabina" });
    m = recordarDecision(m, { tipo: "colocar_modulo", modulo: "invernadero" });
    m = recordarDecision(m, { tipo: "colocar_modulo", modulo: "antena" });
    expect(m.decisiones).toHaveLength(3);
    expect(m.decisiones[0]).toEqual({ tipo: "sitio", sitio: "cabina" });
  });

  it("la tripulación menciona lo decidido, una vez cada cosa", () => {
    let m = recordarDecision(MEMORIA_TRIPULACION_INICIAL, { tipo: "colocar_modulo", modulo: "invernadero" });
    const a = lineaDeMemoria(m)!;
    expect(a.voz.hablante).toBe("nia");
    expect(a.voz.lineas[0]?.clave).toBe("agentes.recuerdo.doctora.modulo.invernadero");
    traducida(a.voz);
    expect(lineaDeMemoria(a.memoria)).toBeNull();
    m = recordarDecision(a.memoria, decisionDePlan("refugio"));
    expect(lineaDeMemoria(m)?.voz.lineas[0]?.clave).toBe("agentes.recuerdo.doctora.refugiarse");
  });

  it("un sitio solo (sin frase en agents) no inventa nada", () => {
    expect(lineaDeMemoria(recordarDecision(MEMORIA_TRIPULACION_INICIAL, { tipo: "sitio", sitio: "cabina" }))).toBeNull();
  });
});
