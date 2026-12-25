import { existsSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ARCHIVOS, grabacionDe } from "../../src/audio/grabados";
import { estadoTarjeta, type EstadoJuego } from "../../src/game/adaptador";
import { CAPITULOS } from "../../src/game/historia";
import { traducir } from "../../src/game/i18n";
import { cargarIntro } from "../../src/game/intro";
import { esMisionCultivo, partidaDeCultivo, partidaDeMision } from "../../src/game/motor";
import { paginateLine } from "../../src/ui/organisms/crew-dialogue";

const IDIOMAS = ["en", "es"] as const;

/**
 * Líneas nuevas de la Parada 2 que aún no tienen grabación: suenan con la voz del navegador hasta que se
 * graben. La lista vive también en docs/modo-historia/historia/VOCES-PENDIENTES.md y solo puede encoger.
 */
/** Capítulos cuya voz grabada está pedida pero aún no existe (C4, C5 y el Final: sus voces están en «Para integrar» de sus PR). Solo puede encoger. */
const CAPITULOS_SIN_VOZ = new Set([4, 5, 6]);
const conVoz = CAPITULOS.filter((c) => !CAPITULOS_SIN_VOZ.has(c.capitulo));

const VOCES_PENDIENTES = new Set([
  "c1.irisError", "c1.irisPista", "c1.irisGracias", "historia.iris.agua", "historia.iris.lejos", "historia.iris.seguir",
  "c2.viaje", "c2.tarea", "c2.respuesta", "historia.mientras", "historia.sellos.puerta", "historia.sellos.tubos", "historia.leer",
]);

describe("audios grabados", () => {
  it("las grabaciones publicadas existen y las nuevas tienen destinos separados", () => {
    const todos = [...IDIOMAS.flatMap((i) => Object.values(ARCHIVOS.voz[i])), ...Object.values(ARCHIVOS.musica), ...Object.values(ARCHIVOS.efectos)];
    const previstos = todos.filter(ruta => /^voz\/(?:en|es)\/(?:c2-ver-sitios|c3-[a-z0-9-]+)\.m4a$/.test(ruta));
    expect(previstos.length).toBeGreaterThan(0);
    expect(new Set(previstos).size).toBe(previstos.length);
    const publicados = todos.filter(ruta => !previstos.includes(ruta));
    expect(publicados.length).toBe(199);
    for (const idioma of IDIOMAS) {
      // Its recording waits for the licence of the voices (#488): until then the browser reads it.
      expect(grabacionDe(traducir(idioma, "jezero.call"), idioma)).toBeFalsy();
    }
    for (const archivo of publicados) {
      const ruta = `public/audio/${archivo}`;
      expect(existsSync(ruta), ruta).toBe(true);
      expect(statSync(ruta).size, ruta).toBeGreaterThan(1000);
    }
  });

  it("hay voz en los dos idiomas para cada línea y respuesta de la intro y los capítulos", () => {
    const intro = cargarIntro();
    const claves = [
      ...intro.tomas.flatMap((t) => [...t.lineas.map((l) => l.linea), ...(t.decision?.map((r) => r.texto) ?? [])]),
      ...Object.values(intro.despues).flat().map((l) => l.linea),
      ...conVoz.flatMap((c) => c.escenas.flatMap((e) => e.respuestas.map((r) => r.texto))),
    ];
    for (const idioma of IDIOMAS) {
      for (const clave of claves) {
        if (VOCES_PENDIENTES.has(clave)) continue;
        expect(grabacionDe(traducir(idioma, clave), idioma), `${idioma} ${clave}`).not.toBeNull();
      }
      // El diálogo lee por páginas: cada página necesita su audio.
      for (const { escenas } of conVoz)
        for (const e of escenas)
          for (const pagina of VOCES_PENDIENTES.has(e.linea) ? [] : paginateLine(traducir(idioma, e.linea)))
            expect(grabacionDe(pagina, idioma), `${idioma} ${e.id}: ${pagina}`).not.toBeNull();
    }
  });

  it("la lista de voces pendientes solo tiene líneas que se usan y que de verdad no tienen grabación", () => {
    const usadas = new Set(CAPITULOS.flatMap((c) => c.escenas.flatMap((e) => [e.linea, ...e.respuestas.map((r) => r.texto)])));
    for (const clave of VOCES_PENDIENTES) {
      expect(usadas.has(clave), `${clave} no se usa`).toBe(true);
      expect(IDIOMAS.every((i) => grabacionDe(traducir(i, clave), i) !== null), `${clave} ya está grabada: quítala`).toBe(false);
    }
  });

  it("hay voz para cada tarjeta de capítulo, ganada o perdida por cualquier motivo", () => {
    for (const [indice, { mision, capitulo }] of CAPITULOS.entries()) {
      if (CAPITULOS_SIN_VOZ.has(capitulo)) continue;
      const cultivo = esMisionCultivo(mision);
      const base = cultivo ? partidaDeCultivo(mision, "voz") : partidaDeMision(mision, "voz");
      const partidas = [
        base,
        { ...base, resultado: "exito" as const },
        ...(["energia", "soporte_vital", "blindaje"] as const).filter(r => !cultivo || r !== "blindaje")
          .map((r) => ({ ...base, resultado: "fallo" as const, recursos: { ...base.recursos, [r]: 0 } })),
        ...cultivo ? [] : [
          { ...base, resultado: "fallo" as const, causas: [{ tick: 1, origen: "sistema" as const, descripcionKey: "causa.limite_radiacion" }] },
          { ...base, resultado: "fallo" as const },
        ],
      ];
      for (const partida of partidas) {
        const juego: EstadoJuego = { capitulo, mision, partida, paso: 1, sala: CAPITULOS[indice]!.escenas[0]!.sala };
        for (const idioma of IDIOMAS) {
          const { voiceLine } = estadoTarjeta(juego, idioma);
          expect(grabacionDe(voiceLine, idioma), `${idioma}: ${voiceLine}`).not.toBeNull();
        }
      }
    }
  });
});
