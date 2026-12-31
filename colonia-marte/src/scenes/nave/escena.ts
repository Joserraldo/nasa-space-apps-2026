/**
 * The ship on its way to Mars: two rooms joined by a round hatch, open to whoever wants to look around. Nothing here weighs.
 * Light and materials are baked in Blender (docs/capturas/puente-v1 and vivienda-v1 in the visual repo). What can be touched, and what it does, is here;
 * what it means for the trip is in viaje.ts.
 */
import { AdditiveBlending, BackSide, BoxGeometry, Color, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, NoToneMapping, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, Sprite, SpriteMaterial, Vector3, WebGLRenderer } from "three";
import { resorte, type Resorte } from "../llegada/fisica";
import { alLugar, CLIMAS, crearUniformes, ponerClima, Ritmo, Tinta } from "../llegada/ilustracion";
import { cargarSitio, grano, lienzoRadial, soltarSitios, type Recursos } from "../llegada/recursos";
import { mezcla } from "../llegada/recorrido";
import { crearSuperficie } from "../llegada/superficie";
import { Flotador } from "../personas/flotar";
import { dureDe, gestoEn } from "../personas/habla";
import type { Animo } from "../personas/expresion";
import { cargarPersona } from "../personas/persona";
import { Piso } from "./piso";
import { Orbita } from "../personas/orbita";
import { Seguidora, vuelta } from "../personas/seguir";
import { AGARRE, crearBrote, LATA } from "./brote";
import { juntar, temblar } from "./cosas";
import { senalar, type Senal } from "../senal";
import type { LugarNave } from "../../game/objetivos";
import { atar, cajaDe, cargarVolumen, chocar, derivar, Solido, sostener, tropezar, type Gota, type Parte, type Suelta } from "./solido";
import { crearCielo } from "./tierra";
import { elegir, Mano, type Uso } from "./usos";
import { Hoja, tiron, type Tiron } from "./volante";
import { abrio, HALLAZGOS, type Hallazgo, type LugarBrote, type Viaje } from "./viaje";

let volumen: ReturnType<typeof cargarVolumen> | null = null;
const pedirVolumen = () => (volumen ??= cargarVolumen().catch((e) => { volumen = null; throw e; }));
export const cargarNave = () => Promise.all([cargarSitio("nave"), pedirVolumen()]);
export type SucesoNave = "toca" | "vuelta" | "atrapa" | "gota" | "junta" | "agarra" | "suelta" | "pone" | "gira" | "abre" | "rumbo" | "corre" | "mensaje" | "bota" | "despega" | "paso";
export type MarcaNave = "brote" | "ventana" | "marte";

/** Metres each second: how fast she is moved out of what she touches. */
const CEDE_A = .9;
const V = (x: number, y: number, z: number) => new Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), EJE = 1.12;
/** Where the child stops to look out, and the red dot ahead. */
const MIRADOR = V(-.30, 1.02, .78), MARTE = V(-13.5, 9.5, -70);
/** Places of the model, in metres: x to the right, y up, z toward the stern (volumen.py uses the same). */
/** From 0 to 1 while `x` goes from `a` to `b`. */
const sube = (a: number, b: number, x: number) => mezcla(0, 1, (x - a) / (b - a));
const PALANCA = V(0, .50, -.64), PUERTA = V(0, EJE, 7.22), VOLANTE = V(0, EJE, 7.09), GOZNE = V(0, EJE + .70, 7.22), CANILLA = V(.13, .64, 10.91), CINTA = V(0, 1.60, 10.95);
/** The six frames of the shelter: place of the bag, and which way is up for it. */
const MARCOS: readonly { pos: Vector3; giro: Quaternion }[] = [
  [1.12, .76, Math.PI / 2, 0], [1.12, 1.48, Math.PI / 2, 0], [-1.12, 1.48, Math.PI / 2, 0], [-1.12, .76, Math.PI / 2, 0], [0, 2.24, 0, 1], [0, .0, 0, 1],
].map(([x, y, a, techo]) => ({ pos: V(x!, y!, 13.35), giro: techo ? new Quaternion().setFromAxisAngle(X, Math.PI / 2) : new Quaternion().setFromAxisAngle(Y, a!) }));
/** Where the sprout can live, with its base and the way it points: with no weight a wall is as good as a table. */
const CASAS: Record<Exclude<LugarBrote, "mano" | "suelto" | "mochila">, { base: Vector3; giro: Quaternion }> = {
  ventana: { base: V(.52, .52, -.52), giro: new Quaternion() },
  huerta: { base: V(1.21, .86, 9.05), giro: new Quaternion().setFromAxisAngle(Z, Math.PI / 2) },
  cama: { base: V(-1.23, 1.62, 10.30), giro: new Quaternion().setFromAxisAngle(Z, -Math.PI / 2) },
};
/** The middle of the shelter. */
const REFUGIO = V(0, EJE, 13.35);
/** Water bags that float around before anybody needs them. */
const BOLSAS = [[.30, .62, 5.2], [-.42, 1.66, 3.1], [.38, 1.60, 8.3], [-.30, .55, 9.9], [.34, 1.70, 11.9], [-.45, .95, 12.2]] as const;

