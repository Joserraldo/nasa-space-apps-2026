/** Every pipe and cable of the room: what it carries, what it leaves and where it gets to. Nothing here is for show. */
import { CylinderGeometry, Quaternion, TorusGeometry, Vector3 } from "three";
import { cano, en, HECHOS, Obra, type Hecho } from "../entrada/obra";
import { caja as canteada } from "../comun/formas";
import { enTapa } from "./cuarto";
import { icono } from "./maquinas";
import { ENCHUFE, enLinea, enRack, LINEA, pared, R, RACK, RECTO, TOMA, TOMA_TABLERO, YE, type Equipo } from "./medidas";
/** Edges are worked only where they are thick enough to be seen. */
const caja = (x: number, y: number, z: number, canto = .006) => canteada(x, y, z, Math.min(x, y, z) < .022 ? 0 : canto);

export type Fluido = "orina" | "salmuera" | "usada" | "limpia" | "oxigeno" | "hidrogeno" | "co2" | "aire" | "luz";
/** One colour and one sign to each. The colours are ours. [D] */
export const COLORES: Readonly<Record<Fluido, string>> = { orina: "#d9ac2c", salmuera: "#a4623a", usada: "#848c48", limpia: "#3f86bd", oxigeno: "#4f9c6a", hidrogeno: "#b0527e", co2: "#5d5a66", aire: "#7fc1bd", luz: "#34313a" };
/** `sala`, `refugio`: through a head of the shell. `afuera`: through the side of the shell. `cabina`: an outlet into the air of the room. `union`: the fixed end of the clear stretch. */
export type Punta = Equipo | "sala" | "refugio" | "afuera" | "cabina" | "union";
export interface Tubo { fluido: Fluido; de: Punta; a: Punta; radio: number; via: [number, number, number][]; /** Drawn elsewhere: it moves or it is clear. */ aparte?: boolean }

const L = (z: number, y: number, x: number): [number, number, number] => [x, y, z];
const cielo = (x: number): number => YE + Math.sqrt(R * R - x * x);
const difusor = (x: number, z: number): [number, number, number] => [x, cielo(x) - .075, z];
type Con = keyof typeof TOMA.u;
/** A cable from the power board to a machine on the right wall, behind the pipes. `n`: 0 the farthest one, which rises last and runs on top. */
const derecha = (e: Con, n: number): Tubo => { const y = 1.985 - n * .028, z = .62 - n * .03, x = RACK.frente - TOMA.f, z1 = enRack(e, TOMA.u[e], 0, 0)[2]; return { fluido: "luz", de: "energia", a: e, radio: .009, via: [enRack("energia", z - .81, TOMA.y, TOMA_TABLERO.f), L(z, y, x), L(z1, y, x), L(z1, TOMA.y, x)] }; };
/** And to one on the left wall: up and over the ceiling. */
const cruza = (e: Con, z: number, alza = 0): Tubo => { const z1 = enRack(e, TOMA.u[e], 0, 0)[2]; return { fluido: "luz", de: "energia", a: e, radio: .009, via: [enRack("energia", z - .81, TOMA.y, TOMA_TABLERO.f), L(z, 2.06, 1.42), L(z, 2.45, .90), L(z, cielo(0) - .09, 0), L(z, 2.45, -.90), L(z, 2.22 + alza, -1.34 + alza), L(z1, 2.22 + alza, -1.34 + alza), enRack(e, TOMA.u[e], TOMA.y, TOMA.f)] }; };

