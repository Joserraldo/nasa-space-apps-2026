import { describe, expect, it } from "vitest";
import c1 from "../../data/story/c1.json";
import c2 from "../../data/story/c2.json";
import c3 from "../../data/story/c3.json";
import intro from "../../data/story/intro.json";
import { existe } from "../../src/game/i18n";
import { SALAS, type SalaId } from "../../src/game/salas";

const capas = import.meta.glob("../../data/layouts/rooms/*.json", { eager: true, import: "default" }) as Record<string, { id: string; views: unknown[] }>;
const layouts = new Map(Object.entries(capas).map(([ruta, l]) => [ruta.split("/").pop()!.replace(".json", ""), l]));
const NUEVAS = { "colonia-servidores": "nw-01", "colonia-esclusa": "nw-05", "colonia-energia": "nw-09", "colonia-comunicaciones": "nw-13" } as const;

describe("salas: registro y uso", () => {
  it("cada sala usada en data/story existe en SALAS", () => {
    for (const [capitulo, { escenas }] of Object.entries({ c1, c2, c3 }))
      for (const e of escenas) expect(Object.keys(SALAS), `${capitulo} ${e.id}`).toContain(e.sala);
    expect(JSON.stringify(intro)).not.toMatch(/"sala"/);
  });

  it("las 4 salas nuevas resuelven a su layout, que existe y trae vista", () => {
    for (const [id, layout] of Object.entries(NUEVAS)) {
      expect(SALAS[id as SalaId].escenario, id).toBe(layout);
      expect(layouts.get(layout)?.id, id).toBe(layout);
      expect(layouts.get(layout)!.views.length, id).toBeGreaterThan(0);
    }
  });

  it("toda sala registrada apunta a un layout de data/layouts/rooms o a un escenario especial", () => {
    const especiales = new Set(["colonia-c2", "colonia-c3", "colonia", "space"]);
    for (const [id, sala] of Object.entries(SALAS)) expect(especiales.has(sala.escenario) || layouts.has(sala.escenario), id).toBe(true);
  });

  it("las salas nuevas tienen textos en EN y ES", () => {
    for (const id of Object.keys(NUEVAS))
      for (const clave of [SALAS[id as SalaId].nombre, SALAS[id as SalaId].objeto])
        for (const idioma of ["en", "es"] as const) expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
  });

  it("C2 lleva refugio y telemetría a sus salas; el resto sigue fuera", () => {
    const sala = new Map(c2.escenas.map((e) => [e.id, e.sala]));
    for (const id of ["c2-nia", "c2-tess", "c2-iris", "c2-dilema"]) expect(sala.get(id), id).toBe("colonia-refugio");
    for (const id of ["c2-telemetria", "c2-viaje", "c2-tarea", "c2-respuesta"]) expect(sala.get(id), id).toBe("colonia-comunicaciones");
    for (const id of ["c2-satelite", "c2-ruta", "c2-sitio", "c2-modulo1", "c2-modulo2", "c2-aviso"]) expect(sala.get(id), id).toBe("colonia-exterior");
  });

  // CATALOGO §2: salas que ninguna escena de C1 a C3 usa todavía. Las usa C4/C5/final (HISTORIA-C3-C5.md).
  const PENDIENTES: Record<string, string> = {
    "colonia-garaje": "C4", "colonia-hangar": "final", "colonia-trajes": "C4", "colonia-enfermeria": "C4 (y C2 si se escribe la revisión de dosis)",
    "colonia-laboratorio": "C5", "nave-satelite": "C1 (soltar el satélite, sin escena aún)", "colonia-hielo": "C5", "colonia-camarote": "intro y final",
    "colonia-servidores": "C4", "colonia-esclusa": "C4", "colonia-energia": "C4",
  };

  it("cada sala sin escena actual está registrada y documentada con su capítulo", () => {
    const usadas = new Set([...c1.escenas, ...c2.escenas, ...c3.escenas].map((e) => e.sala));
    for (const id of Object.keys(SALAS)) if (!usadas.has(id as SalaId)) expect(PENDIENTES[id], `${id} sin uso ni destino`).toBeTruthy();
    for (const id of Object.keys(PENDIENTES)) expect(Object.keys(SALAS), id).toContain(id);
  });
});
