/**
 * The level plate: she lays it on the ground, the cap opens, and a steel ball says how steep the place is and to which side. The ball is not told where to go:
 * it feels the part of Mars' gravity that the slope leaves it (five sevenths of it, as a solid ball that rolls), a little drag, and the rim.
 */
import { Color, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, ShaderMaterial, SphereGeometry, Vector3, type BufferGeometry, type Material, type Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GRAVEDAD } from "../../game/fisica-marte";
import type { Caminante } from "../personas/andar";
export const G = GRAVEDAD, RADIO = .17, BOLA = .018, CORRE = .158 - BOLA, ROCE = .0022, BARRA = .195, ALTO_BARRA = .0165, CARA = .011;
export interface Rueda { x: number; z: number; vx: number; vz: number; t: number; /** Seconds it took to reach the rim, once it has. */ llega: number | null }
export const nuevaRueda = (): Rueda => ({ x: 0, z: 0, vx: 0, vz: 0, t: 0, llega: null });
/** One step of the ball on a plate that falls `ax`, `az` metres for each metre along its own axes. */
export function rodar(b: Rueda, ax: number, az: number, dt: number): void {
  const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n, k = 5 / 7 * G;
  for (let i = 0; i < n; i++) {
    const v = Math.hypot(b.vx, b.vz), tira = Math.hypot(ax, az), roce = G * ROCE * 5 / 7; b.t += h;
    if (v < 1e-4 && tira * k <= roce) { b.vx = b.vz = 0; continue; }
    const fx = v > 1e-4 ? b.vx / v : 0, fz = v > 1e-4 ? b.vz / v : 0;
    b.vx += (ax * k - fx * roce) * h; b.vz += (az * k - fz * roce) * h; b.x += b.vx * h; b.z += b.vz * h;
    const r = Math.hypot(b.x, b.z);
    if (r > CORRE) {
      const nx = b.x / r, nz = b.z / r, vn = b.vx * nx + b.vz * nz; if (b.llega === null) b.llega = b.t;
      b.x = nx * CORRE; b.z = nz * CORRE; if (vn > 0) { b.vx -= nx * vn * 1.32; b.vz -= nz * vn * 1.32; } const f = Math.exp(-1.4 * h); b.vx *= f; b.vz *= f;
    }
  }
}
type Estado = "mano" | "baja" | "cae" | "abre" | "rueda" | "sube";
export type SucesoPlato = "apoya" | "abre" | "borde" | "mano";
const suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); }, X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
export class Plato {
  readonly raiz = new Group(); estado: Estado = "mano"; bola = nuevaRueda(); /** 0 in the hand and standing, 1 down on the ground and crouched. */ k = 0;
  private t = 0; private y = 0; private vy = 0; private esfera: Mesh; private tapa: Object3D | null = null; private luces: Mesh[] = []; private giroBola = new Quaternion();
  private suelo0 = new Vector3(); private sueloQ = new Quaternion(); private cae = { x: 0, z: 0 }; private deP = new Vector3(); private deQ = new Quaternion();
  constructor(private quien: Caminante, private suelo: (x: number, z: number) => number, /** The same with what lies on it, such as slabs. */ private encima: (x: number, z: number) => number, private ocurre: (s: SucesoPlato) => void) {
    const cromo = new ShaderMaterial({ uniforms: { uSol: { value: new Vector3(0, 1, 0) } },
      vertexShader: "varying vec3 n, w; void main() { n = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader: `varying vec3 n, w; uniform vec3 uSol; void main() { vec3 N = normalize(n), V = normalize(cameraPosition - w), R = reflect(-V, N); float s = max(dot(R, uSol), 0.0);
        vec3 c = 0.72 * (R.y > 0.0 ? mix(vec3(0.86, 0.66, 0.48), vec3(0.62, 0.42, 0.40), smoothstep(0.0, 0.7, R.y)) : mix(vec3(0.62, 0.52, 0.46), vec3(0.92, 0.87, 0.80), smoothstep(-0.05, -0.55, R.y))); c = mix(c * 0.92, vec3(0.20, 0.13, 0.17), smoothstep(-0.10, 0.0, R.y) * (1.0 - smoothstep(0.0, 0.10, R.y)) * 0.8);
        c += vec3(1.0, 0.96, 0.88) * (smoothstep(0.985, 0.996, s) + 0.25 * pow(s, 24.0)); gl_FragColor = vec4(c, 1.0); }` });
    this.esfera = new Mesh(new SphereGeometry(BOLA, 32, 24), cromo); this.raiz.add(this.esfera);
  }
  set sol(v: Vector3) { ((this.esfera.material as ShaderMaterial).uniforms.uSol!.value as Vector3).copy(v); }
  async cargar(url: string, material: Material): Promise<this> {
    const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url); g.scene.updateMatrixWorld(true);
    // Modelled with the bar towards +z, where she stands.
    g.scene.traverse((o) => { if (o instanceof Mesh && o.name !== "estaca") { const q = o.geometry as BufferGeometry; q.applyMatrix4(o.matrixWorld); const m = new Mesh(q, material); m.castShadow = m.receiveShadow = true; m.name = o.name; this.raiz.add(m); if (o.name === "tapa") this.tapa = m; } });
    // A ring of small lights under the rim: the ones next to the ball stay lit.
    const c = new SphereGeometry(.0058, 12, 8); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, l = new Mesh(c, new MeshBasicMaterial({ color: "#5b4a52" })); l.position.set(Math.sin(a) * .1675, .0252, Math.cos(a) * .1675); l.scale.y = .45; this.raiz.add(l); this.luces.push(l); }
    this.esfera.castShadow = true; return this;
  }
  get libre(): boolean { return this.estado === "mano" && this.k < .02; }
  get quieta(): boolean { return this.estado === "rueda" && this.bola.llega !== null && this.bola.t - this.bola.llega > .9; }
  /** How much the ground falls under the plate, in degrees. */
  get pendiente(): number { return Math.atan(Math.hypot(this.cae.x, this.cae.z)) * 180 / Math.PI; }
  poner(): void { if (this.libre && this.quien.apoyada) { this.estado = "baja"; this.t = 0; this.asiento(); } }
  levantar(): void { if (this.estado === "abre" || this.estado === "rueda") { this.estado = "sube"; this.t = 0; } }
  /** Where it will lie: it stands on three feet, so it takes the plane of those three points. */
  private asiento(): void {
    const { quien: q, suelo } = this, alza = (x0: number, z0: number) => { let de = 9, a = 0; for (let i = 0; i < 13; i++) { const r = i ? (i > 6 ? .16 : .09) : 0, g = i * 1.047, x = x0 + Math.sin(g) * r, z = z0 + Math.cos(g) * r, h = this.encima(x, z) - suelo(x, z); de = Math.min(de, h); a = Math.max(a, h); } return { a, hueco: a - de }; };
    // She looks for a spot where it lies whole, on a slab or on the sand and not across an edge: the nearest that will do.
    let c = q.alMundo(new Vector3(.03, 0, -.40)), mejor = alza(c.x, c.z); for (const [u, w] of [[.03, -.40], [.10, -.40], [-.05, -.40], [.03, -.46], [.12, -.46], [-.07, -.46], [.15, -.36], [.18, -.42], [-.10, -.38]] as const) { const p = q.alMundo(new Vector3(u, 0, w)), v = alza(p.x, p.z); if (v.hueco < mejor.hueco - .004) { mejor = v; c = p; } }
    const pies = [0, 1, 2].map((i) => { const a = q.rumbo + Math.PI + i * Math.PI * 2 / 3, p = new Vector3(c.x + Math.sin(a) * .136, 0, c.z + Math.cos(a) * .136); p.y = suelo(p.x, p.z); return p; });
    const n = new Vector3().crossVectors(_b.copy(pies[1]!).sub(pies[0]!), _c.copy(pies[2]!).sub(pies[0]!)).normalize(); if (n.y < 0) n.negate();
    this.suelo0.copy(pies[0]!).add(pies[1]!).add(pies[2]!).divideScalar(3);
    // Its feet can be set: it lies as the ground does, on the highest thing under it.
    this.suelo0.y += mejor.a; this.sueloQ.setFromUnitVectors(Y, n).multiply(_q.setFromAxisAngle(Y, q.rumbo));
    // Downhill, written along the plate's own axes.
    const baja = _b.set(n.x / n.y, 0, n.z / n.y).applyAxisAngle(Y, -q.rumbo); this.cae = { x: baja.x, z: baja.z };
  }
  /** Hanging from her right hand like a case: bar along the way she goes, the face outwards. In the world. */
  private colgada(p: Vector3, q: Quaternion, paso: number): void {
    const e = this.quien.e, s = e.P("brazoD"); _m.makeBasis(_a.set(0, 0, 1), _b.set(1, 0, 0), _c.set(0, 1, 0)); q.setFromRotationMatrix(_m).premultiply(_q.setFromAxisAngle(X, paso * .5)).premultiply(_q.setFromAxisAngle(_v.set(0, 0, 1), .10));
    const barra = _v.set(s.x + .085, s.y - .262, s.z - .015 - paso * .10); p.set(0, -ALTO_BARRA, -BARRA).applyQuaternion(q).add(barra); q.premultiply(_q.setFromAxisAngle(Y, this.quien.rumbo)); this.quien.alMundo(p);
  }
  /** After she has moved: what hangs from her hand goes with her in that same moment. `x`, `y`, `z` and `rumbo`: where she was. */
  tras(x: number, y: number, z: number, rumbo: number): void { if (this.estado !== "mano") return; const q = this.quien, p = this.raiz.position, g = q.rumbo - rumbo; p.set(p.x - x, p.y - y, p.z - z).applyAxisAngle(Y, g).add(q.pos); this.raiz.quaternion.premultiply(_q.setFromAxisAngle(Y, g)); }
  /** Before the pose: what her body and hands must do. */
  antes(dt: number): void {
    const q = this.quien, e = q.e; this.t += dt; const v = q.rapidez, di = q.alCuerpo(_a.copy(q.pies[0].tobillo)).z - q.alCuerpo(_b.copy(q.pies[1].tobillo)).z;
    this.paso += (Math.max(-1, Math.min(1, -di / .40)) * Math.min(1, v * .9) - this.paso) * Math.min(1, dt * 9);
    const va = (a: number, b: number) => { this.k = Math.min(1, Math.max(0, this.k + dt / (a ? .85 : .80) * (b ? 1 : -1))); };
    // She stops first: the place is looked for from where she really ends.
    if (this.estado === "baja" && this.k === 0 && v > .05) { this.asiento(); this.t = 0; }
    else if (this.estado === "baja") va(1, 1); else if (this.estado === "sube") va(0, 0);
    const s = suave(this.k); q.baja = .298 * s; q.inclina = .94 * s;
    this.colgada(this.deP, this.deQ, this.paso);
    const en = this.raiz.position, gi = this.raiz.quaternion;
    if (this.estado === "mano") { en.copy(this.deP); gi.copy(this.deQ); }
    else if (this.estado === "baja" || this.estado === "sube") {
      // Out to the side of the leg, and flat over the place; the last hand's breadth it falls by itself.
      en.lerpVectors(this.deP, _c.copy(this.suelo0).setY(this.suelo0.y + (this.estado === "baja" ? .075 : .012)), s); q.alCuerpo(en); en.x += .13 * Math.sin(Math.PI * s); q.alMundo(en); gi.slerpQuaternions(this.deQ, this.sueloQ, suave(this.k * 1.15 - .05));
      if (this.estado === "baja" && this.k >= 1) { this.estado = "cae"; this.t = 0; this.y = .075; this.vy = 0; this.bola = nuevaRueda(); }
      if (this.estado === "sube" && this.k <= 0) { this.estado = "mano"; this.ocurre("mano"); }
    } else {
      if (this.estado === "cae") { this.vy -= G * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; if (this.vy < -.25) this.ocurre("apoya"); this.vy *= -.22; if (Math.abs(this.vy) < .06) { this.vy = 0; if (this.t > .45) { this.estado = "abre"; this.t = 0; this.ocurre("abre"); } } } }
      en.copy(this.suelo0); en.y += this.y; gi.copy(this.sueloQ);
      if (this.estado === "abre" && this.t > .30) { this.estado = "rueda"; this.t = 0; }
      if (this.estado === "rueda") { const antes = this.bola.llega; rodar(this.bola, this.cae.x, this.cae.z, dt); if (antes === null && this.bola.llega !== null) this.ocurre("borde"); }
    }
    // The right hand never lets the bar go but while the plate lies on the ground; then it rests over it.
    const suelta = this.estado === "cae" || this.estado === "abre" || this.estado === "rueda" ? 1 : 0; this.abierta += (suelta - this.abierta) * Math.min(1, dt * 7);
    const ang = .15 + .75 * s, dedos = _a.set(0, -Math.sin(ang), -Math.cos(ang)), alc = (x: Vector3) => q.alCuerpo(x), dir = (x: Vector3) => x.applyQuaternion(gi).applyAxisAngle(Y, -q.rumbo), barra = alc(_b.set(0, ALTO_BARRA, BARRA).applyQuaternion(gi).add(en));
    q.manos.D = q.empunar("D", barra.clone().add(_c.set(.02, .045, .03).multiplyScalar(this.abierta)), dir(dedos.clone()), dir(_c.set(-1, 0, 0)).clone(), .0085, 1);
    // The other one steadies the rim, and on the ground it rests on her knee.
    const ap = suave((this.k - .25) / .6), borde = alc(_b.set(-.150, .020, .050).applyQuaternion(gi).add(en)).clone(), rod = e.P("piernaI"), apoya = _c.set(rod.x + .005, rod.y + .050, rod.z - .035);
    q.manos.I = ap > 0 ? q.agarrar("I", borde.lerp(apoya, suave(this.abierta)), _a.set(.35, -.45, -.82).normalize(), _v.set(.85, .30, .20).normalize(), .25, ap) : null;
    if (s > .3) { const b = this.estado === "rueda" ? _b.set(this.bola.x, CARA, this.bola.z) : _b.set(0, CARA, 0); alc(b.applyQuaternion(gi).add(en)).sub(e.P("cabeza")).normalize(); q.mira.lerp(b, s).normalize(); }
    this.pintar(dt);
  }
  private paso = 0; private abierta = 0; private tapaK = 0;
  private pintar(dt: number): void {
    const abre = this.estado === "abre" || this.estado === "rueda" ? 1 : 0; this.tapaK += (abre - this.tapaK) * Math.min(1, dt * 11);
    if (this.tapa) { this.tapa.position.set(0, this.tapaK * .022, -this.tapaK * .034); this.tapa.rotation.x = -this.tapaK * 1.35; }
    const b = this.bola, vale = this.estado === "rueda"; this.esfera.visible = this.tapaK > .05;
    if (!vale && this.estado !== "abre") { b.x *= Math.exp(-dt * 6); b.z *= Math.exp(-dt * 6); }
    const v = Math.hypot(b.vx, b.vz); if (vale && v > 1e-3) this.giroBola.premultiply(_q.setFromAxisAngle(_a.set(b.vz / v, 0, -b.vx / v), v * dt / BOLA));
    this.esfera.position.set(b.x, CARA + BOLA, b.z); this.esfera.quaternion.copy(this.giroBola);
    const toca = vale && b.llega !== null, a = Math.atan2(b.x, b.z);
    this.luces.forEach((l, i) => { const d = Math.abs(Math.atan2(Math.sin(i / 24 * Math.PI * 2 - a), Math.cos(i / 24 * Math.PI * 2 - a))), k = toca ? Math.max(0, 1 - d / .50) : 0; (l.material as MeshBasicMaterial).color.lerpColors(APAGADA, PRENDIDA, k); });
  }
  dispose(): void { this.raiz.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); if (o.material instanceof MeshBasicMaterial || o.material instanceof ShaderMaterial) o.material.dispose(); } }); }
}
const APAGADA = new Color("#4b3d48"), PRENDIDA = new Color("#ffd47a"), _a = new Vector3(), _b = new Vector3(), _c = new Vector3(), _v = new Vector3(), _q = new Quaternion(), _m = new Matrix4();
