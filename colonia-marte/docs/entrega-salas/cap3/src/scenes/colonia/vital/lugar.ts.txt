/** What stops her feet and how much air there is round the camera. No scene. */
import { Vector3 } from "three";
import { camino } from "../entrada/lugar";
import { ALTO, RACK, RECTO } from "./medidas";
export { camino };
/** Zero at the faces of the racks and at the foot of the heads; the body is added by `chocar`. */
export const borde = (x: number, z: number): number => Math.max(Math.abs(x) - (RACK.frente - .03), Math.abs(z) - (RECTO - .04));
export function aire(p: Vector3): number {
  return Math.min(RACK.frente - .12 - Math.abs(p.x), RECTO - .05 - Math.abs(p.z), p.y - .05, ALTO - .30 - p.y);
}
