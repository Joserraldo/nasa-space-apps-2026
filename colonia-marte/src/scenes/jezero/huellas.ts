/**
 * What presses the sand leaves its mark. Marks are stamped as heights in a picture that goes with her: it covers
 * 26 m and repeats, so moving only means wiping the strip that comes in. Every mark is also remembered, and is pressed again when she comes back to it.
 */
import { AddEquation, CustomBlending, Mesh, MeshBasicMaterial, NoBlending, RepeatWrapping, HalfFloatType, InstancedMesh, LinearFilter, Matrix4, OneFactor, OrthographicCamera, PlaneGeometry, Quaternion, RedFormat, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget, type WebGLRenderer } from "three";
const LADO = 4096, MAX = 4096, MEDIO = 13, CELDA = MEDIO / 4, POR_CELDA = 900;
interface Marca { x: number; z: number; rumbo: number; ancho: number; largo: number; tipo: number }
const modulo = (a: number, n: number) => ((a % n) + n) % n;
export class Huellas {
  readonly mapa = new WebGLRenderTarget(LADO, LADO, { format: RedFormat, type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, depthBuffer: false });
  /** Middle of what is covered, half its side without the strip that is changing, and points across. */
  readonly uniformes = { tHuella: { value: this.mapa.texture }, uHuella: { value: new Vector4(0, 0, MEDIO, LADO) } };
  private escena = new Scene(); private camara = new OrthographicCamera(0, 2 * MEDIO, 2 * MEDIO, 0, -1, 1); private malla: InstancedMesh; private n = 0; private m = new Matrix4(); private q = new Quaternion(); private limpio = false;
  private celdas = new Map<string, Marca[]>(); private cola: Marca[] = []; private borra: [number, number, number, number][] = []; private i = NaN; private j = NaN;
  private goma = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: 0, blending: NoBlending, depthTest: false, depthWrite: false })); private limpia = new Scene();
  constructor() {
    this.goma.frustumCulled = false; this.limpia.add(this.goma);
    const f = new ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor,
      vertexShader: "varying vec2 p; varying float tipo; void main() { p = position.xy * 2.0; tipo = instanceMatrix[3].z; mat4 m = instanceMatrix; m[3].z = 0.0; gl_Position = projectionMatrix * viewMatrix * m * vec4(position.xy, 0.0, 1.0); }",
      // Depth in centimetres: a wheel leaves a flat bed with the bars of its treads and a small bank at each side; a boot, its sole and heel.
      fragmentShader: `varying vec2 p; varying float tipo;
        float az(vec2 q) { return fract(sin(dot(floor(q), vec2(12.98, 78.23))) * 43758.5); }
        void main() { float h = 0.0;
          if (tipo < 0.5) { float x = abs(p.x) / 0.72, dentro = 1.0 - smoothstep(0.86, 1.0, x), fin = 1.0 - smoothstep(0.7, 1.0, abs(p.y)); h = (-0.45 * dentro - 0.42 * dentro * smoothstep(0.25, 0.75, 0.5 + 0.5 * cos(p.y * 3.1416)) + 0.36 * smoothstep(0.86, 1.05, x) * (1.0 - smoothstep(1.10, 1.38, x))) * fin; }
          else if (tipo > 1.5) { float d = length(p) * 1.15; h = -0.30 * (1.0 - smoothstep(0.92, 0.98, d)) - 0.45 * smoothstep(0.90, 0.94, d) * (1.0 - smoothstep(0.98, 1.01, d)) + 0.22 * smoothstep(0.99, 1.02, d) * (1.0 - smoothstep(1.03, 1.12, d)); }
          else { vec2 q = p * vec2(1.25, 1.12); float ancho = mix(0.62, 0.82, smoothstep(-0.2, 0.5, q.y)) * (1.0 - 0.22 * exp(-pow((q.y + 0.12) / 0.2, 2.0))), d = max(abs(q.x) / ancho, 0.0), e = length(vec2(d, max(0.0, abs(q.y) - 0.55) / 0.45)); float s = 1.0 - smoothstep(0.72, 1.0, e);
            h = -1.0 * s - 0.22 * s * smoothstep(0.30, 0.55, abs(fract(q.y * 4.5) - 0.5) * 2.0) + 0.34 * smoothstep(0.86, 1.06, e) * (1.0 - smoothstep(1.06, 1.40, e)); h *= 0.86 + 0.28 * az(p * 9.0); }
          gl_FragColor = vec4(h, 0.0, 0.0, 1.0); }` });
    this.malla = new InstancedMesh(new PlaneGeometry(1, 1), f, MAX); this.malla.frustumCulled = false; this.malla.count = 0; this.escena.add(this.malla);
  }
  private dentro(o: Marca): boolean { return Math.floor(o.x / CELDA) >= this.i - 4 && Math.floor(o.x / CELDA) < this.i + 4 && Math.floor(-o.z / CELDA) >= this.j - 4 && Math.floor(-o.z / CELDA) < this.j + 4; }
  private marcar(x: number, z: number, rumbo: number, ancho: number, largo: number, tipo: number): void {
    const o = { x, z, rumbo, ancho, largo, tipo }, k = `${Math.floor(x / CELDA)},${Math.floor(-z / CELDA)}`, l = this.celdas.get(k);
    if (l) { l.push(o); if (l.length > POR_CELDA) l.splice(0, 100); } else this.celdas.set(k, [o]);
    if (this.dentro(o)) this.cola.push(o);
  }
  /** One tread of a wheel. The mark is wider than the wheel, for the bank at each side, and as long as two treads. */
  rueda(x: number, z: number, rumbo: number, ancho = .30, largo = .066): void { this.marcar(x, z, rumbo, ancho, largo, 0); }
  bota(x: number, z: number, rumbo: number, hondo = 1): void { this.marcar(x, z, rumbo, .125 * hondo, .27 * hondo, 1); }
  /** The ring that the level plate leaves. */
  plato(x: number, z: number, radio: number): void { this.marcar(x, z, 0, radio * 2.3, radio * 2.3, 2); }
  /** Keeps the picture round her. What comes in is wiped and gets back the marks it had. */
  seguir(x: number, z: number): void {
    const i = Math.floor(x / CELDA + .5), j = Math.floor(-z / CELDA + .5); if (i === this.i && j === this.j) return;
    const di = Number.isNaN(this.i) ? 99 : i - this.i, dj = Number.isNaN(this.j) ? 99 : j - this.j, L = 2 * MEDIO, entra = new Set<string>();
    const tira = (a: number, columna: boolean) => { const p = modulo(a, 8) * CELDA; this.borra.push(columna ? [p, 0, CELDA, L] : [0, p, L, CELDA]); for (let b = -4; b < 4; b++) entra.add(columna ? `${a},${j + b}` : `${i + b},${a}`); };
    if (Math.abs(di) >= 8 || Math.abs(dj) >= 8) for (let a = -4; a < 4; a++) tira(i + a, true);
    else { for (let a = 1; a <= Math.abs(di); a++) tira(di > 0 ? i + 4 - a : i - 5 + a, true); for (let a = 1; a <= Math.abs(dj); a++) tira(dj > 0 ? j + 4 - a : j - 5 + a, false); }
    this.i = i; this.j = j; this.uniformes.uHuella.value.set(i * CELDA, -j * CELDA, MEDIO - .4, LADO);
    this.cola = this.cola.filter((o) => this.dentro(o) && !entra.has(`${Math.floor(o.x / CELDA)},${Math.floor(-o.z / CELDA)}`));
    for (const k of entra) { const l = this.celdas.get(k); if (l) for (const o of l) this.cola.push(o); }
  }
  private poner(o: Marca, dx: number, dy: number): void { this.q.setFromAxisAngle(EJE, o.rumbo); this.m.compose(_a.set(modulo(o.x, 2 * MEDIO) + dx, modulo(-o.z, 2 * MEDIO) + dy, o.tipo), this.q, _b.set(o.ancho, o.largo, 1)); this.malla.setMatrixAt(this.n++, this.m); }
  estampar(r: WebGLRenderer): void {
    if (!this.cola.length && !this.borra.length && this.limpio) return;
    const antes = r.getRenderTarget(), solo = r.autoClear; r.autoClear = false; r.setRenderTarget(this.mapa); this.limpio = true;
    for (const [x, y, w, h] of this.borra) { this.goma.position.set(x + w / 2, y + h / 2, 0); this.goma.scale.set(w, h, 1); r.render(this.limpia, this.camara); }
    this.borra = []; this.n = 0; const L = 2 * MEDIO;
    // A mark at the edge of the picture shows at the other side too.
    while (this.cola.length && this.n < MAX - 4) {
      const o = this.cola.shift()!, x = modulo(o.x, L), y = modulo(-o.z, L), m = Math.max(o.ancho, o.largo) * .75, dx = x < m ? L : x > L - m ? -L : 0, dy = y < m ? L : y > L - m ? -L : 0;
      this.poner(o, 0, 0); if (dx) this.poner(o, dx, 0); if (dy) this.poner(o, 0, dy); if (dx && dy) this.poner(o, dx, dy);
    }
    this.malla.count = this.n; this.malla.instanceMatrix.needsUpdate = true; if (this.n) r.render(this.escena, this.camara); r.setRenderTarget(antes); r.autoClear = solo;
  }
  dispose(): void { this.mapa.dispose(); this.malla.geometry.dispose(); (this.malla.material as ShaderMaterial).dispose(); this.malla.dispose(); this.goma.geometry.dispose(); (this.goma.material as MeshBasicMaterial).dispose(); }
}
const EJE = new Vector3(0, 0, 1), _a = new Vector3(), _b = new Vector3();
