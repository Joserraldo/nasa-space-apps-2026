/** Grey volumes of the exterior: ground and far rim. No final materials yet (step 2 of GUIA-ESCENARIOS). */
import { BufferAttribute, BufferGeometry, Mesh, type Material } from "three";
import type { DEM } from "../../environment/dem";
import { alturaLejos, CAMPO, hondura, LEJOS, quebradas } from "./terreno";

type Guardar = <T extends { dispose(): void }>(x: T) => T;

export function campo(y: Float32Array, material: Material, guardar: Guardar): Mesh {
  const { x0, z0, paso, nx, nz } = CAMPO, p = new Float32Array(nx * nz * 3), indices: number[] = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    p.set([x0 + i * paso, y[k]!, z0 + j * paso], k * 3);
    if (i < nx - 1 && j < nz - 1) indices.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
  }
  const g = guardar(new BufferGeometry());
  g.setAttribute("position", new BufferAttribute(p, 3));
  g.setAttribute("aHondo", new BufferAttribute(hondura(y), 1));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function lejania(dem: DEM, material: Material, guardar: Guardar): Mesh {
  const vueltas = 768, anillos = 80, p: number[] = [], hondo: number[] = [], indices: number[] = [];
  for (let j = 0; j <= anillos; j++) {
    const d = LEJOS.desde * (LEJOS.hasta / LEJOS.desde) ** (j / anillos);
    for (let i = 0; i <= vueltas; i++) {
      const a = (i % vueltas) / vueltas * Math.PI * 2;
      p.push(Math.sin(a) * d, alturaLejos(dem, a, d) + quebradas(a, d), -Math.cos(a) * d);
      hondo.push(Math.min(1, Math.max(0, .5 - quebradas(a, d) / (d * .018))));
      if (i < vueltas && j < anillos) { const k = j * (vueltas + 1) + i; indices.push(k, k + 1, k + vueltas + 1, k + 1, k + vueltas + 2, k + vueltas + 1); }
    }
  }
  const g = guardar(new BufferGeometry());
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute("aHondo", new BufferAttribute(new Float32Array(hondo), 1));
  g.setIndex(indices);
  g.computeVertexNormals();
  return new Mesh(g, material);
}
