/**
 * How a house of cloth fills. It comes folded between two rigid ends, as NASA's BEAM did (2016): there the valve was opened 25 times, in short bursts, and the
 * waits between them let the cloth give way. Here too: air raises the pressure at once, but the folds open at their own pace; when they do there is more room and the
 * pressure falls. Who never lets go of the lever only makes the relief valve blow.
 * Pressures are shares of the one the house works at; lengths are metres.
 */
export const PLIEGUES = 16, PASO = 4.6 / PLIEGUES, PLEGADO = .055, FRENTE = 2.3;
/** The windows have a stiff frame: the folds they take can never close. */
const VENTANA = [6, 7, 8] as const;
export const ALIVIO = 1.16, CIERRA = .72, TRABAJO = .80, ESFERA = 1.28;
/** Air per second with the lever down, and how fast a fold can open. */
const CAUDAL = .125, CEDE = .46, TAPAS = .30;

export class Inflado {
  /** How open each fold is, 0 to 1, from the door to the far end. */
  readonly abre: number[] = Array.from({ length: PLIEGUES }, (_, i) => ((VENTANA as readonly number[]).includes(i) ? 1 : 0));
  /** Pressure at which each one gives way: the cloth was packed by hand, and no two are alike. */
  readonly pide = this.abre.map((_, i) => .44 + .24 * ((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1 + 1) % 1);
  aire = .10; /** Seconds the valve has been open, and times. */ abierta = 0; soplos = 0; sopla = false; private antes = false; private turno = [4, 11, 2, 13, 9, 0, 15, 5, 12, 3, 10, 1, 14] as number[]; private activos: number[] = [];
  /** Length of the soft part. */
  get largo(): number { return this.abre.reduce((s, a) => s + PLEGADO + (PASO - PLEGADO) * a, 0); }
  get sitio(): number { return TAPAS + this.largo / (PLIEGUES * PASO); }
  get presion(): number { return this.aire / this.sitio; }
  /** Where the needle points, 0 to 1; over .8 it is red. */
  get aguja(): number { return Math.min(1, this.presion / ESFERA); }
  get estirada(): number { return (this.largo - PLEGADO * PLIEGUES) / ((PASO - PLEGADO) * PLIEGUES); }
  get llena(): boolean { return this.abre.every((a) => a >= 1) && this.presion >= TRABAJO; }
  /** One moment with the lever down or up. Tells how many folds have just opened. */
  paso(dt: number, palanca: boolean): number {
    const pasa = palanca && !this.sopla; let abiertos = 0;
    if (pasa) { this.aire += CAUDAL * dt; this.abierta += dt; if (!this.antes) this.soplos++; } this.antes = pasa;
    if (this.presion > ALIVIO) this.sopla = true;
    if (this.sopla) { this.aire -= .42 * dt * this.sitio; if (this.presion < CIERRA) this.sopla = false; }
    // Two folds at most give way at a time; the others wait their turn.
    while (this.activos.length < 2 && this.turno.length) this.activos.push(this.turno.shift()!);
    this.activos = this.activos.filter((i) => {
      const f = this.presion - this.pide[i]!; if (f > 0) this.abre[i] = Math.min(1, this.abre[i]! + Math.min(CEDE, .16 + f * 1.4) * dt);
      if (this.abre[i]! < 1) return true; abiertos++; return false;
    });
    return abiertos;
  }
  /** Where each strap hoop is along the house, from the door to the far end (17 of them). */
  aros(salida: number[] = []): number[] { let z = FRENTE; salida[0] = z; this.abre.forEach((a, i) => { z -= PLEGADO + (PASO - PLEGADO) * a; salida[i + 1] = z; }); return salida; }
}
