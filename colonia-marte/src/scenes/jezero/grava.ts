/**
 * The ground at one or two metres, as in the pictures of Perseverance: sand, small gravel half sunk in it, thin reddish dust, and fine
 * ripples that only show because light grazes them. Nothing dark is painted: what is dark is shade or is another stone.
 * The gravel is worked out once, in a picture that repeats every 3.2 m; where it lies, and how thick, changes across the whole place.
 */
import { LinearFilter, LinearMipmapLinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RepeatWrapping, Scene, ShaderMaterial, WebGLRenderTarget, type WebGLRenderer } from "three";

/** Metres each repeat covers, and points of the picture along it (1.6 mm each). */
const BALDOSA = 3.2, PUNTOS = 2048;
const HACE_GRAVA = /* glsl */`
varying vec2 vUv;
vec3 azar3(vec2 p) { vec3 q = vec3(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)), dot(p, vec2(419.2, 371.9))); return fract(sin(q) * 43758.5453); }
/** One stone at most for each cell, of uneven size and outline: slope (xy), if there is one (z) and which (w). */
void capa(float n, float cuantas, float serie, inout vec4 o) {
  vec2 p = vUv * n, c = floor(p), f = p - c; float alto = 0.0; vec4 s = vec4(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)), id = mod(c + g, n) + serie; vec3 a = azar3(id); if (a.z > cuantas) continue;
    vec3 b = azar3(id + 71.0); vec2 d = f - g - 0.18 - 0.64 * a.xy; float w = b.x * 6.2832, se = sin(w), co = cos(w); d = vec2(co * d.x - se * d.y, (se * d.x + co * d.y) * (1.0 + 0.7 * b.y));
    float r = 0.12 + 0.34 * b.z * b.z, q = atan(d.y, d.x), l = length(d) * (1.0 + 0.10 * sin(q * 3.0 + a.x * 9.0) + 0.07 * sin(q * 5.0 + a.y * 9.0)) / r, h = r * 0.62 * sqrt(max(0.0, 1.0 - l * l));
    if (h > alto) { alto = h; vec2 k = d / (r * r) * h; s = vec4(co * k.x + se * k.y, -se * k.x + co * k.y, smoothstep(0.0, 0.035, h), a.z / cuantas); }
  }
  o = mix(o, s, s.z);
}
void main() {
  vec4 o = vec4(0.0); capa(160.0, 0.50, 0.0, o); capa(64.0, 0.34, 300.0, o); capa(24.0, 0.22, 500.0, o);
  gl_FragColor = vec4(o.xy * 0.36 * o.z + 0.5, o.z, o.w);
}`;
export class Grava {
  readonly mapa = new WebGLRenderTarget(PUNTOS, PUNTOS, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, anisotropy: 4 });
  readonly uniformes = { tGrava: { value: this.mapa.texture } };
  constructor(r: WebGLRenderer) {
    const m = new ShaderMaterial({ depthTest: false, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: HACE_GRAVA }), g = new PlaneGeometry(2, 2), e = new Scene(), antes = r.getRenderTarget(), malla = new Mesh(g, m);
    malla.frustumCulled = false; e.add(malla); r.setRenderTarget(this.mapa); r.render(e, new OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(antes); g.dispose(); m.dispose();
  }
  dispose(): void { this.mapa.dispose(); }
}
export const DECLARA_GRAVA = /* glsl */`
uniform sampler2D tHuella, tGrava, tRodada; uniform vec4 uHuella, uRodada; uniform vec3 uHaciaSolG;`;
export const SUELO_REAL = /* glsl */`
  float lejosDe = length(vMundo - cameraPosition); vec2 cae = vec2(0.0); float tapado = 0.0, pisado = 0.0;
  // Broad, pale changes of colour: how much dust lies on the sand.
  float polvo = smoothstep(0.34, 0.68, texture2D(uGrano, vMundo.xz * 0.0045).r * 0.62 + texture2D(uGrano, vMundo.zx * 0.021).r * 0.38);
  diffuseColor.rgb = mix(uPolvo * vec3(0.98, 0.92, 0.90), uClaro * vec3(1.06, 1.02, 1.0), 0.15 + 0.50 * polvo + 0.25 * vHondo);
  // The marks near her are kept in a picture that goes with her. It ends softly, and past it the way of the rover is only a shade.
  vec2 aH = abs(vMundo.xz - uHuella.xy) / uHuella.z, uvR = (vMundo.xz - uRodada.xy) / uRodada.z * 0.5 + 0.5; float junto = 1.0 - smoothstep(0.72, 0.98, max(aH.x, aH.y));
  // Tracks and prints: the pressed sand is smooth and shows the darker grain below the dust.
  vec2 uvH = vec2(vMundo.x, -vMundo.z) / 26.0;
  if (lejosDe < 26.0 && all(lessThan(abs(vMundo.xz - uHuella.xy), vec2(uHuella.z)))) {
    float px = 1.0 / uHuella.w, h = textureLod(tHuella, uvH, 0.0).r; pisado = clamp(-h, 0.0, 2.2) / 2.2 * junto;
    vec2 g = vec2(textureLod(tHuella, uvH + vec2(px, 0.0), 0.0).r - h, h - textureLod(tHuella, uvH + vec2(0.0, px), 0.0).r) * 0.01 / (26.0 * px);
    cae += clamp(g * 1.15, -0.7, 0.7) * junto * (1.0 - smoothstep(10.0, 26.0, lejosDe)); diffuseColor.rgb = mix(diffuseColor.rgb, uPolvo * vec3(0.70, 0.60, 0.60), 0.55 * pisado);
  }
  if (all(greaterThan(uvR, vec2(0.0))) && all(lessThan(uvR, vec2(1.0)))) { float r = textureLod(tRodada, uvR, 0.0).r * (1.0 - junto); diffuseColor.rgb = mix(diffuseColor.rgb, uPolvo * vec3(0.70, 0.60, 0.60), 0.50 * r); }
  if (lejosDe < 40.0) {
    // Ripples of 9 cm, uneven, only where sand gathers.
    float arenosa = smoothstep(0.46, 0.66, texture2D(uGrano, vMundo.zx * 0.0083 + 0.4).r + 0.30 * vHondo) * smoothstep(0.93, 0.985, arriba) * (1.0 - pisado);
    cae += vec2(0.83, 0.56) * cos(dot(vMundo.xz, vec2(0.83, 0.56)) * 68.0 + texture2D(uGrano, vMundo.xz * 0.013).r * 56.0) * 0.085 * arenosa * (1.0 - smoothstep(4.0, 11.0, lejosDe));
    // Grain of the sand.
    vec3 nm0 = inverseTransformDirection(normal, viewMatrix), dx0 = dFdx(vMundo), dy0 = dFdy(vMundo);
    // A picture laid from above is stretched down a slope. There it is laid on a plane tilted 35 degrees that way, and on a cliff from the side.
    float cuesta = arriba + (texture2D(uGrano, vMundo.xz * 0.37 + vMundo.y * 0.23).r - 0.5) * 0.06; bool deLado = cuesta < 0.62, porX = abs(nm0.x) > abs(nm0.z);
    mat3 plano3 = deLado ? (porX ? mat3(0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 1.0, 0.0, 0.0) : mat3(1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0))
      : cuesta > 0.90 ? mat3(1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0)
      : porX ? mat3(0.82, 0.0, 0.0, -0.57 * sign(nm0.x), 0.0, 0.0, 0.0, 1.0, 0.0) : mat3(1.0, 0.0, 0.0, 0.0, -0.57 * sign(nm0.z), 0.0, 0.0, 0.82, 0.0);
    vec2 sp = (plano3 * vMundo).xy, spx = (plano3 * dx0).xy, spy = (plano3 * dy0).xy;
    float fino = 1.0 - smoothstep(1.6, 5.0, lejosDe);
    if (fino > 0.0) { float g0 = textureGrad(uGrano, sp * 1.9, vec2(0.002), vec2(0.002)).r; vec2 e = vec2(0.0016, 0.0); cae += vec2(textureGrad(uGrano, (sp + e.xy) * 1.9, vec2(0.002), vec2(0.002)).r - g0, textureGrad(uGrano, (sp + e.yx) * 1.9, vec2(0.002), vec2(0.002)).r - g0) * 0.9 * fino * (deLado ? 0.4 : 1.0); diffuseColor.rgb *= 1.0 + (g0 - 0.5) * 0.30 * fino; }
    // Gravel gathers in patches. Each stone hides a little light from the sand next to it, away from the Sun.
    float cuantas = (0.10 + 0.90 * smoothstep(0.30, 0.62, texture2D(uGrano, vMundo.xz * 0.027 + 0.2).r)) * (1.0 - 0.9 * pisado), ve = 1.0 - smoothstep(9.0, 38.0, lejosDe);
    vec2 uvG = sp / ${BALDOSA.toFixed(1)}, gx = spx / ${BALDOSA.toFixed(1)}, gy = spy / ${BALDOSA.toFixed(1)}; vec4 o = textureGrad(tGrava, uvG, gx, gy), s = textureGrad(tGrava, uvG + normalize(uHaciaSolG.xz) * 0.0042, gx, gy);
    float hay = o.z * smoothstep(cuantas + 0.06, cuantas - 0.06, o.w) * ve; cae = mix(cae, -(o.xy - 0.5) * (deLado ? 0.6 : 2.4), hay * 0.92);
    vec3 piedra = mix(vec3(0.165, 0.110, 0.108), vec3(0.42, 0.27, 0.20), fract(o.w * 27.7)); piedra = mix(piedra, uClaro * 0.90, 0.38 * smoothstep(0.35, 0.95, 1.0 - length(o.xy - 0.5) * 2.5));
    diffuseColor.rgb = mix(diffuseColor.rgb, piedra, hay); tapado = s.z * smoothstep(cuantas + 0.06, cuantas - 0.06, s.w) * (1.0 - hay) * ve;
  }
  vec3 nMundo = normalize(inverseTransformDirection(normal, viewMatrix) - vec3(cae.x, 0.0, cae.y)); normal = normalize((viewMatrix * vec4(nMundo, 0.0)).xyz); diffuseColor.rgb *= 1.0 - tapado * 0.38;`;
