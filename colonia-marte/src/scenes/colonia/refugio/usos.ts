/** The other things she does with her body: sits on the bench, takes the lantern down and hangs it back, and pulls the one drawer that opens. No scene. */
import { Vector3 } from "three";
import type { Caminante } from "../../personas/andar";
import { vuelta } from "../../personas/seguir";
import { CONTENIDO } from "./alcance";
import { Andada } from "./andada";
import { rodeo } from "./lugar";
import { BOLSA, CAJON, COLUMNAS, enColumna, enRayo, LINTERNA, PUERTA, RETRETE, SENTADA, type Sitio } from "./medidas";

type Contenido = keyof typeof CONTENIDO;
export type Cosa = Contenido | "banco" | "linterna" | "cajon" | "retrete" | "puerta";
export type SucesoUso = "sienta" | "levanta" | "descuelga" | "cuelga" | "cajon" | "cierra" | "abreRetrete" | "cierraRetrete" | "sacaComida" | "guardaComida" | "sacaJuego" | "guardaJuego" | "traba" | "destraba";
export type FaseUso = "" | "va" | "gira" | "atras" | "sienta" | "sentada" | "levanta" | "sale" | "toma" | "saca" | "pone" | "tira" | "mira" | "deja";
// A weight goes in by itself with soft ends (`moverBrazo`): it is given straight, and slowly enough that no frame moves a palm 8 cm.
const RITMO = 1 / .55, DELANTE = new Vector3(0, 0, -1), ABAJO = new Vector3(0, -1, 0);
const suave = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const hacia = (v: number, a: number, paso: number) => v + Math.min(paso, Math.max(-paso, a - v));
/** Where the grip of the lantern goes while it is carried, in her frame: at her right side and a little ahead. */
export const LLEVA = new Vector3(.20, .50, -.12);
/** Where she stands for the lantern, with it in front of her right shoulder, and for the drawer, to the left of its way out. */
export const sitioLinterna = (): Sitio => { const r = 1.55, a = LINTERNA.a + .09 / r; return { x: r * Math.sin(a), z: r * Math.cos(a), rumbo: a + Math.PI }; };
export const sitioCajon = (): Sitio => { const [x, , z] = enColumna(CAJON.columna, -.23, 0, BOLSA.r - 1.63); return { x, z, rumbo: COLUMNAS[CAJON.columna]! + Math.PI }; };
/** The middle of the handle of the drawer, `sale` from 0 shut to 1 open. */
export const enMango = (sale: number, salida = new Vector3()): Vector3 => salida.set(...enColumna(CAJON.columna, CAJON.mango, CAJON.y, BOLSA.r - CAJON.frente + .022 + CAJON.saca * sale));

/** Before the wheel of the way in. */
export const sitioPuerta = (): Sitio => ({ x: 0, z: PUERTA.rueda.z - .30, rumbo: Math.PI });
export const sitioRetrete = (): Sitio => {
  const [x, , z] = enColumna(RETRETE.columna, -.28, 0, BOLSA.r - 1.57);
  return { x, z, rumbo: COLUMNAS[RETRETE.columna]! + Math.PI };
};
export function enAsaRetrete(apertura: number): Vector3 {
  const r = RETRETE, a = apertura * Math.PI / 2;
  return new Vector3(...enColumna(r.columna, r.x + r.mango, r.y + r.alto * Math.cos(a), BOLSA.r - r.frente + r.alto * Math.sin(a)));
}

/** Face the board squarely or put the pouch in front of the right shoulder. */
export function sitioContenido(c: Contenido): Sitio {
  const [x, , z] = enColumna(CAJON.columna, c === "comida" ? -.115 : .205, 0, BOLSA.r - 1.39);
  return { x, z, rumbo: COLUMNAS[CAJON.columna]! + Math.PI };
}

