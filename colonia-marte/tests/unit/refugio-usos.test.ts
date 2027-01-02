/** The bench, the lantern and the drawer, played with her real skeleton and no scene: the same order of calls as `escena.ts`. */
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import datos from "../fixtures/exploradora-esqueleto.json";
import { chocar } from "../../src/scenes/jezero/recorrido";
import { Caminante } from "../../src/scenes/personas/andar";
import { Esqueleto, type Lado } from "../../src/scenes/personas/esqueleto";
import { ManosSuaves } from "../../src/scenes/colonia/manos";
import { CONTENIDO } from "../../src/scenes/colonia/refugio/alcance";
import { Acciones } from "../../src/scenes/colonia/refugio/acciones";
import { avanzar, crearEstado } from "../../src/scenes/colonia/refugio/estado";
import { borde, obstaculos } from "../../src/scenes/colonia/refugio/lugar";
import { BANCO, BOLSA, CAJON, COLUMNAS, enColumna, LINTERNA, SENTADA } from "../../src/scenes/colonia/refugio/medidas";
import { sitioCajon, sitioContenido, sitioLinterna, sitioRetrete, Usos, type Cosa } from "../../src/scenes/colonia/refugio/usos";

function jugar() {
  const padres = datos.padres as Record<string, string | null>, juntas = datos.juntas as unknown as Record<string, [number, number, number]>, orden: string[] = [];
  const bajar = (n: string) => { orden.push(n); for (const h of Object.keys(padres)) if (padres[h] === n) bajar(h); };
  bajar("cadera");
  const q = new Caminante(new Esqueleto(orden.map((n) => ({ nombre: n, padre: padres[n] ?? null, reposo: new Vector3(...juntas[n]!) })))), e = q.e;
  const estado = crearEstado(), acciones = new Acciones(q, estado, () => {}), sucesos: string[] = [], usos = new Usos(q, (s) => sucesos.push(s)), manos = new ManosSuaves(q), pide = new Vector3(), antes: Partial<Record<Lado, Vector3>> = {};
  /** Worst of each thing in all the frames: a jump of a palm in her frame, a hand off what it holds, a straight elbow, a wrist too far from its shoulder (all in cm or degrees). */
  const peor = { salto: 0, lejos: 0, codo: 180, alcance: 0, falta: 0 };
  function paso(anda = false, x = 0, z = 0) {
    const dt = 1 / 60; acciones.dejar(dt, anda); usos.dejar(dt, anda); q.mira.set(0, -.03, -1); pide.set(x, 0, z); if (acciones.ocupada || usos.ocupada) pide.set(0, 0, 0);
    const columna = acciones.antes(dt, pide), encara = usos.antes(dt, pide) ?? columna; manos.paso(dt); const x0 = q.pos.x, z0 = q.pos.z; q.avanzar(dt, pide, encara);
    const enCajon = usos.uso === "cajon" || usos.uso === "comida" || usos.uso === "juego";
    chocar(q.pos, usos.arrimada ? [] : obstaculos(usos.cajon > .3 && !enCajon && acciones.uso !== CAJON.columna, usos.retrete > .15), borde, []); if (Math.hypot(q.pos.x - x0 - q.vel.x * dt, q.pos.z - z0 - q.vel.z * dt) > 1e-4) q.frenada(x0, z0, dt);
    avanzar(estado, dt, acciones.tiene); usos.despues();
    for (const l of ["D", "I"] as const) {
      const p = q.palma(l); if (antes[l]) peor.salto = Math.max(peor.salto, p.distanceTo(antes[l]!) * 100); antes[l] = p;
      const m = q.manos[l]; if (!m?.punto || !m.hueco || (m.peso ?? 1) < .99) continue;
      peor.lejos = Math.max(peor.lejos, m.hueco.clone().applyQuaternion(e.Q(`mano${l}`)).add(e.P(`mano${l}`)).distanceTo(m.punto) * 100);
      const S = e.P(`brazo${l}`), C = e.P(`ante${l}`), M = e.P(`mano${l}`);
      peor.codo = Math.min(peor.codo, C.clone().sub(S).angleTo(M.clone().sub(C)) * 180 / Math.PI); peor.alcance = Math.max(peor.alcance, S.distanceTo(M) * 100);
    }
    if (usos.sentada > 0) for (const p of q.pies) peor.falta = Math.max(peor.falta, q.alMundo(e.P(`pie${p.lado}`).clone()).distanceTo(p.tobillo) * 100);
  }
  const hasta = (cuando: () => boolean, s = 30) => { let k = 0; while (!cuando() && k < s * 60) { paso(); k++; } return cuando(); };
  const poner = (x: number, z: number, rumbo: number) => { q.plantar(x, z, rumbo); manos.olvida(); antes.D = antes.I = undefined; for (let i = 0; i < 20; i++) paso(); };
  return { q, e, sucesos, usos, acciones, peor, paso, hasta, poner };
}
let semilla = 7; const azar = () => (semilla = semilla * 48271 % 2147483647) / 2147483647;
const rodilla = (j: ReturnType<typeof jugar>, l: Lado) => { const e = j.e; return e.P(`pierna${l}`).clone().sub(e.P(`muslo${l}`)).angleTo(e.P(`pie${l}`).clone().sub(e.P(`pierna${l}`))) * 180 / Math.PI; };
const revisa = (p: ReturnType<typeof jugar>["peor"]) => { expect(p.salto, "salto de la palma").toBeLessThan(8); expect(p.lejos, "mano lejos").toBeLessThan(7); expect(p.codo, "codo").toBeGreaterThan(15); expect(p.alcance, "alcance").toBeLessThan(33); };

