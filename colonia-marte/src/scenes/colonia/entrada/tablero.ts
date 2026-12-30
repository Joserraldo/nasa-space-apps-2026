/** Air control on the parting wall: the hand wheel of the valve, the round gauge over it and the pipes that join them to where the air comes out. */
import { CircleGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry, Shape, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry, type Material } from "three";
import { barra, bloque, cabeza, disco } from "./escotilla";
import { MAMPARO, PRESION, TABLERO } from "./medidas";
import { cano, en, HECHOS, Obra, tubo, varilla, type Hecho } from "./obra";
type Guardar = <T extends { dispose(): void }>(x: T) => T;
export type Piloto = "lleno" | "vacio" | "cambia";

/** Face of the parting wall that looks into the airlock. */
const Z0 = MAMPARO.z + MAMPARO.grueso / 2, X = TABLERO.x;
/** Valve wheel, gauge, the pipe to the diffuser and the diffuser itself. */
export const MANDO = { rueda: .08, esfera: .092, subida: 1.015, difusor: { x: 1.10, y: 2.02 } } as const;
const PLACA: Hecho = { color: "#8f9a98", metal: .25, gasto: .8, brillo: .35 }, ESFERA: Hecho = { color: "#f1ead6", metal: 0, gasto: 0, brillo: .1 }, TINTA: Hecho = { color: "#1d1a22", metal: 0, gasto: 0, brillo: .2 }, VERDE: Hecho = { color: "#3f9a5a", gasto: 0 }, ROJO: Hecho = { color: "#c2402c", gasto: 0 }, TUBO: Hecho = { color: "#aeb4b8", metal: .75, gasto: .45, brillo: .55 }, AIRE: Hecho = { color: "#3d6a94", metal: .1, gasto: .6, brillo: .3 };
/** Angle of the needle: 0 kPa down to the left, the top of the scale down to the right, three quarters of a turn. */
export const angulo = (kpa: number): number => (225 - 270 * Math.min(PRESION.tope, Math.max(0, kpa)) / PRESION.tope) * Math.PI / 180;