export class Usos {
  uso: Cosa | null = null;
  fase: FaseUso = "";
  /** The lantern: on its bracket or in her right hand, and where its grip is (the room). */
  linterna: "gancho" | "mano" = "gancho";
  readonly asa = new Vector3(...enRayo(LINTERNA.a, LINTERNA.r, LINTERNA.y));
  /** The drawer, 0 shut to 1 open. */
  cajon = 0;
  retrete = 0;
  /** How far the wheel of the way in is turned: 0 loose, 1 shut tight. */
  puerta = 0;
  /** Which way the door was last being taken: left half way, the next turn goes on with it. */
  private cerrando = true;
  /** What turning the wheel now would do: shut the door, or open it. */
  get cerraria(): boolean { return this.puerta <= 0 || this.puerta < 1 && this.cerrando; }
  /** Base centre of the item in the room. Its axes stay parallel to the drawer. */
  readonly objeto = new Vector3();
  private tomaAsa = 0;
  /** How much each hand is there, and how much of sitting there is in her, 0 to 1. */
  readonly llega = { D: 0, I: 0 };
  sentada = 0;
  private t = 0; private suelta = false; private sostiene = 0; private angulo = 0; private via = 0; private agacha = 0; private abre = true; private desde = 0;
  private readonly andada: Andada;
  constructor(private q: Caminante, private ocurre: (s: SucesoUso) => void = () => {}) { this.andada = new Andada(q); }
  get ocupada(): boolean { return this.uso !== null; }
  /** She steps nearer to the bench than her body is let to: nothing pushes her out meanwhile. */
  get arrimada(): boolean { return this.uso === "banco" && this.fase !== "va" && this.fase !== "gira"; }

  /** What could be done from here and how near it is (less is nearer), or null. With the lantern in her hand, only hanging it. */
  aMano(): { cosa: Cosa; nota: number } | null {
    if (this.uso !== null) return { cosa: this.uso, nota: -9 };
    if (this.linterna === "mano") return { cosa: "linterna", nota: -1 };
    const p = this.q.pos, mide = (s: Sitio) => Math.hypot(s.x - p.x, s.z - p.z) + .10 * (1 - Math.cos(this.q.rumbo - s.rumbo));
    let mejor: { cosa: Cosa; nota: number } | null = null; const pon = (cosa: Cosa, nota: number, hasta: number) => { if (nota < hasta && (!mejor || nota < mejor.nota)) mejor = { cosa, nota }; };
    pon("linterna", mide(sitioLinterna()), .65); pon("cajon", mide(sitioCajon()), .65); pon("retrete", mide(sitioRetrete()), .60); pon("puerta", mide(sitioPuerta()), .60); pon("banco", Math.hypot(p.x, p.z) - .84, .34);
    return mejor;
  }
  usar(): void { if (this.uso !== null) { this.suelta = true; return; } const c = this.aMano(); if (c && this.q.apoyada) this.empezar(c.cosa); }
  empezar(c: Cosa): void {
    // With the lantern in her hand there is only hanging it.
    if (this.linterna === "mano" && c !== "linterna") return;
    if (c === "comida" || c === "juego") {
      if (this.cajon < .99) return;
      this.colocar(c, 0);
    }
    this.uso = c; this.fase = "va"; this.t = this.via = 0; this.suelta = false; this.andada.reiniciar(); this.angulo = Math.atan2(this.q.pos.x, this.q.pos.z);
    this.desde = c === "retrete" ? this.retrete : c === "puerta" ? this.puerta : this.cajon; this.abre = c === "puerta" ? (this.cerrando = this.cerraria) : this.desde < .5;
  }
  /** Walking away is letting go. */
  dejar(dt: number, anda: boolean): void { this.sostiene = anda ? this.sostiene + dt : 0; if (this.uso !== null && this.sostiene > .15) this.suelta = true; }
  private fin(): void { this.uso = null; this.fase = ""; this.llega.D = this.llega.I = 0; }
  private pasa(f: FaseUso): void { this.fase = f; this.t = 0; }
  /** What her hips go back and down, in her frame. */
  private corrida(salida = new Vector3()): Vector3 { const k = suave(this.sentada); return salida.set(0, -SENTADA.caida * k, SENTADA.atras * k); }

