/**
 * Legs over any ground: flat, on a slope, over stones or up a stair. Three rules keep them those of a person:
 * a foot that is down stays where it landed, and lands only where the whole sole fits; a foot in the air is told in the frame of the body, leaves the ground with the
 * speed it had and clears whatever is on its way; and the hips go where both legs can reach, so that no knee is ever asked for what it cannot do.
 */
import { Vector3 } from "three";
import type { Esqueleto, Lado } from "./esqueleto";

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
const suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * u * (u * (6 * u - 15) + 10); };
const entre = (a: number, b: number, t: number) => a + (b - a) * t;
const tope = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The boot from the ankle, in metres: tip, heel, and where the pivots of the roll are. */
const PUNTA = -.140, TALON = .055, ANCHA = .036;
/** A sole does not rest on two heights further apart than this. */
const PAREJO = .030;
/** How far a knee bends before the calf meets the thigh, as the shortest hip to ankle over the length of the leg. */
const CORTA = .54, LARGA = .994;

export interface Pie {
  lado: Lado; s: 1 | -1;
  /** Ground under the ankle when the sole lies flat. */ ancla: Vector3;
  rumbo: number; vuela: boolean; /** Share of the swing already done. */ u: number;
  /** Positive on the ball of the foot, negative on the heel. */ cabeceo: number;
  tobillo: Vector3;
  /** Where it left from: across the ground from the body, and height in the world. */ de: Vector3; deCabeceo: number; deSuelo: number;
  /** Where it will land, as chosen, and as the leg follows that choice. */ meta: Vector3; va: Vector3; elegida: boolean; nueva: boolean;
  /** Extra height that clears what is on the way. */ alza: number; /** Seconds until it lands. */ falta: number;
  deRumbo: number; metaRumbo: number; /** Where it left from, in the world. */ sale: Vector3; /** How much further than it wished it must land, to find room. */ corrige: number; /** Extra lift of the heel, so that the leg reaches. */ empina: number; /** Bend of the knee in the last frame, or -1. */ dobla: number; /** Slope of the ground along the foot: the sole lies on it. */ pende: number; metaPende: number; /** How far it goes out of its way round the other leg. */ rodea: number;
}

