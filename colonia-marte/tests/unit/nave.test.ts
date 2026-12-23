import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import en from "../../data/story/i18n/en.json";
import es from "../../data/story/i18n/es.json";
import { juntar, temblar } from "../../src/scenes/nave/cosas";
import { cajaDe, chocar, derivar, empujar, Solido, type Gota, type Suelta, type Volumen } from "../../src/scenes/nave/solido";
import { elegir, Mano, type Uso } from "../../src/scenes/nave/usos";
import { AVISO, descubrir, guardarViaje, HALLAZGOS, leerViaje, nuevoViaje, pasa, TORMENTA, transcurrir } from "../../src/scenes/nave/viaje";
import { avanzarNave, vuelaEn, type PasoNave } from "../../src/scenes/nave/recorrido";
import { arrastre } from "../../src/ui/organisms/mando";

const cosa = (x = 0, v = 0): Suelta => ({ pos: new Vector3(x, 1.12, 2), vel: new Vector3(v, 0, 0), giro: new Quaternion(), spin: new Vector3(), radio: .1 });
const gota = (x: number, r: number, v = 0): Gota => ({ ...cosa(x, v), radio: r, onda: { x: 0, v: 0 } });
/** A room of 2 by 2 by 4 metres with a crate of half a metre in the middle of its floor, measured as the real ship is. */
const PASO = .07, N = [43, 43, 72] as const, ORIGEN = [-1.47, -.35, -.5] as const, TOPE = .55;
const lejosDe = (x: number, y: number, z: number) => {
  const sala = Math.min(1 - Math.abs(x), 1 - Math.abs(y - 1.12), 2 - Math.abs(z - 2)), q = [Math.abs(x) - .25, Math.abs(y - .37) - .25, Math.abs(z - 2) - .25];
  return Math.min(sala, Math.hypot(...q.map((v) => Math.max(0, v))) + Math.min(0, Math.max(...q)));
};
const volumen: Volumen = { paso: PASO, n: N, origen: ORIGEN, tope: TOPE, dato: new Uint8Array(N[0] * N[1] * N[2]) };
for (let k = 0; k < N[2]; k++) for (let b = 0; b < N[1]; b++) for (let a = 0; a < N[0]; a++) volumen.dato[(k * N[1] + b) * N[0] + a] = Math.round((Math.max(-TOPE, Math.min(TOPE, lejosDe(ORIGEN[0] + a * PASO, ORIGEN[1] + b * PASO, ORIGEN[2] + k * PASO))) + TOPE) / (2 * TOPE) * 255);

