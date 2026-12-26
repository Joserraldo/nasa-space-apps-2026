/** What is used in the entrance: the bench along the wall with its tools, the hooks, the ring for the helmet, gloves, boots, the brush and the vacuum with its hose. */
import { Group, type Material } from "three";
type Guardar = <T extends { dispose(): void }>(x: T) => T;
export class Enseres {
  /** `cepillo` and `boquilla` can be taken in the hand: their origin is the middle of the handle, with the handle along +y and what works at -y. */
  readonly raiz = new Group(); readonly cepillo = new Group(); readonly boquilla = new Group();
  constructor(_material: Material, _guardar: Guardar) { this.raiz.add(this.cepillo, this.boquilla); }
}
