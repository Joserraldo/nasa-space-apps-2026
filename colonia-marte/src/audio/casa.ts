/**
 * El sonido de la casa que se infla (`SucesoCasa` de `src/scenes/jezero/casa.ts`), todo por código.
 *
 * Fuera de la casa el aire de Marte es muy fino, así que lo que se oye sale del metal y de la tela (la tela y el poste
 * están pegados a ella) y no viaja lejos: todo lo que sopla pasa por un filtro que corta los agudos [D].
 * Lo que pasa dentro de la cápsula (la válvula, el volante, la cámara que se vacía) suena como en una casa.
 */
import { ruidoEnLazo } from "./lazo";
import type { ManijaDeLazo, Muestras } from "./muestras";
import { hz, nota, ruido } from "./sintesis";

export type SucesoCasa = "abreAire" | "cierraAire" | "cruje" | "sopla" | "tendida" | "llena" | "gira" | "vacia" | "puerta" | "entra";

/** Hasta dónde llegan los agudos de lo que suena afuera, en Hz [D]. */
export const CORTE_AFUERA_HZ = 3200;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Cuánto suena el aire que entra a la tela según qué tan llena está: al principio fuerte, y se calma al llenarse [D]. */
export const volumenDelAire = (llenado: number): number => 0.26 * (1 - 0.65 * clamp(llenado));
/** Tono del aire que entra: se vuelve más grave a medida que la tela se llena [D]. */
export const corteDelAire = (llenado: number): number => 2600 - 1400 * clamp(llenado);

/** Grabaciones de ElevenLabs (public/audio/efectos). Si no cargan, suenan las recetas por código. */
export const MUESTRAS_CASA = {
  aire: "efectos/casa-aire-entra-lazo.m4a",
  cruje: "efectos/casa-tela-cruje.m4a",
  llena: "efectos/casa-llena.m4a",
} as const;

export interface SonidoCasa {
  ocurre(suceso: SucesoCasa): void;
  /** Qué tan llena está la casa, de 0 a 1 (`inflado`): ajusta el aire que está entrando. Opcional. */
  actualizar(llenado: number): void;
  parar(): void;
}

type Receta = (ctx: BaseAudioContext, salida: AudioNode, en: number, n: number) => void;

const RECETAS: Partial<Record<SucesoCasa, Receta>> = {
  // La tela se afloja y cruje: un chirrido corto que sube o baja un poco cada vez (n) [D].
  cruje: (c, s, en, n) => {
    const base = 260 + (n % 4) * 55;
    nota(c, s, { hz: base, hasta: base * (n % 2 ? 0.7 : 1.35), en, dura: 0.22, volumen: 0.07, onda: "sawtooth", ataque: 0.03 });
    ruido(c, s, { en, dura: 0.18, volumen: 0.12, corte: 1800 + (n % 3) * 300, hasta: 700, ataque: 0.03 });
  },
  // Un resoplido: la válvula deja pasar un golpe de aire.
  sopla: (c, s, en) => ruido(c, s, { en, dura: 0.45, volumen: 0.3, corte: CORTE_AFUERA_HZ, hasta: 900, ataque: 0.08 }),
  // La tela queda tensa de punta a punta: un golpe grave y mullido.
  tendida: (c, s, en) => { nota(c, s, { hz: 78, hasta: 52, en, dura: 0.45, volumen: 0.3, onda: "sine", ataque: 0.01 }); ruido(c, s, { en, dura: 0.35, volumen: 0.14, corte: 700, hasta: 250, ataque: 0.01 }); },
  // Llena: un golpe grave, el alivio de la válvula y dos notas que suben, tranquilas, como un "listo".
  llena: (c, s, en) => {
    nota(c, s, { hz: 90, hasta: 60, en, dura: 0.5, volumen: 0.3, onda: "sine", ataque: 0.01 });
    ruido(c, s, { en: en + 0.1, dura: 0.5, volumen: 0.14, corte: 2800, hasta: 800, ataque: 0.05 });
    nota(c, s, { hz: hz(67), en: en + 0.35, dura: 0.55, volumen: 0.14, onda: "sine", ataque: 0.02 });
    nota(c, s, { hz: hz(74), en: en + 0.55, dura: 0.8, volumen: 0.14, onda: "sine", ataque: 0.02 });
  },
  // El volante de la puerta gira: seis clics de trinquete en 1,5 s, cada vez un poco más lentos [D].
  gira: (c, s, en) => { for (let i = 0; i < 6; i++) { const t = en + i * (0.2 + i * 0.012); nota(c, s, { hz: 1500, en: t, dura: 0.04, volumen: 0.1, onda: "square", ataque: 0.002 }); nota(c, s, { hz: 200, hasta: 120, en: t, dura: 0.07, volumen: 0.1, onda: "triangle", ataque: 0.002 }); } },
  // La cámara se vacía: un largo suspiro que se apaga y una nota grave que baja.
  vacia: (c, s, en) => { ruido(c, s, { en, dura: 1.4, volumen: 0.28, corte: 3600, hasta: 350, ataque: 0.1 }); nota(c, s, { hz: 110, hasta: 70, en, dura: 1.2, volumen: 0.1, onda: "sine", ataque: 0.05 }); },
  // La puerta se suelta: un golpe seco del seguro, el chirrido de la bisagra y un resto de aire.
  puerta: (c, s, en) => {
    nota(c, s, { hz: 140, hasta: 85, en, dura: 0.3, volumen: 0.3, onda: "triangle", ataque: 0.003 });
    nota(c, s, { hz: 1300, en, dura: 0.05, volumen: 0.14, onda: "square", ataque: 0.002 });
    nota(c, s, { hz: 240, hasta: 190, en: en + 0.1, dura: 0.6, volumen: 0.05, onda: "sawtooth", ataque: 0.1 });
    ruido(c, s, { en: en + 0.04, dura: 0.5, volumen: 0.1, corte: 1600, hasta: 500, ataque: 0.04 });
  },
  // Entró: tres notas cálidas que suben, de casa [D].
  entra: (c, s, en) => { [67, 71, 74].forEach((m, i) => nota(c, s, { hz: hz(m), en: en + i * 0.13, dura: 0.7 - i * 0.1, volumen: 0.12, onda: "sine", ataque: 0.02 })); },
};

