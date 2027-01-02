/** The storm shelter, played with the body: a round room that she closes with bags of water, one by one, while the meter in the middle goes down. */
import { Color, CylinderGeometry, FrontSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, NoToneMapping, PCFShadowMap, PerspectiveCamera, Raycaster, Scene, SpotLight, TorusGeometry, Vector2, Vector3, WebGLRenderer } from "three";
import { chocar, VELOCIDAD } from "../../jezero/recorrido";
import { alLugar, Ritmo, Tinta } from "../../llegada/ilustracion";
import { grano } from "../../llegada/recursos";
import { Orbita } from "../../personas/orbita";
import { cargarPersona } from "../../personas/persona";
import { Seguidora, vuelta } from "../../personas/seguir";
import { crearLuz, crearPintura } from "../comun/pintura";
import { Obra } from "../entrada/obra";
import { ManosSuaves } from "../manos";
import { Acciones, type SucesoAccion } from "./acciones";
import { crearBolsas } from "./bolsas";
import { aLaVista } from "../comun/vista";
import { cuarto, LAMPARA, rueda } from "./cuarto";
import { avanzar, crearEstado } from "./estado";
import { aire, borde, camino, obstaculos } from "./lugar";
import { entra } from "./medidor";
import { ALTO, BOLSA, CAJON, COLUMNAS, enColumna, enRayo, LINTERNA, MEDIDOR, PUERTA, RETRETE, sitioDe } from "./medidas";
import { crearEnseres } from "./enseres";
import { Usos, type Cosa, type SucesoUso } from "./usos";

