/**
 * Legs over any ground: flat, on a slope, over stones or up a stair. Three rules keep them those of a person:
 * a foot that is down stays where it landed, and lands only where the whole sole fits; a foot in the air is told in the frame of the body, leaves the ground with the
 * speed it had and clears whatever is on its way; and the hips go where both legs can reach, so that no knee is ever asked for what it cannot do.
 */
import { Vector3 } from "three";
import type { Esqueleto, Lado } from "./esqueleto";
import { parte, pierna, type Modo } from "./marcha";

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
const suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * u * (u * (6 * u - 15) + 10); };
const entre = (a: number, b: number, t: number) => a + (b - a) * t;
const tope = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The boot from the ankle, in metres: tip, heel, and where the pivots of the roll are. */
const PUNTA = -.140, TALON = .055, ANCHA = .036;
/** A sole does not rest on two heights further apart than this. */
const PAREJO = .030;
/** How far a knee bends before the calf meets the thigh, as the shortest hip to ankle over the length of the leg. */
const CORTA = .495, LARGA = .9985;

export interface Pie {
  lado: Lado; s: 1 | -1;
  /** Ground under the ankle when the sole lies flat. */ ancla: Vector3;
  rumbo: number; vuela: boolean; /** Share of the swing already done. */ u: number;
  /** Positive on the ball of the foot, negative on the heel. */ cabeceo: number;
  tobillo: Vector3;
  /** Where it left from: across the ground from the body, and height in the world. */ de: Vector3; deCabeceo: number; deSuelo: number;
  /** Where it will land, as chosen, and as the leg follows that choice. */ meta: Vector3; va: Vector3; elegida: boolean; nueva: boolean;
  /** Whether the heel comes to stand out over an edge, from 0 to 1: then the foot comes down on its sole, not on its heel. */ borde: number;
  /** Extra height that clears what is on the way. */ alza: number; /** Seconds until it lands. */ falta: number; /** Seconds that were taken from its flight and it has not yet given up. */ tarda: number;
  deRumbo: number; metaRumbo: number; /** Where it left from, in the world. */ sale: Vector3; /** How much further than it wished it must land, to find room. */ corrige: number; /** Extra lift of the heel, so that the leg reaches. */ empina: number; /** Bend of the knee in the last frame, or -1. */ dobla: number; /** Slope of the ground along the foot: the sole lies on it. */ pende: number; metaPende: number; /** How far it goes out of its way round the other leg. */ rodea: number;
  /** Hip joint of this leg in the last frame, in the world. */ cadera: Vector3; /** How the leg left the ground: angle from the vertical, length and side. */ deAngulo: number; deLargo: number; deLado: number;
  /** What kind of step it is, and how much of its time on the ground has gone. */ modo: Modo; lleva: number; /** How far the shin leaned ahead in the last frame. */ canilla: number; atras: boolean; /** Pitch of the sole as it lands. */ llega: number; /** How far it is held back by an edge (or pushed on by the one it leaves). */ espera: number;
}

