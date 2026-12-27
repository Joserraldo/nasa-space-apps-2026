/**
 * The Sun of Jezero and its shadows. With the Sun ten degrees up, a shadow is almost six times as long as the thing, so one map for the
 * whole place gives stairs of 6 cm. Two maps: a near one that goes with her (4 mm) and a still one for everything (28 mm).
 * The edge opens with the distance to what throws it, as it does under a real Sun with dust in the air: sharp at the boots, soft at the head.
 */
import { Color, DirectionalLight, type Matrix4, type Object3D, Vector3, type ShaderChunk as Trozos, ShaderChunk } from "three";

/** Tangent of the half angle the light comes from: the disc of the Sun is 0.35 degrees, and the dust around it widens it. */
const ABRE = .011;
const CERCA = { ancho: 9, abajo: -4, arriba: 5.5, fondo: 60 } as const;

export const LUZ_DOS_MAPAS = /* glsl */`
#if NUM_DIR_LIGHT_SHADOWS > 1
  uniform vec3 uLuzX, uLuzY, uHaciaSol; float solVisto = 1.0;
  float ruidoPantalla(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  /** Share of the Sun that reaches a point. \`mide\`: width, height and depth of what the map covers, in metres. */
  float solEn(sampler2D m, vec4 c, vec3 mide, vec2 px, float bias, vec3 n0) {
    // How the surface itself moves away from the light, so that a wide filter does not shade it.
    vec2 cae = vec2(dot(n0, uLuzX) * mide.x, dot(n0, uLuzY) * mide.y) / max(dot(n0, uHaciaSol), 0.07) / mide.z;
    float giro = ruidoPantalla(gl_FragCoord.xy) * 6.2831853, cerca = 0.0, n = 0.0; bias *= 1.0 + 3.0 * (1.0 - smoothstep(0.05, 0.45, dot(n0, uHaciaSol)));
    vec2 busca = vec2(0.07) / mide.xy;
    for (int i = 0; i < 7; i++) {
      float r = sqrt((float(i) + 0.5) / 7.0), a = float(i) * 2.399963 + giro; vec2 o = vec2(cos(a), sin(a)) * r * busca;
      float z = textureLod(m, c.xy + o, 0.0).r, yo = c.z + dot(cae, o) - bias; if (z < yo) { cerca += yo - z; n += 1.0; }
    }
    if (n < 0.5) return 1.0;
    // Every look was blocked: this is the middle of a shadow, and the finer looks would only say it again.
    if (n > 6.5) return 0.0;
    float radio = clamp(cerca / n * mide.z * ${ABRE}, 0.006, 0.09), luz = 0.0; vec2 ab = max(vec2(radio) / mide.xy, px * 0.75);
    for (int i = 0; i < 14; i++) {
      float r = sqrt((float(i) + 0.5) / 14.0), a = float(i) * 2.399963 + giro; vec2 o = vec2(cos(a), sin(a)) * r * ab;
      luz += step(c.z + dot(cae, o) - bias, textureLod(m, c.xy + o, 0.0).r);
    }
    return smoothstep(0.04, 0.96, luz / 14.0);
  }
  /** Far from her the edge is always soft: four looks are enough. */
  float solLejos(sampler2D m, vec4 c, vec3 mide, vec2 px, float bias, vec3 n0) {
    vec2 cae = vec2(dot(n0, uLuzX) * mide.x, dot(n0, uLuzY) * mide.y) / max(dot(n0, uHaciaSol), 0.07) / mide.z; float giro = ruidoPantalla(gl_FragCoord.xy) * 1.5708, luz = 0.0;
    for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + giro; vec2 o = vec2(cos(a), sin(a)) * px * 1.1; luz += step(c.z + dot(cae, o) - bias, textureLod(m, c.xy + o, 0.0).r); }
    return luz * 0.25;
  }
  uniform vec3 uMideLejos, uMideCerca;
  float solAqui(vec3 n0) {
    // What turns its back to the Sun needs no map.
    if (dot(n0, uHaciaSol) < -0.02) return 0.0;
    vec4 c = vDirectionalShadowCoord[1], l = vDirectionalShadowCoord[0]; vec2 b = min(c.xy, 1.0 - c.xy); float dentro = smoothstep(0.0, 0.06, min(b.x, b.y)) * step(c.z, 1.0), s = 1.0;
    if (dentro < 1.0 && all(greaterThan(l.xy, vec2(0.0))) && all(lessThan(l.xyz, vec3(1.0)))) s = solLejos(directionalShadowMap[0], l, uMideLejos, 1.0 / directionalLightShadows[0].shadowMapSize, 0.05 / uMideLejos.z, n0);
    if (dentro > 0.0) s = mix(s, solEn(directionalShadowMap[1], c, uMideCerca, 1.0 / directionalLightShadows[1].shadowMapSize, 0.020 / uMideCerca.z, n0), dentro);
    // Where light only grazes, the map cannot tell lit from shaded: the light dies there on its own.
    return s * smoothstep(-0.02, 0.13, dot(n0, uHaciaSol));
  }
#endif`;
/** The light loop of three, asking \`solAqui\` instead of its own filter. Once: the second light only lends its map. */
export const BUCLE_LUZ = (ShaderChunk as typeof Trozos).lights_fragment_begin.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]+;/, "#if UNROLLED_LOOP_INDEX == 0\n\t\tif (receiveShadow) directLight.color *= (solVisto = solAqui(inverseTransformDirection(geometryNormal, viewMatrix)));\n\t\t#endif");

