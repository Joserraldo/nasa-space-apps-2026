/**
 * What is heard in the three places of chapter 2: the recordings of each one, on the mixer's effects channel (so level, mute and pause are the mixer's).
 * One bank of recordings at a time. What has no recording goes to `resto`.
 */
import { ARCHIVOS_ANTENA, crearSonidoAntena, type SonidoAntena } from "../audio/antena";
import { ARCHIVOS_CASA, crearSonidoCasa, SUCESOS_CASA_CON_SONIDO, type SucesoCasa } from "../audio/casa";
import { ARCHIVOS_ENTRADA, crearSonidoEntrada, SUCESOS_CON_SONIDO, type Cual, type SucesoEntrada } from "../audio/entrada";
import type { Mezclador } from "../audio/mezclador";
import type { Muestras } from "../audio/muestras";
import { archivosRefugio, crearSonidoRefugio } from "../audio/refugio";
import type { SucesoRefugio } from "../scenes/colonia/refugio/escena";
import type { LugarColonia } from "../ui/organisms/colonia";

/** What comes with an event: the signal of the antenna, or which door of the airlock. */
export type DatoColonia = Cual | { i?: number; claridad?: number; guia?: number };
interface Oido {
  /** False when there is no recording for it. */
  ocurre(suceso: string, dato?: DatoColonia): boolean;
  cuadro?(dt: number, presion?: number): void;
  parar?(): void;
}

const LUGARES: Record<LugarColonia, { archivos: readonly string[]; crear: (m: Muestras) => Oido }> = {
  entrada: {
    archivos: ARCHIVOS_ENTRADA,
    crear(m) {
      const s = crearSonidoEntrada(m);
      return {
        ocurre(x, dato) { if (!(SUCESOS_CON_SONIDO as readonly string[]).includes(x)) return false; s.ocurre(x as SucesoEntrada, typeof dato === "string" ? dato : undefined); return true; },
        cuadro(_, presion) { if (presion !== undefined) s.actualizar(presion); },
        parar: s.parar,
      };
    },
  },
  afuera: {
    archivos: [...ARCHIVOS_ANTENA, ...ARCHIVOS_CASA],
    crear(m) {
      const casa = crearSonidoCasa(m);
      let antena: SonidoAntena | null = null;
      const callar = () => { antena?.parar(); antena = null; };
      return {
        ocurre(x, dato) {
          const d = typeof dato === "object" ? dato : undefined;
          if (x === "senal") { (antena ??= crearSonidoAntena(m)).actualizar(d?.claridad ?? 0, d?.guia ?? 0); return true; }
          if (x === "suelta") { callar(); return true; }
          // "gira" is also the wheel that turns a panel, which says which one.
          if (d?.i !== undefined || !(SUCESOS_CASA_CON_SONIDO as readonly string[]).includes(x)) return false;
          casa.ocurre(x as SucesoCasa); return true;
        },
        cuadro(dt) { antena?.avanzar(dt); },
        parar() { callar(); casa.parar(); },
      };
    },
  },
  refugio: {
    archivos: archivosRefugio,
    crear(m) { const avisar = crearSonidoRefugio(m); return { ocurre(x) { avisar(x as SucesoRefugio); return true; } }; },
  },
};

export function crearSonidoColonia(mezclador: Pick<Mezclador, "muestras">, resto: (lugar: LugarColonia, suceso: string) => void) {
  let lugar: LugarColonia | null = null, abierto: { oido: Oido; cerrar(): void } | null = null;
  function cerrar(): void { abierto?.oido.parar?.(); abierto?.cerrar(); abierto = null; lugar = null; }
  /** Made when first needed: before the first touch the mixer has nothing to give. */
  function oido(): Oido | null {
    if (abierto || !lugar) return abierto?.oido ?? null;
    try {
      const banco = mezclador.muestras(LUGARES[lugar].archivos);
      if (banco) abierto = { oido: LUGARES[lugar].crear(banco.muestras), cerrar: banco.cerrar };
    } catch (e) { console.warn("Sound not available", e); }
    return abierto?.oido ?? null;
  }
  return {
    /** She is in `nuevo`, or between places (null): the recordings of the one before are let go. */
    entra(nuevo: LugarColonia | null): void { if (nuevo === lugar) return; cerrar(); lugar = nuevo; oido(); },
    ocurre(donde: LugarColonia, suceso: string, dato?: DatoColonia): void {
      if (donde !== lugar) { cerrar(); lugar = donde; }
      if (!oido()?.ocurre(suceso, dato)) resto(donde, suceso);
    },
    /** `presion`: what the airlock holds now, kPa; the hiss of its valve follows it. */
    cuadro(dt: number, presion?: number): void { oido()?.cuadro?.(dt, presion); },
    cerrar,
  };
}
