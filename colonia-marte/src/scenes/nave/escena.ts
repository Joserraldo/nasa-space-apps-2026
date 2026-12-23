/**
 * The ship on its way to Mars: two rooms joined by a round hatch, open to whoever wants to look around. Nothing here weighs.
 * Light and materials are baked in Blender (docs/capturas/puente-v1 and vivienda-v1 in the visual repo). What can be touched, and what it does, is here;
 * what it means for the trip is in viaje.ts.
 */
import { AdditiveBlending, BackSide, BoxGeometry, Color, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, NoToneMapping, PerspectiveCamera, Quaternion, Scene, ShaderMaterial, Sprite, SpriteMaterial, Vector3, WebGLRenderer } from "three";
import { resorte, type Resorte } from "../llegada/fisica";
import { alLugar, CLIMAS, crearUniformes, ponerClima, Ritmo, Tinta } from "../llegada/ilustracion";
import { cargarSitio, grano, lienzoRadial, soltarSitios, type Recursos } from "../llegada/recursos";
import { mezcla } from "../llegada/recorrido";
import { crearSuperficie } from "../llegada/superficie";
import { Flotador } from "../personas/flotar";
import { cargarPersona } from "../personas/persona";
import { encima, Seguidora, vuelta } from "../personas/seguir";
import { juntar, temblar } from "./cosas";
import { cajaDe, cargarVolumen, chocar, derivar, empujar, Solido, type Gota, type Suelta } from "./solido";
import { crearCielo } from "./tierra";
import { elegir, Mano, type Uso } from "./usos";
import { abrio, type Hallazgo, type LugarBrote, type Viaje } from "./viaje";

let volumen: ReturnType<typeof cargarVolumen> | null = null;
const pedirVolumen = () => (volumen ??= cargarVolumen().catch((e) => { volumen = null; throw e; }));
export const cargarNave = () => Promise.all([cargarSitio("nave"), pedirVolumen()]);
export type SucesoNave = "toca" | "vuelta" | "atrapa" | "gota" | "junta" | "agarra" | "suelta" | "pone" | "gira" | "abre" | "rumbo" | "corre" | "mensaje";
export type MarcaNave = "brote" | "ventana" | "marte";

const V = (x: number, y: number, z: number) => new Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), EJE = 1.12;
/** Where the child stops to look out, and the red dot ahead. */
const MIRADOR = V(-.30, 1.02, .78), MARTE = V(-13.5, 9.5, -70);
/** Places of the model, in metres: x to the right, y up, z toward the stern (volumen.py uses the same). */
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
/** Water bags that float around before anybody needs them. */
const BOLSAS = [[.30, .62, 5.2], [-.42, 1.66, 3.1], [.38, 1.60, 8.3], [-.30, .55, 9.9], [.34, 1.70, 11.9], [-.45, .95, 12.2]] as const;
/** From the base of the tin to where the palm holds it. */
const AGARRE = .055;

