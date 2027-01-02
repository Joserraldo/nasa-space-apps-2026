import { Group, MeshBasicMaterial, Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Acciones, type Util } from "../../src/scenes/colonia/entrada/acciones";
import { Enseres } from "../../src/scenes/colonia/entrada/banco";
import { Esclusa } from "../../src/scenes/colonia/entrada/esclusa";
import { cajas } from "../../src/scenes/colonia/entrada/estructura";
import { borde, cajaHoja, MUROS, piso } from "../../src/scenes/colonia/entrada/lugar";
import { PRESION } from "../../src/scenes/colonia/entrada/medidas";
import { Polvo } from "../../src/scenes/colonia/entrada/polvo";
import { chocar } from "../../src/scenes/jezero/recorrido";
import { Caminante } from "../../src/scenes/personas/andar";
import { Esqueleto } from "../../src/scenes/personas/esqueleto";
import nina from "../../src/scenes/personas/nina.json";

const { padres, juntas } = nina as unknown as { padres: Record<string, string | null>; juntas: Record<string, [number, number, number]> };
const persona = () => { const orden: string[] = [], pon = (n: string) => { if (orden.includes(n)) return; const p = padres[n]; if (p) pon(p); orden.push(n); }; Object.keys(juntas).forEach(pon); return new Caminante(new Esqueleto(orden.map((nombre) => ({ nombre, padre: padres[nombre] ?? null, reposo: new Vector3(...juntas[nombre]!) })))); };
const util = (): Util => ({ objeto: new Group(), lugar: new Vector3(), giro: new Quaternion(), radio: .013 });
const muebles = [...cajas(), ...new Enseres(new MeshBasicMaterial(), (x) => x).cajas()];

/** Asks for the outer hatch from a place of the airlock, with the walls, the furniture and both leaves in her way, and says how it is left. */
function cierra(x: number, z: number, rumbo: number, fps: number) {
  const q = persona(), e = new Esclusa(), dt = 1 / fps, pide = new Vector3(); q.suelo = piso; e.dejar(PRESION.marte, true, false); q.plantar(x, z, rumbo);
  const a = new Acciones(q, e, new Polvo(), { cepillo: util(), boquilla: util(), casco: util() }, () => {});
  const paso = () => {
    const hojas = [cajaHoja("afuera", e.puertas.afuera.abre), cajaHoja("adentro", e.puertas.adentro.abre)]; a.dejar(dt, false); pide.set(0, 0, 0); const encara = a.antes(dt, pide), x0 = q.pos.x, z0 = q.pos.z, mueve = a.mueve; q.avanzar(dt, pide, encara);
    chocar(q.pos, [], borde, [...MUROS, ...muebles, ...hojas.filter((_, i) => mueve !== (i ? "adentro" : "afuera"))]); if (Math.hypot(q.pos.x - x0 - q.vel.x * dt, q.pos.z - z0 - q.vel.z * dt) > 1e-4) q.frenada(x0, z0, dt); e.paso(dt); a.tras();
  };
  for (let i = 0; i < fps * .2; i++) paso(); a.usar(); expect(a.uso).toBe("afuera"); for (let i = 0; i < fps * 30 && a.uso; i++) paso(); return e.puertas.afuera;
}

describe("the outer hatch is shut from wherever she is", () => {
  it.each([45, 60, 120])("behind the open leaf, by its hinges, she walks round its edge and shuts it: %i pictures a second", (fps) => {
    for (const [x, z] of [[-.6, .6], [-.6, .3], [-.45, .5]] as const) for (const g of [0, Math.PI]) { const h = cierra(x, z, g, fps); expect([h.abre, h.seguros], `${x}, ${z}, ${g.toFixed(1)}`).toEqual([0, 1]); }
  }, 20000);
  it("and from where she comes in", () => { const h = cierra(0, .7, 0, 60); expect([h.abre, h.seguros]).toEqual([0, 1]); });
});
