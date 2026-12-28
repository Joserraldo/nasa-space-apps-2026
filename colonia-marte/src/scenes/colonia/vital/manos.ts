/** What her hands move and what the water does: the loose hose with its plug, the lever of the tap and the two clear stretches. */
import { BufferAttribute, BufferGeometry, CubicBezierCurve3, CylinderGeometry, DynamicDrawUsage, Group, Mesh, QuadraticBezierCurve3, SphereGeometry, TorusGeometry, Vector3, type Material } from "three";
import { en, HECHOS, Obra, type Hecho } from "../entrada/obra";
import { caja } from "../comun/formas";
import type { Estado } from "./estado";
import { HASTA_UNION } from "./estado";
import { COLORES } from "./tubos";
import { ENCHUFE, enLinea, enRack, LINEA, LLAVE, RACK } from "./medidas";

type Guardar = <T extends { dispose(): void }>(x: T) => T;
const cuela = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const enPared = ([z, y, f]: readonly [number, number, number]) => new Vector3(-RACK.frente + f, y, z);
const COLGADO = enPared(ENCHUFE.colgado), BOCA = enPared(ENCHUFE.boca), ANTES = BOCA.clone().setX(BOCA.x + ENCHUFE.antes);
const CURVA = new QuadraticBezierCurve3(COLGADO, new Vector3(-RACK.frente + .12, .68, (COLGADO.z + BOCA.z) / 2), ANTES);
/** Share of the way that ends in front of the port; the rest is pushing the plug in. */
const LLEGA = .76;
/** Middle of the plug, from 0 (hanging) to 1 (in the port). */
export function enchufeEn(toma: number, salida = new Vector3()): Vector3 {
  return toma <= LLEGA ? CURVA.getPoint(cuela(toma / LLEGA), salida) : salida.copy(ANTES).lerp(BOCA, cuela((toma - LLEGA) / (1 - LLEGA)));
}
/** A grip of the coupling, where a hand takes it: 1 right, -1 left. It turns clockwise as she sees it. */
export function empunadura(e: Estado, lado: 1 | -1, salida = new Vector3()): Vector3 {
  const g = e.giro * ENCHUFE.giro, c = enchufeEn(e.toma, salida); c.x += .024; c.y -= lado * Math.sin(g) * ENCHUFE.manos; c.z -= lado * Math.cos(g) * ENCHUFE.manos; return c;
}
/** Direction of the bar of the coupling, towards her right. */
export const ejeBarra = (e: Estado, salida = new Vector3()): Vector3 => salida.set(0, -Math.sin(e.giro * ENCHUFE.giro), -Math.cos(e.giro * ENCHUFE.giro));
/** The lever where the hand holds it, and where it points. */
export function ejePalanca(e: Estado, salida = new Vector3()): Vector3 { const g = e.llave * Math.PI / 2; return salida.set(0, Math.cos(g), Math.sin(g)); }
export function enPalanca(e: Estado, salida = new Vector3()): Vector3 { const d = ejePalanca(e, salida).multiplyScalar(LLAVE.largo - .028), [x, y, z] = enLinea(LINEA.llave, LINEA.y, LLAVE.fuera); return d.set(x, y + d.y, z + d.z); }

