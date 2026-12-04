import { PerspectiveCamera } from "three";
import { describe, expect, it } from "vitest";
import { Explorador, ocupa } from "../../src/game/exploracion";
import { zonaDeSala } from "../../src/game/zonas-explorables";
import { CAPITULOS } from "../../src/game/historia";
import type { SalaId } from "../../src/game/salas";

const puente = zonaDeSala("nave-puente")!;
const salas = [...new Set<SalaId>([...CAPITULOS.flatMap(c => c.escenas.map(e => e.sala)), "colonia-refugio"])];
const moverDurante = (jugador: Explorador, lado: number, frente: number) => {
  for (let i = 0; i < 60; i++) jugador.mover(lado, frente, 1 / 60);
};

describe("exploración de la campaña", () => {
  it.each(salas)("ofrece un camino desde la entrada hasta el objeto en %s", sala => {
    const zona = zonaDeSala(sala);
    expect(zona).toBeDefined();
    const jugador = new Explorador(zona!);
    expect(ocupa(zona!, jugador.posicion.x, jugador.posicion.z)).toBe(true);
    expect(jugador.cerca()).toBe(false);
    const [x, , z] = zona!.accion.ancla;
    const libres: Array<[number, number]> = [[jugador.posicion.x, jugador.posicion.z]];
    const visitados = new Set<string>();
    let llego = false;
    for (let i = 0; i < libres.length; i++) {
      const [a, b] = libres[i]!;
      if (Math.hypot(a - x, b - z) <= zona!.accion.alcance - .04) { llego = true; break; }
      for (const [dx, dz] of [[.1, 0], [-.1, 0], [0, .1], [0, -.1]] as const) {
        const m = a + dx, n = b + dz, k = `${m.toFixed(3)},${n.toFixed(3)}`;
        if (!visitados.has(k) && ocupa(zona!, m, n)) { visitados.add(k); libres.push([m, n]); }
      }
    }
    expect(llego).toBe(true);
  });
  it("avanza, frena y respeta los límites", () => {
    const jugador = new Explorador(puente);
    moverDurante(jugador, 0, 1);
    expect(jugador.cerca()).toBe(true);
    expect(jugador.posicion.z).toBeLessThan(4.23);
    expect(ocupa(puente, jugador.posicion.x, jugador.posicion.z)).toBe(true);
    moverDurante(jugador, 1, 0);
    expect(jugador.posicion.x).toBeLessThan(5);
    jugador.detener();
    const posicion = jugador.posicion.clone();
    moverDurante(jugador, 0, 0);
    expect(jugador.posicion.equals(posicion)).toBe(true);
  });
  it("normaliza diagonales y limita la inclinación", () => {
    const recto = new Explorador(puente), diagonal = new Explorador(puente);
    recto.mover(0, 1, 0.05);
    diagonal.mover(1, 1, 0.05);
    const punto = new Explorador(puente).posicion;
    expect(recto.posicion.distanceTo(punto)).toBeCloseTo(diagonal.posicion.distanceTo(punto));
    diagonal.mirar(40, -9000);
    const camera = new PerspectiveCamera();
    diagonal.aplicar(camera, true);
    expect(camera.position.equals(diagonal.posicion)).toBe(true);
    expect(camera.rotation.x).toBe(1);
  });
  it("mantiene la misma simulación con distintas tasas de fotogramas", () => {
    const a = new Explorador(puente), b = new Explorador(puente);
    for (let i = 0; i < 12; i++) a.mover(0, 1, 1/60);
    for (let i = 0; i < 24; i++) b.mover(0, 1, 1/120);
    expect(a.posicion.distanceTo(b.posicion)).toBeLessThan(.0001);
  });
  it("bloquea el equipo sólido y sigue la altura local sin teletransportar al jugador", () => {
    const zona = zonaDeSala("colonia-exterior")!;
    expect(ocupa(zona, 16.4, 1.6)).toBe(false);
    const suelo = (x: number, z: number) => x * .04 + z * .06;
    const jugador = new Explorador(zona, suelo);
    moverDurante(jugador, 0, 1);
    expect(jugador.posicion.y).toBeCloseTo(zona.inicio[1] + suelo(jugador.posicion.x, jugador.posicion.z));
    expect(jugador.alturaDeObjeto()).toBeCloseTo(zona.accion.ancla[1] + suelo(16.4, 1.6));
  });
});
