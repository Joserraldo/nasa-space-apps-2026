/**
 * The pieces of the colony that stand outside: solar panels, cables and the antenna. They go on the same Jezero, with its ground, its
 * light and its shadows: this file builds that scene, brings the house, and adds to it. Nothing of jezero/ is changed: what she does with
 * her hands is slipped in at the three points where her walk, her pose and the picture pass.
 */
import { MeshLambertMaterial, Raycaster, Vector3, type Mesh, type Object3D } from "three";
import { SOL } from "../../jezero/acuarela";
import { chocar, CUERPO, type Caja } from "../../jezero/recorrido";
import { crearJezero, type SucesoJezero } from "../../jezero/escena";
import { hastaEscalones } from "../../jezero/camino";
import { alLugar } from "../../llegada/ilustracion";
import { ManosSuaves } from "../manos";
import { Acciones, type Cosa, type Datos, type Pide, type SucesoAccion } from "./acciones";
import { Apuntar } from "./accion-antena";
import { SeguirCuerda } from "./accion-cuerda";
import { Antena } from "./antena";
import { Red, type Cable, type Enchufe, tomasDeCasa } from "./cables";
import { C, celdas, gastado, preparar, trama } from "./forma";
import { Campo } from "./energia";
import { azDe, enRuta, esquiva, rodeo, type Circulo } from "./fisica";
import { aLaVista } from "../comun/vista";
import type { SitioId } from "../../jezero/recorrido";
import { ATRAS } from "../../jezero/solar";
import { ANTENA, CUERDA_HUECO, META, PANEL, TOMA_CASA } from "./medidas";
import { planoDe } from "./plano";
import { Senda } from "./senda";
import { Panel, type Pinturas } from "./panel";

export type SucesoAfuera = SucesoJezero | SucesoAccion;
/** How she finds the place when she comes out of the house: full, and with things as she left them. */
export interface AlVolver { paneles?: readonly { abre: number; az: number; polvo: number }[] | "listos"; /** Radians the dish looks away from the relay, which has gone on across the sky. */ antena?: { az: number; el: number }; /** It had already found it. */ enlazada?: boolean; /** Where she stood, if not at the door. */ ella?: { x: number; z: number; rumbo: number } }
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

