/**
 * El sonido de la entrada de la colonia (esclusa y taller), todo por código. Lo conecta quien tenga la escena
 * (`crearEntrada(..., ocurre)` de `src/scenes/colonia/entrada/escena.ts`, #497); aquí no hay Three.js.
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
import { hz, nota, ruido } from "./sintesis";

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

/** Grabaciones de ElevenLabs (public/audio/efectos). Si no cargan, suenan las recetas por código de abajo. */
export const MUESTRAS_ENTRADA = {
  cierra: "efectos/entrada-puerta-cierra.m4a",
  suelta: "efectos/entrada-seguros-suelta.m4a",
  iguala: "efectos/entrada-iguala-presion.m4a",
  quitaCasco: "efectos/entrada-quita-casco.m4a",
  silbido: "efectos/entrada-silbido-valvula-lazo.m4a",
} as const;
/** Qué grabación suena en cada aviso y si lo que oímos viaja por el aire (depende de la presión) o por el metal. */
const MUESTRA_DE: Partial<Record<SucesoEntrada, { archivo: string; por: "aire" | "metal"; volumen: number }>> = {
  cierra: { archivo: MUESTRAS_ENTRADA.cierra, por: "metal", volumen: 0.8 },
  suelta: { archivo: MUESTRAS_ENTRADA.suelta, por: "metal", volumen: 0.6 },
  iguala: { archivo: MUESTRAS_ENTRADA.iguala, por: "aire", volumen: 0.6 },
  quitaCasco: { archivo: MUESTRAS_ENTRADA.quitaCasco, por: "aire", volumen: 0.6 },
};

export interface SonidoEntrada {
  /** Un aviso de la escena. `presionKPa` es opcional: si no viene se usa la última que dio `actualizar`. */
  ocurre(suceso: SucesoEntrada, cual?: Cual, presionKPa?: number): void;
  /** Se llama con `estado().presion` en cada cuadro (o cuando cambia): ajusta el silbido que está sonando. */
  actualizar(presionKPa: number): void;
  parar(): void;
}

type Receta = (ctx: BaseAudioContext, salida: AudioNode, en: number, p: PerfilDePresion, cual: Cual | undefined, n: number) => void;

/** Un golpe de metal: un tono grave que cae y un chasquido. `masa` baja el tono: una puerta es más grave que un seguro. */
function golpe(ctx: BaseAudioContext, salida: AudioNode, en: number, p: PerfilDePresion, hzBase: number, volumen: number, dura = 0.28): void {
  nota(ctx, salida, { hz: hzBase, hasta: hzBase * 0.6, en, dura, volumen: volumen * p.estructural, onda: "triangle" });
  ruido(ctx, salida, { en, dura: dura * 0.4, volumen: volumen * 0.7 * p.estructural, corte: Math.min(p.corteHz, 2400) });
}

/** Un clic de metal agudo y corto (seguros, herramientas). */
function clic(ctx: BaseAudioContext, salida: AudioNode, en: number, p: PerfilDePresion, hzBase: number, volumen: number): void {
  nota(ctx, salida, { hz: Math.min(hzBase, p.corteHz), en, dura: 0.06, volumen: volumen * p.estructural, onda: "square", ataque: 0.002 });
  ruido(ctx, salida, { en, dura: 0.04, volumen: volumen * 0.6 * p.estructural, corte: p.corteHz, ataque: 0.002 });
}

/** Aire que pasa: ruido filtrado. Su volumen depende del aire que hay (`volumen`), no del metal. */
const soplo = (ctx: BaseAudioContext, salida: AudioNode, en: number, p: PerfilDePresion, dura: number, volumen: number, corte: number, hasta?: number): void =>
  ruido(ctx, salida, { en, dura, volumen: volumen * p.volumen, corte: Math.min(corte, p.corteHz), ...(hasta && { hasta: Math.min(hasta, p.corteHz) }), ataque: dura * 0.2 });