/** A plate with round corners and a chamfer, its back at z = 0. */
function chapa(ancho: number, alto: number, radio: number, grueso: number): BufferGeometry {
  const x = ancho / 2 - .004, y = alto / 2 - .004, r = radio, s = new Shape();
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return new ExtrudeGeometry(s, { depth: grueso - .008, bevelThickness: .004, bevelSize: .004, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, .004);
}

export class Tablero {
  readonly raiz = new Group(); readonly valvula = new Group(); readonly aguja = new Group();
  /** Where the air comes out of the diffuser. */
  readonly salidaDeAire = new Vector3(MANDO.difusor.x, MANDO.difusor.y, Z0 + .1);
  private readonly luces: MeshBasicMaterial[];

  constructor(material: Material, guardar: Guardar) {
    const o = new Obra(), y0 = TABLERO.valvula, yg = TABLERO.aguja, frente = Z0 + .019;
    // --- the plate ----------------------------------------------------------------------------------------------------
    o.pon(chapa(.31, .80, .075, .018), PLACA, en(X, 1.14, Z0 + .001));
    for (const dx of [-.122, .122]) for (const y of [.775, 1.03, 1.19, 1.505]) o.pon(cabeza(.01), HECHOS.acero, en(X + dx, y, frente));
    // --- valve: body, unions, bonnet and stem -------------------------------------------------------------------------
    const zv = Z0 + .07;
    o.pon(barra(new Vector3(X - .075, y0, zv), new Vector3(X + .075, y0, zv), .034, 20), HECHOS.laton);
    for (const s of [-1, 1]) o.pon(barra(new Vector3(X + s * .066, y0, zv), new Vector3(X + s * .098, y0, zv), .038, 6), HECHOS.laton);
    o.pon(new SphereGeometry(.046, 14, 8), HECHOS.laton, en(X, y0, zv));
    o.pon(disco([[0, -.07], [.03, -.07], [.03, .035], [.036, .035], [.036, .055], [.022, .06], [.022, .078], [.009, .082], [.009, .118], [0, .118]], 6), HECHOS.laton, en(X, y0, zv));
    // Foot that holds the body off the plate.
    o.pon(bloque(.05, .09, .03, .008), HECHOS.acero, en(X, y0, frente + .013));
    // Which way it turns.
    o.pon(new TorusGeometry(.108, .006, 3, 12, 1.5).scale(1, 1, .3), HECHOS.agarre, en(X, y0, frente + .002, 0, 0, .8)).pon(disco([[0, 0], [.018, 0], [0, .004]], 3), HECHOS.agarre, en(X + .108 * Math.cos(2.34), y0 + .108 * Math.sin(2.34), frente + .002, 0, 0, 2.34));

    // --- supply: comes through the wall and into the right side of the valve --------------------------------------------
    o.pon(cano([[X + .09, y0, zv], [1.43, y0, zv], [1.43, .66, zv], [1.43, .66, Z0]], .023, .055, 10), TUBO);
    const pasamuro = (x: number, y: number) => { o.pon(disco([[0, 0], [.062, 0], [.062, .012], [.048, .016], [.036, .016], [.032, .036], [0, .036]], 14), HECHOS.acero, en(x, y, Z0)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; o.pon(cabeza(.008), HECHOS.oscuro, en(x + .049 * Math.cos(a), y + .049 * Math.sin(a), Z0 + .016)); } };
    pasamuro(1.43, .66);
    // --- delivery: out of the left side, up to the diffuser -----------------------------------------------------------
    const xs = MANDO.subida, xd = MANDO.difusor.x, yd = MANDO.difusor.y;
    o.pon(cano([[X - .09, y0, zv], [xs, y0, zv], [xs, yd - .17, zv], [xd, yd - .08, zv], [xd, yd, zv]], .023, .055, 10), TUBO);
    // Blue band: this one carries air; and the collars of its joints.
    o.pon(varilla(.0245, .07, 14), AIRE, en(xs, 1.62, zv));
    for (const y of [1.0, 1.54, 1.70]) o.pon(varilla(.029, .024, 8), HECHOS.acero, en(xs, y, zv));
    // Saddle clamps, screwed to the wall or the plate.
    const abrazadera = (x: number, y: number, horizontal = false, pared = Z0) => {
      const g = horizontal ? Math.PI / 2 : 0, hondo = zv - pared;
      o.pon(new TorusGeometry(.027, .0065, 4, 10).scale(1, 1, 2), HECHOS.acero, en(x, y, zv, Math.PI / 2, 0, g)).pon(bloque(.022, .022, hondo - .022, .004), HECHOS.acero, en(x, y, pared + (hondo - .022) / 2)).pon(bloque(.085, .03, .008, .003), HECHOS.acero, en(x, y, pared + .004, 0, 0, g));
      for (const s of [-.03, .03]) o.pon(cabeza(.007), HECHOS.oscuro, en(x + (horizontal ? 0 : s), y + (horizontal ? s : 0), pared + .008));
    };
    abrazadera(xs, 1.36); abrazadera(xs, 1.74); abrazadera(1.43, .80);
    // --- diffuser: a dished pan with slats, facing into the airlock ----------------------------------------------------
    o.pon(varilla(.031, .03, 8), HECHOS.acero, en(xd, yd - .078, zv));
    o.pon(disco([[0, 0], [.125, 0], [.135, .012], [.135, .022], [.118, .03], [0, .03]], 22), HECHOS.aluminio, en(xd, yd, Z0));
    o.pon(disco([[0, .028], [.07, .028], [.07, .095], [.105, .1], [.105, .112], [.09, .112], [.086, .104], [.06, .09], [0, .09]], 22), HECHOS.aluminio, en(xd, yd, Z0));
    for (const r of [.028, .056]) o.pon(new TorusGeometry(r, .006, 4, 18), HECHOS.acero, en(xd, yd, Z0 + .106));
    for (const a of [0, Math.PI / 2]) o.pon(bloque(.172, .012, .008, .002), HECHOS.acero, en(xd, yd, Z0 + .101, 0, 0, a));
    o.pon(cabeza(.014), HECHOS.oscuro, en(xd, yd, Z0 + .106));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; o.pon(cabeza(.008), HECHOS.oscuro, en(xd + .112 * Math.cos(a), yd + .112 * Math.sin(a), Z0 + .03)); }

    // --- gauge ----------------------------------------------------------------------------------------------------------
    const zg = frente, R = MANDO.esfera, cara = zg + .036;
    o.pon(disco([[0, 0], [R + .006, 0], [R + .006, .03], [0, .03]], 24), HECHOS.acero, en(X, yg, zg));
    o.pon(disco([[R - .006, .028], [R + .006, .028], [R + .006, .056], [R, .064], [R - .006, .06], [R - .006, .028]], 32), HECHOS.aluminio, en(X, yg, zg));
    o.pon(new CircleGeometry(R - .005, 32), ESFERA, en(X, yg, cara));
    const zona = (a: number, b: number, h: Hecho) => o.pon(new RingGeometry(.064, .08, 10, 1, angulo(b), angulo(a) - angulo(b)), h, en(X, yg, cara + .0008));
    zona(PRESION.casa - 8.5, PRESION.casa + 5.3, VERDE); zona(0, 9, ROJO);
    for (let k = 0; k <= 32; k++) { const gorda = k % 4 === 0, a = angulo(k * 2.5), r = gorda ? .068 : .0745; o.pon(bloque(gorda ? .02 : .009, gorda ? .0042 : .0022, .001, 0), TINTA, en(X + r * Math.cos(a), yg + r * Math.sin(a), cara + .0018, 0, 0, a)); }
    // The capillary: from a tee on the delivery pipe to the bottom of the gauge.
    o.pon(varilla(.031, .045, 6), HECHOS.laton, en(xs, 1.10, zv));
    o.pon(tubo([[xs + .02, 1.10, zv], [1.085, 1.10, zv + .004], [1.135, 1.118, zv], [X, 1.145, frente + .03], [X, yg - R - .002, frente + .018]], .0065, 6), HECHOS.laton);
    o.pon(varilla(.012, .024, 6), HECHOS.laton, en(X, yg - R - .012, frente + .018)).pon(barra(new Vector3(xs + .02, 1.10, zv), new Vector3(xs + .048, 1.10, zv), .012, 6), HECHOS.laton);
    // --- seats of the two pilot lamps ---------------------------------------------------------------------------------
    for (const dx of [-.055, .055]) o.pon(disco([[0, 0], [.03, 0], [.03, .01], [.023, .016], [.019, .012], [0, .012]], 14), HECHOS.aluminio, en(X + dx, 1.466, frente));
    this.raiz.add(o.malla(material, guardar), this.valvula, this.aguja);

    // --- what moves ---------------------------------------------------------------------------------------------------
    const v = new Obra().pon(new TorusGeometry(MANDO.rueda, .0135, 8, 28), HECHOS.roja).pon(disco([[0, -.022], [.022, -.022], [.022, .006], [.014, .012], [0, .012]], 14), HECHOS.acero).pon(cabeza(.012), HECHOS.oscuro, en(0, 0, .012));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; v.pon(barra(new Vector3(.012 * Math.cos(a), .012 * Math.sin(a), -.012), new Vector3(.072 * Math.cos(a), .072 * Math.sin(a), 0), .008, 8), HECHOS.acero); }
    this.valvula.position.set(X, y0, zv + .122); this.valvula.add(v.malla(material, guardar));
    const n = new Obra().pon(disco([[0, 0], [.0052, 0], [0, .003]], 3).scale(1, 1, 1), TINTA).pon(bloque(.074, .0076, .0024, 0), TINTA, en(.031, 0, 0)).pon(bloque(.03, .009, .0024, 0), TINTA, en(-.018, 0, -.0002)).pon(disco([[0, -.004], [.011, -.004], [.011, .004], [.007, .007], [0, .007]], 14), HECHOS.laton);
    this.aguja.position.set(X, yg, cara + .008); this.aguja.add(n.malla(material, guardar));

    // --- glass and lamps: their own materials -------------------------------------------------------------------------
    const vidrio = new Mesh(guardar(new CircleGeometry(R - .005, 24)), guardar(new MeshBasicMaterial({ color: "#cfe4ee", transparent: true, opacity: .07, depthWrite: false })));
    vidrio.position.set(X, yg, cara + .022);
    const brillo = new Mesh(guardar(new RingGeometry(.052, .072, 16, 1, 1.9, 1.0)), guardar(new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: .22, depthWrite: false })));
    brillo.position.set(X, yg, cara + .023); this.raiz.add(vidrio, brillo);
    const domo = guardar(new SphereGeometry(.02, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2));
    this.luces = [-.055, .055].map((dx) => { const m = guardar(new MeshBasicMaterial()), luz = new Mesh(domo, m); luz.position.set(X + dx, 1.466, frente + .012); this.raiz.add(luz); return m; });
    this.piloto("lleno"); this.poner(0, PRESION.casa);
  }
  /** `giro` of the valve in radians; `kpa` that the needle shows. */
  poner(giro: number, kpa: number): void { this.valvula.rotation.z = giro; this.aguja.rotation.z = angulo(kpa); }
  /** Left lamp green when the airlock is full, right lamp red when it is empty, both amber while it changes. */
  piloto(estado: Piloto): void {
    const [a, b] = this.luces as [MeshBasicMaterial, MeshBasicMaterial];
    a.color.set(estado === "lleno" ? "#59f08a" : estado === "cambia" ? "#ffb62e" : "#24402c"); b.color.set(estado === "vacio" ? "#ff5238" : estado === "cambia" ? "#ffb62e" : "#4a2420");
  }
  /** Where the hand holds the valve wheel, turning with it, in the world. */
  agarre(salida: Vector3): Vector3 { this.valvula.updateWorldMatrix(true, false); return this.valvula.localToWorld(salida.set(MANDO.rueda * Math.cos(-.35), MANDO.rueda * Math.sin(-.35), .008)); }
}
