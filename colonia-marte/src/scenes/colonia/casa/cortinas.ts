/** The curtains as they are seen: a sheet that folds on its rail (`cortina.ts`), its rings and the tab to pull it by. */
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, TorusGeometry, Vector3, type Material } from "three";
import { pliegue, PLIEGUES, Vuelo } from "./cortina";
import { altoTirador, borde, xRiel } from "./estado";
import { LITERAS, type Litera } from "./medidas";

const NU = PLIEGUES * 8 + 1;
/** Heights of the rows, top to bottom; pairs close together make sharp edges of the hems and of the woven stripe. */
const FILAS = [0, .07, .075, .25, .45, .62, .735, .74, .80, .805, .93, .935, 1], NV = FILAS.length;
export class Cortina {
  readonly raiz = new Group();
  private g = new BufferGeometry(); private pos = new Float32Array(NU * NV * 3); private anillas: InstancedMesh; private tirador: Mesh; private vuelo = new Vuelo(NU);
  /** The sheet itself. */ readonly hoja: Mesh;
  private antes = -1; private zAntes = new Float32Array(NU);
  constructor(readonly l: Litera, material: Material, metal: Material, guardar: <T extends { dispose(): void }>(x: T) => T) {
    const col = new Float32Array(NU * NV * 3), hecho = new Float32Array(NU * NV * 3), base = new Color(l.color), c = new Color(), ind: number[] = [];
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      // A hem at top and bottom and two woven stripes.
      const w = FILAS[j]!; c.copy(base); if (w < .072 || w > .932) c.multiplyScalar(.62); else if (w > .737 && w < .802) c.lerp(new Color("#e8dcc4"), .6); c.toArray(col, (j * NU + i) * 3); hecho.set([0, 0, -1], (j * NU + i) * 3);
      if (i + 1 < NU && j + 1 < NV) { const a = j * NU + i; ind.push(a, a + NU, a + 1, a + 1, a + NU, a + NU + 1); }
    }
    this.g.setAttribute("position", new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage)); this.g.setAttribute("color", new BufferAttribute(col, 3)); this.g.setAttribute("aHecho", new BufferAttribute(hecho, 3)); this.g.setIndex(ind); guardar(this.g);
    const m = new Mesh(this.g, material); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    this.anillas = new InstancedMesh(guardar(colorear(new TorusGeometry(.017, .004, 5, 12), "#a9a9ab", [.85, .4, .5])), metal, PLIEGUES + 1); this.anillas.frustumCulled = false;
    this.tirador = new Mesh(guardar(colorear(new TorusGeometry(.038, .010, 6, 16).scale(.8, 1.3, 1), "#d9a23a", [0, .9, .35])), metal); this.tirador.rotation.y = Math.PI / 2;
    this.hoja = m; this.raiz.add(m, this.anillas, this.tirador); this.poner(l.abierta, 0);
  }
  /** `a` 0 shut, 1 gathered. Only worked out while it moves or swings. */
  poner(a: number, dt: number): void {
    const l = this.l, largo = l.z1 - l.z0, z0 = l.junta === "z0" ? l.z0 : l.z1, w = borde(l, a) - z0;
    let vivo = false;
    if (dt > 0) vivo = this.vuelo.paso(dt, (i) => { const z = z0 + w * i / (NU - 1), v = (z - this.zAntes[i]!) / dt; this.zAntes[i] = z; return Math.max(-1, Math.min(1, v)) * .09; });
    else for (let i = 0; i < NU; i++) this.zAntes[i] = z0 + w * i / (NU - 1);
    if (a === this.antes && !vivo) return; this.antes = a;
    const abajo = l.base - (l.base < 1 ? .16 : .035), arriba = l.riel;
    for (let j = 0; j < NV; j++) {
      const v = FILAS[j]!, y = arriba + (abajo - arriba) * v;
      for (let i = 0; i < NU; i++) {
        const u = i / (NU - 1), f = pliegue(u, a, largo), z = z0 + w * u, donde = (z - l.z0) / largo;
        // Held by the rings at the top, the folds open a little towards the hem; the two edges are free of zigzag.
        const x = xRiel(l, donde) + l.lado * (f * (.65 + .35 * v) + .006 * Math.sin(u * 31) * v), caida = v === 1 ? .014 * Math.abs(f) / .045 : 0, o = (j * NU + i) * 3;
        this.pos[o] = x; this.pos[o + 1] = y - caida; this.pos[o + 2] = z + this.vuelo.x[i]! * v * v;
      }
    }
    this.g.getAttribute("position").needsUpdate = true; this.g.computeVertexNormals();
    const m = new Matrix4();
    for (let k = 0; k <= PLIEGUES; k++) { const u = k / PLIEGUES, z = z0 + w * u; m.makeRotationY(Math.PI / 2 * Math.min(1, a * 1.4)).setPosition(xRiel(l, (z - l.z0) / largo), l.riel + .020, z); this.anillas.setMatrixAt(k, m); }
    this.anillas.instanceMatrix.needsUpdate = true;
    this.tirador.position.set(this.manija(a).x, altoTirador(l), z0 + w);
  }
  /** Where the tab is: on the room side of the leading edge. */
  manija(a: number, salida = new Vector3()): Vector3 { const l = this.l, z = borde(l, a); return salida.set(xRiel(l, (z - l.z0) / (l.z1 - l.z0)) - l.lado * .025, altoTirador(l), z); }
}
/** Gives a geometry the numbers the finish of the house reads. */
export function colorear<T extends BufferGeometry>(g: T, color: string, hecho: readonly [number, number, number]): T {
  const n = g.getAttribute("position").count, c = new Color(color), col = new Float32Array(n * 3), h = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); h.set(hecho, i * 3); }
  g.setAttribute("color", new BufferAttribute(col, 3)); g.setAttribute("aHecho", new BufferAttribute(h, 3)); return g;
}
export const crearCortinas = (material: Material, metal: Material, guardar: <T extends { dispose(): void }>(x: T) => T): Cortina[] => LITERAS.map((l) => new Cortina(l, material, metal, guardar));
