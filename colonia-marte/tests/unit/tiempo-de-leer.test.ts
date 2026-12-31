import { expect, it } from "vitest";
import { espera } from "../../src/ui/organisms/mundo-ui";

it("with less motion the waits for a movement get short, and the time to read does not", () => {
  expect(espera(9500, true)).toBe(250);
  expect(espera(100, true)).toBe(100);
  expect(espera(9500, true, true)).toBe(9500);
  expect(espera(9500, false)).toBe(9500);
  expect(espera(9500, false, true)).toBe(9500);
});