describe("the shelter door, let go of", () => {
  // Let go of at three quarters, the sign asked to shut it and the key offered to open it.
  it.each([[0, 1], [1, 0]])("let go of half way, from %i, goes on the way it was going", (de, a) => {
    const j = jugar(); j.poner(.1, 1.2, Math.PI); j.usos.puerta = de;
    for (const parte of [.25, .75]) {
      j.usos.usar(); expect(j.hasta(() => Math.abs(j.usos.puerta - de) > parte)).toBe(true);
      j.usos.usar(); expect(j.hasta(() => j.usos.uso === null)).toBe(true);
      expect(j.usos.puerta).toBeGreaterThan(0); expect(j.usos.puerta).toBeLessThan(1); expect(j.usos.cerraria).toBe(a === 1);
    }
    j.usos.usar(); expect(j.hasta(() => j.usos.uso === null)).toBe(true); expect(j.usos.puerta).toBe(a); expect(j.usos.cerraria).toBe(a === 0);
  });
});

describe("el banco", () => {
  it("se sienta de espaldas al poste, con las rodillas dobladas y los pies en el piso, y se levanta", () => {
    const j = jugar(); j.poner(0, -1.1, 0); j.usos.usar(); expect(j.usos.uso).toBe("banco"); expect(j.hasta(() => j.usos.fase === "sentada")).toBe(true); for (let i = 0; i < 90; i++) j.paso();
    const cadera = j.q.alMundo(j.e.P("cadera").clone()); expect(Math.hypot(cadera.x, cadera.z)).toBeLessThan(BANCO.fuera - .05); expect(cadera.y).toBeGreaterThan(.36); expect(cadera.y).toBeLessThan(.46);
    // Her face looks away from the middle.
    expect(-Math.sin(j.q.rumbo) * cadera.x - Math.cos(j.q.rumbo) * cadera.z).toBeGreaterThan(.4);
    for (const p of j.q.pies) { expect(rodilla(j, p.lado)).toBeGreaterThan(40); expect(Math.abs(p.tobillo.y - j.e.R(`pie${p.lado}`).y)).toBeLessThan(.006); expect(Math.hypot(p.tobillo.x, p.tobillo.z)).toBeGreaterThan(SENTADA.pies - .08); }
    expect(j.usos.llega.D).toBe(1); j.usos.usar(); expect(j.hasta(() => !j.usos.ocupada, 6)).toBe(true); expect(j.usos.sentada).toBe(0); expect(Math.hypot(j.q.pos.x, j.q.pos.z)).toBeGreaterThan(.83);
    expect(j.peor.falta).toBeLessThan(2); revisa(j.peor);
  });
  it("también se levanta al querer caminar", () => {
    const j = jugar(); j.poner(1.1, 0, 2); j.usos.usar(); j.hasta(() => j.usos.fase === "sentada"); for (let i = 0; i < 30; i++) j.paso(true, 1, 0); expect(j.usos.fase).not.toBe("sentada"); expect(j.hasta(() => !j.usos.ocupada, 6)).toBe(true); revisa(j.peor);
  });
});
describe("la linterna", () => {
  it("se descuelga, va en la mano mientras camina y vuelve a su gancho", () => {
    const j = jugar(), gancho = j.usos.asa.clone(); const s = sitioLinterna(); j.poner(s.x * .8, s.z * .8, 0); j.usos.usar(); expect(j.usos.uso).toBe("linterna");
    expect(j.hasta(() => !j.usos.ocupada)).toBe(true); expect(j.usos.linterna).toBe("mano");
    for (let i = 0; i < 240; i++) { j.paso(true, .8, -.3); expect(j.usos.asa.distanceTo(j.q.alCuerpo(j.usos.asa.clone()).applyAxisAngle(new Vector3(0, 1, 0), j.q.rumbo).add(j.q.pos))).toBeLessThan(.001); expect(j.usos.asa.y).toBeGreaterThan(.38); }
    for (let i = 0; i < 40; i++) j.paso(); expect(j.usos.aMano()?.cosa).toBe("linterna"); j.usos.usar(); expect(j.hasta(() => !j.usos.ocupada)).toBe(true);
    expect(j.usos.linterna).toBe("gancho"); expect(j.usos.asa.distanceTo(gancho)).toBeLessThan(1e-6); expect(LINTERNA.y).toBeLessThan(1); revisa(j.peor);
  });
});
describe("el cajón", () => {
  it("se abre con la mano, queda abierto y se vuelve a cerrar", () => {
    const j = jugar(), s = sitioCajon(); j.poner(s.x * .85, s.z * .85, s.rumbo); j.usos.usar(); expect(j.usos.uso).toBe("cajon"); expect(j.hasta(() => !j.usos.ocupada)).toBe(true); expect(j.usos.cajon).toBe(1);
    j.usos.usar(); expect(j.hasta(() => !j.usos.ocupada)).toBe(true); expect(j.usos.cajon).toBe(0); expect(CAJON.saca).toBeLessThan(.255); revisa(j.peor);
  });
});
describe("con la linterna en la mano", () => {
  it("no se sienta ni abre el cajón: primero la cuelga", () => {
    const j = jugar(); j.usos.linterna = "mano"; for (const c of ["banco", "cajon", "retrete"] as const) { j.usos.empezar(c); expect(j.usos.ocupada).toBe(false); }
    expect(j.usos.aMano()?.cosa).toBe("linterna");
  });
});
describe("las bolsas, con la misma medida", () => {
  it("diez columnas desde sitios al azar: la palma no salta", () => {
    const j = jugar(); for (let n = 0; n < 10; n++) { const a = azar() * 6.28, r = .9 + azar() * .7; j.poner(r * Math.sin(a), r * Math.cos(a), azar() * 6.28); j.acciones.empezar(n); expect(j.hasta(() => !j.acciones.ocupada, 40)).toBe(true); }
    // Cut half way by walking off or pressing again.
    for (let n = 0; n < 20; n++) { const a = azar() * 6.28, r = .9 + azar() * .7; j.poner(r * Math.sin(a), r * Math.cos(a), azar() * 6.28); j.acciones.empezar((n + 1) % 10); const corta = Math.floor(azar() * 420); for (let k = 0; k < corta; k++) j.paso(); j.acciones.usar(); expect(j.hasta(() => !j.acciones.ocupada, 20)).toBe(true); }
    console.log("bolsas", JSON.stringify(j.peor, (_, v) => typeof v === "number" ? +v.toFixed(1) : v)); expect(j.peor.salto).toBeLessThan(8); expect(j.peor.lejos).toBeLessThan(7);
  });
});
describe("diez usos al azar de cada cosa", () => {
  it.each(["banco", "linterna", "cajon", "retrete"] as const)("%s: nunca se atasca", (cosa: Cosa) => {
    const j = jugar(); let tarda = 0;
    for (let n = 0; n < 10; n++) {
      const a = azar() * 6.28, r = .9 + azar() * .7; j.poner(r * Math.sin(a), r * Math.cos(a), azar() * 6.28); j.usos.empezar(cosa); let k = 0;
      while (j.usos.ocupada && k++ < 40 * 60) { j.paso(); if (j.usos.fase === "sentada" && k % 30 === 0) j.usos.usar(); }
      expect(j.usos.ocupada, `uso ${n}, fase ${j.usos.fase}`).toBe(false); tarda = Math.max(tarda, k / 60);
    }
    console.log(cosa, "peor", tarda.toFixed(1), "s", JSON.stringify(j.peor, (_, v) => typeof v === "number" ? +v.toFixed(1) : v)); revisa(j.peor);
  });
  it("cortar a la mitad con otra pulsación no la deja atascada ni salta la mano", () => {
    const j = jugar();
    for (let n = 0; n < 30; n++) {
      const cosa = (["banco", "linterna", "cajon"] as const)[n % 3]!, a = azar() * 6.28, r = .9 + azar() * .7; if (!j.usos.ocupada) j.poner(r * Math.sin(a), r * Math.cos(a), azar() * 6.28); j.usos.empezar(cosa);
      const corta = Math.floor(azar() * 400); for (let k = 0; k < corta && j.usos.ocupada; k++) j.paso(); j.usos.usar(); expect(j.hasta(() => !j.usos.ocupada, 20), `${cosa} en ${j.usos.fase}`).toBe(true);
    }
    revisa(j.peor);
  });
});

