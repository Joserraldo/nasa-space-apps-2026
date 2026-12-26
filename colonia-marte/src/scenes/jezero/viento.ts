/**
 * The wind of Jezero, one for everything that the air moves, and the dust it drags along the ground: thin pale veils and grains that hop
 * no higher than 20 cm. All of it runs in the graphics card from fixed seeds and one number: how far the air has gone.
 * Nothing here writes depth, and it is drawn after the ink (layer 0), so it gets no outline.
 */
import { BufferAttribute, Color, DataTexture, DoubleSide, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RedFormat, ShaderMaterial, Vector2, type IUniform, type Texture } from "three";
import { CAMPO } from "./terreno";

/** Where the wind blows to, across the ripples of the sand (grava.ts): from the west-north-west. */
const LARGO = Math.hypot(.83, .56);
export const VIENTO = { x: .83 / LARGO, z: .56 / LARGO } as const;
/** Mean speed of the drifting dust, and the slow and quick swells on it (metres a second, radians a second, phase). */
const MEDIA = 1.5, OLAS = [[.55, .37, 0], [.35, .91, 1.7], [.2, 1.93, 4.1]] as const;
const AMPLITUD = OLAS.reduce((s, [a]) => s + a, 0);
export const velocidad = (t: number): number => OLAS.reduce((s, [a, w, f]) => s + a * Math.sin(w * t + f), MEDIA);
/** Metres the air has gone at `t`: the exact sum of `velocidad`, so whatever rides on it never jumps. */
export const corrido = (t: number): number => OLAS.reduce((s, [a, w, f]) => s + a / w * (Math.cos(f) - Math.cos(w * t + f)), MEDIA * t);
/** Strength of the gust at `t`, from 0 (lull) to 1. */
export const rafaga = (t: number): number => Math.min(1, Math.max(0, .5 + (velocidad(t) - MEDIA) / AMPLITUD * .75));

export const VELOS = 80, GRANOS = 1800;

const COMUN = /* glsl */`
uniform float uCorre, uRafaga; uniform vec2 uCentro, uViento; uniform sampler2D tAltura;
attribute vec4 aSemilla; varying vec2 vUv; varying float vAlfa;
float celda(ivec2 i) { return texelFetch(tAltura, i, 0).r; }
/** Height of the ground, as the walk reads it. */
float piso(vec2 w) {
  vec2 g = clamp((w - vec2(${CAMPO.x0.toFixed(1)}, ${CAMPO.z0.toFixed(1)})) / ${CAMPO.paso.toFixed(3)}, vec2(0.0), vec2(${(CAMPO.nx - 1.001).toFixed(3)}, ${(CAMPO.nz - 1.001).toFixed(3)}));
  ivec2 i = ivec2(g); vec2 f = g - vec2(i);
  return mix(mix(celda(i), celda(i + ivec2(1, 0)), f.x), mix(celda(i + ivec2(0, 1)), celda(i + ivec2(1, 1)), f.x), f.y);
}
/** A place that drifts with the wind inside a square that goes with her; what leaves one side comes in by the other, unseen. */
vec2 deriva(float caja, float paso, out float orilla) {
  vec2 r = mod(aSemilla.xy * caja + uViento * uCorre * paso - uCentro + 0.5 * caja, caja) - 0.5 * caja;
  orilla = 1.0 - smoothstep(0.34, 0.5, max(abs(r.x), abs(r.y)) / caja);
  return uCentro + r;
}
/** Gusts are fronts that travel over the ground, not a switch for all of it at once. */
float frente(vec2 w) {
  float a = sin(dot(w, uViento) * 0.33 - uCorre * 0.55) * 0.65 + sin(dot(w, vec2(-uViento.y, uViento.x)) * 0.47 + dot(w, uViento) * 0.09) * 0.35;
  return mix(0.2, 1.0, smoothstep(-0.35, 0.65, a)) * mix(0.55, 1.0, uRafaga);
}`;

const VELO_V = /* glsl */`${COMUN}
void main() {
  float orilla; vec2 c = deriva(24.0, 0.85 + 0.3 * aSemilla.w, orilla), lado = vec2(-uViento.y, uViento.x);
  float largo = 1.4 + 3.0 * aSemilla.z, ancho = 0.3 + 0.7 * aSemilla.w, u = position.x, v = position.y;
  float culebra = sin(u * 7.0 + aSemilla.z * 40.0 - uCorre * 1.1) * 0.10 + sin(u * 15.0 + aSemilla.w * 23.0 - uCorre * 2.3) * 0.03;
  vec2 w = c + uViento * (u - 0.5) * largo + lado * (v * ancho + culebra);
  // It lifts a little in the middle and lies down at both ends.
  float y = piso(w) + 0.025 + sin(u * 3.14159) * (0.03 + 0.07 * aSemilla.z) * (0.7 + 0.3 * sin(u * 11.0 - uCorre * 2.0 + aSemilla.w * 9.0));
  float cerca = smoothstep(0.8, 2.2, distance(cameraPosition, vec3(w.x, y, w.y)));
  vUv = vec2(u * largo + aSemilla.z * 17.0, v);
  vAlfa = sin(u * 3.14159) * orilla * frente(c) * cerca;
  gl_Position = projectionMatrix * viewMatrix * vec4(w.x, y, w.y, 1.0);
}`;
const VELO_F = /* glsl */`
uniform sampler2D uGrano; uniform float uCorre; uniform vec3 uColor; varying vec2 vUv; varying float vAlfa;
void main() {
  // Threads drawn out along the wind, combing through each veil.
  float a = texture2D(uGrano, vec2(vUv.x * 0.055 - uCorre * 0.012, vUv.y * 0.19 + vUv.x * 0.004)).r, b = texture2D(uGrano, vec2(vUv.x * 0.12 - uCorre * 0.05, vUv.y * 0.47 + 0.37)).r;
  float hilos = smoothstep(0.36, 0.70, a * 0.6 + b * 0.4), borde = 1.0 - vUv.y * vUv.y;
  gl_FragColor = vec4(uColor, vAlfa * borde * borde * (0.30 + 0.70 * hilos) * 0.52);
  #include <colorspace_fragment>
}`;