/** Las recetas de cada aviso, salvo `silba` y `calla` (que son un silbido continuo). `n` va de 0 en adelante y cambia el tono para que no suene siempre igual. */
const RECETAS: Partial<Record<SucesoEntrada, Receta>> = {
  // La puerta llega al tope del giro o del seguro: golpe seco. La de afuera es más grave y pesada [D].
  tope: (c, s, en, p, cual) => golpe(c, s, en, p, cual === "afuera" ? 85 : 110, 0.32, 0.22),
  // Los seguros se sueltan con un clac metálico doble.
  suelta: (c, s, en, p, cual) => { clic(c, s, en, p, 1400, 0.22); clic(c, s, en + 0.07, p, 980, 0.18); if (cual === "afuera") golpe(c, s, en + 0.1, p, 140, 0.16, 0.18); },
  // Los seguros se traban: más grave y más lento que al soltar.
  traba: (c, s, en, p) => { golpe(c, s, en, p, 180, 0.2, 0.16); clic(c, s, en + 0.1, p, 760, 0.26); },
  // La puerta cede de su junta: un chasquido y un poco de aire.
  cede: (c, s, en, p) => { clic(c, s, en, p, 900, 0.2); soplo(c, s, en + 0.02, p, 0.35, 0.22, 3500, 1200); },
  // Terminó de abrirse: se detiene suave, con el aire moviéndose.
  abre: (c, s, en, p, cual) => { golpe(c, s, en, p, cual === "afuera" ? 70 : 95, 0.22, 0.3); soplo(c, s, en, p, 0.5, 0.2, 2500, 600); },
  // Terminó de cerrarse: golpe sordo y el sello que aprieta.
  cierra: (c, s, en, p, cual) => { golpe(c, s, en, p, cual === "afuera" ? 62 : 85, 0.34, 0.34); soplo(c, s, en + 0.04, p, 0.3, 0.16, 1800, 500); },
  // La presión de los dos lados se iguala: un suspiro grave que se apaga.
  iguala: (c, s, en, p) => { nota(c, s, { hz: hz(43), hasta: hz(38), en, dura: 0.7, volumen: 0.2 * p.estructural, onda: "sine", ataque: 0.04 }); soplo(c, s, en, p, 0.6, 0.18, 1600, 400); },
  // Herramientas.
  toma: (c, s, en, p) => { clic(c, s, en, p, 1100, 0.18); golpe(c, s, en + 0.05, p, 210, 0.1, 0.1); },
  deja: (c, s, en, p) => { golpe(c, s, en, p, 190, 0.14, 0.12); clic(c, s, en + 0.06, p, 800, 0.14); },
  // El cepillo: un frote corto; cada tramo cambia un poco (n).
  cepilla: (c, s, en, p, _cual, n) => soplo(c, s, en, p, 0.16, 0.2, 3800 + (n % 3) * 500, 2200),
  // La aspiradora: un motor que zumba por poco tiempo; el aire que mueve es lo que se oye, así que depende de la presión.
  aspira: (c, s, en, p) => { nota(c, s, { hz: 128, en, dura: 0.42, volumen: 0.1 * p.estructural, onda: "sawtooth", ataque: 0.05 }); soplo(c, s, en, p, 0.42, 0.22, 1500, 900); },
  // El casco: al quitarlo, el aire del traje sale (pssh) y suena el seguro; al ponerlo, solo el seguro que cierra.
  quitaCasco: (c, s, en, p) => { clic(c, s, en, p, 1000, 0.2); soplo(c, s, en + 0.06, p, 0.45, 0.24, 4200, 1500); },
  poneCasco: (c, s, en, p) => { golpe(c, s, en, p, 240, 0.14, 0.1); clic(c, s, en + 0.08, p, 1300, 0.2); clic(c, s, en + 0.16, p, 900, 0.16); },
  // Un paso en el piso de metal de la esclusa: se oye por el piso y cambia de tono para que no se repita.
  paso: (c, s, en, p, _cual, n) => golpe(c, s, en, p, 150 + (n % 4) * 14, 0.14, 0.12),
  // Entró a la colonia: ya hay aire de casa, un aviso cálido de dos notas [D].
  entra: (c, s, en) => { nota(c, s, { hz: hz(67), en, dura: 0.5, volumen: 0.12, onda: "sine", ataque: 0.02 }); nota(c, s, { hz: hz(72), en: en + 0.14, dura: 0.7, volumen: 0.14, onda: "sine", ataque: 0.02 }); },
};

/** Los sucesos que el sonido cubre. */
export const SUCESOS_CON_SONIDO: readonly SucesoEntrada[] = [...(Object.keys(RECETAS) as SucesoEntrada[]), "silba", "calla"];

