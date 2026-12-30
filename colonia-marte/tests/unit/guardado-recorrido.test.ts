import { describe, expect, it } from "vitest";
import { cargarColonia } from "../../src/game/guardado-colonia";
import { borrar } from "../../src/game/guardado";
import { cargarRecorrido, CLAVE_RECORRIDO, guardarRecorrido, type Recorrido } from "../../src/game/guardado-recorrido";
import { Esclusa } from "../../src/scenes/colonia/entrada/esclusa";
import { PRESION } from "../../src/scenes/colonia/entrada/medidas";
import { Polvo } from "../../src/scenes/colonia/entrada/polvo";

const almacen = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
const DE = { escena: "c2-modulo2", sitio: "llanura-central" }, ella = { x: 3.2, z: -4.1, rumbo: 1.3 };
const campo: Recorrido = { tramo: "campo", ella, campo: { luz: true, vuelve: false, enlazada: false, paneles: [{ abre: 1, az: -1.31, polvo: .2 }, { abre: .4, az: 2.9, polvo: .7 }], antena: { az: 1.1, el: .3 } } };
const entrada = { presion: 40, afuera: false, adentro: false, conCasco: true, limpio: .9, dentro: false, sale: false };

describe("the walk is taken up where it was left", () => {
  it("gives back the field, and leaves it in the colony that later chapters read", () => {
    const a = almacen(); guardarRecorrido(a, DE, campo); const r = cargarRecorrido(a, DE)!;
    expect(r.ella).toEqual(ella); expect(r.campo!.luz).toBe(true); expect(r.campo!.antena.el).toBeCloseTo(.3, 9); expect(Math.cos(r.campo!.antena.az - 1.1)).toBeCloseTo(1, 9);
    r.campo!.paneles.forEach((p, i) => { const q = campo.campo!.paneles[i]!; expect(p.abre).toBe(q.abre); expect(p.polvo).toBeCloseTo(q.polvo, 9); expect(Math.cos(p.az - q.az)).toBeCloseTo(1, 9); });
    expect(cargarColonia(a).paneles[1]!.desplegado).toBe(.4); expect(cargarColonia(a).casa.inflada).toBe(1);
  });
  it("keeps the panels while she is in the airlock, once they are all open", () => {
    const a = almacen(); guardarRecorrido(a, DE, campo); guardarRecorrido(a, DE, { tramo: "esclusa", ella, entrada }); expect(cargarRecorrido(a, DE)!.paneles).toBeUndefined();
    campo.campo!.paneles.forEach((p) => { p.abre = 1; }); guardarRecorrido(a, DE, campo); guardarRecorrido(a, DE, { tramo: "esclusa", ella, entrada }); const r = cargarRecorrido(a, DE)!; expect(r.paneles).toHaveLength(2); expect(r.entrada).toEqual(entrada);
  });
  it("reads as nothing saved when the story is elsewhere, or it is broken", () => {
    const a = almacen(); guardarRecorrido(a, DE, { tramo: "esclusa", ella, entrada }); expect(cargarRecorrido(a, { ...DE, escena: "c2-aviso" })).toBeNull(); expect(cargarRecorrido(a, { ...DE, sitio: "pie-de-la-pared-sur" })).toBeNull();
    for (const cambia of [{ presion: "x" }, { limpio: 3 }, { conCasco: 1 }, { afuera: true, adentro: true }]) { a.setItem(CLAVE_RECORRIDO, JSON.stringify({ v: 1, ...DE, tramo: "esclusa", ella, entrada: { ...entrada, ...cambia } })); expect(cargarRecorrido(a, DE)).toBeNull(); }
    for (const t of ["", "{", "[]", "null", '{"v":9}', JSON.stringify({ v: 1, ...DE, tramo: "refugio", ella, refugio: { puerta: true, bajo: true, pasada: false } }), JSON.stringify({ v: 1, ...DE, tramo: "llega", ella: { x: null, z: 0, rumbo: 0 }, entrada })]) { a.setItem(CLAVE_RECORRIDO, t); expect(cargarRecorrido(a, DE)).toBeNull(); }
  });
  it("goes with the rest when the progress is cleared", () => { const a = almacen(); guardarRecorrido(a, DE, campo); borrar(a); expect(a.getItem(CLAVE_RECORRIDO)).toBeNull(); });
  it("leaves the airlock with the air that goes with its leaves", () => {
    const e = new Esclusa(); e.dejar(40, false, true); expect(e.presion).toBe(PRESION.casa); expect(e.puertas.adentro.abre).toBe(1); expect(e.puertas.afuera.seguros).toBe(1);
    e.dejar(40, true, false); expect(e.presion).toBe(PRESION.marte); e.dejar(40, false, false); expect(e.presion).toBe(40); e.paso(1); expect(e.presion).toBe(40);
    const p = new Polvo(), total = p.resumen().total; p.dejar(.9); expect(p.limpio()).toBeCloseTo(.9, 9); expect(p.resumen().total).toBeCloseTo(total, 9);
  });
});
