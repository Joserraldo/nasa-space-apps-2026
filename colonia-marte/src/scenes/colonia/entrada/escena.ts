/** The entrance of the colony, played with the body: she comes in with the dust of Mars, shuts, lets the air in, cleans herself and goes on. */
import { Color, DynamicDrawUsage, FrontSide, HemisphereLight, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, NoToneMapping, PCFShadowMap, PerspectiveCamera, Quaternion, Scene, SpotLight, Vector3, WebGLRenderer, type Material } from "three";
import { chocar, VELOCIDAD, type Caja } from "../../jezero/recorrido";
import { alLugar, Ritmo, Tinta } from "../../llegada/ilustracion";
import { grano } from "../../llegada/recursos";
import { Orbita } from "../../personas/orbita";
import { cargarPersona } from "../../personas/persona";
import { Seguidora } from "../../personas/seguir";
import { BrazosSeguidos, ManosSuaves } from "../manos";
import { Acciones, type Cosa, type SucesoAccion, type Util } from "./acciones";
import { Enseres } from "./banco";
import { Esclusa, type Suceso } from "./esclusa";
import { Escotilla } from "./escotilla";
import { cajas, Estructura } from "./estructura";
import { crearExterior } from "./exterior";
import { aLaVista } from "../comun/vista";
import { aire, borde, cajaHoja, camino, enHoja, MUROS, piso } from "./lugar";
import { ARO_CASCO, enPared, ESCOTILLA, LIMPIEZA, MAMPARO, PASO, TABLERO, type Cual } from "./medidas";
import { CLIMA_ENTRADA, crearLuz, crearPintura, ensuciar } from "./pintura";
import { MAX_GRANOS, Polvo } from "./polvo";
import { Tablero } from "./tablero";

