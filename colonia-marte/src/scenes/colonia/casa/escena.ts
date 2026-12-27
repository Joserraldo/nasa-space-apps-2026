/** The house of the colony from inside, played with the body: she draws the curtain of her bunk, changes the light, shuts the window and feels for the air. */
import { LITERAS } from "./medidas";
import { Color, CylinderGeometry, DoubleSide, FrontSide, Group, HemisphereLight, Matrix4, Mesh, MeshBasicMaterial, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, ShaderMaterial, SpotLight, Vector3, WebGLRenderer } from "three";
import { chocar, VELOCIDAD } from "../../jezero/recorrido";
import { alLugar, Ritmo, Tinta } from "../../llegada/ilustracion";
import { grano } from "../../llegada/recursos";
import { Orbita } from "../../personas/orbita";
import { cargarPersona } from "../../personas/persona";
import { Seguidora } from "../../personas/seguir";
import { crearExterior } from "../entrada/exterior";
import { Obra } from "../entrada/obra";
import { ManosSuaves } from "../manos";
import { Acciones, type Cosa, type SucesoAccion } from "./acciones";
import { altoLampara, casco, LAMPARAS } from "./casco";
import { crearCortinas } from "./cortinas";
import { Rejilla, enseres, perilla, ponerTapa, tapa } from "./enseres";
import { avanzar, crearEstado } from "./estado";
import { literas } from "./literas";
import { aire, borde, camino, MUEBLES } from "./lugar";
import { crearLuz, crearPintura } from "./pintura";

export type SucesoCasa = SucesoAccion | "paso";
const DIA = { tinte: [.98, 1.0, 1.08], luz: .86, foco: "#f0f4ff", fuerza: 7.5, cielo: "#dfe6f2", suelo: "#8a7a70", ambiente: 1.55, tubo: "#f4f8ff" } as const;
const TARDE = { tinte: [1.14, .94, .84], luz: .94, foco: "#ffb46c", fuerza: 7.2, cielo: "#c98a62", suelo: "#5a382c", ambiente: 1.30, tubo: "#ffb45e" } as const;

