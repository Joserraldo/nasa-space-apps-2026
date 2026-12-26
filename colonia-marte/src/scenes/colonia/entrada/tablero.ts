/** Air control on the parting wall: the hand wheel of the valve, the round gauge over it and the pipes that join them to where the air comes out. */
import { Group, type Material } from "three";
type Guardar = <T extends { dispose(): void }>(x: T) => T;
export class Tablero {
  readonly raiz = new Group(); readonly valvula = new Group(); readonly aguja = new Group();
  constructor(_material: Material, _guardar: Guardar) { this.raiz.add(this.valvula, this.aguja); }
  /** `giro` of the valve in radians; `kpa` that the needle shows. */
  poner(giro: number, _kpa: number): void { this.valvula.rotation.z = giro; }
}
