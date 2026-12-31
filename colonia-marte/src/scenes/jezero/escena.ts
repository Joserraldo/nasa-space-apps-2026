/**
 * The exterior of Jezero, to be walked freely (chapter 2). Volumes are still plain; colour, sky and finish are in acuarela.ts.
 * Three places can be seen from the start: the flat plain, the rover and the south wall.
 */
import { subirLaminas } from "../lamina";
import { FogExp2, FrontSide, HemisphereLight, Mesh, MeshBasicMaterial, NoToneMapping, BasicShadowMap, PerspectiveCamera, Scene, SphereGeometry, Vector3, WebGLRenderer } from "three";
import demURL from "../../../data/terrain/jezero-elevation.bin?url";
import { decodeJezeroDEM } from "../../environment/dem";
import { alLugar, Ritmo, Tinta } from "../llegada/ilustracion";
import { grano } from "../llegada/recursos";
import { cargarPersona } from "../personas/persona";
import { encima, Seguidora, vuelta } from "../personas/seguir";
import { CLIMA_JEZERO, COLOR, crearCielo, crearLuz, crearPintura, SOL } from "./acuarela";
import { Arena, queCae } from "./arena";
import { SolDeJezero } from "./sombra";
import { Huellas } from "./huellas";
import { Grava } from "./grava";
import { Chinas } from "./chinas";
import { conFoto } from "./obra";
import { Iris } from "./rover";
import { Compania } from "./compania";
import { EXPLANADA, lugarDeCasa } from "./solar";
import { Estaca } from "./estaca";
import { Plato, RADIO, type SucesoPlato } from "./plato";
import { Casa, type SucesoCasa } from "./casa";
import { cuadricula } from "./cuadricula";
import { losas, sobreLosas, trazarEn } from "./losas";
import { Perseverance, lecho } from "./perseverance";
import { bajoRueda, Rodada } from "./rodada";
import { senalar, type Senal } from "../senal";
import { CAJA_BRAZO, CAJA_ROVER, chocar, hastaCaja, INICIO, ROVER, RUMBO_INICIO, SITIO_IDS, SITIOS, VELOCIDAD, type SitioId } from "./recorrido";
import { borde, CAMPO, emparejar, enExplanada, leer, rejilla, rocas, type Explanada } from "./terreno";
import { Pedregal } from "./piedras";
import { campo, lejania } from "./volumenes";

/** Metres behind her, and across so she does not hide what is ahead. */
const DETRAS = 3.7, AL_LADO = .85;
/** What is heard or seen to happen: `apoya` the plate lands, `abre` its cap, `borde` the ball reaches the rim, `clava` the stake goes in. */
export type SucesoJezero = "paso" | "salto" | "cae" | "clava" | SucesoPlato | SucesoCasa;
/** Walking pace, and the one she takes when the way goes on: there is little weight, and running is almost flying. */
const TROTE = 2.2, ANTES_DE_TROTAR = .25;

