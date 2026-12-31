/**
 * Levels of the same piece, one after the other in its index: for near, for far and for very far (tools/aligerar-exterior.mjs). They share their points, so nothing is loaded twice.
 * Each piece chooses by itself just before it is drawn: a lighter one is used when what it is off by is about a pixel on this screen, with this lens.
 */
import { Box3, Vector3, type BufferGeometry, type Mesh, type Object3D, type PerspectiveCamera } from "three";

/** Metres each level may be off by, and pixels that may be seen as: to go to it, and to come back. The first one is always good. */
const FALLA = [0, .008, .025], VA = 1.2, VUELVE = 1.4;
const _p = new Vector3();
/** Level for a piece at `d` metres, on a picture `alto` pixels high seen through a lens of `fov` degrees. `antes` is the one it has: near the edge it does not go to and fro. */
export function nivel(d: number, alto: number, fov: number, antes: number, hay = FALLA.length): number {
  const px = alto / (2 * Math.max(d, .01) * Math.tan(fov * Math.PI / 360)); let n = 0;
  while (n + 1 < hay && FALLA[n + 1]! * px < (antes > n ? VUELVE : VA)) n++; return n;
}

/** `userData.niveles`: how many numbers of the index are of each level, as the file says. Without it there is only one, and nothing changes. */
export function conNiveles<M extends Mesh>(malla: M, de: Object3D): M {
  const largos = de.userData.niveles as number[] | undefined, g = malla.geometry as BufferGeometry; if (!largos || !g.index) return malla;
  const desde = largos.map((_, i) => largos.slice(0, i).reduce((a, b) => a + b, 0)), caja = new Box3(); g.computeBoundingBox(); caja.copy(g.boundingBox!); g.setDrawRange(0, largos[0]!); let n = 0;
  malla.onBeforeRender = (r, _escena, camara) => {
    const c = camara as PerspectiveCamera; if (!c.isPerspectiveCamera) return;
    n = nivel(caja.distanceToPoint(malla.worldToLocal(_p.setFromMatrixPosition(c.matrixWorld))), r.domElement.height, c.fov, n, largos.length); g.setDrawRange(desde[n]!, largos[n]!);
  };
  return malla;
}
