/**
 * El sonido del invernadero, todo por código: la bomba de cada estante, el agua que corre por los canales, el goteo del
 * serpentín y el ventilador. Recibe lo mismo que dibuja la escena (`vista(estado)` de `src/game/cultivo-hidroponico.ts`),
 * así lo que se oye es lo que se calcula: si el filtro se tapa, la vista dice `bomba: "forzada"` y el caudal baja, y la
 * bomba suena distinto (más aguda, con ruido de esfuerzo) mientras el agua se oye más flojita.
 *
 * De dónde sale cada número:
 *  [F5] NASA, NASA's Contributions to Vertical Farming (2020): el aire corre entre 0,3 y 1,5 m/s; la bandeja usa 2,4 L/min por canal.
 *  [D]  decisión de diseño; se puede discutir.
 */
import { ruidoEnLazo } from "./lazo";
import type { ManijaDeLazo, Muestras } from "./muestras";
import { nota } from "./sintesis";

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
  bomba: { volumen: number; hz: number; /** Ruido de esfuerzo, 0 con el filtro limpio. */ aspereza: number };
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
    bomba: {
      volumen: n ? 0.045 * Math.sqrt(n) * (1 + 0.5 * fraccionForzada) : 0,
      // La bomba normal zumba grave; cuando se esfuerza, el motor sube de tono [D].
      hz: 92 + 45 * fraccionForzada,
      aspereza: 0.09 * fraccionForzada,
    },
    agua: { volumen: 0.2 * Math.sqrt(clamp(caudal / referencia)), corteHz: 1500 + 1700 * clamp(caudal / referencia) },
    ventilador: { volumen: 0.13 * viento ** 1.2, corteHz: 450 + 750 * viento },
    goteoPorSegundo: 2.2 * clamp((humedad - 45) / 40),
  };
}

/** Grabaciones de ElevenLabs (public/audio/efectos). Si no cargan, suenan los sonidos por código. */
export const MUESTRAS_INVERNADERO = {
  bomba: "efectos/invernadero-bomba-lazo.m4a",
  bombaTapada: "efectos/invernadero-bomba-filtro-tapado-lazo.m4a",
  agua: "efectos/invernadero-agua-canal-lazo.m4a",
  ventilador: "efectos/invernadero-ventilador-lazo.m4a",
  gota: "efectos/invernadero-gota.m4a",
} as const;

export interface SonidoInvernadero {
  /** Se llama cuando cambia lo que se ve: bomba, filtro, viento. */
  actualizar(v: VistaSonora): void;
  /** Se llama en cada cuadro con los segundos que pasaron: programa las gotas. */
  avanzar(segundos: number): void;
  parar(): void;
}