export async function crearJezero(contenedor: HTMLElement, reducir: boolean, ocurre: (s: SucesoJezero) => void = () => {}) {
  const [persona, dem] = await Promise.all([
    cargarPersona("exploradora", { traje: true }),
    fetch(demURL).then((r) => { if (!r.ok) throw new Error(`Jezero elevation: ${r.status}`); return r.arrayBuffer(); }).then(decodeJezeroDEM),
  ]);
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  // Asking for the errors of each shader stops everything until it is ready: only while we work on it.
  renderer.debug.checkShaderErrors = import.meta.env.DEV && !new URLSearchParams(globalThis.location?.search ?? "").has("publicado");
  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = BasicShadowMap;
  renderer.shadowMap.autoUpdate = true;
  renderer.domElement.setAttribute("aria-hidden", "true");
  contenedor.append(renderer.domElement);
  const escena = new Scene(), camara = new PerspectiveCamera(44, 1, .08, 1400), propios: { dispose(): void }[] = [];
  const guardar = <T extends { dispose(): void }>(x: T): T => { propios.push(x); return x; };
  const sol = new SolDeJezero(SOL), huellas = new Huellas(), rodada = guardar(new Rodada(huellas)), grava = guardar(new Grava(renderer)), luz = { ...crearLuz(guardar(grano())), ...sol.uniformes, ...huellas.uniformes, ...rodada.uniformes, ...grava.uniformes, uHaciaSolG: { value: SOL } }, pintura = crearPintura(guardar, luz), tinta = guardar(new Tinta(luz.uGrano.value)), ritmo = new Ritmo();
  tinta.clima(CLIMA_JEZERO);
  tinta.rincon.value = 1;
  escena.fog = new FogExp2(COLOR.aire, .0021);

  // --- light: a warm key and a cold fill; shade is violet, never black ---------------------------------------
  sol.poner(escena, alLugar);
  escena.add(alLugar(new HemisphereLight("#b4aad0", "#8a5c48", 1.8)));
  const cielo = new Mesh(guardar(new SphereGeometry(1200, 32, 20)), guardar(crearCielo(luz)));
  cielo.renderOrder = 3;      // the last of what is solid: only where nothing else was drawn
  escena.add(alLugar(cielo));

  // --- volumes -------------------------------------------------------------------------------------------------
  const y = rejilla(), suelo = (x: number, z: number) => leer(y, x, z), piedras = rocas().filter((r) => r.r < .035 || !bajoRueda(r.x, r.z)), solidas = piedras.filter((r) => r.choca);
  const polvo = pintura(COLOR.polvo, "suelo");
  // The ground costs the most of all, so it is drawn after what stands on it and only where it is seen.
  const llano = campo(y, polvo, guardar), horizonte = lejania(dem, pintura(COLOR.polvo, "lejos"), guardar), pavimento = losas(suelo, pintura(COLOR.losa, "losa"), guardar); llano.renderOrder = 1; horizonte.renderOrder = 2;
  const roca = pintura("#ffffff", "roca"), pedregal = new Pedregal(piedras, suelo, roca, polvo, guardar);
  escena.add(...[llano, horizonte, pedregal.grupo, pavimento].map(alLugar));

  let explanada: Explanada | null = null;
  const quitada = (x: number, z: number) => !!explanada && enExplanada(explanada, x, z) > .02, piso = sobreLosas(suelo, quitada), arena = new Arena(pintura("#ffffff"), piso, guardar);
  escena.add(alLugar(arena.malla));
  // Loose stones everywhere but where the plate must lie flat.
  const chinas = new Chinas(piso, roca, (x, z, r) => (r < .035 && !(explanada && enExplanada(explanada, x, z) > .6 && r > .026)) || !quitada(x, z) && !bajoRueda(x, z) && (Math.hypot(x - INICIO[0], z - INICIO[1]) > 1.2 && SITIO_IDS.every((id) => Math.hypot(x - SITIOS[id].en[0], z - SITIOS[id].en[1]) > 2.6) && !piedras.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + r)), guardar);
  escena.add(alLugar(chinas.malla));

  // --- the child --------------------------------------------------------------------------------------------------
  const quien = persona.c, l = persona.luz;
  // The house arrives later; it is fetched meanwhile, so that nobody waits for it.
  const casa = new Casa((s) => { if (s === "cruje" && !reducir) { const t = casa.inflado.tela.pos, o = (Math.floor(20 + 50 * Math.random()) * 33 + 5) * 3, p = casa.alMundo(new Vector3(t[o]! + .1, 0, t[o + 2]!)); arena.pisar(p.x, suelo(p.x, p.z), p.z, casa.raiz.rotation.y - 1.57); } if (s === "llena") sol.lejos.shadow.needsUpdate = true; ocurre(s); });
  // She, and Iris, stand on what is drawn: stones, slabs and the sand banked against the big ones.
  const pisa = (x: number, z: number) => Math.max(chinas.sobre(x, z), suelo(x, z) + pedregal.encima(x, z));
  quien.suelo = (x, z) => Math.max(pisa(x, z), casa.encima(x, z));
  let paredes: ReturnType<Casa["cajas"]> = [];
  const rocasDe = cuadricula(solidas, (o) => o);
  quien.estorbo = (x, z) => casa.canto(x, z) || paredes.some((c) => { const s = Math.sin(c.rumbo), k = Math.cos(c.rumbo), dx = x - c.x, dz = z - c.z; return Math.abs(dx * k - dz * s) < c.medioX && Math.abs(dx * s + dz * k) < c.medioZ; }) || rocasDe(x, z).some((o) => Math.hypot(x - o.x, z - o.z) < o.r * .9);
  quien.pos.y = suelo(...INICIO);
  quien.plantar(...INICIO, RUMBO_INICIO);
  let volaban: boolean[] = [];
  let trota = 0, lento = false;
  quien.ocurre = (s) => {
    if (s === "cae" && casa.encima(quien.pos.x, quien.pos.z) === -Infinity) for (const p of quien.pies) { huellas.bota(p.ancla.x, p.ancla.z, quien.rumbo, 1.12); if (!reducir) arena.pisar(p.ancla.x, p.ancla.y, p.ancla.z, quien.rumbo); }
    if (s !== "paso") { ocurre(s); return; }
    const pie = queCae(volaban, quien.pies);
    if (pie && casa.encima(pie.ancla.x, pie.ancla.z) > -Infinity) { ocurre("paso"); return; }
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

  // --- what she carries, and who goes with her ---------------------------------------------------------------------
  const base = "/models/jezero/", [fotoPlato, fotoIris] = await Promise.all([conFoto(pintura("#ffffff"), `${base}plato`), conFoto(pintura("#f4f4f4"), `${base}iris`)]);
  const casaLista = conFoto(pintura("#c6bfba"), `${base}casa`).then((m) => casa.cargar(`${base}casa.glb`, m)); casaLista.catch(() => {});
  const plato = await new Plato(quien, suelo, piso, (s) => { if (s === "apoya") huellas.plato(plato.raiz.position.x, plato.raiz.position.z, RADIO); ocurre(s); }).cargar(`${base}plato.glb`, fotoPlato), estaca = await new Estaca(quien, piso, () => ocurre("clava")).cargar(`${base}plato.glb`, fotoPlato);
  plato.sol = SOL;
  const rover = await guardar(new Perseverance(suelo, reducir)).cargar(base, pintura("#ffffff"));
  escena.add(alLugar(rover.raiz), alLugar(lecho(suelo, rover.ruedas, pintura(COLOR.polvo, "monton"))));
  const iris = await new Iris(pisa).cargar(`${base}iris.glb`, fotoIris), compania = new Compania(iris, [...solidas, { x: ROVER.en[0], z: ROVER.en[1], r: 1.9 }, { x: CAJA_BRAZO.x, z: CAJA_BRAZO.z, r: .5 }]);
  { const [x, z] = INICIO, r = RUMBO_INICIO; iris.plantar(x - 2.3 * Math.cos(r) - 2.0 * Math.sin(r), z + 2.3 * Math.sin(r) - 2.0 * Math.cos(r), r - .9); }
  for (const o of [plato.raiz, estaca.raiz, iris.raiz]) escena.add(alLugar(o));
  let lleva = true, uso: 0 | 1 | 2 = 0, llega = 0, hecha = 0, apretada = false, sombraVieja = 0;
  pedregal.seguir(...INICIO);
  sol.lejos.shadow.needsUpdate = true;

  // --- camera ------------------------------------------------------------------------------------------------------
  const vista = new Seguidora(), ojo = new Vector3(), mira = new Vector3(), ojoMeta = new Vector3(), miraMeta = new Vector3(), atras = new Vector3(), aux = new Vector3(), quiere = new Vector3();
  vista.poner(RUMBO_INICIO);
  let corte = true, anda = false, tiempo = 0, paneo = 0, ancho = 44, sostiene = 0, cerca = 0, lejos = 0, anduvo = 0, costado = 1.08;
  let toma = 0, porche = 0, rapidez = 0;
  const fijo = new Vector3(), foco = new Vector3(), junto = new Vector3();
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

  /** Metres free from her towards there before the camera would touch the house. */
  const libre = (dx: number, dz: number): number => { const [c] = casa.cajas(); return c ? hastaCaja(quien.pos, dx, dz, c, .20) : Infinity; }, detras = (r: number) => libre(Math.sin(r), Math.cos(r));
  function filmar(dt: number) {
    vista.seguir(dt, quien.rumbo, anda, false, casa.puesta && !casa.enPorche(quien.pos) && Math.hypot(quien.pos.x - casa.raiz.position.x, quien.pos.z - casa.raiz.position.z) < 9 ? detras : undefined);
    if (anda) tiempo = 99;   // the first step ends it
    const barre = tiempo < 7 ? paneo * Math.sin(Math.min(1, tiempo / 7) * Math.PI * 2) : 0, r = vista.rumbo + barre, p = quien.pos;
    atras.set(Math.sin(r), 0, Math.cos(r));
    // Running, she needs more ground ahead; crouched over something, the view comes down to look with her.
    const agachada = Math.max(plato.k, estaca.k); cerca += ((agachada > .05 ? 1 : 0) - cerca) * Math.min(1, dt * 2.6); lejos += (trota - lejos) * Math.min(1, dt * 1.6);
    const lado = (camara.aspect < 1 ? AL_LADO * .45 : AL_LADO) ;
    ojoMeta.copy(p).addScaledVector(atras, DETRAS + .75 * lejos).add(aux.set(atras.z, 0, -atras.x).multiplyScalar(lado));
    ojoMeta.y = p.y + quien.alto * .45 + 1.75;
    // The camera has a body too: it goes over ground and rocks.
    let piso = suelo(ojoMeta.x, ojoMeta.z) + .55;
    for (const o of solidas) if (Math.hypot(o.x - ojoMeta.x, o.z - ojoMeta.z) < o.r + .35) piso = Math.max(piso, suelo(o.x, o.z) + o.r * 1.1 + .3);
    ojoMeta.y = Math.max(ojoMeta.y, piso);
    miraMeta.copy(p).addScaledVector(atras, -7).add(aux.set(atras.z, 0, -atras.x).multiplyScalar(lado * .8));
    miraMeta.y = p.y + quien.alto * .45 + .80;
    if (cerca > .01) {
      // From her side, low: she, the plate and the ball in one picture.
      // The side is the one nearer to where the camera already is.
      if (foco.lengthSq() === 0) costado = vuelta(r, quien.rumbo) < 0 ? -1.08 : 1.08;
      const g = quien.rumbo + costado, m = agachada > 0 && plato.k > estaca.k ? plato.raiz.position : quien.alMundo(aux.set(0, 0, -.30)); foco.lerp(m, foco.lengthSq() ? Math.min(1, dt * 6) : 1);
      const conPlato = plato.k >= estaca.k, l = conPlato ? 1.12 : 1.75; junto.set(foco.x + Math.sin(g) * l, 0, foco.z + Math.cos(g) * l); junto.y = Math.max(foco.y + (conPlato ? .98 : 1.10), suelo(junto.x, junto.z) + .5);
      const c = cerca * cerca * (3 - 2 * cerca); ojoMeta.lerp(junto, c); miraMeta.lerp(junto.copy(p).lerp(foco, .62).setY(foco.y + (conPlato ? .20 : .52)), c);
    } else foco.set(0, 0, 0);
    if (casa.puesta) {
      // The camera does not go into the house: it comes nearer to her along the same line, higher and looking down at her. Pushed out sideways it changed walls and went through.
      const dx = ojoMeta.x - p.x, dz = ojoMeta.z - p.z, d = Math.hypot(dx, dz), hay = libre(dx / d, dz / d);
      if (hay < d) { ojoMeta.x = p.x + dx / d * hay; ojoMeta.z = p.z + dz / d * hay; const sube = encima(hay, d); ojoMeta.y += .55 * sube; miraMeta.lerp(junto.set(p.x, p.y + quien.alto * .62, p.z).addScaledVector(atras, -.6), Math.sqrt(sube)); }
      // With her hand on the lever it opens to show all of it.
      toma += ((uso === 1 ? 1 : 0) - toma) * Math.min(1, dt * 1.8); const c = toma * toma * (3 - 2 * toma);
      if (c > .001) { const estrecha = camara.aspect < 1; ojoMeta.lerp(casa.alMundo(junto.set(estrecha ? 9.2 : 7.3, 2.05, estrecha ? 5.6 : 3.9)), c); miraMeta.lerp(casa.alMundo(junto.set(.2, 1.42, .55)), c); }
    }
    // On the porch it stays behind her shoulder, on the side the door does not come to.
    porche += ((casa.enPorche(quien.pos) ? 1 : 0) - porche) * Math.min(1, dt * 2.2); if (porche > .001) { const c = porche * porche * (3 - 2 * porche); ojoMeta.lerp(casa.alMundo(junto.set(-1.05, 2.42, 7.7)), c); miraMeta.lerp(casa.alMundo(junto.set(.12, 1.62, 3.4)), c); }
    const k = corte || reducir ? 1 : 1 - Math.exp(-dt * 8);
    // It sets off little by little and has a top speed, whatever crosses its way.
    aux.copy(ojoMeta).sub(ojo).multiplyScalar(k); const va = aux.length(), tope = Math.min(9, rapidez + 16 * dt) * dt; if (!corte && !reducir && va > tope) aux.multiplyScalar(tope / va);
    rapidez = corte ? 0 : aux.length() / Math.max(dt, 1e-4); corte = false;
    ojo.add(aux);
    mira.lerp(miraMeta, k);
    camara.position.copy(ojo);
    camara.lookAt(mira);
  }

  const rodado = new Map<object, number>();
  function paso(dt: number) {
    tiempo += dt;
    quien.mira.set(0, -.03, -1);
    volaban = quien.pies.map((p) => p.vuela);
    // While she is down with something in her hands she does not walk; asking to walk makes her finish first.
    const ocupada = !plato.libre || !estaca.libre || uso > 0;
    if (ocupada && anda && plato.estado === "rueda" && sostiene > .25) plato.levantar();
    sostiene = anda ? sostiene + dt : 0;
    trota += ((anda && !lento && sostiene > ANTES_DE_TROTAR && !ocupada ? 1 : 0) - trota) * Math.min(1, dt * 4);
    fijo.copy(quiere).multiplyScalar(ocupada ? 0 : 1 + (TROTE / VELOCIDAD - 1) * trota);
    let encara: number | undefined; if (casa.puesta && !uso) casa.guia(quien.pos, fijo);
    if (lleva) plato.antes(dt); else { quien.manos.D = quien.manos.I = null; quien.baja = quien.inclina = 0; }
    estaca.antes(dt);
    if (uso) {
      // She goes to the right spot by herself, turns to it and only then takes hold. Walking away is letting go.
      const s = casa.sitio(uso), dx = s.p.x - quien.pos.x, dz = s.p.z - quien.pos.z, d = Math.hypot(dx, dz), listo = d < .05 && Math.abs(vuelta(s.rumbo, quien.rumbo)) < .12;
      if (d > .03) { fijo.set(dx, 0, dz).multiplyScalar(Math.min(.60, d * 2.4) / d); if (d < (uso === 2 ? 1.2 : .55)) encara = s.rumbo; } else { fijo.set(0, 0, 0); encara = s.rumbo; }
      hecha = uso === 1 && casa.inflado.llena ? hecha + dt : 0; const suelta = hecha > 2.4 || (anda && sostiene > .12 && uso !== 2) || (uso === 2 && (casa.abierta || (anda && sostiene > .12 && !casa.suelta && !apretada))); llega = Math.min(1, Math.max(0, llega + dt / .32 * (listo && !suelta ? 1 : llega > 0 && !suelta ? 1 : -1)));
      if (llega > 0) casa.mano = uso; casa.usar((apretada || uso === 2) && llega >= 1); casa.antesDe(quien, llega);
      if (uso === 2 && casa.suelta) quien.mira.lerp(quien.alCuerpo(casa.puerta(aux)).sub(quien.e.P("cabeza")).normalize(), .8).normalize();
      if (uso === 1 && llega > .5) quien.mira.lerp(quien.alCuerpo(casa.mira(aux)).sub(quien.e.P("cabeza")).normalize(), .8).normalize();
      if (suelta && llega <= 0) { uso = 0; casa.mano = 0; casa.usar(false); }
    }
    casa.paso(dt);
    if (casa.puesta) {
      casa.pisa(quien.pos); sombraVieja += dt; if (sombraVieja > .6 && casa.inflado.tela.vivo > .03 && !casa.inflado.llena) { sombraVieja = 0; sol.lejos.shadow.needsUpdate = true; }
    }
    paredes = casa.puesta ? [CAJA_ROVER, CAJA_BRAZO, ...casa.cajas()] : [CAJA_ROVER, CAJA_BRAZO];
    const x0 = quien.pos.x, y0 = quien.pos.y, z0 = quien.pos.z, r0 = quien.rumbo;
    quien.avanzar(dt, fijo, encara);
    chocar(quien.pos, solidas, borde, paredes); if (Math.hypot(quien.pos.x - x0 - quien.vel.x * dt, quien.pos.z - z0 - quien.vel.z * dt) > 1e-4) quien.frenada(x0, z0, dt);
    anduvo += Math.hypot(quien.pos.x - x0, quien.pos.z - z0);
    { // Iris is solid too.
      const ix = quien.pos.x - iris.pos.x, iz = quien.pos.z - iris.pos.z, d = Math.hypot(ix, iz), hasta = .72; if (d < hasta && d > .01) { quien.pos.x = iris.pos.x + ix / d * hasta; quien.pos.z = iris.pos.z + iz / d * hasta; } }
    if (lleva) plato.tras(x0, y0, z0, r0); estaca.tras();
    compania.paso(dt, quien.pos, vista.rumbo); iris.paso(dt); rover.paso(dt, quien.pos);
    for (const r of iris.ruedas) { const h = (rodado.get(r) ?? 0) + Math.abs(r.v) * dt; if (h > .032) { huellas.rueda(r.x, r.z, iris.rumbo); rodado.set(r, 0); } else rodado.set(r, h); }
    chinas.seguir(quien.pos.x, quien.pos.z); pedregal.seguir(quien.pos.x, quien.pos.z); huellas.seguir(quien.pos.x, quien.pos.z);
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

  await tinta.preparar(renderer, escena, camara);
  // The pictures go up to the graphics card one by one, with room between them: the page of the wait keeps moving.
  await subirLaminas(renderer, escena);
  return {
    /** `x` to the right and `y` ahead, from -1 to 1. */
    caminar(x: number, y: number) {
      const d = vista.leer(x, y);
      anda = Math.hypot(d.x, d.y) > .12;
      lento = Math.hypot(d.x, d.y) < .62;                                       // half a push is a walk
      quiere.set(d.x, 0, -d.y);
      if (quiere.lengthSq() > 1) quiere.normalize();
      quiere.multiplyScalar(VELOCIDAD);
    },
    saltar() { if (plato.libre && estaca.libre && !uso) quien.saltar(); },
    /**
     * Some time later: the ground is level, the slabs are gone, and the house stands there, still folded. Iris has left the marks of her work, and the child comes back to it.
     * Of all the ways it could face, the one with no rocks in it and with the Sun on the side she will see.
     */
    async traerCasa(id: SitioId): Promise<void> {
      await casaLista;
      const { x: cx, z: cz, rumbo } = lugarDeCasa(SITIOS[id].en, solidas), base0 = suelo(cx, cz);
      explanada = { x: cx, z: cz, rumbo, ...EXPLANADA, y: base0 }; emparejar(y, explanada);
      const p = llano.geometry.getAttribute("position"); for (let i = 0; i < CAMPO.nx * CAMPO.nz; i++) p.setY(i, y[i]!); p.needsUpdate = true; llano.geometry.computeVertexNormals();
      trazarEn(pavimento.geometry, suelo, quitada); pedregal.despejar(quitada); chinas.olvidar();
      casa.poner(cx - 1.2 * Math.sin(rumbo), base0, cz - 1.2 * Math.cos(rumbo), rumbo); if (!casa.raiz.parent) escena.add(alLugar(casa.raiz)); compania.duros.push(...casa.bultos());
      // The plate has done its work, and the stake moves beside the steps.
      lleva = false; plato.raiz.visible = false; const e0 = casa.alMundo(new Vector3(-1.3, 0, 5.7)); estaca.raiz.position.set(e0.x, suelo(e0.x, e0.z) - .15, e0.z);
      const i0 = casa.alMundo(new Vector3(2.5, 0, -4.3)); iris.plantar(i0.x, i0.z, rumbo + 2.75); compania.quieta = true;
      const v = casa.sitio(1), a = v.rumbo; this.poner(v.p.x + Math.sin(a) * 2.6, v.p.z + Math.cos(a) * 2.6, a);
      for (let k = 0; k < 520; k++) { const t = k / 520 * Math.PI * 2, u = 3.35 * Math.cos(t), w = 1.0 + 6.3 * Math.sin(t), h = Math.atan2(-3.35 * Math.sin(t), 6.3 * Math.cos(t)); for (const l of [-.42, .42]) { const m0 = casa.alMundo(aux.set(u + l * Math.cos(h), 0, w - l * Math.sin(h))); huellas.rueda(m0.x, m0.z, rumbo + h); } }
      sol.lejos.shadow.needsUpdate = true;
    },
    /** What is at hand by the house: the lever, or the door once it is full. */
    aMano: (): 0 | 1 | 2 => (uso || (casa.puesta ? casa.cerca(quien.pos) : 0)),
    /** Takes hold of it and keeps it down, or lets it up. */
    usarCasa(si: boolean): void { apretada = si; if (si && !uso) { const c = casa.cerca(quien.pos); if (c && quien.apoyada) { uso = c; llega = 0; } } },
    casa: () => ({ aguja: casa.inflado.aguja, sopla: casa.inflado.trabada, llena: casa.inflado.llena, soplos: casa.inflado.soplos, tendida: casa.inflado.tendida, abierta: casa.abierta, estirada: casa.inflado.estirada, aire: casa.aire, uso, llega }),
    /** Whether a touch on the picture lands on her. */
    enElla(x: number, y: number): boolean { aux.copy(quien.pos).setY(quien.pos.y + .75).project(camara); return aux.z < 1 && Math.hypot(((aux.x + 1) / 2 - x) * camara.aspect, (1 - aux.y) / 2 - y) < .13; },
    /** Lays the plate on the ground in front of her, or takes it back. */
    probar() { if (plato.libre && estaca.libre) { if (quien.apoyada) plato.poner(); } else plato.levantar(); },
    /** What the plate says: the state it is in, how long the ball took to reach the rim, and the slope under it. */
    prueba: () => ({ estado: plato.estado, tarda: plato.bola.llega, lleva: plato.bola.t, quieta: plato.quieta, pendiente: plato.pendiente }),
    /** Drives the stake where she stands. */
    clavar() { if (estaca.libre && !estaca.puesta) { plato.levantar(); estaca.pedir(); } },
    clavada: () => estaca.puesta,
    /** Metres she has gone. */
    anduvo: () => anduvo,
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
    banco: { casa, plato, estaca, iris, rover, chinas, pedregal, escena, huellas, pintura, suelo, quien, persona, sol, alumbrar, cielo, camara, renderer, tinta, arena, guardar, tinteAire: escena.fog as FogExp2 },
    retratar(o: readonly number[], h: readonly number[], fov: number) { const q = persona.c.pos, a = persona.c.rumbo, g = (v: readonly number[]) => [q.x + v[0]! * Math.cos(a) + v[2]! * Math.sin(a), q.y + v[1]!, q.z - v[0]! * Math.sin(a) + v[2]! * Math.cos(a)] as const; const f = camara.fov, m = camara.position.clone(), t = camara.quaternion.clone(); camara.fov = fov; camara.updateProjectionMatrix(); camara.position.set(...g(o)); const b = g(h); camara.lookAt(b[0], b[1], b[2]); camara.updateMatrixWorld(true); persona.raiz.updateMatrixWorld(true); alumbrar(); tinta.pintar(renderer, escena, camara); camara.fov = f; camara.position.copy(m); camara.quaternion.copy(t); camara.updateProjectionMatrix(); },
    /** Stands her somewhere else at once, for tests and pictures. */
    poner(x: number, z: number, rumbo: number) {
      quien.pos.set(x, suelo(x, z), z);
      quien.plantar(x, z, rumbo);
      quiere.set(0, 0, 0);
      vista.poner(rumbo);
      corte = true;
      chinas.seguir(x, z); pedregal.seguir(x, z); huellas.seguir(x, z);
    },
    /** Place on the picture (0 to 1), or null when it is behind the camera. */
    enPantalla(id: SitioId | "valvula" | "puerta"): { x: number; y: number } | null {
      if (id === "valvula" || id === "puerta") { casa[id](aux).project(camara); return aux.z > 1 ? null : { x: (aux.x + 1) / 2, y: (1 - aux.y) / 2 }; }
      const s = SITIOS[id];
      aux.set(s.en[0], suelo(s.en[0], s.en[1]) + s.alto, s.en[1]).project(camara);
      return aux.z > 1 ? null : { x: (aux.x + 1) / 2, y: (1 - aux.y) / 2 };
    },
    /** The way to a place that is out of the picture; what is in it has its own ring. `sitio`: the nearest one of `ids`. */
    haciaDonde(id: "sitio" | "valvula" | "puerta", ids: readonly SitioId[] = SITIO_IDS): Senal | null {
      if (id === "sitio") { const s = ids.map((k) => SITIOS[k]).sort((a, b) => Math.hypot(a.en[0] - quien.pos.x, a.en[1] - quien.pos.z) - Math.hypot(b.en[0] - quien.pos.x, b.en[1] - quien.pos.z))[0]; if (!s) return null; aux.set(s.en[0], suelo(s.en[0], s.en[1]) + s.alto, s.en[1]); } else casa[id](aux);
      const p = senalar(aux, camara); return p.lado ? p : null;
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
      huellas.dispose(); casa.dispose(); plato.dispose(); estaca.dispose();
      persona.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