const GRANO_V = /* glsl */`${COMUN}
void main() {
  float orilla, paso = 0.9 + 0.5 * aSemilla.w; vec2 c = deriva(18.0, paso, orilla);
  // Saltation: most grains barely leave the sand, a few hop up to 20 cm.
  float salto = 0.25 + 1.1 * aSemilla.z, f = fract(uCorre * paso / salto + aSemilla.w * 7.0), alto = 0.006 + 0.19 * aSemilla.z * aSemilla.z * aSemilla.z;
  vec3 eje = normalize(vec3(uViento.x, alto * 4.0 * (1.0 - 2.0 * f) / salto, uViento.y)), p = vec3(c.x, piso(c) + 0.008 + alto * 4.0 * f * (1.0 - f), c.y);
  vec3 lado = normalize(cross(eje, cameraPosition - p));
  float lejos = distance(cameraPosition, p), grueso = 0.0038 + 0.0042 * fract(aSemilla.w * 13.0);
  // Never thinner than about a pixel, or they would sparkle.
  float ancho = max(grueso, lejos * 0.0011);
  p += eje * position.x * (0.035 + 0.065 * uRafaga) + lado * position.y * ancho;
  vUv = vec2(position.x * 2.0, position.y);
  vAlfa = orilla * frente(c) * (grueso / ancho) * smoothstep(0.7, 1.8, lejos) * (1.0 - smoothstep(6.0, 10.0, lejos));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const GRANO_F = /* glsl */`
uniform vec3 uColor; varying vec2 vUv; varying float vAlfa;
void main() {
  gl_FragColor = vec4(uColor, vAlfa * (1.0 - vUv.x * vUv.x) * (1.0 - vUv.y * vUv.y) * 0.7);
  #include <colorspace_fragment>
}`;

/** A strip from 0 to 1 along and -1 to 1 across (`centrada`: -0.5 to 0.5 along), repeated `cuantos` times with its own seed. */
function tiras(cuantos: number, tramos: number, anchos: number, centrada: boolean, semilla: number): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry(), p: number[] = [], indices: number[] = [];
  for (let j = 0; j <= anchos; j++) for (let i = 0; i <= tramos; i++) p.push(i / tramos - (centrada ? .5 : 0), j / anchos * 2 - 1, 0);
  for (let j = 0; j < anchos; j++) for (let i = 0; i < tramos; i++) { const k = j * (tramos + 1) + i; indices.push(k, k + 1, k + tramos + 1, k + 1, k + tramos + 2, k + tramos + 1); }
  let s = semilla;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("aSemilla", new InstancedBufferAttribute(Float32Array.from({ length: cuantos * 4 }, azar), 4));
  g.setIndex(indices);
  g.instanceCount = cuantos;
  return g;
}

export class PolvoBajo {
  readonly mallas: Mesh[];
  private readonly altura: DataTexture;
  private readonly u = { uCorre: { value: 0 }, uRafaga: { value: 0 }, uCentro: { value: new Vector2() }, uViento: { value: new Vector2(VIENTO.x, VIENTO.z) } };

  constructor(rejilla: Float32Array, grano: Texture) {
    this.altura = new DataTexture(rejilla, CAMPO.nx, CAMPO.nz, RedFormat, FloatType);
    this.altura.needsUpdate = true;
    const comunes: Record<string, IUniform> = { ...this.u, tAltura: { value: this.altura }, uGrano: { value: grano } };
    const hacer = (g: InstancedBufferGeometry, vertexShader: string, fragmentShader: string, color: string) => {
      const m = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { ...comunes, uColor: { value: new Color(color) } }, vertexShader, fragmentShader }));
      m.frustumCulled = false;
      return m;
    };
    // Paler than the ground: a dark streak would look like a stain or the shade of nothing.
    this.mallas = [hacer(tiras(VELOS, 14, 4, false, 77), VELO_V, VELO_F, "#f6d6b0"), hacer(tiras(GRANOS, 1, 1, true, 131), GRANO_V, GRANO_F, "#f9ddba")];
  }
  paso(t: number, x: number, z: number): void {
    this.u.uCorre.value = corrido(t);
    this.u.uRafaga.value = rafaga(t);
    this.u.uCentro.value.set(x, z);
  }
  dispose(): void {
    this.altura.dispose();
    for (const m of this.mallas) { m.geometry.dispose(); (m.material as ShaderMaterial).dispose(); }
  }
}
