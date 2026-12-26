/**
 * The wind of Jezero, one for everything that the air moves, and the sand it drags along the ground: long thin veils and grains that hop
 * no higher than 15 cm, both gathered in the gusts and almost gone in the lulls, and dark where the shade is. All of it runs in the graphics card from fixed seeds and one number: how far the air has gone.
 * Nothing here writes depth, and it is drawn after the ink (layer 0), so it gets no outline.
 */
import { BufferAttribute, Color, DataTexture, DoubleSide, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RedFormat, ShaderMaterial, Vector2, type IUniform, type Texture } from "three";
import type { SolDeJezero } from "./sombra";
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

export const VELOS = 80, GRUPOS = 100, POR_GRUPO = 30, GRANOS = GRUPOS * POR_GRUPO;
/** Metres of the square of grains, and how much faster than the air they go (all alike, or a clump would come apart). */
const CAJA_GRANOS = 12, PASO_GRANOS = 1.25;

const COMUN = /* glsl */`
uniform float uCorre, uRafaga; uniform vec2 uCentro, uViento; uniform sampler2D tAltura;
uniform sampler2D tSombraCerca, tSombraLejos; uniform mat4 uMatCerca, uMatLejos; uniform float uHaySombra;
attribute vec4 aSemilla; varying vec2 vUv; varying float vAlfa, vSol;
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
/** One look into a shadow map of the Sun (sombra.ts): 1 in the light, 0 in the shade, and -1 where the map does not reach. */
float mira(sampler2D m, mat4 a, vec3 p, float bias) {
  vec4 c = a * vec4(p, 1.0); vec3 q = c.xyz / c.w;
  if (any(lessThan(q, vec3(0.001))) || any(greaterThan(q, vec3(0.999)))) return -1.0;
  return step(q.z - bias, textureLod(m, q.xy, 0.0).r);
}
/** Asked once for each vertex: the near map, and past it the still one. */
float alSol(vec3 p) {
  if (uHaySombra < 0.5) return 1.0;
  float s = mira(tSombraCerca, uMatCerca, p, 0.0004);
  return s < 0.0 ? abs(mira(tSombraLejos, uMatLejos, p, 0.0004)) : s;
}
/** Gusts are fronts that travel over the ground, not a switch for all of it at once. */
float frente(vec2 w) {
  float a = sin(dot(w, uViento) * 0.33 - uCorre * 0.55) * 0.65 + sin(dot(w, vec2(-uViento.y, uViento.x)) * 0.47 + dot(w, uViento) * 0.09) * 0.35;
  // In a lull next to nothing moves.
  return smoothstep(-0.2, 0.7, a) * mix(0.04, 1.0, smoothstep(0.3, 0.75, uRafaga));
}`;