  /** Before her pose, after the columns (which empty her hands). Writes in `pide` the way she goes and returns the heading she keeps. */
  antes(dt: number, pide: Vector3): number | undefined {
    const q = this.q; let encara: number | undefined;
    if (this.uso !== null) { this.t += dt; encara = this.uso === "banco" ? this.banco(dt, pide) : this.uso === "linterna" ? this.farol(dt, pide) : this.uso === "puerta" ? this.volante(dt, pide) : this.uso === "comida" || this.uso === "juego" ? this.contenido(this.uso, dt, pide) : this.cajonero(dt, pide); }
    // Right hand with the lantern, unless something else has it.
    if (this.linterna === "mano" && this.uso !== "linterna") q.manos.D = this.asida(this.llevada(), 1);
    return encara;
  }

  // --- the bench: there, turn round, a step back, and down ------------------------------------------------------------------
  private banco(dt: number, pide: Vector3): number | undefined {
    const q = this.q, a = this.angulo, fuera = a + Math.PI, en = (r: number): Sitio => ({ x: r * Math.sin(a), z: r * Math.cos(a), rumbo: fuera }), recto = Math.abs(vuelta(fuera, q.rumbo)), firme = q.pies.every((p) => !p.vuela);
    const va = (r: number, vel: number) => { const s = en(r), dx = s.x - q.pos.x, dz = s.z - q.pos.z, d = Math.hypot(dx, dz); if (d > .025) pide.set(dx, 0, dz).multiplyScalar(Math.max(.12, Math.min(vel, d * 3)) / d); else pide.set(0, 0, 0); return d; };
    let encara: number | undefined = fuera;
    if (this.fase === "va") {
      const s = en(.98), r = this.andada.hacia(s, dt, .75, pide); encara = undefined;
      if (this.suelta) { this.fin(); return encara; } if (Math.hypot(s.x - q.pos.x, s.z - q.pos.z) < .09) this.pasa("gira"); else encara = r.encara === undefined ? undefined : Math.atan2(q.pos.x - s.x, q.pos.z - s.z);
    } else if (this.fase === "gira") {
      pide.set(0, 0, 0); if (this.suelta) { this.fin(); return fuera; } if (recto < .10 && firme) this.pasa("atras");
    } else if (this.fase === "atras") {
      if (this.suelta) this.pasa("sale"); else if (va(SENTADA.pies, .40) <= .03 && firme && recto < .12 && q.rapidez < .08) { this.pasa("sienta"); this.ocurre("sienta"); }
    } else if (this.fase === "sienta") {
      pide.set(0, 0, 0); this.sentada = Math.min(1, this.sentada + dt / 1.1); if (this.suelta) { this.pasa("levanta"); this.ocurre("levanta"); } else if (this.sentada >= 1) this.pasa("sentada");
    } else if (this.fase === "sentada") {
      pide.set(0, 0, 0); if (this.suelta) { this.pasa("levanta"); this.ocurre("levanta"); }
    } else if (this.fase === "levanta") {
      pide.set(0, 0, 0); this.sentada = Math.max(0, this.sentada - dt / .9); if (this.sentada <= 0 && this.llega.D <= 0) this.pasa("sale");
    } else { va(.875, .45); if (Math.hypot(q.pos.x, q.pos.z) > .845) { this.fin(); return fuera; } }

    // Down she leans ahead, then rests against the back; her hands go to her thighs.
    const sienta = this.fase === "sienta" || this.fase === "sentada", k = suave(this.sentada), e = q.e;
    q.inclina = hacia(q.inclina, .34 * Math.sin(Math.PI * this.sentada) - .17 * k, dt * 1.5); q.baja = 0;
    for (const l of ["D", "I"] as const) {
      this.llega[l] = Math.min(1, Math.max(0, this.llega[l] + dt / .8 * (sienta && this.sentada > .35 ? 1 : -1)));
      if (this.llega[l] <= 0) continue; const s = l === "D" ? 1 : -1, H = e.P(`muslo${l}`), K = e.P(`pierna${l}`), dedos = K.clone().sub(H).normalize(), palma = H.clone().lerp(K, .62); palma.y += .026; palma.x -= s * .006;
      q.manos[l] = q.agarrar(l, palma.sub(this.corrida()), dedos, new Vector3(-s, 0, 0), .12, this.llega[l]);
      q.manos[l]!.polo = new Vector3(s * .55, -.55, .62);
    }
    q.mira.set(0, -.08 * k, -1).normalize();
    return encara;
  }

