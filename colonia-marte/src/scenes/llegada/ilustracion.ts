/**
 * Illustrated finish for the places (not for the people).
 * Washes and paper live in the surface shader and are tied to the world, so they do not swim when the camera moves;
 * the paper keeps its size on screen however far a wall is (the idea behind Disney's dynamic screen space texture).
 * Thin ink comes from depth in one extra pass, fades with distance, and the characters are drawn afterwards, untouched.
 */
import { AlwaysDepth, Camera, Color, DepthTexture, HalfFloatType, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget, type Matrix4, type Object3D, type PerspectiveCamera, type Texture, type WebGLRenderer } from "three";
import { marcarNivel } from "../../game/medidor";

/** Scenery is drawn in its own layer. */
export const CAPA_LUGAR = 1;
export interface Clima { tinte: readonly [number, number, number]; saturacion: number; luz: number; lejos: readonly [number, number] }
/** Every place has its own exposure: the hangar is already bright, the greenhouse needs lifting. */
export const CLIMAS = {
  hangar: { tinte: [.98, .97, 1.30], saturacion: .84, luz: .74, lejos: [14, 90] },
  invernadero: { tinte: [1.06, 1.0, 1.24], saturacion: 1.02, luz: .64, lejos: [3, 14] },
  nave: { tinte: [.98, .98, 1.22], saturacion: .96, luz: .80, lejos: [5, 30] },
} as const satisfies Record<string, Clima>;

export const crearUniformes = () => ({ uTinte: { value: new Vector3(1, 1, 1) }, uSat: { value: 1 }, uLuz: { value: 1 }, uPapel: { value: 1 }, uTrama: { value: 3.5 } });
export type Uniformes = ReturnType<typeof crearUniformes>;
export function ponerClima(u: Uniformes, c: Clima): void { u.uTinte.value.fromArray(c.tinte); u.uSat.value = c.saturacion; u.uLuz.value = c.luz; }

export const DECLARA = /* glsl */`
uniform vec3 uTinte; uniform float uSat, uLuz, uPapel, uTrama;`;
/** Expects `v` (display colour), `plano` (metres on the wall), `hasta` (camera to point) and `uGrano`. */
export const PINTA = /* glsl */`
  if (uPapel > 0.0) {
    // Two scales one octave apart, chosen by distance and blended: a stain or a paper fibre measures the same near and far.
    float e = log2(max(length(hasta), 0.05)), k = floor(e), f = uTrama * exp2(-k), entre = e - k;
    float mancha = mix(texture2D(uGrano, plano * f * 0.030).r, texture2D(uGrano, plano * f * 0.015).r, entre) - 0.5;
    float papel = mix(texture2D(uGrano, plano * f).r, texture2D(uGrano, plano * f * 0.5).r, entre) - 0.5;
    v = pow(max(v, 0.0), vec3(uLuz));
    float g = dot(v, vec3(0.299, 0.587, 0.114));
    v = max(mix(vec3(g), v, uSat), 0.0);
    float q = (g + mancha * 0.10) * 8.0, paso = (floor(q) + smoothstep(0.22, 0.78, fract(q))) / 8.0;
    v *= mix(1.0, clamp(paso / max(g, 0.03), 0.80, 1.25), 0.62);
    v *= 1.0 + mancha * 0.15;
    v *= mix(uTinte, vec3(1.0), g);
    v *= 1.0 + papel * 0.30 * uPapel * (1.25 - g);
  }`;

/** Draws the scenery, inks it, and leaves its depth ready for whoever stands in front. */
export class Tinta {
  /** Her feet: she is drawn afterwards, so the ground has to be told where she presses it. */
  readonly pieA = new Vector3(0, -99, 0);
  readonly pieB = new Vector3(0, -99, 0);
  /** Strength of the shade in corners and under things; only for places whose light is not already in their pictures. */
  readonly rincon = { value: 0 };
  private destino: WebGLRenderTarget;
  private hoja = new Scene();
  private plana: Camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private material: ShaderMaterial;
  private cuadro = new PlaneGeometry(2, 2);

