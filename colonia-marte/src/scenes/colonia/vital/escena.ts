/** Life support, played with the body: the metal room with the machines that give back water and air, the loose hose she joins and the tap she opens. */
import { Color, CylinderGeometry, DynamicDrawUsage, FrontSide, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, NoToneMapping, PCFShadowMap, PerspectiveCamera, Scene, SphereGeometry, SpotLight, Vector3, WebGLRenderer } from "three";
import { chocar, VELOCIDAD } from "../../jezero/recorrido";
import { alLugar, Ritmo, Tinta } from "../../llegada/ilustracion";
import { grano } from "../../llegada/recursos";
import { Orbita } from "../../personas/orbita";
import { cargarPersona } from "../../personas/persona";
import { Seguidora } from "../../personas/seguir";
import { crearLuz, crearPintura, tela } from "../comun/pintura";
import { en, Obra } from "../entrada/obra";
import { ManosSuaves } from "../manos";
import { Acciones, type SucesoAccion } from "./acciones";
import { cuarto, LAMPARA } from "./cuarto";
import { avanzar, conectado, corre, crearEstado, MUESTRA, type Vista } from "./estado";
import { aire, borde, camino } from "./lugar";
import { crearManos } from "./manos";
import { BOLSA_SAL, FILTRO_AIRE, maquinas, MIRILLAS, PILOTOS, VISOR_O2 } from "./maquinas";
import { ALTO, enRack, EQUIPOS, SITIOS, type Cosa, type Equipo } from "./medidas";
import { tubos } from "./tubos";

