import { describe, expect, it } from "vitest";
import { hastaCaja } from "../../src/scenes/jezero/recorrido";

const CAJA = { x: 1, z: -2, rumbo: .6, medioX: 1.8, medioZ: 3.2 }, R = .2;
const dentro = (x: number, z: number, r: number): boolean => { const s = Math.sin(CAJA.rumbo), k = Math.cos(CAJA.rumbo), dx = x - CAJA.x, dz = z - CAJA.z; return Math.abs(dx * k - dz * s) < CAJA.medioX + r && Math.abs(dx * s + dz * k) < CAJA.medioZ + r; };

describe("la cámara no entra en la casa", () => {
  it("dice los metros libres igual que andando de a milímetro, en 400 casos", () => {
    let s = 77, toca = 0; const al = () => (s = s * 48271 % 2147483647) / 2147483647;
    for (let n = 0; n < 400; n++) {
      const x = -7 + al() * 16, z = -10 + al() * 16, a = al() * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a); if (dentro(x, z, R)) continue;
      let d = 0; while (d < 12 && !dentro(x + dx * d, z + dz * d, R)) d += .001;
      const hay = hastaCaja({ x, z }, dx, dz, CAJA, R); if (d >= 12) expect(hay).toBeGreaterThan(11.9); else { toca++; expect(Math.abs(hay - d)).toBeLessThan(.05); }
    }
    expect(toca).toBeGreaterThan(60);
  });
  it("junto a la pared no deja nada hacia ella, y hacia afuera todo", () => {
    const s = Math.sin(CAJA.rumbo), k = Math.cos(CAJA.rumbo), u = CAJA.medioX + R + 1e-6, p = { x: CAJA.x + u * k, z: CAJA.z - u * s };
    expect(hastaCaja(p, -k, s, CAJA, R)).toBeLessThan(.001); expect(hastaCaja(p, k, -s, CAJA, R)).toBe(Infinity);
  });
});