  // --- the way in: both hands on its wheel, letting go and taking it again by turns ------------------------------------------
  private volante(dt: number, pide: Vector3): number | undefined {
    const q = this.q, s = sitioPuerta(), va = this.fase === "va" ? rodeo(q.pos, s) : s, r = this.andada.hacia(va, dt, .75, pide); let encara = r.encara; if (va !== s) { r.listo = false; encara = undefined; }
    const coge = (si: boolean) => { this.llega.D = this.llega.I = Math.min(1, Math.max(0, this.llega.D + dt * RITMO * (si ? 1 : -1))); };
    if (this.fase === "va") { coge(r.listo && !this.suelta); if (this.suelta && this.llega.D <= 0) { this.fin(); return encara; } if (this.llega.D >= 1) this.pasa("tira"); }
    else if (this.fase === "tira") {
      pide.set(0, 0, 0); const meta = this.abre ? 1 : 0; this.puerta = hacia(this.puerta, meta, dt / 2.2 * Math.min(1, .2 + this.t * 2));
      if (this.puerta === meta) { this.ocurre(this.abre ? "traba" : "destraba"); this.pasa("deja"); } else if (this.suelta) this.pasa("deja");
    } else { pide.set(0, 0, 0); coge(false); if (this.llega.D <= 0) { this.fin(); return encara; } }
    const k = suave(this.llega.D), w = PUERTA.rueda, paso = .9; q.inclina = .12 * k; q.baja = 0;
    for (const l of ["D", "I"] as const) {
      const u = (this.puerta * w.gira / paso + (l === "D" ? 0 : .5)) % 1, vuelve = suave((u - .74) / .26), an = (l === "D" ? .25 : Math.PI - .25) + (u * (1 - vuelve) - .37) * paso;
      const eje = q.alCuerpo(new Vector3(-Math.cos(an) * w.r, PUERTA.y + Math.sin(an) * w.r, w.z - .035 * Math.sin(Math.PI * vuelve))), giro = new Vector3(0, 1, 0);
      const barra = new Vector3(Math.sin(an), Math.cos(an), 0).applyAxisAngle(giro, -q.rumbo), dedos = new Vector3(0, .05, 1).applyAxisAngle(giro, -q.rumbo);
      if (barra.y < -.05 || (Math.abs(barra.y) <= .05 && barra.x * (l === "D" ? -1 : 1) < 0)) barra.negate(); dedos.addScaledVector(barra, -dedos.dot(barra)).normalize();
      if (k > 0) q.manos[l] = q.empunar(l, eje, dedos, barra, .017, k);
    }
    q.mira.lerp(q.alCuerpo(new Vector3(0, PUERTA.y, w.z)).sub(q.e.P("cabeza")).normalize(), .6 * k).normalize();
    return encara;
  }

