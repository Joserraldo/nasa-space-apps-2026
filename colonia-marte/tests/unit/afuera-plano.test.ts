import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { SOL } from "../../src/scenes/jezero/acuarela";
import { borde, rocas } from "../../src/scenes/jezero/terreno";
import { camino, CLAVIJA, type Cable, CAJA_TOMA, tomasDeCasa } from "../../src/scenes/colonia/afuera/cables";
import { ANTENA, CENTRAL, CUERDA, CUERDA_HUECO, PANEL, PANELES } from "../../src/scenes/colonia/afuera/medidas";

const sitios = [...PANELES.flatMap((p) => [p.en, p.mando]), ANTENA.en, ANTENA.mando, CENTRAL, ...CUERDA];

describe("plano de afuera", () => {
  it("todo está en suelo caminable y sin roca debajo", () => {
    const solidas = rocas().filter((r) => r.choca);
    for (const s of sitios) {
      expect(borde(s.x, s.z)).toBeLessThan(-1);
      for (const r of solidas) expect(Math.hypot(r.x - s.x, r.z - s.z)).toBeGreaterThan(r.r + .4);
    }
  });
  it("los paneles no se hacen sombra entre ellos ni se tocan al girar", () => {
    const h = Math.hypot(SOL.x, SOL.z), sx = SOL.x / h, sz = SOL.z / h;
    for (const a of PANELES) for (const b of PANELES) if (a !== b) {
      const dx = b.en.x - a.en.x, dz = b.en.z - a.en.z;
      expect(Math.abs(dx * -sz + dz * sx)).toBeGreaterThan(2 * PANEL.barrido);
    }
  });
  it("el mando queda fuera de lo que barre cualquier panel", () => {
    for (const p of PANELES) for (const q of PANELES) expect(Math.hypot(p.mando.x - q.en.x, p.mando.z - q.en.z)).toBeGreaterThan(PANEL.barrido + .4);
  });
  it("por el hueco de la cuerda cabe la niña", () => {
    const a = CUERDA[CUERDA_HUECO]!, b = CUERDA[CUERDA_HUECO + 1]!;
    expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThan(1);
  });
});

describe("cables", () => {
  const suelo = (x: number, z: number) => .05 * Math.sin(x) + .03 * Math.cos(z);
  const cable: Cable = { de: { p: new Vector3(0, .3, 0), n: new Vector3(1, 0, 0) }, a: { p: new Vector3(3, .4, 1), n: new Vector3(-1, 0, 0) }, por: [{ x: 1.5, z: 2 }], grueso: .02, color: "#000", marca: "#fff" };
  const via = camino(cable, suelo);
  it("sale de una clavija y llega a la otra", () => {
    expect(via[0]!.distanceTo(cable.de.p)).toBeCloseTo(CLAVIJA, 6);
    expect(via.at(-1)!.distanceTo(cable.a.p)).toBeCloseTo(CLAVIJA, 6);
  });
  it("los dos enchufes de la casa están en dos caras de la misma caja", () => {
    for (let a = 0; a < 6.28; a += .3) for (let b = 0; b < 6.28; b += .3) {
      const c = new Vector3(1, .4, 2), hub = new Vector3(Math.sin(a), 0, Math.cos(a)), muro = new Vector3(Math.sin(b), 0, Math.cos(b)), t = tomasDeCasa(c, hub, muro);
      for (const e of [t.central, t.casa]) expect(e.p.clone().sub(c).dot(e.n)).toBeCloseTo(CAJA_TOMA, 9);
      expect(t.casa.n.dot(muro)).toBeCloseTo(1, 9); expect(t.central.n.dot(t.casa.n)).toBeLessThan(1e-9); if (hub.dot(muro) < .7) expect(t.central.n.dot(hub)).toBeGreaterThan(.7);
    }
  });
  it("va entero, sin saltos, y se apoya en el suelo sin hundirse", () => {
    for (let i = 1; i < via.length; i++) expect(via[i]!.distanceTo(via[i - 1]!)).toBeLessThan(.06);
    const alto = via.map((p) => p.y - suelo(p.x, p.z));
    expect(Math.min(...alto)).toBeGreaterThan(cable.grueso - 1e-6);
    expect(alto.filter((h) => h < cable.grueso + .004).length / alto.length).toBeGreaterThan(.3);
  });
  it("sale en la dirección de su clavija y nunca hace esquina: su curva mide al menos cinco veces su grosor", () => {
    expect(via[1]!.clone().sub(via[0]!).normalize().dot(cable.de.n)).toBeGreaterThan(.99);
    expect(via.at(-2)!.clone().sub(via.at(-1)!).normalize().dot(cable.a.n)).toBeGreaterThan(.99);
    for (let i = 1; i + 1 < via.length; i++) { const a = via[i]!.clone().sub(via[i - 1]!), b = via[i + 1]!.clone().sub(via[i]!); expect(a.length() / Math.max(1e-6, a.angleTo(b)) / (2 * cable.grueso)).toBeGreaterThan(5); }
  });
});