  constructor(grano: Texture) {
    this.destino = new WebGLRenderTarget(1, 1, { samples: 4, depthTexture: new DepthTexture(1, 1, UnsignedIntType) });
    this.destino.texture.colorSpace = SRGBColorSpace;
    this.material = new ShaderMaterial({
      depthFunc: AlwaysDepth, toneMapped: false,
      uniforms: { uPieA: { value: this.pieA }, uPieB: { value: this.pieB }, uRincon: this.rincon, uVer: { value: null }, tColor: { value: this.destino.texture }, tFondo: { value: this.destino.depthTexture }, uGrano: { value: grano }, uPaso: { value: new Vector2() }, uCerca: { value: .05 }, uLejos: { value: 900 }, uAire: { value: new Vector2(10, 70) }, uInversa: { value: null as Matrix4 | null }, uMundo: { value: null as Matrix4 | null }, uTinta: { value: new Color("#2a1024") }, uFuerza: { value: 1 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: /* glsl */`
        varying vec2 vUv; uniform vec3 uPieA, uPieB; uniform float uRincon; uniform mat4 uVer; uniform sampler2D tColor, tFondo, uGrano; uniform vec2 uPaso, uAire; uniform float uCerca, uLejos, uFuerza; uniform mat4 uInversa, uMundo; uniform vec3 uTinta;
        // One over the distance changes in a straight line across a flat wall, so its second difference is zero there and jumps only at corners and outlines.
        float inv(vec2 p) { float z = texture2D(tFondo, p).x; return (uLejos - z * (uLejos - uCerca)) / (uCerca * uLejos); }
        float salto(vec2 d, float c) { return max(abs(inv(vUv + vec2(d.x, 0.0)) + inv(vUv - vec2(d.x, 0.0)) - 2.0 * c), abs(inv(vUv + vec2(0.0, d.y)) + inv(vUv - vec2(0.0, d.y)) - 2.0 * c)) / c; }
        void main() {
          vec3 color = texture2D(tColor, vUv).rgb; float z = texture2D(tFondo, vUv).x, c = inv(vUv), lejos = 1.0 / c;
          vec4 p = uMundo * (uInversa * vec4(vec3(vUv, z) * 2.0 - 1.0, 1.0)); p.xyz /= p.w;
          if (uRincon > 0.0 && lejos < 30.0) {
            // How much of the sky the things around hide, asked of the depth itself.
            vec3 N = normalize(cross(dFdx(p.xyz), dFdy(p.xyz))); float tapa = 0.0, g0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
            for (int i = 0; i < 16; i++) {
              float r = (float(i) + 0.6) / 16.0, a = float(i) * 2.399963 + g0; r = 0.04 + 0.55 * r * r;
              vec2 q = vUv + vec2(cos(a), sin(a)) * r * vec2(uVer[0][0], uVer[1][1]) * 0.5 * c; float zq = textureLod(tFondo, q, 0.0).x;
              vec4 w = uMundo * (uInversa * vec4(vec3(q, zq) * 2.0 - 1.0, 1.0)); vec3 h = w.xyz / w.w - p.xyz; float d = length(h);
              tapa += max(0.0, dot(N, h) / (d + 1e-4) - 0.05 - 0.004 * lejos) * smoothstep(1.1, 0.25, d);
            }
            vec2 e = vec2(length((p.xyz - uPieA) * vec3(1.0, 1.6, 1.0)), length((p.xyz - uPieB) * vec3(1.0, 1.6, 1.0)));
            float ocl = clamp(tapa / 16.0 * 3.4 * smoothstep(30.0, 14.0, lejos), 0.0, 0.85); ocl = 1.0 - (1.0 - ocl) * (1.0 - 0.78 * exp(-e.x * e.x / 0.024)) * (1.0 - 0.78 * exp(-e.y * e.y / 0.024));
            color *= mix(vec3(1.0), vec3(0.34, 0.22, 0.27), ocl * uRincon);
          }
          float pulso = texture2D(uGrano, (p.xz + p.y * vec2(0.61, 0.79)) * 0.13).r, aire = smoothstep(uAire.x, uAire.y, lejos);
          float fino = smoothstep(0.006, 0.030, salto(uPaso * 0.9, c)), ancho = smoothstep(0.03, 0.22, salto(uPaso * 4.0, c));
          float trazo = fino * smoothstep(0.10, 0.52, pulso) * mix(0.78, 0.16, aire) * step(lejos, 150.0) * uFuerza;
          color *= 1.0 - ancho * 0.16 * (1.0 - aire) * uFuerza * vec3(0.62, 0.86, 0.50);          // pigment gathers where things end
          color = mix(color, color * 0.18 + uTinta * 0.55, trazo);
          gl_FragColor = vec4(color, 1.0);
          gl_FragDepth = z;
          #include <colorspace_fragment>
        }`,
    });
    const m = new Mesh(this.cuadro, this.material);
    m.frustumCulled = false;
    this.hoja.add(m);
  }

  medir(ancho: number, alto: number, densidad: number): void {
    const w = Math.max(1, Math.round(ancho * densidad)), h = Math.max(1, Math.round(alto * densidad));
    this.destino.setSize(w, h);
    // the line keeps its weight on small and on dense screens
    const px = Math.max(1, h / 1080);
    (this.material.uniforms.uPaso!.value as Vector2).set(px / w, px / h);
  }
  clima(c: Clima): void { (this.material.uniforms.uAire!.value as Vector2).fromArray(c.lejos); }

  pintar(r: WebGLRenderer, escena: Scene, camara: PerspectiveCamera): void {
    const u = this.material.uniforms, fondo = escena.background, solo = r.autoClear;
    u.uCerca!.value = camara.near; u.uLejos!.value = camara.far; u.uInversa!.value = camara.projectionMatrixInverse; u.uMundo!.value = camara.matrixWorld; u.uVer!.value = camara.projectionMatrix;
    camara.layers.set(CAPA_LUGAR);
    r.setRenderTarget(this.destino);
    r.render(escena, camara);
    r.setRenderTarget(null);
    r.clear();
    r.autoClear = false;
    r.render(this.hoja, this.plana);
    escena.background = null;
    camara.layers.set(0);
    r.render(escena, camara);
    escena.background = fondo;
    r.autoClear = solo;
  }
  /**
   * Has every shader of the place made at once, away from the game, before the first picture. They have to be the same ones that will be used:
   * with the lights of the place (its layer) and for this picture, not for the screen. Otherwise they are made twice, and the second time everything waits.
   */
  async preparar(renderer: WebGLRenderer, escena: Scene, camara: Camera): Promise<void> {
    const capas = camara.layers.mask, antes = renderer.getRenderTarget(), listos: Promise<unknown>[] = [];
    for (const [capa, donde] of [[CAPA_LUGAR, this.destino], [0, null]] as const) {
      const suyos: Object3D[] = []; camara.layers.set(capa); escena.traverse((o) => { if (o.layers.test(camara.layers)) suyos.push(o); });
      // `compile` goes through what it is given: only the things of this layer, in the light of the whole place.
      const solo = { traverse: (f: (o: Object3D) => void) => suyos.forEach(f), traverseVisible: () => {} } as unknown as Object3D;
      renderer.setRenderTarget(donde); listos.push(renderer.compileAsync(solo, camara, escena).catch(() => {}));
    }
    renderer.setRenderTarget(antes); camara.layers.mask = capas; await Promise.all(listos);
  }
  dispose(): void { this.destino.depthTexture?.dispose(); this.destino.dispose(); this.material.dispose(); this.cuadro.dispose(); }
}

/** Look of a place that was not painted for this finish. `pared` is the colour its plain white walls take. */
export interface ClimaSobre extends Clima { pared: readonly [number, number, number] }
export const CLIMAS_SOBRE = {
  exterior: { tinte: [1.02, .98, 1.18], saturacion: 1.04, luz: .92, lejos: [40, 420], pared: [1, .95, .92] },
  sala: { tinte: [1.0, .94, 1.26], saturacion: 1.0, luz: .92, lejos: [6, 26], pared: [.84, .67, .72] },
} as const satisfies Record<string, ClimaSobre>;

/**
 * The same washes, paper and ink laid over any scene, without touching its materials: the place of each pixel in the world comes from depth.
 * It lets the older rooms share the look of the new ones until each is rebuilt.
 */
export class TintaSobre {
  private destino = new WebGLRenderTarget(1, 1, { samples: 4, type: HalfFloatType, depthTexture: new DepthTexture(1, 1, UnsignedIntType) });
  private hoja = new Scene();
  private plana: Camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private cuadro = new PlaneGeometry(2, 2);
  private material: ShaderMaterial;
  private tamano = new Vector2();
  constructor(private readonly grano: Texture) {
    this.material = new ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        ...crearUniformes(), uGrano: { value: grano }, tColor: { value: this.destino.texture }, tFondo: { value: this.destino.depthTexture }, uPaso: { value: new Vector2() }, uAire: { value: new Vector2(10, 70) },
        uCerca: { value: .05 }, uLejos: { value: 900 }, uInversa: { value: null }, uMundo: { value: null }, uOjo: { value: new Vector3() }, uTinta: { value: new Color("#2a1c3a") }, uPared: { value: new Vector3(1, 1, 1) },
      },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: /* glsl */`
        varying vec2 vUv; uniform sampler2D tColor, tFondo, uGrano; uniform vec2 uPaso, uAire; uniform float uCerca, uLejos; uniform mat4 uInversa, uMundo; uniform vec3 uOjo, uTinta, uPared;${DECLARA}
        float inv(vec2 p) { float z = texture2D(tFondo, p).x; return (uLejos - z * (uLejos - uCerca)) / (uCerca * uLejos); }
        float salto(vec2 d, float c) { return max(abs(inv(vUv + vec2(d.x, 0.0)) + inv(vUv - vec2(d.x, 0.0)) - 2.0 * c), abs(inv(vUv + vec2(0.0, d.y)) + inv(vUv - vec2(0.0, d.y)) - 2.0 * c)) / c; }
        vec3 lugar(vec2 q) { vec4 p = uMundo * (uInversa * vec4(vec3(q, texture2D(tFondo, q).x) * 2.0 - 1.0, 1.0)); return p.xyz / p.w; }
        void main() {
          float c = inv(vUv), lejos = 1.0 / c, cielo = smoothstep(600.0, 900.0, lejos);
          vec3 p = lugar(vUv), hasta = p - uOjo;
          vec3 cara = abs(cross(lugar(vUv + vec2(uPaso.x, 0.0)) - p, lugar(vUv + vec2(0.0, uPaso.y)) - p));
          vec2 plano = cara.y > max(cara.x, cara.z) ? p.xz : cara.x > cara.z ? p.zy : p.xy;
          if (cielo > 0.5) { hasta = vec3(0.0, 0.0, 1.0); plano = vUv * vec2(uPaso.y / uPaso.x, 1.0); }
          vec3 v = pow(clamp(toneMapping(texture2D(tColor, vUv).rgb), 0.0, 1.0), vec3(1.0 / 2.2));
          float alto = max(v.r, max(v.g, v.b)), bajo = min(v.r, min(v.g, v.b)), brillo = dot(v, vec3(0.299, 0.587, 0.114));
          v *= mix(vec3(1.0), uPared, (1.0 - smoothstep(0.06, 0.24, alto - bajo)) * smoothstep(0.12, 0.45, brillo) * (1.0 - smoothstep(0.93, 1.0, bajo)) * (1.0 - cielo));
          ${PINTA}
          float pulso = texture2D(uGrano, (p.xz + p.y * vec2(0.61, 0.79)) * 0.13).r, aire = smoothstep(uAire.x, uAire.y, lejos);
          float fino = smoothstep(0.006, 0.030, salto(uPaso * 0.9, c)), ancho = smoothstep(0.03, 0.22, salto(uPaso * 4.0, c));
          vec3 color = pow(clamp(v, 0.0, 1.0), vec3(2.2));
          color *= 1.0 - ancho * 0.16 * (1.0 - aire) * (1.0 - cielo) * vec3(0.62, 0.86, 0.50);
          color = mix(color, color * 0.18 + uTinta * 0.55, fino * smoothstep(0.10, 0.52, pulso) * mix(0.70, 0.10, aire) * (1.0 - smoothstep(300.0, 500.0, lejos)));
          gl_FragColor = vec4(color, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const m = new Mesh(this.cuadro, this.material);
    m.frustumCulled = false;
    this.hoja.add(m);
  }
  clima(c: ClimaSobre): void {
    ponerClima(this.material.uniforms as unknown as Uniformes, c);
    (this.material.uniforms.uAire!.value as Vector2).fromArray(c.lejos);
    (this.material.uniforms.uPared!.value as Vector3).fromArray(c.pared);
  }
  pintar(r: WebGLRenderer, escena: Scene, camara: PerspectiveCamera): void {
    const u = this.material.uniforms, t = r.getDrawingBufferSize(this.tamano), px = Math.max(1, t.y / 1080);
    if (this.destino.width !== t.x || this.destino.height !== t.y) this.destino.setSize(t.x, t.y);
    (u.uPaso!.value as Vector2).set(px / t.x, px / t.y);
    u.uCerca!.value = camara.near; u.uLejos!.value = camara.far; u.uInversa!.value = camara.projectionMatrixInverse; u.uMundo!.value = camara.matrixWorld;
    (u.uOjo!.value as Vector3).setFromMatrixPosition(camara.matrixWorld);
    r.setRenderTarget(this.destino);
    r.clear();
    r.render(escena, camara);
    r.setRenderTarget(null);
    r.render(this.hoja, this.plana);
  }
  dispose(): void { this.destino.depthTexture?.dispose(); this.destino.dispose(); this.material.dispose(); this.cuadro.dispose(); this.grano.dispose(); }
}

/** Steps down, and never back up, when the device cannot keep the pace: first resolution, then ink. */
export class Ritmo {
  nivel = 2;
  private media = 1 / 60;
  private n = 0;
  constructor(private readonly limite = 1 / 40, private readonly espera = 80) {}
  paso(dt: number): boolean {
    marcarNivel(this.nivel);
    if (dt <= 0 || dt > .25) return false;                       // hidden tab, loading
    this.media += (dt - this.media) * .05;
    if (++this.n < this.espera || this.media < this.limite || this.nivel === 0) return false;
    this.nivel--;
    this.n = 0;
    this.media = 1 / 60;
    return true;
  }
}
export const alLugar = <T extends Object3D>(o: T): T => { o.traverse((x) => x.layers.set(CAPA_LUGAR)); return o; };
