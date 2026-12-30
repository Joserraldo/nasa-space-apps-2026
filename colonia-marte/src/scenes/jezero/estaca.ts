/** The stake that says "here": it rides under her pack, and she drives it into the sand with both hands. Its light stays on. */
import { Group, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3, type BufferGeometry, type Material } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { Caminante } from "../personas/andar";
const SESGO = -.62, LARGO = .515, HONDO = .15, AGARRE = .345, Y = new Vector3(0, 1, 0), suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
export class Estaca {
  readonly raiz = new Group(); /** How crouched she is over it. */ k = 0; puesta = false; private t = -1; private pedida = false; private sitio = new Vector3(); private foco = new Mesh(new SphereGeometry(.0105, 16, 12), new MeshBasicMaterial({ color: "#5b4a52" })); private golpes = 0; private brilla = 0;
  constructor(private quien: Caminante, private suelo: (x: number, z: number) => number, private clava: () => void) { this.foco.position.y = LARGO - .005; this.raiz.add(this.foco); }
  async cargar(url: string, material: Material): Promise<this> {
    const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url); g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => { if (o instanceof Mesh && o.name === "estaca") { const q = o.geometry as BufferGeometry; q.applyMatrix4(o.matrixWorld); const m = new Mesh(q, material); m.castShadow = m.receiveShadow = true; this.raiz.add(m); } }); return this;
  }
  get libre(): boolean { return this.t < 0 && !this.pedida; }
  pedir(): void { this.pedida = true; }
  antes(dt: number): void {
    const q = this.quien, e = q.e, p = this.raiz.position, r = this.raiz.quaternion;
    // It waits until the plate is back in her hand.
    if (this.pedida && q.apoyada && q.baja < .004) { this.pedida = false; this.t = 0; this.golpes = 0; q.alMundo(this.sitio.set(-.085, 0, -.30)); this.sitio.y = this.suelo(this.sitio.x, this.sitio.z); }
    if (this.puesta) { this.brilla += dt; const k = .72 + .28 * Math.sin(this.brilla * 2.6); (this.foco.material as MeshBasicMaterial).color.setRGB(1.0 * k, .78 * k, .36 * k); }
    if (this.t < 0) { if (!this.puesta) this.enLaMochila(p, r); return; }
    this.t += dt; const t = this.t;
    // Out of the pack, over the place, two pushes with her weight on it, and up.
    const saca = suave(t / .75), baja1 = suave((t - .95) / .30), baja2 = suave((t - 1.50) / .32), sube = suave((t - 2.15) / .6), hondo = HONDO * (.55 * baja1 + .45 * baja2);
    if (this.golpes === 0 && t > 1.20) { this.golpes = 1; this.clava(); } if (this.golpes === 1 && t > 1.76) { this.golpes = 2; this.puesta = true; this.clava(); }
    this.k = suave((t - .30) / .6) * (1 - sube); const carga = (baja1 - suave((t - 1.27) / .2)) + baja2; q.baja = .10 * this.k + .055 * Math.max(0, Math.min(1, carga)) * (1 - sube) + .05 * baja1 * (1 - sube); q.inclina = .52 * this.k + .12 * Math.max(0, Math.min(1, carga)) * (1 - sube);
    this.enLaMochila(_p, _q); _d.copy(this.sitio); _d.y += .03 * (1 - baja1) - hondo; _r.setFromAxisAngle(Y, q.rumbo);
    p.lerpVectors(_p, _d, saca); q.alCuerpo(p); p.x -= .17 * Math.sin(Math.PI * saca); p.y += .12 * Math.sin(Math.PI * saca); q.alMundo(p); r.slerpQuaternions(_q, _r, saca);
    const w = Math.min(1, t / .35) * (1 - sube), eje = q.alCuerpo(_d.set(0, AGARRE, 0).applyQuaternion(r).add(p)).clone();
    q.manos.I = w > 0 ? q.empunar("I", eje, _a.set(.30, -.25, -.92).normalize(), _b.set(.05, 1, 0).normalize(), .0105, w) : null;
    q.mira.lerp(eje.sub(e.P("cabeza")).normalize(), this.k).normalize();
    if (t > 2.80) { this.t = -1; this.k = 0; q.baja = q.inclina = 0; q.manos.I = null; }
  }
  /** After she has moved: what is on her back goes with her in that same moment. */
  tras(): void { if (this.t < 0 && !this.puesta) this.enLaMochila(this.raiz.position, this.raiz.quaternion); }
  /** Strapped aslant on the back of the pack: upright it would touch the helmet, and across it would be in the way of her arms. */
  private enLaMochila(p: Vector3, r: Quaternion): void {
    const q = this.quien, e = q.e, m = e.Q("mochila"); _o.setFromAxisAngle(Z, SESGO); r.copy(m).multiply(_o); p.set(Math.sin(SESGO) * LARGO / 2, .640 - Math.cos(SESGO) * LARGO / 2, .158).sub(e.R("mochila")).applyQuaternion(m).add(e.P("mochila")); r.premultiply(_o.setFromAxisAngle(Y, q.rumbo)); q.alMundo(p);
  }
  dispose(): void { this.raiz.traverse((o) => { if (o instanceof Mesh) o.geometry.dispose(); }); (this.foco.material as MeshBasicMaterial).dispose(); }
}
const Z = new Vector3(0, 0, 1), _p = new Vector3(), _d = new Vector3(), _a = new Vector3(), _b = new Vector3(), _q = new Quaternion(), _r = new Quaternion(), _o = new Quaternion();
