/** What presses the sand leaves its mark. Marks are stamped as heights in one picture that covers the ground near the work, and the ground reads them. */
import { AddEquation, CustomBlending, HalfFloatType, InstancedMesh, LinearFilter, Matrix4, OneFactor, OrthographicCamera, PlaneGeometry, Quaternion, RedFormat, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget, type WebGLRenderer } from "three";
const LADO = 4096, MAX = 64;
export class Huellas {
  readonly mapa = new WebGLRenderTarget(LADO, LADO, { format: RedFormat, type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  readonly uniformes;
  private escena = new Scene(); private camara: OrthographicCamera; private malla: InstancedMesh; private n = 0; private m = new Matrix4(); private q = new Quaternion(); private limpio = false;
  /** Ground covered: middle and half a side, in metres. */
  constructor(private cx: number, private cz: number, medio: number) {
    this.uniformes = { tHuella: { value: this.mapa.texture }, uHuella: { value: new Vector4(cx, cz, medio, LADO) } };
    this.camara = new OrthographicCamera(-medio, medio, medio, -medio, -1, 1);
    const f = new ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor,
      vertexShader: "varying vec2 p; varying float tipo; void main() { p = position.xy * 2.0; tipo = instanceMatrix[3].z; mat4 m = instanceMatrix; m[3].z = 0.0; gl_Position = projectionMatrix * viewMatrix * m * vec4(position.xy, 0.0, 1.0); }",
      // Depth in centimetres: a wheel leaves a flat bed with the bars of its treads and a small bank at each side; a boot, its sole and heel.
      fragmentShader: `varying vec2 p; varying float tipo;
        float az(vec2 q) { return fract(sin(dot(floor(q), vec2(12.98, 78.23))) * 43758.5); }
        void main() { float h = 0.0;
          if (tipo < 0.5) { float x = abs(p.x) / 0.72, dentro = 1.0 - smoothstep(0.86, 1.0, x), fin = 1.0 - smoothstep(0.7, 1.0, abs(p.y)); h = (-0.45 * dentro - 0.42 * dentro * smoothstep(0.25, 0.75, 0.5 + 0.5 * cos(p.y * 3.1416)) + 0.36 * smoothstep(0.86, 1.05, x) * (1.0 - smoothstep(1.10, 1.38, x))) * fin; }
          else { vec2 q = p * vec2(1.25, 1.12); float ancho = mix(0.62, 0.82, smoothstep(-0.2, 0.5, q.y)) * (1.0 - 0.22 * exp(-pow((q.y + 0.12) / 0.2, 2.0))), d = max(abs(q.x) / ancho, 0.0), e = length(vec2(d, max(0.0, abs(q.y) - 0.55) / 0.45)); float s = 1.0 - smoothstep(0.72, 1.0, e);
            h = -1.0 * s - 0.22 * s * smoothstep(0.30, 0.55, abs(fract(q.y * 4.5) - 0.5) * 2.0) + 0.34 * smoothstep(0.86, 1.06, e) * (1.0 - smoothstep(1.06, 1.40, e)); h *= 0.86 + 0.28 * az(p * 9.0); }
          gl_FragColor = vec4(h, 0.0, 0.0, 1.0); }` });
    this.malla = new InstancedMesh(new PlaneGeometry(1, 1), f, MAX); this.malla.frustumCulled = false; this.malla.count = 0; this.escena.add(this.malla);
  }
  private marcar(x: number, z: number, rumbo: number, ancho: number, largo: number, tipo: number): void {
    if (this.n >= MAX) return;
    this.q.setFromAxisAngle(new Vector3(0, 0, 1), rumbo); this.m.compose(new Vector3(x - this.cx, -(z - this.cz), tipo), this.q, new Vector3(ancho, largo, 1)); this.malla.setMatrixAt(this.n++, this.m);
  }
  rueda(x: number, z: number, rumbo: number): void { this.marcar(x, z, rumbo, .30, .066, 0); }
  bota(x: number, z: number, rumbo: number): void { this.marcar(x, z, rumbo, .125, .27, 1); }
  estampar(r: WebGLRenderer): void {
    if (!this.n && this.limpio) return;
    const antes = r.getRenderTarget(), solo = r.autoClear, c = r.getClearAlpha(); r.autoClear = false; r.setRenderTarget(this.mapa);
    if (!this.limpio) { r.setClearColor(0, 1); r.clear(true, false, false); r.setClearColor(0, c); this.limpio = true; }
    this.malla.count = this.n; this.malla.instanceMatrix.needsUpdate = true; r.render(this.escena, this.camara); this.n = 0; r.setRenderTarget(antes); r.autoClear = solo;
  }
  dispose(): void { this.mapa.dispose(); this.malla.geometry.dispose(); (this.malla.material as ShaderMaterial).dispose(); this.malla.dispose(); }
}