export class Piernas {
  readonly pies: [Pie, Pie];
  readonly largo: number;
  readonly tobillo: number;
  /** Height of the ground at a place of the world; without it the ground is flat and at zero. */
  suelo: ((x: number, z: number) => number) | null = null;
  /** Whether something solid stands at a place of the world: no foot goes there. */
  estorbo: ((x: number, z: number) => boolean) | null = null;
  constructor(private readonly e: Esqueleto) {
    this.largo = e.largo("musloD", "piernaD") + e.largo("piernaD", "pieD");
    this.tobillo = e.R("pieD").y;
    const pie = (lado: Lado, s: 1 | -1): Pie => ({ lado, s, ancla: new Vector3(), rumbo: 0, vuela: false, u: 1, cabeceo: 0, tobillo: new Vector3(), de: new Vector3(), deCabeceo: 0, deSuelo: 0, meta: new Vector3(), va: new Vector3(), elegida: false, nueva: true, alza: 0, falta: 0, deRumbo: 0, metaRumbo: 0, sale: new Vector3(), corrige: 0, empina: 0, dobla: -1, pende: 0, metaPende: 0, rodea: 0 });
    this.pies = [pie("I", -1), pie("D", 1)];
  }
  piso(x: number, z: number): number { return this.suelo ? this.suelo(x, z) : 0; }
  /** Ground under the body: the mean along a step, so that a stair is felt as a slope. */
  media(x: number, z: number, rumbo: number): number {
    if (!this.suelo) return 0; const s = Math.sin(rumbo), c = Math.cos(rumbo); let v = 0;
    for (let k = -4; k <= 4; k++) { const d = k * .0587; v += this.suelo(x + s * d, z + c * d) * (Math.abs(k) === 4 ? .5 : 1); }
    return v / 8;
  }
  /** Whether a body fits all the way along a direction. */
  private libre(x: number, z: number, dx: number, dz: number, hasta: number): boolean {
    const choca = this.estorbo!; for (let d = .10; d <= hasta; d += .06) for (const w of [0, -MEDIO, MEDIO]) if (choca(x + dx * d - dz * w, z + dz * d + dx * w)) return false; return true;
  }
  /** The way she really takes: straight on, or the nearest one that goes round what is in front, as anyone does at a door. Null when there is none: she stops. */
  camino(x: number, z: number, dx: number, dz: number, salida: Vector3): Vector3 | null {
    if (!this.estorbo || this.libre(x, z, dx, dz, .70)) return salida.set(dx, 0, dz);
    for (const a of [.2, .4, .6, .8, 1, 1.2, 1.4]) for (const s of [this.lado, -this.lado]) { const c = Math.cos(a * s), n = Math.sin(a * s), ex = dx * c + dz * n, ez = dz * c - dx * n; if (this.libre(x, z, ex, ez, .46)) { this.lado = s; return salida.set(ex, 0, ez); } }
    return null;
  }
  private lado = 1;
  /** The most speed with which she can come to the ground ahead: a stair is climbed one tread at a time, and she slows down before it. */
  prudente(x: number, z: number, dx: number, dz: number, frena: number): number {
    let v = Infinity; const choca = this.estorbo;
    // Nobody runs into a wall: she slows down to touch it at a walk.
    if (choca) for (let d = .12; d <= 1.7; d += .09) if (choca(x + dx * d, z + dz * d) || choca(x + dx * d - dz * .19, z + dz * d + dx * .19) || choca(x + dx * d + dz * .19, z + dz * d - dx * .19)) { v = Math.max(.40, Math.sqrt(2 * frena * Math.max(0, d - .36))); break; }
    if (!this.suelo) return v;
    for (let d = 0; d <= 1.6; d += .16) {
      const s = Math.abs(this.suelo(x + dx * (d + .24), z + dz * (d + .24)) - this.suelo(x + dx * (d - .24), z + dz * (d - .24))) / .48;
      if (s < .22) continue; const aqui = entre(1.1, .395, tope((s - .22) / .30, 0, 1)); v = Math.min(v, Math.sqrt(aqui * aqui + 2 * frena * Math.max(0, d - .24)));
    }
    return v;
  }
  /** Moves a place along the foot to the nearest one where heel, ankle and tip rest at the same height. */
  pisada(p: Vector3, rumbo: number, otro: number | null = null): Vector3 {
    if (!this.suelo) return p.setY(0); const choca = this.estorbo, s = Math.sin(rumbo), c = Math.cos(rumbo), suelo = this.suelo; let mejor = 0, nota = Infinity;
    for (let k = 0; k <= 46; k++) {
      const d = (k & 1 ? 1 : -1) * Math.ceil(k / 2) * .012, x = p.x + s * d, z = p.z + c * d, a = suelo(x, z), en = (w: number, u: number) => suelo(x + s * w + c * u, z + c * w - s * u) - a, punta = PUNTA - .007, talon = TALON + .007,
        // Nothing of the boot may be in what is higher; over an edge, the tip and the heel may stand out a little.
        alto = Math.max(en(punta, 0), en(talon, 0), en(PUNTA * .7, ANCHA), en(PUNTA * .7, -ANCHA), -en(punta * .70, 0), -en(talon * .6, 0), -en(PUNTA * .6, ANCHA), -en(PUNTA * .6, -ANCHA)), dentro = !!choca && (choca(x + s * PUNTA, z + c * PUNTA) || choca(x, z));
      // One step at a time: never two treads over the foot that stays.
      const lejos = otro === null ? 0 : Math.max(0, Math.abs(a - otro) - .20), n = Math.max(0, alto - PAREJO) * 8 + lejos * 20 + Math.abs(d) + (dentro ? 50 : 0); if (n < nota) { nota = n; mejor = d; } if (alto <= PAREJO && lejos === 0 && !dentro) break;
    }
    p.x += s * mejor; p.z += c * mejor; return p.setY(suelo(p.x, p.z));
  }
  /** How far the ground between two places leaves the straight line that joins them: a slope does not, a step does. */
  private quiebra(a: Vector3, ya: number, b: Vector3): number {
    if (!this.suelo) return 0; let v = 0; for (let k = 1; k < 8; k++) { const t = k / 8; v = Math.max(v, Math.abs(this.suelo(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) - ya - (b.y - ya) * t)); } return v;
  }
  /** Each foot on its own side: however she turns, one never lands on the other nor crosses it. */
  private aSuLado(p: Pie, m: Vector3, rumbo: number): void {
    const o = this.pies[p.lado === "I" ? 1 : 0], q = o.vuela ? o.va : o.ancla, c = Math.cos(rumbo), s = Math.sin(rumbo), dx = m.x - q.x, dz = m.z - q.z, lado = (dx * c - dz * s) * p.s, largo = Math.abs(dx * s + dz * c), quiere = largo < .24 ? .092 : .060, falta = quiere - lado;
    if (falta > 0) { m.x += c * p.s * falta; m.z -= s * p.s * falta; }
    // Beside a wall or a rail, as near to the middle as it takes.
    const choca = this.estorbo; if (choca) for (let k = 0; k < 14 && choca(m.x + c * p.s * .046, m.z - s * p.s * .046) && !choca(this.pos.x, this.pos.z); k++) { m.x -= c * p.s * .014; m.z += s * p.s * .014; }
  }
  /** Slope under a sole that lies there. */
  cae(p: Vector3, rumbo: number): number { if (!this.suelo) return 0; const s = Math.sin(rumbo), c = Math.cos(rumbo), h = this.suelo(p.x + s * TALON, p.z + c * TALON) - this.suelo(p.x + s * PUNTA * .8, p.z + c * PUNTA * .8); return Math.abs(h) > PAREJO * 1.4 ? 0 : Math.atan2(h, TALON - PUNTA * .8); }
  /** Ankle over a sole that rolls on its heel or on its ball. */
  sobre(p: Pie, ancla: Vector3, rumbo: number, cabeceo: number, salida: Vector3): Vector3 {
    const piv = cabeceo < 0 ? _p.set(0, 0, TALON) : _p.set(0, .022, this.bola(p));
    return salida.set(0, this.tobillo, 0).sub(piv).applyAxisAngle(X, -cabeceo).add(piv).applyAxisAngle(X, -p.pende).applyAxisAngle(Y, rumbo).add(ancla);
  }
  /** Where the body is. */ readonly pos = new Vector3();
  private bola(p: Pie): number { return this.e.R(`punta${p.lado}`).z - this.e.R(`pie${p.lado}`).z; }

