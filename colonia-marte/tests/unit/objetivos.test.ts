import { describe, expect, it } from "vitest";
import en from "../../data/story/i18n/en.json";
import es from "../../data/story/i18n/es.json";
import { CONOCER, objetivoExterior, objetivoLlegada, objetivoNave } from "../../src/game/objetivos";
import { adelantar, descubrir, HALLAZGOS, nuevoViaje, transcurrir, type Hallazgo } from "../../src/scenes/nave/viaje";

const hay = (clave: string) => { for (const [n, l] of [["en", en], ["es", es]] as const) { const x = (l as Record<string, string>)[`objetivo.${clave}`]; expect(x, `${n} objetivo.${clave}`).toBeTruthy(); expect(x!.length, x).toBeLessThan(46); } };
describe("there is always something to do", () => {
  it("in the ship, whatever she does and in whatever order, until the trip is told", () => {
    let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647; const vistos = new Set<string>();
    for (let partida = 0; partida < 300; partida++) {
      const v = nuevoViaje(); let lleva = false, vueltas = 0;
      while (!v.mensaje) {
        const o = objetivoNave(v, lleva); expect(o.en).not.toBeNull(); hay(o.clave); vistos.add(o.clave); if (++vueltas > 4000) throw new Error(`stuck in ${o.clave}`);
        // Half of the time she does what the line says, and half of it something else.
        if (az() < .5) {
          if (o.en === "bolsa") lleva = true; else if (o.en === "marco") { v.bolsas[v.bolsas.indexOf(false)] = true; lleva = false; } else if (o.en === "mensaje") v.mensaje = true; else if (o.en === "huerta") v.brote = "cama";
          else if (o.en !== "refugio" && o.en !== "algo") descubrir(v, o.en as Hallazgo);
        } else if (az() < .4) { const h = HALLAZGOS[Math.floor(az() * HALLAZGOS.length)]!; if (v.hallazgos.includes("escotilla") || ["ventana", "rumbo", "dibujos", "escotilla"].includes(h)) descubrir(v, h); } else if (az() < .2) v.brote = v.brote === "cama" ? "mano" : "cama";
        if (v.clima === "aviso" && az() < .1) adelantar(v); transcurrir(v, 1, az() < .5);
      }
    }
    expect([...vistos].sort()).toEqual(["nave.bolsas", "nave.descubre", "nave.escotilla", "nave.hogar", "nave.marco", "nave.mensaje", "nave.refugio", "nave.rumbo", "nave.ventana"]);
  });
  it("the storm goes before anything else, and is counted", () => { const v = nuevoViaje(); v.clima = "aviso"; v.bolsas[0] = true; expect(objetivoNave(v, false)).toMatchObject({ clave: "nave.bolsas", van: 1, de: 6 }); expect(objetivoNave(v, true)).toMatchObject({ clave: "nave.marco", en: "marco" }); expect(CONOCER).toBe(5); });
  it("outside and in the hangar", () => {
    expect(objetivoExterior("suelo", 0, false)).toMatchObject({ van: 0, de: 3 }); expect(objetivoExterior("suelo", 3, false)!.clave).toBe("exterior.elige"); expect(objetivoExterior("suelo", 2, true)).toBeNull(); expect(objetivoExterior("viene", 2, true)).toBeNull();
    for (const [e, n] of [["suelo", 0], ["suelo", 3], ["casa", 2], ["puerta", 2]] as const) hay(objetivoExterior(e, n, false)!.clave);
    for (const p of ["hangar", "elegir", "ver", "plantar", "regar"]) hay(objetivoLlegada(p)!.clave); expect(objetivoLlegada("andar")).toBeNull();
  });
});
