/**
 * El sonido de la casa que se infla (`SucesoCasa` de `src/scenes/jezero/casa.ts`). Todo son grabaciones de ElevenLabs
 * (`public/audio/efectos/casa/`).
 *
 * Fuera de la casa el aire de Marte es muy fino, así que lo que se oye sale del metal y de la tela (la tela y el poste
 * están pegados a ella) y no viaja lejos: lo que suena afuera pasa por un filtro que corta los agudos [D].
 * Lo que pasa dentro de la cápsula (la válvula, el volante, la cámara que se vacía) suena como en una casa.
 */
import type { ManijaDeLazo, Muestras } from "./muestras";

export type SucesoCasa = "abreAire" | "cierraAire" | "cruje" | "sopla" | "tendida" | "llena" | "gira" | "vacia" | "puerta" | "entra";

/** Hasta dónde llegan los agudos de lo que suena afuera, en Hz [D]. */
export const CORTE_AFUERA_HZ = 3200;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** Cuánto suena el aire que entra a la tela según qué tan llena está: al principio fuerte, y se calma al llenarse [D]. */
export const volumenDelAire = (llenado: number): number => 0.26 * (1 - 0.65 * clamp(llenado));
/** Tono del aire que entra: se vuelve más grave a medida que la tela se llena [D]. */
export const corteDelAire = (llenado: number): number => 2600 - 1400 * clamp(llenado);

/** Las grabaciones de la casa (public/audio/efectos/casa). */
export const MUESTRAS_CASA = {
  aire: "efectos/casa/aire-entra-lazo.m4a",
  cruje: "efectos/casa/tela-cruje.m4a",
  llena: "efectos/casa/llena.m4a",
  sopla: "efectos/casa/sopla.m4a",
  tendida: "efectos/casa/tendida.m4a",
  gira: "efectos/casa/gira.m4a",
  vacia: "efectos/casa/vacia.m4a",
  puerta: "efectos/casa/puerta.m4a",
  entra: "efectos/casa/entra.m4a",
} as const;

/** Todo lo que hay que cargar para la casa: se le pasa a `crearMuestras`. */
export const ARCHIVOS_CASA: readonly string[] = Object.values(MUESTRAS_CASA);

/** Qué suena en cada aviso, a qué volumen y si pasa afuera (con menos agudos) o adentro de la cápsula. */
const GRABACION_DE: Record<Exclude<SucesoCasa, "abreAire" | "cierraAire">, { archivo: string; volumen: number; afuera: boolean }> = {
  // La tela se afloja y cruje.
  cruje: { archivo: MUESTRAS_CASA.cruje, volumen: 0.5, afuera: true },
  // Un resoplido: la válvula deja pasar un golpe de aire.
  sopla: { archivo: MUESTRAS_CASA.sopla, volumen: 0.5, afuera: true },
  // La tela queda tensa de punta a punta: un golpe grave y mullido.
  tendida: { archivo: MUESTRAS_CASA.tendida, volumen: 0.6, afuera: true },
  // Llena: el golpe grave y el alivio de la válvula, como un "listo".
  llena: { archivo: MUESTRAS_CASA.llena, volumen: 0.6, afuera: true },
  // El volante de la puerta gira con su trinquete.
  gira: { archivo: MUESTRAS_CASA.gira, volumen: 0.5, afuera: false },
  // La cámara se vacía: un largo suspiro que se apaga.
  vacia: { archivo: MUESTRAS_CASA.vacia, volumen: 0.5, afuera: false },
  // La puerta se suelta: el seguro, la bisagra y un resto de aire.
  puerta: { archivo: MUESTRAS_CASA.puerta, volumen: 0.6, afuera: false },
  // Entró: unas notas cálidas, de casa [D].
  entra: { archivo: MUESTRAS_CASA.entra, volumen: 0.45, afuera: false },
};

/** Los avisos que suenan solos; `abreAire` y `cierraAire` abren y cierran el aire que entra. */
export const SUCESOS_CASA_CON_SONIDO: readonly SucesoCasa[] = [...(Object.keys(GRABACION_DE) as SucesoCasa[]), "abreAire", "cierraAire"];

export interface SonidoCasa {
  ocurre(suceso: SucesoCasa): void;
  /** Qué tan llena está la casa, de 0 a 1 (`inflado`): ajusta el aire que está entrando. Opcional. */
  actualizar(llenado: number): void;
  parar(): void;
}

/** Las grabaciones salen de `muestras` (`crearMuestras(ctx, destino, ARCHIVOS_CASA)`). */
export function crearSonidoCasa(muestras: Muestras): SonidoCasa {
  let llenado = 0, contador = 0, parado = false;

  // El aire que entra a la tela: un lazo mientras la válvula esté abierta.
  let aire: ManijaDeLazo | null = null;
  const nivel = () => ({ volumen: 2 * volumenDelAire(llenado), corte: Math.min(CORTE_AFUERA_HZ, corteDelAire(llenado)) });

  return {
    ocurre(suceso) {
      if (parado) return;
      if (suceso === "abreAire") {
        if (!aire) { const n = nivel(); aire = muestras.lazo(MUESTRAS_CASA.aire, { volumen: n.volumen, corteHz: n.corte }); }
        return;
      }
      if (suceso === "cierraAire") { aire?.parar(); aire = null; return; }
      const g = GRABACION_DE[suceso];
      // Cada vez un poquito distinto (±5 %) para que el mismo aviso no suene idéntico [D].
      const ritmo = 1 + ((contador++ % 3) - 1) * 0.05;
      muestras.una(g.archivo, { volumen: g.volumen, ...(g.afuera && { corteHz: CORTE_AFUERA_HZ }), ritmo });
    },
    actualizar(valor) {
      llenado = clamp(valor);
      if (parado || !aire) return;
      const n = nivel();
      aire.ajustar(n.volumen, n.corte);
    },
    parar() { if (parado) return; aire?.parar(); aire = null; parado = true; },
  };
}
