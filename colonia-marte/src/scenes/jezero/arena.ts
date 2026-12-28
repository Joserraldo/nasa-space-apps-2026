/** Sand thrown by a footstep. On Mars there is hardly any air to hold it: every grain draws an arc and falls, nothing floats. */
import { Color, DynamicDrawUsage, IcosahedronGeometry, InstancedMesh, Matrix4, Object3D, type Material } from "three";
import { COLOR } from "./acuarela";

/** Metres per second squared, the same as in the walk (personas/andar.ts). */
export const GRAVEDAD = 3.71;
export const GRANOS = 60;
/** Steps whose sand can be in the air at once; the longest arc lasts less than two steps. */
const TANDAS = 4;
/** Seconds a grain rests on the ground while it sinks into it. */
const QUEDA = .35;

export interface Grano { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; cae: number; talla: number }
/** Seconds until a grain thrown from the ground is back at the same height. */
export const vuelo = (vy: number): number => 2 * vy / GRAVEDAD;

/** The foot that has just touched the ground: it was in the air before this step of the walk and no longer is. */
export const queCae = <P extends { vuela: boolean }>(volaban: readonly boolean[], pies: readonly P[]): P | undefined => pies.find((p, i) => volaban[i] && !p.vuela);

/** Grains of one step: most go back and to the sides, low, as the sole pushes the sand. `rumbo` is where she looks (0 is -z). */
export function levantar(x: number, y: number, z: number, rumbo: number, azar: () => number): Grano[] {
  return Array.from({ length: GRANOS }, () => {
    const a = rumbo + (azar() - .5) * 4.4, v = .12 + .42 * azar(), vy = .32 + .62 * azar() ** 1.6;
    return { x: x + Math.sin(a) * .05, y, z: z + Math.cos(a) * .05, vx: Math.sin(a) * v, vy, vz: Math.cos(a) * v, t: 0, cae: vuelo(vy), talla: .0035 + .005 * azar() ** 2 };
  });
}
/** Where a grain is now. After the fall it stays where it landed. */
export function lugar(g: Grano): { x: number; y: number; z: number } {
  const t = Math.min(g.t, g.cae);
  return { x: g.x + g.vx * t, y: g.y + g.vy * t - GRAVEDAD / 2 * t * t, z: g.z + g.vz * t };
}

export class Arena {
  readonly malla: InstancedMesh;
  private granos: (Grano | null)[] = Array.from({ length: GRANOS * TANDAS }, () => null);
  private tanda = 0;
  private semilla = 5;
  private molde = new Object3D();
  private nada = new Matrix4().makeScale(0, 0, 0);
  private azar = () => (this.semilla = (this.semilla * 16807) % 2147483647) / 2147483647;

  constructor(material: Material, private suelo: (x: number, z: number) => number, guardar: <T extends { dispose(): void }>(x: T) => T) {
    // Not in the depth: the ink would draw a ring round each grain.
    material.depthWrite = false;
    this.malla = guardar(new InstancedMesh(guardar(new IcosahedronGeometry(1, 0)), material, this.granos.length));
    this.malla.instanceMatrix.setUsage(DynamicDrawUsage);
    this.malla.frustumCulled = false;
    this.malla.renderOrder = 2;
    const tono = new Color(), claro = new Color(COLOR.claro), polvo = new Color(COLOR.polvo);
    this.granos.forEach((_, i) => { this.malla.setMatrixAt(i, this.nada); this.malla.setColorAt(i, tono.copy(polvo).lerp(claro, this.azar())); });
    this.malla.visible = false;
  }
  pisar(x: number, y: number, z: number, rumbo: number): void {
    // How long each one falls depends on the ground it meets, which may be lower or higher than the foot.
    levantar(x, Math.max(y, this.suelo(x, z)), z, rumbo, this.azar).forEach((g, i) => { this.granos[this.tanda * GRANOS + i] = { ...g, cae: Infinity }; });
    this.tanda = (this.tanda + 1) % TANDAS;
    this.malla.visible = true;
  }
  paso(dt: number): void {
    if (!this.malla.visible) return;
    let quedan = 0;
    this.granos.forEach((g, i) => {
      if (!g) return;
      g.t += dt;
      const p = lugar(g), piso = this.suelo(p.x, p.z);
      if (g.cae === Infinity && p.y <= piso && g.t * GRAVEDAD > g.vy) g.cae = g.t;
      if (g.t > g.cae + QUEDA) { this.granos[i] = null; this.malla.setMatrixAt(i, this.nada); return; }
      quedan++;
      const s = g.talla * (1 - Math.max(0, g.t - g.cae) / QUEDA);
      this.molde.position.set(p.x, Math.max(p.y, piso), p.z);
      this.molde.scale.setScalar(s);
      this.molde.updateMatrix();
      this.malla.setMatrixAt(i, this.molde.matrix);
    });
    this.malla.instanceMatrix.needsUpdate = true;
    this.malla.visible = quedan > 0;
  }
}
