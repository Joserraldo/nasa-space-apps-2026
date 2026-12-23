import { expect, it } from "vitest";
import { avanzar } from "../../src/game/prologo";

it("exige marcar antes de enviar y acepta un solo envío", () => {
  expect(avanzar("mapa", "enviar")).toBe("mapa");
  expect(avanzar("mapa", "marcar")).toBe("ruta");
  expect(avanzar("ruta", "enviar")).toBe("viaje");
  expect(avanzar("viaje", "enviar")).toBe("viaje");
});

it("saltar el viaje conserva el desafío y permite corregir", () => {
  expect(avanzar("viaje", "saltar")).toBe("puente");
  expect(avanzar("puente", "otro")).toBe("pista");
  expect(avanzar("pista", "delta")).toBe("alerta");
  expect(avanzar("alerta", "delta")).toBe("alerta");
});