export async function crearNave(contenedor: HTMLElement, reducir: boolean, viaje: Viaje, avisar: (s: SucesoNave) => void = () => {}, alHallar: (h: Hallazgo) => void = () => {}) {
  /** Until when she is amazed, and until when glad: what happens in the ship is seen in her face. */
  let asombro = -1, gusto = -1;
  const ocurre = (s: SucesoNave) => { if (s === "bota" || s === "abre") asombrar(.7, 2.4); else if (s === "vuelta") asombrar(0, 1.8); avisar(s); };
  const hallar = (h: Hallazgo) => { if (!viaje.hallazgos.includes(h)) asombrar(.9, 3.6); alHallar(h); };
  const [[nave, dato], persona] = await Promise.all([cargarNave(), cargarPersona("exploradora")]);
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  // Asking for the errors of each shader stops everything until it is ready: only while we work on it.
  renderer.debug.checkShaderErrors = import.meta.env.DEV && !new URLSearchParams(globalThis.location?.search ?? "").has("publicado");
  renderer.toneMapping = NoToneMapping;
  renderer.domElement.setAttribute("aria-hidden", "true");
  contenedor.append(renderer.domElement);
  const escena = new Scene(), camara = new PerspectiveCamera(50, 1, .05, 900);
  escena.background = new Color("#0b0818");
  const propios: { dispose(): void }[] = [], guardar = <T extends { dispose(): void }>(x: T): T => { propios.push(x); return x; };
  const luz = { uFoco: { value: 0 }, uPunto: { value: new Vector3() }, uRadio: { value: 10 }, uGrano: { value: guardar(grano()) }, ...crearUniformes() };
  ponerClima(luz, CLIMAS.nave);
  const tinta = guardar(new Tinta(luz.uGrano.value)), ritmo = new Ritmo();
  tinta.clima(CLIMAS.nave);
  const superficie = crearSuperficie(guardar, luz), lam = (r: Recursos, n: string) => r.laminas.get(n)!;
  const parte = (r: Recursos, nombre: string, material: MeshBasicMaterial) => {
    const o = r.partes.get(nombre);
    if (!o) throw new Error(`ship model without part: ${nombre}`);
    const m = new Mesh(o.geometry, material);
    m.scale.copy(o.scale);
    m.quaternion.copy(o.quaternion);
    return { m, lugar: o.getWorldPosition(new Vector3()) };
  };
  const mPieza = superficie(lam(nave, "piezas"), false), sala = parte(nave, "Sala", superficie(lam(nave, "sala"), false));
  sala.m.position.copy(sala.lugar);
  const piso = new Piso();
  sala.m.updateMatrixWorld(true);
  piso.sumar(sala.m.geometry, sala.m.matrixWorld);
  escena.add(alLugar(sala.m));
  // The outer plates of the hull, behind the joints of the panels: open toward the glass and at the hatch between the rooms.
  const chapa = (z0: number, z1: number, sin: readonly number[]) => {
    const g = guardar(new BoxGeometry(2.84, 2.84, z1 - z0)), m = new Mesh(g, [0, 1, 2, 3, 4, 5].map(() => guardar(new MeshBasicMaterial({ color: "#1b1220", side: BackSide }))));
    g.groups = g.groups.filter((k) => !sin.includes(k.materialIndex ?? 0));
    m.position.set(0, EJE, (z0 + z1) / 2);
    escena.add(alLugar(m));
  };
  chapa(-1.05, 7.27, [4, 5]);
  chapa(7.27, 16, [5]);
  const universo = new Group(), cielo = crearCielo(guardar, new Vector3(-.72, .46, .52).normalize());
  universo.position.set(0, EJE, 0);
  cielo.grupo.position.y = -EJE;
  const halo = guardar(lienzoRadial([[0, "rgba(255,240,225,1)"], [.10, "rgba(255,150,95,.95)"], [.30, "rgba(240,86,45,.35)"], [1, "rgba(220,60,30,0)"]], 128));
  const marte = new Sprite(guardar(new SpriteMaterial({ map: halo, blending: AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })));
  marte.position.copy(MARTE).setY(MARTE.y - EJE);
  marte.scale.setScalar(3.4);
  universo.add(cielo.grupo, marte);
  escena.add(alLugar(universo));
  /** The turn of the ship that leaves Mars in the middle of the glass. */
  const alFrente = new Quaternion().setFromUnitVectors(marte.position.clone().normalize(), V(0, 0, -1)), quieto = new Quaternion();
  let rumboNave = viaje.hallazgos.includes("rumbo") ? 1 : 0, metaRumbo = rumboNave;

  // --- the hatch -----------------------------------------------------------------------------------------------
  const paso = { z: PUERTA.z, radio: .72, cerrado: !abrio(viaje), hoja: { y: GOZNE.y, largo: 1.46, ancho: .66, giro: 1.74, abre: abrio(viaje) ? 1 : 0, rueda: { a: .70, medio: .19, sale: .20 } } }, solido = new Solido(dato, paso);
  const puerta = new Group(), volante = new Group();
  puerta.position.copy(GOZNE);
  for (const [g, nombre, eje] of [[puerta, "Puerta", GOZNE], [volante, "Volante", VOLANTE]] as const) { const { m, lugar } = parte(nave, nombre, mPieza); m.position.copy(lugar).sub(eje); g.add(m); }
  volante.position.copy(VOLANTE).sub(GOZNE);
  puerta.add(volante);
  escena.add(puerta);
  const hoja = new Hoja(!paso.cerrado);
  let abre = hoja.x, metaAbre = abre, giroVolante = 0, vivienda = false, /** Seconds she has been pushing the door; negative when she is not. */ empuja = -1, vira: Tiron = tiron(0);
  // The second room comes while the first one is being looked at.
  const llegaVivienda = cargarSitio("vivienda").then((r) => {
    if (cerrada) return;
    const s = parte(r, "Sala", superficie(lam(r, "sala"), false));
    s.m.position.copy(s.lugar);
    s.m.updateMatrixWorld(true);
    piso.sumar(s.m.geometry, s.m.matrixWorld);
    escena.add(alLugar(s.m));
    renderer.initTexture(lam(r, "sala"));
    vivienda = true;
  });
  let cerrada = false;
  const palanca = new Group(), { m: mPalanca, lugar: lPalanca } = parte(nave, "Palanca", mPieza);
  mPalanca.position.copy(lPalanca).sub(PALANCA);
  palanca.add(mPalanca);
  palanca.position.copy(PALANCA);
  escena.add(palanca);

  // --- loose things ------------------------------------------------------------------------------------------
  let semilla = 11;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647, v3 = (k: number) => V(azar() - .5, azar() - .5, azar() - .5).multiplyScalar(k);
  const suelta = (x: number, y: number, z: number, radio: number, vel: number, spin: number, extra: Partial<Suelta> = {}): Suelta => ({ pos: V(x, y, z), vel: v3(vel), giro: new Quaternion(), spin: v3(spin), radio, ...extra });
  const cosas: { s: Suelta; g: Group; id: string }[] = [];
  const poner = (id: string, nombre: string, s: Suelta) => {
    const velo = nombre === "Agua" || nombre === "Bolsa" ? superficie(lam(nave, "piezas"), false) : null, g = new Group(), { m } = parte(nave, nombre, velo ?? mPieza);
    if (velo) velo.transparent = true;
    g.add(m);
    escena.add(g);
    cosas.push({ s, g, id });
    return g;
  };
  poner("lapiz", "Lapiz", suelta(.42, 1.42, 2.1, .09, .07, 1.6, { puntos: [V(-.045, -.040, -.012), V(0, 0, 0), V(.045, .040, .012)], grosor: .014, masa: .0002 }));
  alLugar(poner("bolso", "Bolsa", suelta(-.30, .95, 2.4, .27, .04, .35, { puntos: cajaDe(.20, .116, .176, .075), grosor: .075, masa: .010 })));
  // The sprout: a tin, and leaves that stand above it.
  const brote: Suelta = suelta(.34, 1.26, 1.75, .20, .05, .5, { puntos: [V(0, -.012, 0), V(0, .010, 0), V(0, .105, 0), V(-.055, .125, 0), V(.055, .125, 0)], grosor: .038, masa: .0016 }), gBrote = poner("brote", "Brote", brote);
  gBrote.clear();
  const mBrote = crearBrote(persona.luz);
  propios.push(mBrote.geometry, mBrote.material);
  gBrote.add(mBrote);
  brote.vel.set(-.018, .012, .010);
  const MEDIA = V(.22, .175, .105), FORMA_AGUA = cajaDe(MEDIA.x, MEDIA.y, MEDIA.z, .08);
  const agua = BOLSAS.map(([x, y, z], i) => {
    const s = suelta(x, y, z, .26, .05, .4, { puntos: FORMA_AGUA, grosor: .08, masa: .016 });
    alLugar(poner(`agua${i}`, "Agua", s));
    return { s, marco: -1, entra: 0 };
  });
  viaje.bolsas.forEach((si, k) => { const a = agua.find((o) => o.marco < 0); if (si && a) { a.marco = k; a.entra = 1; } });

  const mAgua = guardar(new ShaderMaterial({
    transparent: true, uniforms: { uCielo: { value: new Color(.62, .80, 1) }, uCalido: { value: new Color(1, .72, .48) } },
    vertexShader: "varying vec3 vN, vW; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    // Water with no weight is a lens: the room upside down inside, a bright rim and the lamp on top.
    fragmentShader: "uniform vec3 uCielo, uCalido; varying vec3 vN, vW; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float f = pow(1.0 - max(dot(N, V), 0.0), 2.4); vec3 c = mix(uCalido * 0.55, uCielo * 0.75, smoothstep(0.35, -0.45, N.y)); c = mix(c, uCielo * 1.15, f); c += vec3(1.0) * smoothstep(0.93, 0.965, dot(N, normalize(vec3(-0.45, 0.65, 0.60)))); gl_FragColor = vec4(c, mix(0.38, 0.96, f) + smoothstep(0.93, 0.965, dot(N, normalize(vec3(-0.45, 0.65, 0.60)))));\n#include <colorspace_fragment>\n}",
  }));
  const bola = guardar(new IcosahedronGeometry(1, 4)), gotas: Gota[] = [], mGotas: Mesh[] = [], MAX_GOTAS = 16;
  for (let i = 0; i < MAX_GOTAS; i++) { const m = new Mesh(bola, mAgua); m.visible = false; mGotas.push(m); escena.add(m); }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = .16 + azar() * .30;
    gotas.push({ ...suelta(.36 + Math.cos(a) * r, 1.34 + Math.sin(a) * r * .7, 1.8 + azar() * .5 - .1, .012 + azar() ** 2 * .030, .035, 0), onda: { x: 0, v: .6 } });
  }

  // --- the child ------------------------------------------------------------------------------------------------
  const aux = new Vector3(), aux2 = new Vector3(), palma = new Vector3(), dedos = new Vector3(), pulgar = new Vector3(), q = new Quaternion(), toque = { golpe: 0, n: new Vector3() };
  /** Balls of the body, in its own frame: head, chest, hips; and the feet, that only give way. */
  const CUERPO = [[V(0, 1.00, 0), .145], [V(0, .73, 0), .165], [V(0, .52, 0), .14]] as const;
  const PUNTAS = [["puntaI", .075], ["puntaD", .075], ["pieI", .075], ["pieD", .075], ["piernaI", .07], ["piernaD", .07], ["manoI", .07], ["manoD", .07], ["anteI", .05], ["anteD", .05]] as const;
  // Magnetic boots: "baja" while they pull her down to the floor, "pisa" while they hold her.
  let botas: "no" | "baja" | "pisa" = "no", bajando = 0, topada = 0, parada = 0, trepa = 0;
  persona.c.suelo = (x, z) => piso.alto(x, z);
  /** Standing, what is solid is felt along the floor only: at the knees, the hips, the chest and the head. */
  const PARADA = [[.30, .13], [.52, .16], [.75, .17], [1.0, .15]] as const;
  function apartarParada(pos: Vector3, vel: Vector3) {
    for (const [alto, r] of PARADA) {
      const c = aux.copy(pos).setY(pos.y + alto), falta = r - solido.distancia(c);
      if (falta <= 0) continue;
      const n = solido.normal(c, aux2).setY(0), l = n.length();
      if (l < .15) continue;
      n.divideScalar(l);
      pos.addScaledVector(n, Math.min(.05, falta));
      const v = vel.dot(n);
      if (v < 0) vel.addScaledVector(n, -v);
    }
  }
  /** How far she is moved out of something in this frame: little by little, as whoever gives way with an arm. Only what is deep is undone at once. */
  let cuadro = 1 / 60;
  const cede = (falta: number) => Math.min(falta, Math.max(CEDE_A * cuadro, falta - .045));
  const nino: Flotador = new Flotador(persona.c, (f) => {
    toque.golpe = 0;
    for (const [p, r] of CUERPO) {
      const c = f.alMundo(aux.copy(p)), falta = r - solido.distancia(c);
      if (falta <= 0) continue;
      const n = solido.normal(c, aux2), v = -f.vel.dot(n);
      f.pos.addScaledVector(n, Math.min(cede(falta), .2));
      if (v > 0) { f.vel.addScaledVector(n, 1.04 * v); if (v > toque.golpe) { toque.golpe = v; toque.n.copy(n); } }
    }
    for (const [punta, r] of PUNTAS) {
      if (botas !== "no" && /^(punta|pie)/.test(punta)) continue;                                // soles are meant to touch
      if (punta.startsWith("mano") && (mano.activo || typeof carga === "number")) continue;      // a hand that is using something is meant to touch
      const c = f.alMundo(aux.copy(persona.c.e.P(punta))), falta = (punta === "manoD" && carga === "brote" ? .12 : r) - solido.distancia(c);
      if (falta <= 0) continue;
      const n = solido.normal(c, aux2), v = f.vel.dot(n);
      f.pos.addScaledVector(n, Math.min(falta * .5, .45 * cuadro));
      if (v < 0) f.vel.addScaledVector(n, -v * .35);              // elbows, hands and knees brake her against the wall
    }
    return toque.golpe > 0 ? toque : null;
  });
  // Where a sole holds, the floor glows: that is how it is seen that it is the boots, and not her weight.
  const halos = [0, 1].map(() => {
    const g = guardar(new PlaneGeometry(.26, .34)), m = guardar(new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uK: { value: 0 } },
      vertexShader: "varying vec2 q; void main() { q = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform float uK; varying vec2 q; void main() { float r = length(q), a = smoothstep(1.0, 0.45, r) * 0.55 + 0.45 * exp(-pow((r - 0.72) / 0.10, 2.0)); gl_FragColor = vec4(0.36, 0.95, 0.90, a * uK * 0.85); }",
    }));
    g.rotateX(-Math.PI / 2);
    const h = new Mesh(g, m);
    h.visible = false;
    escena.add(h);
    return h;
  });
  nino.pos.set(-.30, .98, 4.3);
  nino.vel.set(.02, .01, -.10);
  nino.ocurre = ocurre;
  persona.c.ocurre = (s) => { if (s === "paso" && botas === "pisa") ocurre("paso"); };
  /** Her mass, in the units of the loose things: a bag of water weighs a bit more than half of her. */
  const MASA = .029;
  /** The body as it is drawn, in capsules: this is what bags, drops and the sprout meet. */
  const e = persona.c.e, HUESOS: readonly { de: string; a: string; radio: number }[] = (["I", "D"] as const).flatMap((l) => [
    { de: `brazo${l}`, a: `ante${l}`, radio: .036 }, { de: `ante${l}`, a: `mano${l}`, radio: .030 }, { de: `mano${l}`, a: `palma${l}`, radio: .030 },
    { de: `muslo${l}`, a: `pierna${l}`, radio: .056 }, { de: `pierna${l}`, a: `pie${l}`, radio: .044 }, { de: `pie${l}`, a: `punta${l}`, radio: .040 },
  ]).concat([{ de: "tronco0", a: "tronco1", radio: .090 }, { de: "mochila0", a: "mochila1", radio: .056 }, { de: "cabeza0", a: "cabeza0", radio: .136 }]);
  const TRONCO: Record<string, Vector3> = { tronco0: V(0, .55, 0), tronco1: V(0, .75, .01), mochila0: V(0, .66, .10), mochila1: V(0, .74, .10), cabeza0: V(0, .990, 0) };
  const partes: (Parte & { de: string })[] = HUESOS.map(({ de, radio }) => ({ de, a: V(0, 0, 0), b: V(0, 0, 0), radio, va: V(0, 0, 0), vb: V(0, 0, 0) }));
  let conocidas = false;
  /** Where each part of the body is now, and how fast it got there. */
  function sentir(dt: number) {
    HUESOS.forEach((h, i) => {
      const q = partes[i]!;
      for (const [nombre, sitio, vel] of [[h.de, q.a, q.va], [h.a, q.b, q.vb]] as const) {
        const t = TRONCO[nombre];
        nino.alMundo(t ? aux.copy(t) : nombre.startsWith("palma") ? persona.c.palma(nombre.slice(5) as "I" | "D", aux) : aux.copy(e.P(nombre)));
        if (conocidas && dt > 1e-4) { vel.copy(aux).sub(sitio).divideScalar(dt); if (vel.lengthSq() > 9) vel.setLength(3); } else vel.copy(nino.vel);
        sitio.copy(aux);
      }
    });
    conocidas = true;
  }
  escena.add(persona.raiz);
  const p = persona.luz;
  p.uSol.value.set(-.35, .80, .45).normalize();
  p.uTras.value.set(.35, .10, -.90).normalize();
  p.sol.value.setRGB(1.35, 1.02, .78);
  p.cielo.value.setRGB(.58, .47, .52);
  p.suelo.value.setRGB(.40, .33, .40);
  p.contra.value.setRGB(.46, .70, 1.10);

  let ancho = 50, tiempo = 0, alarma = 0, metaAlarma = 0, mirando = 0, metaMira = 0, hastaMira = Infinity, peso = 0, quiere = { x: 0, y: 0 }, solo: MarcaNave | null = null, quieta = 0, corte = true;
  let libre = false, meta: Suelta | null = null, corriendo = 0, llenando = -1, ayuda = false, forzadas = 0;
  /** What the hands hold: nothing, the sprout, or one of the bags of water. */
  let carga: "brote" | number | null = viaje.brote === "mano" && viaje.hallazgos.length ? "brote" : null;
  const vista = new Seguidora(), atras = new Vector3(), lado = new Vector3(), mano = new Mano();
  /** What the line on the picture asks for: between two things at hand, that one. */
  let pide: LugarNave | null = null;
  const pedido = (id: string) => pide !== null && (pide === "bolsa" ? id.startsWith("agua") : pide === "marco" ? id.startsWith("marco") : pide === "huerta" ? id === "casa-huerta" || id === "casa-cama" : id === pide);
  let foco: Uso | null = null, apretada = false, /** A tap shorter than a frame still counts. */ pulso = false;
  const ojo = new Vector3(), mira = new Vector3(0, 0, -1);
  const golpe: Resorte = { x: 0, v: 0 }, tinteBase = luz.uTinte.value.clone(), soles = { sol: p.sol.value.clone(), cielo: p.cielo.value.clone() }, AMBAR = V(1.55, .72, .62);
  /** Radius of the tin, so that the palm goes round it and not through it. */

  function encuadrar() {
    const w = Math.max(1, contenedor.clientWidth), h = Math.max(1, contenedor.clientHeight), d = Math.min(devicePixelRatio, ritmo.nivel === 2 ? 2 : 1.25);
    renderer.setPixelRatio(d);
    renderer.setSize(w, h, false);
    tinta.medir(w, h, d);
    camara.aspect = w / h;
    ancho = w / h < 1 ? 66 : 50;
    camara.updateProjectionMatrix();
  }
  const observador = new ResizeObserver(encuadrar);
  observador.observe(contenedor);
  encuadrar();

  // --- what can be done here ---------------------------------------------------------------------------------------
  const uso = (id: string, clave: string, pos: Vector3, radio: number, dura: number): Uso => ({ id, clave, pos, radio, dura });
  const FIJOS = {
    rumbo: uso("rumbo", "rumbo", PALANCA.clone().add(V(0, .16, 0)), 1.7, 1.6), escotilla: uso("escotilla", "escotilla", VOLANTE, 1.35, 1.7),
    dibujos: uso("dibujos", "mirar", V(-1.2, 1.12, 1.67), 1.0, .5), camas: uso("camas", "mirar", V(-1.0, 1.12, 9.0), 1.0, .5), rejilla: uso("rejilla", "buscar", V(1.12, 1.12, 12.1), .95, .8),
    canilla: uso("canilla", "canilla", CANILLA, .95, 1.1), cinta: uso("cinta", "cinta", V(0, 2.05, 10.9), 1.15, .5), huerta: uso("huerta", "mirar", V(1.05, .95, 9.05), 1.0, .5), mensaje: uso("mensaje", "mensaje", V(.60, .66, -.42), 1.7, 1.6),
  };
  function disponibles(): Uso[] {
    const l: Uso[] = [], ve = (h: Hallazgo) => viaje.hallazgos.includes(h);
    if (corriendo > 0 || empuja >= 0) return l;
    if (typeof carga === "number") MARCOS.forEach((m, k) => { if (!viaje.bolsas[k]) l.push({ ...uso(`marco${k}`, "poner", m.pos, 1.8, .3), alrededor: true }); });
    else {
      if (carga === "brote") for (const [k, c] of Object.entries(CASAS)) { if (k === "ventana" || vivienda) l.push(uso(`casa-${k}`, `casa.${k}`, c.base, 1.05, .6)); }
      else {
        if (viaje.brote !== "mano" && viaje.brote !== "suelto" && viaje.brote !== "mochila") l.push(uso("brote", "brote", brote.pos, .95, .3));
        else if (viaje.brote === "suelto") l.push(uso("brote", "agarrar", brote.pos, .85, .25));
      }
      // With the sprout in the hand she can still take a bag: it rides on her pack meanwhile.
      agua.forEach((a, i) => { if (a.marco < 0) l.push(uso(`agua${i}`, "bolsa", a.s.pos, .85, .3)); });
      if (!ve("rumbo")) l.push(FIJOS.rumbo);
      if (metaAbre === 0) l.push(FIJOS.escotilla);
      if (!ve("dibujos")) l.push(FIJOS.dibujos);
      if (viaje.clima === "paso" && !viaje.mensaje) l.push(FIJOS.mensaje);
      if (vivienda && abre > .5) {
        if (!ve("camas")) l.push(FIJOS.camas);
        if (!ve("huerta") && carga !== "brote") l.push(FIJOS.huerta);
        if (!ve("rejilla")) l.push(FIJOS.rejilla);
        l.push(FIJOS.canilla, FIJOS.cinta);
      }
    }
    return l;
  }
  /** Where a bag is held, in the frame of her body: in front of the chest, with the elbows bent. */
  const ABRAZO = V(0, .73, -.335), CENTRO = V(0, .62, 0), NUDO = V(0, -.05, 0);
  /** The bag may be taken by either face and either way up: the one that asks for less turning. */
  const SIMETRIAS = [new Quaternion(), new Quaternion(1, 0, 0, 0), new Quaternion(0, 1, 0, 0), new Quaternion(0, 0, 1, 0)];
  let simetria = SIMETRIAS[0]!;
  const agarreV = V(0, 0, 0), agarreP = V(0, 0, 0), giroMeta = new Quaternion(), nadie = V(0, 0, 0);
  let nuevoAgarre = true, cordon = .13;
  const comoLaTiene = (s: Suelta) => {
    let mejor = -1, k = SIMETRIAS[0]!;
    for (const x of SIMETRIAS) { const c = Math.abs(q.copy(nino.giro).multiply(x).dot(s.giro)); if (c > mejor) { mejor = c; k = x; } }
    return k;
  };
  /** The body must be at `p`, turned to `rumbo` and leaning `inclina`, to have `punto` in front of the hands. */
  function puesto(punto: Vector3, fuera: Vector3, libreDeAltura: boolean, echada = 0): { p: Vector3; rumbo: number; inclina: number } {
    const dx = punto.x - nino.pos.x, dz = punto.z - nino.pos.z, rumbo = Math.hypot(dx, dz) > .10 ? Math.atan2(-dx, -dz) : nino.rumbo;
    const y = punto.y, inclina = libreDeAltura ? 1.3 * sube(.70, .05, y) - 1.3 * sube(1.70, 2.25, y) + echada : 0;
    const p = fuera.clone().sub(CENTRO).applyAxisAngle(X, -inclina).applyAxisAngle(Y, rumbo).negate().add(punto);
    return { p, rumbo, inclina };
  }
  const MANO_D = V(.10, .72, -.28), MANO_I = V(-.10, .72, -.28);
  /** To do something she goes where her hands reach it. */
  /** With the sprout in her right hand, the left one does the work. */
  const zurda = (u: Uso) => carga === "brote" && !u.id.startsWith("casa-") && u.id !== "brote";
  function donde(u: Uso): ReturnType<typeof puesto> {
    if (u.id.startsWith("agua")) return puesto(agua[Number(u.id.slice(4))]!.s.pos, ABRAZO, true);
    if (u.id === "escotilla") return puesto(u.pos, V(0, .735, -.275), false);
    if (u.id.startsWith("marco")) return puesto(u.pos, ABRAZO, true);
    if (u.id === "cinta") return { p: CINTA.clone().setY(1.45), rumbo: 0, inclina: 0 };
    // Over the console, as anybody would: the edge is in the way of the legs, not of the arm.
    return puesto(u.pos, zurda(u) ? MANO_I : MANO_D, true, u.id === "rumbo" ? .85 : 0);
  }
  const nudos = { D: V(0, 0, 0), I: V(0, 0, 0) };
  /** The hands are where they have to be: only then does the thing obey. */
  function llega(u: Uso | null): boolean {
    if (!u) return false;
    if (u.clave === "mirar" || u.id === "cinta" || u.id === "mensaje") return true;
    if (mano.va > 2.4) { if (mano.avance === 0) forzadas++; return true; }         // something is in the way: a child is never left waiting
    if (u.id.startsWith("marco") && typeof carga === "number") return agua[carga]!.s.pos.distanceTo(u.pos) < .34;
    if (u.id.startsWith("agua") || u.id === "escotilla") return pesoB > .85 && (["I", "D"] as const).every((l) => nino.alMundo(persona.c.palma(l, palma)).distanceTo(nudos[l]) < .08);
    const l = zurda(u) ? "I" : "D", sitio = u.id === "rumbo" ? palanca.localToWorld(aux2.set(0, .16, 0)) : u.pos;
    return (l === "I" ? pesoI : peso) > .8 && nino.alMundo(persona.c.palma(l, palma)).distanceTo(sitio) < (u.id.startsWith("casa-") ? .22 : .10);
  }
  function soltarCarga(empuje = .22) {
    if (carga === null) return;
    // It leaves with the speed it already had, plus the push of her hands; the push sends her back.
    const s = carga === "brote" ? brote : agua[carga]!.s, m = s.masa ?? .01;
    aux.set(0, 0, -empuje).applyQuaternion(nino.giro);
    s.vel.addScaledVector(aux, MASA / (MASA + m));
    nino.vel.addScaledVector(aux, -m / (MASA + m));
    if (carga === "brote") viaje.brote = "suelto";
    carga = null;
    ocurre("suelta");
  }
  /** Both hands are needed: the sprout stays tied to the pack by its cord. */
  function amarrar() {
    if (carga !== "brote") return;
    carga = null;
    viaje.brote = "mochila";
    brote.vel.copy(nino.vel);
    cordon = ancla(aux).distanceTo(aux2.copy(NUDO).applyQuaternion(brote.giro).add(brote.pos)) + .01;
  }
  /** Ring of the pack where the cord is tied. */
  const ancla = (v: Vector3) => nino.alMundo(v.set(.045, .635, .125).sub(e.R("mochila")).applyQuaternion(e.Q("mochila")).add(e.P("mochila")));
  const recoge = () => libre && viaje.brote === "mochila" && carga === null && empuja < 0 && !(mano.activo && (foco?.id === "escotilla" || foco?.id.startsWith("agua")));
  function hacer(u: Uso) {
    const { id } = u;
    if (id === "rumbo") { metaRumbo = 1; metaMira = 1; hastaMira = tiempo + 6.5; ocurre("rumbo"); hallar("rumbo"); }
    else if (id === "escotilla") { metaAbre = 1; empuja = 0; ocurre("abre"); }
    else if (id === "mensaje") { viaje.mensaje = true; ocurre("mensaje"); }
    else if (id === "canilla") { llenando = -1; ocurre("gota"); hallar("canilla"); }
    else if (id === "cinta") { corriendo = 6.5; ocurre("corre"); hallar("cinta"); }
    else if (id === "brote") { carga = "brote"; viaje.brote = "mano"; golpe.v += .4; ocurre("agarra"); }
    else if (id.startsWith("agua")) { amarrar(); carga = Number(id.slice(4)); nuevoAgarre = true; ocurre("agarra"); }
    else if (id.startsWith("casa-")) { viaje.brote = id.slice(5) as LugarBrote; carga = null; ocurre("pone"); if (viaje.brote === "huerta") hallar("huerta"); }
    else if (id.startsWith("marco") && typeof carga === "number") { const k = Number(id.slice(5)); viaje.bolsas[k] = true; agua[carga]!.marco = k; agua[carga]!.entra = 0; carga = null; ocurre("pone"); hallar("refugio"); }
    else hallar(id as Hallazgo);
  }
  /** Both hands close on two upright bars of the world. */
  function dosManos(a: Vector3, b: Vector3, arriba: Vector3, cierreD: number, peso: number, arribaI = arriba, cierreI = cierreD) {
    nudos.D.copy(a); nudos.I.copy(b);
    q.copy(nino.giro).invert();
    for (const [l, k, punto, eje, cierre] of [["D", 1, a, arriba, cierreD], ["I", -1, b, arribaI, cierreI]] as const) {
      pulgar.copy(eje).applyQuaternion(q).normalize();
      dedos.set(-k * .22, .02, -1).addScaledVector(pulgar, -dedos.dot(pulgar)).normalize();
      // The bar lies across the root of the fingers, not in the hollow of the palm.
      aux.copy(punto); nino.alCuerpo(aux).addScaledVector(dedos, .010 * cierre).add(aux2.set(k * .020 * cierre, 0, 0));
      nino.manos[l] = persona.c.agarrar(l, aux, dedos, pulgar, cierre, peso);
      nino.manos[l]!.polo = V(k * .55, -.45, .70);
    }
  }
  /** Weight of the wish of both hands. */
  let pesoB = 0;

  /** Two hands for a bag: first flat on the near face, then, as it turns to her, closed on its handles. */
  function manijas(n: number) {
    const s = agua[n]!.s;
    if (carga !== n) simetria = comoLaTiene(s);
    const derecho = q.copy(nino.giro).multiply(simetria), torcida = 2 * Math.acos(Math.min(1, Math.abs(derecho.dot(s.giro)))), firme = 1 - sube(.30, .85, torcida);
    const al = s.giro.clone().multiply(simetria.clone().invert()), arriba = V(0, 1, 0).applyQuaternion(al), inv = s.giro.clone().invert();
    const [d, i] = [1, -1].map((k) => {
      const barra = V(k * .12, 0, .138).applyQuaternion(al);
      if (firme < 1) {
        // The point of the bag her palm would meet coming straight from her side.
        const o = V(k * .12, 0, 0).applyQuaternion(nino.giro).applyQuaternion(inv), dir = V(0, 0, 1).applyQuaternion(nino.giro).applyQuaternion(inv);
        let t = Infinity;
        for (const eje of ["x", "y", "z"] as const) if (Math.abs(dir[eje]) > 1e-3) t = Math.min(t, (MEDIA[eje] * Math.sign(dir[eje]) - o[eje]) / dir[eje]);
        barra.lerp(o.addScaledVector(dir, Math.max(0, t) + .02).applyQuaternion(s.giro), 1 - firme);
      }
      return barra.add(s.pos);
    });
    dosManos(d!, i!, arriba.lerp(aux.copy(Y).applyQuaternion(nino.giro), 1 - firme), .12 + .73 * firme * (carga === n ? 1 : .4), pesoB);
  }

  /** The hands: what they hold, what they are using, or the sprout she still has to catch. */
  function manos(dt: number) {
    const haz = mano.activo && foco ? foco.id : null;
    if (corriendo > 0) { nino.manos.D = nino.manos.I = null; peso = pesoB = 0; return; }
    const bolsa = typeof carga === "number" ? carga : haz?.startsWith("agua") ? Number(haz.slice(4)) : -1;
    if (bolsa >= 0 || haz === "escotilla" || empuja >= 0) {
      amarrar();
      const cerca = typeof carga === "number" || nino.pos.distanceTo(bolsa >= 0 ? agua[bolsa]!.s.pos : VOLANTE) < .62;
      pesoB = Math.max(0, Math.min(1, pesoB + dt * (cerca ? 3.4 : -3)));
      peso = pesoB;
      if (bolsa >= 0) manijas(bolsa);
      else {
        // Hand over hand on the rim, wherever the door has taken it. A hand on its way back opens and passes in front of the wheel.
        const r = .145, en = (lado: 1 | -1, a: number, suelta: number) => {
          const p = puerta.localToWorld(volante.position.clone().add(V(-lado * r * Math.cos(a), -lado * r * Math.sin(a), -.012 - .055 * suelta)));
          return { p, arriba: V(-lado * Math.sin(a), lado * Math.cos(a), 0).multiplyScalar(lado).applyQuaternion(puerta.quaternion), cierre: .82 - .60 * suelta };
        };
        const d = en(1, vira.derecha, vira.sueltaD), i = en(-1, vira.izquierda, vira.sueltaI);
        dosManos(d.p, i.p, d.arriba, d.cierre, pesoB, i.arriba, i.cierre);
      }
      return;
    }
    pesoB = Math.max(0, pesoB - dt * 3);
    // The free hand opens beside the chest while she talks, and beats with the strong words.
    charlando += ((habla > .05 && !girandoRapido() ? 1 : 0) - charlando) * Math.min(1, dt * 4);
    if (charlando > .03 && pesoB <= .02) {
      nino.manos.I = persona.c.acomodar("I", CAE.I, ANTE.I.clone().add(aux.set(0, late * .16, 0)), dedos.set(-.26, .34 + late * .14, -.90), pulgar.set(-.62, .74, .30), .26, charlando);
    } else nino.manos.I = pesoB > .02 && nino.manos.I ? { ...nino.manos.I, peso: pesoB } : null;
    if (carga === "brote" || recoge()) {
      resorte(golpe, 0, 60, 7, dt);
      peso = Math.min(1, peso + dt * 2.4);
      const casa = haz?.startsWith("casa-") ? CASAS[haz.slice(5) as keyof typeof CASAS] : null;
      // To leave it, the arm takes it to its place.
      estira = Math.max(0, Math.min(1, estira + dt * (casa && nino.pos.distanceTo(casa.base) < .62 ? 2.2 : -2.2)));
      if (casa) sitioCasa.copy(casa.base);
      // Held close: the elbow hangs beside the ribs, the forearm goes ahead and the wrist stays straight, as anybody carries a cup.
      nino.manos.D = persona.c.acomodar("D", CAE.D, ANTE.D, dedos.set(-.12, .06, -.99), pulgar.set(0, 1, .06), .4, peso, LATA);
      nino.manos.D.meta.y += golpe.x * .1;
      if (estira > 0) {
        const k = estira * estira * (3 - 2 * estira);
        nino.manos.D = persona.c.empunar("D", aux.set(.075, .666, -.156).lerp(nino.alCuerpo(aux2.copy(sitioCasa)), k), dedos.set(-.12, .06, -.99).normalize(), pulgar.set(0, 1, .06), LATA, peso);
      }
      // What takes one hand is done with the other.
      const obra = haz !== null && !casa && foco && foco.clave !== "mirar" && foco.id !== "cinta" && zurda(foco) ? foco : null;
      pesoI = Math.max(0, Math.min(1, pesoI + dt * (obra && nino.pos.distanceTo(obra.pos) < .66 ? 3.4 : -3)));
      if (obra && pesoI > .02) {
        const lever = obra.id === "rumbo";
        nino.manos.I = persona.c.agarrar("I", nino.alCuerpo(lever ? palanca.localToWorld(aux.set(0, .16, 0)) : aux.copy(obra.pos)), dedos.set(.1, lever ? -.25 : .05, -.96).normalize(), lever ? pulgar.set(1, .1, 0).normalize() : pulgar.set(.2, 1, 0).normalize(), lever ? .8 : .2, pesoI);
        ultimaI = nino.manos.I;
      } else if (pesoI > .02 && ultimaI) nino.manos.I = { ...ultimaI, peso: pesoI };
      return;
    }
    estira = pesoI = 0;
    const toca = haz !== null && foco!.clave !== "mirar" && foco!.id !== "cinta" ? foco! : null;
    if (toca) {
      peso = Math.max(0, Math.min(1, peso + dt * (nino.pos.distanceTo(toca.pos) < .62 ? 3.4 : -3)));
      const palancaya = toca.id === "rumbo", al = nino.alCuerpo(palancaya ? palanca.localToWorld(aux.set(0, .16, 0)) : aux.copy(toca.pos));
      nino.manos.D = persona.c.agarrar("D", al, dedos.set(-.1, palancaya ? -.25 : .05, -.96).normalize(), palancaya ? pulgar.set(-1, .1, 0).normalize() : pulgar.set(-.2, 1, 0).normalize(), palancaya ? .8 : toca.id === "brote" ? .3 : .2, peso);
      return;
    }
    if (!meta || libre) { peso = Math.max(0, peso - dt * 3); nino.manos.D = peso > .02 && nino.manos.D ? { ...nino.manos.D, peso } : null; return; }
    // Catching the sprout for the first time. A hand only goes for what is ahead and within its reach: never behind the back.
    const cerca = nino.pos.distanceTo(meta.pos), d = nino.alCuerpo(aux.copy(meta.pos)), delante = d.z < -.12 && Math.abs(d.x) < .75 * -d.z + .12 && !nino.girando, alcanza = cerca < .78 && delante;
    peso += ((alcanza ? 1 : 0) - peso) * Math.min(1, dt * 3.2);
    if (cerca < .95 && delante) {
      // Eyes on it, a slow breath of air toward the hand: a child of seven can catch it.
      aux2.copy(nino.pos).add(aux.set(.10, .06, -.34).applyAxisAngle(Y, nino.rumbo)).sub(meta.pos);
      meta.vel.addScaledVector(aux2, dt * 1.6).multiplyScalar(Math.exp(-dt * 1.4));
      meta.spin.multiplyScalar(Math.exp(-dt * 1.2));
    }
    if (peso <= .02) { nino.manos.D = null; return; }
    nino.manos.D = persona.c.empunar("D", nino.alCuerpo(aux.copy(meta.pos)), dedos.set(-.45, .05, -.89).normalize(), pulgar.set(0, 1, .05), LATA, peso);
    // Open on the way; near the hollow of the hand the tin glides in, and only then the fingers close.
    const falta = nino.alMundo(persona.c.empunado("D", LATA, palma)).distanceTo(meta.pos);
    if (peso > .6 && falta < .17) {
      const h = Math.min(dt, .033);
      meta.vel.addScaledVector(aux.copy(palma).sub(meta.pos), 70 * h).addScaledVector(aux2.copy(meta.vel).sub(nino.vel), -Math.min(1, 13 * h));
      meta.giro.slerp(q.copy(nino.giro), Math.min(1, dt * 4));
    }
    if (falta > .045) nino.manos.D.cenido = undefined;
    if (peso > .8 && falta < .028) { carga = "brote"; viaje.brote = "mano"; meta = null; ocurre("atrapa"); golpe.v += .5; }
  }
  let estira = 0, charlando = 0, pesoI = 0, ultimaI: typeof nino.manos.I = null;
  const girandoRapido = () => nino.girando || nino.vel.length() > .75;
  /** Upper arm and forearm of somebody who carries something small or talks with a hand: taken from people, the elbow hangs beside the ribs. */
  const CAE = { D: V(.18, -.97, .10), I: V(-.22, -.96, .10) }, ANTE = { D: V(.10, .10, -.99), I: V(-.30, .42, -.86) }, sitioCasa = V(0, 0, 0);

  /** The hatch, the lever and the turn of the ship. */
  function maquinas(dt: number) {
    const usa = foco && mano.activo && mano.avance > 0 ? foco.id : null;
    if (usa === "escotilla") { vira = tiron(mano.avance); giroVolante = Math.max(giroVolante, vira.giro); }
    else if (empuja < 0 && metaAbre === 0) vira = tiron(0);
    volante.rotation.z = giroVolante;
    nino.balance += ((usa === "escotilla" ? vira.hombros : 0) - nino.balance) * Math.min(1, dt * 9);
    // The door only gives way once the other room is there.
    if (empuja >= 0 && vivienda) {
      empuja += dt;
      // Both hands on the wheel, she pushes with her whole body and lets go with a last shove, which sends her back a little.
      if (empuja > .95) { empuja = -1; nino.vel.z -= .16; hallar("escotilla"); }
    }
    if (vivienda) hoja.paso(dt, empuja >= 0);
    abre = hoja.x;
    // It swings up and rests under the ceiling of the other room, out of the way.
    puerta.rotation.x = -paso.hoja.giro * abre;
    paso.hoja.abre = abre;
    paso.cerrado = abre < .55;
    const tira = usa === "rumbo" ? mano.avance : metaRumbo;
    palanca.rotation.x += (-.62 * tira - palanca.rotation.x) * Math.min(1, dt * 6);
    rumboNave += (Math.max(metaRumbo, usa === "rumbo" ? mano.avance * .35 : 0) - rumboNave) * Math.min(1, dt * .9);
    universo.quaternion.slerpQuaternions(quieto, alFrente, rumboNave);
    if (usa === "canilla") {
      if (llenando < 0 && gotas.length < MAX_GOTAS) { gotas.push({ ...suelta(CANILLA.x, CANILLA.y, CANILLA.z, .006, 0, 0), vel: V(-.012, .02, .004), onda: { x: 0, v: 1 } }); llenando = gotas.length - 1; }
      const g = gotas[llenando];
      if (g) { g.radio = Math.min(.055, Math.cbrt(g.radio ** 3 + dt * 1.1e-4)); g.pos.copy(CANILLA).add(aux.set(-g.radio * .7, g.radio * .3, 0)); g.onda.v += dt * 4; }
    } else if (llenando >= 0) { const g = gotas[llenando]; if (g) g.vel.set(-.10, .05, .02); llenando = -1; }
  }

  function mover(dt: number) {
    ayuda = false;
    if (corriendo > 0) {
      // On the belt of the ceiling she runs upside down: straps hold her, and here that is as good a floor as any.
      corriendo -= dt;
      const k = Math.min(1, dt * 3.5);
      nino.corre += ((corriendo > .7 ? 1 : 0) - nino.corre) * Math.min(1, dt * 4);
      nino.vel.multiplyScalar(Math.exp(-dt * 6));
      if (corriendo > .7) { aux.copy(CINTA).sub(nino.pos); nino.pos.addScaledVector(aux, Math.min(k, .9 * dt / Math.max(.001, aux.length()))); nino.encara = 0; }
      cabeza += ((corriendo > .7 ? 1 : 0) - cabeza) * Math.min(1, dt * 3);
    } else { nino.corre *= Math.exp(-dt * 6); if (nino.corre < .01) nino.corre = 0; cabeza *= Math.exp(-dt * 3); if (cabeza < .004) cabeza = 0; }
    let { x, y } = vista.leer(quiere.x, quiere.y);
    if (corriendo > 0) x = y = 0;
    if (solo && meta) {
      // Flying alone: straight to the place, slower as it gets near.
      aux.copy(solo === "brote" ? brote.pos : MIRADOR).sub(nino.pos).setY(0);
      const falta = Math.max(0, aux.length() - (solo === "brote" ? .42 : 0));
      aux.normalize().multiplyScalar(Math.min(.75, falta * .9));
      x = aux.x; y = -aux.z;
    }
    const anda = Math.hypot(x, y) > .12, pecho = nino.pos;
    if (anda || tiempo > hastaMira) { metaMira = 0; hastaMira = Infinity; }
    quieta = anda ? 0 : quieta + dt;
    // Height: toward what she looks for; free, she keeps the middle of the room.
    let altura = meta ? meta.pos.y - .10 : 1.05;
    nino.prisa = nino.inclina = 0;
    if (empuja >= 0) {
      // Behind the wheel as it goes away.
      const w = volante.getWorldPosition(aux2.clone()), a = puesto(w, V(0, .735, -.275), false);
      aux.copy(a.p).sub(nino.pos);
      x = Math.max(-1, Math.min(1, aux.x * 3.2 - nino.vel.x * 2.6));
      y = Math.max(-1, Math.min(1, -aux.z * 3.2 + nino.vel.z * 2.6 + .5));
      altura = Math.min(1.25, a.p.y); nino.encara = Math.PI; nino.inclina = .22; nino.prisa = 1;
      ayuda = true;
    } else if (mano.activo && foco && corriendo <= 0) {
      // Asked to do something, she flies to where her hands reach it, turns to it and brakes there.
      const a = donde(foco);
      aux.copy(a.p).sub(nino.pos);
      x = Math.max(-1, Math.min(1, aux.x * 3.2 - nino.vel.x * 2.6));
      y = Math.max(-1, Math.min(1, -aux.z * 3.2 + nino.vel.z * 2.6));
      altura = a.p.y;
      nino.encara = a.rumbo; nino.inclina = a.inclina; nino.prisa = 1;
      ayuda = true;
    } else if (!anda && !corriendo && meta && quieta > .5 && pecho.distanceTo(meta.pos) < 1.3) {
      // The first time, stopped beside the sprout, she turns to it by herself and drifts until her hand reaches.
      aux.copy(meta.pos).sub(pecho).setY(0);
      const l = aux.length();
      if (l > .06) nino.encara = Math.atan2(-aux.x, -aux.z);
      aux.normalize().multiplyScalar(Math.max(-.3, Math.min(.42, (l - .42) * 1.1)));
      x = aux.x - nino.vel.x * .9;
      y = -aux.z + nino.vel.z * .9;
      ayuda = true;
    }
    if (metaMira > 0) { aux.copy(MIRADOR).sub(pecho); x = Math.max(-1, Math.min(1, aux.x * 1.6 - nino.vel.x * 1.5)); y = Math.max(-1, Math.min(1, -aux.z * 1.6 + nino.vel.z * 1.5)); altura = MIRADOR.y; nino.encara = 0; ayuda = true; }
    if (corriendo > 0) altura = nino.pos.y;
    nino.abraza += ((typeof carga === "number" ? 1 : 0) - nino.abraza) * Math.min(1, dt * 4);
    const atiende = metaMira > 0 ? aux2.set(6, -6, -78) : meta && pecho.distanceTo(meta.pos) < 1.7 ? meta.pos : foco && quieta > .2 ? foco.pos : null;
    nino.mira = atiende;
    if (frase) {
      frase.t += dt;
      const g = gestoEn(frase.texto, frase.t);
      Object.assign(persona.boca, { abre: g.abre, ancho: g.ancho, ceja: g.ceja });
      Object.assign(nino.charla, { asiente: g.asiente, ladea: g.ladea });
      habla = g.mano;
      late = g.asiente;
      if (frase.t > dureDe(frase.texto) + 1.4) { frase = null; habla = late = 0; }
      // With nothing else to do she says it to whoever is with her, not to the wall.
      else if (!anda && !mano.activo && empuja < 0 && !recoge() && metaMira === 0 && corriendo <= 0 && typeof carga !== "number" && quieta > .15) { nino.encara = vista.rumbo + Math.PI * .78; nino.mira = ojo; }
    }
    if (botas !== "no" && (metaMira > 0 || corriendo > 0 || empuja >= 0 || (mano.activo && foco && !dePie(foco)))) soltarBotas();
    if (botas === "pisa") {
      if (anda && !ayuda) nino.encara = null;
      const antes = aux.copy(nino.pos).clone();
      nino.pisar(dt, x * PASO, -y * PASO, apartarParada);
      // The sill of the hatch is high: whoever insists goes through it as everybody does, floating.
      const quiso = Math.abs(y) > .5 && Math.abs(nino.pos.z - VOLANTE.z) < 1.1 && abre > .8, va = Math.hypot(nino.pos.x - antes.x, nino.pos.z - antes.z) / Math.max(dt, 1e-3);
      topada = quiso && va < .12 ? topada + dt : 0;
      if (topada > .5) { soltarBotas(); trepa = 3; }
      return anda;
    }
    if (trepa > 0) {
      // Up to the middle of the opening first, and only then ahead.
      trepa -= dt;
      altura = EJE;
      nino.prisa = 1;
      x = Math.max(-1, Math.min(1, -nino.pos.x * 2.4 - nino.vel.x * 2.4));
      if (nino.pos.y < .96) { y = 0; nino.vel.z *= Math.exp(-dt * 6); } else if (Math.abs(nino.pos.z - VOLANTE.z) > 1.3) trepa = 0;
    }
    if (botas === "baja") {
      // They pull: she stands up on the way, and the soles come flat to the floor.
      bajando += dt;
      nino.planta = Math.min(1, nino.planta + dt / .55);
      x *= .25; y *= .25;
      const suelo = piso.alto(nino.pos.x, nino.pos.z), falta = nino.pos.y - .62 - suelo;
      nino.vel.x *= Math.exp(-dt * 2.2); nino.vel.z *= Math.exp(-dt * 2.2);
      nino.vel.y = Math.max(-1.1, nino.vel.y - dt * 2.4);
      altura = suelo + .62;
      if (falta < .05 && nino.planta > .8) { nino.posarse(suelo); botas = "pisa"; topada = 0; ocurre("bota"); return anda; }
      if (bajando > 3.5) botas = "no";                             // something is under her: she stays as she was
    } else nino.planta = Math.max(0, nino.planta - dt / .4);
    nino.avanzar(dt, x, y, altura, !ayuda);
    if (cabeza > 0) nino.giro.multiply(q.setFromAxisAngle(Z, Math.PI * mezcla(0, 1, cabeza)));
    return anda;
  }
  /** Walking speed with the boots on, in metres for each second. */
  const PASO = .72;
  /** What she reaches standing on the floor; for the rest she has to float: the edge of the console is in the way of her legs. */
  const dePie = (u: Uso) => !["escotilla", "cinta", "rumbo"].includes(u.id) && u.clave !== "mirar" && u.pos.y - piso.alto(nino.pos.x, nino.pos.z) < 1.0;
  function soltarBotas() {
    if (botas === "no") return;
    if (botas === "pisa") { nino.despegar(); ocurre("despega"); }
    botas = "no";
  }
  function asombrar(boca: number, luego: number) { asombro = tiempo + boca; gusto = tiempo + luego; }
  /** The mood of her face now: first what she does with her hands, then what has just happened, then what she says. */
  function animo(): Animo {
    if (corriendo > .7) return "risa";
    if (tiempo < asombro) return "sorprendida";
    if (metaAlarma) return mano.activo ? "concentrada" : "preocupada";
    if ((mano.activo && foco && corriendo <= 0) || empuja >= 0) return "concentrada";
    if (nino.girando) return "risa";
    if (tiempo < gusto) return "alegre";
    if (frase && frase.t < dureDe(frase.texto)) return frase.texto.startsWith("¿") ? "curiosa" : "alegre";
    if (libre && quieta > .6 && foco) return "curiosa";
    return "neutra";
  }
  let humor: Animo = "neutra", posada: Animo | null = null;
  let cabeza = 0, frase: { texto: string; t: number } | null = null, habla = 0, late = 0;

  /** The body meets a thing: both take their share. `sin` leaves out the parts that are holding it. */
  function cuerpoContra(s: Suelta, sin: (de: string) => boolean = () => false): number {
    let golpe = 0;
    for (const q of partes) {
      if (sin(q.de)) continue;
      const v = tropezar(s, q, MASA, nino.vel, toqueN);
      if (v <= .12) continue;
      golpe = Math.max(golpe, v);
      nino.golpear(aux.copy(toqueN).negate(), v * Math.min(1, (s.masa ?? s.radio ** 3) / MASA));
    }
    return golpe;
  }
  /** A bag already in its frame does not move: it is she who gives way. `quieta` is false for one that only a wall holds: it keeps its own speed. */
  function apartar(s: Suelta, quieta = true, sin: (de: string) => boolean = () => false) {
    const m = s.masa, v = s.vel.clone(), w = s.spin.clone();
    s.masa = 50;
    for (const q of partes) {
      if (sin(q.de)) continue;
      aux2.copy(s.pos);
      if (tropezar(s, q, MASA, nino.vel, toqueN) > .12) nino.golpear(aux.copy(toqueN).negate(), .3);
      aux2.sub(s.pos);
      s.pos.add(aux2);
      const l = aux2.length(); if (l > 1e-6) nino.pos.addScaledVector(aux2, cede(l) / l * (/^(tronco|cabeza|mochila)/.test(q.de) ? 1 : .4));
    }
    s.masa = m;
    if (quieta) { s.vel.set(0, 0, 0); s.spin.set(0, 0, 0); } else { s.vel.copy(v); s.spin.copy(w); }
  }
  const toqueN = new Vector3(), esMano = (de: string) => /^(mano|ante)/.test(de);

  function sueltas(dt: number) {
    sentir(dt);
    const alcanza = mano.activo && foco ? foco.id : "";
    for (const o of cosas) {
      const { s, id } = o, n = id.startsWith("agua") ? Number(id.slice(4)) : -1, bolsa = n >= 0 ? agua[n]! : null, enMano = carga === (n >= 0 ? n : id);
      const casa = id === "brote" && viaje.brote !== "mano" && viaje.brote !== "suelto" && viaje.brote !== "mochila" ? CASAS[viaje.brote] : null, marco = bolsa && bolsa.marco >= 0 ? MARCOS[bolsa.marco]! : null;
      if (id === "brote" && enMano) continue;
      if (casa || marco) {
        // Velcro: it glides the last hand's width and stays.
        const pos = marco ? marco.pos : aux.copy(casa!.base).add(aux2.set(0, AGARRE, 0).applyQuaternion(casa!.giro)).clone(), giro = marco ? marco.giro : casa!.giro;
        if (bolsa ? bolsa.entra === 1 : casaLista) { s.pos.copy(pos); s.giro.copy(giro); s.vel.set(0, 0, 0); s.spin.set(0, 0, 0); if (bolsa && s.pos.distanceTo(nino.pos) < 1.2) { apartar(s); s.pos.copy(pos); } continue; }
        sostener(s, pos, nadie, marco ? cercana(giro, s.giro) : giro, 0, dt, Infinity, null, 5.5);
        if (s.vel.length() > .8) s.vel.setLength(.8);
        // On its way to the frame it is as solid as once there: she gives way to it.
        if (bolsa && s.pos.distanceTo(nino.pos) < 1.4) { aux2.copy(s.pos); const donde = aux2.clone(); apartar(s, false); s.pos.copy(donde); }
        if (s.pos.distanceTo(pos) < .004 && s.vel.length() < .03 && s.spin.length() < .1) { if (bolsa) bolsa.entra = 1; else casaLista = true; }
        continue;
      }
      if (enMano && bolsa) {
        // The bag hangs from her arms like any mass: it starts late, goes on when she brakes, and pulls her.
        nino.alMundo(aux.copy(ABRAZO));
        if (nuevoAgarre) { nuevoAgarre = false; agarreP.copy(aux); agarreFirme = 0; }
        agarreV.copy(aux).sub(agarreP).divideScalar(Math.max(dt, 1e-3));
        if (agarreV.length() > 2.5) agarreV.setLength(2.5);
        agarreP.copy(aux);
        agarreFirme = Math.min(1, agarreFirme + dt * 1.6);
        sostener(s, aux, agarreV, giroMeta.copy(nino.giro).multiply(simetria), nino.gira, dt, MASA, nino.vel, 5 + 7 * agarreFirme, .07 + .25 * (1 - agarreFirme));
      } else {
        derivar(s, dt);
        // Air comes in along the floor and the ceiling: a bag that ends in a corner drifts back to where a child can reach it.
        if (bolsa) s.vel.y += dt * .12 * (Math.max(0, .55 - s.pos.y) - Math.max(0, s.pos.y - 1.70)) / .25;
        if (id === "brote" && viaje.brote === "mochila") {
          s.spin.multiplyScalar(Math.exp(-dt * 1.6));
          if (recoge()) {
            // She pulls the cord in and the sprout comes round her side to the hand.
            nino.alMundo(persona.c.empunado("D", LATA, palma));
            const atrasado = nino.alCuerpo(aux2.copy(s.pos)), falta = s.pos.distanceTo(palma);
            aux.copy(palma);
            if (atrasado.z > -.02 || atrasado.x < .10) nino.alMundo(aux.set(.36, .56, atrasado.x < .10 && atrasado.z < -.02 ? -.22 : -.06));      // round her side and below her face, never across it
            sostener(s, aux, nino.vel, nino.giro, nino.gira, dt, MASA, nino.vel, 5.5);
            if (peso > .85 && falta < .045) { carga = "brote"; viaje.brote = "mano"; ocurre("agarra"); continue; }
          } else {
            cordon = Math.max(.13, cordon - dt * .55);
            atar(s, NUDO, ancla(aux), nino.vel, cordon);
          }
        }
        // Fans draw the cabin air to the grille of the second room, and loose things go with it: that is where the crew looks for what it lost.
        if (id === "lapiz" || id === "bolso") { aux.set(s.pos.x, s.pos.y - EJE, 0); const r = aux.length(); if (r > 1e-3) s.vel.addScaledVector(aux, dt * .02 * Math.min(1, r / .3 + .3) / r); }
        const golpe = cuerpoContra(s, alcanza === id || id === "brote" ? esMano : undefined);
        if (golpe > .16 && id !== "brote") ocurre("toca");
        // While both hands are closing on it, it stops tumbling between them.
        // Whoever reaches for something slows down as it comes near: without it her hands went into the bag before they could close on it.
        if (alcanza === id && bolsa) {
          const hacia = aux.copy(s.pos).sub(nino.alMundo(aux2.set(0, ABRAZO.y, 0))), l = hacia.length(), junta = aux2.copy(nino.vel).sub(s.vel).dot(hacia.divideScalar(Math.max(l, 1e-3))), tope = Math.max(.04, (l - Math.abs(ABRAZO.z) - .06) * 1.6);
          if (junta > tope) { nino.vel.addScaledVector(hacia, -(junta - tope) * .8); s.vel.addScaledVector(hacia, (junta - tope) * .2); }
        }
        if (alcanza === id && pesoB > .3) { s.vel.lerp(nino.vel, Math.min(1, dt * 2.5 * pesoB)); s.spin.multiplyScalar(Math.exp(-dt * 3 * pesoB)); }
      }
      for (const b of cosas) {
        if (b === o || (b.id === "brote" && viaje.brote !== "suelto") || (b.id < id && !enMano)) continue;
        const fija = b.id.startsWith("agua") ? agua[Number(b.id.slice(4))]! : null, m = b.s.masa;
        if (fija && fija.marco >= 0 && fija.entra !== 1) continue;
        if (fija && fija.marco >= 0) { b.s.masa = 50; aux2.copy(b.s.pos); }
        chocar(s, b.s);
        if (fija && fija.marco >= 0) { b.s.masa = m; b.s.pos.copy(aux2); b.s.vel.set(0, 0, 0); b.s.spin.set(0, 0, 0); }
      }
    }
    // What is solid has the last word: squeezed between her and a wall, a bag gives way along the wall and never into it.
    for (const { s, g, id } of cosas) {
      const n = id.startsWith("agua") ? Number(id.slice(4)) : -1, quieto = n >= 0 ? agua[n]!.marco >= 0 : id === "brote" && viaje.brote !== "suelto" && viaje.brote !== "mochila", llevada = n >= 0 && carga === n;
      if (!quieto) {
        let t = 0;
        const antes = n >= 0 && !llevada ? s.pos.clone() : null;
        for (let k = 0; k < 3; k++) t = Math.max(t, solido.cuerpo(s, k ? 0 : llevada ? .1 : .45));
        if (t > .10 && id !== "brote") ocurre("toca");
        // Pressed between her and a wall, the bag has nowhere to go: the wall stops her through it. Without this it ended inside her chest.
        if (antes && antes.distanceToSquared(s.pos) > 1e-8) apartar(s, false, alcanza === id ? esMano : undefined);
        // What stops the bag stops her too: her arms are not longer than they are.
        if (llevada) { aux.copy(s.pos).sub(agarreP); const l = aux.length(); if (l > .075) { aux.multiplyScalar(Math.min(l - .075, CEDE_A * dt) / l); nino.pos.add(aux); agarreP.add(aux); aux.normalize(); const v = nino.vel.dot(aux); if (v < 0) nino.vel.addScaledVector(aux, -v); } }
      }
      g.position.copy(s.pos);
      g.quaternion.copy(s.giro);
    }
    if (carga === "brote") {
      nino.alMundo(persona.c.empunado("D", LATA, palma));
      brote.vel.copy(nino.vel);
      brote.pos.lerp(palma, golpe.x === 0 ? 1 : Math.max(Math.min(1, dt * 14), .5));
      brote.giro.slerp(q.copy(nino.giro), Math.min(1, dt * 6));
      gBrote.position.copy(palma);
      gBrote.quaternion.copy(brote.giro);
      casaLista = false;
    }
    hilo();
    gotas.forEach((g, i) => {
      if (i === llenando) { temblar(g, dt); return; }
      derivar(g, dt, .02);
      if (solido.bola(g.pos, g.vel, g.radio, .7) > .03) g.onda.v += 2;
      { const f = cuerpoContra(g); if (f > .03) { g.onda.v += 9 * f; ocurre("gota"); } }
      for (const o of cosas) if (o.id !== "lapiz") { const f = chocar(o.s, g); if (f > .03) g.onda.v += 5 * f; }
      solido.bola(g.pos, g.vel, g.radio, 0);
      temblar(g, dt);
    });
    if (llenando < 0 && juntar(gotas)) ocurre("junta");
    mGotas.forEach((m, i) => {
      const g = gotas[i];
      m.visible = Boolean(g);
      if (!g) return;
      const e = Math.max(-.35, Math.min(.35, reducir ? 0 : g.onda.x));
      m.position.copy(g.pos);
      m.scale.set(g.radio * (1 - e * .5), g.radio * (1 + e), g.radio * (1 - e * .5));
    });
  }

  let casaLista = true, agarreFirme = 0;
  /** A frame takes the bag by any of its faces. */
  const cercana = (g: Quaternion, de: Quaternion) => { let m = -1, k = g; for (const x of SIMETRIAS) { const c = g.clone().multiply(x), d = Math.abs(c.dot(de)); if (d > m) { m = d; k = c; } } return k; };

  // The cord: short pieces along a curve that is loose while the sprout is near and straight when it pulls.
  const TROZOS = 10, cuerda = new InstancedMesh(guardar(new CylinderGeometry(.0042, .0042, 1, 6)), guardar(new MeshBasicMaterial({ color: "#f0a640", toneMapped: false })), TROZOS), matriz = new Matrix4();
  cuerda.frustumCulled = false;
  cuerda.visible = false;
  escena.add(cuerda);
  function hilo() {
    cuerda.visible = viaje.brote === "mochila";
    if (!cuerda.visible) return;
    const a = ancla(new Vector3()), b = NUDO.clone().applyQuaternion(brote.giro).add(brote.pos), flojo = Math.max(0, Math.max(cordon, .13) - a.distanceTo(b)), medio = a.clone().add(b).multiplyScalar(.5).add(V(.5, -.8, .3).applyQuaternion(nino.giro).multiplyScalar(flojo * .9));
    const en = (t: number, v: Vector3) => v.copy(a).multiplyScalar((1 - t) ** 2).addScaledVector(medio, 2 * t * (1 - t)).addScaledVector(b, t * t), u = new Vector3(), w = new Vector3();
    for (let i = 0; i < TROZOS; i++) {
      en(i / TROZOS, u); en((i + 1) / TROZOS, w);
      const l = Math.max(1e-4, u.distanceTo(w));
      q.setFromUnitVectors(Y, aux.copy(w).sub(u).divideScalar(l));
      cuerda.setMatrixAt(i, matriz.compose(u.add(w).multiplyScalar(.5), q, aux.set(1, l * 1.08, 1)));
    }
    cuerda.instanceMatrix.needsUpdate = true;
  }

  /** How far the camera can go back before a loose bag gets in between, from 0 to 1. The bag stays where it is: it is the camera that passes in front of it. */
  function sinBolsas(a: Vector3, b: Vector3, t: number): number {
    const dir = b.clone().sub(a), largo = dir.length();
    dir.divideScalar(largo);
    for (const { s, id } of cosas) {
      if (id === "brote" || id === "lapiz" || id === `agua${carga}`) continue;
      const c = aux2.copy(s.pos).sub(a), l = c.dot(dir), lejos = c.addScaledVector(dir, -l).length(), radio = .40;
      if (l < .30 || lejos > radio) continue;
      const corta = (l - Math.sqrt(radio * radio - lejos * lejos)) / largo;
      if (corta < t) t = Math.max(corta, .98 / largo);
    }
    return t;
  }
  /** Only what would fill the picture, nearer than the camera can go, is left out of it. */
  function velar(dt: number) {
    aux.copy(nino.pos).setY(nino.pos.y + .15).sub(ojo);
    const largo = Math.max(.2, aux.length()), dir = aux.divideScalar(largo).clone();
    for (const { s, g, id } of cosas) {
      const m = (g.children[0] as Mesh).material as MeshBasicMaterial;
      if (m === mPieza || id === "brote") continue;
      const l = aux2.copy(s.pos).sub(ojo).dot(dir), tapa = id !== `agua${carga}` && l > -.25 && l < Math.min(.75, largo - .45) && aux2.addScaledVector(dir, -l).length() < .34;
      m.opacity += ((tapa ? 0 : 1) - m.opacity) * Math.min(1, dt * 14);
      if (m.opacity > .985) m.opacity = 1;
      m.depthWrite = m.opacity === 1;
      g.visible = m.opacity > .03;
    }
  }
  let rodea = 0, adelanta = .62, fija: { ojo: Vector3; hacia: Vector3; angulo: number } | null = null;
  const orbita = new Orbita((a, b, r) => solido.camino(a, b, r), (p) => solido.distancia(p)), pecho = new Vector3(), sitio = new Vector3();
  const detras = (r: number): number => orbita.hay(pecho, r, 1.95);
  function filmar(dt: number, anda: boolean) {
    mirando += (metaMira - mirando) * Math.min(1, dt * (metaMira ? 1.4 : 2.6));
    const m = mirando < .002 ? 0 : mirando;
    // The middle of the turn is between her chest and her head, wherever she carries it: flying, it goes almost half a metre ahead of her body.
    adelanta += ((nino.girando ? 0 : .62) - adelanta) * Math.min(1, dt * 3);
    pecho.copy(nino.pos).setY(nino.pos.y + .20).lerp(nino.alMundo(aux.copy(persona.c.e.P("cabeza"))), adelanta);
    // Walking, her feet are what there is to see.
    parada += ((botas === "no" ? 0 : 1) - parada) * Math.min(1, dt * 2.6);
    pecho.y -= .27 * parada * (mano.activo ? .4 : 1);
    if (corte) orbita.cortar();
    if (metaMira) vista.volver(dt); else vista.seguir(dt, nino.rumbo, anda, true, detras);
    // While she works with both hands the camera goes to one side: what matters is what they do.
    rodea += (((mano.activo && foco?.id === "escotilla") || empuja >= 0 ? .78 : 0) - rodea) * Math.min(1, dt * 2.2);
    atras.set(Math.sin(vista.rumbo + rodea), 0, Math.cos(vista.rumbo + rodea));
    lado.set(atras.z, 0, -atras.x);
    const largo = camara.aspect < 1 ? 2.35 : 2.05, cerca = orbita.paso(dt, pecho, vista.rumbo + rodea, vista.velocidad, largo, sitio, (a, b) => sinBolsas(a, b, 1));
    const sale = m * m * (3 - 2 * m);
    ojo.copy(sitio).addScaledVector(lado, .10 * (1 - cerca)).lerp(aux.set(camara.aspect < 1 ? -.02 : .34, 1.28, camara.aspect < 1 ? 2.9 : 2.25), sale);
    if (m < .02) solido.bola(ojo, aux2.set(0, 0, 0), .10, 0);
    // It looks past her, over the shoulder; the nearer it has to come, the more it looks at her.
    aux.copy(pecho).setY(pecho.y - .14).addScaledVector(atras, -1.6 * (1 - cerca)).addScaledVector(lado, .06).lerp(aux2.set(camara.aspect < 1 ? .10 : .34, hastaMira < Infinity ? .98 : .52, -4.2), sale).sub(ojo).normalize();
    mira.lerp(aux, corte || reducir ? 1 : 1 - Math.exp(-dt * 10)).normalize();
    corte = false;
    // The knob of the lever never fills the picture: over it, the camera goes up.
    ojo.y += sube(.60, .28, Math.hypot(ojo.x - PALANCA.x, ojo.z - PALANCA.z)) * Math.max(0, 1.02 - ojo.y);
    camara.position.copy(ojo);
    camara.fov = ancho * (1 - m * .06);
    camara.updateProjectionMatrix();
    camara.up.set(reducir ? 0 : Math.sin(tiempo * .23) * .022, 1, 0);
    camara.lookAt(aux2.copy(ojo).add(mira));
    if (fija) { nino.alMundo(camara.position.copy(fija.ojo)); camara.fov = fija.angulo; camara.up.copy(Y).applyQuaternion(nino.giro); camara.updateProjectionMatrix(); camara.lookAt(nino.alMundo(aux2.copy(fija.hacia))); }
  }

  function pintar(dt: number) {
    cuadro = Math.min(.05, Math.max(dt, 1e-3));
    tiempo += dt;
    if (libre) {
      const hay = metaMira > 0 ? [] : disponibles(), sigue = mano.activo ? hay.find((u) => u.id === foco?.id) : undefined;
      // Once she has set out for something, that is what she is doing. Standing still she may be facing whoever plays: ahead is always what the player sees.
      const hacia = quieta > .1 ? vista.rumbo : nino.rumbo;
      foco = sigue ?? elegir(hay, nino.pos, aux.set(-Math.sin(hacia), 0, -Math.cos(hacia)).clone(), foco?.id ?? null, pedido);
      const hecho = mano.paso(dt, foco, apretada || pulso, llega(foco), Math.hypot(quiere.x, quiere.y) > .12);
      pulso = false;
      if (hecho) { hacer(hecho); foco = null; }
      if (metaMira === 0 && nino.pos.z < 1.3 && Math.abs(vuelta(vista.rumbo, 0)) < .8 && quieta > .5 && !mano.activo) hallar("ventana");
    }
    maquinas(dt);
    manos(dt);
    const anda = mover(dt);
    const siente = posada ?? animo();
    if (siente !== humor) persona.animar(humor = siente);
    persona.aplicar(dt);
    nino.colocar(persona.raiz);
    persona.c.pies.forEach((p, i) => {
      const h = halos[i]!, u = h.material.uniforms.uK!;
      u.value += ((botas === "pisa" && !p.vuela ? 1 : botas === "baja" ? .35 : 0) - u.value) * Math.min(1, dt * 14);
      h.visible = u.value > .01;
      if (botas === "pisa" && !p.vuela) h.position.copy(p.ancla).setY(p.ancla.y + .006);
      else if (botas === "baja") h.position.set(nino.pos.x + (i ? .06 : -.06), piso.alto(nino.pos.x, nino.pos.z) + .006, nino.pos.z);
      h.rotation.y = nino.rumbo;
    });
    sueltas(dt);
    cielo.girar(tiempo);
    marte.scale.setScalar(3.4 * (1 + (reducir ? 0 : Math.sin(tiempo * 1.7) * .08)));
    // Alarm: the ship goes amber and breathes; it never flashes.
    alarma += (metaAlarma - alarma) * Math.min(1, dt * 1.6);
    const late = alarma * (reducir ? .8 : .72 + .28 * Math.sin(tiempo * 2.1));
    luz.uTinte.value.copy(tinteBase).lerp(AMBAR, late * .8);
    luz.uLuz.value = CLIMAS.nave.luz + late * .30;
    p.sol.value.copy(soles.sol).lerp(new Color(1.5, .62, .30), late * .7);
    p.cielo.value.copy(soles.cielo).lerp(new Color(.60, .28, .26), late * .6);
    filmar(dt, anda);
    velar(dt);
    if (ritmo.paso(dt)) encuadrar();
    if (ritmo.nivel === 0) { camara.layers.enableAll(); renderer.render(escena, camara); } else tinta.pintar(renderer, escena, camara);
  }
  const enPantalla = (v: Vector3) => { aux2.copy(v).project(camara); return aux2.z > 1 ? null : { x: (aux2.x + 1) / 2, y: (1 - aux2.y) / 2 }; };

  // The first picture is drawn before anybody sees it, so nothing stumbles when it appears.
  await tinta.preparar(renderer, escena, camara);
  pintar(1 / 60);
  pintar(1 / 60);

  return {
    pintar,
    /** `x` to the right and `y` ahead, from -1 to 1. */
    volar(x: number, y: number) { quiere = { x, y }; solo = null; },
    /** Flies there by itself. */
    ir(id: "brote" | "ventana") { solo = id; },
    voltear() { if (botas !== "no") soltarBotas(); else if (!metaMira && corriendo <= 0 && typeof carga !== "number") nino.voltear(); },
    /** From now on the hand looks for the sprout. True once it holds it. */
    buscar(): boolean { if (carga === "brote") return true; meta ??= brote; return false; },
    /** The ship is hers. */
    explorar() { libre = true; meta = null; if (carga === null && viaje.brote === "mano") carga = "brote"; },
    /** The key (or the finger) of doing is down or up. With nothing at hand, the bag she carries is let go. */
    usar(si: boolean) {
      // The touch that lets go does nothing else: or the same one would take the bag again.
      if (si && !apretada && libre && !foco && typeof carga === "number") { soltarCarga(); return; }
      if (si && !apretada) pulso = true;
      apretada = si;
    },
    asomar() { metaMira = 1; },
    /** Puts the magnetic boots to work, or lets go. */
    botas() {
      if (botas !== "no") soltarBotas();
      else if (libre && corriendo <= 0 && empuja < 0 && !mano.activo && !nino.girando) { metaMira = 0; hastaMira = Infinity; botas = "baja"; bajando = 0; nino.encara = null; }
    },
    get conBotas() { return botas !== "no"; },
    /** She says it: her lips follow the text. */
    decir(texto: string) { frase = { texto, t: 0 }; },
    alarma(si: boolean) { metaAlarma = si ? 1 : 0; },
    get enRefugio() { return Math.abs(nino.pos.z - 13.35) < .72; },
    /** A touch on the picture (0 to 1): pushes what is there, or makes the child turn over. */
    tocar(x: number, y: number): boolean {
      const cerca = (v: Vector3, radio: number) => { aux2.copy(v).project(camara); return aux2.z < 1 && Math.hypot(((aux2.x + 1) / 2 - x) * camara.aspect, (1 - aux2.y) / 2 - y) < radio; };
      const g = gotas.find((o) => cerca(o.pos, .05));
      if (g) { g.vel.add(v3(.35)); g.onda.v += 7; ocurre("gota"); return true; }
      if (cerca(aux.copy(nino.pos), .16)) { if (!metaMira && corriendo <= 0) nino.voltear(); return true; }
      return false;
    },
    enPantalla(id: MarcaNave) { return enPantalla(id === "brote" ? brote.pos : id === "marte" ? marte.getWorldPosition(aux) : aux.set(0, 1.12, -1.7)); },
    /** The place the line of what to do speaks of; null once she is beside it, for then the key says it. */
    senal(en: LugarNave): Senal | null {
      pide = en;
      /** The nearest; `hasta`: the one that makes the shortest way to there. */
      const cerca = (l: readonly Vector3[], hasta?: Vector3) => { let m: Vector3 | null = null, n = Infinity; for (const v of l) { const d = v.distanceTo(nino.pos) + (hasta ? v.distanceTo(hasta) : 0); if (d < n) { n = d; m = v; } } return m; };
      const v = en === "bolsa" ? cerca(agua.filter((a, i) => a.marco < 0 && carga !== i).map((a) => a.s.pos), REFUGIO) : en === "marco" ? cerca(MARCOS.filter((_, k) => !viaje.bolsas[k]).map((m) => m.pos)) : en === "refugio" ? REFUGIO
        : en === "ventana" ? aux.set(0, EJE, -1.0) : en === "huerta" ? CASAS.huerta.base : en === "algo" ? cerca(disponibles().filter((u) => (HALLAZGOS as readonly string[]).includes(u.id) && !viaje.hallazgos.includes(u.id as Hallazgo)).map((u) => u.pos)) : FIJOS[en].pos;
      return !v || metaMira > 0 || (foco && (pedido(foco.id) || en === "algo" && v === foco.pos)) || (en === "ventana" && v.distanceTo(nino.pos) < 1.9) || (en === "refugio" && Math.abs(nino.pos.z - 13.35) < .72) ? null : senalar(v, camara);
    },
    /** What is at hand, and the glints of what can still be found nearby. */
    alcance(): { foco: { id: string; clave: string; avance: number; activo: boolean; x: number; y: number } | null; brillos: { id: string; x: number; y: number }[]; suelta: boolean; ella: number } {
      const f = foco && enPantalla(foco.pos), brillos: { id: string; x: number; y: number }[] = [];
      if (libre && metaMira === 0) for (const u of disponibles()) {
        const d = u.pos.distanceTo(nino.pos);
        if (u.id === foco?.id || d > 4.2 || solido.camino(aux.copy(camara.position), u.pos.clone(), .02) * camara.position.distanceTo(u.pos) < camara.position.distanceTo(u.pos) - .45) continue;
        const e = enPantalla(u.pos);
        if (e && e.x > .02 && e.x < .98 && e.y > .02 && e.y < .98) brillos.push({ id: u.id, ...e });
      }
      return { foco: foco && f ? { id: foco.id, clave: foco.clave, avance: mano.avance, activo: mano.activo, ...f } : null, brillos, suelta: libre && !foco && typeof carga === "number", ella: enPantalla(aux.copy(nino.pos))?.x ?? .5 };
    },
    /** For the drawing of the notebook: where she is and which way she looks. */
    lugar: () => ({ x: nino.pos.x, z: nino.pos.z, rumbo: nino.rumbo }),
    get cargando(): "brote" | "bolsa" | null { return typeof carga === "number" ? "bolsa" : carga; },
    listaVivienda: llegaVivienda,
    /** Puts her somewhere, for tests and pictures. */
    poner(x: number, y: number, z: number, rumbo = 0) { botas = "no"; trepa = 0; nino.pisando = false; nino.planta = 0; nino.pos.set(x, y, z); nino.vel.set(0, 0, 0); nino.rumbo = rumbo; nino.encara = null; vista.poner(rumbo); corte = true; conocidas = false; nuevoAgarre = true; },
    /** For pictures: holds the camera at a place told in the frame of her body; null lets it go. */
    retratar(ojo: readonly number[] | null, hacia: readonly number[] = [0, .6, 0], angulo = 30) { fija = ojo ? { ojo: V(ojo[0]!, ojo[1]!, ojo[2]!), hacia: V(hacia[0]!, hacia[1]!, hacia[2]!), angulo } : null; },
    /** For tests: her face, by name. */
    animar(a: Animo | null) { posada = a; },
    medidas: () => ({ humor, botas, planta: persona.c.pies.map((p) => ({ vuela: p.vuela, x: +p.ancla.x.toFixed(3), y: +p.ancla.y.toFixed(3), z: +p.ancla.z.toFixed(3) })), piso: +piso.alto(nino.pos.x, nino.pos.z).toFixed(3), triangulos: renderer.info.render.triangles, rumbo: nino.rumbo, vista: vista.rumbo, cara: persona.c.mira.toArray(), z: nino.pos.z, x: nino.pos.x, y: nino.pos.y, vel: nino.vel.length(), tomado: carga === "brote", gotas: gotas.length, nivel: ritmo.nivel, forzadas, haciendo: foco ? { id: foco.id, palma: nino.alMundo(persona.c.palma(zurda(foco) ? "I" : "D")).distanceTo(foco.id === "rumbo" ? palanca.localToWorld(V(0, .16, 0)) : foco.pos), activo: mano.activo, va: mano.va, avance: mano.avance, peso, pesoB, manos: (["I", "D"] as const).map((l) => nino.alMundo(persona.c.palma(l)).distanceTo(nudos[l])) } : null, aire: solido.distancia(nino.pos), camara: solido.distancia(camara.position), cabeza: nino.alMundo(aux.copy(persona.c.e.P("cabeza")).add(aux2.set(0, .08, 0))).distanceTo(camara.position),
      /** For tests: how far two loose things get into each other. */
      encimadas: cosas.flatMap((o, i) => cosas.slice(i + 1).flatMap((k) => { if (o.s.pos.distanceTo(k.s.pos) > 1 || [o, k].some((x) => x.id === "brote" && viaje.brote !== "suelto")) return []; let m = 0; for (const u of o.s.puntos!) for (const w of k.s.puntos!) m = Math.max(m, (o.s.grosor ?? 0) + (k.s.grosor ?? 0) - u.clone().applyQuaternion(o.s.giro).add(o.s.pos).distanceTo(w.clone().applyQuaternion(k.s.giro).add(k.s.pos))); return m > .005 ? [[o.id, k.id, +m.toFixed(3)] as const] : []; })),
      hundidas: cosas.filter((o) => !(o.id === "brote" && viaje.brote !== "suelto") && !(o.id.startsWith("agua") && agua[Number(o.id.slice(4))]!.marco >= 0)).map((o) => Math.max(...o.s.puntos!.map((c) => (o.s.grosor ?? 0) - solido.distancia(aux.copy(c).applyQuaternion(o.s.giro).add(o.s.pos))))) }),
    /** For tests: how deep the drawn body gets into each thing (its real box), how far each palm is from the bag it carries, and the boxes themselves. */
    cruces() {
      const v = new Vector3(), inv = new Quaternion(), cajas = cosas.map(({ s, g, id }) => { const m = g.children[0] as Mesh; m.geometry.computeBoundingBox(); g.updateMatrixWorld(true); const b = m.geometry.boundingBox!.clone().applyMatrix4(m.matrix); return { id, s, b, hondo: 0, donde: "" }; });
      const pared = { hondo: 0, donde: "" };
      escena.updateMatrixWorld(true);
      for (const malla of persona.mallas) {
        malla.skeleton.update();
        const n = malla.geometry.getAttribute("position").count;
        for (let i = 0; i < n; i += 3) {
          malla.getVertexPosition(i, v).applyMatrix4(malla.matrixWorld);
          if (i % 5 === 0) { const f = -solido.distancia(v); if (f > pared.hondo) { pared.hondo = +f.toFixed(3); pared.donde = malla.name; } }
          for (const c of cajas) {
            const l = aux.copy(v).sub(c.s.pos);
            if (l.lengthSq() > .16) continue;
            l.applyQuaternion(inv.copy(c.s.giro).invert());
            // The sprout is a tin with two leaves, not a box: its tin is what is measured.
            const d = c.id === "brote" ? Math.min(LATA - Math.hypot(l.x, l.z), l.y + AGARRE, .046 - l.y) : c.id.startsWith("agua") ? Math.min(MEDIA.x - Math.abs(l.x), MEDIA.y - Math.abs(l.y), .10 - Math.abs(l.z)) : Math.min(l.x - c.b.min.x, c.b.max.x - l.x, l.y - c.b.min.y, c.b.max.y - l.y, l.z - c.b.min.z, c.b.max.z - l.z);
            if (d > c.hondo) { c.hondo = d; c.donde = malla.name; }
          }
        }
      }
      const c = typeof carga === "number" ? cajas.find((k) => k.id === `agua${carga}`)! : null;
      const palmas = c && (["I", "D"] as const).map((l) => { const w = nino.alMundo(persona.c.palma(l)).sub(c.s.pos).applyQuaternion(inv.copy(c.s.giro).invert()); return +Math.max(c.b.min.x - w.x, w.x - c.b.max.x, c.b.min.y - w.y, w.y - c.b.max.y, c.b.min.z - w.z, w.z - c.b.max.z).toFixed(3); });
      return { carga, palmas, pared, cosas: cajas.map((k) => ({ id: k.id, hondo: +k.hondo.toFixed(3), donde: k.donde, vel: +k.s.vel.length().toFixed(2), pos: k.s.pos.toArray().map((x) => +x.toFixed(2)) })), cajas: cajas.map((k) => [k.id, ...k.b.min.toArray(), ...k.b.max.toArray()].map((x) => typeof x === "number" ? +x.toFixed(3) : x)), brazo: persona.c.e.largo("brazoD", "anteD") + persona.c.e.largo("anteD", "manoD"), hombro: persona.c.e.R("brazoD").toArray() };
    },
    dispose() {
      cerrada = true;
      observador.disconnect();
      for (const x of propios) x.dispose();
      persona.dispose();
      soltarSitios();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
export type EscenaNave = Awaited<ReturnType<typeof crearNave>>;
