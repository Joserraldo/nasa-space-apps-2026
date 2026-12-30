/** The lantern she takes down and the drawer she pulls out, with what is kept in it: food in pouches and a board game. */
import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, PointLight, SphereGeometry, TorusGeometry, Vector3, type Material } from "three";
import { CONTENIDO } from "./alcance";
import { caja } from "../comun/formas";
import { en, HECHOS, Obra, torno, tubo, type Hecho } from "../entrada/obra";
import { BOLSA, CAJON, COLUMNAS, enColumna, LINTERNA, RETRETE } from "./medidas";

type Guardar = <T extends { dispose(): void }>(x: T) => T;
const CHAPA: Hecho = { color: "#c9c4b8", gasto: .5, brillo: .3 }, FONDO: Hecho = { color: "#8d877c", brillo: .1 };
const BOLSITA = ["#d7a13c", "#7e9a4f", "#b8553c"].map((color): Hecho => ({ color, brillo: .5 })), PAPEL: Hecho = { color: "#e8e2d2", brillo: .1 };
const TABLERO: Hecho = { color: "#3f6d66", brillo: .2 }, CASILLA: Hecho = { color: "#e6d9b4", brillo: .15 }, FICHA: readonly Hecho[] = ["#c8432f", "#2f5f9e", "#e2b92e"].map((color) => ({ color, brillo: .6 }));

/** A pouch of food: a soft belly with its two welded ends flat. */
function bolsita(o: Obra, h: Hecho, x: number, y: number, z: number, giro: number): void {
  o.pon(new SphereGeometry(1, 16, 10).scale(.036, .022, .056), h, en(x, y + .020, z, 0, giro));
  for (const s of [-1, 1]) o.pon(caja(.056, .006, .016, .003), HECHOS.acero, en(x + s * .058 * Math.sin(giro), y + .018, z + s * .058 * Math.cos(giro), 0, giro));
  o.pon(caja(.040, .004, .040, .002), PAPEL, en(x, y + .0405, z, 0, giro));
}
/** The drawer in its own frame: +x to her right, +z out into the room, its front at z = 0 and its middle at x = 0. */
export function obraCajon(): Obra {
  const o = new Obra(), ancho = CAJON.x1 - CAJON.x0 - .008, mango = CAJON.mango - (CAJON.x0 + CAJON.x1) / 2, fondo = .255;
  // The front, its handle on two posts, and the tray behind: its sides are low, to see in.
  o.pon(caja(ancho, .270, .020, .008), CHAPA, en(0, .175, -.010));
  o.pon(new CylinderGeometry(.011, .011, .12, 12), HECHOS.agarre, en(mango, CAJON.y, .022, 0, 0, Math.PI / 2)); for (const x of [-.052, .052]) o.pon(new CylinderGeometry(.006, .006, .028, 8), HECHOS.acero, en(mango + x, CAJON.y, .010, Math.PI / 2));
  o.pon(caja(ancho - .03, .012, fondo, .004), FONDO, en(0, .100, -.020 - fondo / 2));
  for (const x of [-1, 1]) o.pon(caja(.012, .075, fondo, .005), CHAPA, en(x * (ancho / 2 - .020), .132, -.020 - fondo / 2));
  o.pon(caja(ancho - .03, .075, .012, .005), CHAPA, en(0, .132, -.020 - fondo));
  const piso = .106;
  // Food, to the left.
  bolsita(o, BOLSITA[0]!, -.150, piso, -.085, .12); bolsita(o, BOLSITA[1]!, -.070, piso, -.090, -.10); bolsita(o, BOLSITA[1]!, -.148, piso, -.200, -.2); bolsita(o, BOLSITA[0]!, -.068, piso, -.205, .15);
  return o;
}