  // --- the lantern ------------------------------------------------------------------------------------------------------
  /** Grip of the lantern carried, in her frame: it rides with her hips. */
  private llevada(): Vector3 { return LLEVA.clone().setY(LLEVA.y + this.q.e.base.y * .5); }
  /** The right hand round the grip, which runs ahead of her: fingers down, thumb ahead. */
  private asida(eje: Vector3, peso: number) { return this.q.empunar("D", eje, ABAJO.clone(), DELANTE.clone(), LINTERNA.agarre, peso); }
  private farol(dt: number, pide: Vector3): number | undefined {
    const q = this.q, s = sitioLinterna(), va = this.fase === "va" ? rodeo(q.pos, s) : s; const r = this.andada.hacia(va, dt, .75, pide); let encara = r.encara; if (va !== s) { r.listo = false; encara = undefined; }
    const tiene = this.linterna === "mano", gancho = q.alCuerpo(new Vector3(...enRayo(LINTERNA.a, LINTERNA.r, LINTERNA.y))), lleva = this.llevada(), encima = gancho.clone().setY(gancho.y + .045).setZ(gancho.z + .02);
    // From the bracket (0) up over it (to .3) and on to her side (1).
    const camino = (v: number) => v < .3 ? gancho.clone().lerp(encima, suave(v / .3)) : encima.clone().lerp(lleva, suave((v - .3) / .7));
    let eje: Vector3 | null = null, peso = 0;
    if (this.fase === "va") {
      if (tiene) { eje = lleva; peso = 1; }
      if (this.suelta && !tiene) { this.llega.D = 0; this.fin(); return encara; }
      if (this.suelta && tiene) { this.fin(); q.manos.D = this.asida(lleva, 1); return encara; }
      if (r.listo) this.pasa(tiene ? "pone" : "toma");
    } else if (this.fase === "toma") {
      pide.set(0, 0, 0); this.llega.D = Math.min(1, Math.max(0, this.llega.D + dt * RITMO * (this.suelta ? -1 : 1))); eje = gancho; peso = this.llega.D;
      if (this.suelta && this.llega.D <= 0) { this.fin(); return encara; } if (this.llega.D >= 1 && !this.suelta) { this.linterna = "mano"; this.via = 0; this.pasa("saca"); this.ocurre("descuelga"); }
    } else if (this.fase === "saca") {
      pide.set(0, 0, 0); this.via = Math.min(1, this.via + dt / 1.0); eje = camino(this.via); peso = 1; if (this.via >= 1) { this.fin(); q.manos.D = this.asida(eje, 1); return encara; }
    } else if (this.fase === "pone") {
      pide.set(0, 0, 0); if (this.t <= dt) this.via = 1; this.via = Math.max(0, this.via - dt / 1.1); eje = camino(this.via); peso = 1;
      if (this.via <= 0 && this.t > 1.35) { this.linterna = "gancho"; this.llega.D = 1; this.pasa("deja"); this.ocurre("cuelga"); }
    } else { pide.set(0, 0, 0); this.llega.D = Math.max(0, this.llega.D - dt * RITMO); eje = gancho; peso = this.llega.D; if (this.llega.D <= 0) { this.fin(); return encara; } }
    if (eje && peso > 0) q.manos.D = this.asida(eje, peso);
    if (this.fase !== "va") { q.mira.lerp((tiene && this.via > .6 ? DELANTE.clone() : (eje ?? gancho).clone().sub(q.e.P("cabeza")).normalize()), .7).normalize(); }
    return encara;
  }

  /** First lift straight up over the front lip. Follow exactly the same path back, even after an interruption. */
  private colocar(c: Contenido, k: number): void {
    const pieza = CONTENIDO[c], x = (CAJON.x0 + CAJON.x1) / 2 + pieza.x;
    const y = pieza.y + (.53 - pieza.y) * k;
    // Ease the back of the board out from under the curved shelf while still inside the drawer.
    const avance = .03 * suave((y - pieza.y) / .11) + .055 * suave((y - .33) / .20);
    this.objeto.set(...enColumna(CAJON.columna, x, y, BOLSA.r - CAJON.frente + CAJON.saca * this.cajon + pieza.z + avance));
  }

