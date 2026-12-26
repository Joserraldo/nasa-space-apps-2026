import { describe, expect, it } from "vitest";
import c1 from "../../data/story/c1.json";
import c2 from "../../data/story/c2.json";
import c3 from "../../data/story/c3.json";
import c4 from "../../data/story/c4.json";
import c5 from "../../data/story/c5.json";
import final from "../../data/story/final.json";
import intro from "../../data/story/intro.json";
import { existe } from "../../src/game/i18n";
import { SALAS, type SalaId } from "../../src/game/salas";

const capas = import.meta.glob("../../data/layouts/rooms/*.json", { eager: true, import: "default" }) as Record<string, { id: string; views: unknown[] }>;
const layouts = new Map(Object.entries(capas).map(([ruta, l]) => [ruta.split("/").pop()!.replace(".json", ""), l]));
const NUEVAS = { "colonia-servidores": "nw-01", "colonia-esclusa": "nw-05", "colonia-energia": "nw-09", "colonia-comunicaciones": "nw-13" } as const;

describe("salas: registro y uso", () => {
  it("cada sala usada en data/story existe en SALAS", () => {
    for (const [capitulo, { escenas }] of Object.entries({ c1, c2, c3, c4, c5, final }))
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
    const especiales = new Set<string>(["colonia", "space", "zona-energia", "zona-refugio", "zona-comunicaciones",
      "colonia-c2", "colonia-c3", "colonia-c4", "colonia-c5", "colonia-polo", "colonia-final"]);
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

  // CATALOGO §2: salas que ninguna escena usa todavía, con el capítulo al que van.
  const PENDIENTES: Record<string, string> = {
    "colonia-enfermeria": "C4 (y C2 si se escribe la revisión de dosis)", "nave-satelite": "C1 (soltar el satélite, sin escena aún)", "colonia-camarote": "intro y final",
    "colonia-taller": "la misma sala que colonia-servidores (nw-01)",
    "colonia-c3": "C3 (exterior)", "colonia-c4": "C4 (c4-ruta)", "colonia-c5": "C5 (despegue y vuelta)", "colonia-polo": "C5 (llegada al polo)", "colonia-final": "final (pista)",
    "colonia-zona-energia": "C4 (exterior)", "colonia-zona-refugio": "C4 (exterior)", "colonia-zona-comunicaciones": "C5 (exterior)",
  };

  it("cada sala sin escena actual está registrada y documentada con su capítulo", () => {
    const usadas = new Set<string>([c1, c2, c3, c4, c5, final].flatMap((c) => c.escenas.map((e) => e.sala)));
    for (const id of Object.keys(SALAS)) if (!usadas.has(id)) expect(PENDIENTES[id], `${id} sin uso ni destino`).toBeTruthy();
    for (const id of Object.keys(PENDIENTES)) expect(Object.keys(SALAS), id).toContain(id);
  });
});