const BRILLO: Hecho = { color: "#e8f4f8", brillo: .9 }, SOMBRA: Hecho = { color: "#1d242c", brillo: .6 };
/** A tube of which only the back half is drawn, with its rings and two streaks of light: it reads as glass and shows what runs inside. Along +z, from 0 to `largo`. */
function visor(o: Obra, largo: number, r: number, m: ReturnType<typeof en>): void {
  const v = new Obra();
  v.pon(caja(.006, r * 2.1, largo, .002), SOMBRA, en(-r - .001, 0, largo / 2));
  for (let k = 0; k <= 5; k++) v.pon(new TorusGeometry(r + .002, k % 5 ? .0035 : .009, 6, 20), k % 5 ? HECHOS.aluminio : HECHOS.laton, en(0, 0, largo * k / 5));
  for (const a of [.75, -.55]) v.pon(new CylinderGeometry(.0022, .0022, largo, 5), BRILLO, en(Math.cos(a) * (r + .002), Math.sin(a) * (r + .002), largo / 2, Math.PI / 2));
  o.suma(v, m);
}
export function crearManos(material: Material, agua: Material, guardar: Guardar) {
  const raiz = new Group(), malla = (o: Obra, m: Material = material) => { const x = o.malla(m, guardar); return x; };
  // Fixed: the tap, the casing of both clear stretches and the union.
  const fijo = new Obra();
  const [lx, ly, lz] = enLinea(LINEA.llave, LINEA.y, LINEA.f);
  fijo.pon(new CylinderGeometry(.030, .030, .07, 16), HECHOS.laton, en(lx, ly, lz, Math.PI / 2)).pon(new CylinderGeometry(.013, .013, LLAVE.fuera - LINEA.f, 10), HECHOS.acero, en((lx - RACK.frente + LLAVE.fuera) / 2, ly, lz, 0, 0, Math.PI / 2));
  for (const s of [-.035, .035]) fijo.pon(new CylinderGeometry(.033, .033, .012, 6), HECHOS.laton, en(lx, ly, lz + s, Math.PI / 2));
  // Arrow under the tap: the way the water goes.
  fijo.pon(caja(.004, .010, .06, .002), HECHOS.agarre, en(lx + .012, ly - .062, lz)).pon(new CylinderGeometry(.0001, .016, .030, 4), HECHOS.agarre, en(lx + .012, ly - .062, lz - .045, -Math.PI / 2));
  const [z0, z1] = LINEA.visor, [vx, vy] = enLinea(z0, LINEA.y, LINEA.f);
  visor(fijo, z0 - z1, .024, en(vx, vy, z1));
  const [ux, uy, uz] = enLinea(LINEA.union, LINEA.y, LINEA.f); fijo.pon(new CylinderGeometry(.031, .031, .07, 14), HECHOS.acero, en(ux, uy, uz, Math.PI / 2)).pon(new CylinderGeometry(.035, .035, .016, 6), HECHOS.laton, en(ux, uy, uz - .03, Math.PI / 2));
  const tramo = enRack("agua", .17, .815, .012), sube = .17;
  const v2 = new Obra(); visor(v2, sube, .019, en(0, 0, 0)); fijo.suma(v2, en(tramo[0], tramo[1], tramo[2], -Math.PI / 2, Math.PI / 2));
  raiz.add(malla(fijo));

  // Water: a column that grows along each stretch, with air bubbles that ride on it.
  const col = (r: number) => guardar(new CylinderGeometry(r, r, 1, 14).rotateX(Math.PI / 2).translate(0, 0, .5));
  const uno = new Mesh(col(.0195), agua); uno.position.set(vx, vy, z0); uno.rotation.y = Math.PI; raiz.add(uno);
  const dos = new Mesh(col(.0155), agua); dos.position.set(...tramo); dos.rotation.x = -Math.PI / 2; raiz.add(dos);
  const burbuja = guardar(new SphereGeometry(.007, 8, 6)), claro = new Obra().pon(burbuja, BRILLO).malla(agua, guardar).geometry;
  const burbujas = Array.from({ length: 7 }, () => { const b = new Mesh(claro, agua); raiz.add(b); return b; });

  // The plug: it rides on `enchufe`, and its coupling turns on `acople`.
  const enchufe = new Group(), acople = new Group(); enchufe.rotation.y = Math.PI / 2; enchufe.add(acople); raiz.add(enchufe);
  const quieto = new Obra().pon(new CylinderGeometry(.024, .024, .05, 14), HECHOS.acero, en(0, -.030, .024)).pon(new CylinderGeometry(.028, .028, .016, 6), HECHOS.laton, en(0, -.052, .024));
  const gira = new Obra();
  gira.pon(new CylinderGeometry(.027, .027, .075, 18), HECHOS.acero, en(0, 0, .006, Math.PI / 2)).pon(new CylinderGeometry(.022, .022, .03, 14), HECHOS.laton, en(0, 0, -.045, Math.PI / 2));
  gira.pon(new TorusGeometry(.030, .009, 8, 24), HECHOS.roja, en(0, 0, .002)).pon(new TorusGeometry(.028, .004, 6, 20), HECHOS.acero, en(0, 0, .042));
  gira.pon(new CylinderGeometry(.008, .008, .20, 10), HECHOS.acero, en(0, 0, .024, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) { gira.pon(new CylinderGeometry(.012, .012, .050, 12), HECHOS.agarre, en(s * ENCHUFE.manos, 0, .024, 0, 0, Math.PI / 2)); gira.pon(new SphereGeometry(.012, 10, 8), HECHOS.roja, en(s * (ENCHUFE.manos + .032), 0, .024)); }
  for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3 + .5 + ENCHUFE.giro; gira.pon(caja(.012, .008, .016, .002), HECHOS.acero, en(.030 * Math.cos(a), .030 * Math.sin(a), -.030, 0, 0, a)); }
  const mq = malla(quieto), mg = malla(gira); enchufe.add(mq); acople.add(mg);

  // The hose: a ring of points every step along a curve that is drawn again when the plug moves.
  const PASOS = 26, LADOS = 9, RADIO = .019, pos = new Float32Array((PASOS + 1) * LADOS * 3), nor = new Float32Array(pos.length), idx: number[] = [];
  for (let i = 0; i < PASOS; i++) for (let k = 0; k < LADOS; k++) { const a = i * LADOS + k, b = i * LADOS + (k + 1) % LADOS; idx.push(a, a + LADOS, b, b, a + LADOS, b + LADOS); }
  const gm = guardar(new BufferGeometry()); gm.setIndex(idx); gm.setAttribute("position", new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage)); gm.setAttribute("normal", new BufferAttribute(nor, 3).setUsage(DynamicDrawUsage));
  // It takes the colours of used water from the same paint as the pipes.
  const tono = new Obra().pon(new CylinderGeometry(1, 1, 1, 3), { color: COLORES.usada, gasto: 0, brillo: .5 }).malla(material, guardar).geometry;
  const colores = tono.getAttribute("color"), hecho = tono.getAttribute("aHecho"), n = pos.length / 3, col3 = new Float32Array(n * 3), hec3 = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const raya = Math.floor(i / LADOS) % 3 ? 1 : .72; col3.set([colores.getX(0) * raya, colores.getY(0) * raya, colores.getZ(0) * raya], i * 3); hec3.set([hecho.getX(0), hecho.getY(0), hecho.getZ(0)], i * 3); }
  gm.setAttribute("color", new BufferAttribute(col3, 3)); gm.setAttribute("aHecho", new BufferAttribute(hec3, 3)); tono.dispose();
  const manguera = new Mesh(gm, material); manguera.castShadow = manguera.receiveShadow = true; manguera.frustumCulled = false; raiz.add(manguera);
  const P0 = new Vector3(ux, uy, uz - .035), curva = new CubicBezierCurve3(P0, new Vector3(ux + .02, uy - .13, uz - .13), new Vector3(), new Vector3());
  const c = new Vector3(), t = new Vector3(), a = new Vector3(), b = new Vector3(), v = new Vector3();
  let dibujada = -1;
  function tender(centro: Vector3): void {
    curva.v3.set(centro.x + .024, centro.y - .06, centro.z); curva.v2.set(centro.x + .055, centro.y - .19, centro.z + .02);
    for (let i = 0; i <= PASOS; i++) {
      curva.getPoint(i / PASOS, c); curva.getTangent(i / PASOS, t); a.set(1, 0, 0).addScaledVector(t, -t.x).normalize(); b.crossVectors(t, a);
      for (let k = 0; k < LADOS; k++) { const g = k / LADOS * Math.PI * 2; v.copy(a).multiplyScalar(Math.cos(g)).addScaledVector(b, Math.sin(g)); const j = (i * LADOS + k) * 3; nor.set([v.x, v.y, v.z], j); pos.set([c.x + v.x * RADIO, c.y + v.y * RADIO, c.z + v.z * RADIO], j); }
    }
    gm.getAttribute("position").needsUpdate = gm.getAttribute("normal").needsUpdate = true;
  }

  const palanca = new Group(), mango = new Group(); palanca.position.set(...enLinea(LINEA.llave, LINEA.y, LLAVE.fuera)); palanca.rotation.y = Math.PI / 2; palanca.add(mango); raiz.add(palanca);
  mango.add(malla(new Obra().pon(caja(.020, LLAVE.largo, .014, .006), HECHOS.roja, en(0, LLAVE.largo / 2 - .01, 0)).pon(new SphereGeometry(.015, 12, 8), HECHOS.roja, en(0, LLAVE.largo - .012, 0)).pon(new CylinderGeometry(.014, .014, .024, 12), HECHOS.acero, en(0, 0, .002, Math.PI / 2))));

  const centro = new Vector3();
  let reloj = 0;
  return {
    raiz,
    poner(e: Estado, dt: number) {
      enchufeEn(e.toma, centro); enchufe.position.copy(centro); acople.rotation.z = -e.giro * ENCHUFE.giro; mango.rotation.z = e.llave * Math.PI / 2;
      if (Math.abs(e.toma - dibujada) > 1e-5) { tender(centro); dibujada = e.toma; }
      const p1 = Math.min(1, e.agua / HASTA_UNION), p2 = Math.max(0, (e.agua - HASTA_UNION) / (1 - HASTA_UNION)), largo = (z0 - z1) * p1;
      uno.visible = p1 > .001; uno.scale.z = Math.max(.001, largo); dos.visible = p2 > .001; dos.scale.z = Math.max(.001, sube * p2);
      // Bubbles go only while the water goes on to the processor.
      reloj += dt * (e.agua >= 1 ? 1 : 0);
      burbujas.forEach((m, i) => {
        const s = (i / burbujas.length + reloj * .55) % 1, en1 = i < 5; m.visible = e.agua >= 1;
        if (en1) m.position.set(vx + .017 * Math.cos(i * 2.4), vy + .012 * Math.sin(i * 2.4), z0 - (z0 - z1) * s); else m.position.set(tramo[0] + .013, tramo[1] + sube * s, tramo[2] + .008 * Math.sin(i * 3));
      });
    },
  };
}