export class SolDeJezero {
  readonly lejos = new DirectionalLight("#ffe3c2", 8);
  /** Gives no light of its own: only its map is used. */
  readonly cerca = new DirectionalLight(new Color(1e-5, 1e-5, 1e-5), 1);
  readonly uniformes = { uMideLejos: { value: new Vector3() }, uMideCerca: { value: new Vector3(CERCA.ancho * 2, CERCA.arriba - CERCA.abajo, CERCA.fondo) }, uLuzX: { value: new Vector3() }, uLuzY: { value: new Vector3() }, uHaciaSol: { value: new Vector3() } };
  private x = new Vector3(); private y = new Vector3(); private p = new Vector3();
  constructor(private hacia: Vector3) {
    const { lejos, cerca } = this, s = lejos.shadow.camera;
    lejos.position.copy(hacia).multiplyScalar(110).add(this.p.set(-6, 0, 8)); lejos.target.position.set(-6, 0, 8);
    lejos.castShadow = cerca.castShadow = true;
    lejos.shadow.mapSize.set(4096, 2048); cerca.shadow.mapSize.set(4096, 4096);
    Object.assign(s, { left: -58, right: 58, top: 27, bottom: -13, near: 30, far: 200 });
    Object.assign(cerca.shadow.camera, { left: -CERCA.ancho, right: CERCA.ancho, top: CERCA.arriba, bottom: CERCA.abajo, near: 1, far: 1 + CERCA.fondo });
    lejos.shadow.normalBias = .02; cerca.shadow.normalBias = .014;
    this.uniformes.uMideLejos.value.set(116, 40, 170);
    // What does not move is drawn once.
    lejos.shadow.autoUpdate = false; lejos.shadow.needsUpdate = true;
  }
  poner(escena: Object3D, capa: <T extends Object3D>(o: T) => T): void { escena.add(capa(this.lejos), this.lejos.target, capa(this.cerca), this.cerca.target); }
  mover(): void { this.lejos.position.copy(this.hacia).multiplyScalar(110).add(this.lejos.target.position); this.lejos.shadow.needsUpdate = true; }
  /** The near map goes with her, in whole pixels: otherwise the edges swim as she walks. */
  seguir(en: Vector3): void {
    const { cerca, x, y, p, hacia } = this, px = 2 * CERCA.ancho / 4096, py = (CERCA.arriba - CERCA.abajo) / 4096;
    x.set(0, 1, 0).cross(hacia).normalize(); y.copy(hacia).cross(x);
    const a = Math.round(en.dot(x) / px) * px, b = Math.round(en.dot(y) / py) * py;
    p.copy(x).multiplyScalar(a).addScaledVector(y, b).addScaledVector(hacia, en.dot(hacia));
    this.uniformes.uLuzX.value.copy(x); this.uniformes.uLuzY.value.copy(y); this.uniformes.uHaciaSol.value.copy(hacia);
    cerca.target.position.copy(p); cerca.position.copy(p).addScaledVector(hacia, 34);
  }
  /** What a person needs to stand in the shade of something. */
  paraElla(): { mapa: unknown; matriz: Matrix4 } { return { mapa: (this.cerca.shadow.map as { depthTexture?: unknown } | null)?.depthTexture ?? null, matriz: this.cerca.shadow.matrix }; }
}