export async function crearAfuera(contenedor: HTMLElement, reducir: boolean, ocurre: (s: SucesoAfuera, d?: Datos) => void = () => {}, vuelve?: AlVolver, lugar: SitioId = "llanura-central") {
  const s = await crearJezero(contenedor, reducir, (x) => ocurre(x));
  await s.traerCasa(lugar, !!vuelve);
  const b = s.banco, { quien, guardar, pintura, camara, escena, casa } = b, piso = b.chinas.sobre;
  const rc = casa.raiz.rotation.y, claro = { x: casa.raiz.position.x + ATRAS * Math.sin(rc), z: casa.raiz.position.z + ATRAS * Math.cos(rc) }, plano = planoDe(lugar, claro), CENTRAL = plano.central, CUERDA = plano.cuerda, PLATO = plano.antena;
  // By this chapter she has already driven her stake beside the steps: it does not ride on her back.
  b.estaca.puesta = true;

  // --- paint ------------------------------------------------------------------------------------------------------------
  const desgaste = gastado(guardar), metal = preparar(pintura("#ffffff"), desgaste, true, .12), plato = preparar(pintura("#ffffff"), desgaste, true, .10);
  const caras = new Map<number, MeshLambertMaterial>();
  const pinta: Pinturas = {
    metal,
    celdas: (col) => caras.get(col) ?? caras.set(col, preparar(pintura("#ffffff"), celdas(col, 5, guardar, 17 + col), false, .22)).get(col)!,
    polvo: (mapa) => { const m = preparar(pintura("#ffffff"), mapa, false); m.transparent = true; m.depthWrite = false; return m; },
  };

  // --- the things --------------------------------------------------------------------------------------------------------
  const sol = azDe(SOL), paneles = plano.paneles.map((p, i) => new Panel(p.en, p.mando, sol + p.de, pinta, guardar, piso, i + 3)), habia = vuelve?.paneles; paneles.forEach((p, i) => { const h = habia === "listos" ? { abre: 1, az: sol, polvo: .08 } : habia?.[i]; if (h) { p.abre = h.abre; p.az = h.az; p.capa.d.fill(h.polvo); } }); const campo = new Campo(SOL, paneles);
  const antena = new Antena(META.az + (vuelve?.antena?.az ?? 2.1), META.el + (vuelve?.antena?.el ?? -.14), metal, plato, guardar, piso, PLATO);
  for (const p of paneles) escena.add(alLugar(p.raiz), alLugar(p.puesto), alLugar(p.escoba));
  escena.add(alLugar(antena.raiz), alLugar(antena.puesto));

  // --- cables: every one from a plug to a plug --------------------------------------------------------------------------
  const central = V(CENTRAL.x, piso(CENTRAL.x, CENTRAL.z), CENTRAL.z), enCentral = (dx: number, dy: number, dz: number, nx: number, nz: number): Enchufe => ({ p: V(central.x + dx, central.y + dy, central.z + dz), n: V(nx, 0, nz) });
  // The inlet of the house stands beside its capsule; its cable goes into the wall, found by looking for it.
  casa.raiz.updateMatrixWorld(true);
  const enCasa = (u: number, y: number, w: number) => casa.alMundo(V(u, y, w)), lado = enCasa(1, 0, 0).sub(enCasa(0, 0, 0)), pieToma = enCasa(TOMA_CASA.u, 0, TOMA_CASA.w), yToma = piso(pieToma.x, pieToma.z) + .42;
  const paredes: Object3D[] = []; casa.raiz.traverse((o) => { if ((o as Mesh).isMesh && !(o as Mesh).customDepthMaterial) paredes.push(o); });
  const rayo = new Raycaster(V(pieToma.x, yToma, pieToma.z).addScaledVector(lado, 1), lado.clone().negate()); rayo.layers.enableAll();
  const toca = rayo.intersectObjects(paredes, false)[0], muro = toca ? toca.point : V(pieToma.x, yToma, pieToma.z).addScaledVector(lado, -1);
  const aCentral = V(central.x - pieToma.x, 0, central.z - pieToma.z).normalize();
  const { central: toma, casa: tomaMuro } = tomasDeCasa(V(pieToma.x, yToma, pieToma.z), aCentral, lado.clone().negate());
  const cables: Cable[] = [];
  const socalo = (puesto: { position: Vector3 }, ry: number): Enchufe => { const n = V(-Math.sin(ry), 0, -Math.cos(ry)); return { p: V(0, .045, 0).add(puesto.position).addScaledVector(n, .14), n, empalme: true }; };
  paneles.forEach((p, i) => {
    const q = p.raiz.position;
    cables.push({ de: { p: V(q.x, q.y + .20, q.z - .127), n: V(0, 0, -1) }, a: enCentral(-.25, .24, (i - 1) * .077, -1, 0), por: plano.dePanel[i]!, grueso: .019, color: C.naranja, marca: [C.blanca, C.amarillo, C.azul][i]!, banderas: true });
    cables.push({ de: socalo(p.puesto, p.ry), a: { p: V(q.x - .07, q.y + .18, q.z - .075), n: V(-1, 0, 0) }, grueso: .011, color: C.goma, marca: [C.blanca, C.amarillo, C.azul][i]! });
  });
  { const q = antena.raiz.position;
    cables.push({ de: socalo(antena.puesto, antena.ry), a: { p: V(q.x - .075, q.y + .34, q.z - .09), n: V(-1, 0, 0) }, grueso: .011, color: C.goma, marca: C.verde });
    cables.push({ de: { p: V(q.x, q.y + .34, q.z - .147), n: V(0, 0, -1) }, a: enCentral(0, .24, -.17, 0, -1), por: plano.deAntena, grueso: .016, color: C.azul, marca: C.verde, banderas: true }); }
  cables.push({ de: enCentral(.25, .24, 0, 1, 0), a: toma, por: plano.aCasa, grueso: .024, color: C.naranja, marca: C.rojo, banderas: true });
  cables.push({ de: tomaMuro, a: { p: muro.clone(), n: lado.clone(), asiento: .045 }, grueso: .015, color: C.naranja, marca: C.rojo });
  const lejosDe = (p: { x: number; z: number }, x: number, z: number, d: number) => Math.hypot(x - p.x, z - p.z) > d;
  /** Where she turns to go up the steps, and the opening of the rope: nothing thin stands there. */
  const pie = casa.alMundo(V(0, 0, 7.1)), h0 = CUERDA[CUERDA_HUECO]!, h1 = CUERDA[CUERDA_HUECO + 1]!, paso = { x: (h0.x + h1.x) / 2, z: (h0.z + h1.z) / 2 };
  const sitioBandera = (x: number, z: number) => plano.paneles.every((p) => lejosDe(p.en, x, z, 1.35) && lejosDe(p.mando, x, z, .8)) && lejosDe(PLATO.en, x, z, 1.35) && lejosDe(PLATO.mando, x, z, .5) && lejosDe(CENTRAL, x, z, .8) && lejosDe(pie, x, z, 1.3) && lejosDe(paso, x, z, 1.3) && enRuta(CUERDA, { x, z }).lejos > .80;
  const red = new Red(cables, central, toma, piso, sitioBandera, metal, preparar(pintura("#ffffff"), trama(guardar)), preparar(pintura("#e8dcc4"), null, false), guardar, CUERDA);
  escena.add(alLugar(red.raiz));
  b.sol.lejos.shadow.needsUpdate = true;

  // --- what is solid -----------------------------------------------------------------------------------------------------
  const fijas: Caja[] = [{ x: central.x, z: central.z, rumbo: 0, medioX: .26, medioZ: .18 }, { x: pieToma.x, z: pieToma.z, rumbo: 0, medioX: .08, medioZ: .08 },
    // The rope, but for its opening. Short of its posts, which are round: a box with her body added to it has corners she would catch on.
    ...CUERDA.slice(1).flatMap((q, i) => { const p = CUERDA[i]!; return i === CUERDA_HUECO ? [] : [{ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, rumbo: Math.atan2(q.x - p.x, q.z - p.z), medioX: .015, medioZ: Math.hypot(q.x - p.x, q.z - p.z) / 2 - .20 }]; })];
  const redondas: Circulo[] = [...paneles.flatMap((p) => [{ x: p.en_.x, z: p.en_.z, r: .26 }, { x: p.mando.x, z: p.mando.z, r: .12 }]), { x: PLATO.en.x, z: PLATO.en.z, r: .42 }, { x: PLATO.mando.x, z: PLATO.mando.z, r: .12 }, ...red.palos];
  /** The leaves of each panel and the bar of the dish, as they are now. */
  const barra = (): Caja[] => acciones.uso?.que === "antena" ? [] : [{ x: PLATO.en.x - Math.sin(antena.az) * antena.lejosBarra, z: PLATO.en.z - Math.cos(antena.az) * antena.lejosBarra, rumbo: antena.az, medioX: ANTENA.barra.medio, medioZ: .03 }];
  const hojas = (): Caja[] => [...barra(), ...paneles.map((p) => ({ x: p.en_.x + Math.sin(p.az) * (PANEL.cara + .01), z: p.en_.z + Math.cos(p.az) * (PANEL.cara + .01), rumbo: p.az, medioX: p.abre > .05 ? .72 : .38, medioZ: .085 }))];
  /** For going round: a panel open takes the whole circle it can turn in. */
  const bultos = (): Circulo[] => [...redondas.filter((c) => c.r > .05 && c.x !== PLATO.en.x && !paneles.some((p) => c.x === p.en_.x && c.z === p.en_.z)), { ...PLATO.en, r: .72 }, ...paneles.map((p) => ({ x: p.en_.x, z: p.en_.z, r: p.abre > .05 ? PANEL.barrido : .46 })), { x: central.x, z: central.z, r: .28 }, { x: pieToma.x, z: pieToma.z, r: .10 }];
  const dentro = (x: number, z: number) => [...fijas, ...hojas()].some((c) => { const sn = Math.sin(c.rumbo), k = Math.cos(c.rumbo), dx = x - c.x, dz = z - c.z; return Math.abs(dx * k - dz * sn) < c.medioX && Math.abs(dx * sn + dz * k) < c.medioZ; }) || redondas.some((c) => c.r > .05 && Math.hypot(x - c.x, z - c.z) < c.r * .7);

  // --- her hands, slipped into the walk ----------------------------------------------------------------------------------
  const acciones = new Acciones(quien, paneles, campo, bultos, (x, d) => ocurre(x, d));
  const apuntar = acciones.oficios.antena = new Apuntar(acciones, antena); acciones.oficios.cuerda = new SeguirCuerda(acciones, piso, CUERDA);
  if (vuelve?.enlazada) apuntar.enlazada = true;
  const manos = new ManosSuaves(quien);
  const pide: Pide = { x: 0, y: 0, va: { x: 0, z: 0 } }, va = V(0, 0, 0), cuerpo = { inclina: 0, baja: 0 };
  const suelo0 = quien.suelo!, piernas = (quien as unknown as { piernas: { estorbo: ((x: number, z: number) => boolean) | null } }).piernas, estorbo0 = piernas.estorbo;
  quien.suelo = (x, z) => red.encima(x, z, suelo0(x, z));
  piernas.estorbo = (x, z) => !!estorbo0?.(x, z) || dentro(x, z);
  const avanzar = quien.avanzar.bind(quien), aplicar = b.persona.aplicar.bind(b.persona), estampar = b.huellas.estampar.bind(b.huellas);
  /** Whether her body fits along that way, as far as a step goes. */
  const cabe = (x: number, z: number) => { const { x: px, z: pz } = quien.pos; for (let d = .10; d <= .46; d += .06) for (const w of [0, -.235, .235]) if (piernas.estorbo!(px + x * d - z * w, pz + z * d + x * w)) return false; return true; };
  const palos = redondas.filter((c) => c.r <= .12), _va = V(0, 0, 0); let porDonde: 1 | -1 = 1;
  let sombra = 0, huella = "";
  quien.avanzar = (dt, quiere, encara) => {
    const x0 = quien.pos.x, z0 = quien.pos.z, ocupada = acciones.ocupada; let e = encara;
    if (ocupada) { e = acciones.antes(dt, pide, va, cuerpo) ?? quien.rumbo; quiere = va; } else { cuerpo.inclina *= Math.max(0, 1 - dt * 6); cuerpo.baja *= Math.max(0, 1 - dt * 6);
      const l = Math.hypot(quiere.x, quiere.z), por = l > .05 && e === undefined ? esquiva(quien.pos, quiere.x / l, quiere.z / l, palos, CUERPO + .03, cabe, porDonde) : null; if (por) { porDonde = por.lado; quiere = _va.set(por.x * l, 0, por.z * l); } }
    manos.paso(dt);
    if (ocupada || cuerpo.inclina > .002) { quien.inclina = cuerpo.inclina; quien.baja = cuerpo.baja; }
    avanzar(dt, quiere, e);
    chocar(quien.pos, redondas, () => -9, [...fijas, ...hojas()]);
    if (Math.hypot(quien.pos.x - x0 - quien.vel.x * dt, quien.pos.z - z0 - quien.vel.z * dt) > 1e-4) quien.frenada(x0, z0, dt);
  };
  b.persona.aplicar = (dt) => { pasoNuestro(dt); aplicar(dt); };

  function pasoNuestro(dt: number): void {
    campo.avanzar(dt);
    paneles.forEach((p, i) => { p.poner(campo.vista.paneles[i]!.aguja, Math.min(1, dt * 6)); p.pintar(); });
    red.medir(campo.parte); antena.poner(apuntar.recibe, apuntar.enlazada);
    // The still shadow of the place is drawn again only when something has turned.
    sombra += dt; if (sombra > .2) { sombra = 0; const h = paneles.map((p) => `${p.az.toFixed(2)},${p.abre.toFixed(2)}`).join() + antena.az.toFixed(2) + antena.el.toFixed(2); if (h !== huella) { huella = h; b.sol.lejos.shadow.needsUpdate = true; } }
    filmar(dt);
  }

  // --- the picture: from one side while her hands work -------------------------------------------------------------------
  const ojo = V(0, 0, 0), mira = V(0, 0, 0), ojoMeta = V(0, 0, 0), miraMeta = V(0, 0, 0), lejos = V(0, 0, 0);
  let cerca = 0;
  function filmar(dt: number): void {
    const u = acciones.uso, si = u && acciones.fase !== "va";
    if (si) {
      const p = paneles[u.i]!;
      // Along the rope, from over her shoulder and from the side away from the house, whose porch would get in the way.
      if (u.que === "cuerda") { const fx = -Math.sin(quien.rumbo), fz = -Math.cos(quien.rumbo), lado = Math.cos(quien.rumbo) > 0 ? -1 : 1; miraMeta.set(quien.pos.x + fx * .9, quien.pos.y + .65, quien.pos.z + fz * .9); ojoMeta.set(quien.pos.x - fx * 2.3 + Math.cos(quien.rumbo) * 1.0 * lado, quien.pos.y + 2.25, quien.pos.z - fz * 2.3 - Math.sin(quien.rumbo) * 1.0 * lado); }
      else if (u.que === "antena") { miraMeta.copy(antena.raiz.position).lerp(quien.pos, .45).y += .95; ojoMeta.copy(quien.alMundo(lejos.set(1.35, 1.45, 1.75))); }
      else if (u.que === "barrer" && acciones.fase === "barre") { miraMeta.copy(p.raiz.position).y += .82; const a = p.az + .95; ojoMeta.set(p.en_.x + Math.sin(a) * 2.5, p.raiz.position.y + 1.65, p.en_.z + Math.cos(a) * 2.5); }
      else { miraMeta.copy(p.raiz.position).lerp(quien.pos, .45).y += .80; ojoMeta.copy(quien.alMundo(lejos.set(1.75, 1.55, 1.35))); }
      const k = cerca < .01 || reducir ? 1 : 1 - Math.exp(-dt * 3); ojo.lerp(ojoMeta, k); mira.lerp(miraMeta, k);
    }
    cerca += ((si ? 1 : 0) - cerca) * (reducir ? 1 : Math.min(1, dt * 1.8));
  }
  b.huellas.estampar = (r) => {
    if (cerca > .003) { const c = cerca * cerca * (3 - 2 * cerca), q0 = camara.quaternion.clone(); camara.position.lerp(ojo, c); camara.lookAt(mira); const q1 = camara.quaternion.clone(); camara.quaternion.copy(q0).slerp(q1, c); camara.updateMatrixWorld(true); }
    estampar(r);
  };

  for (const p of paneles) p.pintar(true);
  // Out of the house: on its porch, with the door shut behind her.
  if (vuelve?.ella) s.poner(vuelve.ella.x, vuelve.ella.z, vuelve.ella.rumbo); else if (vuelve) { const p = casa.alMundo(V(0, 0, 4.42)); s.poner(p.x, p.z, casa.raiz.rotation.y + Math.PI); } else s.poner(CENTRAL.x + 1.75, CENTRAL.z - .75, Math.PI * .47);
  let lleva = { x: 0, y: 0 };
  /** Up on the porch or on its steps, between the rails: there is one way down. */
  function enEscalones(): boolean { const p = casa.aCasa(quien.pos.clone()); return Math.abs(p.x) < .8 && p.z > 2.4 && p.z < 6.7; }
  /** The door, for who is before it; from anywhere else, the foot of the steps, which is the only way up, by the opening of the rope and round the panels if they are in between. */
  // The steps as one thing, and a little of the ground before them: she comes to them from the front, not round the end of a rail.
  const medio = casa.alMundo(V(0, 0, 4.75)), escalera: Caja = { x: medio.x, z: medio.z, rumbo: casa.raiz.rotation.y, medioX: .75, medioZ: 2.05 };
  const senda = new Senda(CUERDA, CUERDA_HUECO, [...fijas.slice(0, 2), ...casa.cajas(), escalera]), alPie = casa.alMundo(V(0, .7, 7.35));
  /** A turn of the way, at the height of her waist; towards the camera it comes down to the ground, or it would be drawn right over her as if she were there. */
  const vuelta = (x: number, z: number): Vector3 => { const m = camara.matrixWorld.elements, l = Math.hypot(m[8]!, m[10]!) || 1, k = Math.min(1, Math.max(0, ((x - quien.pos.x) * m[8]! + (z - quien.pos.z) * m[10]!) / l)); return V(x, piso(x, z) + .7 * (1 - k), z); };
  const haciaPuerta = (): Vector3 => { const q = casa.aCasa(quien.pos.clone()); const e = hastaEscalones(q.x, q.z); if (!e) return casa.puerta(V(0, 0, 0)); if (Math.abs(q.x) < .7 && q.z < 7.4 && q.z > 2.4) return casa.alMundo(V(e.x, .7, e.z)); const h = rodeo(quien.pos, senda.hacia(quien.pos, alPie), bultos()); return vuelta(h.x, h.z); };
  /** A panel or the dish; or, with the rope or the house in between, the first turn of the way there. */
  const haciaCosa = (c: number | "antena"): Vector3 => { const mando = c === "antena" ? plano.antena.mando : plano.paneles[c]!.mando, h = senda.hacia(quien.pos, mando); return h !== mando ? vuelta(h.x, h.z) : c === "antena" ? antena.raiz.position.clone().add(V(0, 1, 0)) : paneles[c]!.puesto.position.clone().add(V(0, .8, 0)); };
  return {
    /** `x` to the right and `y` ahead, from -1 to 1. While her hands are busy they work the thing. */
    caminar(x: number, y: number) {
      lleva = { x, y }; const m = camara.matrixWorld.elements, rx = m[0]!, rz = m[2]!, l = Math.hypot(rx, rz) || 1;
      pide.x = x; pide.y = y; pide.va = { x: (rx * x + rz * y) / l, z: (rz * x - rx * y) / l };
      if (acciones.ocupada) s.caminar(0, 0); else s.caminar(x, y);
    },
    saltar() { if (!acciones.ocupada) s.saltar(); },
    /** What is at hand: one of the things outside, the lever or the door of the house (1, 2), or nothing. */
    aMano: (): Cosa | 1 | 2 | null => acciones.aMano() ?? (s.aMano() || null),
    /** Does it. Once more lets it go. `false` lets go of the lever of the house. */
    usar(si = true) {
      if (!si) { s.usarCasa(false); return; }
      const c = acciones.aMano(); if (c || acciones.ocupada) { if (!acciones.ocupada) s.caminar(0, 0); acciones.usar(c); } else s.usarCasa(true);
    },
    estado: () => ({
      uso: acciones.uso ? { ...acciones.uso } : null, fase: acciones.fase, llega: acciones.llega,
      paneles: paneles.map((p, i) => ({ abre: p.abre, az: p.az, ...campo.vista.paneles[i]! })),
      watts: campo.vista.wattsTotales, parte: campo.parte,
      antena: { az: antena.az, el: antena.el, ...apuntar.recibe, enlazada: apuntar.enlazada },
      x: quien.pos.x, z: quien.pos.z, rumbo: quien.rumbo, pide: lleva,
    }),
    /** Place on the picture, from 0 to 1, of the post that works a panel, the dish or the door of the house. */
    enPantalla: (c: number | "antena" | "puerta") => aLaVista(camara, c === "puerta" ? haciaPuerta() : enEscalones() ? casa.alMundo(V(0, .7, 7.6)) : haciaCosa(c), quien.pos),
    haciaPuerta,
    /** What stays for the next time she comes out. */
    quedan: () => paneles.map((p) => ({ abre: p.abre, az: p.az, polvo: p.capa.media() })),
    plano,
    /** Some sols go by: dust settles on the open panels. */
    soles(n: number) { campo.soles(n); for (const p of paneles) p.pintar(true); },
    poner(x: number, z: number, rumbo: number) { if (acciones.ocupada) { acciones.usar(); } s.poner(x, z, rumbo); },
    paso: s.paso,
    pintar: s.pintar,
    /** A free look, for tests and pictures: from `o` to `h`, in metres of the world, `y` over the ground of that place. */
    mirar(o: readonly [number, number, number], h: readonly [number, number, number], fov = 50) {
      const f = camara.fov, m = camara.position.clone(), t = camara.quaternion.clone(); camara.fov = fov; camara.updateProjectionMatrix();
      camara.position.set(o[0], b.suelo(o[0], o[2]) + o[1], o[2]); camara.lookAt(h[0], b.suelo(h[0], h[2]) + h[1], h[2]); camara.updateMatrixWorld(true);
      b.persona.raiz.updateMatrixWorld(true); s.sombras(); b.alumbrar(); estampar(b.renderer); b.tinta.pintar(b.renderer, escena, camara);
      camara.fov = f; camara.position.copy(m); camara.quaternion.copy(t); camara.updateProjectionMatrix();
    },
    banco: { ...b, jezero: s, paneles, campo, antena, apuntar, red, acciones, cuerpo, bultos, hojas, redondas, fijas, CUERPO, casaMuro: !!toca },
    dispose() { s.dispose(); },
  };
}