describe("el retrete plegable", () => {
  it("abre y cierra por el asa, sin mover el cajón", () => {
    const j = jugar(), s = sitioRetrete();
    j.poner(s.x, s.z, s.rumbo);
    for (const abierto of [1, 0]) {
      expect(j.usos.aMano()?.cosa).toBe("retrete");
      j.usos.usar();
      expect(j.hasta(() => !j.usos.ocupada, 8)).toBe(true);
      expect(j.usos.retrete).toBe(abierto);
      expect(j.usos.cajon).toBe(0);
    }
    expect(j.sucesos).toEqual(["abreRetrete", "cierraRetrete"]);
    revisa(j.peor);
  });
  it("permite interrumpir la apertura y volver a plegarlo", () => {
    const j = jugar(), s = sitioRetrete();
    j.poner(s.x, s.z, s.rumbo);
    j.usos.usar();
    expect(j.hasta(() => j.usos.retrete > .65, 4)).toBe(true);
    j.usos.usar();
    const parcial = j.usos.retrete;
    expect(j.hasta(() => !j.usos.ocupada, 3)).toBe(true);
    expect(j.usos.retrete).toBe(parcial);
    j.usos.usar();
    expect(j.hasta(() => !j.usos.ocupada, 5)).toBe(true);
    expect(j.usos.retrete).toBe(0);
    revisa(j.peor);
  });
});

