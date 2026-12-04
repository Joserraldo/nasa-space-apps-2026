import { PerspectiveCamera } from "three";
import { describe, expect, it } from "vitest";
import { Explorador, zonaDeEscena } from "../../src/game/exploracion";

const puente = zonaDeEscena("c1-despertar")!;
const moverDurante = (jugador: Explorador, lado: number, frente: number) => {
  for (let i = 0; i < 30; i++) jugador.mover(lado, frente, 1 / 60);
};

describe("exploración del puente", () => {
  it("comparte la zona entre escenas del puente sin activar otras salas", () => {
    expect(zonaDeEscena("c1-rumbo")).toBe(puente);
    expect(zonaDeEscena("c1-iris-error")).toBeUndefined();
  });
  it("llega al panel en primera persona y no puede cruzar el límite interior", () => {
    const jugador = new Explorador(puente);
    expect(jugador.cerca()).toBe(false);
    moverDurante(jugador, 0, 1);
    expect(jugador.cerca()).toBe(true);
    moverDurante(jugador, 0, 1);
    expect(jugador.posicion.z).toBe(puente.limites[3]);
    moverDurante(jugador, 1, 0);
    expect(jugador.posicion.x).toBe(puente.limites[0]);
    expect(jugador.posicion.y).toBe(puente.inicio[1]);
  });
  it("normaliza diagonales y limita la inclinación de la cámara", () => {
    const recto = new Explorador(puente);
    const diagonal = new Explorador(puente);
    recto.mover(0, 1, 0.05);
    diagonal.mover(1, 1, 0.05);
    const punto = new Explorador(puente).posicion;
    expect(recto.posicion.distanceTo(punto)).toBeCloseTo(diagonal.posicion.distanceTo(punto));
    diagonal.mirar(40, -9000);
    const camera = new PerspectiveCamera();
    diagonal.aplicar(camera);
    expect(camera.position.equals(diagonal.posicion)).toBe(true);
    expect(camera.rotation.x).toBe(1);
  });
});