export function crearSonidoInvernadero(ctx: BaseAudioContext, destino: AudioNode, muestras?: Muestras): SonidoInvernadero {
  const salida = ctx.createGain();
  salida.gain.value = 1;
  salida.connect(destino);
  const ahora = () => ctx.currentTime;

  // Bomba: dos tonos y, cuando se esfuerza, un tono áspero y un silbido de cavitación.
  const gBomba = ctx.createGain(); gBomba.gain.value = 0; gBomba.connect(salida);
  const o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = 92;
  const o2 = ctx.createOscillator(); o2.type = "triangle"; o2.frequency.value = 184;
  const g2 = ctx.createGain(); g2.gain.value = 0.5;
  o1.connect(gBomba); o2.connect(g2); g2.connect(gBomba);
  const gAspera = ctx.createGain(); gAspera.gain.value = 0; gAspera.connect(salida);
  const o3 = ctx.createOscillator(); o3.type = "sawtooth"; o3.frequency.value = 138;
  o3.connect(gAspera);
  const cav = ruidoEnLazo(ctx, 7717);
  const fCav = ctx.createBiquadFilter(); fCav.type = "bandpass"; fCav.frequency.value = 2400; fCav.Q.value = 3;
  cav.connect(fCav); fCav.connect(gAspera);

  // Agua que corre: ruido filtrado que burbujea (el corte se mueve con una onda lenta).
  const agua = ruidoEnLazo(ctx, 1999);
  const fAgua = ctx.createBiquadFilter(); fAgua.type = "bandpass"; fAgua.frequency.value = 2400; fAgua.Q.value = 0.9;
  const gAgua = ctx.createGain(); gAgua.gain.value = 0;
  const lfoAgua = ctx.createOscillator(); lfoAgua.type = "sine"; lfoAgua.frequency.value = 3.1;
  const profAgua = ctx.createGain(); profAgua.gain.value = 500;
  agua.connect(fAgua); fAgua.connect(gAgua); gAgua.connect(salida);
  lfoAgua.connect(profAgua); profAgua.connect(fAgua.frequency);

  // Ventilador: aire grave que late con el paso de las aspas.
  const aire = ruidoEnLazo(ctx, 4217);
  const fAire = ctx.createBiquadFilter(); fAire.type = "lowpass"; fAire.frequency.value = 600;
  const gAire = ctx.createGain(); gAire.gain.value = 0;
  const lfoAire = ctx.createOscillator(); lfoAire.type = "sine"; lfoAire.frequency.value = 7.5;
  const profAire = ctx.createGain(); profAire.gain.value = 0;
  aire.connect(fAire); fAire.connect(gAire); gAire.connect(salida);
  lfoAire.connect(profAire); profAire.connect(gAire.gain);

  for (const f of [o1, o2, o3, cav, agua, lfoAgua, aire, lfoAire]) f.start();

  // Grabaciones en lazo: se piden la primera vez que ya están cargadas; mientras no, suena lo sintetizado.
  const lazos: Partial<Record<keyof typeof MUESTRAS_INVERNADERO, ManijaDeLazo>> = {};
  const lazoDe = (clave: "bomba" | "bombaTapada" | "agua" | "ventilador"): ManijaDeLazo | null => {
    if (!lazos[clave]) { const l = muestras?.lazo(MUESTRAS_INVERNADERO[clave], { volumen: 0 }); if (l) lazos[clave] = l; }
    return lazos[clave] ?? null;
  };
  let ritmoGotas = 0, acumulado = 0, nGota = 0, parado = false;
  const fuentes = [o1, o2, o3, cav, agua, lfoAgua, aire, lfoAire];

  return {
    actualizar(v) {
      if (parado) return;
      const m = mezclaDeInvernadero(v), t = ahora();
      const bN = lazoDe("bomba"), bF = lazoDe("bombaTapada"), grabAgua = lazoDe("agua"), grabAire = lazoDe("ventilador");

      // Bomba: con las dos grabaciones se mezclan según cuántos filtros están tapados; si no, los tonos por código.
      if (bN && bF) {
        const forzada = m.bomba.aspereza > 0 ? Math.min(1, m.bomba.aspereza / 0.09) : 0;
        bN.ajustar(3 * m.bomba.volumen * (1 - forzada)); bF.ajustar(3 * m.bomba.volumen * forzada);
        gBomba.gain.setTargetAtTime(0, t, 0.15); gAspera.gain.setTargetAtTime(0, t, 0.15);
      } else {
        gBomba.gain.setTargetAtTime(m.bomba.volumen, t, 0.15);
        o1.frequency.setTargetAtTime(m.bomba.hz, t, 0.25);
        o2.frequency.setTargetAtTime(m.bomba.hz * 2, t, 0.25);
        o3.frequency.setTargetAtTime(m.bomba.hz * 1.5, t, 0.25);
        gAspera.gain.setTargetAtTime(m.bomba.aspereza, t, 0.15);
      }
      // Agua que corre.
      if (grabAgua) { grabAgua.ajustar(2 * m.agua.volumen, m.agua.corteHz); gAgua.gain.setTargetAtTime(0, t, 0.2); }
      else { gAgua.gain.setTargetAtTime(m.agua.volumen, t, 0.2); fAgua.frequency.setTargetAtTime(m.agua.corteHz, t, 0.2); }
      // Ventilador.
      if (grabAire) { grabAire.ajustar(2.5 * m.ventilador.volumen, m.ventilador.corteHz); gAire.gain.setTargetAtTime(0, t, 0.3); profAire.gain.setTargetAtTime(0, t, 0.3); }
      else { gAire.gain.setTargetAtTime(m.ventilador.volumen, t, 0.3); profAire.gain.setTargetAtTime(m.ventilador.volumen * 0.35, t, 0.3); fAire.frequency.setTargetAtTime(m.ventilador.corteHz, t, 0.3); }
      ritmoGotas = m.goteoPorSegundo;
    },
    avanzar(segundos) {
      if (parado || segundos <= 0 || ritmoGotas <= 0) return;
      acumulado += segundos * ritmoGotas;
      let programadas = 0;
      while (acumulado >= 1 && programadas < 6) {
        acumulado -= 1; programadas++;
        if (muestras?.una(MUESTRAS_INVERNADERO.gota, { volumen: 0.25 + (nGota % 3) * 0.08 })) { nGota++; continue; }
        const hzGota = 880 + (nGota % 5) * 130;
        // Las gotas caen espaciadas dentro del tramo, sin ritmo fijo [D].
        const cuando = ahora() + ((nGota * 0.37) % 1) * Math.min(segundos, 0.5);
        nota(ctx, salida, { hz: hzGota, hasta: hzGota * 0.55, en: cuando, dura: 0.09, volumen: 0.07, onda: "sine", ataque: 0.002 });
        nGota++;
      }
      if (acumulado > 6) acumulado = 0;
    },
    parar() {
      if (parado) return;
      parado = true;
      salida.gain.setTargetAtTime(0, ahora(), 0.1);
      for (const f of fuentes) { try { f.stop(ahora() + 0.5); } catch { /* ya parada */ } }
      for (const l of Object.values(lazos)) l?.parar();
    },
  };
}