/** A handle is part of the object, so it keeps its position relative to the hands. */
function asa(o: Obra, x: number, y: number, z: number, largo: number): void {
  o.pon(new CylinderGeometry(.008, .008, largo, 10), HECHOS.agarre, en(x, y, z, 0, 0, Math.PI / 2));
}
/** The top pouch hangs by two straps attached to its welded ends. */
function obraComida(): Obra {
  const o = new Obra(), { asaX, asaY, asaZ } = CONTENIDO.comida, giro = .5;
  bolsita(o, BOLSITA[2]!, 0, 0, 0, giro);
  asa(o, asaX, asaY, asaZ, .05);
  for (const s of [-1, 1]) {
    o.pon(tubo([[s * .058 * Math.sin(giro), .018, s * .058 * Math.cos(giro)], [asaX + s * .021, asaY, asaZ]], .003, 6), HECHOS.tela);
  }
  return o;
}
/** The board, counters and die travel together. Its origin is the underside of the tray. */
function obraJuego(): Obra {
  const o = new Obra(), lado = .190, { asaX, asaY, asaZ } = CONTENIDO.juego;
  for (const x of [-asaX, asaX]) {
    asa(o, x, asaY, asaZ, .052);
    for (const d of [-.020, .020]) o.pon(new CylinderGeometry(.004, .004, asaY - .010, 6), HECHOS.acero, en(x + d, (asaY + .010) / 2, asaZ));
  }
  o.pon(caja(lado, .014, lado, .006), TABLERO, en(0, .007, 0));
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2 === 0) o.pon(caja(.030, .004, .030, .002), CASILLA, en((i - 2) * .033, .015, (j - 2) * .033));
  [[-2, -2], [0, -1], [1, 1], [2, -2], [-1, 2], [2, 0]].forEach(([i, j], k) => { const h = FICHA[k % 3]!, x = i! * .033, z = j! * .033; o.pon(torno([[0, 0], [.012, 0], [.011, .005], [.005, .018], [.007, .022], [0, .022]], 14), h, en(x, .016, z)); o.pon(new SphereGeometry(.0085, 12, 8), h, en(x, .043, z)); });
  o.pon(caja(.030, .030, .030, .008), PAPEL, en(.030, .031, .060, 0, .6)); for (const [x, z] of [[-.007, -.007], [0, 0], [.007, .007]]) o.pon(new SphereGeometry(.0032, 6, 4), HECHOS.oscuro, en(.030 + x!, .046, .060 + z!));
  return o;
}
/** The lantern round its grip, which runs along z: two straps down to the cap, a round glass in a cage and the base. */
export function obraLinterna(): Obra {
  const o = new Obra(), r = LINTERNA.agarre;
  o.pon(new CylinderGeometry(r, r, .085, 12), HECHOS.agarre, en(0, 0, 0, Math.PI / 2));
  for (const z of [-1, 1]) o.pon(tubo([[0, 0, z * .040], [0, -.006, z * .048], [0, -.040, z * .040], [0, -.052, z * .030]], .004, 6), HECHOS.acero);
  o.pon(torno([[0, -.068], [.030, -.068], [.043, -.066], [.040, -.056], [.018, -.047], [0, -.045]], 24), HECHOS.roja);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, s = Math.sin(a), c = Math.cos(a); o.pon(tubo([[.031 * s, -.066, .031 * c], [.042 * s, -.100, .042 * c], [.031 * s, -.136, .031 * c]], .0028, 5), HECHOS.acero); }
  o.pon(torno([[0, -.170], [.030, -.170], [.042, -.164], [.044, -.146], [.034, -.134], [0, -.134]], 24), HECHOS.roja);
  return o;
}
/** A dry emergency toilet: hinge on the shelf, oval seat, side grip and a collapsible collection pouch. */
function crearRetrete(material: Material, guardar: Guardar) {
  const r = RETRETE, base = new Group(), soporte = new Obra(), marco = new Obra();
  base.position.set(...enColumna(r.columna, r.x, r.y, BOLSA.r - r.frente));
  base.rotation.y = COLUMNAS[r.columna]! + Math.PI;
  for (const lado of [-1, 1]) {
    soporte.pon(caja(.035, .095, .10, .008), HECHOS.acero, en(lado * .095, -.025, -.035));
    marco.pon(caja(.027, .095, .027, .008), HECHOS.aluminio, en(lado * .066, .046, 0));
  }
  soporte.pon(new CylinderGeometry(.016, .016, .27, 12), HECHOS.agarre, en(0, 0, 0, 0, 0, Math.PI / 2));
  marco.pon(new TorusGeometry(.112, .027, 10, 36).scale(1, .94, .65), PAPEL, en(0, .145, 0));
  marco.pon(tubo([[-.134, .13, 0], [-.157, .16, 0], [-.153, r.alto, 0], [-.133, r.alto, 0]], .009, 8), HECHOS.acero);
  marco.pon(new CylinderGeometry(.011, .011, .112, 12), HECHOS.roja, en(r.mango, r.alto, 0, 0, 0, Math.PI / 2));
  const asiento = marco.malla(material, guardar);
  const bolsa = new Obra().pon(torno([[0, -.205], [.074, -.205], [.086, -.185], [.096, -.052], [.108, -.018], [.098, 0], [.088, -.018], [.081, -.055], [.068, -.178], [0, -.181]], 24), TABLERO).malla(material, guardar);
  bolsa.rotation.x = -Math.PI / 2;
  bolsa.position.set(0, .145, .008);
  asiento.add(bolsa);
  base.add(soporte.malla(material, guardar), asiento);
  return { base, poner(abierto: number) {
    asiento.rotation.x = abierto * Math.PI / 2;
    bolsa.scale.y = .08 + .92 * abierto;
  } };
}

