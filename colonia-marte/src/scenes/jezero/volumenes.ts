/** Grey volumes of the exterior: ground, far rim and rocks. No final materials yet (step 2 of GUIA-ESCENARIOS). */
import { BufferAttribute, BufferGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Material } from "three";
import type { DEM } from "../../environment/dem";
import { noise } from "../../environment/noise";
import { alturaLejos, CAMPO, hondura, LEJOS, quebradas, type Roca } from "./terreno";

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

/** Three worn boulders, each a ball pushed in and out. The widest point measures 1, as the collision does. */
export function pedregal(lista: readonly Roca[], suelo: (x: number, z: number) => number, material: Material, guardar: Guardar): Group {
  const grupo = new Group(), v = new Vector3(), giro = new Quaternion(), eje = new Vector3(0, 1, 0), talla = new Vector3(), m4 = new Matrix4();
  // Pebbles, the ones she steps over, are simpler and throw no shadow.
  for (let f = 0; f < 6; f++) {
    const grande = f < 3, g = guardar(new IcosahedronGeometry(1, grande ? 2 : 1)), p = g.getAttribute("position");
    let ancho = 0;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = .72 + .5 * noise(v.x * 1.3 + v.y + 9 * f, v.z * 1.3 - v.y, 40 + f);
      v.multiplyScalar(k);
      ancho = Math.max(ancho, Math.hypot(v.x, v.z));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.scale(1 / ancho, 1 / ancho, 1 / ancho);
    g.computeVertexNormals();
    const suyas = lista.filter((r) => r.forma === f % 3 && r.choca === grande), malla = new InstancedMesh(g, material, suyas.length);
    // On a slope a rock sits as low as its lowest side.
    const apoyo = (r: Roca) => { const e = r.r * .7; return Math.min(suelo(r.x - e, r.z), suelo(r.x + e, r.z), suelo(r.x, r.z - e), suelo(r.x, r.z + e)); };
    suyas.forEach((r, i) => malla.setMatrixAt(i, m4.compose(v.set(r.x, apoyo(r) + r.r * r.chata * .28, r.z), giro.setFromAxisAngle(eje, r.giro), talla.set(r.r, r.r * r.chata, r.r))));
    malla.castShadow = grande;
    malla.receiveShadow = true;
    malla.frustumCulled = false;
    grupo.add(malla);
  }
  return grupo;
}