/**
 * Empieza el sonido de la entrada. Funciona en un AudioContext normal y en uno sin conexión.
 * El silbido de la válvula es un ruido en lazo que dura mientras la escena diga `silba` y se apaga con `calla`.
 */
export function crearSonidoEntrada(ctx: BaseAudioContext, destino: AudioNode, muestras?: Muestras): SonidoEntrada {
  const salida = ctx.createGain();
  salida.gain.value = 1;
  salida.connect(destino);
  let presion = PRESION_CASA_KPA;
  let contador = 0;
  let parado = false;

  // Silbido de la válvula: ruido en lazo con filtro y volumen que siguen la presión.
  let silbido: { fuente: AudioBufferSourceNode; gain: GainNode; filtro: BiquadFilterNode } | null = null;
  let silbidoGrabado: ManijaDeLazo | null = null;
  const nivelDelSilbido = () => { const p = perfilDePresion(presion); return { volumen: 0.34 * p.volumen + 0.03 * p.estructural * (1 - p.volumen), corte: Math.min(5200, p.corteHz) }; };

  function empezarSilbido(): void {
    if (silbido || silbidoGrabado) return;
    const g = muestras?.lazo(MUESTRAS_ENTRADA.silbido, { volumen: 0, corteHz: nivelDelSilbido().corte });
    if (g) { silbidoGrabado = g; g.ajustar(1.6 * nivelDelSilbido().volumen, nivelDelSilbido().corte); return; }
    const largo = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, largo, ctx.sampleRate);
    const datos = buffer.getChannelData(0);
    let semilla = 9301;
    for (let i = 0; i < largo; i++) { semilla = (semilla * 48271) % 2147483647; datos[i] = (semilla / 2147483647) * 2 - 1; }
    const fuente = ctx.createBufferSource();
    fuente.buffer = buffer; fuente.loop = true;
    const filtro = ctx.createBiquadFilter(); filtro.type = "bandpass"; filtro.Q.value = 0.8;
    const gain = ctx.createGain(); gain.gain.value = 0;
    fuente.connect(filtro); filtro.connect(gain); gain.connect(salida);
    fuente.start();
    silbido = { fuente, gain, filtro };
    const n = nivelDelSilbido();
    gain.gain.setTargetAtTime(n.volumen, ctx.currentTime, 0.05);
    filtro.frequency.setTargetAtTime(n.corte, ctx.currentTime, 0.05);
  }
  function pararSilbido(): void {
    if (silbidoGrabado) { silbidoGrabado.parar(); silbidoGrabado = null; return; }
    if (!silbido) return;
    const { fuente, gain } = silbido;
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    try { fuente.stop(ctx.currentTime + 0.5); } catch { /* ya parado */ }
    silbido = null;
  }

  return {
    ocurre(suceso, cual, presionKPa) {
      if (parado) return;
      if (presionKPa !== undefined) presion = presionKPa;
      if (suceso === "silba") { empezarSilbido(); return; }
      if (suceso === "calla") { pararSilbido(); return; }
      const g = MUESTRA_DE[suceso];
      if (g) {
        const p = perfilDePresion(presion);
        // Lo que viaja por el aire se apaga con la presión; lo que viaja por el metal deja un resto.
        const k = g.por === "aire" ? Math.max(0.03, p.volumen) : p.estructural;
        if (muestras?.una(g.archivo, { volumen: g.volumen * k, corteHz: p.corteHz })) return;
      }
      const receta = RECETAS[suceso];
      if (receta) receta(ctx, salida, ctx.currentTime + 0.005, perfilDePresion(presion), cual, contador++);
    },
    actualizar(presionKPa) {
      presion = presionKPa;
      if (parado) return;
      if (silbidoGrabado) { const n = nivelDelSilbido(); silbidoGrabado.ajustar(1.6 * n.volumen, n.corte); return; }
      if (!silbido) return;
      const n = nivelDelSilbido();
      silbido.gain.gain.setTargetAtTime(n.volumen, ctx.currentTime, 0.05);
      silbido.filtro.frequency.setTargetAtTime(n.corte, ctx.currentTime, 0.05);
    },
    parar() {
      if (parado) return;
      pararSilbido();
      parado = true;
      salida.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    },
  };
}
