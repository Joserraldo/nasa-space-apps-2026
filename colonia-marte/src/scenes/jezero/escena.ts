/**
 * The exterior of Jezero, to be walked freely (chapter 2). Volumes are still plain; colour, sky and finish are in acuarela.ts.
 * Three places can be seen from the start: the flat plain, the rover and the south wall.
 */
import { FogExp2, FrontSide, HemisphereLight, Mesh, MeshBasicMaterial, NoToneMapping, BasicShadowMap, PerspectiveCamera, Scene, SphereGeometry, Vector3, WebGLRenderer } from "three";
import demURL from "../../../data/terrain/jezero-elevation.bin?url";
import { decodeJezeroDEM } from "../../environment/dem";
import { alLugar, Ritmo, Tinta } from "../llegada/ilustracion";
import { grano } from "../llegada/recursos";
import { cargarPersona } from "../personas/persona";
import { Seguidora } from "../personas/seguir";
import { CLIMA_JEZERO, COLOR, crearCielo, crearLuz, crearPintura, SOL } from "./acuarela";
import { Arena, queCae } from "./arena";
import { SolDeJezero } from "./sombra";
import { Huellas } from "./huellas";
import { Grava } from "./grava";
import { losas, sobreLosas } from "./losas";
import { chocar, INICIO, RUMBO_INICIO, SITIO_IDS, SITIOS, VELOCIDAD, type SitioId } from "./recorrido";
import { borde, leer, rejilla, rocas } from "./terreno";
import { campo, lejania, pedregal, rover } from "./volumenes";

/** Metres behind her, and across so she does not hide what is ahead. */
const DETRAS = 3.7, AL_LADO = .85;
export type SucesoJezero = "paso";

