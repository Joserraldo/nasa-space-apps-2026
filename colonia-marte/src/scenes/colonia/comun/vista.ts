import type { PerspectiveCamera, Vector3 } from "three";
/** Metres. */
const CINTURA = .7;
const entre01 = (v: number): number => Math.min(1, Math.max(0, v));
/**
 * Place on the picture, from 0 to 1. What is out of it is told at the edge, where the way to it leaves the picture: from the waist of `ella`, who is told by her feet, as if seen from above. So pushing
 * towards the ring is always going there, and with the thing behind her it is at the bottom and turns her round. Told at half height it sent her sideways for ever.
 */
export function aLaVista(camara: PerspectiveCamera, p: Vector3, ella: Vector3): { x: number; y: number } {
  const v = p.clone().applyMatrix4(camara.matrixWorldInverse), h = ella.clone().setY(ella.y + CINTURA).applyMatrix4(camara.matrixWorldInverse), dx = (v.x - h.x) / camara.aspect, dz = v.z - h.z, delante = v.z < -.05;
  v.applyMatrix4(camara.projectionMatrix); const alto = delante ? entre01((1 - v.y) / 2) : 0; if (delante && Math.abs(v.x) <= 1) return { x: (v.x + 1) / 2, y: alto };
  h.applyMatrix4(camara.projectionMatrix); const x = entre01((h.x + 1) / 2), y = entre01((1 - h.y) / 2);
  const hasta = Math.min(Math.abs(dx) < 1e-9 ? Infinity : (dx > 0 ? 1 - x : x) / Math.abs(dx), dz < 1e-9 ? Infinity : (1 - y) / dz);
  // Ahead, no higher than it would be seen: as it comes into the picture the ring does not jump.
  return hasta === Infinity ? { x, y } : { x: entre01(x + dx * hasta), y: Math.max(alto, entre01(y + dz * hasta)) };
}