describe.each(["comida", "juego"] as const)("el contenido del cajón: %s", (cosa) => {
  const comida = cosa === "comida", sitio = sitioContenido(cosa);
  const sucesos = comida ? ["sacaComida", "guardaComida"] : ["sacaJuego", "guardaJuego"];
  const frente = CAJON.frente - CAJON.saca, pieza = CONTENIDO[cosa];
  const origen = new Vector3(...enColumna(CAJON.columna, (CAJON.x0 + CAJON.x1) / 2 + pieza.x,
    pieza.y, BOLSA.r - frente + pieza.z));

  it("requiere el cajón abierto y las manos libres", () => {
    const j = jugar();
    j.poner(sitio.x, sitio.z, sitio.rumbo);
    for (const apertura of [0, .5, 1]) {
      j.usos.cajon = apertura;
      if (apertura === 1) j.usos.linterna = "mano";
      j.usos.empezar(cosa);
      expect(j.usos.ocupada).toBe(false);
      expect(j.usos.cajon).toBe(apertura);
    }
    expect(j.sucesos).toEqual([]);
  });

  it("levanta el objeto, lo mira y lo devuelve al hueco desde distintos puntos, incluso con el retrete desplegado", () => {
    const j = jugar(), a = COLUMNAS[CAJON.columna]!;
    j.usos.cajon = 1;
    for (const [x, z, rumbo] of [[sitio.x, sitio.z, sitio.rumbo], [0, 1.25, 0], [-1.2, .2, .1], [.5, -1.2, 3]] as const) {
      j.usos.retrete = x < 0 ? 1 : 0;
      j.poner(x, z, rumbo);
      j.sucesos.length = 0;
      j.usos.empezar(cosa);
      expect(j.usos.uso).toBe(cosa);
      expect(j.usos.objeto.distanceTo(origen)).toBeLessThan(.001);
      let mira = 0, distanciaAsa = 0, salto = 0, cruzaFrente = false;
      const anterior = j.usos.objeto.clone();
      for (let k = 0; k < 20 * 60 && j.usos.ocupada; k++) {
        j.paso();
        const p = j.usos.objeto;
        salto = Math.max(salto, anterior.distanceTo(p));
        anterior.copy(p);
        // The drawer front reaches y=.31. The lower face may pass over it only after lifting.
        const radio = p.x * Math.sin(a) + p.z * Math.cos(a);
        if (p.y < .31 && radio < frente + (comida ? .05 : .095)) cruzaFrente = true;
        if (j.usos.fase === "mira" && p.y > .35) mira++;
        if (p.y > .35) for (const l of ["D", "I"] as const) {
          if (comida && l === "I") continue;
          const m = j.q.manos[l];
          if (!m?.punto || !m.hueco || (m.peso ?? 1) < .99) throw new Error("Falta el agarre " + l);
          // Compare the palm grip in the room with the visible handle, independently of the IK target.
          const asa = new Vector3((l === "D" ? 1 : -1) * pieza.asaX, pieza.asaY, pieza.asaZ)
            .applyAxisAngle(new Vector3(0, 1, 0), a + Math.PI).add(p);
          const palma = j.q.alMundo(m.hueco.clone().applyQuaternion(j.e.Q(`mano${l}`)).add(j.e.P(`mano${l}`)));
          distanciaAsa = Math.max(distanciaAsa, asa.distanceTo(palma));
        }
      }
      expect(j.usos.ocupada).toBe(false);
      expect(mira).toBeGreaterThanOrEqual(119);
      expect(distanciaAsa, "distancia al asa en el mundo").toBeLessThan(.07);
      expect(salto).toBeLessThan(.08);
      expect(cruzaFrente).toBe(false);
      expect(j.sucesos).toEqual(sucesos);
      expect(j.usos.objeto.distanceTo(origen)).toBeLessThan(.001);
      expect(j.usos.cajon).toBe(1);
      revisa(j.peor);
    }
  });

  it("devuelve el objeto al pulsar otra vez o caminar y permite reintentar", () => {
    const j = jugar();
    j.usos.cajon = 1;
    j.poner(sitio.x, sitio.z, sitio.rumbo);
    for (const andando of [false, true]) {
      j.sucesos.length = 0;
      j.usos.empezar(cosa);
      expect(j.hasta(() => j.usos.objeto.y > .35, 8)).toBe(true);
      if (andando) for (let n = 0; n < 15; n++) j.paso(true, 1, 0);
      else j.usos.usar();
      expect(j.hasta(() => j.usos.fase === "pone", 1)).toBe(true);
      expect(j.hasta(() => !j.usos.ocupada, 6)).toBe(true);
      expect(j.sucesos).toEqual(sucesos);
      expect(j.usos.objeto.distanceTo(origen)).toBeLessThan(.001);
      expect(j.usos.cajon).toBe(1);
      revisa(j.peor);
    }
  });
});

