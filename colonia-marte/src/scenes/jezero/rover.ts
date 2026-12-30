/**
 * Iris on the ground. Four wheels and two rockers joined by a differential: with four points of support and four freedoms (height, roll,
 * and one tilt for each side) every wheel always stands on what is under it, stones too, and the body takes the mean of both sides.
 * It is what a passive suspension does. Wheels turn what they travel; to turn, one side goes faster than the other.
 */
import { BufferGeometry, CapsuleGeometry, Group, MeshBasicMaterial, Mesh, Object3D, Quaternion, Vector3, type Material } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { conNiveles } from "./niveles";
import { GRAVEDAD } from "../../game/fisica-marte";
export const RUEDA = .235, EJES = .36, VIA = .42, G = GRAVEDAD;
const Y = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0);
type Suelo = (x: number, z: number) => number;
/** Height of the axle of a wheel that rests on uneven ground: the round of the wheel cannot go through anything. */
export function sobre(suelo: Suelo, x: number, z: number, dx: number, dz: number, r = RUEDA): number {
  let h = -Infinity;
  for (let k = -5; k <= 5; k++) { const s = k / 5.5 * r; h = Math.max(h, suelo(x + dx * s, z + dz * s) + Math.sqrt(r * r - s * s)); }
  return h;
}
export interface Apoyo { x: number; z: number; y: number; gira: number; v: number }
export class Iris {
  readonly raiz = new Group();
  readonly pos = new Vector3(); rumbo = 0; v = 0; giro = 0;
  readonly ruedas: Apoyo[] = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(() => ({ x: 0, z: 0, y: 0, gira: 0, v: 0 }));
  /** What the driver asks: metres per second ahead, and radians per second. */
  pide = { v: 0, w: 0, brazoD: .30, brazoT: .55, tambor: 0, mira: 0 };
  private p: Record<string, Object3D> = {}; private base = new Map<string, Quaternion>();
  private lado = [{ y: 0, a: 0 }, { y: 0, a: 0 }]; private brazoD = .30; private brazoT = .55; private tambor = 0;
  /** The mast is long and thin: it answers late to what the body does. */
  private cabeceo = { x: 0, v: 0 }; private balanceo = { x: 0, v: 0 }; private antes = { v: 0, a: 0, b: 0 }; private ojos = 0;
  constructor(private suelo: Suelo) {}
  async cargar(url: string, material: Material): Promise<this> {
    const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url), cuerpo = new Group(); this.p.cuerpo = cuerpo; this.raiz.add(cuerpo);
    const piezas: Record<string, Mesh> = {}; g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => { if (o instanceof Mesh) piezas[o.name] = o; });
    const padre: Record<string, string> = { rueda_di: "balancin_i", rueda_ti: "balancin_i", rueda_dd: "balancin_d", rueda_td: "balancin_d", balancin_i: "cuerpo", balancin_d: "cuerpo", brazo_d: "cuerpo", brazo_t: "cuerpo", mastil: "cuerpo", tambor_d: "brazo_d", tambor_t: "brazo_t", cabeza: "mastil" };
    const eje: Record<string, Vector3> = { cuerpo: new Vector3() };
    for (const [n, m] of Object.entries(piezas)) { eje[n] = n === "cuerpo" ? new Vector3() : m.getWorldPosition(new Vector3()); const gm = m.geometry as BufferGeometry; gm.rotateY(Math.PI); eje[n]!.set(-eje[n]!.x, eje[n]!.y, -eje[n]!.z); const q = conNiveles(new Mesh(gm, material), m); q.castShadow = q.receiveShadow = true; q.name = n; if (n === "cuerpo") cuerpo.add(q); else { const h = new Group(); h.add(q); this.p[n] = h; } }
    for (const [n, de] of Object.entries(padre)) { this.p[de]!.add(this.p[n]!); this.p[n]!.position.copy(eje[n]!).sub(eje[de]!); this.base.set(n, new Quaternion()); }
    // The face: two lights behind the glass of its display. They blink, and look where it looks.
    const c = this.p.cabeza!, luz = new MeshBasicMaterial({ color: "#9fe3f5" }), o = new CapsuleGeometry(.0085, .016, 6, 14);
    for (const s of [-1, 1]) { const e = new Mesh(o, luz); e.position.set(s * .040, .073, -.0885); e.name = "ojo"; c.add(e); this.pupilas.push(e); }
    return this;
  }
  private pupilas: Mesh[] = []; private pestaneo = 2;
  plantar(x: number, z: number, rumbo: number): void { this.pos.set(x, 0, z); this.rumbo = rumbo; this.v = this.giro = 0; for (let i = 0; i < 3; i++) this.asentar(1); }
  private asentar(k: number): void {
    const c = Math.cos(this.rumbo), s = Math.sin(this.rumbo);
    this.ruedas.forEach((r, i) => {
      const l = i % 2 ? VIA : -VIA, a = i < 2 ? -EJES : EJES; r.x = this.pos.x + l * c + a * s; r.z = this.pos.z - l * s + a * c;
      const h = sobre(this.suelo, r.x, r.z, -s, -c); r.y += (h - r.y) * Math.max(k, h > r.y ? .55 : 0);   // up at once against a stone; down as fast as it falls
    });
    [0, 1].forEach((l) => { const d = this.ruedas[l]!, t = this.ruedas[l + 2]!; this.lado[l] = { y: (d.y + t.y) / 2, a: Math.asin(Math.max(-.9, Math.min(.9, (d.y - t.y) / (2 * EJES)))) }; });
  }
  paso(dt: number): void {
    const q = this.pide, sube = (this.lado[0]!.a + this.lado[1]!.a) / 2, lleva = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));
    // Heavy and with small motors: it takes time to start, and a slope costs it speed.
    this.v = lleva(this.v, q.v * (1 - .9 * Math.max(0, Math.sin(sube)) * Math.sign(q.v || 1)), 2.6); this.giro = lleva(this.giro, q.w, 3.2);
    this.rumbo += this.giro * dt; this.pos.x -= Math.sin(this.rumbo) * this.v * dt * Math.cos(sube); this.pos.z -= Math.cos(this.rumbo) * this.v * dt * Math.cos(sube);
    this.asentar(1 - Math.exp(-dt * 26));
    this.ruedas.forEach((r, i) => { r.v = this.v + this.giro * (i % 2 ? 1 : -1) * VIA * 1.25; r.gira += r.v / RUEDA * dt; });
    const [I, D] = this.lado as [{ y: number; a: number }, { y: number; a: number }], cabeceo = (I.a + D.a) / 2, rola = Math.asin(Math.max(-.9, Math.min(.9, (D.y - I.y) / (2 * VIA))));
    this.pos.y = (I.y + D.y) / 2 - RUEDA;
    const cu = this.p.cuerpo!; this.raiz.position.copy(this.pos); this.raiz.quaternion.setFromAxisAngle(Y, this.rumbo);
    // Turns about the line of the axles, which is one wheel above the ground.
    cu.rotation.set(cabeceo, 0, rola, "YXZ"); cu.position.set(0, RUEDA, 0).sub(new Vector3(0, RUEDA, 0).applyQuaternion(cu.quaternion));
    this.p.balancin_d!.rotation.x = I.a - cabeceo; this.p.balancin_i!.rotation.x = D.a - cabeceo;   // the model was named from its front
    (["rueda_dd", "rueda_di", "rueda_td", "rueda_ti"] as const).forEach((n, i) => { this.p[n]!.rotation.x = -this.ruedas[i]!.gira; });
    this.brazoD = lleva(this.brazoD, q.brazoD, 1.6); this.brazoT = lleva(this.brazoT, q.brazoT, 1.6); this.tambor += q.tambor * dt;
    this.p.brazo_d!.rotation.x = this.brazoD; this.p.brazo_t!.rotation.x = -this.brazoT; this.p.tambor_d!.rotation.x = -this.tambor; this.p.tambor_t!.rotation.x = this.tambor * .0;
    // Mast: 14 rad/s, little damping, pushed by what the body does.
    const empuje = (r: { x: number; v: number }, f: number) => { r.v += (f - 190 * r.x - 5.5 * r.v) * dt; r.x += r.v * dt; };
    empuje(this.cabeceo, (this.v - this.antes.v) / dt * 1.6 - (cabeceo - this.antes.a) / dt * 7); empuje(this.balanceo, -(rola - this.antes.b) / dt * 7); this.antes = { v: this.v, a: cabeceo, b: rola };
    this.pestaneo -= dt; if (this.pestaneo < -.14) this.pestaneo = 2.2 + 2.4 * Math.abs(Math.sin(this.pos.x * 9 + this.tambor + this.rumbo));
    this.pupilas.forEach((e, i) => { e.scale.y = this.pestaneo < 0 ? .12 : 1; e.position.x = (i ? 1 : -1) * .040 - this.ojos * .016; });
    this.ojos = lleva(this.ojos, q.mira, 4); this.p.mastil!.rotation.set(this.cabeceo.x * .5, 0, this.balanceo.x * .5); this.p.cabeza!.rotation.set(-cabeceo * .7 + this.cabeceo.x, this.ojos, -rola * .7 + this.balanceo.x, "YXZ");
  }
  parte(n: string): Object3D { return this.p[n]!; }
}
export const EJE_X = X;
