import { describe, expect, it } from "vitest";
import { dialogoConCosto, empezarCapitulo, escenaActual, partesDeCosto, nuevoJuego, misionDe, responder, type Juego } from "../../src/game/flujo";
import { estadoDialogo } from "../../src/game/adaptador";
import { CAPITULOS, costoDe } from "../../src/game/historia";
import { esMisionCultivo, MISION_JEZERO, MISION_VIAJE_MARTE, partidaDeMision } from "../../src/game/motor";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

const IDIOMAS = ["en", "es"] as const;
const palabras = (t: string) => t.trim().split(/\s+/).length;

describe("costo visible de cada respuesta", () => {
  it("refugio y escudo salen de los datos de la misión (inmediato + retrasado + extra)", () => {
    // refugiarse: ⚡-3, aire -6, escudo +12; extra del refugio: aire -18 → aire -24.
    expect(costoDe({ tipo: "elegir-plan", opcion: "refugio" }, MISION_VIAJE_MARTE)).toEqual({ sube: ["blindaje"], baja: ["energia", "soporte_vital"] });
    // subir_escudo nivel 2: ⚡-16, escudo +20; extra: escudo +14.
    expect(costoDe({ tipo: "elegir-plan", opcion: "escudo" }, MISION_VIAJE_MARTE)).toEqual({ sube: ["blindaje"], baja: ["energia"] });
    // aterrizar en la cabina: escudo -5 ahora, aire +3 después.
    expect(costoDe({ tipo: "aterrizar", sitio: "cabina" }, MISION_VIAJE_MARTE)).toEqual({ sube: ["soporte_vital"], baja: ["blindaje"] });
    // dilema guardar energía: todo baja (⚡-2, aire -24, escudo -12).
    expect(costoDe({ tipo: "dilema", opcion: "guardar_energia" }, MISION_VIAJE_MARTE)).toEqual({ sube: [], baja: ["energia", "soporte_vital", "blindaje"] });
  });

  it("el extra que pide un módulo solo cuenta si el módulo está construido", () => {
    const [base] = MISION_JEZERO.dilemaPaso6.opciones;
    const opcion = { ...base!, id: "x", extra: { inmediato: {}, retrasado: { blindaje: -50 } }, extraSiTiene: "invernadero" as const };
    const mision = { ...MISION_JEZERO, dilemaPaso6: { ...MISION_JEZERO.dilemaPaso6, opciones: [opcion] } };
    const hace = { tipo: "dilema", opcion: "x" } as const;
    const estado = partidaDeMision(mision, "x");
    const con = { ...estado, causas: [{ tick: 0, origen: "decision" as const, descripcionKey: "k", accion: { tipo: "colocar_modulo" as const, modulo: "invernadero" as const } }] };
    expect(costoDe(hace, mision, estado)?.baja).not.toContain("blindaje");
    expect(costoDe(hace, mision, con)?.baja).toContain("blindaje");
  });

  it("«seguir» y esperar el final no tienen costo", () => {
    expect(costoDe({ tipo: "seguir" }, MISION_VIAJE_MARTE)).toBeNull();
    expect(costoDe({ tipo: "esperar-final" }, MISION_VIAJE_MARTE)).toBeNull();
    expect(costoDe({ tipo: "aplicar-plan" }, MISION_VIAJE_MARTE, undefined, null)).toBeNull();
  });

  it("todas las respuestas de C1 y C2 dan un costo válido o null, sin lanzar", () => {
    for (const { mision, escenas } of CAPITULOS) {
      if (esMisionCultivo(mision)) continue;
      for (const e of escenas)
        for (const r of e.respuestas) {
          const c = costoDe(r.hace, mision, partidaDeMision(mision, "t"), "refugio");
          if (c) {
            expect(c.sube.length + c.baja.length, `${e.id} ${r.id}`).toBeGreaterThan(0);
            expect(c.sube.filter((x) => c.baja.includes(x))).toEqual([]);
          }
        }
    }
  });

  it("la frase aparece en label y voiceLine, en inglés y en español, sin números ni más de 12 palabras", () => {
    const base = { ...nuevoJuego(DEFAULT_SETTINGS), fase: "tarjeta" as const };
    let juego: Juego = empezarCapitulo(base);
    while (escenaActual(juego).id !== "c1-plan") juego = responder(juego, "ok").juego;
    const conComparacion = escenaActual(juego);
    // En la base, estas respuestas ya traen la comparación de la UI v2 (efectos): no se les repite el costo en texto.
    expect(conComparacion.respuestas.every((r) => r.efectos?.length)).toBe(true);
    const yaComparado = estadoDialogo(conComparacion, "en");
    expect(dialogoConCosto(juego, conComparacion, yaComparado, "en")).toEqual(yaComparado);
    // Sin la comparación (las respuestas sin `efectos`), el costo se añade al texto.
    const escena = { ...conComparacion, respuestas: conComparacion.respuestas.map(({ efectos: _efectos, ...r }) => r) };
    expect(escena.respuestas.map((r) => r.id)).toEqual(["refugio", "escudo"]);
    const esperado = { en: [["Power down", "Air down", "Shield up"], ["Power down", "Shield up"]], es: [["Baja la energía", "Baja el aire", "Sube el escudo"], ["Baja la energía", "Sube el escudo"]] };
    for (const idioma of IDIOMAS) {
      const dialogo = dialogoConCosto(juego, escena, estadoDialogo(escena, idioma), idioma);
      dialogo.replies.forEach((r, i) => {
        const partes = partesDeCosto(juego, escena.respuestas[i]!.hace, idioma);
        expect(partes).toEqual(esperado[idioma][i]);
        expect(r.label).toContain(partes.join(" · "));
        expect(r.voiceLine).toContain(partes.join(", "));
        expect(r.label).not.toMatch(/[0-9]/);
        expect(palabras(r.label.split(" — ")[1]!.replaceAll("·", ""))).toBeLessThanOrEqual(12);
      });
    }
  });

  it("una respuesta sin costo queda igual", () => {
    const juego = empezarCapitulo({ ...nuevoJuego(DEFAULT_SETTINGS), fase: "tarjeta" });
    const escena = { ...escenaActual(juego), respuestas: [{ id: "ok", texto: "historia.vamos", icono: "next" as const, hace: { tipo: "seguir" as const } }] };
    const base = estadoDialogo(escena, "en");
    expect(dialogoConCosto(juego, escena, base, "en")).toEqual(base);
    expect(misionDe(juego).id).toBe("viaje-marte");
  });
});
