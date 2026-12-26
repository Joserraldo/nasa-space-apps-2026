import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import en from "../../data/story/i18n/en.json";
import es from "../../data/story/i18n/es.json";
import { juntar, temblar } from "../../src/scenes/nave/cosas";
import { cajaDe, chocar, atar, derivar, sostener, Solido, tropezar, type Gota, type Parte, type Paso, type Suelta, type Volumen } from "../../src/scenes/nave/solido";
import { elegir, Mano, type Uso } from "../../src/scenes/nave/usos";
import { AVISO, descubrir, guardarViaje, HALLAZGOS, leerViaje, nuevoViaje, pasa, TORMENTA, transcurrir } from "../../src/scenes/nave/viaje";
import { Hoja } from "../../src/scenes/nave/volante";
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
  it("the door that swings up clears its way: no bag is left between it and the ceiling", () => {
    let k = 11; const al = () => (k = (k * 48271) % 2147483647) / 2147483647, ent = (a: number, b: number) => a + (b - a) * al(), puntos = cajaDe(.16, .13, .10, .07);
    for (let n = 0; n < 150; n++) {
      const p: Paso = { z: .8, radio: .4, cerrado: true, hoja: { y: 1.5, largo: .95, ancho: .5, giro: 1.74, abre: 0, rueda: { a: .45, medio: .12, sale: .1 } } }, s = new Solido(volumen, p), puerta = new Hoja(false);
      const b: Suelta = { ...cosa(), pos: new Vector3(ent(-.6, .6), ent(1.3, 1.95), ent(1.0, 1.7)), giro: new Quaternion(ent(-1, 1), ent(-1, 1), ent(-1, 1), ent(-1, 1)).normalize(), radio: .24, puntos, grosor: .07 };
      for (let i = 0; i < 280; i++) {
        if (i > 20) puerta.paso(1 / 60, i < 78);
        p.hoja!.abre = puerta.x; p.cerrado = puerta.x < .55;
        derivar(b, 1 / 60);
        for (let q = 0; q < 3; q++) s.cuerpo(b, q ? 0 : .45);
        if (i > 20) for (const c of puntos) expect(.07 - s.distancia(c.clone().applyQuaternion(b.giro).add(b.pos)), `bag ${n}, frame ${i}`).toBeLessThan(.07);
      }
      expect(b.pos.y, `bag ${n} stays under the ceiling`).toBeLessThan(2.12);
      expect(s.distancia(new Vector3(0, 1.0, .9)), "the way is free once it is open").toBeGreaterThan(.25);
    }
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
  const pierna = (x: number, v: number): Parte => ({ a: new Vector3(x, 1.0, 2), b: new Vector3(x, 1.3, 2), radio: .05, va: new Vector3(v, 0, 0), vb: new Vector3(v, 0, 0) });
  it("body and thing push each other: what one takes the other loses", () => {
    const s = { ...cosa(.12), masa: .016 }, ella = new Vector3(.8, 0, 0);
    expect(tropezar(s, pierna(0, .8), .029, ella)).toBeCloseTo(.8);
    expect(s.vel.x).toBeGreaterThan(.3);
    expect(ella.x).toBeLessThan(.6);
    expect(s.vel.x * .016 + ella.x * .029).toBeCloseTo(.8 * .029, 6);
    expect(tropezar({ ...cosa(2), masa: .016 }, pierna(0, .8), .029, ella)).toBe(0);
  });
  it("a held bag starts late, keeps going when she stops, and never leaves her hands", () => {
    const s = { ...cosa(), masa: .016 }, ella = new Vector3(), yo = new Vector3(0, 1.12, 2), giro = new Quaternion();
    let atras = 0, adelante = 0;
    for (let i = 0; i < 240; i++) {
      ella.x += (i < 80 ? 1.25 : i < 120 ? 0 : i < 170 ? -1.25 : 0) / 60;
      yo.addScaledVector(ella, 1 / 60);
      sostener(s, yo, ella, giro, 0, 1 / 60, .029, ella, 12, .07);
      const d = s.pos.x - yo.x;
      if (i < 80) atras = Math.min(atras, d);
      if (i > 120 && i < 175) adelante = Math.max(adelante, d);
      expect(Math.abs(d)).toBeLessThan(.08);
    }
    expect(atras).toBeLessThan(-.004);
    expect(adelante).toBeGreaterThan(.002);
  });
  it("the cord lets the sprout float, and pulls it only when it is tight", () => {
    const s = { ...cosa(.05), masa: .0016 }, ancla = new Vector3(0, 1.12, 2), nudo = new Vector3(), quieta = new Vector3();
    expect(atar(s, nudo, ancla, quieta, .13)).toBe(false);
    s.vel.set(.6, 0, 0);
    for (let i = 0; i < 120; i++) { derivar(s, 1 / 60); atar(s, nudo, ancla, quieta, .13); expect(s.pos.distanceTo(ancla)).toBeLessThan(.1301); }
    expect(s.vel.length()).toBeLessThan(.05);
  });
  it("nothing obeys from afar: the action waits until the hands arrive, one tap is enough, and moving away calls it off", () => {
    const m = new Mano(), a: Uso = { id: "a", clave: "a", pos: new Vector3(), radio: 1, dura: .3 };
    m.paso(1 / 60, a, true, false);
    for (let i = 0; i < 90; i++) expect(m.paso(1 / 60, a, false, false)).toBeNull();
    expect(m.activo).toBe(true);
    let hecho = false;
    for (let i = 0; i < 30; i++) hecho ||= m.paso(1 / 60, a, false, true) !== null;
    expect(hecho).toBe(true);
    m.paso(1 / 60, a, true, false, true);
    m.paso(1 / 60, a, false, false, true);
    expect(m.activo).toBe(true);
    m.paso(1 / 60, a, false, false, false);
    m.paso(1 / 60, a, false, false, true);
    expect(m.activo).toBe(false);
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