export class Piernas {
  readonly pies: [Pie, Pie];
  readonly largo: number;
  private readonly muslo: number;
  private readonly canilla: number;
  readonly tobillo: number;
  /** Height of the ground at a place of the world; without it the ground is flat and at zero. */
  suelo: ((x: number, z: number) => number) | null = null;
  /** Whether something solid stands at a place of the world: no foot goes there. */
  estorbo: ((x: number, z: number) => boolean) | null = null;
  constructor(private readonly e: Esqueleto) {
    this.muslo = e.largo("musloD", "piernaD"); this.canilla = e.largo("piernaD", "pieD"); this.largo = this.muslo + this.canilla;
    this.tobillo = e.R("pieD").y;
    const pie = (lado: Lado, s: 1 | -1): Pie => ({ lado, s, ancla: new Vector3(), rumbo: 0, vuela: false, u: 1, cabeceo: 0, tobillo: new Vector3(), de: new Vector3(), deCabeceo: 0, deSuelo: 0, meta: new Vector3(), va: new Vector3(), elegida: false, nueva: true, borde: 0, alza: 0, falta: 0, tarda: 0, deRumbo: 0, metaRumbo: 0, sale: new Vector3(), corrige: 0, empina: 0, dobla: -1, pende: 0, metaPende: 0, rodea: 0, cadera: new Vector3(), deAngulo: NaN, deLargo: 0, deLado: 0, modo: { andar: 1, trotar: 0, atras: 0, subir: 0, bajar: 0 }, canilla: 0, lleva: 0, atras: false, llega: 0, espera: 0 });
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
      if (s < .22) continue; const aqui = entre(1.1, .425, tope((s - .22) / .30, 0, 1)); v = Math.min(v, Math.sqrt(aqui * aqui + 2 * frena * Math.max(0, d - .24)));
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
    p.x += s * mejor; p.z += c * mejor; const y = suelo(p.x, p.z);
    // Coming down, the heel leaves the edge behind it clear: the tip can stand out over the next one.
    if (otro !== null && otro - y > .08) for (let k = 0; k < 4 && suelo(p.x - s * .009, p.z - c * .009) === y && suelo(p.x + s * (PUNTA * .62 - .009), p.z + c * (PUNTA * .62 - .009)) > y - PAREJO; k++) { p.x -= s * .009; p.z -= c * .009; }
    return p.setY(y);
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
  /** A foot that carries: `u` is how much of its time on the ground has gone. The sole rolls as the one of a person does. */
  rodar(p: Pie, dt: number, u: number, v: number): void {
    p.lleva = u; // The sole rolls as theirs does; and before the ankle folds more than an ankle can, the heel comes up.
    const q = tope(this.talon(p, pierna(p.modo, true, u).pie) * Math.min(1, v / .45), Math.min(.84, p.canilla - DORSO), Math.max(0, p.canilla + PLANTA));
    p.cabeceo -= p.empina; p.cabeceo += tope((q - p.cabeceo) * (1 - Math.exp(-dt * 40)), -11 * dt, 11 * dt); this.sobre(p, p.ancla, p.rumbo, p.cabeceo, p.tobillo);
  }
  private talon(p: Pie, pie: number): number { return pie < 0 ? pie * (1 - p.borde) : pie; }
  quieto(p: Pie, dt: number): void { p.cabeceo = (p.cabeceo - p.empina) * Math.exp(-dt * 9); this.sobre(p, p.ancla, p.rumbo, p.cabeceo, p.tobillo); }
  /** Nobody turns with a foot nailed down: past what the hip gives, it turns on the ball. */
  girar(p: Pie, dt: number, rumbo: number, hasta: number): void {
    const d = Math.atan2(Math.sin(rumbo - p.rumbo), Math.cos(rumbo - p.rumbo)); if (Math.abs(d) <= hasta) return;
    const b = this.bola(p); p.ancla.x += Math.sin(p.rumbo) * b; p.ancla.z += Math.cos(p.rumbo) * b; p.rumbo += Math.sign(d) * Math.min(Math.abs(d) - hasta, 5 * dt); p.ancla.x -= Math.sin(p.rumbo) * b; p.ancla.z -= Math.cos(p.rumbo) * b;
  }

  // --- in the air -------------------------------------------------------------------------------------------------------
  soltar(p: Pie, pos: Vector3): void {
    p.vuela = true; p.u = 0; p.elegida = false; p.nueva = true; p.alza = p.empina = p.rodea = p.espera = 0; p.deCabeceo = p.cabeceo; p.deRumbo = p.rumbo; p.deSuelo = p.ancla.y; p.de.set(p.tobillo.x - pos.x, p.tobillo.y, p.tobillo.z - pos.z); p.sale.copy(p.tobillo); p.deAngulo = NaN;
  }
  /** One moment of a swing that lasts `dura` and has `falta` left. `adonde` is where the foot would like to land. */
  volar(p: Pie, dt: number, pos: Vector3, vel: Vector3, rumbo: number, dura: number, falta: number, adonde: Vector3, v: number): void {
    // When the other foot leaves before its time, this one has suddenly less left to fly: it hears of it little by little, or it would leap forward.
    if (p.u < .001 || p.nueva) p.tarda = 0; else { const salta = p.falta - dt - falta; if (salta > .02) p.tarda += salta; p.tarda *= Math.exp(-dt * 9); } p.falta = falta; falta += p.tarda * tope(falta / .14, 0, 1); this.pos.copy(pos);
    // Where the ground has steps it makes up its mind half way; on even ground it follows her to the end.
    if (!p.elegida) {
      const otro = this.pies[p.lado === "I" ? 1 : 0]; this.aSuLado(p, p.meta.copy(adonde), rumbo); /* With both in the air, running, it counts from where the other one is about to land: without that she reached for the second tread. */ this.pisada(p.meta, rumbo, otro.vuela ? (otro.nueva ? null : otro.meta.y) : otro.ancla.y); p.metaRumbo = rumbo; p.metaPende = this.cae(p.meta, rumbo); if (p.nueva) { p.va.copy(p.meta); p.nueva = false; }
      p.corrige = Math.hypot(p.meta.x - adonde.x, p.meta.z - adonde.z) < 1e-6 ? 0 : -((p.meta.x - adonde.x) * Math.sin(rumbo) + (p.meta.z - adonde.z) * Math.cos(rumbo));
      if (p.u > (Math.abs(p.corrige) > .012 || this.quiebra(p.sale, p.deSuelo, p.meta) > .035 ? .24 : .92)) p.elegida = true;
    }
    p.va.lerp(p.meta, 1 - Math.exp(-dt * Math.max(20, 6 / Math.max(.02, falta)))); p.rumbo = p.deRumbo + (p.metaRumbo - p.deRumbo) * suave(p.u * 1.1);
    p.pende += (p.metaPende - p.pende) * (1 - Math.exp(-dt * 12));
    if (this.suelo) p.borde += ((this.suelo(p.meta.x + Math.sin(p.metaRumbo) * TALON, p.meta.z + Math.cos(p.metaRumbo) * TALON) < p.meta.y - PAREJO ? 1 : 0) - p.borde) * (1 - Math.exp(-dt * 14)); else p.borde = 0;
    const u = p.u, sube = p.va.y - p.deSuelo, // Those people went up two risers with each foot; to go up only one, at the first and at the last, half of it is enough.
      escalon = tope((this.quiebra(p.sale, p.deSuelo, p.va) - .024) / .024, 0, 1) * tope(Math.abs(sube) / (DOBLE * this.largo), .25, 1), rapido = suave((v - 1.0) / .7);
    // What kind of step it is, told to the leg little by little.
    { const m = p.modo, k = 1 - Math.exp(-dt * 11), llano = 1 - escalon; m.subir += ((sube > 0 ? escalon : 0) - m.subir) * k; m.bajar += ((sube < 0 ? escalon : 0) - m.bajar) * k; m.trotar += ((p.atras ? 0 : llano * rapido) - m.trotar) * k; m.atras += ((p.atras ? llano : 0) - m.atras) * k; m.andar = Math.max(0, 1 - m.subir - m.bajar - m.trotar - m.atras); }
    const sn = Math.sin(rumbo), cs = Math.cos(rumbo), ante = (x: number, z: number) => -(x * sn + z * cs), lado = (x: number, z: number) => x * cs - z * sn;
    p.atras = v > .1 && ante(vel.x, vel.z) < -.1 * v;
    // The leg swings from the hip as a leg does: these are its angles at this moment, those it left the ground with and those it will come to it with.
    const L1 = this.muslo, L2 = this.canilla, polar = (w: number) => { const q = pierna(p.modo, false, w), x = L1 * Math.sin(q.muslo) + L2 * Math.sin(q.muslo - q.rodilla), y = L1 * Math.cos(q.muslo) + L2 * Math.cos(q.muslo - q.rodilla); return { a: Math.atan2(x, y), l: Math.hypot(x, y), pie: q.pie, tobillo: q.tobillo }; };
    const Hx = p.cadera.x + vel.x * dt, Hz = p.cadera.z + vel.z * dt, Hy = p.cadera.y, h = polar(u), h0 = polar(0), h1 = polar(1), paso = Math.min(1, v / .45), llega = this.talon(p, h1.pie) * paso;
    p.llega = llega;
    if (Number.isNaN(p.deAngulo)) { const dx = p.sale.x - p.cadera.x, dz = p.sale.z - p.cadera.z, dy = Hy - p.sale.y, x = ante(dx, dz); p.deAngulo = Math.atan2(x, dy); p.deLargo = Math.hypot(x, dy); p.deLado = lado(dx, dz); }
    const fin = this.sobre(p, p.va, p.metaRumbo, llega, _f), tx = fin.x - vel.x * falta - Hx, tz = fin.z - vel.z * falta - Hz, ty = Hy - fin.y, tn = ante(tx, tz), a1 = Math.atan2(tn, ty), l1 = Math.hypot(tn, ty);
    const abre = h1.a - h0.a, hecho = parte(p.modo, u), ancho = tope(Math.abs(a1 - p.deAngulo) / Math.max(.2, Math.abs(abre)), .38, 1), encoge = Math.max(0, entre(h0.l, h1.l, u) - h.l);
    const an = p.deAngulo + (a1 - p.deAngulo) * hecho, la = Math.max(.30 * this.largo, entre(p.deLargo, l1, suave(u)) - encoge * entre(ancho, 1, .75 * p.modo.trotar)), de = entre(p.deLado, lado(tx, tz), suave(u)), av = la * Math.sin(an);
    p.tobillo.set(Hx - sn * av + cs * de, Hy - la * Math.cos(an), Hz - cs * av - sn * de);
    // The foot is held as theirs, as far as an ankle gives from this shin.
    p.cabeceo = tope(entre(p.deCabeceo, this.talon(p, h.pie) * paso, suave(u / .30)), p.canilla - DORSO, p.canilla + PLANTA);
    // The ground only lifts it where it would touch: under the tip, the ball and the heel, and a little ahead of them.
    {
      const suelo = (x: number, z: number) => this.piso(x, z), co = Math.cos(p.cabeceo), si = Math.sin(p.cabeceo), r = p.rumbo, sr = Math.sin(r), cr = Math.cos(r), mira = (.055 + .045 * p.modo.subir) * (1 - suave((u - .55) / .25)), holgura = .020 * Math.sin(Math.PI * u); let falta1 = 0; const bajo = suelo(p.tobillo.x, p.tobillo.z);
      // Before a step the foot first gathers behind it, and rises as the knee bends.
      for (const z of [entre(PUNTA * .5, PUNTA, suave(u / .35)), PUNTA * .5, TALON]) { const y = p.tobillo.y - this.tobillo * co + z * si, w = z * co, x0 = p.tobillo.x + sr * w, z0 = p.tobillo.z + cr * w; const g = Math.max(suelo(x0, z0), mira > .004 ? suelo(x0 - sr * mira, z0 - cr * mira) : -9), sobra = g + holgura - y; falta1 = Math.max(falta1, g - bajo > .05 ? sobra * suave((u - .10) / .34) : sobra); }
      p.alza += (falta1 - p.alza) * (1 - Math.exp(-dt * (falta1 > p.alza ? 60 : 9))); p.tobillo.y += p.alza * (1 - suave((u - .86) / .14));
    }
    // Whatever is left between the swing and the place it goes to is given back at the end.
    { const k = suave((u - .55) / .45); if (k > 0) { this.sobre(p, p.va, p.metaRumbo, p.cabeceo, fin); const rx = fin.x - vel.x * falta, rz = fin.z - vel.z * falta; p.tobillo.x += (rx - p.tobillo.x) * k * k * k; p.tobillo.z += (rz - p.tobillo.z) * k * k * k; p.tobillo.y += (fin.y - p.tobillo.y) * k * k * k; } }
    // An edge is not gone through: the tip waits in front of it, and the heel leaves it behind, until the foot is high enough.
    if (this.suelo && u < .985) {
      const r = p.rumbo, sr = Math.sin(r), cr = Math.cos(r), co = Math.cos(p.cabeceo), si = Math.sin(p.cabeceo), choca = (w: number) => { const d = w * co, g = this.suelo!(p.tobillo.x + sr * d, p.tobillo.z + cr * d); return g - (p.tobillo.y - this.tobillo * co + w * si) > .012 && g - this.suelo!(p.tobillo.x, p.tobillo.z) > .05; };
const x = p.tobillo.x, z = p.tobillo.z; let k = 0, n = 0; while (k < 18 && choca(PUNTA)) { p.tobillo.x += sr * .010; p.tobillo.z += cr * .010; k++; } if (!k) while (n < 18 && choca(TALON)) { p.tobillo.x -= sr * .010; p.tobillo.z -= cr * .010; n++; }
      // It waits at once and lets go little by little.
      const pide = k * .010 - n * .010; p.espera = Math.abs(pide) > Math.abs(p.espera) && pide * p.espera >= 0 ? pide : pide + (p.espera - pide) * Math.exp(-dt * 13); p.tobillo.x = x + sr * p.espera; p.tobillo.z = z + cr * p.espera;
    }
    // It goes round the leg that stands, never through it.
    { const o = this.pies[p.lado === "I" ? 1 : 0]; { const c = Math.cos(rumbo), s = Math.sin(rumbo), dx = p.tobillo.x - o.tobillo.x, dz = p.tobillo.z - o.tobillo.z, cerca = 1 - suave(Math.abs(dx * s + dz * c) / .19), falta = o.vuela ? 0 : Math.max(0, .092 * cerca - (dx * c - dz * s) * p.s); p.rodea += (falta - p.rodea) * (1 - Math.exp(-dt * (falta > p.rodea ? 30 : 11))); if (p.rodea > 1e-4) { p.tobillo.x += c * p.s * p.rodea; p.tobillo.z -= s * p.s * p.rodea; } } }
  }
  /** It touches the ground, there where it is. */
  posar(p: Pie): void { p.vuela = false; p.ancla.copy(p.meta); p.rumbo = p.metaRumbo; p.u = 1; p.empina = p.lleva = 0; }

  /** How high the leg that carries holds the hip over its ankle: the knee bends and straightens as the one of a person does in that kind of step, `d` metres to a side. */
  sosten(p: Pie, d: number, v: number): number {
    const k = pierna(p.modo, true, p.lleva).rodilla * Math.max(p.modo.subir + p.modo.bajar, Math.min(1, v / .6)), c2 = this.muslo ** 2 + this.canilla ** 2 + 2 * this.muslo * this.canilla * Math.cos(Math.max(.07, k));
    return Math.sqrt(Math.max((.35 * this.largo) ** 2, c2 - d * d));
  }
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
/** How far each foot of those people went up or down, as a share of the leg. */
const DOBLE = .47;
/** How far an ankle folds towards the shin and away from it: what those people did going down a stair, and going up it. */
const DORSO = .60, PLANTA = .75;
/** Radians each second: a knee at a run. */
const RAPIDA = 17;
const _p = new Vector3(), _f = new Vector3(), _g = new Vector3();
