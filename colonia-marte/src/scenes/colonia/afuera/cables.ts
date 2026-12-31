/** What joins things: the hub, the inlet of the house, cables lying on the ground with their plugs, clamps and flags, and the guide rope. */
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, RepeatWrapping, SRGBColorSpace, TorusGeometry, Vector3, type MeshLambertMaterial } from "three";
import { barra, C, caja, cil, en, hacia, Obra, torno, tornillo, tubo, type Guardar } from "./forma";
import { largoRuta, puntoEnRuta, tramoDe, type Circulo, type Punto } from "./fisica";
import { CUERDA, CUERDA_ALTO, CUERDA_HUECO } from "./medidas";
import { tender } from "./tender";

const APAGADA = new Color("#3a3138"), AMBAR = new Color("#ffcf6a"), VERDE = new Color("#8cf09a");
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
type Suelo = (x: number, z: number) => number;
/** A socket on the face of something: where it is and which way it looks. */
export interface Enchufe { p: Vector3; n: Vector3; /** On something round: a collar that goes this deep into it. */ asiento?: number; /** Joined to a hose that comes from behind, not to a face. */ empalme?: boolean }
export interface Cable { de: Enchufe; a: Enchufe; por?: readonly Punto[]; grueso: number; color: string; marca: string; banderas?: boolean }

/** How long a plug is, from the face of the socket to where the cable begins. */
export const CLAVIJA = .085;
/** From the middle of the box of the house inlet to any of its faces. */
export const CAJA_TOMA = .075;
/** The two sockets of that box, which stands square to the house: one looks straight at `muro`, the other is on the face, of the rest, that looks most towards the hub. */
export function tomasDeCasa(centro: Vector3, aCentral: Vector3, muro: Vector3): { central: Enchufe; casa: Enchufe } {
  const lado = new Vector3(muro.z, 0, -muro.x), otra = [lado, lado.clone().negate(), muro.clone().negate()].sort((x, y) => y.dot(aCentral) - x.dot(aCentral))[0]!;
  const en_ = (n: Vector3): Enchufe => ({ p: centro.clone().addScaledVector(n, CAJA_TOMA), n }); return { central: en_(otra), casa: en_(muro.clone()) };
}
/** Every part goes a little into the next one: no light passes between them, and no open end of the cable can be seen. */
function clavija(o: Obra, { p, n, asiento, empalme }: Enchufe, grueso: number, marca: string, suelo: Suelo): void {
  const en_ = (d: number) => hacia(p.clone().addScaledVector(n, d), n);
  o.pon(cil(grueso * 1.9, .015, 24), C.aluminio, en_(.0005));
  if (asiento) o.pon(cil(grueso * 2.15, asiento + .001, 28), C.acero, en_(-asiento / 2 + .0005));
  if (empalme) {
    // The back of it closes on the hose, and a foot holds it off the ground.
    o.pon(torno([[grueso * 1.5, 0], [grueso * 1.5, .012], [grueso * 1.05, .034], [.0085, .040]], 20), C.goma, hacia(p.clone().addScaledVector(n, -.004), n.clone().negate()));
    const q = p.clone().addScaledVector(n, .021), h = suelo(q.x, q.z);
    o.pon(caja(.030, q.y - h + .004, .020, .004), C.acero, en(q.x, (q.y + h) / 2 - .002, q.z, 0, Math.atan2(n.x, n.z)));
    o.pon(caja(.070, .008, .034, .002), C.acero, en(q.x, h + .003, q.z, 0, Math.atan2(n.x, n.z)));
  }
  const lado = new Vector3(n.z, 0, -n.x).normalize(); if (lado.lengthSq() < .5) lado.set(1, 0, 0);
  for (const s of [-1, 1]) o.pon(tornillo(.004), C.oscuro, hacia(p.clone().addScaledVector(n, .008).addScaledVector(lado, s * grueso * 1.45), n));
  o.pon(cil(grueso * 1.35, .030, 24), C.acero, en_(.021));
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, up = new Vector3().crossVectors(n, lado); o.pon(caja(.004, .024, .004, .001), C.oscuro, hacia(p.clone().addScaledVector(n, .021).addScaledVector(lado, Math.cos(a) * grueso * 1.36).addScaledVector(up, Math.sin(a) * grueso * 1.36), n)); }
  o.pon(cil(grueso * 1.2, .018, 24), marca, en_(.041));
  o.pon(torno([[grueso * 1.24, -.002], [grueso * 1.20, .010], [grueso * 1.12, .026], [grueso * 1.12, .034], [grueso * 1.06, .038], [grueso * .92, .037]], 24), C.goma, en_(.048));
}

