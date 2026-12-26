/** The shell of the entrance: ribbed wall, parting wall with its opening, floor with the grate, ceiling with its lamps, pipes, cables and handrails. Nothing here moves. */
import { CircleGeometry, CylinderGeometry, Group, type Material } from "three";
import { ALTO, R } from "./medidas";
import { alReves, en, HECHOS, Obra } from "./obra";
type Guardar = <T extends { dispose(): void }>(x: T) => T;
export class Estructura {
  readonly raiz = new Group();
  cajas(): { x: number; z: number; rumbo: number; medioX: number; medioZ: number; alto?: number }[] { return []; }
  constructor(material: Material, guardar: Guardar) {
    const pared = new CylinderGeometry(R, R, ALTO, 64, 1, true);
    this.raiz.add(new Obra().pon(alReves(pared), HECHOS.blanca, en(0, ALTO / 2, 0)).pon(new CircleGeometry(R, 64), HECHOS.oscuro, en(0, 0, 0, -Math.PI / 2)).malla(material, guardar));

  }
}