/** Each end is on a real piece of its machine: the test measures it. */
export const TUBOS: readonly Tubo[] = [
  { fluido: "orina", de: "sala", a: "orina", radio: .022, via: [enTapa(1, -1.34, 1.98), L(2.2, 1.98, -1.385), L(1.74, 1.98, -1.385), L(1.74, 1.475, -1.385)] },
  { fluido: "salmuera", de: "orina", a: "salmuera", radio: .016, via: [enRack("orina", .16, 1.15, -.025), enRack("orina", .16, 1.15, .035), enRack("orina", .16, 1.0, .035), enRack("salmuera", -.225, 1.0, .035), enRack("salmuera", -.225, 1.0, -.002)] },
  { fluido: "usada", de: "orina", a: "usada", radio: .019, via: [enRack("orina", .05, 1.50, -.22), L(1.56, 1.90, -1.34), L(.14, 1.90, -1.34), enRack("usada", -.10, 1.655, -.26)] },
  { fluido: "usada", de: "salmuera", a: "usada", radio: .016, via: [enRack("salmuera", 0, 1.475, -.08), L(.81, 2.01, -1.38), L(.0, 2.01, -1.38), enRack("usada", .02, 1.705, -.32)] },
  { fluido: "usada", de: "sala", a: "usada", radio: .022, via: [enTapa(1, -1.16, 2.12), L(2.25, 2.12, -1.22), L(-.16, 2.12, -1.22), enRack("usada", .16, 1.655, -.30)] },
  { fluido: "usada", de: "usada", a: "union", radio: .019, via: [enRack("usada", -.10, .512, -.24), enRack("usada", -.10, .45, -.24), enLinea(LINEA.tanque, .45, -.10), enLinea(LINEA.tanque, .45, LINEA.f), enLinea(LINEA.tanque, LINEA.y, LINEA.f), enLinea(LINEA.visor[0], LINEA.y, LINEA.f)] },
  { fluido: "usada", de: "union", a: "agua", radio: .022, aparte: true, via: [enLinea(LINEA.union, LINEA.y, LINEA.f), [-1.30 + ENCHUFE.boca[2], ENCHUFE.boca[1], ENCHUFE.boca[0]]] },
  { fluido: "limpia", de: "agua", a: "limpia", radio: .022, via: [enRack("agua", .22, 1.655, -.17), L(-1.03, 1.93, -1.34), L(-1.49, 1.93, -1.34), enRack("limpia", -.13, 1.672, -.31)] },
  { fluido: "limpia", de: "limpia", a: "sala", radio: .022, via: [enRack("limpia", 0, 1.725, -.31), L(-1.62, 2.22, -1.16), L(2.25, 2.22, -1.10), enTapa(1, -1.02, 2.22)] },
  { fluido: "limpia", de: "limpia", a: "refugio", radio: .022, via: [enRack("limpia", .219, .30, -.169), enRack("limpia", .30, .30, -.02), L(-2.30, .30, -1.30), L(-2.36, .46, -1.36), enTapa(-1, -1.42, .46)] },
  { fluido: "limpia", de: "limpia", a: "oxigeno", radio: .019, via: [enRack("limpia", .15, 1.672, -.31), L(-1.80, 2.16, -1.24), L(-1.80, 2.50, -.70), L(-1.80, cielo(0) - .12, 0), L(-1.80, 2.50, .70), L(-1.80, 2.14, 1.22), L(-1.66, 1.92, 1.38), enRack("oxigeno", .02, 1.46, -.20)] },
  { fluido: "oxigeno", de: "oxigeno", a: "cabina", radio: .024, via: [enRack("oxigeno", .21, 1.68, -.2), L(-1.41, 2.10, 1.36), L(-1.20, 2.32, 1.02), L(-1.12, 2.45, .72), difusor(.72, -1.12)] },
  { fluido: "hidrogeno", de: "oxigeno", a: "afuera", radio: .016, via: [enRack("oxigeno", -.20, 1.34, -.028), enRack("oxigeno", -.30, 1.70, -.12), L(-1.92, 2.12, 1.36), [pared(2.12), 2.12, -1.92]] },
  { fluido: "co2", de: "co2", a: "afuera", radio: .022, via: [enRack("co2", -.02, 1.765, -.08), L(-.84, 2.12, 1.38), L(-1.12, 2.12, 1.38), [pared(2.12), 2.12, -1.12]] },
  { fluido: "aire", de: "co2", a: "trazas", radio: .045, via: [enRack("co2", .15, 1.66, -.22), L(-.66, 1.94, 1.40), L(-.16, 1.94, 1.40), enRack("trazas", -.10, 1.49, -.25)] },
  { fluido: "aire", de: "trazas", a: "cabina", radio: .05, via: [enRack("trazas", .10, 1.49, -.25), L(.10, 2.02, 1.34), L(.16, 2.32, 1.0), L(.20, 2.45, .72), difusor(.72, .30)] },
  { fluido: "luz", de: "sala", a: "energia", radio: .018, via: [enTapa(1, 1.20, 2.26), L(2.20, 2.26, 1.24), L(.79, 2.26, 1.26), enRack("energia", -.02, TOMA.y, TOMA_TABLERO.f)] },
  derecha("oxigeno", 0), derecha("co2", 1), derecha("trazas", 2), cruza("orina", 1.02), cruza("salmuera", .96), cruza("agua", .90, .04),
];

/** Sign of a fluid on a small tag, as big as a playing card. */
const signo: Partial<Record<Fluido, Equipo>> = { orina: "orina", salmuera: "salmuera", usada: "usada", limpia: "limpia", oxigeno: "oxigeno", hidrogeno: "oxigeno", co2: "co2", aire: "trazas", luz: "energia" };
const Y = new Vector3(0, 1, 0);
const hacia = (d: Vector3, p: Vector3, s = 1) => { const q = new Quaternion().setFromUnitVectors(Y, d.clone().normalize()), m = en(0, 0, 0); m.makeRotationFromQuaternion(q); m.scale(new Vector3(s, s, s)); return m.setPosition(p); };