export function crearEnseres(material: Material, guardar: Guardar) {
  const a = COLUMNAS[CAJON.columna]!, cajon = obraCajon().malla(material, guardar);
  cajon.position.set(...enColumna(CAJON.columna, (CAJON.x0 + CAJON.x1) / 2, 0, BOLSA.r - CAJON.frente)); cajon.rotation.y = a + Math.PI;
  const cerrado = cajon.position.clone();
  const comida = obraComida().malla(material, guardar), juego = obraJuego().malla(material, guardar);
  const enCajon = (malla: Mesh, centro: typeof CONTENIDO[keyof typeof CONTENIDO]) => {
    malla.quaternion.copy(cajon.quaternion);
    const local = new Vector3(centro.x, centro.y, centro.z).applyQuaternion(cajon.quaternion);
    malla.position.addVectors(cerrado, local);
    return local;
  };
  const lugarComida = enCajon(comida, CONTENIDO.comida), lugarJuego = enCajon(juego, CONTENIDO.juego);
  const farol = new Group(), cuerpo = obraLinterna().malla(material, guardar), vidrio = new Mesh(guardar(torno([[.022, -.136], [.031, -.122], [.035, -.100], [.030, -.080], [.020, -.066]], 24)), guardar(new MeshBasicMaterial({ color: "#ffe6a8" }))), arilla = new Mesh(guardar(new TorusGeometry(.037, .002, 5, 24).rotateX(Math.PI / 2)), vidrio.material);
  // So small that the shadow maps would only speckle it black.
  cuerpo.receiveShadow = false; arilla.position.y = -.100; farol.add(cuerpo, vidrio, arilla);
  // Its light goes with it; dim while it charges on the bracket.
  const luz = new PointLight("#ffd08a", .15, 2.8, 1.5);
  const retrete = crearRetrete(material, guardar);
  return { piezas: [cajon, farol, retrete.base, comida, juego] as readonly (Mesh | Group)[], luz, comida, juego,
    /** `sale` 0 to 1; `asa`: where the grip is; `rumbo`: the way the grip runs; `mano`: whether she has it. */
    poner(sale: number, asa: { x: number; y: number; z: number }, rumbo: number, mano: boolean, dt: number, abierto = 0, contenido: "comida" | "juego" | null = null, objeto?: Vector3): void {
      retrete.poner(abierto);
      cajon.position.set(cerrado.x - Math.sin(a) * CAJON.saca * sale, cerrado.y, cerrado.z - Math.cos(a) * CAJON.saca * sale);
      if (contenido === "comida" && objeto) comida.position.copy(objeto);
      else comida.position.addVectors(cajon.position, lugarComida);
      if (contenido === "juego" && objeto) juego.position.copy(objeto);
      else juego.position.addVectors(cajon.position, lugarJuego);
      farol.position.set(asa.x, asa.y, asa.z); farol.rotation.y = rumbo;
      luz.position.set(asa.x, asa.y - .10, asa.z); luz.intensity += ((mano ? 2.4 : .15) - luz.intensity) * Math.min(1, dt * 4);
    },
  };
}