/** Los avisos que suenan solos; `abreAire` y `cierraAire` abren y cierran el aire que entra. */
export const SUCESOS_CASA_CON_SONIDO: readonly SucesoCasa[] = [...(Object.keys(RECETAS) as SucesoCasa[]), "abreAire", "cierraAire"];

export function crearSonidoCasa(ctx: BaseAudioContext, destino: AudioNode, muestras?: Muestras): SonidoCasa {
  const salida = ctx.createGain();
  salida.gain.value = 1;
  salida.connect(destino);
  let llenado = 0, contador = 0, parado = false;

  // El aire que entra a la tela: ruido en lazo mientras la válvula esté abierta.
  let aire: { fuente: AudioBufferSourceNode; gain: GainNode; filtro: BiquadFilterNode } | null = null;
  let aireGrabado: ManijaDeLazo | null = null;
  const apuntar = () => {
    aireGrabado?.ajustar(2 * volumenDelAire(llenado), Math.min(CORTE_AFUERA_HZ, corteDelAire(llenado)));
    if (!aire) return;
    aire.gain.gain.setTargetAtTime(volumenDelAire(llenado), ctx.currentTime, 0.06);
    aire.filtro.frequency.setTargetAtTime(Math.min(CORTE_AFUERA_HZ, corteDelAire(llenado)), ctx.currentTime, 0.06);
  };
  function abrirAire(): void {
    if (aire || aireGrabado) return;
    const g = muestras?.lazo(MUESTRAS_CASA.aire, { volumen: 2 * volumenDelAire(llenado), corteHz: Math.min(CORTE_AFUERA_HZ, corteDelAire(llenado)) });
    if (g) { aireGrabado = g; return; }
    const fuente = ruidoEnLazo(ctx, 5531);
    const filtro = ctx.createBiquadFilter(); filtro.type = "bandpass"; filtro.Q.value = 0.7;
    const gain = ctx.createGain(); gain.gain.value = 0;
    fuente.connect(filtro); filtro.connect(gain); gain.connect(salida);
    fuente.start();
    aire = { fuente, gain, filtro };
    apuntar();
  }
  function cerrarAire(): void {
    if (aireGrabado) { aireGrabado.parar(); aireGrabado = null; return; }
    if (!aire) return;
    aire.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
    try { aire.fuente.stop(ctx.currentTime + 0.6); } catch { /* ya parado */ }
    aire = null;
  }

  return {
    ocurre(suceso) {
      if (parado) return;
      if (suceso === "abreAire") { abrirAire(); return; }
      if (suceso === "cierraAire") { cerrarAire(); return; }
      // Afuera el aire es fino: las grabaciones también pierden los agudos.
      if (suceso === "cruje" && muestras?.una(MUESTRAS_CASA.cruje, { volumen: 0.5, corteHz: CORTE_AFUERA_HZ })) return;
      if (suceso === "llena" && muestras?.una(MUESTRAS_CASA.llena, { volumen: 0.6, corteHz: CORTE_AFUERA_HZ })) return;
      RECETAS[suceso]?.(ctx, salida, ctx.currentTime + 0.005, contador++);
    },
    actualizar(nivel) { llenado = clamp(nivel); if (!parado) apuntar(); },
    parar() { if (parado) return; cerrarAire(); parado = true; salida.gain.setTargetAtTime(0, ctx.currentTime, 0.05); },
  };
}
