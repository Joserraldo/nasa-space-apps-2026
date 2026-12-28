import { describe, expect, it } from "vitest";
import { continuar, empezarCapitulo, escenaActual, nuevoJuego, plantarColonia, responder, type Juego } from "../../src/game/flujo";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";
import { CORRE, G, nuevaRueda, rodar } from "../../src/scenes/jezero/plato";
import { ROVER, SITIO_IDS, SITIOS } from "../../src/scenes/jezero/recorrido";
import { lugarDeCasa } from "../../src/scenes/jezero/solar";
import { rocas } from "../../src/scenes/jezero/terreno";
import { G_MARTE, zancada } from "../../src/scenes/personas/andar";

/** Seconds the ball takes to the rim on a slope of `grados`. */
const tarda = (grados: number, rumbo = .7): number => { const b = nuevaRueda(), k = Math.tan(grados * Math.PI / 180); for (let i = 0; i < 3000 && b.llega === null; i++) rodar(b, Math.sin(rumbo) * k, Math.cos(rumbo) * k, 1 / 60); return b.llega ?? Infinity; };

describe("level plate", () => {
  it("tells the three places apart, and the flat one is the slowest", () => {
    const [llano, rover, pared] = SITIO_IDS.map((id) => tarda(SITIOS[id].pendiente)) as [number, number, number];
    expect(llano).toBeGreaterThan(rover * 1.4);
    expect(rover).toBeGreaterThan(pared * 1.4);
  });
  it("rolls as a solid ball does under the gravity of Mars", () => {
    const libre = Math.sqrt(2 * CORRE / (5 / 7 * G * Math.tan(6.1 * Math.PI / 180)));
    expect(tarda(6.1)).toBeGreaterThan(libre);
    expect(tarda(6.1)).toBeLessThan(libre * 1.06);
  });
  it("does not care which way she faces, stays inside the rim, comes to rest, and does not move on level ground", () => {
    expect(tarda(2.5, 0)).toBeCloseTo(tarda(2.5, 2.4), 1);
    const b = nuevaRueda(); for (let i = 0; i < 900; i++) { rodar(b, .05, 0, 1 / 60); expect(Math.hypot(b.x, b.z)).toBeLessThanOrEqual(CORRE + 1e-6); }
    expect(b.x).toBeCloseTo(CORRE, 3); expect(Math.hypot(b.vx, b.vz)).toBeLessThan(.01);
    expect(tarda(0)).toBe(Infinity);
  });
});
describe("where the house stands", () => {
  it.each(SITIO_IDS)("%s: near the place, clear of rocks and of the old rover, and inside the ground she can walk", (id) => {
    const l = lugarDeCasa(SITIOS[id].en, rocas().filter((r) => r.choca));
    expect(l.estorbos).toBe(0);
    expect(Math.hypot(l.x - SITIOS[id].en[0], l.z - SITIOS[id].en[1])).toBeLessThan(12.1);
    expect(Math.hypot(l.x - ROVER.en[0], l.z - ROVER.en[1])).toBeGreaterThan(5);
  });
});
describe("running on Mars", () => {
  it("walks below one metre per second and flies above two", () => {
    const paso = zancada(.92, .493, .536, G_MARTE), trote = zancada(2.2, .493, .536, G_MARTE);
    expect(paso.vuelo).toBeLessThan(.12);
    expect(trote.vuelo).toBeGreaterThan(.2);
    expect(trote.vuelo).toBeLessThan(.4);
  });
});
describe("the place of the colony", () => {
  const enC2 = (): Juego => { let j = empezarCapitulo(nuevoJuego(DEFAULT_SETTINGS)); j = { ...j, fase: "resultado", partida: { ...j.partida, resultado: "exito" } }; return empezarCapitulo(continuar(j, DEFAULT_SETTINGS)); };
  it.each(SITIO_IDS.map((id, i) => [id, ["llanura", "rover", "pared"][i]!] as const))("%s chosen outside is the same game as chosen on the old screens", (sitio, boton) => {
    const antes = enC2(); expect(escenaActual(antes).id).toBe("c2-satelite");
    const fuera = plantarColonia(antes, sitio), tarjetas = ["ok", "ok", boton].reduce((j, id) => { let p = responder(j, id).juego; if (p.confirmacion) p = responder(p, escenaActual(p).respuestas.find((r) => r.id !== "volver")!.id).juego; return p; }, antes);
    expect(escenaActual(fuera).id).toBe("c2-modulo1");
    expect(fuera.partida).toEqual(tarjetas.partida);
  });
});
