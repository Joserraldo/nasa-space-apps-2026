/** Something she does with her hands that lives in a file of its own. */
import type { Vector3 } from "three";
import type { Pide } from "./acciones";
import type { Punto } from "./fisica";
export interface Oficio {
  /** Says where she could start it from: `mira(x, z, how far, handicap)`. */
  sitio(mira: (x: number, z: number, hasta: number, pesa?: number) => void, p: Punto): void;
  empieza(): void;
  antes(dt: number, p: Pide, pide: Vector3, cuerpo: { inclina: number; baja: number }): number | undefined;
}
