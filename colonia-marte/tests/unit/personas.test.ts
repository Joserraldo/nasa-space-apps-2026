import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import datos from "../fixtures/exploradora-esqueleto.json";
import { Caminante } from "../../src/scenes/personas/andar";
import { Esqueleto } from "../../src/scenes/personas/esqueleto";
import { Flotador } from "../../src/scenes/personas/flotar";
import { bocaEn, bocaFluida, dureDe, gestoEn } from "../../src/scenes/personas/habla";

function nino() {
  const padres = datos.padres as Record<string, string | null>, juntas = datos.juntas as unknown as Record<string, [number, number, number]>, orden: string[] = [];
  const bajar = (n: string) => { orden.push(n); for (const h of Object.keys(padres)) if (padres[h] === n) bajar(h); };
  bajar("cadera");
  return new Caminante(new Esqueleto(orden.map((n) => ({ nombre: n, padre: padres[n] ?? null, reposo: new Vector3(...juntas[n]!) }))));
}
const sano = (c: Caminante) => c.e.lugar.every((p) => Number.isFinite(p.x + p.y + p.z)) && c.e.giro.every((q) => Number.isFinite(q.x + q.y + q.z + q.w));

describe("the child's body", () => {
  it("walks, jumps with a cup in the hand, lands and stands, and every joint stays in its place", () => {
    const c = nino();
    for (let i = 0; i < 900; i++) {
      c.manos.D = c.llevar();
      if (i === 200 || i === 500) c.saltar();
      c.avanzar(1 / 60, new Vector3(i % 300 < 60 ? .5 : 0, 0, i < 700 ? -.9 : 0));
      expect(sano(c), `frame ${i}`).toBe(true);
    }
  });
  it("survives a first frame with time running backwards", () => {
    const c = nino(), f = new Flotador(nino(), { x: .66, y: [.72, 1.42], z: [.62, 5] });
    c.pies[0].ancla.x += .2;                                     // a foot that has to step at once
    for (const dt of [1 / 60, -.004, 0, 1 / 60, 1 / 60]) { c.avanzar(dt, new Vector3()); f.avanzar(dt, 0, 0, 1); }
    expect(sano(c)).toBe(true);
    expect(sano(f.c)).toBe(true);
  });
  it("jumps as high as Mars allows: v2 / 2g", () => {
    const c = nino();
    let alto = 0;
    c.saltar();
    for (let i = 0; i < 180; i++) { c.avanzar(1 / 120, new Vector3()); alto = Math.max(alto, c.alto); }
    expect(alto).toBeCloseTo(1.75 ** 2 / (2 * 3.71), 1);
  });
  it("keeps a straight spine: standing it does not bend sideways, walking it hardly does", () => {
    const TRONCO = ["cadera", "cintura", "pecho", "cuello", "cabeza"];
    const curva = (c: Caminante) => {
      const p = TRONCO.map((n) => c.e.P(n)), a = p[0]!, b = p[4]!;
      return Math.max(...p.map((q) => Math.abs(q.x - (a.x + (b.x - a.x) * (q.y - a.y) / (b.y - a.y)))));
    };
    const c = nino();
    let quieto = 0, andando = 0;
    for (let i = 0; i < 1500; i++) { c.avanzar(1 / 60, new Vector3()); quieto = Math.max(quieto, curva(c)); }
    for (let i = 0; i < 600; i++) { c.avanzar(1 / 60, new Vector3(0, 0, -.9)); andando = Math.max(andando, curva(c)); }
    expect(quieto).toBeLessThan(.0005);
    expect(andando).toBeLessThan(.005);
  });
  it("has the limbs of a person: thigh near shin, upper arm near forearm, hips at mid height", () => {
    const e = nino().e, muslo = e.largo("musloD", "piernaD"), canilla = e.largo("piernaD", "pieD"), brazo = e.largo("brazoD", "anteD"), ante = e.largo("anteD", "manoD");
    expect(muslo / canilla).toBeGreaterThan(.88);
    expect(muslo / canilla).toBeLessThan(1.12);
    expect(brazo / ante).toBeGreaterThan(.92);
    expect(brazo / ante).toBeLessThan(1.30);
    expect(e.R("musloD").y / e.R("brazoD").y).toBeGreaterThan(.60);
  });
  it("stands on straight legs: no knee bends more than eight degrees", () => {
    const c = nino();
    let peor = 0;
    for (let i = 0; i < 1500; i++) {
      c.avanzar(1 / 60, new Vector3());
      for (const l of ["I", "D"]) { const k = c.e.P(`pierna${l}`), a = k.clone().sub(c.e.P(`muslo${l}`)), b = c.e.P(`pie${l}`).clone().sub(k); peor = Math.max(peor, a.angleTo(b)); }
    }
    expect(peor * 180 / Math.PI).toBeLessThan(8);
  });
  it("a planted foot does not slide", () => {
    const c = nino();
    for (let i = 0; i < 300; i++) c.avanzar(1 / 60, new Vector3(0, 0, -.8));
    for (let i = 0; i < 120; i++) {
      const antes = c.pies.map((p) => ({ suelo: !p.vuela, x: p.ancla.x, z: p.ancla.z }));
      c.avanzar(1 / 60, new Vector3(0, 0, -.8));
      c.pies.forEach((p, k) => { if (antes[k]!.suelo && !p.vuela) expect(Math.hypot(p.ancla.x - antes[k]!.x, p.ancla.z - antes[k]!.z)).toBe(0); });
    }
  });
  it("floats, turns over and stays inside the cabin", () => {
    const c = nino(), f = new Flotador(c, { x: .66, y: [.72, 1.42], z: [.62, 5] });
    f.pos.set(0, 1, 3);
    for (let i = 0; i < 1200; i++) {
      if (i === 300) f.voltear();
      f.avanzar(1 / 60, Math.sin(i / 90), Math.cos(i / 140), 1);
      expect(sano(c), `frame ${i}`).toBe(true);
      expect(Math.abs(f.pos.x)).toBeLessThanOrEqual(.66);
    }
    expect(f.girando).toBe(false);
  });
  it("does not drop her head when what she was looking at falls behind", () => {
    const f = new Flotador(nino(), { x: .66, y: [.72, 1.42], z: [-9, 9] }), v = new Vector3();
    f.pos.set(0, 1, 5);
    f.mira = new Vector3(.25, 1, 2);
    let baja = 0;
    for (let i = 0; i < 480; i++) { f.avanzar(1 / 60, 0, 1, 1); v.set(0, 0, -1).applyQuaternion(f.c.e.Q("cabeza")).applyQuaternion(f.giro); if (i > 30) baja = Math.min(baja, v.y); }
    expect(f.pos.z).toBeLessThan(0);
    expect(baja).toBeGreaterThan(-.35);
  });
  it("opens her mouth with each vowel, closes it on m, b and p, and ends with it shut", () => {
    const forma = (x: string, i: number) => bocaEn(x, .062 * (i + .5));
    expect(forma("mapa", 0).abre).toBe(0);
    expect(forma("mapa", 1).abre).toBeGreaterThan(.7);
    expect(forma("mapa", 2).abre).toBe(0);
    expect(forma("ó", 0).ancho).toBeLessThan(0);
    expect(forma("í", 0).ancho).toBeGreaterThan(.5);
    expect(bocaEn("¡Te tengo!", dureDe("¡Te tengo!") + .1).abre).toBe(0);
  });
  it("raises her brows on the strong word, opens a hand while she talks and ends every line with a smile", () => {
    const x = "¡Mis dibujos! ¡Vinieron conmigo!", fin = dureDe(x);
    expect(gestoEn(x, .3).ceja).toBeGreaterThan(.8);
    expect(gestoEn(x, .9).ceja).toBeLessThan(.4);
    expect(gestoEn(x, fin / 2).mano).toBeGreaterThan(.9);
    expect(gestoEn(x, fin + .3).ancho).toBeGreaterThan(.9);
    for (const v of Object.values(gestoEn(x, fin + 1.4))) expect(Math.abs(v)).toBeLessThan(.2);
  });
});

describe("a mouth that flows", () => {
  const x = "Mamá, mira: la planta tiene una hoja nueva.";
  it("never jumps from one shape to the next", () => {
    let antes = bocaFluida(x, 0), salto = 0;
    for (let t = 0; t < dureDe(x) + .3; t += 1 / 60) { const b = bocaFluida(x, t); salto = Math.max(salto, Math.abs(b.abre - antes.abre), Math.abs(b.ancho - antes.ancho)); antes = b; }
    expect(salto).toBeLessThan(.24);
  });
  it("still closes the lips for m and p, and opens for a", () => {
    const en = (i: number) => bocaFluida(x, [...x].slice(0, i).reduce((s, c) => s + dureDe(c), 0) + .031).abre;
    expect(en(0)).toBeLessThan(.08);
    expect(en(x.indexOf("planta"))).toBeLessThan(.08);
    expect(en(1)).toBeGreaterThan(.25);
  });
});
