/**
 * El sonido de la entrada de la colonia (esclusa y taller). Todo son grabaciones de ElevenLabs
 * (`public/audio/efectos/entrada/`). Lo conecta quien tenga la escena (`crearEntrada(..., ocurre)` de
 * `src/scenes/colonia/entrada/escena.ts`, #497); aquí no hay Three.js.
 *
 * La idea física: el sonido viaja por el aire. En Marte la atmósfera tiene cerca de 1/100 de la presión de la casa
 * (0,65 kPa contra 65 kPa en las medidas de la escena), así que un golpe o un silbido casi no se oyen: la presión
 * de una onda de sonido es proporcional a la densidad del aire que la lleva. A medida que el aire entra en la
 * esclusa, todo pasa de apagado a claro. Los agudos se pierden primero (JPL, 2022, sonido en Marte: las notas agudas
 * casi no se oyen), así que el filtro también se abre con la presión.
 * Lo que viaja por el metal (el golpe de una puerta en el piso o el volante en la mano) no depende del aire: queda un
 * resto, `PISO_ESTRUCTURAL`.
 *
 * De dónde sale cada número:
 *  [C] cálculo a partir de la física del sonido: amplitud proporcional a la presión del aire.
 *  [D] decisión de diseño; se puede discutir.
 */
import type { Muestras, ManijaDeLazo } from "./muestras";

/** kPa, las mismas medidas de la escena de la entrada (`PRESION` en medidas.ts, #497). */
export const PRESION_MARTE_KPA = 0.65;
export const PRESION_CASA_KPA = 65;
/** Lo que se sigue oyendo por el metal aun sin aire, de 0 a 1 [D]. */
export const PISO_ESTRUCTURAL = 0.05;

export type Cual = "afuera" | "adentro";
export type SucesoEntrada =
  | "silba" | "calla" | "iguala" | "cede" | "tope" | "suelta" | "traba" | "abre" | "cierra"
  | "toma" | "deja" | "cepilla" | "aspira" | "quitaCasco" | "poneCasco" | "paso" | "entra";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export interface PerfilDePresion {
  /** Cuánto se oye lo que viaja por el aire: de ~1 % en Marte a 1 con la presión de la casa [C]. */
  volumen: number;
  /** Cuánto se oye lo que viaja por el metal: nunca baja de `PISO_ESTRUCTURAL` [D]. */
  estructural: number;
  /** Hasta dónde llegan los agudos, Hz: de 1,2 kHz sin aire a 8 kHz con aire [D]. */
  corteHz: number;
}

/** Qué se oye con esa presión (kPa). La presión de la escena puede pasar de 65 (el tope es 80): se corta en 65. */
export function perfilDePresion(presionKPa: number): PerfilDePresion {
  const k = clamp(presionKPa / PRESION_CASA_KPA);
  return { volumen: k, estructural: PISO_ESTRUCTURAL + (1 - PISO_ESTRUCTURAL) * k, corteHz: 800 + 7200 * Math.sqrt(k) };
}

/** Las grabaciones de la entrada (public/audio/efectos/entrada). */
export const MUESTRAS_ENTRADA = {
  cierra: "efectos/entrada/puerta-cierra.m4a",
  suelta: "efectos/entrada/seguros-suelta.m4a",
  iguala: "efectos/entrada/iguala-presion.m4a",
  quitaCasco: "efectos/entrada/quita-casco.m4a",
  silbido: "efectos/entrada/silbido-valvula-lazo.m4a",
  cede: "efectos/entrada/cede.m4a",
  tope: "efectos/entrada/tope.m4a",
  traba: "efectos/entrada/traba.m4a",
  abre: "efectos/entrada/abre.m4a",
  toma: "efectos/entrada/toma.m4a",
  deja: "efectos/entrada/deja.m4a",
  cepilla: "efectos/entrada/cepilla.m4a",
  aspira: "efectos/entrada/aspira.m4a",
  poneCasco: "efectos/entrada/pone-casco.m4a",
  entra: "efectos/entrada/entra.m4a",
  /** Pasos en el piso de metal de la esclusa (los mismos de la nave). */
  pasos: [1, 2, 3, 4].map((n) => `efectos/pasos/metal-${n}.m4a`),
} as const;

/** Todo lo que hay que cargar para la entrada: se le pasa a `crearMuestras`. */
export const ARCHIVOS_ENTRADA: readonly string[] = [...Object.values(MUESTRAS_ENTRADA).flat()];

interface Grabacion {
  archivo: string | readonly string[];
  /** Si lo que oímos viaja por el aire (depende de la presión) o por el metal (queda un resto sin aire). */
  por: "aire" | "metal";
  volumen: number;
  /** Las puertas de afuera son más grandes: suenan un poco más lentas y graves [D]. */
  pesada?: boolean;
}

