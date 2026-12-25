import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import mapa from "../../data/terrain/jezero.json";
import { decodeJezeroDEM } from "../../src/environment/dem";
import { RADIO_SOL, SOL } from "../../src/scenes/jezero/acuarela";
import { chocar, CAJA_ROVER, CUERPO, INICIO, REDUCCION, RUMBO_INICIO, SITIO_IDS, SITIOS, VELOCIDAD, type Punto2 } from "../../src/scenes/jezero/recorrido";
import { alturaLejos, borde, leer, LEJOS, rejilla, rocas } from "../../src/scenes/jezero/terreno";

const y = rejilla(), piedras = rocas().filter((r) => r.choca), suelo = (x: number, z: number) => leer(y, x, z);
const grados = (a: Punto2, b: Punto2) => Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI;
const giro = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
const real = (id: string) => {
  const s = mapa.sitios.find((q) => q.id === id)!, o = mapa.sitios.find((q) => q.id === "llanura-central")!, px = 280 / 1.4 * 289;
  return { en: [(s.lon - o.lon) * px, (o.lat - s.lat) * px] as Punto2, pendiente: s.pendienteGrados };
};
/** Walks straight to a place with the same collisions as the game; returns seconds, or null if she never arrives. */
function andar(a: Punto2, b: Punto2): number | null {
  const p = { x: a[0], z: a[1] }, dt = 1 / 30;
  for (let t = 0; t < 150; t += dt) {
    const dx = b[0] - p.x, dz = b[1] - p.z, d = Math.hypot(dx, dz);
    if (d < .6) return t;
    p.x += dx / d * VELOCIDAD * dt;
    p.z += dz / d * VELOCIDAD * dt;
    chocar(p, piedras, borde);
  }
  return null;
}

describe("Jezero exterior", () => {
  it("keeps the real bearings and one single scale", () => {
    for (const id of SITIO_IDS.slice(1)) {
      const r = real(id).en, s = SITIOS[id].en;
      expect(giro(grados([0, 0], s), grados([0, 0], r))).toBeLessThan(3);
      expect(Math.hypot(...r) / Math.hypot(...s) / REDUCCION).toBeGreaterThan(.95);
      expect(Math.hypot(...r) / Math.hypot(...s) / REDUCCION).toBeLessThan(1.05);
    }
  });
  it("gives each place its real slope", () => {
    for (const id of SITIO_IDS) {
      const [x, z] = SITIOS[id].en, e = 2.4;
      const g = Math.hypot(suelo(x + e, z) - suelo(x - e, z), suelo(x, z + e) - suelo(x, z - e)) / (2 * e);
      expect(SITIOS[id].pendiente).toBe(real(id).pendiente);
      expect(Math.atan(g) * 180 / Math.PI).toBeCloseTo(SITIOS[id].pendiente, 1);
    }
  });
  it("shows the three places from the start, in one picture and with nothing in between", () => {
    const rumbos = SITIO_IDS.map((id) => grados(INICIO, SITIOS[id].en));
    expect(Math.max(...rumbos.flatMap((a) => rumbos.map((b) => giro(a, b))))).toBeLessThan(62);
    const ojo = suelo(...INICIO) + 1.1;
    for (const id of SITIO_IDS) {
      const { en, alto } = SITIOS[id], fin = suelo(en[0], en[1]) + alto;
      for (let t = .04; t < .95; t += .01) {
        const x = INICIO[0] + (en[0] - INICIO[0]) * t, z = INICIO[1] + (en[1] - INICIO[1]) * t, vista = ojo + (fin - ojo) * t;
        expect(vista - suelo(x, z), `${id} at ${t.toFixed(2)}`).toBeGreaterThan(0);
        for (const r of piedras) if (Math.hypot(r.x - x, r.z - z) < r.r) expect(vista - suelo(x, z)).toBeGreaterThan(r.r * 1.1);
      }
    }
  });
  it("has the Sun as small as it is from Mars, low and in the first picture", () => {
    expect(RADIO_SOL * 2 * 180 / Math.PI).toBeCloseTo(.35, 2);
    const alto = Math.asin(SOL.y) * 180 / Math.PI, lado = giro(Math.atan2(SOL.x, -SOL.z) * 180 / Math.PI, -RUMBO_INICIO * 180 / Math.PI);
    expect(alto).toBeGreaterThan(6);
    expect(alto).toBeLessThan(13);
    expect(lado).toBeLessThan(33);
  });
  it("lets her walk between any two places, in any order", () => {
    const todos: Punto2[] = [INICIO, ...SITIO_IDS.map((id) => SITIOS[id].en)];
    for (const a of todos) for (const b of todos) if (a !== b) expect(andar(a, b), `${a} to ${b}`).not.toBeNull();
  });
  it("never lets her into a rock, the rover or past the scarp", () => {
    let s = 7;
    const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, p = { x: INICIO[0], z: INICIO[1] };
    // Only the worst case of each kind is kept, and checked at the end.
    let rumbo = 0, fuera = -Infinity, hueco = Infinity, dentro = 0;
    for (let i = 0; i < 60000; i++) {
      if (i % 90 === 0) rumbo = azar() * Math.PI * 2;
      p.x += Math.cos(rumbo) * VELOCIDAD / 30;
      p.z += Math.sin(rumbo) * VELOCIDAD / 30;
      chocar(p, piedras, borde);
      fuera = Math.max(fuera, borde(p.x, p.z));
      for (const r of piedras) { const a = p.x - r.x, b = p.z - r.z; if (a * a + b * b < 4) hueco = Math.min(hueco, Math.sqrt(a * a + b * b) - r.r - CUERPO); }
      const dx = p.x - CAJA_ROVER.x, dz = p.z - CAJA_ROVER.z, k = Math.cos(CAJA_ROVER.rumbo), q = Math.sin(CAJA_ROVER.rumbo);
      if (Math.abs(dx * k - dz * q) < CAJA_ROVER.medioX && Math.abs(dx * q + dz * k) < CAJA_ROVER.medioZ) dentro++;
    }
    expect(fuera).toBeLessThan(.05);
    expect(hueco).toBeGreaterThan(-.08);
    expect(dentro).toBe(0);
  });
  it("has a crater rim, not a straight horizon", () => {
    const b = readFileSync("data/terrain/jezero-elevation.bin"), dem = decodeJezeroDEM(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    const linea = Array.from({ length: 72 }, (_, i) => {
      let m = -90;
      for (let d = 90; d <= LEJOS.hasta; d += 8) m = Math.max(m, Math.atan(alturaLejos(dem, i * Math.PI / 36, d) / d) * 180 / Math.PI);
      return m;
    });
    expect(Math.min(...linea)).toBeGreaterThan(1);
    expect(Math.max(...linea) - Math.min(...linea)).toBeGreaterThan(1.5);
  });
});