/** The way a cable takes from one plug to the other: it hangs by its weight, bends as much as its stiffness lets it and lies on the ground. */
export function camino({ de, a, por = [], grueso }: Cable, suelo: Suelo): Vector3[] {
  const boca = (e: Enchufe) => ({ p: e.p.clone().addScaledVector(e.n, CLAVIJA), n: e.n });
  return tender(boca(de), boca(a), por, grueso, suelo);
}

export class Red {
  readonly raiz = new Group();
  readonly caminos: Vector3[][] = [];
  /** Thin things that stand: nobody walks through them. */
  readonly palos: Circulo[] = [];
  /** Cells of the ground with a cable over them, to step on it. */
  private sobre = new Map<string, Vector3[]>();
  private barras!: InstancedMesh;
  constructor(cables: readonly Cable[], central: Vector3, toma: Enchufe, private suelo: Suelo, private libre: (x: number, z: number) => boolean, metal: MeshLambertMaterial, tela: MeshLambertMaterial, cuerda: MeshLambertMaterial, guardar: Guardar, private ruta: readonly Punto[] = CUERDA) {
    const o = new Obra(.55, (x, y, z) => y - suelo(x, z)), banderas = new Obra(.12);
    this.hub(o, central, guardar);
    this.inlet(o, toma);
    for (const c of cables) {
      clavija(o, c.de, c.grueso, c.marca, suelo); clavija(o, c.a, c.grueso, c.marca, suelo);
      const via = camino(c, suelo); this.caminos.push(via);
      const dentro = (e: Enchufe) => e.p.clone().addScaledVector(e.n, CLAVIJA - .030);
      o.pon(tubo([dentro(c.de), ...via, dentro(c.a)], c.grueso, c.grueso > .012 ? 14 : 10, .04), c.color);
      this.sujetar(o, via, c);
      if (c.banderas) this.banderines(o, banderas, via);
      for (const p of via) if (p.y - suelo(p.x, p.z) < .08) { const k = `${Math.round(p.x * 4)},${Math.round(p.z * 4)}`, l = this.sobre.get(k); if (l) l.push(p); else this.sobre.set(k, [p]); }
    }
    this.raiz.add(o.malla(metal, guardar));
    this.raiz.add(this.cuerdaGuia(metal, cuerda, guardar));
    tela.side = DoubleSide; this.raiz.add(banderas.malla(tela, guardar));
  }
  /** Height of a cable under a boot at that place, or of the ground. */
  encima(x: number, z: number, y: number): number {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of this.sobre.get(`${Math.round(x * 4) + i},${Math.round(z * 4) + j}`) ?? []) if ((p.x - x) ** 2 + (p.z - z) ** 2 < .075 ** 2) y = Math.max(y, p.y + .016);
    return y;
  }
  /** Ten small lamps on the hub: how much of all the power is coming in. */
  medir(parte: number): void { for (let i = 0; i < 10; i++) this.barras.setColorAt(i, parte * 10 > i + .5 ? (i > 6 ? VERDE : AMBAR) : APAGADA); this.barras.instanceColor!.needsUpdate = true; }

  private hub(o: Obra, c: Vector3, guardar: Guardar): void {
    const y = c.y;
    for (const x of [-.19, .19]) for (const z of [-.12, .12]) { const h = this.suelo(c.x + x * 1.2, c.z + z * 1.2); barra(o, V(c.x + x * 1.2, h, c.z + z * 1.2), V(c.x + x, y + .14, c.z + z), .016, C.aluminio); o.pon(cil(.036, .016, 14), C.oscuro, en(c.x + x * 1.2, h + .006, c.z + z * 1.2)); }
    o.pon(caja(.50, .27, .34, .055), C.blanca, en(c.x, y + .27, c.z));
    o.pon(caja(.515, .035, .355, .015), C.naranja, en(c.x, y + .165, c.z));
    o.pon(caja(.40, .030, .25, .012), C.acero, en(c.x, y + .415, c.z - .02));
    for (const x of [-.232, .232]) { o.pon(tubo([V(c.x + x, y + .395, c.z - .09), V(c.x + x * 1.16, y + .43, c.z - .06), V(c.x + x * 1.16, y + .43, c.z + .06), V(c.x + x, y + .395, c.z + .09)], .010), C.oscuro); for (const z of [-.14, .14]) o.pon(tornillo(.008), C.oscuro, en(c.x + x * .9, y + .405, c.z + z)); }
    for (let k = 0; k < 6; k++) o.pon(caja(.15, .009, .006, .002), C.oscuro, en(c.x + .09, y + .23 + k * .022, c.z + .171));
    o.pon(caja(.14, .10, .006, .002), C.acero, en(c.x - .13, y + .28, c.z + .171));
    for (const x of [-.19, -.07]) for (const h of [.245, .315]) o.pon(tornillo(.006), C.laton, en(c.x + x, y + h, c.z + .175, Math.PI / 2));
    o.pon(caja(.38, .014, .085, .005), C.oscuro, en(c.x, y + .435, c.z + .07, .35));
    this.barras = new InstancedMesh(guardar(caja(.022, .010, .055, .003)), guardar(new MeshBasicMaterial()), 10); guardar(this.barras);
    for (let i = 0; i < 10; i++) { this.barras.setMatrixAt(i, en(c.x - .158 + i * .035, y + .445, c.z + .07, .35)); this.barras.setColorAt(i, APAGADA); }
    this.raiz.add(this.barras);
  }
  /** A box on a post. The socket is on its face: the box is behind it, turned the same way. */
  private inlet(o: Obra, toma: Enchufe): void {
    const p = toma.p.clone().addScaledVector(toma.n, -CAJA_TOMA), giro = Math.atan2(toma.n.x, toma.n.z);
    const h = this.suelo(p.x, p.z);
    o.pon(torno([[0, 0], [.12, 0], [.115, .02], [.05, .04], [.035, .07], [0, .07]], 22), C.oscuro, en(p.x, h - .006, p.z));
    o.pon(cil(.032, p.y - h, 14), C.aluminio, en(p.x, (p.y + h) / 2, p.z));
    o.pon(caja(.15, .20, .15, .016), C.blanca, en(p.x, p.y + .025, p.z, 0, giro));
    o.pon(caja(.155, .030, .155, .012), C.amarillo, en(p.x, p.y + .11, p.z, 0, giro));
    o.pon(torno([[0, 0], [.02, 0], [.016, .018], [0, .024]], 14), C.rojo, en(p.x, p.y + .13, p.z));
  }
  private sujetar(o: Obra, via: readonly Vector3[], c: Cable): void {
    let s = .45;
    for (let i = 3; i + 3 < via.length; i++) {
      const p = via[i]!, q = via[i + 1]!; s += p.distanceTo(q); if (s < 1.0 || p.y - this.suelo(p.x, p.z) > c.grueso + .004) continue; s = 0;
      const d = q.clone().sub(p).setY(0).normalize(), rumbo = Math.atan2(d.x, d.z), lado = V(d.z, 0, -d.x), r = c.grueso + .006;
      o.pon(new TorusGeometry(r, .005, 6, 14, Math.PI), C.acero, en(p.x, p.y, p.z, 0, rumbo));
      for (const k of [-1, 1]) {
        const x = p.x + lado.x * k * (r + .018), z = p.z + lado.z * k * (r + .018), h = this.suelo(x, z);
        o.pon(caja(.040, .007, .026, .002), C.acero, en(x, h + .006, z, 0, rumbo));
        o.pon(torno([[0, 0], [.011, 0], [.010, .009], [0, .012]], 8), C.naranja, en(x + lado.x * k * .006, h + .009, z + lado.z * k * .006));
      }
    }
  }
  private banderines(o: Obra, telas: Obra, via: readonly Vector3[]): void {
    let s = 1.3, n = 0;
    for (let i = 2; i + 2 < via.length; i++) {
      const p = via[i]!, q = via[i + 1]!; s += p.distanceTo(q); if (s < 1.3 || p.y - this.suelo(p.x, p.z) > .06) continue;
      const d = q.clone().sub(p).setY(0).normalize(), x = p.x + d.z * .11, z = p.z - d.x * .11, h = this.suelo(x, z);
      // None where she works or walks by the rope: a flag there would be one more thing to trip on.
      // Nor so near another that she would not fit between the two.
      if (!this.libre(x, z) || this.palos.some((c) => Math.hypot(c.x - x, c.z - z) < .60)) continue;
      s = 0;
      barra(o, V(x, h - .02, z), V(x, h + .50, z), .0065, C.aluminio, 7);
      o.pon(torno([[0, 0], [.012, 0], [.009, .012], [0, .02]], 8), C.laton, en(x, h + .495, z));
      // Each flag hangs as it last fell: there is hardly any air to hold it out.
      const g = new BufferGeometry(), pos: number[] = [], ix: number[] = [], N = 6;
      for (let k = 0; k <= N; k++) { const t = k / N, alto = .13 * (1 - t * .85), ola = Math.sin(t * 7 + n) * .012; for (const v of [0, 1]) pos.push(t * .17, -v * alto - t * t * .045, ola + v * .004 * Math.sin(t * 11)); if (k < N) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3); }
      g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setIndex(ix); g.computeVertexNormals();
      telas.pon(g, n % 2 ? C.amarillo : C.naranja, en(x, h + .49, z, 0, Math.atan2(d.x, d.z) + 1.2 + n));
      this.palos.push({ x, z, r: .02 }); n++;
    }
  }
  private cuerdaGuia(metal: MeshLambertMaterial, cuerda: MeshLambertMaterial, guardar: Guardar): Group {
    const g = new Group(), o = new Obra(.55, (x, y, z) => y - this.suelo(x, z)), largo = largoRuta(this.ruta), tiras: Vector3[][] = [[]], apoyos: number[] = [];
    let puntos = tiras[0]!;
    // A post at every corner and enough between them that the rope never sags low.
    let s0 = 0;
    for (let i = 0; i + 1 < this.ruta.length; i++) { const a = this.ruta[i]!, b = this.ruta[i + 1]!, l = Math.hypot(b.x - a.x, b.z - a.z), n = i === CUERDA_HUECO ? 1 : Math.max(1, Math.ceil(l / 1.4)); for (let k = 0; k < n; k++) apoyos.push(s0 + l * k / n); s0 += l; }
    apoyos.push(largo);
    apoyos.forEach((s, i) => {
      const p = puntoEnRuta(this.ruta, s), h = this.suelo(p.x, p.z), alto = h + CUERDA_ALTO;
      barra(o, V(p.x, h - .03, p.z), V(p.x, alto - .012, p.z), .012, C.aluminio, 9);
      o.pon(torno([[0, 0], [.065, 0], [.058, .012], [.020, .024], [0, .03]], 16), C.oscuro, en(p.x, h - .004, p.z));
      o.pon(new TorusGeometry(.019, .005, 8, 16), C.acero, en(p.x, alto, p.z, 0, Math.atan2(p.dx, p.dz)));
      o.pon(cil(.016, .07, 10), C.naranja, en(p.x, h + CUERDA_ALTO * .72, p.z));
      this.palos.push({ x: p.x, z: p.z, r: .025 });
      if (i && tramoDe(this.ruta, (apoyos[i - 1]! + s) / 2) === CUERDA_HUECO) { puntos = [V(p.x, alto, p.z)]; tiras.push(puntos); }
      else if (i) { const s1 = apoyos[i - 1]!; for (let k = 1; k <= 8; k++) { const t = k / 8, q = puntoEnRuta(this.ruta, s1 + (s - s1) * t), y1 = this.suelo(puntoEnRuta(this.ruta, s1).x, puntoEnRuta(this.ruta, s1).z) + CUERDA_ALTO; puntos.push(V(q.x, y1 + (alto - y1) * t - .03 * Math.sin(t * Math.PI), q.z)); } }
      else puntos.push(V(p.x, alto, p.z));
    });
    // Knotted off at every end.
    for (const t of tiras) for (const q of [t[0]!, t[t.length - 1]!]) o.pon(new TorusGeometry(.017, .010, 8, 14), C.tela, en(q.x, q.y, q.z, 1.2, 0));
    g.add(o.malla(metal, guardar));
    const lazo = document.createElement("canvas"); lazo.width = lazo.height = 64; const c = lazo.getContext("2d")!;
    c.fillStyle = "#d9cdb4"; c.fillRect(0, 0, 64, 64); c.lineWidth = 9; c.strokeStyle = "#a8875f"; for (let k = -64; k < 128; k += 21) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 40, 64); c.stroke(); }
    c.lineWidth = 2; c.strokeStyle = "rgba(90,60,40,0.55)"; for (let k = -64; k < 128; k += 21) { c.beginPath(); c.moveTo(k + 7, 0); c.lineTo(k + 47, 64); c.stroke(); }
    const mapa = guardar(new CanvasTexture(lazo)); mapa.colorSpace = SRGBColorSpace; mapa.wrapS = mapa.wrapT = RepeatWrapping; mapa.repeat.set(largo / .07, 2); cuerda.map = mapa;
    for (const t of tiras) { const tira = new Mesh(guardar(tubo(t, .0115, 8, .05)), cuerda); tira.castShadow = tira.receiveShadow = true; g.add(tira); }
    return g;
  }
}