  // --- on the ground --------------------------------------------------------------------------------------------------
  /** A foot that carries: `u` is how much of its time on the ground has gone. */
  rodar(p: Pie, dt: number, u: number, v: number, llano: number): void {
    const talon = -.36 * Math.min(1, v / .5) * (1 - suave(u / .18)) * llano, punta = .92 * Math.min(1, v / .45) * suave((u - .52) / .48);
    p.cabeceo -= p.empina; p.cabeceo += (talon + punta - p.cabeceo) * (1 - Math.exp(-dt * 26)); this.sobre(p, p.ancla, p.rumbo, p.cabeceo, p.tobillo);
  }
  quieto(p: Pie, dt: number): void { p.cabeceo = (p.cabeceo - p.empina) * Math.exp(-dt * 9); this.sobre(p, p.ancla, p.rumbo, p.cabeceo, p.tobillo); }
  /** Nobody turns with a foot nailed down: past what the hip gives, it turns on the ball. */
  girar(p: Pie, dt: number, rumbo: number, hasta: number): void {
    const d = Math.atan2(Math.sin(rumbo - p.rumbo), Math.cos(rumbo - p.rumbo)); if (Math.abs(d) <= hasta) return;
    const b = this.bola(p); p.ancla.x += Math.sin(p.rumbo) * b; p.ancla.z += Math.cos(p.rumbo) * b; p.rumbo += Math.sign(d) * Math.min(Math.abs(d) - hasta, 5 * dt); p.ancla.x -= Math.sin(p.rumbo) * b; p.ancla.z -= Math.cos(p.rumbo) * b;
  }

