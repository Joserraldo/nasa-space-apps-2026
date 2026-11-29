import { afterEach, describe, expect, it, vi } from "vitest";
import { crearAvanceIntro } from "../../src/game/intro-ilustrada";

describe("avance de la intro ilustrada", () => {
  afterEach(() => vi.useRealTimers());

  it("avanza 800 ms después del fin de la voz, no después de mostrar la línea", () => {
    vi.useFakeTimers();
    const pasar = vi.fn();
    let fin!: () => void;
    const avance = crearAvanceIntro({
      decir: (_texto, _quien, completar) => { fin = completar!; return true; },
      callar: () => {},
    });
    avance.leer("Bienvenidos a Marte", null, pasar);
    vi.advanceTimersByTime(2000);
    expect(pasar).not.toHaveBeenCalled();
    fin();
    vi.advanceTimersByTime(799);
    expect(pasar).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(pasar).toHaveBeenCalledOnce();
  });

  it("corta la voz al tocar y descarta su final pendiente, incluso cuando callar lo notifica", () => {
    vi.useFakeTimers();
    const vieja = vi.fn();
    const nueva = vi.fn();
    let fin: (() => void) | undefined;
    const avance = crearAvanceIntro({
      decir: (_texto, _quien, completar) => { fin = completar; return true; },
      callar: () => fin?.(),
    });
    avance.leer("Primera", null, vieja);
    const finViejo = fin!;
    avance.leer("Segunda", null, nueva);
    finViejo();
    vi.advanceTimersByTime(1000);
    expect(vieja).not.toHaveBeenCalled();
    expect(nueva).not.toHaveBeenCalled();
    fin!();
    vi.advanceTimersByTime(800);
    expect(nueva).toHaveBeenCalledOnce();
  });

  it("deja tiempo de lectura si la voz no está disponible", () => {
    vi.useFakeTimers();
    const pasar = vi.fn();
    const avance = crearAvanceIntro({
      decir: (_texto, _quien, completar) => { completar?.(); return false; },
      callar: () => {},
    });
    avance.leer("Esta línea necesita un momento para leerla.", null, pasar);
    vi.advanceTimersByTime(800);
    expect(pasar).not.toHaveBeenCalled();
    vi.advanceTimersByTime(4200);
    expect(pasar).toHaveBeenCalledOnce();
  });
});