describe("the opening in the ship", () => {
  it("opens the ship as soon as she holds the sprout, and she can always move until the last page", () => {
    let p: PasoNave = "despertar";
    for (const a of ["seguir", "atrapa"] as const) p = avanzarNave(p, a);
    expect(p).toBe("libre");
    expect(vuelaEn("libre")).toBe(true);
    expect(avanzarNave("libre", "seguir")).toBe("libre");
    expect(avanzarNave("libre", "cuenta")).toBe("cierre");
  });
  it("nothing ends up inside a wall or a crate, however it is thrown", () => {
    const s = new Solido(volumen), semilla = (() => { let k = 7; return () => (k = (k * 48271) % 2147483647) / 2147483647 - .5; })();
    for (let n = 0; n < 12; n++) {
      const b: Suelta = { ...cosa(), pos: new Vector3(.5, 1.5, 1), vel: new Vector3(semilla(), semilla(), semilla()).multiplyScalar(4), spin: new Vector3(semilla(), semilla(), semilla()).multiplyScalar(6), radio: .26, puntos: cajaDe(.22, .12, .17, .08), grosor: .08 };
      for (let i = 0; i < 500; i++) {
        derivar(b, 1 / 60);
        s.cuerpo(b);
        for (const p of b.puntos!) expect(.08 - s.distancia(p.clone().applyQuaternion(b.giro).add(b.pos)), `throw ${n}, frame ${i}`).toBeLessThan(.05);
      }
      expect(b.vel.length()).toBeLessThan(4);
    }
  });
  it("a thing that touches with a corner starts to turn", () => {
    const s = new Solido(volumen), b: Suelta = { ...cosa(), pos: new Vector3(.62, 1.5, 1), vel: new Vector3(1, 0, 0), radio: .26, puntos: [new Vector3(.2, .1, 0)], grosor: .08 };
    for (let i = 0; i < 30; i++) { derivar(b, 1 / 60); s.cuerpo(b); }
    expect(b.vel.x).toBeLessThan(.7);
    expect(b.spin.length()).toBeGreaterThan(.3);
  });
  it("two bags cannot share the same place", () => {
    const f = () => ({ puntos: cajaDe(.22, .12, .17, .08), grosor: .08, radio: .26, masa: .016 }), a = { ...cosa(-.3, .6), ...f() }, b = { ...cosa(.3), ...f() };
    for (let i = 0; i < 120; i++) { derivar(a, 1 / 60); derivar(b, 1 / 60); chocar(a, b); }
    expect(b.vel.x).toBeGreaterThan(.1);
    expect(a.vel.x).toBeLessThan(b.vel.x);
    expect(a.pos.distanceTo(b.pos)).toBeGreaterThan(.35);
  });
  it("the camera stops before a crate, and the hatch only stops it while it is shut", () => {
    const s = new Solido(volumen, { z: 3, radio: .7, cerrado: true });
    expect(s.camino(new Vector3(0, .4, .6), new Vector3(0, .4, 3.5), .1)).toBeLessThan(.45);
    expect(s.camino(new Vector3(0, 1.4, 1), new Vector3(0, 1.4, 3.6), .1)).toBeLessThan(.8);
    s.puerta!.cerrado = false;
    expect(s.camino(new Vector3(0, 1.4, 1), new Vector3(0, 1.4, 3.6), .1)).toBe(1);
  });
  it("one press does one thing, and only to what is in front", () => {
    const u = (id: string, x: number, z: number): Uso => ({ id, clave: id, pos: new Vector3(x, 1, z), radio: 1, dura: .5 }), yo = new Vector3(0, 1, 0), norte = new Vector3(0, 0, -1), m = new Mano();
    expect(elegir([u("atras", 0, .8), u("frente", .1, -.7)], yo, norte, null)?.id).toBe("frente");
    expect(elegir([u("atras", 0, .8)], yo, norte, null)).toBeNull();
    expect(elegir([u("lejos", 0, -3)], yo, norte, null)).toBeNull();
    const a = u("a", 0, -.5);
    let hechas = 0;
    for (let i = 0; i < 120; i++) if (m.paso(1 / 60, a, true)) hechas++;
    expect(hechas).toBe(1);
    m.paso(1 / 60, a, false);
    for (let i = 0; i < 40; i++) if (m.paso(1 / 60, a, true)) hechas++;
    expect(hechas).toBe(2);
  });
  it("the Sun waits until she has opened the hatch and looked around, and the storm always ends", () => {
    const v = nuevoViaje();
    for (let i = 0; i < 600; i++) expect(transcurrir(v, 1, false)).toBeNull();
    for (const h of ["escotilla", "rumbo", "camas", "canilla", "dibujos"] as const) expect(descubrir(v, h)).toBe(true);
    expect(descubrir(v, "camas")).toBe(false);
    const pasos: string[] = [];
    for (let i = 0; i < 20 + AVISO + TORMENTA + 5; i++) { const s = transcurrir(v, 1, true); if (s) pasos.push(s); }
    expect(pasos).toEqual(["aviso", "tormenta", "paso"]);
    expect(v.dosis).toBeGreaterThan(0);
  });
  it("more water always means less radiation, and staying out is never punished with the end", () => {
    const v = nuevoViaje();
    let previa = pasa(v, false);
    for (let i = 0; i < v.bolsas.length; i++) { const p = pasa(v, true); expect(p).toBeLessThan(previa); expect(p).toBeGreaterThan(0); previa = p; v.bolsas[i] = true; }
    expect(pasa(v, false)).toBe(1);
  });
  it("remembers the trip, and a broken note starts a new one", () => {
    const datos = new Map<string, string>(), a = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, x: string) => void datos.set(k, x) }, v = nuevoViaje();
    expect(leerViaje(a)).toBeNull();
    descubrir(v, "huerta"); v.brote = "huerta"; v.bolsas[2] = true; v.clima = "tormenta";
    guardarViaje(a, v);
    expect(leerViaje(a)).toMatchObject({ hallazgos: ["huerta"], brote: "huerta", clima: "calma", bolsas: [false, false, true, false, false, false] });
    datos.set([...datos.keys()][0]!, "{no");
    expect(leerViaje(a)).toBeNull();
  });
  it("a body gives its push to what it touches, away from it", () => {
    const s = cosa(.2);
    expect(empujar(s, new Vector3(0, 1.12, 2), .17, new Vector3(.8, 0, 0))).toBeGreaterThan(0);
    expect(s.vel.x).toBeGreaterThan(.8);
    expect(empujar(cosa(2), new Vector3(0, 1.12, 2), .17, new Vector3(.8, 0, 0))).toBe(0);
  });
  it("joins two drops keeping water and movement", () => {
    const g = [gota(0, .03, .1), gota(.04, .02, -.1)], agua = .03 ** 3 + .02 ** 3, impulso = .1 * .03 ** 3 - .1 * .02 ** 3;
    expect(juntar(g)).toBe(true);
    expect(g).toHaveLength(1);
    expect(g[0]!.radio ** 3).toBeCloseTo(agua, 9);
    expect(g[0]!.vel.x * agua).toBeCloseTo(impulso, 9);
    expect(juntar(g)).toBe(false);
  });
  it("the wobble of a drop dies out", () => {
    const g = gota(0, .02);
    g.onda.v = 5;
    for (let i = 0; i < 900; i++) temblar(g, 1 / 60);
    expect(Math.abs(g.onda.x)).toBeLessThan(.01);
  });
  it("a finger must travel before the child moves, and up on the screen is ahead", () => {
    expect(arrastre(5, 5)).toEqual({ x: 0, y: 0 });
    expect(arrastre(0, -200).y).toBeCloseTo(1);
    expect(arrastre(200, 0).x).toBeCloseTo(1);
    expect(Math.hypot(...Object.values(arrastre(30, 30)))).toBeLessThan(1);
  });
  it("has every new text in both languages", () => {
    for (const h of HALLAZGOS) for (const x of ["hallazgo", "hecho"]) expect((es as Record<string, string>)[`nave.${x}.${h}`], h).toBeTruthy();
    const claves = Object.keys(es).filter((k) => /^(nave|como|pausa|cuaderno|juego\.espera)\./.test(k));
    expect(claves.length).toBeGreaterThan(35);
    for (const k of claves) expect((en as Record<string, string>)[k], k).toBeTruthy();
  });
});
