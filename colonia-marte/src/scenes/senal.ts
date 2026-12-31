/** Where a place is on the picture, also when it is out of it: then, the side to turn to. */
import { Vector3, type PerspectiveCamera } from "three";

export interface Senal { /** From 0 to 1, left to right and top to bottom. */ x: number; y: number; /** Out of the picture: -1 to the left, 1 to the right, 2 behind whoever looks; 0 when it is seen. */ lado: -1 | 0 | 1 | 2 }
const _c = new Vector3(), _p = new Vector3();
/** Room kept at the edges, so that a mark is never cut. */
const BORDE = .06;
export function senalar(v: Vector3, camara: PerspectiveCamera): Senal {
  _c.copy(v).applyMatrix4(camara.matrixWorldInverse); _p.copy(v).project(camara);
  const x = (_p.x + 1) / 2, y = (1 - _p.y) / 2;
  if (_c.z < 0 && x > BORDE && x < 1 - BORDE) return { x, y: Math.min(.86, Math.max(.16, y)), lado: 0 };
  // What is behind is not to one side: the way there is back.
  if (_c.z > 0 && Math.abs(_c.x) < _c.z * 1.4) return { x: .5, y: .72, lado: 2 };
  const lado = _c.x >= 0 ? 1 : -1;
  return { x: lado > 0 ? 1 - BORDE : BORDE, y: .5, lado };
}
