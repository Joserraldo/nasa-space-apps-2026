/**
 * The first house, after NASA's X-Hab, that comes folded as BEAM did and fills with air. The cloth never stretches: when two strap hoops come near each other, what is
 * between them folds inwards by just as much, so a folded house has the same cloth as a full one. The far end rides back on its feet as the house grows.
 * Its own axes: the door looks to +z, and the front end stays where it is.
 */
import { BufferAttribute, CircleGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshDepthMaterial, Vector3, type BufferGeometry, type IUniform, type Material, type MeshLambertMaterial, type Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { Caminante } from "../personas/andar";
import type { Caja } from "./recorrido";
import { FRENTE, Inflado, PASO, PLIEGUES, TRABAJO } from "./inflado";

const EJE = 1.78, RADIO = 1.72, CARA = 3.65, REJA = .84;
/** Places of the parts that move, from `casa.py`: lever, needle and wheel, with the way each one looks. */
const PALANCA = new Vector3(2.3718, .69, 3.4474), AGUJA = new Vector3(2.3562, .885, 3.4278), RUEDA_PUERTA = new Vector3(0, 1.62, 3.71), FUERA = new Vector3(.6222, 0, .7828);
const BRAZO = .165, Y = new Vector3(0, 1, 0), LADO = new Vector3().crossVectors(Y, FUERA).normalize(), suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

const PLIEGA = /* glsl */`
uniform float uAro[${PLIEGUES + 1}]; uniform float uTenso; uniform float uEstira;
float ruidoT(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1, 0), vec2(127.1, 311.7)), dot(i + vec2(0, 1), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
vec3 pliega(vec3 p) {
  float s = (${FRENTE.toFixed(2)} - p.z) / ${PASO.toFixed(5)}; if (s <= 0.0) return p;
  int i = int(clamp(floor(s), 0.0, ${(PLIEGUES - 1).toFixed(1)})); float t = s - float(i), a = uAro[i], b = uAro[i + 1], d = a - b;
  if (t >= 1.0) return vec3(p.xy, p.z - ${(-FRENTE).toFixed(2)} + uAro[${PLIEGUES}]);
  vec2 q = p.xy - vec2(0.0, ${EJE.toFixed(2)}); float r = length(q), g = atan(q.y, q.x); vec2 u = q / r;
  // Half the cloth of a fold is the long side of a triangle; half the gap between hoops, the short one.
  float medio = ${(PASO / 2).toFixed(5)}, hondo = sqrt(max(0.0, medio * medio - d * d * 0.25)), v = 1.0 - sqrt((2.0 * t - 1.0) * (2.0 * t - 1.0) + 0.05) / 1.0247, cerca = 1.0 - d / ${PASO.toFixed(5)};
  float vale = 0.80 + 0.40 * ruidoT(vec2(g * 5.0 + float(i) * 3.1, float(i) * 7.3)), flojo = 1.0 - uTenso, punta = sin(3.14159 * clamp(s / ${PLIEGUES.toFixed(1)}, 0.0, 1.0));
  // Without pressure the pads hang empty and the cloth keeps the creases of its packing.
  float lleno = r - ${RADIO.toFixed(2)}, arruga = (ruidoT(vec2(g * 14.0, s * 2.2)) - 0.5) * 0.10 + (ruidoT(vec2(g * 37.0, s * 6.0 + 9.0)) - 0.5) * 0.035;
  float borde = smoothstep(0.0, 0.35, min(s, ${PLIEGUES.toFixed(1)} - s));
  r = ${RADIO.toFixed(2)} + lleno * mix(0.45, 1.0, uTenso) - hondo * v * vale + arruga * flojo * borde * (0.35 + 0.65 * smoothstep(0.0, 0.5, v));
  vec3 o = vec3(u * r + vec2(0.0, ${EJE.toFixed(2)}), a - d * t + cerca * 0.012 * sin(g * 9.0 + float(i)) * v);
  // And its back sinks under its own weight until the air holds it.
  o.y -= (0.10 + 0.30 * uEstira) * flojo * punta * smoothstep(-0.9, 1.0, u.y); o.x *= 1.0 + 0.045 * flojo * punta * uEstira; return o;
}`;
/** Gold leaf over the cloth: a mirror full of creases, that shows sky, hills and sand in its own colour. Straps and dust stay dull. */
const ORO = /* glsl */`
  { vec3 nO = inverseTransformDirection(normal, viewMatrix), vO = normalize(vMundo - cameraPosition), rO = reflect(vO, nO); float gr = diffuseColor.g / max(diffuseColor.r, 0.001), oro = smoothstep(0.43, 0.53, gr) * (1.0 - smoothstep(0.66, 0.78, gr)) * smoothstep(0.18, 0.40, diffuseColor.r);
    vec3 cielo = mix(vec3(0.88, 0.58, 0.36), vec3(0.24, 0.13, 0.13), smoothstep(0.02, 0.62, rO.y)), tierra = mix(vec3(0.26, 0.11, 0.06), vec3(0.09, 0.040, 0.030), smoothstep(0.0, -0.7, rO.y)), ve = mix(tierra, cielo, smoothstep(-0.05, 0.07, rO.y + 0.03 * sin(atan(rO.x, rO.z) * 9.0)));
    float s0 = max(dot(rO, uHaciaSolG), 0.0), da = solAqui(nO); ve += vec3(1.0, 0.86, 0.62) * (3.2 * pow(s0, 70.0) + 0.42 * pow(s0, 9.0)) * da;
    vec3 tinta0 = mix(vec3(1.0, 0.70, 0.27), vec3(1.0, 0.88, 0.66), pow(1.0 - max(dot(nO, -vO), 0.0), 4.0)); outgoingLight = mix(outgoingLight, outgoingLight * 0.20 + ve * tinta0 * 1.62 * (0.50 + 0.50 * da), 0.92 * oro); }`;
const NORMAL = /* glsl */`
#include <beginnormal_vertex>
if (uTenso < 0.999 || uEstira < 0.999) {
  vec3 nT = normalize(cross(abs(objectNormal.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), objectNormal)), nB = cross(objectNormal, nT), p0 = pliega(position);
  objectNormal = normalize(cross(pliega(position + nT * 0.004) - p0, pliega(position + nB * 0.004) - p0));
}`;
/** The same folding for one point on the axis of the straps, for the things that ride on the cloth. */
function acompana(z: number, aros: readonly number[], flojo: number, estira: number, arriba: number): { z: number; y: number } {
  const s = (FRENTE - z) / PASO, i = Math.min(PLIEGUES - 1, Math.max(0, Math.floor(s))), t = s - i, a = aros[i]!, b = aros[i + 1]!;
  return { z: a - (a - b) * t, y: -(.10 + .30 * estira) * flojo * Math.sin(Math.PI * s / PLIEGUES) * suave((arriba + .9) / 1.9) };
}

export type SucesoCasa = "abreAire" | "cierraAire" | "cruje" | "sopla" | "llena" | "gira" | "entra";
export class Casa {
  readonly raiz = new Group(); readonly inflado = new Inflado(); puesta = false; encendida = 0;
  private uniformes: Record<string, IUniform> = { uAro: { value: this.inflado.aros() }, uTenso: { value: 0 }, uEstira: { value: 0 } };
  private fondo = new Group(); private ventanas: { g: Group; arriba: number }[] = []; private palanca = new Group(); private aguja = new Group(); private volante = new Group(); private luces: MeshBasicMaterial[] = [];
  private brazo = 0; private tiembla = { x: 0, v: 0 }; private estira = { x: 0, v: 0 }; private tenso = 0; private vuelta = 0; private giraDesde = -1; /** 1 with her hand on the lever, 2 on the wheel of the door. */ mano = 0; private baja = false; private antes = { sopla: false, llena: false, pasa: false };
  /** How far the far end has gone back since the last mark on the ground. */
  arrastre = 0;
  constructor(private ocurre: (s: SucesoCasa) => void) { this.raiz.visible = false; }

  async cargar(url: string, material: MeshLambertMaterial): Promise<this> {
    const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url), tela = material.clone() as MeshLambertMaterial; g.scene.updateMatrixWorld(true);
    // `clone` does not take what is written into the shader: it is handed on, and the folding goes on top.
    const antes = material.onBeforeCompile; tela.onBeforeCompile = (s, r) => { antes.call(tela, s, r); Object.assign(s.uniforms, this.uniformes); s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${PLIEGA}`).replace("#include <beginnormal_vertex>", NORMAL).replace("#include <begin_vertex>", "vec3 transformed = pliega(position);"); s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `${ORO}\n#include <opaque_fragment>`).replace("uniform vec3 uPolvo", "uniform vec3 uHaciaSolG; uniform vec3 uPolvo"); };
    tela.customProgramCacheKey = () => "jezero-tela"; this.tela = tela;
    const sombra = new MeshDepthMaterial(); sombra.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.uniformes); s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${PLIEGA}`).replace("#include <begin_vertex>", "vec3 transformed = pliega(position);"); }; this.sombra = sombra;
    const pon = (a: Object3D, q: BufferGeometry, m: Material = material) => { const x = new Mesh(q, m); x.castShadow = x.receiveShadow = true; a.add(x); return x; };
    g.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return; const q = (o.geometry as BufferGeometry).clone(); for (const n of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(n)) q.deleteAttribute(n);
      aFlotantes(q); q.applyMatrix4(o.matrixWorld); const n = o.name;
      if (n === "tela") { const x = pon(this.raiz, q, tela); x.customDepthMaterial = sombra; x.frustumCulled = false; }
      else if (n === "fondo") pon(this.fondo, q);
      else if (n === "ventanas") for (const s of [-1, 1]) { const h = new Group(); pon(h, mitad(q, s)); this.ventanas.push({ g: h, arriba: Math.sin(28 * Math.PI / 180) }); this.raiz.add(h); this.luz(h, new Vector3(s * Math.cos(28 * Math.PI / 180), Math.sin(28 * Math.PI / 180), 0), -.15); }
      else if (n === "palanca" || n === "aguja" || n === "volante") { const p = n === "palanca" ? PALANCA : n === "aguja" ? AGUJA : RUEDA_PUERTA, h = this[n]; q.translate(-p.x, -p.y, -p.z); h.position.copy(p); pon(h, q); }
      else pon(this.raiz, q);
    });
    this.raiz.add(this.fondo, this.palanca, this.aguja, this.volante); return this;
  }
  private tela: MeshLambertMaterial | null = null; private sombra: MeshDepthMaterial | null = null;
  /** Someone has left the lamps on: a warm pane behind the glass of each window. */
  private luz(en: Object3D, dir: Vector3, z: number): void {
    const m = new MeshBasicMaterial({ color: "#1b2740", transparent: true, opacity: 0, side: DoubleSide, depthWrite: false }), g = new CircleGeometry(1, 48), p = g.getAttribute("position"), x = new Mesh(g, m); this.luces.push(m);
    // The outline of the frame: a rectangle with very round corners, its long side round the house.
    for (let i = 1; i < p.count; i++) { const c = p.getX(i), d = p.getY(i); p.setXYZ(i, .262 * Math.sign(c) * Math.abs(c) ** .6, 0, -.148 * Math.sign(d) * Math.abs(d) ** .6); }
    x.quaternion.setFromUnitVectors(Y, dir); x.position.set(dir.x * (RADIO + .172), EJE + dir.y * (RADIO + .172), z); en.add(x);
  }
  /** Sets it on the ground, folded. */
  poner(x: number, y: number, z: number, rumbo: number): void { this.raiz.position.set(x, y, z); this.raiz.rotation.y = rumbo; this.raiz.visible = this.puesta = true; this.mover(0); this.raiz.updateMatrixWorld(true); }
  alMundo(v: Vector3): Vector3 { return v.applyAxisAngle(Y, this.raiz.rotation.y).add(this.raiz.position); }
  aCasa(v: Vector3): Vector3 { return v.sub(this.raiz.position).applyAxisAngle(Y, -this.raiz.rotation.y); }

  // --- ground and walls -------------------------------------------------------------------------------------------------
  /** Height of the steps and of the porch at a place of the world; -Infinity where there are none. */
  encima(x: number, z: number): number {
    if (!this.puesta) return -Infinity; const p = this.aCasa(_a.set(x, 0, z)); if (Math.abs(p.x) > .74 || p.z < 3.5 || p.z > 6) return -Infinity;
    if (p.z < 4.78) return this.raiz.position.y + REJA + .018; if (Math.abs(p.x) > .55) return -Infinity;
    const k = Math.round((p.z - CARA - 1.22) / .235); return k > 3 ? -Infinity : this.raiz.position.y + REJA - (Math.max(0, k) + 1) * REJA / 5 + .026;
  }
  cajas(): Caja[] {
    if (!this.puesta) return []; const l = this.inflado.largo, r = this.raiz.rotation.y, atras = FRENTE - l - 1.10, c = (x: number, z: number, medioX: number, medioZ: number): Caja => { const p = this.alMundo(_a.set(x, 0, z)); return { x: p.x, z: p.z, rumbo: r, medioX, medioZ }; };
    return [c(0, (CARA + .02 + atras) / 2, RADIO + .12, (CARA + .02 - atras) / 2), c(1.46, 2.95, .36, .24), ...[-1, 1].flatMap((s) => [c(s * .72, 4.24, .03, .56), c(s * .63, 5.32, .03, .56)]), c(PALANCA.x, PALANCA.z - .02, .10, .10)];
  }
  /** Rounds along its axis, for those who go round it. */
  bultos(): { x: number; z: number; r: number }[] { return this.puesta ? [-3, -1.6, -.2, 1.2, 2.6, 4, 5.2].map((z) => { const p = this.alMundo(_a.set(0, 0, z)); return { x: p.x, z: p.z, r: z > 3.5 ? .95 : 1.9 }; }) : []; }

  // --- hands ------------------------------------------------------------------------------------------------------------
  /** Where she stands to use the lever, or the wheel of the door, and which way she looks. */
  sitio(que: 1 | 2): { p: Vector3; rumbo: number } {
    const f = que === 1 ? FUERA : _f.set(0, 0, 1), p = que === 1 ? PALANCA.clone().addScaledVector(FUERA, .33).addScaledVector(LADO, -.085) : new Vector3(-.02, 0, 4.08); p.y = 0;
    return { p: this.alMundo(p), rumbo: Math.atan2(f.x, f.z) + this.raiz.rotation.y };
  }
  /** Lever down or up; on the door, turning the wheel. */
  usar(si: boolean): void { this.baja = si; }
  get aire(): boolean { return this.brazo > .55; }
  /** Before her pose. `llega` goes from 0 to 1 as she takes hold. */
  antesDe(q: Caminante, llega: number): void {
    if (!this.mano || llega <= 0) return; const r = this.raiz.rotation.y, dir = (v: Vector3) => v.applyAxisAngle(Y, r - q.rumbo);
    if (this.mano === 1) {
      const a = this.angulo, eje = q.alCuerpo(this.alMundo(_a.copy(PALANCA).addScaledVector(FUERA, BRAZO * Math.cos(a)).addScaledVector(Y, BRAZO * Math.sin(a))));
      q.manos.D = q.empunar("D", eje.clone(), dir(_b.copy(FUERA).negate()).addScaledVector(Y, -.35 + .5 * Math.sin(a)).normalize().clone(), new Vector3(-1, 0, 0), .0165, llega);
      q.inclina = .10 * llega + .13 * this.brazo; q.baja = .012 * this.brazo;
    } else {
      // Hand over hand is too fast for a wheel this stiff: both go with it for a third of a turn and come back.
      const g = this.vuelta; (["D", "I"] as const).forEach((l, i) => { const an = (i ? Math.PI * .78 : Math.PI * .22) - g * .9 * Math.sin(Math.min(1, this.vuelta) * Math.PI), eje = q.alCuerpo(this.alMundo(_a.copy(RUEDA_PUERTA).add(_b.set(Math.cos(an) * .13, Math.sin(an) * .13, .026)))), t = dir(_b.set(-Math.sin(an) * (i ? -1 : 1), Math.cos(an) * (i ? -1 : 1), 0)).clone(); q.manos[l] = q.empunar(l, eje.clone(), new Vector3(i ? .25 : -.25, .05, -1).normalize(), t.y < 0 ? t.negate() : t, .012, llega); }); q.inclina = .12 * llega;
    }
  }
  private get angulo(): number { return .78 - 1.02 * this.brazo; }
  /** What she looks at while her hand is on the lever: the needle when it runs high, and otherwise the cloth that is moving. */
  mira(salida: Vector3): Vector3 { return this.alMundo(this.inflado.aguja > .72 ? salida.copy(AGUJA) : salida.set(0, 2.1, this.uniformes.uAro!.value[Math.round(PLIEGUES * .45)] as number)); }

  paso(dt: number): void {
    if (!this.puesta) return; const h = this.inflado, va = this.mano === 1 && this.baja;
    // A spring takes the lever back up as soon as she lets it.
    this.brazo += ((va ? 1 : 0) - this.brazo) * (1 - Math.exp(-dt * (va ? 9 : 13)));
    const pasa = this.aire && !h.llena, abiertos = h.paso(dt, pasa); if (pasa !== this.antes.pasa) this.ocurre(pasa ? "abreAire" : "cierraAire"); this.antes.pasa = pasa;
    for (let i = 0; i < abiertos; i++) { this.ocurre("cruje"); this.tiembla.v += .22; }
    if (h.sopla && !this.antes.sopla) this.ocurre("sopla"); this.antes.sopla = h.sopla; if (h.llena && !this.antes.llena) { this.antes.llena = true; this.ocurre("llena"); }
    this.mover(dt);
    if (this.mano === 2) { if (this.baja && this.giraDesde < 0) { this.giraDesde = 0; this.ocurre("gira"); } if (this.giraDesde >= 0) { this.giraDesde += dt; const antes = this.vuelta; this.vuelta = suave(this.giraDesde / 1.7); this.volante.rotation.z = -this.vuelta * 2.4; if (this.vuelta >= 1 && antes < 1) this.ocurre("entra"); } }
    if (this.antes.llena) { this.encendida = Math.min(1, this.encendida + dt / 1.6); const k = suave(this.encendida); for (const m of this.luces) { m.opacity = k; m.color.setRGB(.92 * k + .06, .56 * k + .06, .24 * k + .10); } }
  }
  /** Cloth, far end and needle: heavy things answer late to the air. */
  private mover(dt: number): void {
    const h = this.inflado, u = this.uniformes, muelle = (s: { x: number; v: number }, meta: number, k: number, c: number) => { if (!dt) { s.x = meta; s.v = 0; return; } s.v += ((meta - s.x) * k - s.v * c) * dt; s.x += s.v * dt; };
    muelle(this.tiembla, 0, 160, 5); const aros = h.aros(u.uAro!.value as number[]), z0 = this.estira.x; muelle(this.estira, aros[PLIEGUES]!, 34, 9);
    // The hoops follow the far end, that has its weight: all of them share what it still lacks.
    const falta = this.estira.x - aros[PLIEGUES]!; for (let i = 0; i <= PLIEGUES; i++) aros[i] = aros[i]! + falta * i / PLIEGUES + this.tiembla.x * .05 * Math.sin(Math.PI * i / PLIEGUES);
    this.arrastre += Math.max(0, z0 - this.estira.x);
    this.tenso += (suave((h.presion - .12) / (TRABAJO - .12)) * .72 + (h.llena || this.antes.llena ? .28 : 0) - this.tenso) * (dt ? 1 - Math.exp(-dt * 2.2) : 1); if (this.antes.llena && this.tenso > .998) this.tenso = 1;
    u.uTenso!.value = this.tenso; u.uEstira!.value = this.antes.llena && this.tenso === 1 ? 1 : h.estirada; const flojo = 1 - this.tenso;
    this.fondo.position.z = aros[PLIEGUES]! + FRENTE;
    for (const { g, arriba } of this.ventanas) { const p = acompana(-.15, aros, flojo, h.estirada, arriba); g.position.set(0, p.y, p.z + .15); }
    this.palanca.quaternion.setFromAxisAngle(LADO, -this.angulo);
    _b.copy(FUERA).multiplyScalar(Math.cos(.663)).addScaledVector(Y, Math.sin(.663)); this.aguja.quaternion.setFromAxisAngle(_b, -((-125 + 250 * h.aguja) * Math.PI / 180 + this.tiembla.x * .6));
  }
  /** Feet of the far end, where they scrape the ground. */
  patas(): [Vector3, Vector3] { const z = -2.8 + this.fondo.position.z; return [this.alMundo(new Vector3(-1.12, 0, z)), this.alMundo(new Vector3(1.12, 0, z))]; }
  valvula(salida: Vector3): Vector3 { return this.alMundo(salida.copy(AGUJA).setY(1.12)); }
  puerta(salida: Vector3): Vector3 { return this.alMundo(salida.copy(RUEDA_PUERTA)); }
  /** She is by the lever, or on the porch before the door. */
  cerca(p: Vector3): 0 | 1 | 2 {
    if (!this.puesta) return 0; const v = this.sitio(1).p, d = this.aCasa(_a.copy(p)); if (this.antes.llena) return Math.abs(d.x) < .6 && d.z > 3.6 && d.z < 4.9 ? 2 : 0; return Math.hypot(v.x - p.x, v.z - p.z) < 1.15 ? 1 : 0;
  }
  dispose(): void { this.raiz.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); if (o.material instanceof MeshBasicMaterial) o.material.dispose(); } }); this.tela?.dispose(); this.sombra?.dispose(); }
}
/** Packed numbers become plain ones: these parts are cut and moved here. */
function aFlotantes(g: BufferGeometry): void { for (const n of Object.keys(g.attributes)) { const a = g.getAttribute(n), f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k); g.setAttribute(n, new BufferAttribute(f, a.itemSize)); } }
/** The triangles at one side of the house. */
function mitad(g: BufferGeometry, lado: number): BufferGeometry { const q = g.clone(), ix = g.getIndex()!, p = g.getAttribute("position"), o: number[] = []; for (let i = 0; i < ix.count; i += 3) if (Math.sign(p.getX(ix.getX(i))) === lado) o.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); q.setIndex(o); return q; }
const _a = new Vector3(), _b = new Vector3(), _f = new Vector3();

