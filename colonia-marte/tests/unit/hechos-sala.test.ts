import { describe, expect, it } from "vitest";
import { continuar, decidirEnIntro, empezarCapitulo, escenaActual, nuevoJuego, responder, type Juego } from "../../src/game/flujo";
import { cargar, CLAVE_PARTIDA, guardar } from "../../src/game/guardado";
import { avisar, esperando, riesgoDe, type HechoSala } from "../../src/game/hechos-sala";
import { DEFAULT_SETTINGS } from "../../src/ui/state/settings";

function tocando(juego: Juego, elecciones: Record<string, string> = {}): Juego {
  for (let i = 0; juego.fase === "escena" && i < 40; i++) {
    const escena = escenaActual(juego);
    juego = responder(juego, elecciones[escena.id] ?? escena.respuestas[0]!.id).juego;
  }
  return juego;
}
const c2 = (semilla?: string): Juego =>
  continuar(tocando(empezarCapitulo(decidirEnIntro(nuevoJuego(DEFAULT_SETTINGS, semilla), "refugio"))), DEFAULT_SETTINGS);
const c3 = (): Juego => continuar(tocando(empezarCapitulo(c2())), DEFAULT_SETTINGS);

const todos = (juego: Juego, hechos: HechoSala[]): Juego => hechos.reduce((j, h) => avisar(j, h).juego, juego);

const C2: HechoSala[] = [
  { tipo: "sitio-elegido", sitio: "llanura-central" },
  { tipo: "panel-abierto" },
  { tipo: "invernadero-armado" },
  { tipo: "iris-reparada" },
  { tipo: "refugio-cerrado" },
  { tipo: "informe-enviado" },
  { tipo: "respuesta-leida" },
];
const C3: HechoSala[] = [
  { tipo: "agua-conectada" },
  { tipo: "semillas-sembradas" },
  { tipo: "plantas-regadas" },
  { tipo: "luz-encendida", intensidad: "intensa" },
  { tipo: "cosecha-recogida" },
  { tipo: "cosecha-guardada" },
];
const DE_TOQUES_C2 = {
  "c2-sitio": "llanura", "c2-modulo1": "panel_solar", "c2-modulo2": "invernadero",
  "c2-iris": "reparar", "c2-dilema": "refugio_y_apagar_invernadero", "c2-tarea": "puerta",
};

function mezclar<T>(lista: T[], semilla: number): T[] {
  const l = [...lista];
  let x = semilla;
  for (let i = l.length - 1; i > 0; i--) {
    x = (x * 1103515245 + 12345) % 2147483648;
    const j = Math.floor((x / 2147483648) * (i + 1));
    [l[i], l[j]] = [l[j]!, l[i]!];
  }
  return l;
}

describe("capítulo 2 jugado solo con avisos", () => {
  it("se gana, con las mismas consecuencias que tocando las tarjetas", () => {
    const conAvisos = todos(c2(), C2);
    const conToques = tocando(empezarCapitulo(c2()), DE_TOQUES_C2);
    expect(conAvisos.fase).toBe("resultado");
    expect(conAvisos.partida.resultado).toBe("exito");
    expect(conAvisos.partida.recursos).toEqual(conToques.partida.recursos);
    expect(conAvisos.colonia).toEqual(conToques.colonia);
  });

  it("llega al mismo final en cualquier orden", () => {
    for (let semilla = 1; semilla <= 60; semilla++) {
      const orden = mezclar(C2, semilla);
      const fin = todos(c2(), orden);
      const nombres = orden.map((h) => h.tipo).join(", ");
      // Lo que salió demasiado pronto se guarda; a lo sumo hay que volver a enviar el informe o leer la respuesta.
      const despues = todos(fin, [{ tipo: "informe-enviado" }, { tipo: "respuesta-leida" }]);
      expect(despues.partida.resultado, nombres).toBe("exito");
      expect(despues.colonia?.modulos, nombres).toEqual(["panel_solar", "invernadero"]);
      expect(despues.colonia?.tormenta, nombres).toBe("refugio_y_apagar_invernadero");
    }
  });

  it("se puede perder", () => {
    // Iris sin revisar, el escudo caro y el informe que nunca sale a tiempo.
    let fin = todos(c2(), [
      { tipo: "sitio-elegido", sitio: "pie-de-la-pared-sur" },
      { tipo: "antena-apuntada" }, { tipo: "panel-abierto" }, { tipo: "antena-apuntada" },
      { tipo: "iris-reparada" }, { tipo: "escudo-reforzado" },
    ]);
    for (let i = 0; i < 40 && fin.fase === "escena"; i++) fin = avisar(fin, { tipo: "informe-enviado" }).juego;
    for (let i = 0; i < 40 && fin.fase === "escena"; i++) fin = avisar(fin, { tipo: "respuesta-leida" }).juego;
    expect(fin.fase).toBe("resultado");
    expect(fin.partida.resultado).toBe("fallo");
  });

  it("guarda lo que llega antes de tiempo y lo aplica cuando la historia llega ahí", () => {
    const pronto = avisar(c2(), { tipo: "iris-reparada" });
    expect(pronto.estado).toBe("guardado");
    expect(pronto.juego.colonia?.decisionIris ?? null).toBeNull();
    const fin = todos(pronto.juego, [{ tipo: "sitio-elegido", sitio: "llanura-central" }, { tipo: "panel-abierto" }, { tipo: "invernadero-armado" }]);
    expect(fin.colonia?.decisionIris).toBe("reparar");
    expect(escenaActual(fin).id).toBe("c2-dilema");
    expect(fin.hechos ?? []).toEqual([]);
  });

  it("devuelve lo que la tripulación iba diciendo en las escenas que pasó", () => {
    const antes = todos(c2(), C2.slice(0, 3));
    const paso = avisar(antes, { tipo: "iris-reparada" });
    expect(paso.estado).toBe("aplicado");
    expect(paso.dichas.map((e) => e.id)).toEqual(["c2-aviso", "c2-nia", "c2-tess"]);
    expect(paso.sonidos.length).toBeGreaterThan(0);
  });

  it("dice qué está esperando la historia", () => {
    expect(esperando(c2())).toEqual(["sitio-elegido"]);
    expect(esperando(todos(c2(), C2.slice(0, 3)))).toEqual(["iris-revisada", "iris-reparada"]);
  });
});

