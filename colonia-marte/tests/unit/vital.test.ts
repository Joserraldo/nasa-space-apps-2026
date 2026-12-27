import { describe, expect, it } from "vitest";
import { MeshBasicMaterial, Vector3 } from "three";
import { chocar, CUERPO } from "../../src/scenes/jezero/recorrido";
import { Obra } from "../../src/scenes/colonia/entrada/obra";
import { cuarto, enTapa } from "../../src/scenes/colonia/vital/cuarto";
import { avanzar, AVANCE, conectado, corre, crearEstado, HASTA_UNION } from "../../src/scenes/colonia/vital/estado";
import { aire, borde } from "../../src/scenes/colonia/vital/lugar";
import { empunadura, enchufeEn, enPalanca } from "../../src/scenes/colonia/vital/manos";
import { maquinas, MIRILLAS } from "../../src/scenes/colonia/vital/maquinas";
import { ALTO, ENCHUFE, enLinea, EQUIPOS, LARGO, LINEA, R, RACK, SITIOS, YE, type Equipo } from "../../src/scenes/colonia/vital/medidas";
import { COLORES, TUBOS, tubos, type Punta } from "../../src/scenes/colonia/vital/tubos";

const pasar = (e: ReturnType<typeof crearEstado>, s: number, tiene = false) => { for (let i = 0; i < s * 60; i++) avanzar(e, 1 / 60, tiene); };

describe("agua", () => {
  it("con la llave abierta y sin manguera se para en la unión", () => {
    const e = crearEstado(); e.llave = 1; pasar(e, AVANCE * 2); expect(e.agua).toBeCloseTo(HASTA_UNION); expect(corre(e)).toBe(false);
  });
  it("con la manguera puesta llega al procesador, y al cerrar se vacía", () => {
    const e = crearEstado(); e.toma = e.giro = e.llave = 1; expect(corre(e)).toBe(true); pasar(e, AVANCE / 2); expect(e.agua).toBeCloseTo(.5, 1); pasar(e, AVANCE); expect(e.agua).toBe(1);
    e.llave = 0; pasar(e, AVANCE); expect(e.agua).toBe(0);
  });
  it("un enchufe soltado a medias vuelve a su gancho; puesto se queda", () => {
    const e = crearEstado(); e.toma = .6; pasar(e, .2, true); expect(e.toma).toBe(.6); pasar(e, 1); expect(e.toma).toBe(0);
    e.toma = 1; e.giro = .5; pasar(e, 1); expect(e.toma).toBe(0); expect(e.giro).toBe(0);
    e.toma = e.giro = 1; pasar(e, 1); expect(conectado(e)).toBe(true);
  });
});
describe("lo que usa", () => {
  it("está entre 0,4 y 1,0 m, delante de ella y al alcance", () => {
    const e = crearEstado(), p = new Vector3();
    for (let k = 0; k <= 20; k++) { e.toma = k / 20; e.giro = Math.max(0, k / 10 - 1); for (const l of [1, -1] as const) { empunadura(e, l, p); const s = SITIOS.tubo; expect(p.y).toBeGreaterThan(.4); expect(p.y).toBeLessThan(1); expect(s.x - p.x).toBeGreaterThan(.08); expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeLessThan(.33); } }
    for (let k = 0; k <= 10; k++) { e.llave = k / 10; enPalanca(e, p); const s = SITIOS.llave; expect(p.y).toBeGreaterThan(.4); expect(p.y).toBeLessThan(1); expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeLessThan(.33); }
  });
  it("el enchufe va del gancho a la boca sin saltos", () => {
    const [z, y, f] = ENCHUFE.boca; expect(enchufeEn(1).distanceTo(new Vector3(...enLinea(z, y, f)))).toBeLessThan(1e-6);
    let a = enchufeEn(0); for (let k = 1; k <= 100; k++) { const b = enchufeEn(k / 100); expect(a.distanceTo(b)).toBeLessThan(.012); a = b; }
  });
  it("cabe delante de cada cosa sin que nada la empuje", () => {
    for (const s of Object.values(SITIOS)) { const p = { x: s.x, z: s.z }; chocar(p, [], borde, []); expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeLessThan(.01); expect(Math.abs(s.x)).toBeLessThan(RACK.frente - CUERPO); }
  });
});
describe("tubos", () => {
  const llega = (quien: Punta, [x, y, z]: readonly number[]): boolean => {
    if (quien === "cabina") return ALTO - y! < .35;
    if (quien === "afuera") return Math.abs(Math.hypot(x!, y! - YE) - R) < .02;
    if (quien === "sala" || quien === "refugio") return Math.abs(z! - enTapa(quien === "sala" ? 1 : -1, x!, y!)[2]) < .02;
    if (quien === "union") return Math.abs(z! - LINEA.union) < .45 && y === LINEA.y;
    const m = EQUIPOS[quien as Equipo]; return Math.sign(x!) === m.lado && Math.abs(x!) > RACK.frente - .12 && Math.abs(z! - m.z) <= .5 && y! < RACK.alto;
  };
  it("cada uno sale de un lugar y llega a otro", () => {
    for (const t of TUBOS) { expect(t.de).not.toBe(t.a); expect(llega(t.de, t.via[0]!), `${t.fluido} sale de ${t.de}`).toBe(true); expect(llega(t.a, t.via[t.via.length - 1]!), `${t.fluido} ${t.de} llega a ${t.a}`).toBe(true); }
  });
  it("cada máquina tiene al menos uno, y cada fluido su color", () => {
    for (const e of Object.keys(EQUIPOS)) if (e !== "repuestos") expect(TUBOS.some((t) => t.de === e || t.a === e), e).toBe(true);
    expect(new Set(Object.values(COLORES)).size).toBe(Object.keys(COLORES).length);
  });
});
describe("cuarto", () => {
  it("mide 4,4 por 6, lo fijo cabe en 100 mil triángulos y nada sale del casco", () => {
    expect(R * 2).toBeCloseTo(4.4); expect(LARGO).toBe(6); expect(RACK.alto).toBe(1.83); expect(RACK.ancho).toBe(.77);
    const o = new Obra(); cuarto(o); maquinas(o); tubos(o); expect(o.triangulos).toBeLessThan(100_000);
    const g = o.malla(new MeshBasicMaterial(), (x) => x).geometry.getAttribute("position"); let r = 0, z = 0;
    for (let i = 0; i < g.count; i++) { if (g.getY(i) > 0) r = Math.max(r, Math.hypot(g.getX(i), g.getY(i) - YE)); z = Math.max(z, Math.abs(g.getZ(i))); }
    expect(r).toBeLessThan(R + .06); expect(z).toBeLessThan(LARGO / 2 + .05);
  });
  it("las mirillas se leen desde su altura y la cámara no entra en los racks", () => {
    for (const m of MIRILLAS) { expect(m.y1).toBeLessThan(1.6); expect(m.y0).toBeGreaterThan(.3); }
    expect(aire(new Vector3(RACK.frente, 1, 0))).toBeLessThan(0); expect(aire(new Vector3(0, 1.2, 0))).toBeGreaterThan(.5);
  });
});