  private contenido(c: Contenido, dt: number, pide: Vector3): number | undefined {
    const q = this.q, sitio = sitioContenido(c), juego = c === "juego";
    if (this.fase === "va") {
      if (this.suelta) { this.fin(); return; }
      const meta = rodeo(q.pos, sitio), r = this.andada.hacia(meta, dt, .75, pide);
      if (meta !== sitio) return;
      if (r.listo) this.pasa("toma");
      return r.encara;
    }
    pide.set(0, 0, 0);
    if (this.fase === "toma") {
      if (this.suelta) this.pasa("deja");
      else if (this.t > 1.25 && this.tomaAsa >= 1) {
        this.pasa("saca");
        this.ocurre(juego ? "sacaJuego" : "sacaComida");
      }
    } else if (this.fase === "saca") {
      if (this.suelta) this.pasa("pone");
      else {
        this.via = Math.min(1, this.via + dt / 1.6);
        if (this.via >= 1) this.pasa("mira");
      }
    } else if (this.fase === "mira") {
      if (this.suelta || this.t >= 2) this.pasa("pone");
    } else if (this.fase === "pone") {
      this.via = Math.max(0, this.via - dt / 1.6);
      if (this.via <= 0) {
        this.pasa("deja");
        this.ocurre(juego ? "guardaJuego" : "guardaComida");
      }
    }
    const deja = this.fase === "deja", k = suave(this.via);
    this.colocar(c, k);
    // Before reaching down, lift the wrists above the lip. Withdraw in the reverse order.
    this.tomaAsa = hacia(this.tomaAsa, !deja && this.llega.D >= 1 ? 1 : 0, dt / .4);
    this.agacha = hacia(this.agacha, deja && !this.tomaAsa ? 0 : 1, dt * 1.3);
    this.llega.D = Math.min(1, Math.max(0, (this.agacha - .065) / .72));
    this.llega.I = juego ? this.llega.D : 0;
    const abajo = suave(this.agacha);
    q.baja = .25 * abajo * (1 - k);
    q.inclina = abajo * (.90 - .69 * k);
    if (deja && this.agacha <= 0) { this.fin(); return sitio.rumbo; }
    const pieza = CONTENIDO[c], a = COLUMNAS[CAJON.columna]!, frente = new Vector3(Math.sin(a), 0, Math.cos(a));
    const derecha = new Vector3(-frente.z, 0, frente.x);
    for (const l of ["D", "I"] as const) {
      if (!this.llega[l]) continue;
      const signo = l === "D" ? 1 : -1;
      const asa = this.objeto.clone().addScaledVector(derecha, signo * pieza.asaX).addScaledVector(frente, -pieza.asaZ);
      asa.y += pieza.asaY + .155 * (1 - suave(this.tomaAsa));
      const dedos = new Vector3(0, -1.5 + 1.25 * k + 1.8 * (1 - suave(this.tomaAsa)), -1).normalize();
      q.manos[l] = q.empunar(l, q.alCuerpo(asa), dedos, new Vector3(-signo, 0, 0), .008, this.llega[l]);
    }
    q.mira.lerp(q.alCuerpo(this.objeto.clone()).sub(q.e.P("cabeza")).normalize(), .75 * abajo).normalize();
    return sitio.rumbo;
  }