const VELO_V = /* glsl */`${COMUN}
void main() {
  float orilla; vec2 c = deriva(24.0, 0.85 + 0.3 * aSemilla.w, orilla), lado = vec2(-uViento.y, uViento.x);
  float largo = 3.0 + 4.5 * aSemilla.z, ancho = 0.16 + 0.36 * aSemilla.w, u = position.x, v = position.y;
  float culebra = sin(u * 6.0 + aSemilla.z * 40.0 - uCorre * 1.1) * 0.09 + sin(u * 14.0 + aSemilla.w * 23.0 - uCorre * 2.3) * 0.025;
  vec2 w = c + uViento * (u - 0.5) * largo + lado * (v * ancho + culebra);
  // Flat on the sand, just clear of the slabs (losas.ts).
  float y = piso(w) + 0.028 + sin(u * 3.14159) * (0.006 + 0.022 * aSemilla.z) * (0.75 + 0.25 * sin(u * 11.0 - uCorre * 2.0 + aSemilla.w * 9.0));
  float cerca = smoothstep(0.5, 1.6, distance(cameraPosition, vec3(w.x, y, w.y)));
  vUv = vec2(u * largo + aSemilla.z * 17.0, v);
  vAlfa = smoothstep(0.0, 0.35, u) * (1.0 - smoothstep(0.6, 1.0, u)) * orilla * frente(c) * cerca;
  vSol = alSol(vec3(w.x, y, w.y));
  gl_Position = projectionMatrix * viewMatrix * vec4(w.x, y, w.y, 1.0);
}`;
/** The colour in the light, and the violet of the shade. */
const TONO = /* glsl */`uniform vec3 uColor; varying vec2 vUv; varying float vAlfa, vSol;
vec3 tono() { return uColor * mix(vec3(0.34, 0.33, 0.48), vec3(1.0), vSol); }`;
const VELO_F = /* glsl */`
uniform sampler2D uGrano; uniform float uCorre; ${TONO}
void main() {
  // Threads drawn out along the wind, combing through each veil.
  float a = texture2D(uGrano, vec2(vUv.x * 0.04 - uCorre * 0.012, vUv.y * 0.21 + vUv.x * 0.003)).r, b = texture2D(uGrano, vec2(vUv.x * 0.09 - uCorre * 0.06, vUv.y * 0.53 + 0.37)).r;
  float hilos = smoothstep(0.34, 0.70, a * 0.55 + b * 0.45), borde = 1.0 - vUv.y * vUv.y;
  gl_FragColor = vec4(tono(), vAlfa * borde * borde * (0.35 + 0.65 * hilos) * 0.68);
  #include <colorspace_fragment>
}`;

const GRANO_V = /* glsl */`${COMUN}
void main() {
  float orilla; vec2 c = deriva(${CAJA_GRANOS.toFixed(1)}, ${PASO_GRANOS.toFixed(2)}, orilla);
  // Saltation: nearly all of them skim the sand, a few hop up to 15 cm.
  float salto = 0.2 + 0.9 * aSemilla.z, f = fract(uCorre * ${PASO_GRANOS.toFixed(2)} / salto + aSemilla.w * 7.0), z2 = aSemilla.z * aSemilla.z, alto = 0.003 + 0.14 * z2 * z2 * aSemilla.z;
  vec3 p = vec3(c.x, piso(c) + 0.024 + alto * 4.0 * f * (1.0 - f), c.y), eje = vec3(uViento.x, 0.0, uViento.y);
  eje.y = piso(c + uViento * 0.2) / 0.2 - piso(c) / 0.2; eje = normalize(eje);
  vec3 ojo = cameraPosition - p;
  float lejos = length(ojo), grueso = 0.0022 + 0.0022 * fract(aSemilla.w * 13.0);
  float ancho = max(grueso, lejos * 0.0009);
  vSol = alSol(p);
  // Seen end on, a streak is a dot that flies at the eye, like snow: those are not drawn.
  float deFrente = dot(normalize(ojo.xz), uViento);
  float deLado = (1.0 - smoothstep(0.55, 0.88, deFrente)) * (1.0 - 0.6 * smoothstep(0.75, 0.97, -deFrente));
  p += eje * position.x * (0.010 + 0.013 * uRafaga) + normalize(cross(eje, ojo)) * position.y * ancho;
  vUv = vec2(position.x * 2.0, position.y);
  vAlfa = orilla * frente(c) * deLado * (grueso / ancho) * smoothstep(0.45, 1.0, lejos) * (1.0 - smoothstep(4.5, 8.0, lejos));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const GRANO_F = /* glsl */`
