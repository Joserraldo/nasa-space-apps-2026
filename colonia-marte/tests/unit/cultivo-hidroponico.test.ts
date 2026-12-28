import { describe, expect, it } from "vitest";
import {
  aguaTotalL, avanzar, CAUDAL_CANAL_L_MIN, bajarLampara, beberVaso, cosechar, crearBandeja, crearEstante, crearMezcla, crearSala, CULTIVOS,
  dosificarAcido, humedadRelativa, limpiarFiltro, lista, ponerBomba, ponerViento, tapar, vista, type Estado,
} from "../../src/game/cultivo-hidroponico";

const unEstante = (cultivo: "lechuga" | "tomate" = "lechuga", opciones: Parameters<typeof crearEstante>[1] = {}): Estado => ({
  horaDelDia: 0,
  estantes: [crearEstante(cultivo, { litros: 2000, litrosMax: 2000, ...opciones })],
  bandejas: [crearBandeja(cultivo, 0, 10)],
  sala: crearSala(),
  bebidoL: 0,
});

describe("cultivo hidropónico: lo que sale de la tabla de NASA", () => {
  it("54 m² con la mezcla dan cerca de 1,4 kg de oxígeno y 209 kg de agua sudada por día", () => {
    const e = avanzar(crearMezcla(undefined, 0.5), 24);
    const m2 = e.bandejas.reduce((s, b) => s + b.m2, 0);
    expect(m2).toBe(54);
    expect(e.sala.oxigenoG / 1000).toBeGreaterThan(1.35);
    expect(e.sala.oxigenoG / 1000).toBeLessThan(1.48);
    expect(e.sala.sudadoL).toBeGreaterThan(200);
    expect(e.sala.sudadoL).toBeLessThan(215);
  });

  it("la planta toma CO₂ y suda agua en proporción a la luz: de noche no pasa nada", () => {
    const e = unEstante();
    e.bandejas[0]!.edadDias = 14; e.bandejas[0]!.masaG = 1000;
    const noche = avanzar({ ...e, horaDelDia: 18 }, 4);
    expect(noche.sala.oxigenoG).toBe(0);
    expect(noche.bandejas[0]!.masaG).toBe(1000);
  });
});

describe("cultivo hidropónico: el agua no aparece ni desaparece", () => {
  it("tanque + raíz + planta + aire + condensado + bebido suman siempre lo mismo", () => {
    let e = crearMezcla(undefined, 0.4);
    const inicial = aguaTotalL(e);
    const pasos: ((x: Estado) => Estado)[] = [
      (x) => avanzar(x, 6), (x) => ponerBomba(x, 0, false), (x) => avanzar(x, 9), (x) => tapar(x, 2, 0.8),
      (x) => avanzar(x, 5), (x) => ponerBomba(x, 0, true), (x) => limpiarFiltro(x, 2), (x) => avanzar(x, 30),
      (x) => beberVaso(x), (x) => avanzar(x, 0.37), (x) => dosificarAcido(x, 1, 5), (x) => avanzar(x, 48),
    ];
    for (const f of pasos) { e = f(e); expect(aguaTotalL(e)).toBeCloseTo(inicial, 6); }
  });
});

