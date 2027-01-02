/**
 * The first house: a rigid capsule that comes finished, with the door, the air and the controls in it, and a body of cloth that travels folded behind it (casa.py).
 * How the cloth moves is not written here nor drawn beforehand: it comes from tela.ts, frame by frame, and this file only dresses it with the fine mesh of the model.
 * Its own axes: the door looks to +z and the mouth of the cloth is at the back of the capsule.
 */
import { hastaEscalones } from "./camino";
import { BufferAttribute, CircleGeometry, DataTexture, DoubleSide, FloatType, Group, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial, NearestFilter, RGBAFormat, SphereGeometry, Vector3, type BufferGeometry, type IUniform, type Material, type MeshLambertMaterial, type Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import type { Caminante } from "../personas/andar";
import { COMODA, enRueda } from "../personas/rueda";
import type { Caja } from "./recorrido";
import { Inflado } from "./inflado";
import { conNiveles } from "./niveles";
import { BOCA, DS, EJE, LARGO, lleno, NS, NU, RADIO, VENTANA } from "./tela";

/** Steps under the porch: low ones, a quarter of her leg each, for a child to go up and down as one does. */
const PELDANOS = 6;
const CARA = 3.65, REJA = .84, UMBRAL = .945;
/** Radians the wheel of the door is turned. */
const GIRA = 2.4;
/** Places of the parts that move, from `casa.py`: lever, needle, wheel and hinge, with the way the post looks. */
const PALANCA = new Vector3(2.3718, .69, 3.4474), AGUJA = new Vector3(2.3562, .885, 3.4278), RUEDA_PUERTA = new Vector3(0, 1.62, 3.71), BISAGRA = new Vector3(.54, 1.72, 3.765), FUERA = new Vector3(.6222, 0, .7828), PILOTO = new Vector3(-.80, 2.27, 3.765);
/** Foot of the filling post. */
const POSTE = new Vector3(2.35, 0, 3.42);
const BRAZO = .165, Y = new Vector3(0, 1, 0), LADO = new Vector3().crossVectors(Y, FUERA).normalize(), suave = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** The fine mesh rides on the coarse cloth: each point knows its place on it (`_ga`: up from the keel, along from the mouth, height over it, side). */
const VISTE = /* glsl */`
uniform sampler2D tLugar, tCara; uniform float uTenso; attribute vec4 _ga; attribute vec3 _gn;
vec3 lee(sampler2D t, vec2 g) { vec2 p = clamp(g, vec2(0.0), vec2(${(NU - 1).toFixed(1)}, ${(NS - 1).toFixed(1)})), f = fract(p); ivec2 i = ivec2(floor(p)), m = ivec2(${NU - 1}, ${NS - 1}); return mix(mix(texelFetch(t, i, 0).xyz, texelFetch(t, min(i + ivec2(1, 0), m), 0).xyz, f.x), mix(texelFetch(t, min(i + ivec2(0, 1), m), 0).xyz, texelFetch(t, min(i + ivec2(1, 1), m), 0).xyz, f.x), f.y); }
vec3 vestir(out vec3 n) {
  vec2 g = _ga.xy * vec2(${(NU - 1).toFixed(1)}, ${(NS - 1).toFixed(1)}); vec3 lado = vec3(_ga.w < 0.0 ? -1.0 : 1.0, 1.0, 1.0), N = normalize(lee(tCara, g)), P = lee(tLugar, g), A = lee(tLugar, g + vec2(0.0, 0.5)) - lee(tLugar, g - vec2(0.0, 0.5)); A = normalize(A - N * dot(A, N) + vec3(0.0, 0.0, -1e-5));
  n = normalize(N * _gn.x + cross(N, A) * _gn.y + A * _gn.z) * lado; return (P + N * _ga.z * mix(0.55, 1.0, uTenso)) * lado;
}`;
/** Gold leaf over the cloth: a mirror full of creases, that shows sky, hills and sand in its own colour. Straps and dust stay dull. */
const ORO = /* glsl */`
  { vec3 nO = inverseTransformDirection(normal, viewMatrix), vO = normalize(vMundo - cameraPosition), rO = reflect(vO, nO); float gr = diffuseColor.g / max(diffuseColor.r, 0.001), oro = smoothstep(0.43, 0.53, gr) * (1.0 - smoothstep(0.66, 0.78, gr)) * smoothstep(0.18, 0.40, diffuseColor.r);
    vec3 cielo = mix(vec3(0.88, 0.58, 0.36), vec3(0.24, 0.13, 0.13), smoothstep(0.02, 0.62, rO.y)), tierra = mix(vec3(0.26, 0.11, 0.06), vec3(0.09, 0.040, 0.030), smoothstep(0.0, -0.7, rO.y)), ve = mix(tierra, cielo, smoothstep(-0.05, 0.07, rO.y + 0.03 * sin(atan(rO.x, rO.z) * 9.0)));
    float s0 = max(dot(rO, uHaciaSolG), 0.0), da = receiveShadow ? solVisto : solAqui(nO); ve += vec3(1.0, 0.86, 0.62) * (3.2 * pow(s0, 70.0) + 0.42 * pow(s0, 9.0)) * da;
    vec3 tinta0 = mix(vec3(1.0, 0.70, 0.27), vec3(1.0, 0.88, 0.66), pow(1.0 - max(dot(nO, -vO), 0.0), 4.0)); outgoingLight = mix(outgoingLight, outgoingLight * 0.20 + ve * tinta0 * 1.62 * (0.50 + 0.50 * da), 0.92 * oro); }`;

export type SucesoCasa = "abreAire" | "cierraAire" | "cruje" | "sopla" | "tendida" | "llena" | "gira" | "vacia" | "puerta" | "entra";
export class Casa {
  readonly raiz = new Group(); readonly inflado = new Inflado(); puesta = false; encendida = 0;
  private lugar = new DataTexture(new Float32Array(NU * NS * 4), NU, NS, RGBAFormat, FloatType); private cara = new DataTexture(new Float32Array(NU * NS * 4), NU, NS, RGBAFormat, FloatType);
  private uniformes: Record<string, IUniform> = { tLugar: { value: this.lugar }, tCara: { value: this.cara }, uTenso: { value: 0 } };
  private fondo = new Group(); private ventanas: { g: Group; lado: number }[] = []; private palanca = new Group(); private aguja = new Group(); private volante = new Group(); private hoja = new Group(); private luces: MeshBasicMaterial[] = []; private piloto = new Mesh(new SphereGeometry(.022, 16, 12), new MeshBasicMaterial({ color: "#d8402a" }));
  private brazo = 0; private tiembla = { x: 0, v: 0 }; private tenso = 0; /** 1 with her hand on the lever, 2 on the wheel of the door. */ mano = 0; private baja = false; private antes = { trabada: false, tendida: false, llena: false, pasa: false };
  /** Seconds since she began with the door: the wheel turns, the chamber is emptied, and only then can it open. */
  private salida = -1; private vuelta = 0; private giro = 0; private dentro = false;
  constructor(private ocurre: (s: SucesoCasa) => void) { this.raiz.visible = false; this.lugar.minFilter = this.lugar.magFilter = this.cara.minFilter = this.cara.magFilter = NearestFilter; this.piloto.position.copy(PILOTO); }

  async cargar(url: string, material: MeshLambertMaterial): Promise<this> {
    const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url), tela = material.clone() as MeshLambertMaterial; g.scene.updateMatrixWorld(true);
    // `clone` does not take what is written into the shader: it is handed on, and the cloth goes on top.
    const antes = material.onBeforeCompile; tela.onBeforeCompile = (s, r) => { antes.call(tela, s, r); Object.assign(s.uniforms, this.uniformes); s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${VISTE}`).replace("#include <beginnormal_vertex>", "vec3 enTela, objectNormal; enTela = vestir(objectNormal);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3(tangent.xyz);\n#endif").replace("#include <begin_vertex>", "vec3 transformed = enTela;"); s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `${ORO}\n#include <opaque_fragment>`).replace("uniform vec3 uPolvo", "uniform vec3 uHaciaSolG; uniform vec3 uPolvo"); };
    tela.customProgramCacheKey = () => "jezero-tela2"; this.tela = tela;
    const sombra = new MeshDepthMaterial(); sombra.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.uniformes); s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${VISTE}`).replace("#include <begin_vertex>", "vec3 enTelaN; vec3 transformed = vestir(enTelaN);"); }; this.sombra = sombra;
    // The house is drawn before the ground it hides: those pixels ask for the Sun once. (Laying its depth first drew all its rigid parts twice, and saved no time.)
    const pon = (a: Object3D, q: BufferGeometry, de: Object3D, m: Material = material) => { const x = conNiveles(new Mesh(q, m), de); x.castShadow = x.receiveShadow = true; x.renderOrder = -.5; a.add(x); return x; };
    g.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return; const q = (o.geometry as BufferGeometry).clone(), n = o.name; for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv", ...(n === "tela" ? ["_ga"] : [])].includes(k)) q.deleteAttribute(k);
      aFlotantes(q); q.applyMatrix4(o.matrixWorld);
      if (n === "tela") { enEjes(q); const x = pon(this.raiz, q, o, tela); x.customDepthMaterial = sombra; x.frustumCulled = false; }
      else if (n === "fondo") pon(this.fondo, q, o);
      else if (n === "ventanas") for (const s of [-1, 1]) { const h = new Group(); h.matrixAutoUpdate = false; pon(h, mitad(q, s), o); this.ventanas.push({ g: h, lado: s }); this.raiz.add(h); this.luz(h, new Vector3(s * Math.cos(28 * Math.PI / 180), Math.sin(28 * Math.PI / 180), 0), BOCA - VENTANA.s); }
      else if (n === "palanca" || n === "aguja") { const p = n === "palanca" ? PALANCA : AGUJA, h = this[n]; q.translate(-p.x, -p.y, -p.z); h.position.copy(p); pon(h, q, o); }
      else if (n === "puerta") { q.translate(-BISAGRA.x, -BISAGRA.y, -BISAGRA.z); pon(this.hoja, q, o); }
      else if (n === "volante") { q.translate(-RUEDA_PUERTA.x, -RUEDA_PUERTA.y, -RUEDA_PUERTA.z); pon(this.volante, q, o); }
      else pon(this.raiz, q, o);
    });
    // Someone waits inside: the window of the inner door and the strip over the chamber are lit.
    const calida = new MeshBasicMaterial({ color: "#ffc98a" }), blanca = new MeshBasicMaterial({ color: "#fff0d8" }), ojoDeBuey = new Mesh(new CircleGeometry(.160, 40), calida), tira = new Mesh(new CircleGeometry(1, 4, Math.PI / 4), blanca);
    ojoDeBuey.position.set(0, 1.74, 2.642); tira.rotation.x = Math.PI / 2; tira.position.set(0, 2.562, 3.09); tira.scale.set(.07, .56, 1); this.raiz.add(ojoDeBuey, tira);
    this.fondo.matrixAutoUpdate = false; this.hoja.position.copy(BISAGRA); this.volante.position.copy(RUEDA_PUERTA).sub(BISAGRA); this.hoja.add(this.volante);
    this.raiz.add(this.fondo, this.palanca, this.aguja, this.hoja, this.piloto); return this;
  }
  private tela: MeshLambertMaterial | null = null; private sombra: MeshDepthMaterial | null = null;
  /** Someone has left the lamps on: a warm pane behind the glass of each window. */
  private luz(en: Object3D, dir: Vector3, z: number): void {
    const m = new MeshBasicMaterial({ color: "#1b2740", transparent: true, opacity: 0, side: DoubleSide, depthWrite: false }), g = new CircleGeometry(1, 48), p = g.getAttribute("position"), x = new Mesh(g, m); this.luces.push(m);
    // The outline of the frame: a rectangle with very round corners, its long side round the house.
    for (let i = 1; i < p.count; i++) { const c = p.getX(i), d = p.getY(i); p.setXYZ(i, .262 * Math.sign(c) * Math.abs(c) ** .6, 0, -.148 * Math.sign(d) * Math.abs(d) ** .6); }
    x.quaternion.setFromUnitVectors(Y, dir); x.position.set(dir.x * (RADIO + .075), EJE + dir.y * (RADIO + .075), z); en.add(x);
  }
  /** Sets it on the ground, with its body folded; or `llena`, as she left it: full, with its lamps on and its door shut. */
  poner(x: number, y: number, z: number, rumbo: number, llena = false): void { if (llena) { this.inflado.llenar(); this.antes.tendida = this.antes.llena = true; this.encendida = this.tenso = 1; } else this.inflado.preparar(); this.raiz.position.set(x, y, z); this.raiz.rotation.y = rumbo; this.raiz.visible = this.puesta = true; this.mover(0); this.raiz.updateMatrixWorld(true); }
  alMundo(v: Vector3): Vector3 { return v.applyAxisAngle(Y, this.raiz.rotation.y).add(this.raiz.position); }
  aCasa(v: Vector3): Vector3 { return v.sub(this.raiz.position).applyAxisAngle(Y, -this.raiz.rotation.y); }

  // --- ground and walls -------------------------------------------------------------------------------------------------
  get abierta(): boolean { return this.giro > 1.3; }
  /** Height of the steps, of the porch and of the floor of the chamber at a place of the world; -Infinity where there are none. */
  encima(x: number, z: number): number {
    if (!this.puesta) return -Infinity; const p = this.aCasa(_a.set(x, 0, z)); if (Math.abs(p.x) > .74 || p.z < 2.6 || p.z > 6.3) return -Infinity;
    if (p.z < CARA + (Math.abs(p.x) < .58 ? .115 : 0)) return this.raiz.position.y + UMBRAL; if (p.z < 4.813) return this.raiz.position.y + REJA + .018; if (Math.abs(p.x) > .55) return -Infinity;
    const k = Math.round((p.z - CARA - 1.28) / .235); return k >= PELDANOS ? -Infinity : this.raiz.position.y + REJA - (Math.max(0, k) + 1) * REJA / (PELDANOS + 1) + .026;
  }
  /** Edge of the steps and of the porch: no foot is set there, nor under the rails. */
  canto(x: number, z: number): boolean { if (!this.puesta) return false; const p = this.aCasa(_a.set(x, 0, z)), a = Math.abs(p.x); if (Math.hypot(p.x - POSTE.x, p.z - POSTE.z) < .215) return true; return p.z > CARA + .05 && p.z < 6.24 && a > (p.z < 4.82 ? .70 : .535) && a < .86; }
  /** What cannot be walked through. The first one is all of the body, for the camera. */
  cajas(): Caja[] {
    if (!this.puesta) return []; const r = this.raiz.rotation.y, atras = this.atras - .25, c = (x: number, z: number, medioX: number, medioZ: number): Caja => { const p = this.alMundo(_a.set(x, 0, z)); return { x: p.x, z: p.z, rumbo: r, medioX, medioZ }; }, entre = (a: number, b: number, x: number, m: number) => c(x, (a + b) / 2, m, (b - a) / 2);
    const cuerpo = this.giro > .2 ? [entre(atras, 2.55, 0, RADIO + .14), entre(2.55, CARA + .02, 1.17, .67), entre(2.55, CARA + .02, -1.17, .67), ...(this.abierta ? [c(.60, 4.26, .05, .50)] : [entre(2.55, CARA + .3, 0, .6)])] : [entre(atras, CARA + .02, 0, RADIO + .14)];
    return [...cuerpo, c(1.46, 2.95, .36, .24), ...[-1, 1].flatMap((s) => [c(s * .72, 4.24, .03, .56), c(s * .63, 5.56, .03, .78)]), c(PALANCA.x - .02, PALANCA.z - .03, .13, .13)];
  }
  get atras(): number { return Math.min(.5, this.inflado.tela.medidas().fondo); }
  /** Rounds along its axis, for those who go round it. */
  bultos(): { x: number; z: number; r: number }[] { return this.puesta ? [-3, -1.6, -.2, 1.2, 2.6, 4, 5.4].map((z) => { const p = this.alMundo(_a.set(0, 0, z)); return { x: p.x, z: p.z, r: z > 3.5 ? .95 : 1.9 }; }) : []; }

  // --- hands ------------------------------------------------------------------------------------------------------------
  /** Where she stands to use the lever, or the wheel of the door, and which way she looks. When the door comes, she steps back from it. */
  sitio(que: 1 | 2): { p: Vector3; rumbo: number } {
    const f = que === 1 ? FUERA : _f.set(0, 0, 1), p = que === 1 ? PALANCA.clone().addScaledVector(FUERA, .385).addScaledVector(LADO, -.085) : this.salida > 1.7 ? new Vector3(-.42, 0, 4.66) : new Vector3(0, 0, RUEDA_PUERTA.z + .085 + COMODA); p.y = 0;
    return { p: this.alMundo(p), rumbo: Math.atan2(f.x, f.z) + this.raiz.rotation.y };
  }
  /** Lever down or up; on the door, turning the wheel. */
  usar(si: boolean): void { this.baja = si; }
  get aire(): boolean { return this.brazo > .55; }
  /** The wheel has been turned: from here on the door goes by itself. */
  get suelta(): boolean { return this.salida > 1.7; }
  /** Before her pose. `llega` goes from 0 to 1 as she takes hold. */
  antesDe(q: Caminante, llega: number): void {
    if (!this.mano || llega <= 0) return; const r = this.raiz.rotation.y, dir = (v: Vector3) => v.applyAxisAngle(Y, r - q.rumbo);
    if (this.mano === 1) {
      const a = this.angulo, eje = q.alCuerpo(this.alMundo(_a.copy(PALANCA).addScaledVector(FUERA, BRAZO * Math.cos(a)).addScaledVector(Y, BRAZO * Math.sin(a))));
      q.manos.D = q.empunar("D", eje.clone(), dir(_b.copy(FUERA).negate()).addScaledVector(Y, -.35 + .5 * Math.sin(a)).normalize().clone(), new Vector3(-1, 0, 0), .0165, llega);
      q.inclina = .10 * llega + .13 * this.brazo; q.baja = .012 * this.brazo;
    } else {
      const w = llega * (1 - suave((this.salida - 1.5) / .4)); if (w <= 0) return;
      for (const l of ["D", "I"] as const) {
        const { an, retira } = enRueda(l, -this.vuelta * GIRA), s = l === "D" ? 1 : -1, eje = q.alCuerpo(this.alMundo(_a.copy(RUEDA_PUERTA).add(_b.set(Math.cos(an) * .13, Math.sin(an) * .13, .085 + .035 * retira)))), barra = dir(_b.set(-Math.sin(an), Math.cos(an), 0)).clone(); if (barra.y < 0) barra.negate();
        const dedos = dir(_b.set(-.12 * s, .05, -1)).clone(); q.manos[l] = q.empunar(l, eje.clone(), dedos.addScaledVector(barra, -dedos.dot(barra)).normalize(), barra, .012, w);
      } q.inclina = .12 * w;
    }
  }
  private get angulo(): number { return .78 - 1.02 * this.brazo; }
  /** What she looks at while her hand is on the lever: the cloth that is rising, and the needle when it is stuck. */
  mira(salida: Vector3): Vector3 { const p = this.inflado.tela.pos, o = (Math.round(NS * .55) * NU + NU - 6) * 3; return this.alMundo(this.inflado.trabada ? salida.copy(AGUJA) : salida.set(p[o]!, p[o + 1]!, p[o + 2]!)); }

  paso(dt: number): void {
    if (!this.puesta) return; const h = this.inflado, va = this.mano === 1 && this.baja, u = this.antes;
    // A spring takes the lever back up as soon as she lets it.
    this.brazo += ((va ? 1 : 0) - this.brazo) * (1 - Math.exp(-dt * (va ? 9 : 13)));
    const pasa = this.aire && !h.llena && !h.trabada; if (pasa !== u.pasa) this.ocurre(pasa ? "abreAire" : "cierraAire"); u.pasa = pasa;
    if (!(u.llena && this.tenso >= 1)) { const sueltos = h.paso(dt, this.aire); if (sueltos > 0) { this.ocurre("cruje"); this.tiembla.v += .10 * Math.min(3, sueltos); } this.mover(dt); }
    if (h.trabada && !u.trabada) this.ocurre("sopla"); u.trabada = h.trabada; if (h.tendida && !u.tendida) { u.tendida = true; this.ocurre("tendida"); } if (h.llena && !u.llena) { u.llena = true; this.ocurre("llena"); }
    if (this.mano === 2 && this.baja && this.salida < 0) { this.salida = 0; this.ocurre("gira"); }
    if (this.salida >= 0 && this.giro < 1.6) {
      // With air behind it the door would weigh eight tonnes: the chamber is emptied first, and then a child can move it.
      const a = this.salida; this.salida += dt; const s = this.salida, cruza = (t: number) => a < t && s >= t; this.vuelta = suave(s / 1.6); this.volante.rotation.z = -this.vuelta * GIRA;
      if (cruza(1.7)) this.ocurre("vacia"); const k = suave((s - 1.7) / 1.5); (this.piloto.material as MeshBasicMaterial).color.setRGB(.85 * (1 - k) + .20 * k, .16 * (1 - k) + .85 * k, .10 * (1 - k) + .42 * k);
      if (cruza(3.3)) this.ocurre("puerta"); const t = Math.max(0, s - 3.3) / 2.1; this.giro = 1.6 * Math.min(1, t < 1 ? t * t * (3 - 2 * t) : 1); this.hoja.rotation.y = this.giro;
    }
    if (u.llena) { this.encendida = Math.min(1, this.encendida + dt / 1.6); const k = suave(this.encendida); for (const m of this.luces) { m.opacity = k; m.color.setRGB(.92 * k + .06, .56 * k + .06, .24 * k + .10); } }
  }
  /** She has gone in. Told once. */
  pisa(p: Vector3): void { if (this.dentro || !this.abierta) return; const q = this.aCasa(_a.copy(p)); if (Math.abs(q.x) < .55 && q.z < 3.45 && q.z > 2.4) { this.dentro = true; this.ocurre("entra"); } }

  /** Hands the cloth to the picture, and takes with it what is fixed to it. */
  private mover(dt: number): void {
    const h = this.inflado, t = h.tela, P = t.pos, N = t.norma, a = this.lugar.image.data as Float32Array, b = this.cara.image.data as Float32Array;
    for (let k = 0, o = 0, q = 0; k < t.n; k++, o += 3, q += 4) { a[q] = P[o]!; a[q + 1] = P[o + 1]!; a[q + 2] = P[o + 2]!; b[q] = N[o]!; b[q + 1] = N[o + 1]!; b[q + 2] = N[o + 2]!; } this.lugar.needsUpdate = this.cara.needsUpdate = true;
    const meta = h.tendida ? .55 + .45 * h.vida / 56.5 : .55 * Math.min(1, t.empuje / 300); this.tenso += (meta - this.tenso) * (dt ? 1 - Math.exp(-dt * 3) : 1); if (this.antes.llena && this.tenso > .995) this.tenso = 1; this.uniformes.uTenso!.value = this.tenso;
    // Window frames follow their patch of cloth; the end plate, its ring.
    const i = Math.round(VENTANA.u * (NU - 1)), j = Math.round(VENTANA.s / DS), ahora = marco((x, y) => _v.fromArray(P, ((j + y) * NU + i + x) * 3), new Matrix4()), quieto = marco((x, y) => _v.set(...lleno((i + x) / (NU - 1), (j + y) * DS)), new Matrix4()).invert();
    for (const { g, lado } of this.ventanas) { g.matrix.copy(ahora).multiply(quieto); if (lado < 0) g.matrix.premultiply(ESPEJO).multiply(ESPEJO); g.matrixWorldNeedsUpdate = true; }
    const abajo = _v.fromArray(P, (NS - 1) * NU * 3).clone(), arriba = _v.fromArray(P, ((NS - 1) * NU + NU - 1) * 3).clone(), en = abajo.clone().add(arriba).multiplyScalar(.5), sube = arriba.sub(abajo).normalize(); this.fondo.matrix.makeRotationX(Math.atan2(sube.z, sube.y)).setPosition(0, 0, 0); this.fondo.matrix.premultiply(new Matrix4().makeTranslation(en)).multiply(new Matrix4().makeTranslation(0, -EJE, -lleno(.5, LARGO)[2])); this.fondo.matrixWorldNeedsUpdate = true;
    this.tiembla.v += (-this.tiembla.x * 160 - this.tiembla.v * 5) * dt; this.tiembla.x += this.tiembla.v * dt;
    this.palanca.quaternion.setFromAxisAngle(LADO, -this.angulo); _b.copy(FUERA).multiplyScalar(Math.cos(.663)).addScaledVector(Y, Math.sin(.663)); this.aguja.quaternion.setFromAxisAngle(_b, -((-125 + 250 * h.aguja) * Math.PI / 180 + this.tiembla.x * .8));
  }
  valvula(salida: Vector3): Vector3 { return this.alMundo(salida.copy(AGUJA).setY(1.12)); }
  puerta(salida: Vector3): Vector3 { return this.alMundo(this.giro > .5 ? salida.set(0, 1.75, 3.1) : salida.copy(RUEDA_PUERTA)); }
  /** Where to walk to now, from `p`, to get to the door. */
  camino(p: Vector3, salida: Vector3): Vector3 { const q = this.aCasa(_a.copy(p)), e = hastaEscalones(q.x, q.z); return e ? this.alMundo(salida.set(e.x, .7, e.z)) : this.puerta(salida); }
  /** She is on the porch, or about to go in. */
  enPorche(p: Vector3): boolean { if (!this.puesta || !this.antes.llena) return false; const q = this.aCasa(_a.copy(p)); return Math.abs(q.x) < .75 && q.z > 2.4 && q.z < 4.85; }
  /** Through the open door one goes by the middle: whoever walks towards it aims at the opening, and not at its frame. */
  guia(p: Vector3, va: Vector3): void {
    if (!this.abierta || va.lengthSq() < 1e-4) return; const q = this.aCasa(_a.copy(p)); if (Math.abs(q.x) > .8 || q.z > 6.4 || q.z < 3.2) return;
    // Close to the frame and to one side she goes across first: straight in, her shoulder would be held by it.
    const junto = q.z > 3.6 && q.z < 4 && Math.abs(q.x + .02) > .24, v = va.length(), r = this.raiz.rotation.y, meta = this.alMundo(_b.set(-.02, 0, Math.min(3.35, q.z - .5) + (junto ? .45 : 0))).sub(p).setY(0).normalize(); if (-(va.x * Math.sin(r) + va.z * Math.cos(r)) / v > .5) va.copy(meta).multiplyScalar(v);
  }
  /** She is by the lever, or on the porch before the closed door. */
  cerca(p: Vector3): 0 | 1 | 2 {
    if (!this.puesta) return 0; if (this.antes.llena) { const d = this.aCasa(_a.copy(p)); return this.salida < 0 && Math.abs(d.x) < .6 && d.z > 3.6 && d.z < 4.9 ? 2 : 0; } const v = this.sitio(1).p; return Math.hypot(v.x - p.x, v.z - p.z) < 1.15 ? 1 : 0;
  }
  dispose(): void { this.raiz.traverse((o) => { if (o instanceof Mesh) { o.geometry.dispose(); if (o.material instanceof MeshBasicMaterial) o.material.dispose(); } }); this.tela?.dispose(); this.sombra?.dispose(); this.lugar.dispose(); this.cara.dispose(); }
}
const ESPEJO = new Matrix4().makeScale(-1, 1, 1);
/** Axes of the patch of a window, from four of its points. */
function marco(en: (x: number, y: number) => Vector3, salida: Matrix4): Matrix4 { const o = en(0, 0).clone(), u = en(2, 0).clone().sub(en(-2, 0)).normalize(), s = en(0, 3).clone().sub(en(0, -3)), n = new Vector3().crossVectors(s, u).normalize(); s.crossVectors(u, n).normalize(); return salida.makeBasis(u, n, s).setPosition(o); }
/** Normal of the fine mesh written along those of the coarse cloth at rest: out of it, round it and along it. */
function enEjes(g: BufferGeometry): void {
  const a = g.getAttribute("_ga"), n = g.getAttribute("normal"), o = new Float32Array(a.count * 3), N = new Vector3(), A = new Vector3(), T = new Vector3(), m = new Vector3(), p = new Vector3();
  for (let i = 0; i < a.count; i++) {
    const u = a.getX(i), s = a.getY(i) * LARGO, l = a.getW(i) < 0 ? -1 : 1, e = .02; A.set(...lleno(u, Math.min(LARGO, s + e))).sub(p.set(...lleno(u, Math.max(0, s - e)))).normalize(); T.set(...lleno(Math.min(1, u + .004), s)).sub(p.set(...lleno(Math.max(0, u - .004), s))).normalize();
    N.crossVectors(A, T).normalize(); T.crossVectors(N, A); m.fromBufferAttribute(n, i); m.x *= l; if (m.dot(N) < 0) m.negate(); o.set([m.dot(N), m.dot(T), m.dot(A)], i * 3);
  }
  g.setAttribute("_gn", new BufferAttribute(o, 3));
}
/** Packed numbers become plain ones: these parts are cut and moved here. */
function aFlotantes(g: BufferGeometry): void { for (const n of Object.keys(g.attributes)) { const a = g.getAttribute(n), f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k); g.setAttribute(n, new BufferAttribute(f, a.itemSize)); } }
/** The triangles at one side of the house. */
function mitad(g: BufferGeometry, lado: number): BufferGeometry { const q = g.clone(), ix = g.getIndex()!, p = g.getAttribute("position"), o: number[] = []; for (let i = 0; i < ix.count; i += 3) if (Math.sign(p.getX(ix.getX(i))) === lado) o.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); q.setIndex(o); return q; }
const _a = new Vector3(), _b = new Vector3(), _f = new Vector3(), _v = new Vector3();