describe("capítulo 3 jugado solo con avisos", () => {
  it("se gana", () => {
    const fin = todos(c3(), C3);
    expect(fin.partida.resultado).toBe("exito");
    expect(fin.colonia?.cultivo?.cosechas).toBe(1);
  });

  it("se gana en cualquier orden", () => {
    for (let semilla = 1; semilla <= 60; semilla++) {
      const orden = mezclar(C3, semilla);
      expect(todos(c3(), orden).partida.resultado, orden.map((h) => h.tipo).join(", ")).toBe("exito");
    }
  });

  it("con poca luz pide cuidar las plantas antes de cosechar", () => {
    const fin = todos(c3(), [
      ...C3.slice(0, 3), { tipo: "luz-encendida", intensidad: "suave" },
      { tipo: "plantas-cuidadas" }, { tipo: "cosecha-recogida" }, { tipo: "cosecha-guardada" },
    ]);
    expect(fin.partida.resultado).toBe("exito");
  });

  it("se pierde si gasta el agua, y lo puede saber antes", () => {
    let juego = todos(c3(), C3.slice(0, 4));
    const regar: HechoSala = { tipo: "plantas-regadas" };
    let avisado = false;
    for (let i = 0; i < 20 && juego.fase === "escena"; i++) {
      avisado ||= riesgoDe(juego, regar) === "soporte_vital";
      juego = avisar(juego, regar).juego;
    }
    expect(avisado).toBe(true);
    expect(juego.partida.resultado).toBe("fallo");
  });
});

describe("guardado a mitad de camino", () => {
  const almacen = () => {
    const datos = new Map<string, string>();
    return {
      datos,
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => void datos.set(k, v),
    };
  };

  it("vuelve igual después de cada aviso, también con avisos pendientes", () => {
    for (const [inicio, hechos] of [[c2, [...C2.slice(3, 5), ...C2]], [c3, [C3[2]!, ...C3]]] as const) {
      let juego = inicio();
      for (const hecho of hechos) {
        juego = avisar(juego, hecho).juego;
        const a = almacen();
        guardar(a, juego);
        const vuelto = cargar(a)!;
        // Al cargar, un C2 sin colonia la recibe vacía (guardado.ts): todo lo demás vuelve idéntico.
        expect(vuelto, hecho.tipo).toEqual({ ...juego, colonia: juego.colonia ?? vuelto.colonia });
        juego = vuelto;
      }
    }
  });

  it("descarta avisos pendientes que no entiende", () => {
    const a = almacen();
    guardar(a, avisar(c2(), { tipo: "iris-reparada" }).juego);
    const roto = JSON.parse(a.datos.get(CLAVE_PARTIDA)!);
    roto.hechos = [null, 3, { tipo: "volar" }, { tipo: "luz-encendida", intensidad: "morada" }, { tipo: "panel-abierto" }];
    a.datos.set(CLAVE_PARTIDA, JSON.stringify(roto));
    expect(cargar(a)?.hechos).toEqual([{ tipo: "panel-abierto" }]);
  });
});
