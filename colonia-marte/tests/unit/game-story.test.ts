import { describe, expect, it } from "vitest";
import c1 from "../../data/story/c1.json";
import { estadoDialogo } from "../../src/game/adaptador";
import { CAPITULOS, validarCapitulo } from "../../src/game/historia";
import { cargarIntro } from "../../src/game/intro";
import { existe, traducir } from "../../src/game/i18n";
import { MISION_CULTIVO } from "../../src/game/motor";
import { SALAS } from "../../src/game/salas";
import { parseHudReplyParams } from "../../src/ui/organisms/crew-dialogue";

const IDIOMAS = ["en", "es"] as const;
const palabras = (t: string) => t.trim().split(/\s+/).length;

describe("guion de los capítulos", () => {
  it("cada línea y respuesta existe en los dos idiomas, con 12 palabras como máximo", () => {
    for (const { escenas } of CAPITULOS)
      for (const e of escenas)
        for (const clave of [e.linea, ...e.respuestas.map((r) => r.texto)])
          for (const idioma of IDIOMAS) {
            expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
            expect(palabras(traducir(idioma, clave)), `${idioma} ${clave}`).toBeLessThanOrEqual(12);
          }
  });

  it("la vista acepta cada respuesta y su ícono", () => {
    for (const { escenas } of CAPITULOS)
      for (const e of escenas)
        for (const r of estadoDialogo(e, "es").replies) expect(() => parseHudReplyParams(r), `${e.id} ${r.id}`).not.toThrow();
  });

  it("C3 también traduce sus tarjetas, medidor, objetivos y salas", () => {
    const claves = new Set([
      "c3.recurso.reservas", "juego.capitulo.c3", "juego.capitulo.c3.inicio", "juego.capitulo.c3.exito",
      "juego.capitulo.c3.fallo.energia", "juego.capitulo.c3.fallo.soporte_vital",
      ...MISION_CULTIVO.pasos.map((paso) => paso.tituloKey),
    ]);
    for (const escena of CAPITULOS[2]!.escenas) {
      const sala = SALAS[escena.sala];
      [sala.nombre, sala.area, sala.objeto, escena.fuente].forEach((clave) => { if (clave) claves.add(clave); });
    }
    for (const clave of claves) for (const idioma of IDIOMAS) {
      expect(existe(clave, idioma), `${idioma} ${clave}`).toBe(true);
      expect(palabras(traducir(idioma, clave)), `${idioma} ${clave}`).toBeLessThanOrEqual(12);
    }
  });

  it("los pasos avanzan en orden y C1 y C2 terminan esperando a la Tierra", () => {
    for (const { escenas, capitulo } of CAPITULOS) {
      const pasos = escenas.map((e) => e.paso);
      expect(pasos).toEqual([...pasos].sort((a, b) => a - b));
      if (capitulo <= 2) expect(escenas.at(-1)!.respuestas.map((r) => r.hace.tipo)).toEqual(["esperar-final"]);
    }
  });

  it("C1 no repite «refugio o escudo»: solo pregunta el plan si la intro no lo preguntó", () => {
    const conPlan = CAPITULOS[0]!.escenas.filter((e) => e.respuestas.some((r) => r.hace.tipo === "elegir-plan"));
    expect(conPlan.map((e) => e.si)).toEqual(["sin-plan"]);
  });

  it("la tormenta real se anuncia con su fuente", () => {
    for (const { escenas } of CAPITULOS.slice(0, 2)) {
      const aviso = escenas.find((e) => e.antes === "tormenta")!;
      expect(existe(aviso.fuente!, "en")).toBe(true);
    }
  });

  it("separa DONKI cerca de la Tierra y RAD en Gale", () => {
    const intro = cargarIntro().tomas.find(toma => toma.fuente)?.fuente;
    const [tierra, marte] = CAPITULOS.slice(0, 2).map(c => c.escenas.find(e => e.antes === "tormenta")!);
    expect(intro?.clave).toBe(tierra!.fuente);
    expect(traducir("es", tierra!.fuente!)).toMatch(/DONKI.*10 de mayo de 2024.*Tierra/);
    expect(traducir("en", marte!.fuente!)).toMatch(/RAD.*May 20, 2024.*Gale/);
    expect(marte!.urlFuente).toContain("instrument_id=MSL-RAD-Surface");
  });

  it("la primera alerta explica qué es la radiación en ambos idiomas", () => {
    const alarma = cargarIntro().tomas.find(toma => toma.efecto === "alerta")!;
    expect(alarma.explicacion).toBe("juego.radiacion.explicacion");
    for (const idioma of IDIOMAS)
      expect(traducir(idioma, alarma.explicacion!)).toMatch(/energía|energy/);
  });

  it("una escena mal escrita se rechaza", () => {
    const mala = structuredClone(c1) as { capitulo: number; mision: string; escenas: { respuestas: { hace: unknown }[] }[] };
    mala.escenas[0]!.respuestas[0]!.hace = { tipo: "dilema", opcion: "no-existe" };
    expect(() => validarCapitulo(mala)).toThrow(/opción desconocida/);
  });
});