describe("the shelter door", () => {
  it("is shut and opened by its wheel, with both hands on the rim and none of it in jumps", () => {
    const j = jugar(); j.poner(.1, 1.2, Math.PI); expect(j.usos.puerta).toBe(0);
    j.usos.usar(); expect(j.hasta(() => j.usos.uso === null)).toBe(true); expect(j.usos.puerta).toBe(1); expect(j.sucesos).toContain("traba");
    j.usos.usar(); expect(j.hasta(() => j.usos.uso === null)).toBe(true); expect(j.usos.puerta).toBe(0); expect(j.sucesos).toContain("destraba");
    expect(j.peor.salto).toBeLessThan(8); expect(j.peor.lejos).toBeLessThan(2);
  });
  it("keeps both hands on the rim wherever she comes from", () => {
    for (const [x, z, rumbo] of [[0, 1.2, 0], [-.1, 1.2, 0], [-.18, 1.4, -.27], [.07, 1.4, .55], [-.3, 1.35, -.57], [.3, 1.4, .6]] as const) {
      const j = jugar(); j.poner(x, z, Math.PI + rumbo);
      for (let k = 0; k < 2; k++) { j.usos.usar(); expect(j.usos.uso).toBe("puerta"); expect(j.hasta(() => j.usos.uso === null)).toBe(true); }
      expect(j.peor.lejos, `${x} ${z}`).toBeLessThan(.6); expect(j.peor.salto).toBeLessThan(8);
    }
  });
});
