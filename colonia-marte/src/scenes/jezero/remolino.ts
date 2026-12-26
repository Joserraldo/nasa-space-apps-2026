/**
 * A dust devil far away, as Perseverance sees them in Jezero (about four a day pass near it, pubmed 35613267): a thin, tall, see-through
 * column, leaning and crooked, wider and fainter at the top, with a skirt of dust at the foot. It rises, travels with the wind and comes
 * apart; between one and the next there is none. One draw call: a ribbon that faces the camera, shaded as a turning tube, and some puffs.
 */
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial, Vector3 } from "three";
import type { DEM } from "../../environment/dem";
import { alturaLejos, quebradas } from "./terreno";
import { VIENTO } from "./viento";

/** Seconds: from one to the next, when the first rises, and how long each lasts. */
export const CICLO = 105, PRIMERO = 4, VIDA = 72;
/** Metres a second over the ground. */
const AVANCE = 1.7;

export interface Aparicion { x: number; z: number; alto: number; /** 0 to 1: rising, and coming apart. */ crece: number; deshace: number; /** How much is seen. */ fuerza: number }
const suave = (a: number, b: number, t: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const azar = (k: number, s: number) => { const v = Math.sin(k * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

/** The dust devil at `t`, or none. The same at the same time, always. */
export function remolinoEn(t: number): Aparicion | null {
  const k = Math.floor((t - PRIMERO) / CICLO), edad = t - PRIMERO - k * CICLO;
  if (k < 0 || edad >= VIDA) return null;
  // Half way through its life it is west of the plain, where she looks from the start; the first one a little left of the Sun.
  const rumbo = Math.PI * (k === 0 ? .675 : .36 + .36 * azar(k, 1)), lejos = k === 0 ? 215 : 190 + 120 * azar(k, 2), ido = (edad - VIDA / 2) * AVANCE;
  const vaiven = Math.sin(edad * .11 + k) * 5;
  const crece = suave(0, 16, edad), deshace = suave(VIDA - 22, VIDA, edad);
  return {
    x: Math.sin(rumbo) * -lejos + VIENTO.x * ido - VIENTO.z * vaiven, z: Math.cos(rumbo) * -lejos + VIENTO.z * ido + VIENTO.x * vaiven,
    alto: 46 + 20 * azar(k, 3), crece, deshace, fuerza: suave(0, 9, edad) * (1 - deshace),
  };
}

const TRAMOS = 48, NUBES = 18;
/** `position`: across (-1 to 1), up (0 to 1) and which piece (0 the column, 1.. the puffs of the skirt). */
function forma(): BufferGeometry {
  const p: number[] = [], indices: number[] = [];
  const tira = (filas: number, pieza: number) => {
    const desde = p.length / 3;
    for (let j = 0; j <= filas; j++) p.push(-1, j / filas, pieza, 1, j / filas, pieza);
    for (let j = 0; j < filas; j++) { const k = desde + j * 2; indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  };
  tira(TRAMOS, 0);
  for (let i = 1; i <= NUBES; i++) tira(1, i);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setIndex(indices);
  return g;
}

const VERTICE = /* glsl */`
uniform float uT, uAlto, uCrece, uDeshace; uniform vec3 uBase, uSol; uniform vec2 uViento;
varying vec3 vP; varying float vSol, vPieza, vLejos;
void main() {
  float u = position.x, h = position.y, pieza = position.z;
  vec3 aOjo = cameraPosition - uBase, lado = normalize(vec3(aOjo.z, 0.0, -aOjo.x)), p;
  if (pieza < 0.5) {
    float alto = uAlto * mix(0.3, 1.0, uCrece);
    // It leans downwind and is never straight.
    vec2 eje = uViento * pow(h, 1.5) * alto * 0.24 + h * vec2(sin(h * 5.3 + uT * 0.31) * 2.6 + sin(h * 12.0 - uT * 0.55) * 0.9, cos(h * 4.1 - uT * 0.27) * 2.6 + cos(h * 10.0 + uT * 0.47) * 0.9);
    float radio = (2.1 + 6.0 * pow(h, 1.7) + 2.6 * exp(-h * 16.0)) * (1.0 + 0.9 * uDeshace);
    p = uBase + vec3(eje.x, h * alto, eje.y) + lado * u * radio;
    vP = vec3(u, h, h * alto);
  } else {
    // Puffs that run round the foot, rising as they go out and coming back low.
    float s = fract(sin(pieza * 91.7) * 4375.85), vez = fract(uT * (0.09 + 0.07 * s) + s * 5.0), a = pieza * 2.39996 + uT * (0.55 + 0.35 * s);
    float radio = 2.0 + 7.5 * vez + 4.0 * uDeshace, talla = (1.8 + 4.0 * vez) * mix(0.4, 1.0, uCrece);
    p = uBase + vec3(cos(a) * radio, 0.8 + 4.5 * vez * vez, sin(a) * radio) + lado * u * talla * 1.5 + vec3(0.0, (h * 2.0 - 1.0) * talla * 0.75, 0.0);
    vP = vec3(u, h * 2.0 - 1.0, vez);
  }
  vPieza = pieza;
  vSol = dot(lado, uSol);
  vLejos = distance(cameraPosition, p);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const PIXEL = /* glsl */`
uniform float uT, uFuerza, uDeshace, uDensidad; uniform vec3 uClaro, uSombra, uAire;
varying vec3 vP; varying float vSol, vPieza, vLejos;
float azar(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
/** Value noise that closes on itself every \`vuelta\` cells across. */
float ruido(vec2 p, float vuelta) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = mod(i.x, vuelta), b = mod(i.x + 1.0, vuelta);
  return mix(mix(azar(vec2(a, i.y)), azar(vec2(b, i.y)), f.x), mix(azar(vec2(a, i.y + 1.0)), azar(vec2(b, i.y + 1.0)), f.x), f.y);
}
/** Streaks of dust wound round the tube, climbing as they turn. \`a\` is the angle, 0 to 1 once round. */
float hebras(float a, float metros) {
  vec2 q = vec2(a + metros * 0.022 - uT * 0.22, metros * 0.11 - uT * 0.55);
  return ruido(q * vec2(7.0, 1.0), 7.0) * 0.65 + ruido(q * vec2(17.0, 2.6), 17.0) * 0.35;
}
void main() {
  float alfa, luz;
  if (vPieza < 0.5) {
    float h = vP.y, x = vP.x, a = asin(clamp(x, -1.0, 1.0)) / 6.28319;
    float cerca = hebras(a, vP.z), lejos = hebras(0.5 - a, vP.z);
    float n = cerca * 0.65 + lejos * 0.35;
    // Ragged sides, and the walls of the tube read denser than its middle.
    float r = abs(x) + (n - 0.5) * 0.55, cuerpo = (1.0 - smoothstep(0.35, 1.0, r)) * (0.80 + 0.35 * x * x);
    float arriba = 1.0 - smoothstep(0.45, 1.0, h + (cerca - 0.5) * 0.35);
    // Coming apart, it lets go of the ground and breaks into rags.
    float roto = smoothstep(uDeshace * 0.75 - 0.2, uDeshace * 0.75 + 0.15, n * 0.6 + h * 0.6);
    alfa = cuerpo * arriba * mix(0.45, 1.45, smoothstep(0.30, 0.70, n)) * mix(0.92, 0.55, h) * roto * smoothstep(0.0, 0.025, h);
    luz = smoothstep(-0.9, 0.9, x * sign(vSol) * min(1.0, abs(vSol) * 3.0) + (cerca - 0.5) * 2.2);
  } else {
    float r = length(vP.xy), n = ruido(vP.xy * 2.3 + vec2(vPieza * 7.0, uT * 0.5), 64.0);
    alfa = (1.0 - smoothstep(0.15, 1.0, r + (n - 0.5) * 0.7)) * sin(vP.z * 3.14159) * 0.42 * (1.0 - uDeshace);
    luz = smoothstep(-0.8, 0.8, vP.y + (n - 0.5));
  }
  float niebla = 1.0 - exp(-uDensidad * uDensidad * vLejos * vLejos);
  vec3 c = mix(mix(uSombra, uClaro, luz), uAire, niebla * 0.6);
  gl_FragColor = vec4(c, clamp(alfa, 0.0, 1.0) * uFuerza * 0.95);
  #include <colorspace_fragment>
}`;

export class Remolino {
  readonly malla: Mesh;
  private readonly material: ShaderMaterial;
  private readonly base = new Vector3();

  constructor(private readonly dem: DEM, sol: Vector3, aire: string, densidad: number) {
    this.material = new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, toneMapped: false, vertexShader: VERTICE, fragmentShader: PIXEL,
      uniforms: {
        uT: { value: 0 }, uAlto: { value: 0 }, uCrece: { value: 0 }, uDeshace: { value: 0 }, uFuerza: { value: 0 }, uBase: { value: this.base }, uSol: { value: sol },
        uViento: { value: [VIENTO.x, VIENTO.z] }, uDensidad: { value: densidad }, uAire: { value: new Color(aire) },
        // Pale where the Sun gets in, and browner than the sky on the other side, so it reads against both sky and rim.
        uClaro: { value: new Color("#f6d9b4") }, uSombra: { value: new Color("#a86f58") },
      },
    });
    this.malla = new Mesh(forma(), this.material);
    this.malla.frustumCulled = false;
    this.malla.visible = false;
  }
  paso(t: number): void {
    const r = remolinoEn(t);
    this.malla.visible = !!r && r.fuerza > 0;
    if (!r) return;
    const rumbo = Math.atan2(r.x, -r.z), d = Math.hypot(r.x, r.z), u = this.material.uniforms;
    this.base.set(r.x, alturaLejos(this.dem, rumbo, d) + quebradas(rumbo, d) - .6, r.z);
    u.uT!.value = t; u.uAlto!.value = r.alto; u.uCrece!.value = r.crece; u.uDeshace!.value = r.deshace; u.uFuerza!.value = r.fuerza;
  }
  dispose(): void { this.malla.geometry.dispose(); this.material.dispose(); }
}