${TONO}
void main() {
  gl_FragColor = vec4(tono(), 0.55 * vAlfa * (1.0 - vUv.x * vUv.x) * (1.0 - vUv.y * vUv.y));
  #include <colorspace_fragment>
}`;

/** A strip from 0 to 1 along and -1 to 1 across (`centrada`: -0.5 to 0.5 along), repeated `cuantos` times with its own seed. */
function tiras(cuantos: number, tramos: number, anchos: number, centrada: boolean, semillas: Float32Array): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry(), p: number[] = [], indices: number[] = [];
  for (let j = 0; j <= anchos; j++) for (let i = 0; i <= tramos; i++) p.push(i / tramos - (centrada ? .5 : 0), j / anchos * 2 - 1, 0);
  for (let j = 0; j < anchos; j++) for (let i = 0; i < tramos; i++) { const k = j * (tramos + 1) + i; indices.push(k, k + 1, k + tramos + 1, k + 1, k + tramos + 2, k + tramos + 1); }
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("aSemilla", new InstancedBufferAttribute(semillas, 4));
  g.setIndex(indices);
  g.instanceCount = cuantos;
  return g;
}

function sorteo(semilla: number): () => number {
  let s = semilla;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
/** Grains come in streams: long along the wind and narrow across it. */
function enGrupos(azar: () => number): Float32Array {
  const o = new Float32Array(GRANOS * 4);
  for (let g = 0; g < GRUPOS; g++) {
    const x = azar(), z = azar();
    for (let i = 0; i < POR_GRUPO; i++) {
      const largo = (azar() + azar() - 1) * 1.7, ancho = (azar() + azar() - 1) * .28;
      o.set([x + (VIENTO.x * largo - VIENTO.z * ancho) / CAJA_GRANOS, z + (VIENTO.z * largo + VIENTO.x * ancho) / CAJA_GRANOS, azar(), azar()], (g * POR_GRUPO + i) * 4);
    }
  }
  return o;
}

export class PolvoBajo {
  readonly mallas: Mesh[];
  private readonly altura: DataTexture;
  private readonly u = { uCorre: { value: 0 }, uRafaga: { value: 0 }, uCentro: { value: new Vector2() }, uViento: { value: new Vector2(VIENTO.x, VIENTO.z) } };

  private readonly sombras = { tSombraCerca: { value: null as unknown }, tSombraLejos: { value: null as unknown }, uMatCerca: { value: null as unknown }, uMatLejos: { value: null as unknown }, uHaySombra: { value: 0 } };

  constructor(rejilla: Float32Array, grano: Texture, private readonly sol: SolDeJezero) {
    this.sombras.uMatCerca.value = sol.cerca.shadow.matrix;
    this.sombras.uMatLejos.value = sol.lejos.shadow.matrix;
    this.altura = new DataTexture(rejilla, CAMPO.nx, CAMPO.nz, RedFormat, FloatType);
    this.altura.needsUpdate = true;
    const comunes: Record<string, IUniform> = { ...this.u, ...this.sombras, tAltura: { value: this.altura }, uGrano: { value: grano } };
    const hacer = (g: InstancedBufferGeometry, vertexShader: string, fragmentShader: string, color: string) => {
      const m = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, uniforms: { ...comunes, uColor: { value: new Color(color) } }, vertexShader, fragmentShader }));
      m.frustumCulled = false;
      return m;
    };
    // A little paler than the lit ground: a dark streak would look like a stain or the shade of nothing.
    this.mallas = [hacer(tiras(VELOS, 22, 4, false, Float32Array.from({ length: VELOS * 4 }, sorteo(77))), VELO_V, VELO_F, "#eec097"), hacer(tiras(GRANOS, 1, 1, true, enGrupos(sorteo(131))), GRANO_V, GRANO_F, "#e6b28c")];
  }
  paso(t: number, x: number, z: number): void {
    this.u.uCorre.value = corrido(t);
    this.u.uRafaga.value = rafaga(t);
    this.u.uCentro.value.set(x, z);
    // The maps are those of the last picture drawn; before the first there are none.
    const cerca = this.sol.cerca.shadow.map?.depthTexture, lejos = this.sol.lejos.shadow.map?.depthTexture;
    this.sombras.tSombraCerca.value = cerca ?? null; this.sombras.tSombraLejos.value = lejos ?? null;
    this.sombras.uHaySombra.value = cerca && lejos ? 1 : 0;
  }
  dispose(): void {
    this.altura.dispose();
    for (const m of this.mallas) { m.geometry.dispose(); (m.material as ShaderMaterial).dispose(); }
  }
}