  // --- in the air -------------------------------------------------------------------------------------------------------
  soltar(p: Pie, pos: Vector3): void {
    p.vuela = true; p.u = 0; p.elegida = false; p.nueva = true; p.alza = p.empina = p.rodea = 0; p.deCabeceo = p.cabeceo; p.deRumbo = p.rumbo; p.deSuelo = p.ancla.y; p.de.set(p.tobillo.x - pos.x, p.tobillo.y, p.tobillo.z - pos.z); p.sale.copy(p.tobillo);
  }
  /** One moment of a swing that lasts `dura` and has `falta` left. `adonde` is where the foot would like to land. */
  volar(p: Pie, dt: number, pos: Vector3, vel: Vector3, rumbo: number, dura: number, falta: number, adonde: Vector3, v: number): void {
    p.falta = falta; this.pos.copy(pos);
    // Where the ground has steps it makes up its mind half way; on even ground it follows her to the end.
    if (!p.elegida) {
      const otro = this.pies[p.lado === "I" ? 1 : 0]; this.aSuLado(p, p.meta.copy(adonde), rumbo); this.pisada(p.meta, rumbo, otro.vuela ? null : otro.ancla.y); p.metaRumbo = rumbo; p.metaPende = this.cae(p.meta, rumbo); if (p.nueva) { p.va.copy(p.meta); p.nueva = false; }
      p.corrige = Math.hypot(p.meta.x - adonde.x, p.meta.z - adonde.z) < 1e-6 ? 0 : -((p.meta.x - adonde.x) * Math.sin(rumbo) + (p.meta.z - adonde.z) * Math.cos(rumbo));
      if (p.u > (Math.abs(p.corrige) > .012 || this.quiebra(p.sale, p.deSuelo, p.meta) > .035 ? .24 : .92)) p.elegida = true;
    }
    p.va.lerp(p.meta, 1 - Math.exp(-dt * Math.max(20, 6 / Math.max(.02, falta)))); p.rumbo = p.deRumbo + (p.metaRumbo - p.deRumbo) * suave(p.u * 1.1);
    p.pende += (p.metaPende - p.pende) * (1 - Math.exp(-dt * 12));
    const u = p.u, sube = p.va.y - p.deSuelo, escalon = tope((this.quiebra(p.sale, p.deSuelo, p.va) - .024) / .024, 0, 1), llano = 1 - escalon, llega = -.36 * Math.min(1, v / .5) * llano + (sube < 0 ? .30 * escalon : 0);
    const fin = this.sobre(p, p.va, p.metaRumbo, llega, _f), ex = fin.x - pos.x - vel.x * falta, ez = fin.z - pos.z - vel.z * falta, corre = Math.max(.01, Math.hypot(vel.x, vel.z)), a = -Math.min(.40, .62 * dura * corre) / corre, b = -Math.min(.06, .20 * dura * corre) / corre;
    // On even ground the foot goes with the body. On a step it goes from one tread to the other: going up, first the height and then the way; going down, the other way round.
    const via = (k: number) => suave(sube > 0 ? (k - .16) / .80 : k / .74);
    const en = (k: number, desde: number, hasta: number, w: number, sale: number, llegada: number, cuerpo: number) => { const q = k * k, r = q * k, suelto = cuerpo + (2 * r - 3 * q + 1) * desde + (r - 2 * q + k) * a * w + (3 * q - 2 * r) * hasta + (r - q) * b * w; return escalon ? entre(suelto, entre(sale, llegada, via(k)), escalon) : suelto; };
    const alto = (k: number) => entre(p.de.y, fin.y, entre(suave(k * 1.12), sube > 0 ? suave(k / .66) : suave((k - .40) / .60), escalon)), forma = (k: number) => Math.sin(Math.PI * Math.min(1, k) ** .78) ** 2;
    let pide = entre(.035 + .055 * Math.min(1.4, v), .030, escalon);
    if (this.suelo) for (let i = 1; i < 11; i++) {
      const k = i / 11; if (k < u - .05) continue; const t = falta - (1 - k) * dura, x = en(k, p.de.x, ex, vel.x, p.sale.x, fin.x, pos.x + vel.x * t), z = en(k, p.de.z, ez, vel.z, p.sale.z, fin.z, pos.z + vel.z * t), s = Math.sin(p.metaRumbo), c = Math.cos(p.metaRumbo);
      const g = Math.max(this.suelo(x, z), this.suelo(x + s * PUNTA, z + c * PUNTA), this.suelo(x + s * TALON, z + c * TALON)) + this.tobillo + .022 + .022 * escalon; pide = Math.max(pide, Math.min(.16, (g - alto(k)) / Math.max(.35, forma(k))));
    }
    p.alza = p.alza ? p.alza + (pide - p.alza) * (1 - Math.exp(-dt * 14)) : pide;
    p.tobillo.set(en(u, p.de.x, ex, vel.x, p.sale.x, fin.x, pos.x), alto(u) + p.alza * forma(u), en(u, p.de.z, ez, vel.z, p.sale.z, fin.z, pos.z));
    // It goes round the leg that stands, never through it.
    { const o = this.pies[p.lado === "I" ? 1 : 0]; { const c = Math.cos(rumbo), s = Math.sin(rumbo), dx = p.tobillo.x - o.tobillo.x, dz = p.tobillo.z - o.tobillo.z, cerca = 1 - suave(Math.abs(dx * s + dz * c) / .19), falta = o.vuela ? 0 : Math.max(0, .092 * cerca - (dx * c - dz * s) * p.s); p.rodea += (falta - p.rodea) * (1 - Math.exp(-dt * (falta > p.rodea ? 30 : 11))); if (p.rodea > 1e-4) { p.tobillo.x += c * p.s * p.rodea; p.tobillo.z -= s * p.s * p.rodea; } } }
    const medio = .10 + .10 * llano; p.cabeceo = u < .5 ? entre(p.deCabeceo, medio, suave(u / .5)) : entre(medio, llega, suave((u - .5) / .5));
  }
  /** It touches the ground, there where it is. */
  posar(p: Pie): void { p.vuela = false; p.ancla.copy(p.meta); p.rumbo = p.metaRumbo; p.u = 1; p.empina = 0; }