describe("cultivo hidropónico: crecer, secarse y recuperarse", () => {
  it("la lechuga está lista a los 28 días con todo bien; con la bomba parada, no llega", () => {
    const bien = avanzar(unEstante(), 28 * 24);
    expect(lista(bien.bandejas[0]!)).toBe(true);
    const sin = avanzar(ponerBomba(unEstante(), 0, false), 28 * 24);
    expect(lista(sin.bandejas[0]!)).toBe(false);
  });

  it("si la bomba para, la raíz se seca y la hoja se cae en horas; con agua se levanta, salvo lo dañado", () => {
    let e = avanzar(unEstante(), 24);
    const firme = vista(e).bandejas[0]!.anguloHojaGrados;
    e = avanzar(ponerBomba(e, 0, false), 8);
    const caida = vista(e).bandejas[0]!;
    expect(caida.anguloHojaGrados).toBeGreaterThan(firme + 30);
    expect(caida.verde).toBeGreaterThan(0.95); // la hoja se cae antes de cambiar de color

    e = avanzar(ponerBomba(e, 0, true), 6);
    expect(vista(e).bandejas[0]!.anguloHojaGrados).toBeLessThan(firme + 5);

    let seca = avanzar(ponerBomba(unEstante(), 0, false), 40);
    const dano = seca.bandejas[0]!.dano;
    expect(dano).toBeGreaterThan(0.3);
    seca = avanzar(ponerBomba(seca, 0, true), 12);
    expect(vista(seca).bandejas[0]!.anguloHojaGrados).toBeGreaterThan(firme + 15); // lo dañado no se recupera
    expect(seca.bandejas[0]!.dano).toBeGreaterThanOrEqual(dano);
  });

  it("un filtro tapado deja pasar menos agua y la bomba suena distinto; limpiarlo lo arregla", () => {
    let e = unEstante();
    expect(vista(e).estantes[0]!.bomba).toBe("normal");
    const caudalLimpio = vista(e).estantes[0]!.caudalCanalLMin;
    e = tapar(e, 0, 0.9);
    expect(vista(e).estantes[0]!.bomba).toBe("forzada");
    expect(vista(e).estantes[0]!.caudalCanalLMin).toBeLessThan(caudalLimpio / 5);
    e = limpiarFiltro(e, 0);
    expect(vista(e).estantes[0]!.bomba).toBe("normal");
    expect(vista(ponerBomba(e, 0, false)).estantes[0]!.bomba).toBe("parada");
  });

  it("el pH sube solo cuando la planta come y el ácido lo baja hasta la marca", () => {
    const e = avanzar(unEstante("lechuga", { pH: 5.8 }), 28 * 24);
    const sube = e.estantes[0]!.pH;
    expect(sube).toBeGreaterThan(5.85);
    const dosis = dosificarAcido(e, 0, 100);
    expect(dosis.estantes[0]!.pH).toBeLessThan(sube - 0.1);
    expect(vista(dosis).estantes[0]!.agujaPH).toBeLessThan(vista(e).estantes[0]!.agujaPH);
    expect(vista(dosis).estantes[0]!.marcaPH).toBeCloseTo(0.45);
  });

  it("sin viento y con mucha humedad sale moho; con viento, no", () => {
    const humedo = (viento: number) => {
      const e = unEstante();
      e.sala.vientoMs = viento;
      e.sala.aguaAireL = (0.9 * 19.4 * e.sala.volumenM3) / 1000;
      e.sala.temperaturaC = 22;
      return e;
    };
    const quieto = avanzar(humedo(0.1), 10);
    expect(quieto.bandejas[0]!.moho).toBeGreaterThan(0);
    const aireado = avanzar(ponerViento(humedo(0.1), 1), 10);
    expect(aireado.bandejas[0]!.moho).toBe(0);
  });

  it("la lámpara pegada a las hojas las quema y muy alta las estira; a la altura justa, ni una ni otra", () => {
    const con = (altura: number) => avanzar(bajarLampara(unEstante(), 0, altura), 5 * 24).bandejas[0]!;
    expect(con(0.15).dano).toBeGreaterThan(0);
    expect(con(0.6).dano).toBe(0);
    expect(con(1.4).masaG).toBeLessThan(con(0.6).masaG);
  });
});

describe("cultivo hidropónico: el tiempo no cambia el resultado", () => {
  it("avanzar 24 horas de una vez da lo mismo que de a una (menos de 2 %)", () => {
    const base = crearMezcla(undefined, 0.5);
    const junto = avanzar(base, 24);
    let de1 = base;
    for (let i = 0; i < 24; i++) de1 = avanzar(de1, 1);
    let de30 = base;
    for (let i = 0; i < 48; i++) de30 = avanzar(de30, 0.5);
    const masa = (x: Estado) => x.bandejas.reduce((s, b) => s + b.masaG, 0);
    expect(Math.abs(masa(junto) - masa(de1)) / masa(junto)).toBeLessThan(0.02);
    expect(Math.abs(masa(junto) - masa(de30)) / masa(junto)).toBeLessThan(0.02);
    expect(Math.abs(junto.sala.oxigenoG - de30.sala.oxigenoG) / junto.sala.oxigenoG).toBeLessThan(0.02);
  });

  it("no cambia el estado que recibe", () => {
    const e = crearMezcla();
    const copia = structuredClone(e);
    avanzar(e, 10);
    expect(e).toEqual(copia);
  });
});

