import type { PerspectiveCamera, Vector3 } from "three";
/** Place on the picture, from 0 to 1. What is behind the camera is told at the edge of its side, so that she knows which way to turn. */
export function aLaVista(camara: PerspectiveCamera, p: Vector3): { x: number; y: number } {
  const v = p.clone().applyMatrix4(camara.matrixWorldInverse); if (v.z > -.05) return { x: v.x < 0 ? 0 : 1, y: .5 };
  v.applyMatrix4(camara.projectionMatrix); return { x: Math.min(1, Math.max(0, (v.x + 1) / 2)), y: Math.min(1, Math.max(0, (1 - v.y) / 2)) };
}