export type SucesoEntrada = Suceso | SucesoAccion | "paso" | "entra" | "sale";
/** `ocurre` tells what is heard and what is done: a hiss, a dog that holds, a step. */
export async function crearEntrada(contenedor: HTMLElement, reducir: boolean, ocurre: (s: SucesoEntrada, cual?: Cual) => void = () => {}) {
  const persona = await cargarPersona("exploradora", { traje: true });
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.domElement.setAttribute("aria-hidden", "true"); contenedor.append(renderer.domElement);
  const escena = new Scene(), camara = new PerspectiveCamera(58, 1, .04, 60), propios: { dispose(): void }[] = [], guardar = <T extends { dispose(): void }>(x: T): T => { propios.push(x); return x; };
  const luz = crearLuz(guardar(grano())), material = crearPintura(luz, guardar), tinta = guardar(new Tinta(luz.uGrano.value)), ritmo = new Ritmo();
  tinta.clima(CLIMA_ENTRADA); tinta.rincon.value = .9;

  // --- light: two warm lamps in the ceiling, one on each side of the wall, and the glow they leave in the room --------
  const lampara = (p: Vector3, x: number, z: number) => { const l = new SpotLight("#ffe6c4", 13, 0, 1.30, .55, 1.6); l.position.copy(p); l.target.position.set(x, 0, z); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = .1; l.shadow.camera.far = 4; l.shadow.bias = -.0015; l.shadow.normalBias = .012; l.shadow.radius = 3; escena.add(alLugar(l), l.target); return l; };
  const lamparas = [lampara(luz.uLampA.value, .1, .8), lampara(luz.uLampB.value, 0, -1.25)] as const;
  escena.add(alLugar(new HemisphereLight("#d8d0d8", "#8a6a5c", 2.1)));

  // --- pieces ---------------------------------------------------------------------------------------------------------
  const estructura = new Estructura(material, guardar), afuera = new Escotilla("afuera", material, guardar), adentro = new Escotilla("adentro", material, guardar), tablero = new Tablero(material, guardar), enseres = new Enseres(material, guardar);
  for (const p of [estructura, afuera, adentro, tablero, enseres]) escena.add(alLugar(p.raiz));

  // First only its depth: walls behind walls are then never painted.
  const fondo = guardar(new MeshBasicMaterial({ colorWrite: false }));
  for (const p of [estructura.raiz, afuera.raiz, adentro.raiz]) { const m: Mesh[] = []; p.traverse((o) => { if (o instanceof Mesh && o.material === material) m.push(o); }); for (const o of m) { const d = new Mesh(o.geometry, fondo); d.renderOrder = -2; o.add(alLugar(d)); } }

  // --- the child ------------------------------------------------------------------------------------------------------
  const quien = persona.c, l = persona.luz;
  quien.suelo = piso; quien.plantar(0, .70, 0); quien.ocurre = (s) => { if (s === "paso") ocurre("paso"); };
  l.uSol.value.set(.1, .95, .3).normalize(); l.uTras.value.set(-.3, .5, -.8).normalize(); l.sol.value.setRGB(1.25, 1.08, .90); l.cielo.value.setRGB(.55, .50, .66); l.suelo.value.setRGB(.42, .32, .32); l.contra.value.setRGB(.7, .62, .6);
  const nada = guardar(new MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: FrontSide })), sombras = persona.sombra(nada);
  for (const { malla } of sombras) { malla.castShadow = true; malla.frustumCulled = malla.matrixAutoUpdate = false; escena.add(alLugar(malla));
    // They are there for the shadow maps alone: in the picture itself they take no points.
    malla.onBeforeRender = (_r, _e, _c, g) => { g.setDrawRange(0, 0); }; malla.onAfterRender = (_r, _e, _c, g) => { g.setDrawRange(0, Infinity); }; }
  escena.add(persona.raiz);

  function encuadrar() {
    const w = contenedor.clientWidth || 1, h = contenedor.clientHeight || 1, d = Math.min(devicePixelRatio, ritmo.nivel === 2 ? 2 : 1.25);
    renderer.setPixelRatio(d); renderer.setSize(w, h, false); tinta.medir(w, h, d); luz.uTrama.value = 3.5 * h * d / 1080; camara.aspect = w / h; camara.updateProjectionMatrix();
  }
  const observador = new ResizeObserver(encuadrar); observador.observe(contenedor); encuadrar();
  // --- the machine, the dust and her hands ----------------------------------------------------------------------------
  const esclusa = new Esclusa(), polvo = new Polvo(), util = (objeto: Util["objeto"], r: { position: Vector3; quaternion: Quaternion }, radio: number): Util => ({ objeto, lugar: r.position.clone(), giro: r.quaternion.clone(), radio });
  const reposo = enseres.reposo, acciones = new Acciones(quien, esclusa, polvo, { cepillo: util(enseres.cepillo, reposo.cepillo, .013), boquilla: util(enseres.boquilla, reposo.boquilla, .016), casco: util(enseres.casco, enseres.casco, .02) }, (s) => ocurre(s)), manos = new ManosSuaves(quien), brazos = new BrazosSeguidos(quien);
  esclusa.ocurre = (s, cual) => ocurre(s, cual);
  const suciedad = ensuciar(persona.mallas.filter((m) => m.name !== "" && !/ojo|cabeza|piel|pelo/i.test(m.name)).map((m) => m.material as Material)), vidrio = persona.raiz.children.find((o) => o.renderOrder === 20);
  escena.add(crearExterior(guardar));
  // Grains: those that fall and those that lie on the floor.
  const granos = new InstancedMesh(guardar(new IcosahedronGeometry(1, 0)), guardar(new MeshBasicMaterial({ color: new Color("#a8623f") })), MAX_GRANOS), uno = new Matrix4(), recto = new Quaternion(), talla = new Vector3(), lugar = new Vector3();
  granos.instanceMatrix.setUsage(DynamicDrawUsage); granos.frustumCulled = false; escena.add(alLugar(granos));
  function echarGranos() { let n = 0; for (let i = 0; i < MAX_GRANOS; i++) { const r = polvo.tamanos[i]!; if (r > 0) { const y = polvo.posiciones[i * 3 + 1]!; talla.set(r, y < .004 ? r * .45 : r, r); recto.set(Math.sin(i * 7.1), Math.sin(i * 3.7), Math.cos(i * 5.3), 1).normalize(); granos.setMatrixAt(n++, uno.compose(lugar.set(polvo.posiciones[i * 3]!, y + .002, polvo.posiciones[i * 3 + 2]!), recto, talla)); } } granos.count = n; if (n) granos.instanceMatrix.needsUpdate = true; }

  // --- walking and camera ---------------------------------------------------------------------------------------------
  const muebles: readonly (Caja & { alto: number })[] = [...cajas(), ...enseres.cajas()].map((c) => ({ alto: .9, ...c })), hojas: Caja[] = [], vista = new Seguidora(), quiere = new Vector3(), pide = new Vector3(), pecho = new Vector3(), ojo = new Vector3(), sitio = new Vector3(), mira = new Vector3(0, 0, -1), atras = new Vector3(), aux = new Vector3();
  const mide = (p: Vector3) => aire(p, hojas, muebles), orbita = new Orbita((a, b, r) => camino(a, b, r, mide), mide, 2.42), detras = (r: number) => orbita.hay(pecho, r, 1.7);
  const ESQUINAS: Record<Cual, { ojo: Vector3; mira: Vector3 }> = { afuera: { ojo: new Vector3(1.55, 2.02, -.05), mira: new Vector3(-.2, .78, 1.2) }, adentro: { ojo: new Vector3(.42, 2.38, -1.86), mira: new Vector3(-.42, .62, -.98) } };
  // Walking backwards with the leaf she passes close by the bench, with her side to it.
  const angostos = muebles.map((c) => ({ ...c, medioX: c.medioX - .02, medioZ: c.medioZ - .09 }));
  let vuelta4 = 0, antesAbre = -1;
  /** Over the end of the open leaf, to see both its faces. */
  const DE_CANTO = { ojo: new Vector3(-.30, 2.20, -.24), mira: new Vector3(-1.05, .70, .95) }; let canto = 0;
  let anda = false, corte = true, dentro = false, fuera = false, rodea = 0, baile = 0, esquina: Cual = "afuera";
  function filmar(dt: number) {
    pecho.copy(quien.pos).setY(quien.pos.y + .20).lerp(quien.alMundo(aux.copy(quien.e.P("cabeza"))), .66);
    // The camera is on her side of the parting wall as soon as she has gone through.
    if (corte) orbita.cortar(); vista.seguir(dt, quien.rumbo, anda || acciones.ocupada, false, detras);
    // Working with her hands, it goes to one side: what matters is what they do.
    const manos = acciones.zona && acciones.uso === "cepillo" ? 2.45 : acciones.uso && acciones.llega > .2 ? .62 : 0; rodea += (manos - rodea) * Math.min(1, dt * 1.8);
    const r = vista.rumbo + rodea, largo = (camara.aspect < 1 ? 2.2 : 1.85) * (acciones.zona ? .80 : 1), cerca = orbita.paso(dt, pecho, r, vista.velocidad, largo, sitio); atras.set(Math.sin(r), 0, Math.cos(r)); ojo.copy(sitio);
    aux.copy(pecho).setY(pecho.y - .12).addScaledVector(atras, -1.1 * (1 - cerca) * (manos ? .25 : 1)).sub(ojo).normalize(); mira.lerp(aux, corte || reducir ? 1 : 1 - Math.exp(-dt * 9)).normalize(); corte = false;
    // Swinging a leaf she crosses the room with it: that is seen from up in a corner that neither of them reaches.
    const b = acciones.baila; if (b) esquina = b; baile += ((b ? 1 : 0) - baile) * Math.min(1, dt * (b ? 3.2 : 1.8)); const m = baile < .004 ? 0 : baile * baile * (3 - 2 * baile); aux.copy(ojo).add(mira);
    canto += ((acciones.tapada ? 1 : 0) - canto) * Math.min(1, dt * 1.7); const cc = canto * canto * (3 - 2 * canto);
    if (m > 0) { const t = ESQUINAS[esquina]; pecho.lerp(sitio.copy(t.mira).lerp(DE_CANTO.mira, cc), .45); camara.position.copy(ojo).lerp(sitio.copy(t.ojo).lerp(DE_CANTO.ojo, cc), m); camara.lookAt(aux.lerp(pecho, m)); } else { camara.position.copy(ojo); camara.lookAt(aux); }
  }
  function mostrar() {
    for (const [e, c] of [[afuera, "afuera"], [adentro, "adentro"]] as const) { const p = esclusa.puertas[c]; e.poner(p.abre, p.giro, p.seguros); } tablero.poner(esclusa.volante * Math.PI * .75, esclusa.aguja); tablero.piloto(esclusa.silbando ? "cambia" : esclusa.presion > 60 ? "lleno" : "vacio");
    if (vidrio) vidrio.visible = acciones.conCasco; enseres.casco.visible = !acciones.conCasco; suciedad(polvo); luz.uDia.value = esclusa.puertas.afuera.abre;
  }
  function paso(dt: number) {
    hojas[0] = cajaHoja("afuera", esclusa.puertas.afuera.abre); hojas[1] = cajaHoja("adentro", esclusa.puertas.adentro.abre);
    acciones.dejar(dt, anda); quien.mira.set(0, -.03, -1); pide.copy(quiere); if (acciones.ocupada) pide.set(0, 0, 0); const encara = acciones.antes(dt, pide); manos.paso(dt);
    const x0 = quien.pos.x, z0 = quien.pos.z, mueve = acciones.mueve; quien.avanzar(dt, pide, encara);
    chocar(quien.pos, [], borde, [...MUROS, ...(mueve === "adentro" ? angostos : muebles), ...hojas.filter((_, i) => mueve !== (i ? "adentro" : "afuera"))]); if (Math.hypot(quien.pos.x - x0 - quien.vel.x * dt, quien.pos.z - z0 - quien.vel.z * dt) > 1e-4) quien.frenada(x0, z0, dt);
    // Shadows are drawn anew every other picture. The lamp of the other side keeps its own: with the wall shut nothing there moves, and with the leaf open one picture in four is enough.
    const abre = esclusa.puertas.adentro.abre, cambia = abre !== antesAbre; vuelta4 = (vuelta4 + 1) % 4;
    lamparas.forEach((s, i) => { const suya = (quien.pos.z > MAMPARO.z) === !i, toca = suya ? vuelta4 % 2 === 1 : cambia ? vuelta4 % 2 === 0 : abre > 0 && vuelta4 === 0; s.shadow.autoUpdate = false; if (toca || corte) s.shadow.needsUpdate = true; });
    if (cambia && vuelta4 % 2 === 0) antesAbre = abre;
    esclusa.paso(dt); polvo.paso(dt, esclusa.presion); brazos.paso(dt); persona.aplicar(dt); acciones.tras(); if (persona.casco && !acciones.conCasco) { const o = enseres.casco, k = persona.casco, c = quien.alCuerpo(k.uCascoC.value.copy(o.position)), cab = quien.e.P("cabeza"); k.uCascoS.value = 1 + Math.min(1, Math.hypot(c.x - cab.x, c.z - cab.z - .03) / .045); k.uCascoQ.value.setFromAxisAngle(aux.set(0, 1, 0), -quien.rumbo).multiply(o.quaternion); } enseres.manguera(); mostrar(); echarGranos(); filmar(dt);
    if (!dentro && quien.pos.z < MAMPARO.z - .35) { dentro = true; ocurre("entra"); }
    // Out through the open hatch: told once each time she goes up to it.
    const z = quien.pos.z; if (fuera) fuera = z > 1.35; else if (z > 1.62 && Math.abs(quien.pos.x) < .5 && quiere.z > .2 && esclusa.puertas.afuera.abre === 1 && !acciones.ocupada) { fuera = true; ocurre("sale"); }
  }
  function dibujar() {
    persona.raiz.updateMatrixWorld(true); for (const { malla, de } of sombras) if (de) { malla.matrix.copy(de.matrixWorld); malla.matrixWorldNeedsUpdate = true; }
    quien.pies.forEach((p, i) => (i ? tinta.pieB : tinta.pieA).set(p.tobillo.x, p.tobillo.y - .06, p.tobillo.z));
    if (ritmo.nivel === 0) { camara.layers.enableAll(); renderer.render(escena, camara); } else tinta.pintar(renderer, escena, camara);
  }
  /** Where each thing she can use is, to show the way to it. */
  function lugarDe(c: Cosa | "salida" | "esclusa" | "taller"): Vector3 {
    if (c === "afuera" || c === "adentro") { const e = ESCOTILLA[c]; return enHoja(c, esclusa.puertas[c].abre, Math.abs(e.gozne), .1, PASO.centro, new Vector3()); }
    if (c === "valvula") return new Vector3(TABLERO.x, TABLERO.valvula, MAMPARO.z + .12); if (c === "salida") return new Vector3(0, PASO.centro, ESCOTILLA.afuera.z); if (c === "esclusa" || c === "taller") return new Vector3(0, PASO.centro, c === "esclusa" ? .55 : -1.1);
    const [a, y] = c === "cepillo" ? [LIMPIEZA.cepillo.a, LIMPIEZA.cepillo.y] : c === "aspiradora" ? [LIMPIEZA.aspiradora.a, LIMPIEZA.aspiradora.y] : c === "casco" ? [ARO_CASCO.a, ARO_CASCO.y] : [Math.PI, PASO.centro], p = enPared(a, .12); return new Vector3(p.x, y, p.z);
  }
  return {
    /** Lets her go on through the door of the tunnel. */
    abrirTunel(si: boolean) { acciones.tunel = si; },
    /** She is going out, or coming in. */
    salir(si: boolean) { acciones.saliendo = si; },
    /** Place on the picture, from 0 to 1; what is behind her is at the edge of its side. */
    enPantalla: (c: Cosa | "salida" | "esclusa" | "taller") => aLaVista(camara, lugarDe(c), quien.pos),
    /** `x` to the right and `y` ahead, from -1 to 1. */
    caminar(x: number, y: number) { const d = vista.leer(x, y); anda = Math.hypot(d.x, d.y) > .12; quiere.set(d.x, 0, -d.y); if (quiere.lengthSq() > 1) quiere.normalize(); quiere.multiplyScalar(VELOCIDAD); },
    saltar() { if (!acciones.ocupada) quien.saltar(); },
    /** What is at hand and can be used, or null. */
    aMano: (): Cosa | null => acciones.aMano(),
    /** Does it. Once more, or walking away, leaves it. */
    usar() { acciones.usar(); },
    estado: () => ({ presion: esclusa.presion, aguja: esclusa.aguja, silba: esclusa.silbando, valvula: esclusa.valvula, saliendo: acciones.saliendo, afuera: { ...esclusa.puertas.afuera }, adentro: { ...esclusa.puertas.adentro }, limpio: polvo.limpio(), masas: { ...polvo.resumen() }, conCasco: acciones.conCasco, uso: acciones.uso, suelta: acciones.puedeSoltar, dentro, x: quien.pos.x, z: quien.pos.z, rumbo: quien.rumbo }),
    /** Goes on from another day. */
    retomar(e: { presion: number; afuera: boolean; adentro: boolean; conCasco: boolean; limpio: number; dentro: boolean }, x: number, z: number, rumbo: number) { esclusa.dejar(e.presion, e.afuera, e.adentro); polvo.dejar(e.limpio); acciones.conCasco = e.conCasco; dentro = e.dentro; this.poner(x, z, rumbo); },
    poner(x: number, z: number, rumbo: number) { quien.plantar(x, z, rumbo); manos.olvida(); brazos.olvida(); vista.poner(rumbo); corte = true; },
    paso, pintar(dt: number) { paso(dt); if (ritmo.paso(dt)) encuadrar(); dibujar(); },
    /** A free look, for tests and pictures: from `o` to `h`, in metres of the room. */
    mirar(o: readonly [number, number, number], h: readonly [number, number, number], fov = 50) { camara.position.set(...o); camara.lookAt(...h); camara.fov = fov; camara.updateProjectionMatrix(); camara.updateMatrixWorld(true); dibujar(); },
    banco: { afuera, adentro, tablero, enseres, estructura, camara, renderer, escena, tinta, luz, lamparas, quien, persona, material, esclusa, polvo, acciones, vista },
    dispose() { observador.disconnect(); persona.dispose(); for (const x of propios) x.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); }, reducir,
  };
}