export function tubos(o: Obra): void {
  const pintura = Object.fromEntries(Object.entries(COLORES).map(([k, color]) => [k, { color, gasto: .5, brillo: .4 }])) as Record<Fluido, Hecho>;
  for (const t of TUBOS) {
    if (t.aparte) continue;
    const h = pintura[t.fluido], p = t.via.map((v) => new Vector3(...v)), gordo = t.radio > .015;
    o.pon(cano(t.via, t.radio, t.radio * 3.5, t.radio > .03 ? 10 : gordo ? 7 : 5), h);
    // A nut and a collar at both ends.
    for (const [a, b] of [[p[0]!, p[1]!], [p[p.length - 1]!, p[p.length - 2]!]] as const) {
      const d = b.clone().sub(a).normalize();
      o.pon(new CylinderGeometry(t.radio * 1.55, t.radio * 1.55, t.radio * 1.3, 6), HECHOS.laton, hacia(d, a.clone().addScaledVector(d, t.radio * 1.4)));
      o.pon(new CylinderGeometry(t.radio * 1.9, t.radio * 1.9, t.radio * .5, 12), HECHOS.acero, hacia(d, a.clone().addScaledVector(d, t.radio * .2)));
    }
    // Where it goes through the crown of a rack, a collar closes the hole.
    const corona = RACK.alto - .03;
    for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!; if ((a.y - corona) * (b.y - corona) >= 0) continue; const q = a.clone().lerp(b, (corona - a.y) / (b.y - a.y)); if (Math.abs(q.x) > RACK.frente) o.pon(new CylinderGeometry(t.radio + .018, t.radio + .022, .056, 14), HECHOS.goma, en(q.x, q.y, q.z)); }
    let largo = 0, medio = p[0]!.clone(), dir = Y.clone();
    for (let i = 0; i + 1 < p.length; i++) {
      const a = p[i]!, b = p[i + 1]!, l = a.distanceTo(b); if (l > largo && Math.abs(b.y - a.y) < l * .6) { largo = l; medio = a.clone().lerp(b, .5); dir = b.clone().sub(a).normalize(); }
      // Overhead, a strut to the shell every half metre or so.
      for (let s = .3; s < l - .15; s += .65) {
        const q = a.clone().lerp(b, s / l); if (q.y < 1.88 || Math.abs(q.z) > RECTO) continue;
        const fuera = new Vector3(q.x, q.y - YE, 0), d = fuera.length(), falta = R - .03 - d; if (falta < .03 || falta > .5) continue; fuera.normalize();
        o.pon(new CylinderGeometry(.006, .006, falta, 5), HECHOS.acero, hacia(fuera, q.clone().addScaledVector(fuera, falta / 2)));
        o.pon(new TorusGeometry(t.radio + .003, .005, 3, 8), HECHOS.acero, hacia(b.clone().sub(a), q).multiply(en(0, 0, 0, Math.PI / 2)));
      }
    }
    // The tag hangs under the longest run and looks into the aisle.
    if (gordo && largo > .2) {
      const haciaDentro = medio.x > 0 ? -1 : 1, etiqueta = new Obra(), e = signo[t.fluido]!;
      etiqueta.pon(caja(.10, .095, .010, .004), h, en(0, -.052 - t.radio, 0)); icono(etiqueta, e, 0, -.052 - t.radio, .009);
      etiqueta.pon(new TorusGeometry(t.radio + .004, .004, 4, 12), HECHOS.acero, en(0, 0, 0, 0, Math.PI / 2));
      const enZ = Math.abs(dir.z) >= Math.abs(dir.x);
      o.suma(etiqueta, en(medio.x, medio.y, medio.z, 0, enZ ? haciaDentro * Math.PI / 2 : medio.z > 0 ? Math.PI : 0));
    }
    // Outlets: into the room, a round diffuser; through the shell, a bolted flange.
    for (const [quien, v, w] of [[t.de, p[0]!, p[1]!], [t.a, p[p.length - 1]!, p[p.length - 2]!]] as const) {
      if (quien === "cabina") { for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3, A = new Vector3(.14 * Math.cos(a), -.01, .14 * Math.sin(a)), B = new Vector3(.05 * Math.cos(a), -.07, .05 * Math.sin(a)), d = B.clone().sub(A); o.pon(new CylinderGeometry(.006, .006, d.length(), 5), HECHOS.acero, hacia(d, A.add(B).multiplyScalar(.5).add(v))); } for (const [r, y] of [[.13, -.015], [.09, -.045], [.05, -.07]] as const) o.pon(new TorusGeometry(r, .012, 5, 28), HECHOS.blanca, en(v.x, v.y + y, v.z, Math.PI / 2)); o.pon(new CylinderGeometry(.15, .13, .02, 28), HECHOS.aluminio, en(v.x, v.y, v.z, 0, 0, -Math.asin(v.x / R))); }
      else if (quien === "afuera" || quien === "sala" || quien === "refugio") { const d = w.clone().sub(v).normalize(); o.pon(new CylinderGeometry(t.radio + .045, t.radio + .05, .03, 16), HECHOS.aluminio, hacia(d, v.clone().addScaledVector(d, .02))); for (let k = 0; k < 4; k++) { const m = hacia(d, v.clone().addScaledVector(d, .04)); o.pon(new CylinderGeometry(.007, .007, .012, 6), HECHOS.acero, m.multiply(en((t.radio + .03) * Math.cos(k * Math.PI / 2 + .7), 0, (t.radio + .03) * Math.sin(k * Math.PI / 2 + .7)))); } }
    }
  }
}