export async function crearJezero(contenedor: HTMLElement, reducir: boolean, ocurre: (s: SucesoJezero) => void = () => {}) {
  const [persona, dem] = await Promise.all([
    cargarPersona("exploradora", { traje: true }),
    fetch(demURL).then((r) => { if (!r.ok) throw new Error(`Jezero elevation: ${r.status}`); return r.arrayBuffer(); }).then(decodeJezeroDEM),
  ]);
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = BasicShadowMap;
  renderer.shadowMap.autoUpdate = true;
  renderer.domElement.setAttribute("aria-hidden", "true");
  contenedor.append(renderer.domElement);
  const escena = new Scene(), camara = new PerspectiveCamera(44, 1, .08, 1400), propios: { dispose(): void }[] = [];
  const guardar = <T extends { dispose(): void }>(x: T): T => { propios.push(x); return x; };
  const sol = new SolDeJezero(SOL), huellas = new Huellas(-9.5, 5, 13), grava = guardar(new Grava(renderer)), luz = { ...crearLuz(guardar(grano())), ...sol.uniformes, ...huellas.uniformes, ...grava.uniformes, uHaciaSolG: { value: SOL } }, pintura = crearPintura(guardar, luz), tinta = guardar(new Tinta(luz.uGrano.value)), ritmo = new Ritmo();
  tinta.clima(CLIMA_JEZERO);
  tinta.rincon.value = 1;
  escena.fog = new FogExp2(COLOR.aire, .0021);

  // --- light: a warm key and a cold fill; shade is violet, never black ---------------------------------------
  sol.poner(escena, alLugar);
  escena.add(alLugar(new HemisphereLight("#b4aad0", "#8a5c48", 1.8)));
  const cielo = new Mesh(guardar(new SphereGeometry(1200, 32, 20)), guardar(crearCielo(luz)));
  cielo.renderOrder = -1;
  escena.add(alLugar(cielo));

  // --- volumes -------------------------------------------------------------------------------------------------
  const y = rejilla(), suelo = (x: number, z: number) => leer(y, x, z), piedras = rocas(), solidas = piedras.filter((r) => r.choca);
  const polvo = pintura(COLOR.polvo, "suelo");
  escena.add(...[campo(y, polvo, guardar), lejania(dem, pintura(COLOR.polvo, "lejos"), guardar), pedregal(piedras, suelo, pintura(COLOR.basalto, "roca", true), guardar), losas(suelo, pintura(COLOR.losa, "losa"), guardar), rover(suelo, pintura(COLOR.rover), guardar)].map(alLugar));

  const arena = new Arena(pintura("#ffffff"), sobreLosas(suelo), guardar);
  escena.add(alLugar(arena.malla));

  // --- the child --------------------------------------------------------------------------------------------------
  const quien = persona.c, l = persona.luz;
  quien.suelo = suelo;
  quien.pos.y = suelo(...INICIO);
  quien.plantar(...INICIO, RUMBO_INICIO);
  let volaban: boolean[] = [];
  quien.ocurre = (s) => {
    if (s !== "paso") return;
    const pie = queCae(volaban, quien.pies);
    if (pie) huellas.bota(pie.ancla.x, pie.ancla.z, quien.rumbo);
    if (pie && !reducir) arena.pisar(pie.ancla.x, pie.ancla.y, pie.ancla.z, quien.rumbo);
    ocurre("paso");
  };
  l.uSol.value.copy(SOL);
  l.uTras.value.set(-SOL.x, .3, -SOL.z).normalize();
  l.sol.value.setRGB(1.45, 1.02, .76);
  l.cielo.value.setRGB(.56, .46, .66);
  l.suelo.value.setRGB(.48, .31, .32);
  l.contra.value.setRGB(1.2, .9, .8);
  // She is drawn after the finish, in her own layer; what throws her shadow stays, unseen, with the scenery.
  const nada = guardar(new MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: FrontSide })), sombras = persona.sombra(nada);
  for (const { malla } of sombras) { malla.castShadow = true; malla.frustumCulled = malla.matrixAutoUpdate = false; escena.add(alLugar(malla)); }
  escena.add(persona.raiz);

  // --- camera ------------------------------------------------------------------------------------------------------
  const vista = new Seguidora(), ojo = new Vector3(), mira = new Vector3(), ojoMeta = new Vector3(), miraMeta = new Vector3(), atras = new Vector3(), aux = new Vector3(), quiere = new Vector3();
  vista.poner(RUMBO_INICIO);
  let corte = true, anda = false, tiempo = 0, paneo = 0, ancho = 44;
  function encuadrar() {
    const w = contenedor.clientWidth || 1, h = contenedor.clientHeight || 1;
    const densidad = Math.min(devicePixelRatio, ritmo.nivel === 2 ? 2 : 1.25);
    renderer.setPixelRatio(densidad);
    renderer.setSize(w, h, false);
    tinta.medir(w, h, densidad);
    luz.uTrama.value = 3.5 * h * densidad / 1080;
    camara.aspect = w / h;
    // Same width of view as the arrival; a narrow screen opens up vertically, within reason.
    ancho = Math.min(72, Math.max(44.1, 2 * Math.atan(Math.tan(35.75 * Math.PI / 180) / camara.aspect) * 180 / Math.PI));
    camara.fov = ancho;
    camara.updateProjectionMatrix();
    // The three places take 60 degrees. Where they do not fit, the view passes over them once.
    const cabe = 2 * Math.atan(Math.tan(ancho * Math.PI / 360) * camara.aspect);
    paneo = reducir ? 0 : Math.max(0, 1.36 - cabe) / 2;
  }
  const observador = new ResizeObserver(encuadrar);
  observador.observe(contenedor);
  encuadrar();

  function filmar(dt: number) {
    vista.seguir(dt, quien.rumbo, anda, false);
    if (anda) tiempo = 99;   // the first step ends it
    const barre = tiempo < 7 ? paneo * Math.sin(Math.min(1, tiempo / 7) * Math.PI * 2) : 0, r = vista.rumbo + barre, p = quien.pos;
    atras.set(Math.sin(r), 0, Math.cos(r));
    const lado = camara.aspect < 1 ? AL_LADO * .45 : AL_LADO;
    ojoMeta.copy(p).addScaledVector(atras, DETRAS).add(aux.set(atras.z, 0, -atras.x).multiplyScalar(lado));
    ojoMeta.y = p.y + 1.75;
    // The camera has a body too: it goes over ground and rocks.
    let piso = suelo(ojoMeta.x, ojoMeta.z) + .55;
    for (const o of solidas) if (Math.hypot(o.x - ojoMeta.x, o.z - ojoMeta.z) < o.r + .35) piso = Math.max(piso, suelo(o.x, o.z) + o.r * 1.15 + .3);
    ojoMeta.y = Math.max(ojoMeta.y, piso);
    miraMeta.copy(p).addScaledVector(atras, -7).add(aux.set(atras.z, 0, -atras.x).multiplyScalar(lado * .8));
    miraMeta.y = p.y + .80;
    const k = corte || reducir ? 1 : 1 - Math.exp(-dt * 8);
    corte = false;
    ojo.lerp(ojoMeta, k);
    mira.lerp(miraMeta, k);
    camara.position.copy(ojo);
    camara.lookAt(mira);
  }

  function paso(dt: number) {
    tiempo += dt;
    quien.mira.set(0, -.03, -1);
    volaban = quien.pies.map((p) => p.vuela);
    quien.avanzar(dt, quiere);
    chocar(quien.pos, solidas, borde);
    persona.aplicar(dt);
    arena.paso(dt);
    filmar(dt);
  }

  /** The light goes with her, and she knows when something stands between her and the Sun. */
  function alumbrar() {
    sol.seguir(quien.pos);
    const s = sol.paraElla();
    if (s.mapa) { l.tSombra.value = s.mapa as never; l.uSombraM.value.copy(s.matriz); l.uSombra.value = 1; }
    quien.pies.forEach((p, i) => (i ? tinta.pieB : tinta.pieA).set(p.tobillo.x, p.tobillo.y - .06, p.tobillo.z));
  }

  return {
    /** `x` to the right and `y` ahead, from -1 to 1. */
    caminar(x: number, y: number) {
      const d = vista.leer(x, y);
      anda = Math.hypot(d.x, d.y) > .12;
      quiere.set(d.x, 0, -d.y);
      if (quiere.lengthSq() > 1) quiere.normalize();
      quiere.multiplyScalar(VELOCIDAD);
    },
    /** One step of the walk and of the camera, without drawing. */
    paso,
    pintar(dt: number) {
      paso(dt);
      persona.raiz.updateMatrixWorld(true);
      for (const { malla, de } of sombras) if (de) { malla.matrix.copy(de.matrixWorld); malla.matrixWorldNeedsUpdate = true; }
      if (ritmo.paso(dt)) encuadrar();
      alumbrar();
      huellas.estampar(renderer);
      if (ritmo.nivel === 0) { camara.layers.enableAll(); renderer.render(escena, camara); } else tinta.pintar(renderer, escena, camara);
    },
    sombras() { for (const { malla, de } of sombras) if (de) { malla.matrix.copy(de.matrixWorld); malla.matrixWorldNeedsUpdate = true; } },
    banco: { escena, huellas, pintura, suelo, quien, persona, sol, alumbrar, cielo, camara, renderer, tinta, arena, guardar, tinteAire: escena.fog as FogExp2 },
    retratar(o: readonly number[], h: readonly number[], fov: number) { const q = persona.c.pos, a = persona.c.rumbo, g = (v: readonly number[]) => [q.x + v[0]! * Math.cos(a) + v[2]! * Math.sin(a), q.y + v[1]!, q.z - v[0]! * Math.sin(a) + v[2]! * Math.cos(a)] as const; const f = camara.fov, m = camara.position.clone(), t = camara.quaternion.clone(); camara.fov = fov; camara.updateProjectionMatrix(); camara.position.set(...g(o)); const b = g(h); camara.lookAt(b[0], b[1], b[2]); camara.updateMatrixWorld(true); persona.raiz.updateMatrixWorld(true); alumbrar(); tinta.pintar(renderer, escena, camara); camara.fov = f; camara.position.copy(m); camara.quaternion.copy(t); camara.updateProjectionMatrix(); },
    /** Stands her somewhere else at once, for tests and pictures. */
    poner(x: number, z: number, rumbo: number) {
      quien.pos.set(x, suelo(x, z), z);
      quien.plantar(x, z, rumbo);
      quiere.set(0, 0, 0);
      vista.poner(rumbo);
      corte = true;
    },
    /** Place on the picture (0 to 1), or null when it is behind the camera. */
    enPantalla(id: SitioId): { x: number; y: number } | null {
      const s = SITIOS[id];
      aux.set(s.en[0], suelo(s.en[0], s.en[1]) + s.alto, s.en[1]).project(camara);
      return aux.z > 1 ? null : { x: (aux.x + 1) / 2, y: (1 - aux.y) / 2 };
    },
    /** The place she is in, if any. */
    donde: (): SitioId | null => SITIO_IDS.find((id) => Math.hypot(quien.pos.x - SITIOS[id].en[0], quien.pos.z - SITIOS[id].en[1]) < SITIOS[id].claro) ?? null,
    medidas: () => ({
      x: quien.pos.x, y: quien.pos.y, z: quien.pos.z, rumbo: quien.rumbo, vista: vista.rumbo, piso: suelo(quien.pos.x, quien.pos.z), borde: borde(quien.pos.x, quien.pos.z),
      pies: quien.pies.map((p) => p.vuela ? null : p.ancla.y - suelo(p.ancla.x, p.ancla.z)), triangulos: renderer.info.render.triangles, llamadas: renderer.info.render.calls,
    }),
    dispose() {
      observador.disconnect();
      sol.lejos.dispose(); sol.cerca.dispose();
      for (const x of propios) x.dispose();
      persona.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
