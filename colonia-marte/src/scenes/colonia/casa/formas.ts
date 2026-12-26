/** As `caja` of the entrance with a single step round each edge: a third of the triangles, for a room full of small things. */
import { BoxGeometry, type BufferGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const caja = (x: number, y: number, z: number, canto = .006): BufferGeometry => canto >= .004 ? new RoundedBoxGeometry(x, y, z, 1, Math.min(canto, x / 2.01, y / 2.01, z / 2.01)) : new BoxGeometry(x, y, z);