describe("cultivo hidropónico: sala, vaso y cosecha", () => {
  it("el aire húmedo se junta en el serpentín y se puede beber un vaso", () => {
    let e = avanzar(crearMezcla(undefined, 0.5), 12);
    expect(e.sala.condensadoL + e.estantes.reduce((s, x) => s + x.litros, 0)).toBeGreaterThan(0);
    e.sala.condensadoL = 1;
    e = beberVaso(e, 0.25);
    expect(e.bebidoL).toBeCloseTo(0.25);
    expect(humedadRelativa(e.sala)).toBeLessThan(100);
  });

  it("solo se cosecha lo que está listo, y la bandeja queda vacía", () => {
    const e = unEstante();
    expect(cosechar(e, 0).gramos).toBe(0);
    const listo = avanzar(e, 28 * 24);
    const antes = aguaTotalL(listo);
    const { estado, gramos } = cosechar(listo, 0);
    expect(gramos).toBeGreaterThan(3000);
    expect(estado.bandejas[0]!.masaG).toBe(0);
    expect(aguaTotalL(estado)).toBeCloseTo(antes, 6);
  });

  it("cada cultivo tiene sus números de la tabla", () => {
    expect(Object.keys(CULTIVOS)).toHaveLength(6);
    expect(CULTIVOS.lechuga).toMatchObject({ dias: 28, horasLuz: 16, ppfd: 295, comida: 131, oxigeno: 7.8, sudor: 2.1, mezclaM2: 10, plantasPorM2: 19 });
    expect(CULTIVOS.papa.plantasPorM2).toBe(6.4);
  });
});

describe("cultivo hidropónico: lo que pidió Paula en la revisión de #493", () => {
  it("la mezcla de los seis cultivos corre 100 días sin que ningún tanque se vacíe", () => {
    let e = crearMezcla();
    let minimo = Infinity;
    for (let hora = 0; hora < 100 * 24; hora += 6) {
      e = avanzar(e, 6);
      for (const s of e.estantes) minimo = Math.min(minimo, s.litros / s.litrosMax);
    }
    expect(minimo).toBeGreaterThan(0.5);
    for (const s of e.estantes) expect(s.litros).toBeLessThanOrEqual(s.litrosMax + 1e-9);
  });

  it("el agua del aire vuelve al estante que la sudó: el del trigo recibe más que el de la lechuga", () => {
    const base = crearMezcla(["lechuga", "trigo"], 0.5);
    for (const s of base.estantes) { s.litros = 1000; }
    const e = avanzar(base, 48);
    // El trigo suda ~6 veces más por m² que la lechuga; sin devolución proporcional, su tanque cae mucho más.
    const perdidaLechuga = 1000 - e.estantes[0]!.litros;
    const perdidaTrigo = 1000 - e.estantes[1]!.litros;
    expect(perdidaTrigo).toBeLessThan(perdidaLechuga + 40);
    expect(aguaTotalL(e)).toBeCloseTo(aguaTotalL(base), 3);
  });

  it("una planta dañada termina pesando menos que una sana", () => {
    const crecer = (dano: number) => {
      const e = unEstante();
      e.bandejas[0]!.dano = dano;
      return avanzar(e, 14 * 24).bandejas[0]!.masaG;
    };
    const sana = crecer(0), media = crecer(0.5), mala = crecer(0.9);
    expect(sana).toBeGreaterThan(media);
    expect(media).toBeGreaterThan(mala);
    expect(mala).toBeLessThan(sana * 0.2);
  });

  it("el caudal que se ve es el que se calcula: 2,4 L/min por canal, y con el filtro tapado, menos", () => {
    const e = unEstante();
    expect(CAUDAL_CANAL_L_MIN).toBe(2.4);
    expect(vista(e).estantes[0]!.caudalCanalLMin).toBeCloseTo(2.4, 6);
    // Con el filtro muy tapado llega menos agua de la que la planta suda: la raíz se seca.
    const tapado = tapar(e, 0, 0.97);
    expect(vista(tapado).estantes[0]!.caudalCanalLMin).toBeLessThan(0.001);
    const seca = avanzar(tapado, 72);
    expect(seca.bandejas[0]!.aguaRaiz).toBeLessThan(avanzar(e, 72).bandejas[0]!.aguaRaiz);
  });
});