  // --- the hips -----------------------------------------------------------------------------------------------------------
  /** Highest the hip joint `m` may be for this ankle, both in the frame of the person. */
  techo(tobillo: Vector3, m: Vector3, largo = LARGA): number { const L = this.largo * largo, d = Math.min(.72 * L, Math.hypot(tobillo.x - m.x, tobillo.z - m.z)); return tobillo.y + Math.sqrt(L * L - d * d); }
  /** Where the hips cannot go up to, the heel comes off the ground: a foot that is left behind helps with its ankle. */
  empinar(p: Pie, dt: number, falta: (tobillo: Vector3) => number): void {
    let quiere = 0; const c0 = Math.max(0, p.cabeceo);
    if (falta(p.tobillo) > 0) { quiere = Math.max(0, .80 - c0); let a = 0, b = quiere; this.sobre(p, p.ancla, p.rumbo, c0 + b, _g); if (falta(_g) <= 0) { for (let i = 0; i < 8; i++) { const m = (a + b) / 2; this.sobre(p, p.ancla, p.rumbo, c0 + m, _g); if (falta(_g) > 0) a = m; else b = m; } quiere = b; } }
    p.empina += tope(quiere - p.empina, -5 * dt, 5 * dt); if (p.empina > 1e-4) { p.cabeceo = c0 + p.empina; this.sobre(p, p.ancla, p.rumbo, p.cabeceo, p.tobillo); }
  }
  /** A foot in the air never asks for more leg than there is, nor for less, nor for a knee that folds faster than a knee. In the frame of the person. */
  alcance(p: Pie, dt: number, tobillo: Vector3, m: Vector3): void {
    const d = _g.copy(tobillo).sub(m), l = d.length(), L = this.largo, angulo = (c: number) => 2 * Math.acos(tope(c / L, 0, 1)); let k = tope(l, L * CORTA, L * LARGA);
    if (p.vuela && dt > 0 && p.dobla >= 0) k = L * Math.cos(tope(angulo(k), p.dobla - RAPIDA * dt, p.dobla + RAPIDA * dt) / 2);
    if (p.vuela && l > 1e-6 && k !== l) tobillo.copy(m).addScaledVector(d, k / l); p.dobla = angulo(p.vuela ? k : l);
  }
}
/** Half the room a body needs, and a finger more. */
const MEDIO = .235;
/** Radians each second: a knee at a run. */
const RAPIDA = 13.5;
const _p = new Vector3(), _f = new Vector3(), _g = new Vector3();