export type SucesoVital = SucesoAccion | "paso";
/** `ocurre` tells what is heard and what is done: a coupling that locks, a tap, a step. */
export async function crearVital(contenedor: HTMLElement, reducir: boolean, ocurre: (s: SucesoVital) => void = () => {}) {
  const persona = await cargarPersona("exploradora");
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.domElement.setAttribute("aria-hidden", "true"); contenedor.append(renderer.domElement);
  const escena = new Scene(), camara = new PerspectiveCamera(58, 1, .04, 30), propios: { dispose(): void }[] = [], guardar = <T extends { dispose(): void }>(x: T): T => { propios.push(x); return x; };
  const luz = crearLuz(guardar(grano())), material = crearPintura(luz, guardar), tinta = guardar(new Tinta(luz.uGrano.value)), ritmo = new Ritmo();
  tinta.clima({ tinte: [1, 1, 1], saturacion: 1.03, luz: .92, lejos: [7, 28] }); tinta.rincon.value = .9; luz.uSat.value = 1.03;
  luz.uTinte.value.set(1.04, 1, .96); luz.uLuz.value = .92; luz.uCalida.value = .35;

  // --- light: the two pairs of strips of the ceiling, as one lamp for each half of the room ----------------------------
  const focos = LAMPARA.z.map((z) => { const l = new SpotLight("#ffe6c6", 11, 0, 1.36, .65, 1.25); l.position.set(0, ALTO - .12, z * .8); l.target.position.set(0, 0, z * 1.15); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = .1; l.shadow.camera.far = 4.6; l.shadow.bias = -.0015; l.shadow.normalBias = .014; l.shadow.radius = 3; escena.add(alLugar(l), l.target); return l; });
  escena.add(alLugar(new HemisphereLight("#dcd6d2", "#806a5e", 1.95)));
  const tubito = guardar(new CylinderGeometry(.032, .032, .86, 14).rotateX(Math.PI / 2)), brillo = guardar(new MeshBasicMaterial({ color: "#fff1d4" }));
  for (const x of [-LAMPARA.x, LAMPARA.x]) for (const z of LAMPARA.z) { const t = new Mesh(tubito, brillo); t.position.set(x, LAMPARA.y, z); escena.add(alLugar(t)); }

  // --- pieces ---------------------------------------------------------------------------------------------------------
  const obra = new Obra(); cuarto(obra); maquinas(obra); tubos(obra); const fijo = obra.malla(material, guardar);
  // First only its depth: walls behind walls are then never painted.
  const previa = new Mesh(fijo.geometry, guardar(new MeshBasicMaterial({ colorWrite: false }))); previa.renderOrder = -2; fijo.add(previa);
  fijo.renderOrder = 1;
  const liso = (color: string) => guardar(new MeshBasicMaterial({ color }));
  const manos = crearManos(material, liso("#3fb2ee"), guardar), raiz = new Group(); raiz.add(fijo, manos.raiz); escena.add(alLugar(raiz));

  // --- what shows how the colony is doing ------------------------------------------------------------------------------
  const columna = guardar(new CylinderGeometry(1, 1, 1, 18).translate(0, .5, 0)), disco = guardar(new CylinderGeometry(1, 1, 1, 18));
  const niveles = MIRILLAS.map((m) => { const c = new Mesh(columna, liso(m.color)), tapa = new Mesh(disco, liso("#e4f4fb")), p = enRack(m.equipo, m.u, m.y0, m.f); c.position.set(...p); tapa.position.set(...p); tapa.scale.set(m.r * 1.04, .008, m.r * 1.04); escena.add(c, tapa); return { c, tapa, m }; });
  // The bag of the brine: a pillow of clear film between welded flaps, hung by two eyelets, with its spout below. It swells as it fills.
  const cuero = new SphereGeometry(1, 32, 22); { const p = cuero.getAttribute("position"), cuadra = (v: number) => Math.sign(v) * Math.abs(v) ** .65; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), pliegue = 1 + (.16 * Math.sin(x * 8 + y * 5) * Math.cos(y * 9 - x * 3) + .10 * Math.sin(y * 17)) * Math.abs(z); p.setXYZ(i, cuadra(x) * (.9 + .08 * -y), cuadra(y), z * pliegue * (1.1 - .35 * y)); } cuero.computeVertexNormals(); }
  const bolsa = new Obra().pon(cuero, { color: "#b58a63", brillo: .85 }).malla(material, guardar), bs = BOLSA_SAL, colgada = new Group(), bordes = new Obra();
  for (const x of [-.122, .122]) bordes.pon(new CylinderGeometry(.007, .007, .33, 8), { color: "#c6cfcc", brillo: .6 }, en(x, 0, 0));
  for (const y of [-.17, .17]) bordes.pon(new CylinderGeometry(.009, .009, .26, 8), { color: "#c6cfcc", brillo: .6 }, en(0, y, 0, 0, 0, Math.PI / 2));
  for (const x of [-.09, .09]) bordes.pon(new CylinderGeometry(.008, .008, .05, 8), { color: "#8d8f96", metal: 1, brillo: .7 }, en(x, .19, 0));
  bordes.pon(new CylinderGeometry(.022, .026, .05, 12), { color: "#b08a4a", metal: 1, brillo: .7 }, en(0, -.19, .004));
  colgada.position.set(...enRack(bs.equipo, bs.u, bs.y, bs.f)); colgada.rotation.y = -EQUIPOS[bs.equipo].lado * Math.PI / 2; colgada.add(bolsa, bordes.malla(material, guardar)); escena.add(alLugar(colgada));
  const sucio = [new Color("#ece6d2"), new Color("#6a4a36")] as const, filtro = new Obra(); for (let k = -4; k <= 4; k++) filtro.pon(new CylinderGeometry(.013, .013, .19, 6), tela("#ffffff"), en(k * .0135, 0, k % 2 ? .006 : 0));
  const gFiltro = filtro.malla(guardar(liso("#ffffff")), guardar).geometry, mFiltro = liso("#ece6d2"), cartucho = new Mesh(gFiltro, mFiltro); cartucho.position.set(...enRack(FILTRO_AIRE.equipo, FILTRO_AIRE.u, FILTRO_AIRE.y, FILTRO_AIRE.f)); cartucho.rotation.y = -EQUIPOS[FILTRO_AIRE.equipo].lado * Math.PI / 2; escena.add(alLugar(cartucho));
  const pompas = new InstancedMesh(guardar(new SphereGeometry(1, 8, 6)), liso("#bfe8ff"), 16), uno = new Matrix4(); pompas.instanceMatrix.setUsage(DynamicDrawUsage); pompas.frustumCulled = false; escena.add(alLugar(pompas));
  const punto = guardar(new SphereGeometry(.018, 14, 10)), pilotos = PILOTOS.map((p) => { const m = liso("#444444"), x = new Mesh(punto, m); x.position.set(...enRack(p.equipo, p.u, p.y, .012)); escena.add(alLugar(x)); return { m, que: p.que }; });

  // --- the child ------------------------------------------------------------------------------------------------------
  const quien = persona.c, l = persona.luz;
  quien.suelo = () => 0; quien.plantar(0, 1.7, 0); quien.ocurre = (s) => { if (s === "paso") ocurre("paso"); };
  const nada = guardar(new MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: FrontSide })), sombras = persona.sombra(nada);
  for (const { malla } of sombras) { malla.castShadow = true; malla.frustumCulled = malla.matrixAutoUpdate = false; escena.add(alLugar(malla));
    // They are there for the shadow maps alone: in the picture itself they take no points.
    malla.onBeforeRender = (_r, _e, _c, g) => { g.setDrawRange(0, 0); }; malla.onAfterRender = (_r, _e, _c, g) => { g.setDrawRange(0, Infinity); }; }
  escena.add(persona.raiz);
  l.sol.value.setRGB(1.16, 1.02, .86); l.cielo.value.setRGB(.50, .48, .52); l.suelo.value.setRGB(.34, .28, .28); l.contra.value.setRGB(.64, .58, .52);

  function encuadrar() {
    const w = contenedor.clientWidth || 1, h = contenedor.clientHeight || 1, d = Math.min(devicePixelRatio, ritmo.nivel === 2 ? 2 : 1.25);
    renderer.setPixelRatio(d); renderer.setSize(w, h, false); tinta.medir(w, h, d); luz.uTrama.value = 3.5 * h * d / 1080; camara.aspect = w / h; camara.updateProjectionMatrix();
  }
  const observador = new ResizeObserver(encuadrar); observador.observe(contenedor); encuadrar();

  // --- the machines and her hands -------------------------------------------------------------------------------------
  const estado = crearEstado(), acciones = new Acciones(quien, estado, (s) => ocurre(s)), suaves = new ManosSuaves(quien);
  let vista_: Vista = { ...MUESTRA }, deJuego = false, reloj = 0;
  function poner(dt: number) {
    const v = vista_; reloj += dt;
    // Without the game, the water that runs is seen to pass from one tank to the other.
    if (!deJuego && corre(estado) && estado.agua >= 1) { const d = Math.min(dt * .006, v.nivelUsada, 1 - v.nivelLimpia); v.nivelUsada -= d; v.nivelLimpia += d; }
    for (const { c, tapa, m } of niveles) { const n = Math.min(1, Math.max(0, v[m.clave])), h = (m.y1 - m.y0) * n; c.scale.set(m.r, Math.max(.001, h), m.r); tapa.position.y = m.y0 + h; c.visible = n > .005; }
    const s = Math.min(1, Math.max(0, v.bolsaSalmuera)); bolsa.scale.set(.11 + .008 * s, .16, .018 + .072 * s);
    mFiltro.color.copy(sucio[0]).lerp(sucio[1], Math.min(1, Math.max(0, v.filtroAire)));
    const cuantas = Math.round(pompas.instanceMatrix.count * Math.min(1, Math.max(0, v.burbujas)));
    for (let i = 0; i < cuantas; i++) { const k = (i * .618 + reloj * (.32 + .05 * (i % 3))) % 1, r = .006 + .004 * (i % 3), [x, y, z] = enRack(VISOR_O2.equipo, VISOR_O2.u + .018 * Math.sin(i * 2.7 + reloj * 3), VISOR_O2.y0 + (VISOR_O2.y1 - VISOR_O2.y0) * k, VISOR_O2.f); pompas.setMatrixAt(i, uno.makeScale(r, r, r).setPosition(x, y, z)); }
    pompas.count = cuantas; pompas.instanceMatrix.needsUpdate = true;
    for (const p of pilotos) p.m.color.set(p.que === "corre" ? (corre(estado) ? "#5ce08a" : "#41464c") : v.faltaElectricidad ? "#ff5a3c" : "#5ce08a");
    manos.poner(estado, dt);
  }

  // --- walking and camera ---------------------------------------------------------------------------------------------
  const vista = new Seguidora(), quiere = new Vector3(), pide = new Vector3(), pecho = new Vector3(), ojo = new Vector3(), sitio = new Vector3(), mira = new Vector3(0, 0, -1), atras = new Vector3(), aux = new Vector3(), obraOjo = new Vector3(), obraMira = new Vector3(), meta = new Vector3(), metaM = new Vector3();
  const orbita = new Orbita((p, q, r) => camino(p, q, r, aire), aire, ALTO - .32), detras = (r: number) => orbita.hay(pecho, r, 1.6), suave = (t: number) => t * t * (3 - 2 * t);
  let anda = false, corte = true, enObra = 0, antes: Cosa | null = null;
  // At work she is seen over her shoulder, from the side that leaves her hands clear; with the tap open, the camera steps back to the water.
  const TOMAS: Record<Cosa, [Vector3, Vector3]> = { tubo: [new Vector3(-.50, 1.10, -1.38), new Vector3(-1.18, .63, -.62)], llave: [new Vector3(-.46, 1.16, -.60), new Vector3(-1.22, .66, .04)] };
  const AGUA_VISTA: [Vector3, Vector3] = [new Vector3(-.10, 1.28, -.30), new Vector3(-1.25, .74, -.36)];
  function filmar(dt: number) {
    pecho.copy(quien.pos).setY(quien.pos.y + .20).lerp(quien.alMundo(aux.copy(quien.e.P("cabeza"))), .66);
    if (corte) orbita.cortar(); vista.seguir(dt, quien.rumbo, anda, false, detras);
    const r = vista.rumbo, cerca = orbita.paso(dt, pecho, r, vista.velocidad, camara.aspect < 1 ? 2.0 : 1.6, sitio); atras.set(Math.sin(r), 0, Math.cos(r)); ojo.copy(sitio);
    aux.copy(pecho).setY(pecho.y - .10).addScaledVector(atras, -1 * (1 - cerca * .6)).sub(ojo).normalize(); mira.lerp(aux, corte || reducir ? 1 : 1 - Math.exp(-dt * 9)).normalize(); corte = false;
    const cosa = acciones.uso, trabaja = cosa !== null && acciones.fase !== "va";
    if (trabaja) {
      const agua = cosa === "llave" && acciones.pone && acciones.fase !== "gira", [o, m] = agua ? AGUA_VISTA : TOMAS[cosa!];
      meta.copy(o); metaM.copy(m); if (antes !== cosa || enObra < .02) { obraOjo.copy(meta); obraMira.copy(metaM); antes = cosa; }
      const k = reducir ? 1 : 1 - Math.exp(-dt * 2.2); obraOjo.lerp(meta, k); obraMira.lerp(metaM, k);
    }
    enObra = Math.min(1, Math.max(0, enObra + dt * 1.2 * (trabaja ? 1 : -1))); if (reducir) enObra = +trabaja;
    aux.copy(ojo).add(mira); if (enObra > 0) { const k = suave(enObra); ojo.lerp(obraOjo, k); aux.lerp(obraMira, k); }
    camara.position.copy(ojo); camara.lookAt(aux);
  }
  let vez = 0;
  function paso(dt: number) {
    acciones.dejar(dt, anda); quien.mira.set(0, -.03, -1); pide.copy(quiere); if (acciones.ocupada) pide.set(0, 0, 0); const encara = acciones.antes(dt, pide); suaves.paso(dt);
    const x0 = quien.pos.x, z0 = quien.pos.z; quien.avanzar(dt, pide, encara);
    chocar(quien.pos, [], borde, []); if (Math.hypot(quien.pos.x - x0 - quien.vel.x * dt, quien.pos.z - z0 - quien.vel.z * dt) > 1e-4) quien.frenada(x0, z0, dt);
    // Shadows are drawn anew one lamp at a time.
    vez ^= 1; focos.forEach((s, i) => { s.shadow.autoUpdate = false; if (vez === i || corte) s.shadow.needsUpdate = true; });
    // The light on her comes from the ceiling, a little from the aisle.
    aux.set(-quien.pos.x * .7, 1.6, -quien.pos.z * .15).normalize(); l.uSol.value.copy(aux); l.uTras.value.set(-aux.x, .45, -aux.z - .3).normalize();
    avanzar(estado, dt, acciones.tiene); persona.aplicar(dt); poner(dt); filmar(dt);
  }
  function dibujar() {
    persona.raiz.updateMatrixWorld(true); for (const { malla, de } of sombras) if (de) { malla.matrix.copy(de.matrixWorld); malla.matrixWorldNeedsUpdate = true; }
    quien.pies.forEach((p, i) => (i ? tinta.pieB : tinta.pieA).set(p.tobillo.x, p.tobillo.y - .06, p.tobillo.z));
    if (ritmo.nivel === 0) { camara.layers.enableAll(); renderer.render(escena, camara); } else tinta.pintar(renderer, escena, camara);
  }
  poner(0);
  return {
    /** `x` to the right and `y` ahead, from -1 to 1. */
    caminar(x: number, y: number) { const d = vista.leer(x, y); anda = Math.hypot(d.x, d.y) > .12; quiere.set(d.x, 0, -d.y); if (quiere.lengthSq() > 1) quiere.normalize(); quiere.multiplyScalar(VELOCIDAD); },
    saltar() { if (!acciones.ocupada) quien.saltar(); },
    /** The hose or the tap, whichever is at hand, or null. */
    aMano: (): Cosa | null => acciones.aMano(),
    /** Does it, or undoes it. Once more, or walking away, leaves it. */
    usar() { acciones.usar(); },
    /** Puts in the numbers of the game (`vistaVital`). If it says the pipes carry water, hose and tap are shown joined and open. */
    mostrar(v: Vista) { deJuego = true; vista_ = { ...v }; if (v.tubosConAgua && !acciones.ocupada) { estado.toma = estado.giro = estado.llave = 1; } },
    estado: () => ({ ...estado, conectado: conectado(estado), tubosConAgua: corre(estado), vista: { ...vista_ }, uso: acciones.uso, fase: acciones.fase, x: quien.pos.x, z: quien.pos.z, rumbo: quien.rumbo }),
    poner(x: number, z: number, rumbo: number) { quien.plantar(x, z, rumbo); suaves.olvida(); vista.poner(rumbo); corte = true; },
    paso, pintar(dt: number) { paso(dt); dibujar(); },
    /** A free look, for tests and pictures: from `o` to `h`, in metres of the room. */
    mirar(o: readonly [number, number, number], h: readonly [number, number, number], fov = 50) { camara.position.set(...o); camara.lookAt(...h); const antes = camara.fov; camara.fov = fov; camara.updateProjectionMatrix(); camara.updateMatrixWorld(true); dibujar(); camara.fov = antes; camara.updateProjectionMatrix(); },
    banco: { camara, renderer, escena, tinta, luz, focos, quien, persona, material, acciones, vista, estado, fijo, SITIOS, equipos: Object.keys(EQUIPOS) as Equipo[] },
    dispose() { observador.disconnect(); persona.dispose(); for (const x of [...propios, ...focos]) x.dispose(); renderer.dispose(); renderer.domElement.remove(); }, reducir,
  };
}
