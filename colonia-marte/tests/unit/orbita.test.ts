import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Orbita } from "../../src/scenes/personas/orbita";
import { Seguidora } from "../../src/scenes/personas/seguir";

/** A corridor two metres and a bit wide, closed at both ends. */
const aire = (p: Vector3) => Math.min(1.12 - Math.abs(p.x), p.y - .1, 2.15 - p.y, p.z + 1.4, 7 - p.z);
const camino = (a: Vector3, b: Vector3, r: number) => { const l = a.distanceTo(b); for (let t = 0; t < l; t += .03) if (aire(a.clone().lerp(b, t / l)) < r) return t / l; return 1; };

describe("a camera that goes round her", () => {
  it("never ends on top of her, wherever she wanders", () => {
    let min = 9, cerca = 0, n = 0, salto = 0;
    for (let semilla = 1; semilla <= 6; semilla++) {
      let s = semilla * 7919;
      const al = () => (s = (s * 16807) % 2147483647) / 2147483647, o = new Orbita(camino, aire), v = new Seguidora(), p = new Vector3(0, 1.05, 1), c = new Vector3(), ojo = new Vector3(), antes = new Vector3();
      let rumbo = 0, x = 0, y = 0, t = 0;
      for (let f = 0; f < 60 * 25; f++) {
        if ((t -= 1 / 60) < 0) { t = .4 + al() * 1.8; const k = Math.floor(al() * 5); x = k === 1 ? 1 : k === 2 ? -1 : 0; y = k === 0 ? 1 : k === 3 ? -1 : 0; }
        const w = v.leer(x, y), anda = Math.hypot(w.x, w.y) > .1;
        p.set(Math.max(-.75, Math.min(.75, p.x + w.x / 60)), 1.05, Math.max(-1, Math.min(6.6, p.z - w.y / 60)));
        if (anda) { const d = Math.atan2(-w.x, w.y) - rumbo; rumbo += Math.max(-2.6, Math.min(2.6, Math.atan2(Math.sin(d), Math.cos(d)) * 4.2)) / 60; }
        c.copy(p).setY(1.31);
        v.seguir(1 / 60, rumbo, anda, true, (r) => o.hay(c, r, 1.95));
        o.paso(1 / 60, c, v.rumbo, v.velocidad, 1.95, ojo);
        const d = ojo.distanceTo(c);
        n++; min = Math.min(min, d); if (d < .8) cerca++;
        if (f > 5) salto = Math.max(salto, ojo.distanceTo(antes));
        antes.copy(ojo);
        expect(aire(ojo)).toBeGreaterThan(.05);
      }
    }
    expect(min).toBeGreaterThan(.35);
    expect(cerca / n).toBeLessThan(.02);
    expect(salto).toBeLessThan(.30);
  });
});
