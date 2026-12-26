/** A round pressure hatch: its frame stays in the wall, its leaf swings on a hinge, and a hand wheel moves the dogs that hold it. */
import { Group, type Material } from "three";
import { ESCOTILLA, HOJA, PASO, type Cual } from "./medidas";
import { en, HECHOS, Obra, torno } from "./obra";
type Guardar = <T extends { dispose(): void }>(x: T) => T;
export class Escotilla {
  readonly raiz = new Group(); readonly hoja = new Group(); readonly volante = new Group();
  constructor(readonly cual: Cual, material: Material, guardar: Guardar) {
    const e = ESCOTILLA[cual], m = (o: Obra) => o.malla(material, guardar);
    this.hoja.position.set(e.gozne, PASO.centro, e.z); this.volante.position.set(-e.gozne, 0, e.hacia * (HOJA.grueso + .06));
    this.raiz.add(m(new Obra().pon(torno([[PASO.radio, -.03], [PASO.radio + .1, -.03], [PASO.radio + .1, .03], [PASO.radio, .03], [PASO.radio, -.03]]), HECHOS.acero, en(0, PASO.centro, e.z, Math.PI / 2))), this.hoja);
    this.hoja.add(m(new Obra().pon(torno([[0, 0], [HOJA.radio, 0], [HOJA.radio, HOJA.grueso], [0, HOJA.grueso]]), HECHOS.blanca, en(-e.gozne, 0, e.hacia < 0 ? -HOJA.grueso : 0, Math.PI / 2))), this.volante);
    this.volante.add(m(new Obra().pon(torno([[HOJA.volante - .012, -.012], [HOJA.volante + .012, -.012], [HOJA.volante + .012, .012], [HOJA.volante - .012, .012], [HOJA.volante - .012, -.012]]), HECHOS.roja, en(0, 0, 0, Math.PI / 2))));
  }
  /** `abre` 0 shut to 1 lying along its hinge; `giro` turn of the wheel in radians; `seguros` 0 free to 1 holding. */
  poner(abre: number, giro: number, _seguros: number): void { const e = ESCOTILLA[this.cual]; this.hoja.rotation.y = abre * HOJA.abierta * Math.sign(e.gozne) * e.hacia * -1; this.volante.rotation.z = giro; }
}