export async function crearNave(contenedor: HTMLElement, reducir: boolean, viaje: Viaje, ocurre: (s: SucesoNave) => void = () => {}, hallar: (h: Hallazgo) => void = () => {}) {
  const [[nave, dato], persona] = await Promise.all([cargarNave(), cargarPersona("exploradora")]);
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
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
  const paso = { z: PUERTA.z, radio: .72, cerrado: !abrio(viaje) }, solido = new Solido(dato, paso);
  const puerta = new Group(), volante = new Group();
  puerta.position.copy(GOZNE);
  for (const [g, nombre, eje] of [[puerta, "Puerta", GOZNE], [volante, "Volante", VOLANTE]] as const) { const { m, lugar } = parte(nave, nombre, mPieza); m.position.copy(lugar).sub(eje); g.add(m); }
  volante.position.copy(VOLANTE).sub(GOZNE);
  puerta.add(volante);
  escena.add(puerta);
  let abre = paso.cerrado ? 0 : 1, metaAbre = abre, giroVolante = 0, vivienda = false;
  // The second room comes while the first one is being looked at.
  const llegaVivienda = cargarSitio("vivienda").then((r) => {
    if (cerrada) return;
    const s = parte(r, "Sala", superficie(lam(r, "sala"), false));
    s.m.position.copy(s.lugar);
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
    const g = new Group(), { m } = parte(nave, nombre, mPieza);
    g.add(m);
    escena.add(g);
    cosas.push({ s, g, id });
    return g;
  };
  poner("lapiz", "Lapiz", suelta(.42, 1.42, 2.1, .09, .07, 1.6, { puntos: [V(-.045, -.040, -.012), V(0, 0, 0), V(.045, .040, .012)], grosor: .014, masa: .0002 }));
  alLugar(poner("bolso", "Bolsa", suelta(-.30, .95, 2.4, .27, .04, .35, { puntos: cajaDe(.20, .116, .176, .075), grosor: .075, masa: .010 })));
  // The sprout: a tin, and leaves that stand above it.
  const brote: Suelta = suelta(.34, 1.26, 1.75, .20, .05, .5, { puntos: [V(0, -.012, 0), V(0, .055, 0), V(0, .15, 0), V(-.07, .20, 0), V(.07, .20, 0)], grosor: .048, masa: .0016 }), gBrote = poner("brote", "Brote", brote);
  const mBrote = gBrote.children[0] as Mesh;
  mBrote.geometry.computeBoundingBox();
  // The model is stored about its middle; the palm goes round the tin, a little above its base.
  mBrote.position.y = -AGARRE - mBrote.geometry.boundingBox!.min.y * mBrote.scale.y;
  brote.vel.set(-.018, .012, .010);
  const FORMA_AGUA = cajaDe(.22, .12, .17, .08);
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
  const CUERPO = [[V(0, 1.03, 0), .17], [V(0, .73, 0), .165], [V(0, .52, 0), .14]] as const;
  const nino: Flotador = new Flotador(persona.c, (f) => {
    toque.golpe = 0;
    for (const [p, r] of CUERPO) {
      const c = f.alMundo(aux.copy(p)), falta = r - solido.distancia(c);
      if (falta <= 0) continue;
      const n = solido.normal(c, aux2), v = -f.vel.dot(n);
      f.pos.addScaledVector(n, Math.min(falta, .2));
      if (v > 0) { f.vel.addScaledVector(n, 1.28 * v); if (v > toque.golpe) { toque.golpe = v; toque.n.copy(n); } }
    }
    for (const pie of ["punta" + "I", "puntaD", "pieI", "pieD"]) {
      const c = f.alMundo(aux.copy(persona.c.e.P(pie))), falta = .075 - solido.distancia(c);
      if (falta > 0) f.pos.addScaledVector(solido.normal(c, aux2), Math.min(.02, falta * .35));
    }
    return toque.golpe > 0 ? toque : null;
  });
  nino.pos.set(-.30, .98, 4.3);
  nino.vel.set(.02, .01, -.10);
  nino.ocurre = ocurre;
  escena.add(persona.raiz);
  const p = persona.luz;
  p.uSol.value.set(-.35, .80, .45).normalize();
  p.uTras.value.set(.35, .10, -.90).normalize();
  p.sol.value.setRGB(1.35, 1.02, .78);
  p.cielo.value.setRGB(.58, .47, .52);
  p.suelo.value.setRGB(.40, .33, .40);
  p.contra.value.setRGB(.46, .70, 1.10);

  let ancho = 50, tiempo = 0, alarma = 0, metaAlarma = 0, mirando = 0, metaMira = 0, hastaMira = Infinity, peso = 0, quiere = { x: 0, y: 0 }, solo: MarcaNave | null = null, quieta = 0, corte = true;
  let libre = false, meta: Suelta | null = null, corriendo = 0, llenando = -1, ayuda = false;
  /** What the hands hold: nothing, the sprout, or one of the bags of water. */
  let carga: "brote" | number | null = viaje.brote === "mano" && viaje.hallazgos.length ? "brote" : null;
  const vista = new Seguidora(), atras = new Vector3(), lado = new Vector3(), mano = new Mano();
  let foco: Uso | null = null, apretada = false;
  const ojo = new Vector3(), ojoMeta = new Vector3(), mira = new Vector3(0, 0, -1);
  const golpe: Resorte = { x: 0, v: 0 }, tinteBase = luz.uTinte.value.clone(), soles = { sol: p.sol.value.clone(), cielo: p.cielo.value.clone() }, AMBAR = V(1.55, .72, .62);
  /** Radius of the tin, so that the palm goes round it and not through it. */
  const LATA = .046;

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
    rumbo: uso("rumbo", "rumbo", PALANCA.clone().add(V(0, .16, 0)), 1.7, 2.6), escotilla: uso("escotilla", "escotilla", VOLANTE, 1.0, 2.4),
    dibujos: uso("dibujos", "mirar", V(-1.2, 1.12, 1.67), 1.0, .5), camas: uso("camas", "mirar", V(-1.0, 1.12, 9.0), 1.0, .5), rejilla: uso("rejilla", "buscar", V(1.12, 1.12, 12.1), .95, .8),
    canilla: uso("canilla", "canilla", CANILLA, .95, 1.1), cinta: uso("cinta", "cinta", V(0, 2.05, 10.9), 1.15, .5), huerta: uso("huerta", "mirar", V(1.05, .95, 9.05), 1.0, .5), mensaje: uso("mensaje", "mensaje", V(.60, .66, -.42), 1.7, 1.6),
  };
  function disponibles(): Uso[] {
    const l: Uso[] = [], ve = (h: Hallazgo) => viaje.hallazgos.includes(h);
    if (corriendo > 0) return l;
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
  function soltarCarga(empuje = .16) {
    if (carga === null) return;
    const s = carga === "brote" ? brote : agua[carga]!.s;
    s.vel.copy(nino.vel).add(aux.set(0, 0, -empuje).applyAxisAngle(Y, nino.rumbo));
    s.spin.copy(v3(.4));
    if (carga === "brote") viaje.brote = "suelto";
    carga = null;
    recuperar();
    ocurre("suelta");
  }
  /** Hands free again: the sprout comes back from the pack. */
  function recuperar() { if (viaje.brote === "mochila") { viaje.brote = "mano"; carga = "brote"; peso = .1; } }
  function hacer(u: Uso) {
    const { id } = u;
    if (id === "rumbo") { metaRumbo = 1; metaMira = 1; hastaMira = tiempo + 6.5; ocurre("rumbo"); hallar("rumbo"); }
    else if (id === "escotilla") { metaAbre = 1; ocurre("abre"); hallar("escotilla"); }
    else if (id === "mensaje") { viaje.mensaje = true; ocurre("mensaje"); }
    else if (id === "canilla") { llenando = -1; ocurre("gota"); hallar("canilla"); }
    else if (id === "cinta") { corriendo = 6.5; ocurre("corre"); hallar("cinta"); }
    else if (id === "brote") { carga = "brote"; viaje.brote = "mano"; peso = .3; golpe.v += .4; ocurre("agarra"); }
    else if (id.startsWith("agua")) { if (carga === "brote") viaje.brote = "mochila"; carga = Number(id.slice(4)); peso = .2; ocurre("agarra"); }
    else if (id.startsWith("casa-")) { viaje.brote = id.slice(5) as LugarBrote; carga = null; ocurre("pone"); if (viaje.brote === "huerta") hallar("huerta"); }
    else if (id.startsWith("marco") && typeof carga === "number") { const k = Number(id.slice(5)); viaje.bolsas[k] = true; agua[carga]!.marco = k; agua[carga]!.entra = 0; carga = null; recuperar(); ocurre("pone"); hallar("refugio"); }
    else hallar(id as Hallazgo);
  }
  /** Both hands go to two points of the world. */
  function dosManos(a: Vector3, b: Vector3, cierre: number, peso: number) {
    nino.manos.D = persona.c.agarrar("D", nino.alCuerpo(aux.copy(a)), dedos.set(-.25, .15, -.95).normalize(), pulgar.set(-.3, 1, 0).normalize(), cierre, peso);
    nino.manos.I = persona.c.agarrar("I", nino.alCuerpo(aux.copy(b)), dedos.set(.25, .15, -.95).normalize(), pulgar.set(.3, 1, 0).normalize(), cierre, peso);
  }
  let pesoI = 0;

  /** The hands: what they hold, what they are using, or the sprout she still has to catch. */
  function manos(dt: number) {
    const usa = foco && mano.avance > 0 ? foco.id : null;
    const dos = typeof carga === "number" || usa === "escotilla" || corriendo > 0;
    pesoI += ((dos && corriendo <= 0 ? 1 : 0) - pesoI) * Math.min(1, dt * 6);
    if (corriendo > 0) { nino.manos.D = nino.manos.I = null; return; }
    if (typeof carga === "number") {
      peso = Math.min(1, peso + dt * 3);
      const s = agua[carga]!.s, l = lado.set(1, 0, 0).applyQuaternion(s.giro), a = aux2.copy(s.pos).addScaledVector(l, .235).clone(), b = s.pos.clone().addScaledVector(l, -.235);
      dosManos(a, b, .15, peso);
      return;
    }
    if (usa === "escotilla") {
      const c = Math.cos(giroVolante), n = Math.sin(giroVolante);
      dosManos(V(VOLANTE.x - .15 * c, VOLANTE.y - .15 * n, VOLANTE.z), V(VOLANTE.x + .15 * c, VOLANTE.y + .15 * n, VOLANTE.z), .7, Math.min(1, mano.avance * 7));
      return;
    }
    nino.manos.I = pesoI > .02 && nino.manos.I ? { ...nino.manos.I, peso: pesoI } : null;
    if (carga === "brote") {
      resorte(golpe, 0, 60, 7, dt);
      peso = Math.min(1, peso + dt * 2);
      nino.manos.D = persona.c.agarrar("D", aux.set(.15, .66 + golpe.x * .1, -.25), dedos.set(-.45, .05, -.89).normalize(), pulgar.set(0, 1, .05), .5, peso);
      return;
    }
    if (usa === "rumbo") { nino.manos.D = persona.c.agarrar("D", nino.alCuerpo(palanca.localToWorld(aux.set(0, .16, 0))), dedos.set(-.1, -.25, -.96).normalize(), pulgar.set(-1, .1, 0).normalize(), .8, Math.min(1, mano.avance * 6)); return; }
    if (usa && foco) { nino.manos.D = persona.c.agarrar("D", nino.alCuerpo(aux.copy(foco.pos)), dedos.set(-.1, .05, -1).normalize(), pulgar.set(-.2, 1, 0).normalize(), .2, Math.min(.9, mano.avance * 5)); return; }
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
    nino.manos.D = persona.c.agarrar("D", nino.alCuerpo(aux.copy(meta.pos)), dedos.set(-.40, .10, -.91).normalize(), pulgar.set(0, 1, .05), .12, peso);
    nino.alMundo(persona.c.palma("D", palma));
    if (peso > .8 && palma.distanceTo(meta.pos) < .065) { carga = "brote"; viaje.brote = "mano"; meta = null; ocurre("atrapa"); golpe.v += .5; }
  }

  /** The hatch, the lever and the turn of the ship. */
  function maquinas(dt: number) {
    const usa = foco && mano.avance > 0 ? foco.id : null;
    if (usa === "escotilla") giroVolante += dt * 4.2;
    volante.rotation.z = -giroVolante;
    // The door only gives way once the other room is there.
    if (metaAbre > abre && vivienda) abre = Math.min(1, abre + dt / 2.4);
    // It swings up and rests under the ceiling of the other room, out of the way.
    puerta.rotation.x = -1.74 * mezcla(0, 1, abre);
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
      if (corriendo > .7) { nino.pos.lerp(aux.copy(CINTA), k); nino.encara = 0; }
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
    // Height: toward what she looks for; free, she keeps the middle of the room and goes to the height of what is at hand.
    let altura = foco && libre && !corriendo ? Math.min(1.62, Math.max(.66, foco.pos.y + (foco.pos.y > 1.8 ? -.62 : -.06))) : meta ? meta.pos.y - .10 : 1.05;
    if (!anda && !corriendo) {
      const a = meta && pecho.distanceTo(meta.pos) < 1.3 ? meta.pos : foco && (mano.avance > 0 || quieta > .25) ? foco.pos : null;
      if (a && (quieta > .5 || mano.avance > 0)) {
        // Stopped beside something, she turns to it by herself and drifts until her hand reaches.
        aux.copy(a).sub(pecho).setY(0);
        const l = aux.length();
        if (l > .06) nino.encara = Math.atan2(-aux.x, -aux.z);
        const falta = l - (meta ? .42 : .52);
        aux.normalize().multiplyScalar(Math.max(-.3, Math.min(.42, falta * 1.1)));
        x = aux.x - nino.vel.x * .9;
        y = -aux.z + nino.vel.z * .9;
        ayuda = true;
      }
    }
    if (metaMira > 0) { aux.copy(MIRADOR).sub(pecho); x = Math.max(-1, Math.min(1, aux.x * 1.6 - nino.vel.x * 1.5)); y = Math.max(-1, Math.min(1, -aux.z * 1.6 + nino.vel.z * 1.5)); altura = MIRADOR.y; nino.encara = 0; ayuda = true; }
    if (corriendo > 0) altura = nino.pos.y;
    nino.carga = typeof carga === "number" ? .55 : 0;
    const atiende = metaMira > 0 ? aux2.set(6, -6, -78) : meta && pecho.distanceTo(meta.pos) < 1.7 ? meta.pos : foco && quieta > .2 ? foco.pos : null;
    nino.mira = atiende;
    nino.avanzar(dt, x, y, altura, !ayuda);
    if (cabeza > 0) nino.giro.multiply(q.setFromAxisAngle(Z, Math.PI * mezcla(0, 1, cabeza)));
    return anda;
  }
  let cabeza = 0;

  function sueltas(dt: number) {
    for (const o of cosas) {
      const { s, g, id } = o, bolsa = id.startsWith("agua") ? agua[Number(id.slice(4))]! : null, enMano = (id === "brote" && carga === "brote") || (bolsa !== null && carga === Number(id.slice(4)));
      const casa = id === "brote" && viaje.brote !== "mano" && viaje.brote !== "suelto" && viaje.brote !== "mochila" ? CASAS[viaje.brote] : null, enMochila = id === "brote" && viaje.brote === "mochila", marco = bolsa && bolsa.marco >= 0 ? MARCOS[bolsa.marco]! : null;
      if (enMochila) { nino.alMundo(s.pos.set(.03, .60, .205)); s.giro.slerp(nino.giro, Math.min(1, dt * 9)); s.vel.copy(nino.vel); }
      else if (casa || marco) {
        // Velcro: it goes to its place by itself and stays.
        const pos = marco ? marco.pos : aux.copy(casa!.base).add(aux2.set(0, AGARRE, 0).applyQuaternion(casa!.giro)), k = Math.min(1, dt * 5);
        s.pos.lerp(pos, bolsa?.entra === 1 ? 1 : k);
        s.giro.slerp(marco ? marco.giro : casa!.giro, bolsa?.entra === 1 ? 1 : k);
        s.vel.set(0, 0, 0);
        s.spin.set(0, 0, 0);
      } else if (enMano && bolsa) {
        nino.alMundo(aux.set(0, .70, -.37));
        s.vel.copy(aux).sub(s.pos).multiplyScalar(Math.min(12, .5 / Math.max(dt, .001))).add(nino.vel);
        s.pos.addScaledVector(s.vel, dt);
        s.giro.slerp(nino.giro, Math.min(1, dt * 7));
        s.spin.set(0, 0, 0);
        aux2.copy(s.pos);
        solido.cuerpo(s, 0);
        // What stops the bag stops her too.
        nino.pos.add(aux2.subVectors(s.pos, aux2).multiplyScalar(.9));
      } else if (!enMano) {
        derivar(s, dt);
        // Fans draw the cabin air to the grille of the second room, and loose things go with it: that is where the crew looks for what it lost.
        if (id === "lapiz" || id === "bolso") { aux.set(s.pos.x, s.pos.y - EJE, 0); const r = aux.length(); if (r > 1e-3) s.vel.addScaledVector(aux, dt * .02 * Math.min(1, r / .3 + .3) / r); }
        for (const [c, r] of CUERPO) empujar(s, nino.alMundo(aux.copy(c)), r - .03, nino.vel);
      }
      if (!casa && !marco && !enMochila) for (const b of cosas) {
        if (b === o || (b.id === "brote" && (carga === "brote" || viaje.brote === "mochila")) || (b.id < id && !enMano)) continue;
        const fija = b.id.startsWith("agua") && agua[Number(b.id.slice(4))]!.marco >= 0;
        if (!fija) chocar(s, b.s);
      }
      // What is solid has the last word: squeezed between her and a wall, a bag gives way along the wall and never into it.
      if (!casa && !marco && !enMochila && !enMano) { let t = 0; for (let k = 0; k < 3; k++) t = Math.max(t, solido.cuerpo(s, k ? 0 : .45)); if (t > .10 && id !== "brote") ocurre("toca"); }
      g.position.copy(s.pos);
      g.quaternion.copy(s.giro);
    }
    for (const { s, g, id } of cosas) {
      const n = id.startsWith("agua") ? Number(id.slice(4)) : -1;
      if ((id === "brote" && viaje.brote !== "suelto") || (n >= 0 && (agua[n]!.marco >= 0 || carga === n))) continue;
      solido.cuerpo(s, 0);
      g.position.copy(s.pos);
    }
    if (carga === "brote") {
      // The palm stays outside the tin: its axis is one radius away.
      nino.alMundo(persona.c.palma("D", palma));
      aux.copy(persona.c.palmas.D.palma).applyQuaternion(persona.c.e.Q("manoD")).applyQuaternion(nino.giro);
      palma.addScaledVector(aux, LATA - .012);
      brote.pos.lerp(palma, golpe.x === 0 ? 1 : Math.max(Math.min(1, dt * 14), .5));
      brote.giro.slerp(q.copy(nino.giro), Math.min(1, dt * 6));
      gBrote.position.copy(palma);
      gBrote.quaternion.copy(brote.giro);
    }
    gotas.forEach((g, i) => {
      if (i === llenando) { temblar(g, dt); return; }
      derivar(g, dt, .02);
      if (solido.bola(g.pos, g.vel, g.radio, .7) > .03) g.onda.v += 2;
      for (const [c, r] of CUERPO) { const f = empujar(g, nino.alMundo(aux.copy(c)), r, nino.vel); if (f > .03) { g.onda.v += 9 * f; ocurre("gota"); } }
      for (const o of cosas) if (o.id !== "lapiz") for (const c of o.s.puntos!) { const f = empujar(g, aux.copy(c).applyQuaternion(o.s.giro).add(o.s.pos), o.s.grosor!, o.s.vel); if (f > .03) g.onda.v += 5 * f; }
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

  /** Loose bags make way for the look: a soft breath takes them out from between the camera and her. */
  function despejar(dt: number) {
    aux.copy(nino.pos).setY(nino.pos.y + .15).sub(ojo);
    const largo = Math.max(.2, aux.length()), dir = aux.divideScalar(largo).clone();
    for (const { s, id } of cosas) {
      const n = id.startsWith("agua") ? Number(id.slice(4)) : -1;
      if (id === "brote" || id === "lapiz" || carga === n || (n >= 0 && agua[n]!.marco >= 0)) continue;
      const t = Math.max(-.1, Math.min(largo - .32, aux2.copy(s.pos).sub(ojo).dot(dir)));
      aux2.addScaledVector(dir, -t);
      const d = aux2.length(), libre = t < .7 ? .52 : .40;
      if (d > libre) continue;
      if (d < .02) aux2.set(dir.z, .4, -dir.x);
      aux2.normalize();
      const v = s.vel.dot(aux2), quiere = 1.5 * (1 - d / libre) + .25;
      if (v < quiere) s.vel.addScaledVector(aux2, (quiere - v) * Math.min(1, dt * 7));
    }
  }
  function filmar(dt: number, anda: boolean) {
    mirando += (metaMira - mirando) * Math.min(1, dt * (metaMira ? 1.4 : 2.6));
    const m = mirando < .002 ? 0 : mirando;
    if (metaMira) vista.volver(dt); else vista.seguir(dt, nino.rumbo, anda);
    atras.set(Math.sin(vista.rumbo), 0, Math.cos(vista.rumbo));
    lado.set(atras.z, 0, -atras.x);
    // The camera is a ball too: it comes nearer before touching a crate, a wall or the hatch.
    const lejos = camara.aspect < 1 ? 2.35 : 2.05;
    aux.copy(nino.pos).setY(nino.pos.y + .20);
    ojoMeta.copy(nino.pos).addScaledVector(atras, lejos).addScaledVector(lado, .10).setY(Math.min(1.98, nino.pos.y + .36));
    const t = Math.max(.24, solido.camino(aux, ojoMeta, .13));
    ojoMeta.lerpVectors(aux, ojoMeta, t);
    const sube = encima(Math.hypot(ojoMeta.x - nino.pos.x, ojoMeta.z - nino.pos.z), 1.55) * (1 - m);
    if (sube > .01) { aux2.copy(ojoMeta).setY(Math.min(1.98, ojoMeta.y + .5 * sube)); ojoMeta.y += (aux2.y - ojoMeta.y) * solido.camino(ojoMeta.clone(), aux2, .10); }
    ojoMeta.lerp(aux.set(camara.aspect < 1 ? -.02 : .34, 1.28, camara.aspect < 1 ? 2.9 : 2.25), m);
    aux.copy(nino.pos).setY(nino.pos.y + .06).addScaledVector(atras, -1.6).addScaledVector(lado, .06).lerp(nino.pos, sube).lerp(aux2.set(camara.aspect < 1 ? .10 : .34, hastaMira < Infinity ? .98 : .52, -4.2), m).sub(ojoMeta).normalize();
    const k = corte || reducir ? 1 : 1 - Math.exp(-dt * (4.5 + 5 * Math.min(1, Math.abs(vista.velocidad))));
    corte = false;
    ojo.lerp(ojoMeta, k);
    solido.bola(ojo, aux2.set(0, 0, 0), .12, 0);
    mira.lerp(aux, k).normalize();
    camara.position.copy(ojo);
    camara.fov = ancho * (1 - m * .06);
    camara.updateProjectionMatrix();
    camara.up.set(reducir ? 0 : Math.sin(tiempo * .23) * .022, 1, 0);
    camara.lookAt(aux2.copy(ojo).add(mira));
  }

  function pintar(dt: number) {
    tiempo += dt;
    if (libre) {
      foco = metaMira > 0 ? null : elegir(disponibles(), nino.pos, aux.set(-Math.sin(nino.rumbo), 0, -Math.cos(nino.rumbo)).clone(), foco?.id ?? null);
      const hecho = mano.paso(dt, foco, apretada);
      if (hecho) { hacer(hecho); foco = null; }
      if (metaMira === 0 && nino.pos.z < 1.05 && Math.abs(vuelta(nino.rumbo, 0)) < .7 && quieta > .8 && !foco) hallar("ventana");
    }
    maquinas(dt);
    manos(dt);
    const anda = mover(dt);
    persona.aplicar(dt);
    nino.colocar(persona.raiz);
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
    despejar(dt);
    if (ritmo.paso(dt)) encuadrar();
    if (ritmo.nivel === 0) { camara.layers.enableAll(); renderer.render(escena, camara); } else tinta.pintar(renderer, escena, camara);
  }
  const enPantalla = (v: Vector3) => { aux2.copy(v).project(camara); return aux2.z > 1 ? null : { x: (aux2.x + 1) / 2, y: (1 - aux2.y) / 2 }; };

  // The first picture is drawn before anybody sees it, so nothing stumbles when it appears.
  await renderer.compileAsync(escena, camara).catch(() => {});
  pintar(1 / 60);
  pintar(1 / 60);

  return {
    pintar,
    /** `x` to the right and `y` ahead, from -1 to 1. */
    volar(x: number, y: number) { quiere = { x, y }; solo = null; },
    /** Flies there by itself. */
    ir(id: "brote" | "ventana") { solo = id; },
    voltear() { if (!metaMira && corriendo <= 0 && typeof carga !== "number") nino.voltear(); },
    /** From now on the hand looks for the sprout. True once it holds it. */
    buscar(): boolean { if (carga === "brote") return true; meta ??= brote; return false; },
    /** The ship is hers. */
    explorar() { libre = true; meta = null; if (carga === null && viaje.brote === "mano") carga = "brote"; },
    /** The key (or the finger) of doing is down or up. With nothing at hand, the bag she carries is let go. */
    usar(si: boolean) { if (si && !apretada && libre && !foco && typeof carga === "number") soltarCarga(); apretada = si; },
    asomar() { metaMira = 1; },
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
    /** What is at hand, and the glints of what can still be found nearby. */
    alcance(): { foco: { id: string; clave: string; avance: number; x: number; y: number } | null; brillos: { id: string; x: number; y: number }[]; suelta: boolean; ella: number } {
      const f = foco && enPantalla(foco.pos), brillos: { id: string; x: number; y: number }[] = [];
      if (libre && metaMira === 0) for (const u of disponibles()) {
        const d = u.pos.distanceTo(nino.pos);
        if (u.id === foco?.id || d > 4.2 || solido.camino(aux.copy(camara.position), u.pos.clone(), .02) * camara.position.distanceTo(u.pos) < camara.position.distanceTo(u.pos) - .45) continue;
        const e = enPantalla(u.pos);
        if (e && e.x > .02 && e.x < .98 && e.y > .02 && e.y < .98) brillos.push({ id: u.id, ...e });
      }
      return { foco: foco && f ? { id: foco.id, clave: foco.clave, avance: mano.avance, ...f } : null, brillos, suelta: libre && !foco && typeof carga === "number", ella: enPantalla(aux.copy(nino.pos))?.x ?? .5 };
    },
    /** For the drawing of the notebook: where she is and which way she looks. */
    lugar: () => ({ x: nino.pos.x, z: nino.pos.z, rumbo: nino.rumbo }),
    get cargando(): "brote" | "bolsa" | null { return typeof carga === "number" ? "bolsa" : carga; },
    listaVivienda: llegaVivienda,
    /** Puts her somewhere, for tests and pictures. */
    poner(x: number, y: number, z: number, rumbo = 0) { nino.pos.set(x, y, z); nino.vel.set(0, 0, 0); nino.rumbo = rumbo; nino.encara = null; vista.poner(rumbo); corte = true; },
    medidas: () => ({ triangulos: renderer.info.render.triangles, rumbo: nino.rumbo, vista: vista.rumbo, cara: persona.c.mira.toArray(), z: nino.pos.z, x: nino.pos.x, y: nino.pos.y, vel: nino.vel.length(), tomado: carga === "brote", gotas: gotas.length, nivel: ritmo.nivel, aire: solido.distancia(nino.pos), camara: solido.distancia(camara.position),
      hundidas: cosas.filter((o) => !(o.id === "brote" && viaje.brote !== "suelto") && !(o.id.startsWith("agua") && agua[Number(o.id.slice(4))]!.marco >= 0)).map((o) => Math.max(...o.s.puntos!.map((c) => (o.s.grosor ?? 0) - solido.distancia(aux.copy(c).applyQuaternion(o.s.giro).add(o.s.pos))))) }),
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