export type SucesoRefugio = SucesoAccion | SucesoUso | "paso";
/** `ocurre` tells what is heard and what is done: a hook that holds, a tap, the lantern taken down, a step. */
export async function crearRefugio(contenedor: HTMLElement, reducir: boolean, ocurre: (s: SucesoRefugio) => void = () => {}) {
  const persona = await cargarPersona("exploradora");
  // Tinta already draws the room with 4x MSAA. Leave the final canvas single-sampled.
  const renderer = new WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.domElement.setAttribute("aria-hidden", "true"); contenedor.append(renderer.domElement);
  const escena = new Scene(), camara = new PerspectiveCamera(58, 1, .04, 30), propios: { dispose(): void }[] = [], guardar = <T extends { dispose(): void }>(x: T): T => { propios.push(x); return x; };
  const luz = crearLuz(guardar(grano())), material = crearPintura(luz, guardar), tinta = guardar(new Tinta(luz.uGrano.value)), ritmo = new Ritmo();
  tinta.clima({ tinte: [1, 1, 1], saturacion: 1.03, luz: .9, lejos: [6, 26] }); tinta.rincon.value = .9; luz.uSat.value = 1.03;
  luz.uTinte.value.set(1.08, .98, .92); luz.uLuz.value = .92; luz.uCalida.value = .55;

  // --- light: the ring lamp, as three lights that look outwards ---------------------------------------------------------
  const focos = [0, 1, 2].map((k) => { const a = k * Math.PI * 2 / 3 + .5, l = new SpotLight("#ffd3a0", 6.5, 0, 1.28, .75, 1.1); l.position.set(LAMPARA.r * .8 * Math.sin(a), LAMPARA.y - .03, LAMPARA.r * .8 * Math.cos(a)); l.target.position.set(2 * Math.sin(a), .75, 2 * Math.cos(a)); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = .08; l.shadow.camera.far = 3.6; l.shadow.bias = -.0015; l.shadow.normalBias = .014; l.shadow.radius = 3; escena.add(alLugar(l), l.target); return l; });
  escena.add(alLugar(new HemisphereLight("#e8c9a8", "#7a5a4a", 1.75)));
  const tubo = new Mesh(guardar(new TorusGeometry(LAMPARA.r, .021, 8, 48).rotateX(Math.PI / 2)), guardar(new MeshBasicMaterial({ color: "#ffe2b0" }))); tubo.position.y = LAMPARA.y; escena.add(alLugar(tubo));

  // --- pieces ---------------------------------------------------------------------------------------------------------
  const obra = new Obra(); cuarto(obra); const fijo = obra.malla(material, guardar);
  // First only its depth: walls behind walls are then never painted.
  const previa = new Mesh(fijo.geometry, guardar(new MeshBasicMaterial({ colorWrite: false }))); previa.renderOrder = -2; fijo.add(previa);
  // The bags and she go before the walls: what they cover of them is not painted.
  fijo.renderOrder = 1;
  const bolsas = crearBolsas(material, guardar(new MeshBasicMaterial({ color: "#4fa3d8" })), guardar), enseres = crearEnseres(material, guardar), raiz = new Group(); raiz.add(fijo, ...bolsas.map((b) => b.raiz), ...enseres.piezas); const obraRueda = new Obra(); rueda(obraRueda); const volante = obraRueda.malla(material, guardar); volante.position.set(0, PUERTA.y, PUERTA.rueda.z); raiz.add(volante); escena.add(alLugar(raiz), alLugar(enseres.luz));
  // The meter: a column of light as high as what comes in, over the dark glass of what is stopped.
  const alto = MEDIDOR.y1 - MEDIDOR.y0, hueco = new Mesh(guardar(new CylinderGeometry(MEDIDOR.radio - .004, MEDIDOR.radio - .004, alto, 20)), guardar(new MeshBasicMaterial({ color: "#2b3340" }))), brasa = guardar(new MeshBasicMaterial({ color: "#e8561c" })), nivel = new Mesh(guardar(new CylinderGeometry(MEDIDOR.radio, MEDIDOR.radio, 1, 24).translate(0, .5, 0)), brasa);
  hueco.position.y = (MEDIDOR.y0 + MEDIDOR.y1) / 2; nivel.position.y = MEDIDOR.y0; escena.add(alLugar(hueco), nivel);
  // A pale collar rides on top of it, to be followed from any side of the room; a dark one stays where the meter was when she came in.
  const aro = guardar(new TorusGeometry(MEDIDOR.radio + .022, .009, 8, 28).rotateX(Math.PI / 2)), corre = new Mesh(aro, guardar(new MeshBasicMaterial({ color: "#fff3d6" }))), queda = new Mesh(aro, hueco.material); escena.add(corre, queda);

  // --- the child ------------------------------------------------------------------------------------------------------
  const quien = persona.c, l = persona.luz;
  quien.suelo = () => 0; quien.plantar(0, 1.25, 0); quien.ocurre = (s) => { if (s === "paso") ocurre("paso"); };
  const nada = guardar(new MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: FrontSide })), sombras = persona.sombra(nada);
  for (const { malla } of sombras) { malla.castShadow = true; malla.frustumCulled = malla.matrixAutoUpdate = false; escena.add(alLugar(malla));
    // They are there for the shadow maps alone: in the picture itself they take no points.
    malla.onBeforeRender = (_r, _e, _c, g) => { g.setDrawRange(0, 0); }; malla.onAfterRender = (_r, _e, _c, g) => { g.setDrawRange(0, Infinity); }; }
  escena.add(persona.raiz);
  l.sol.value.setRGB(1.18, .98, .78); l.cielo.value.setRGB(.50, .44, .44); l.suelo.value.setRGB(.36, .26, .24); l.contra.value.setRGB(.70, .56, .44);

  function encuadrar() {
    const w = contenedor.clientWidth || 1, h = contenedor.clientHeight || 1, d = Math.min(devicePixelRatio, ritmo.nivel === 2 ? 2 : 1.25);
    renderer.setPixelRatio(d); renderer.setSize(w, h, false); tinta.medir(w, h, d); luz.uTrama.value = 3.5 * h * d / 1080; camara.aspect = w / h; camara.updateProjectionMatrix();
  }
  const observador = new ResizeObserver(encuadrar); observador.observe(contenedor); encuadrar();

  // --- the bags, the meter and her hands ------------------------------------------------------------------------------
  const estado = crearEstado(), acciones = new Acciones(quien, estado, (s) => ocurre(s)), manos = new ManosSuaves(quien), color = [new Color("#e0a020"), new Color("#e8481c")] as const;
  const usos = new Usos(quien, (s) => ocurre(s));
  /** What is nearest: a column that wants water, or one of the other things. With the lantern in her hand there are no columns. */
  function cerca(): number | Cosa | null {
    if (acciones.uso !== null) return acciones.uso; if (usos.ocupada) return usos.uso;
    const i = usos.linterna === "mano" ? null : acciones.aMano(), otra = usos.aMano();
    if (i === null) return otra ? otra.cosa : null; if (!otra) return i;
    const s = sitioDe(i), nota = Math.hypot(s.x - quien.pos.x, s.z - quien.pos.z) + .10 * (1 - Math.cos(quien.rumbo - s.rumbo)); return otra.nota < nota ? otra.cosa : i;
  }
  function contenido() {
    return usos.uso === "comida" || usos.uso === "juego" ? usos.uso : null;
  }
  function puedeElegir() {
    return usos.cajon >= .99 && !anda && !usos.ocupada && !acciones.ocupada && quien.apoyada && cerca() === "cajon";
  }
  function sacar(cosa: "comida" | "juego") {
    if (puedeElegir()) usos.empezar(cosa);
  }
  function usar() {
    if (acciones.ocupada) { acciones.usar(); return; }
    if (usos.ocupada) { usos.usar(); return; }
    const c = cerca();
    if (c === null || !quien.apoyada) return;
    if (typeof c === "number") acciones.empezar(c);
    else usos.empezar(c);
  }
  const rayo = new Raycaster();
  rayo.layers.enableAll();
  function tocar(x: number, y: number) {
    if (puedeElegir()) {
      rayo.setFromCamera(new Vector2(2 * x - 1, 1 - 2 * y), camara);
      const [hit] = rayo.intersectObjects([enseres.comida, enseres.juego], false);
      if (hit) return sacar(hit.object === enseres.comida ? "comida" : "juego");
      // A finger can land on any of the other pouches, or between the playing pieces.
      const punto = new Vector3();
      const dy = rayo.ray.direction.y;
      if (dy < -.01) {
        rayo.ray.at((.15 - rayo.ray.origin.y) / dy, punto);
        for (const c of ["comida", "juego"] as const) {
          const local = enseres[c].worldToLocal(punto.clone());
          if (Math.abs(local.x) < .102 && Math.abs(local.z) < .112) return sacar(c);
        }
      }
    }
    usar();
  }
  let parte = entra(estado.columnas.map((c) => c.agua));
  function mostrar(dt = 1) {
    enseres.poner(usos.cajon, usos.asa, usos.linterna === "mano" ? quien.rumbo : LINTERNA.a + Math.PI, usos.linterna === "mano", dt, usos.retrete, contenido(), usos.objeto);
    estado.columnas.forEach((c, i) => bolsas[i]!.poner(c)); parte = entra(estado.columnas.map((c) => c.agua));
    volante.rotation.z = -usos.puerta * PUERTA.rueda.gira; nivel.scale.y = alto * parte; corre.position.y = MEDIDOR.y0 + alto * parte; brasa.color.copy(color[0]).lerp(color[1], Math.min(1, Math.max(0, (parte - .66) / .30)));
  }

  // --- walking and camera ---------------------------------------------------------------------------------------------
  const vista = new Seguidora(), quiere = new Vector3(), pide = new Vector3(), pecho = new Vector3(), ojo = new Vector3(), sitio = new Vector3(), mira = new Vector3(0, 0, -1), atras = new Vector3(), aux = new Vector3(), obraOjo = new Vector3(), obraMira = new Vector3();
  const orbita = new Orbita((p, q, r) => camino(p, q, r, aire), aire, ALTO - .14), detras = (r: number) => orbita.hay(pecho, r, 1.6), suave = (t: number) => t * t * (3 - 2 * t);
  let anda = false, corte = true, enObra = 0, giro = 48, vez = 0;
  /** Where the camera goes to see what she does with each of the other things. */
  function toma(): boolean {
    if (puedeElegir() || (usos.fase === "va" && (contenido() || (usos.uso === "cajon" && usos.cajon >= .99)))) {
      const a = COLUMNAS[CAJON.columna]!;
      obraOjo.set(...enRayo(a, 1.52, camara.aspect < 1 ? 1.23 : .86, .34));
      obraMira.set(...enRayo(a, 1.77, .16, .11));
      return true;
    }
    if (usos.uso === null || usos.fase === "va" || usos.fase === "gira") return false;
    if (usos.uso === "banco") { const a = Math.atan2(quien.pos.x, quien.pos.z); obraOjo.set(...enRayo(a + .80, 1.62, 1.02)); obraMira.set(...enRayo(a, .66, .50)); }
    else if (usos.uso === "linterna") { obraOjo.set(...enRayo(LINTERNA.a, 1.22, 1.12, .92)); obraMira.set(...enRayo(LINTERNA.a, 1.68, .68)); }
    else if (usos.uso === "puerta") { obraOjo.set(1.0, 1.22, .92); obraMira.set(-.04, .74, 1.62); }
    else if (contenido()) {
      const a = COLUMNAS[CAJON.columna]!;
      obraOjo.set(...enRayo(a, 1.16, camara.aspect < 1 ? 1.32 : 1.10, camara.aspect < 1 ? .94 : .81));
      obraMira.copy(usos.objeto).lerp(quien.pos, .26);
      obraMira.y = usos.objeto.y + .12;
    }
    else { const c = COLUMNAS[usos.uso === "retrete" ? RETRETE.columna : CAJON.columna]!; obraOjo.set(...enRayo(c, BOLSA.r - .74, 1.05, .52)); obraMira.set(...enRayo(c, 1.72, .26, .02)); }
    return true;
  }
  // Keep the drawer in view while moving between its contents and the hands.
  const desde = new Vector3(), hacia = new Vector3();
  let enCajon = false, rodea = false;
  function filmar(dt: number) {
    pecho.copy(quien.pos).setY(quien.pos.y + .20).lerp(quien.alMundo(aux.copy(quien.e.P("cabeza"))), .66);
    // A view that begins with a wall at her back (she comes in with the door right behind her) begins from the nearest side that has room.
    if (corte) { orbita.cortar(); const r0 = vista.rumbo; for (let k = 2; k < 22 && detras(vista.rumbo) < 1.45; k++) vista.rumbo = r0 + (k % 2 ? -1 : 1) * (k >> 1) * Math.PI / 10; }
    vista.seguir(dt, quien.rumbo, anda, false, detras);
    const r = vista.rumbo, cerca = orbita.paso(dt, pecho, r, vista.velocidad, camara.aspect < 1 ? 2.0 : 1.6, sitio); atras.set(Math.sin(r), 0, Math.cos(r)); ojo.copy(sitio);
    aux.copy(pecho).setY(pecho.y - .10).addScaledVector(atras, -1 * (1 - cerca * .6)).sub(ojo).normalize(); mira.lerp(aux, corte || reducir ? 1 : 1 - Math.exp(-dt * 9)).normalize(); corte = false;
    // At work she is seen from her right side, going round the bench; then from farther round, with her and the meter in the same picture.
    const i = acciones.uso, trabaja = i !== null && acciones.fase !== "va", ve = acciones.fase === "mira" || acciones.fase === "acaba";
    if (trabaja) { if (enObra < .02) giro = 48; giro += ((ve ? 84 : 48) - giro) * (reducir ? 1 : 1 - Math.exp(-dt * 2.2)); const a = COLUMNAS[i]! - giro * Math.PI / 180, k = (giro - 48) / 36; obraOjo.set(1.42 * Math.sin(a), 1.12 + .22 * k, 1.42 * Math.cos(a)); aux.set(0, 1.34, 0); obraMira.copy(quien.pos).setY(.74).addScaledVector(atras.set(Math.sin(COLUMNAS[i]!), 0, Math.cos(COLUMNAS[i]!)), .12).lerp(aux, .52 * k); }
    const aparte = toma(), junto = trabaja || aparte;
    const viendoCajon = aparte && (usos.uso === null || usos.uso === "cajon" || !!contenido());
    if (viendoCajon) {
      const k = enCajon && !reducir ? 1 - Math.exp(-dt * 7) : 1;
      obraOjo.copy(desde.lerp(obraOjo, k));
      obraMira.copy(hacia.lerp(obraMira, k));
    }
    enCajon = viendoCajon;
    enObra = Math.min(1, Math.max(0, enObra + dt * 1.4 * (junto ? 1 : -1))); if (reducir) enObra = +junto;
    if (usos.uso === "puerta") rodea = true; else if (junto || enObra <= 0) rodea = false;
    const r0 = Math.hypot(ojo.x, ojo.z), a0 = Math.atan2(ojo.x, ojo.z);
    aux.copy(ojo).add(mira); if (enObra > 0) { const k = suave(enObra); ojo.lerp(obraOjo, k); aux.lerp(obraMira, k);
      // To the door she comes from the other side of the bench: the view goes round it, and not over.
      if (rodea) { const a = a0 + vuelta(Math.atan2(obraOjo.x, obraOjo.z), a0) * k, l = r0 + (Math.hypot(obraOjo.x, obraOjo.z) - r0) * k; ojo.x = l * Math.sin(a); ojo.z = l * Math.cos(a); } }
    // On the way from one place to the other it does not go through the bench.
    const lejos = Math.hypot(ojo.x, ojo.z); const libre = Math.min(.95, r0 + Math.max(0, .95 - r0) * suave(Math.min(1, enObra * 2))); if (enObra > 0 && lejos < libre) { const k = libre / Math.max(lejos, .01); ojo.x *= k; ojo.z *= k; }
    // And it turns from what it was looking at to the door, for it may pass by the very place it looks at.
    if (rodea && enObra > 0) { const k = suave(enObra), d = atras.copy(obraMira).sub(obraOjo).normalize(), g0 = Math.atan2(mira.x, mira.z), g = g0 + vuelta(Math.atan2(d.x, d.z), g0) * k, i0 = Math.asin(mira.y), n = i0 + (Math.asin(d.y) - i0) * k; aux.set(Math.sin(g) * Math.cos(n), Math.sin(n), Math.cos(g) * Math.cos(n)).add(ojo); }
    camara.position.copy(ojo); camara.lookAt(aux);
  }
  function paso(dt: number) {
    acciones.dejar(dt, anda); usos.dejar(dt, anda); quien.mira.set(0, -.03, -1); pide.copy(quiere); if (acciones.ocupada || usos.ocupada) pide.set(0, 0, 0); const columna = acciones.antes(dt, pide), encara = usos.antes(dt, pide) ?? columna; manos.paso(dt);
    const x0 = quien.pos.x, z0 = quien.pos.z; quien.avanzar(dt, pide, encara);
    chocar(quien.pos, usos.arrimada ? [] : obstaculos(usos.cajon > .3 && usos.uso !== "cajon" && !contenido() && acciones.uso !== CAJON.columna, usos.retrete > .15), borde, []); if (Math.hypot(quien.pos.x - x0 - quien.vel.x * dt, quien.pos.z - z0 - quien.vel.z * dt) > 1e-4) quien.frenada(x0, z0, dt);
    // Shadows are drawn anew one light at a time.
    vez = (vez + 1) % 3; focos.forEach((s, i) => { s.shadow.autoUpdate = false; if (vez === i || corte) s.shadow.needsUpdate = true; });
    // The light on her comes from the lamp in the middle.
    aux.copy(quien.pos).multiplyScalar(-1).setY(1.35).normalize(); l.uSol.value.copy(aux); l.uTras.value.set(-aux.x, .45, -aux.z).normalize();
    // Warm bounce from the lantern onto the underside of the suit.
    const rebote = Math.max(0, enseres.luz.intensity - .15) * .07;
    l.suelo.value.setRGB(.36 + rebote, .26 + .68 * rebote, .24 + .32 * rebote);
    for (const _ of avanzar(estado, dt, acciones.tiene)) ocurre("llena"); usos.despues(); persona.aplicar(dt); mostrar(dt); filmar(dt);
  }
  function dibujar() {
    persona.raiz.updateMatrixWorld(true); for (const { malla, de } of sombras) if (de) { malla.matrix.copy(de.matrixWorld); malla.matrixWorldNeedsUpdate = true; }
    quien.pies.forEach((p, i) => (i ? tinta.pieB : tinta.pieA).set(p.tobillo.x, p.tobillo.y - .06, p.tobillo.z));
    if (ritmo.nivel === 0) { camara.layers.enableAll(); renderer.render(escena, camara); } else tinta.pintar(renderer, escena, camara);
  }
  mostrar(1); queda.position.y = corre.position.y;
  return {
    /** `x` to the right and `y` ahead, from -1 to 1. */
    caminar(x: number, y: number) { const d = vista.leer(x, y); anda = Math.hypot(d.x, d.y) > .12; quiere.set(d.x, 0, -d.y); if (quiere.lengthSq() > 1) quiere.normalize(); quiere.multiplyScalar(VELOCIDAD); },
    saltar() { if (!acciones.ocupada && !usos.ocupada) quien.saltar(); },
    /** What is at hand: a column that still wants water (its number), "banco", "linterna", "cajon", "retrete", or null. */
    aMano: cerca,
    /** Does it. Once more, or walking away, leaves it. */
    usar, tocar, sacar,
    /** `entra`: part of a storm that comes through the wall, 1 with no bags. */
    estado: () => ({ columnas: estado.columnas.map((c) => ({ ...c })), entra: parte, uso: acciones.uso ?? usos.uso, fase: acciones.fase || usos.fase, linterna: usos.linterna, cajon: usos.cajon, puerta: usos.puerta, cerraria: usos.cerraria, retrete: usos.retrete, sentada: usos.sentada, x: quien.pos.x, z: quien.pos.z, rumbo: quien.rumbo }),
    /** Goes on from another day. */
    retomar(columnas: readonly { baja: number; enganchada: boolean; llave: number; agua: number }[], cerrada: boolean, x: number, z: number, rumbo: number) { estado.columnas.forEach((c, i) => Object.assign(c, columnas[i])); usos.puerta = +cerrada; this.poner(x, z, rumbo); },
    poner(x: number, z: number, rumbo: number) { quien.plantar(x, z, rumbo); manos.olvida(); vista.poner(rumbo); corte = true; },
    /** Place on the picture, from 0 to 1, of a column or of the way in. */
    enPantalla: (c: number | "puerta") => aLaVista(camara, c === "puerta" ? new Vector3(0, PUERTA.y, PUERTA.rueda.z) : new Vector3(...enColumna(c, 0, .80, .1)), quien.pos),
    paso, pintar(dt: number) { paso(dt); if (ritmo.paso(dt)) encuadrar(); dibujar(); },
    /** A free look, for tests and pictures: from `o` to `h`, in metres of the room. */
    mirar(o: readonly [number, number, number], h: readonly [number, number, number], fov = 50) { camara.position.set(...o); camara.lookAt(...h); const antes = camara.fov; camara.fov = fov; camara.updateProjectionMatrix(); camara.updateMatrixWorld(true); dibujar(); camara.fov = antes; camara.updateProjectionMatrix(); },
    banco: { camara, renderer, escena, tinta, luz, focos, quien, persona, material, acciones, usos, enseres, vista, estado, fijo },
    dispose() { observador.disconnect(); persona.dispose(); for (const x of [...propios, ...focos]) x.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); }, reducir,
  };
}
