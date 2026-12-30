/**
 * El sonido del invernadero: la bomba de cada estante, el agua que corre por los canales, el goteo del serpentín y el
 * ventilador. Todo son grabaciones de ElevenLabs (`public/audio/efectos/invernadero/`). Recibe lo mismo que dibuja la
 * escena (`vista(estado)` de `src/game/cultivo-hidroponico.ts`), así lo que se oye es lo que se calcula: si el filtro se tapa, la vista dice `bomba: "forzada"` y el caudal baja, y la
 * bomba suena distinto (otra grabación, con esfuerzo) mientras el agua se oye más flojita.
 *
 * De dónde sale cada número:
 *  [F5] NASA, NASA's Contributions to Vertical Farming (2020): el aire corre entre 0,3 y 1,5 m/s; la bandeja usa 2,4 L/min por canal.
 *  [D]  decisión de diseño; se puede discutir.
 */
import type { ManijaDeLazo, Muestras } from "./muestras";

/** Caudal de un canal con la bomba y el filtro limpios, L/min (el mismo que usa `cultivo-hidroponico.ts`). */
export const CAUDAL_NORMAL_L_MIN = 2.4;
/** Viento máximo del invernadero, m/s [F5]. */
export const VIENTO_MAXIMO_MS = 1.5;

/** Lo que el sonido necesita de `vista(estado)`: sirve pasarla entera. */
export interface VistaSonora {
  estantes: readonly { bomba: "parada" | "normal" | "forzada"; caudalCanalLMin: number }[];
  sala: { vientoMs: number; humedad?: number };
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export interface MezclaInvernadero {
  /** `volumen` de las bombas encendidas y `forzada`, la fracción de ellas con el filtro tapado (0 a 1): mezcla las dos grabaciones. */
  bomba: { volumen: number; forzada: number };
  agua: { volumen: number; corteHz: number };
  ventilador: { volumen: number; corteHz: number };
  /** Gotas por segundo del serpentín: más con el aire húmedo [D]. */
  goteoPorSegundo: number;
}

/** Qué suena según la vista del invernadero. Es una cuenta: no usa el audio, se puede probar sola. */
export function mezclaDeInvernadero(v: VistaSonora): MezclaInvernadero {
  const encendidas = v.estantes.filter((e) => e.bomba !== "parada");
  const forzadas = encendidas.filter((e) => e.bomba === "forzada").length;
  const n = encendidas.length;
  const fraccionForzada = n ? forzadas / n : 0;
  const caudal = encendidas.reduce((s, e) => s + e.caudalCanalLMin, 0);
  const referencia = Math.max(1, v.estantes.length) * CAUDAL_NORMAL_L_MIN;
  const viento = clamp(v.sala.vientoMs / VIENTO_MAXIMO_MS);
  const humedad = v.sala.humedad ?? 55;
  return {
    bomba: { volumen: n ? 0.045 * Math.sqrt(n) * (1 + 0.5 * fraccionForzada) : 0, forzada: fraccionForzada },
    agua: { volumen: 0.2 * Math.sqrt(clamp(caudal / referencia)), corteHz: 1500 + 1700 * clamp(caudal / referencia) },
    ventilador: { volumen: 0.13 * viento ** 1.2, corteHz: 450 + 750 * viento },
    goteoPorSegundo: 2.2 * clamp((humedad - 45) / 40),
  };
}

/** Las grabaciones del invernadero (public/audio/efectos/invernadero). */
export const MUESTRAS_INVERNADERO = {
  bomba: "efectos/invernadero/bomba-lazo.m4a",
  bombaTapada: "efectos/invernadero/bomba-filtro-tapado-lazo.m4a",
  agua: "efectos/invernadero/agua-canal-lazo.m4a",
  ventilador: "efectos/invernadero/ventilador-lazo.m4a",
  gota: "efectos/invernadero/gota.m4a",
} as const;

/** Todo lo que hay que cargar para el invernadero: se le pasa a `crearMuestras`. */
export const ARCHIVOS_INVERNADERO: readonly string[] = Object.values(MUESTRAS_INVERNADERO);

export interface SonidoInvernadero {
  /** Se llama cuando cambia lo que se ve: bomba, filtro, viento. */
  actualizar(v: VistaSonora): void;
  /** Se llama en cada cuadro con los segundos que pasaron: programa las gotas. */
  avanzar(segundos: number): void;
  parar(): void;
}

type Lazo = "bomba" | "bombaTapada" | "agua" | "ventilador";

/** Las grabaciones salen de `muestras` (`crearMuestras(ctx, destino, ARCHIVOS_INVERNADERO)`). */
export function crearSonidoInvernadero(muestras: Muestras): SonidoInvernadero {
  // Lazos: se piden la primera vez que ya están cargados; hasta entonces ese grupo no suena y se reintenta.
  const lazos: Partial<Record<Lazo, ManijaDeLazo>> = {};
  const lazoDe = (clave: Lazo): ManijaDeLazo | null => {
    if (!lazos[clave]) { const l = muestras.lazo(MUESTRAS_INVERNADERO[clave], { volumen: 0 }); if (l) lazos[clave] = l; }
    return lazos[clave] ?? null;
  };
  let ritmoGotas = 0, acumulado = 0, nGota = 0, parado = false;

  return {
    actualizar(v) {
      if (parado) return;
      const m = mezclaDeInvernadero(v);
      // Bomba: con filtro limpio suena una grabación y con el filtro tapado otra; se mezclan según cuántos están tapados.
      lazoDe("bomba")?.ajustar(3 * m.bomba.volumen * (1 - m.bomba.forzada));
      lazoDe("bombaTapada")?.ajustar(3 * m.bomba.volumen * m.bomba.forzada);
      lazoDe("agua")?.ajustar(2 * m.agua.volumen, m.agua.corteHz);
      lazoDe("ventilador")?.ajustar(2.5 * m.ventilador.volumen, m.ventilador.corteHz);
      ritmoGotas = m.goteoPorSegundo;
    },
    avanzar(segundos) {
      if (parado || segundos <= 0 || ritmoGotas <= 0) return;
      acumulado += segundos * ritmoGotas;
      let programadas = 0;
      while (acumulado >= 1 && programadas < 6) {
        acumulado -= 1; programadas++;
        // Las gotas caen espaciadas dentro del tramo, sin ritmo fijo, cada una con otro volumen y tono [D].
        muestras.una(MUESTRAS_INVERNADERO.gota, {
          volumen: 0.25 + (nGota % 3) * 0.08, ritmo: 0.9 + (nGota % 5) * 0.05,
          retrasoS: ((nGota * 0.37) % 1) * Math.min(segundos, 0.5),
        });
        nGota++;
      }
      if (acumulado > 6) acumulado = 0;
    },
    parar() {
      if (parado) return;
      parado = true;
      for (const l of Object.values(lazos)) l?.parar();
    },
  };
}
