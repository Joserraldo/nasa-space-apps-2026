import { describe, expect, it } from "vitest";
import { Mesh, MeshBasicMaterial, Vector3, type Object3D } from "three";
import { ABIERTA, BAJO, Escotilla } from "../../src/scenes/colonia/entrada/escotilla";
import { ALTO, ESCOTILLA, PASO, R, TABLERO, type Cual } from "../../src/scenes/colonia/entrada/medidas";
import { angulo, Tablero } from "../../src/scenes/colonia/entrada/tablero";

const guardar = <T extends { dispose(): void }>(x: T): T => x, material = new MeshBasicMaterial();
const puntos = (raiz: Object3D): Vector3[] => { raiz.updateWorldMatrix(true, true); const out: Vector3[] = []; raiz.traverse((o) => { if (o instanceof Mesh) { const p = o.geometry.getAttribute("position"); for (let i = 0; i < p.count; i++) out.push(new Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); } }); return out; };
const triangulos = (raiz: Object3D): number => { let n = 0; raiz.traverse((o) => { if (o instanceof Mesh) n += (o.geometry.index?.count ?? o.geometry.getAttribute("position").count) / 3; }); return n; };

describe.each(["afuera", "adentro"] as Cual[])("escotilla de %s", (cual) => {
  const h = new Escotilla(cual, material, guardar), e = ESCOTILLA[cual];
  it("gira sin atravesar pared, piso, techo, mamparo ni marco", () => {
    const malas = { pared: 0, piso: 0, hueco: 0, marco: 0 }; let radio = 0;
    for (let k = 0; k <= 48; k++) {
      h.poner(k / 48, k / 10, 0);
      for (const p of puntos(h.hoja)) {
        const r = Math.hypot(p.x, p.z); radio = Math.max(radio, r);
        if (r > R - .01) malas.pared++;
        if (p.y < BAJO - .002 || p.y > ALTO) malas.piso++;
        // Past the seal plane it must be inside the opening, clear of frame and wall.
        if (p.z > e.z - .027 && Math.hypot(p.x, p.y - PASO.centro) > PASO.radio) malas.hueco++;
        const local = p.clone().sub(new Vector3(0, PASO.centro, e.z));
        if (h.estorbos.some((c) => c.caja.containsPoint(local.clone().applyMatrix4(c.inversa)))) malas.marco++;
      }
    }
    expect(malas, `radio máximo ${radio.toFixed(3)}`).toEqual({ pared: 0, piso: 0, hueco: 0, marco: 0 });
  });
  it("abierta queda fuera del paso y deja caminar", () => {
    h.poner(1, 0, 0);
    // A child 0.5 m wide walking along the middle, a little to the far side from an inner leaf that opens less.
    const x0 = cual === "adentro" ? -.2 : 0;
    expect(puntos(h.hoja).filter((p) => Math.abs(p.x - x0) < .25 && p.y < 1.35).length).toBe(0);
    expect(ABIERTA[cual]).toBeGreaterThan(1.2);
  });
  it("el marco respeta el paso libre y el umbral no pasa de 3 cm", () => {
    const marco = h.raiz.children[0] as Mesh; const ps = puntos(marco).filter((p) => Math.abs(p.z - e.z) < .2);
    expect(ps.filter((p) => p.y > .0301 && Math.hypot(p.x, p.y - PASO.centro) < PASO.radio - .002).length).toBe(0);
    expect(Math.min(...ps.map((p) => p.y))).toBeGreaterThanOrEqual(0);
  });
  it("los seguros sueltan el marco, el volante se agarra y cabe en el presupuesto", () => {
    const meca = h.hoja.children[2] as Mesh, centro = new Vector3(), alcance = (): number => { h.hoja.updateWorldMatrix(true, true); h.hoja.getWorldPosition(centro); const c = meca.getWorldPosition(new Vector3()); return Math.max(...puntos(meca).map((p) => Math.hypot(p.x - c.x, p.y - c.y))); };
    h.poner(0, 0, 1); expect(alcance()).toBeGreaterThan(.82); h.poner(0, 0, 0); expect(alcance()).toBeLessThan(.80);
    const c = h.eje(new Vector3()), a = h.agarre(0, new Vector3()), b = h.agarre(1, new Vector3());
    expect(a.distanceTo(c)).toBeCloseTo(.19); expect(a.distanceTo(b)).toBeCloseTo(.38); expect(c.z).toBeLessThan(e.z);
    expect(h.eje(new Vector3(), "fuera").z).toBeGreaterThan(e.z);
    expect(triangulos(h.raiz)).toBeLessThanOrEqual(14000);
    console.log(cual, "triángulos", triangulos(h.raiz));
  });
});

describe("tablero de aire", () => {
  const t = new Tablero(material, guardar);
  it("la aguja recorre 270 grados y cabe en el presupuesto", () => {
    expect(angulo(0) - angulo(80)).toBeCloseTo(1.5 * Math.PI);
    expect(Math.sin(angulo(0))).toBeLessThan(0); expect(Math.cos(angulo(0))).toBeLessThan(0); expect(Math.cos(angulo(80))).toBeGreaterThan(0);
    expect(triangulos(t.raiz)).toBeLessThanOrEqual(8000); console.log("tablero triángulos", triangulos(t.raiz));
  });
  it("todo queda delante del mamparo, dentro del cuarto y lejos de la escotilla", () => {
    const ps = puntos(t.raiz);
    expect(Math.min(...ps.map((p) => p.z))).toBeGreaterThanOrEqual(-.351);
    expect(Math.min(...ps.filter((p) => p.y < 1.62).map((p) => p.x))).toBeGreaterThan(.88);
    expect(Math.max(...ps.map((p) => Math.hypot(p.x, p.z)))).toBeLessThan(R - .1);
    const a = t.agarre(new Vector3()); expect(a.y).toBeLessThan(TABLERO.valvula); expect(t.salidaDeAire.y).toBeGreaterThan(1.8);
  });
});