/** Qué grabación suena en cada aviso (todos menos `silba` y `calla`, que son un silbido continuo). */
const GRABACION_DE: Record<Exclude<SucesoEntrada, "silba" | "calla">, Grabacion> = {
  // La puerta llega al tope del giro o del seguro: golpe seco.
  tope: { archivo: MUESTRAS_ENTRADA.tope, por: "metal", volumen: 0.9, pesada: true },
  // Los seguros se sueltan con un clac metálico y se traban con uno más grave.
  suelta: { archivo: MUESTRAS_ENTRADA.suelta, por: "metal", volumen: 0.6 },
  traba: { archivo: MUESTRAS_ENTRADA.traba, por: "metal", volumen: 0.7 },
  // La puerta cede de su junta: un chasquido y un poco de aire.
  cede: { archivo: MUESTRAS_ENTRADA.cede, por: "metal", volumen: 0.5 },
  abre: { archivo: MUESTRAS_ENTRADA.abre, por: "metal", volumen: 0.7, pesada: true },
  cierra: { archivo: MUESTRAS_ENTRADA.cierra, por: "metal", volumen: 0.8, pesada: true },
  // La presión de los dos lados se iguala: un suspiro de aire.
  iguala: { archivo: MUESTRAS_ENTRADA.iguala, por: "aire", volumen: 0.6 },
  // Herramientas.
  toma: { archivo: MUESTRAS_ENTRADA.toma, por: "metal", volumen: 0.45 },
  deja: { archivo: MUESTRAS_ENTRADA.deja, por: "metal", volumen: 0.45 },
  cepilla: { archivo: MUESTRAS_ENTRADA.cepilla, por: "aire", volumen: 0.5 },
  aspira: { archivo: MUESTRAS_ENTRADA.aspira, por: "aire", volumen: 0.6 },
  // El casco: al quitarlo, el aire del traje sale (pssh); al ponerlo, suenan los seguros.
  quitaCasco: { archivo: MUESTRAS_ENTRADA.quitaCasco, por: "aire", volumen: 0.6 },
  poneCasco: { archivo: MUESTRAS_ENTRADA.poneCasco, por: "metal", volumen: 0.5 },
  // Un paso en el piso de metal de la esclusa: se oye por el piso y cambia de grabación para que no se repita.
  paso: { archivo: MUESTRAS_ENTRADA.pasos, por: "metal", volumen: 0.4 },
  // Entró a la colonia: ya hay aire de casa, un aviso cálido [D].
  entra: { archivo: MUESTRAS_ENTRADA.entra, por: "aire", volumen: 0.5 },
};

/** Los sucesos que el sonido cubre. */
export const SUCESOS_CON_SONIDO: readonly SucesoEntrada[] = [...(Object.keys(GRABACION_DE) as SucesoEntrada[]), "silba", "calla"];

export interface SonidoEntrada {
  /** Un aviso de la escena. `presionKPa` es opcional: si no viene se usa la última que dio `actualizar`. */
  ocurre(suceso: SucesoEntrada, cual?: Cual, presionKPa?: number): void;
  /** Se llama con `estado().presion` en cada cuadro (o cuando cambia): ajusta el silbido que está sonando. */
  actualizar(presionKPa: number): void;
  parar(): void;
}

/**
 * Empieza el sonido de la entrada. Las grabaciones salen de `muestras` (`crearMuestras(ctx, destino, ARCHIVOS_ENTRADA)`).
 * El silbido de la válvula es un lazo que dura mientras la escena diga `silba` y se apaga con `calla`.
 */
export function crearSonidoEntrada(muestras: Muestras): SonidoEntrada {
  let presion = PRESION_CASA_KPA;
  let contador = 0;
  let parado = false;

  // Silbido de la válvula: lazo con volumen y filtro que siguen la presión.
  let silbido: ManijaDeLazo | null = null;
  const nivelDelSilbido = () => { const p = perfilDePresion(presion); return { volumen: 1.6 * (0.34 * p.volumen + 0.03 * p.estructural * (1 - p.volumen)), corte: Math.min(5200, p.corteHz) }; };

  return {
    ocurre(suceso, cual, presionKPa) {
      if (parado) return;
      if (presionKPa !== undefined) presion = presionKPa;
      if (suceso === "silba") {
        if (silbido) return;
        const n = nivelDelSilbido();
        silbido = muestras.lazo(MUESTRAS_ENTRADA.silbido, { volumen: n.volumen, corteHz: n.corte });
        return;
      }
      if (suceso === "calla") { silbido?.parar(); silbido = null; return; }
      const g = GRABACION_DE[suceso];
      const p = perfilDePresion(presion);
      // Lo que viaja por el aire se apaga con la presión; lo que viaja por el metal deja un resto.
      const k = g.por === "aire" ? Math.max(0.03, p.volumen) : p.estructural;
      const archivo = typeof g.archivo === "string" ? g.archivo : g.archivo[contador % g.archivo.length]!;
      // Cada vez un poquito distinto (±5 %) para que el mismo aviso no suene idéntico [D].
      const variacion = 1 + ((contador % 3) - 1) * 0.05;
      contador++;
      muestras.una(archivo, { volumen: g.volumen * k, corteHz: p.corteHz, ritmo: variacion * (g.pesada && cual === "afuera" ? 0.9 : 1) });
    },
    actualizar(presionKPa) {
      presion = presionKPa;
      if (parado || !silbido) return;
      const n = nivelDelSilbido();
      silbido.ajustar(n.volumen, n.corte);
    },
    parar() {
      if (parado) return;
      silbido?.parar();
      silbido = null;
      parado = true;
    },
  };
}