  // --- the drawer -------------------------------------------------------------------------------------------------------
  private cajonero(dt: number, pide: Vector3): number | undefined {
    const plegable = this.uso === "retrete", columna = plegable ? RETRETE.columna : CAJON.columna;
    const q = this.q, s = plegable ? sitioRetrete() : sitioCajon(), va = this.fase === "va" ? rodeo(q.pos, s) : s; const r = this.andada.hacia(va, dt, .75, pide); let encara = r.encara; if (va !== s) { r.listo = false; encara = undefined; }
    let quiere = 0, abajo = 0;
    if (this.fase === "va") { if (this.suelta) { this.fin(); return encara; } if (r.listo && (Math.hypot(s.x - q.pos.x, s.z - q.pos.z) < .065 || this.t > 9)) this.pasa("toma"); }
    else if (this.fase === "toma") { quiere = this.t > .25 ? 1 : 0; abajo = 1; if (this.suelta) this.pasa("deja"); else if (this.llega.D >= 1 && this.t > .9) { this.pasa("tira"); this.ocurre(plegable ? (this.abre ? "abreRetrete" : "cierraRetrete") : (this.abre ? "cajon" : "cierra")); } }
    else if (this.fase === "tira") { quiere = 1; abajo = 1; if (this.suelta) this.pasa("deja"); else { this[plegable ? "retrete" : "cajon"] = this.desde + (+this.abre - this.desde) * suave(this.t / 1.1); if (this.t >= 1.15) this.pasa(this.abre ? "mira" : "deja"); } }
    else if (this.fase === "mira") { abajo = .65; if (this.suelta || this.t > 2.2) this.pasa("deja"); }
    else { abajo = 0; if (this.llega.D <= 0 && this.agacha < .02) { this.fin(); return encara; } }
    if (this.fase !== "va") pide.set(0, 0, 0);
    this.llega.D = Math.min(1, Math.max(0, this.llega.D + dt * RITMO * (quiere ? 1 : -1)));
    this.agacha = hacia(this.agacha, abajo, dt * 1.6);
    const k = suave(this.agacha); q.baja = .20 * k; q.inclina = .46 * k;
    const c = COLUMNAS[columna]!, mira = new Vector3(Math.sin(c), 0, Math.cos(c)).applyAxisAngle(new Vector3(0, 1, 0), -q.rumbo), derecha = new Vector3(-mira.z, 0, mira.x);
    const mango = q.alCuerpo(plegable ? enAsaRetrete(this.retrete) : enMango(this.cajon));
    if (this.llega.D > 0) q.manos.D = q.empunar("D", mango, mira.clone().setY(-.75).normalize(), derecha.clone().negate(), .011, this.llega.D);
    if (this.fase !== "va") { const ve = this.fase === "mira" ? q.alCuerpo(new Vector3(...enColumna(columna, .10, plegable ? RETRETE.y : .10, BOLSA.r - CAJON.frente + .10))) : mango; q.mira.lerp(ve.sub(q.e.P("cabeza")).normalize(), .8 * Math.min(1, this.agacha * 1.5)).normalize(); }
    return encara;
  }

  /** After her pose: sitting moves her hips back and down and leaves her boots where they stood; the lantern goes where her hand is. */
  despues(): void {
    const q = this.q, e = q.e;
    if (this.sentada > 0) {
      const tobillos = q.pies.map((p) => e.P(`pie${p.lado}`).clone());
      e.base.add(this.corrida()); e.base.x *= 1 - suave(this.sentada); e.todo();
      q.pies.forEach((p, i) => {
        e.alcanzar(`muslo${p.lado}`, `pierna${p.lado}`, `pie${p.lado}`, tobillos[i]!, new Vector3(p.s * .12, 0, -1).normalize(), DELANTE);
        p.cadera.copy(q.alMundo(e.P(`muslo${p.lado}`).clone())); p.tobillo.copy(q.alMundo(tobillos[i]!.clone()));
      });
      e.todo();
      // What her hands were told to reach was said before her hips moved.
      // A new one: the filter of `manos.ts` keeps the old one for the next frame.
      for (const l of ["D", "I"] as const) { const m = q.manos[l]; if (m?.punto) q.manos[l] = { ...m, punto: m.punto.clone().add(this.corrida()) }; }
    }
    if (this.linterna === "mano") q.alMundo(q.empunado("D", LINTERNA.agarre, this.asa));
    else this.asa.set(...enRayo(LINTERNA.a, LINTERNA.r, LINTERNA.y));
  }
}