/** `ocurre` tells what is heard and what is done: a curtain, the louvres, a step. */
export async function crearCasa(contenedor: HTMLElement, reducir: boolean, ocurre: (s: SucesoCasa) => void = () => {}) {
  const persona = await cargarPersona("exploradora");
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.domElement.setAttribute("aria-hidden", "true"); contenedor.append(renderer.domElement);
  const escena = new Scene(), camara = new PerspectiveCamera(58, 1, .04, 60), propios: { dispose(): void }[] = [], guardar = <T extends { dispose(): void }>(x: T): T => { propios.push(x); return x; };
  const luz = crearLuz(guardar(grano())), material = crearPintura(luz, guardar), pano = crearPintura(luz, guardar, true), tinta = guardar(new Tinta(luz.uGrano.value)), ritmo = new Ritmo();
  tinta.clima({ tinte: [1, 1, 1], saturacion: 1.03, luz: .9, lejos: [6, 26] }); tinta.rincon.value = .9; luz.uSat.value = 1.03;

  // --- light: two long lamps along the crown and what they leave on the walls ------------------------------------------
  const focos = LAMPARAS.map(({ z }) => { const l = new SpotLight("#ffffff", 8, 0, 1.38, .7, 1.4); l.position.set(0, altoLampara - .06, z); l.target.position.set(0, 0, z); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = .1; l.shadow.camera.far = 4; l.shadow.bias = -.0015; l.shadow.normalBias = .014; l.shadow.radius = 3; escena.add(alLugar(l), l.target); return l; });
  const cielo = new HemisphereLight("#ffffff", "#888888", 1.5); escena.add(alLugar(cielo));
  const tubos = guardar(new MeshBasicMaterial({ color: DIA.tubo }));
  { const g = new Obra(); for (const { z } of LAMPARAS) g.pon(cilindro(.055, .56), { color: "#ffffff" }, giroZ(z)); const m = g.malla(tubos, guardar); tubos.vertexColors = false; m.castShadow = false; escena.add(alLugar(m)); }

  // --- pieces ---------------------------------------------------------------------------------------------------------
  const obra = new Obra(); casco(obra); literas(obra); enseres(obra);
  const rejilla = new Rejilla(obra, material, pano, guardar), fijo = obra.malla(material, guardar);
  // First only its depth: walls behind walls are then never painted.
  const fondo = guardar(new MeshBasicMaterial({ colorWrite: false })), previa = new Mesh(fijo.geometry, fondo); previa.renderOrder = -2; fijo.add(previa);
  const cortinas = crearCortinas(pano, material, guardar), tapaD = tapa(material, guardar), tapaI = tapa(material, guardar), llave = perilla(material, guardar);
  // The curtains fill much of the picture: their depth goes first too.
  const fondoDoble = guardar(new MeshBasicMaterial({ colorWrite: false, side: DoubleSide }));
  for (const c of cortinas) { const d = new Mesh(c.hoja.geometry, fondoDoble); d.renderOrder = -2; d.frustumCulled = false; c.hoja.add(d); }
  const raiz = new Group(); raiz.add(fijo, rejilla.raiz, tapaD, tapaI, llave, ...cortinas.map((c) => c.raiz)); escena.add(alLugar(raiz)); ponerTapa(tapaI, -1, 0);
  // The window looks a little up: the far rim is brought up into it, as Jezero outside also raises it to be seen. [D]
  const afuera = crearExterior(guardar), pintado = afuera.material as ShaderMaterial; pintado.fragmentShader = pintado.fragmentShader.replace("vec3 r = normalize(vW - cameraPosition);", "vec3 r = normalize(vW - cameraPosition); r.y = r.y - 0.20;"); escena.add(afuera);

  // --- the child ------------------------------------------------------------------------------------------------------
  const quien = persona.c, l = persona.luz;
  quien.suelo = () => 0; quien.plantar(0, 1.25, 0); quien.ocurre = (s) => { if (s === "paso") ocurre("paso"); };
  const nada = guardar(new MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: FrontSide })), sombras = persona.sombra(nada);
  for (const { malla } of sombras) { malla.castShadow = true; malla.frustumCulled = malla.matrixAutoUpdate = false; escena.add(alLugar(malla));
    // They are there for the shadow maps alone: in the picture itself they take no points.
    malla.onBeforeRender = (_r, _e, _c, g) => { g.setDrawRange(0, 0); }; malla.onAfterRender = (_r, _e, _c, g) => { g.setDrawRange(0, Infinity); }; }
  escena.add(persona.raiz);
  l.uSol.value.set(.15, .95, .25).normalize(); l.uTras.value.set(-.3, .5, -.8).normalize();

  function encuadrar() {
    const w = contenedor.clientWidth || 1, h = contenedor.clientHeight || 1, d = Math.min(devicePixelRatio, ritmo.nivel === 2 ? 2 : 1.25);
    renderer.setPixelRatio(d); renderer.setSize(w, h, false); tinta.medir(w, h, d); luz.uTrama.value = 3.5 * h * d / 1080; camara.aspect = w / h; camara.updateProjectionMatrix();
  }
  const observador = new ResizeObserver(encuadrar); observador.observe(contenedor); encuadrar();

  // --- what it is set to and her hands --------------------------------------------------------------------------------
  const estado = crearEstado(), acciones = new Acciones(quien, estado, (s) => ocurre(s)), manos = new ManosSuaves(quien);
  const suave = (t: number) => t * t * (3 - 2 * t), a = new Color(), b = new Color();
  const mezcla = (x: string, y: string, k: number, en: Color) => en.copy(a.set(x)).lerp(b.set(y), k);
  let calida = -1;
  function alumbrar() {
    const k = suave(estado.luz.v); luz.uLectura.value = estado.lectura.v;
    if (k === calida) return; calida = k; const m = (x: number, y: number) => x + (y - x) * k;
    luz.uCalida.value = k; luz.uTinte.value.set(m(DIA.tinte[0], TARDE.tinte[0]), m(DIA.tinte[1], TARDE.tinte[1]), m(DIA.tinte[2], TARDE.tinte[2])); luz.uLuz.value = m(DIA.luz, TARDE.luz);
    for (const f of focos) { mezcla(DIA.foco, TARDE.foco, k, f.color); f.intensity = m(DIA.fuerza, TARDE.fuerza); }
    mezcla(DIA.cielo, TARDE.cielo, k, cielo.color); mezcla(DIA.suelo, TARDE.suelo, k, cielo.groundColor); cielo.intensity = m(DIA.ambiente, TARDE.ambiente); mezcla(DIA.tubo, TARDE.tubo, k, tubos.color);
    l.sol.value.setRGB(m(1.12, 1.18), m(1.10, .78), m(1.08, .50)); l.cielo.value.setRGB(m(.55, .46), m(.56, .30), m(.66, .30)); l.suelo.value.setRGB(m(.40, .30), m(.34, .18), m(.34, .15)); l.contra.value.setRGB(m(.60, .80), m(.66, .46), m(.74, .28));
    llave.rotation.x = -.8 + 1.6 * k;
  }
  function mostrar(dt: number) {
    estado.cortinas.forEach((c, i) => cortinas[i]!.poner(c.v, dt)); ponerTapa(tapaD, 1, estado.tapa.v); rejilla.poner(estado.rejilla.v, dt); alumbrar();
    llave.rotation.x = -.8 + 1.6 * estado.luz.v;
  }

  // --- walking and camera ---------------------------------------------------------------------------------------------
  const vista = new Seguidora(), quiere = new Vector3(), pide = new Vector3(), pecho = new Vector3(), ojo = new Vector3(), sitio = new Vector3(), mira = new Vector3(0, 0, -1), atras = new Vector3(), aux = new Vector3();
  const orbita = new Orbita((p, q, r) => camino(p, q, r, aire), aire, 1.95), detras = (r: number) => orbita.hay(pecho, r, 1.7);
  const pasilloOjo = new Vector3(), pasilloMira = new Vector3(); let enPasillo = 0;
  let anda = false, corte = true, rodea = 0, lado = 1, antes: Cosa | null = null, vuelta2 = 0;
  function filmar(dt: number) {
    pecho.copy(quien.pos).setY(quien.pos.y + .20).lerp(quien.alMundo(aux.copy(quien.e.P("cabeza"))), .66);
    if (corte) orbita.cortar(); vista.seguir(dt, quien.rumbo, anda || acciones.ocupada, false, detras);
    // Working with her hands, it goes to the side with more room: what matters is what they do.
    const uso = acciones.uso; if (uso && uso !== antes) lado = orbita.hay(pecho, quien.rumbo + 1.25, 1.7) > orbita.hay(pecho, quien.rumbo - 1.25, 1.7) ? 1 : -1; antes = uso;
    rodea += ((uso ? (uso === "rejilla" ? .75 : uso.startsWith("cortina") ? 1.3 : .95) * lado : 0) - rodea) * Math.min(1, dt * 1.8);
    const r = vista.rumbo + rodea, largo = camara.aspect < 1 ? 2.0 : 1.7, cerca = orbita.paso(dt, pecho, r, vista.velocidad, largo, sitio); atras.set(Math.sin(r), 0, Math.cos(r)); ojo.copy(sitio);
    aux.copy(pecho).setY(pecho.y - .10).addScaledVector(atras, -(uso ? .25 : 1.0) * (1 - cerca * .6)).sub(ojo).normalize(); mira.lerp(aux, corte || reducir ? 1 : 1 - Math.exp(-dt * 9)).normalize(); corte = false;
    // At a bunk there is no room behind her: it is seen along the aisle, from her own height.
    const i = uso?.startsWith("cortina") ? +uso.slice(7) : uso === "lectura" ? 0 : -1, l = LITERAS[i];
    if (l) { const c = (l.z0 + l.z1) / 2, s = c > 0 ? -1 : 1; pasilloOjo.set(-l.lado * .52, 1.42, c + s * 1.72); pasilloMira.set(l.lado * .62, .80, c); }
    enPasillo += ((l ? 1 : 0) - enPasillo) * (reducir ? 1 : Math.min(1, dt * 2.6)); if (enPasillo < .002) enPasillo = 0;
    aux.copy(ojo).add(mira); if (enPasillo > 0) { const k = suave(enPasillo); ojo.lerp(pasilloOjo, k); aux.lerp(pasilloMira, k); }
    camara.position.copy(ojo); camara.lookAt(aux);
  }
  function paso(dt: number) {
    acciones.dejar(dt, anda); quien.mira.set(0, -.03, -1); pide.copy(quiere); if (acciones.ocupada) pide.set(0, 0, 0); const encara = acciones.antes(dt, pide); manos.paso(dt);
    const x0 = quien.pos.x, z0 = quien.pos.z; quien.avanzar(dt, pide, encara);
    chocar(quien.pos, [], borde, MUEBLES); if (Math.hypot(quien.pos.x - x0 - quien.vel.x * dt, quien.pos.z - z0 - quien.vel.z * dt) > 1e-4) quien.frenada(x0, z0, dt);
    // Shadows are drawn anew every other picture, one lamp at a time.
    vuelta2 ^= 1; focos.forEach((s, i) => { s.shadow.autoUpdate = false; if (vuelta2 === i || corte) s.shadow.needsUpdate = true; });
    avanzar(estado, dt); persona.aplicar(dt); mostrar(dt); filmar(dt);
  }
  function dibujar() {
    persona.raiz.updateMatrixWorld(true); for (const { malla, de } of sombras) if (de) { malla.matrix.copy(de.matrixWorld); malla.matrixWorldNeedsUpdate = true; }
    quien.pies.forEach((p, i) => (i ? tinta.pieB : tinta.pieA).set(p.tobillo.x, p.tobillo.y - .06, p.tobillo.z));
    if (ritmo.nivel === 0) { camara.layers.enableAll(); renderer.render(escena, camara); } else tinta.pintar(renderer, escena, camara);
  }
  mostrar(0);
  return {
    /** `x` to the right and `y` ahead, from -1 to 1. */
    caminar(x: number, y: number) { const d = vista.leer(x, y); anda = Math.hypot(d.x, d.y) > .12; quiere.set(d.x, 0, -d.y); if (quiere.lengthSq() > 1) quiere.normalize(); quiere.multiplyScalar(VELOCIDAD); },
    saltar() { if (!acciones.ocupada) quien.saltar(); },
    /** What is at hand and can be used, or null. */
    aMano: (): Cosa | null => acciones.aMano(),
    /** Does it. Once more, or walking away, leaves it. */
    usar() { acciones.usar(); },
    estado: () => ({ cortinas: estado.cortinas.map((c) => c.v), tapa: estado.tapa.v, luz: estado.luz.v, lectura: estado.lectura.v, rejilla: estado.rejilla.v, cinta: rejilla.caida, uso: acciones.uso, fase: acciones.fase, x: quien.pos.x, z: quien.pos.z, rumbo: quien.rumbo }),
    poner(x: number, z: number, rumbo: number) { quien.plantar(x, z, rumbo); manos.olvida(); vista.poner(rumbo); corte = true; },
    paso, pintar(dt: number) { paso(dt); dibujar(); },
    /** A free look, for tests and pictures: from `o` to `h`, in metres of the room. */
    mirar(o: readonly [number, number, number], h: readonly [number, number, number], fov = 50) { camara.position.set(...o); camara.lookAt(...h); camara.fov = fov; camara.updateProjectionMatrix(); camara.updateMatrixWorld(true); dibujar(); },
    banco: { camara, renderer, escena, tinta, luz, focos, quien, persona, material, acciones, vista, ajustes: estado, cortinas, fijo },
    dispose() { observador.disconnect(); persona.dispose(); for (const x of [...propios, ...focos]) x.dispose(); renderer.dispose(); renderer.domElement.remove(); }, reducir,
  };
}
const cilindro = (r: number, largo: number): CylinderGeometry => new CylinderGeometry(r, r, largo, 14);
const giroZ = (z: number): Matrix4 => new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, altoLampara - .01, z);
