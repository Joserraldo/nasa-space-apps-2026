/** Grey volumes of the exterior: ground, far rim, rocks, slabs and the rover. No final materials yet (step 2 of GUIA-ESCENARIOS). */
import { BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type Material } from "three";
import type { DEM } from "../../environment/dem";
import { noise } from "../../environment/noise";
import { ROVER, SITIOS } from "./recorrido";
import { alturaLejos, CAMPO, leer, LEJOS, type Roca } from "./terreno";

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
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function lejania(dem: DEM, material: Material, guardar: Guardar): Mesh {
  const vueltas = 256, anillos = 64, p: number[] = [], indices: number[] = [];
  for (let j = 0; j <= anillos; j++) {
    const d = LEJOS.desde * (LEJOS.hasta / LEJOS.desde) ** (j / anillos);
    for (let i = 0; i <= vueltas; i++) {
      const a = (i % vueltas) / vueltas * Math.PI * 2;
      p.push(Math.sin(a) * d, alturaLejos(dem, a, d), -Math.cos(a) * d);
      if (i < vueltas && j < anillos) { const k = j * (vueltas + 1) + i; indices.push(k, k + 1, k + vueltas + 1, k + 1, k + vueltas + 2, k + vueltas + 1); }
    }
  }
  const g = guardar(new BufferGeometry());
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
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

/** Pale paving stones of the plain, as in the pictures of the crater floor. They lie flat: she walks over them. */
export function losas(suelo: (x: number, z: number) => number, material: Material, guardar: Guardar): InstancedMesh {
  const g = guardar(new CircleGeometry(1, 6)), m4 = new Matrix4(), q = new Quaternion(), arriba = new Vector3(0, 0, 1), normal = new Vector3(), v = new Vector3(), t = new Vector3(), lista: Matrix4[] = [];
  let s = 91;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647, [cx, cz] = SITIOS["llanura-central"].en;
  for (let i = 0; i < 520; i++) {
    const a = azar() * Math.PI * 2, d = 7.5 * Math.sqrt(azar()), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, r = (.12 + .34 * azar()) * (1 - .4 * d / 7.5), e = .4;
    if (lista.some((o) => Math.hypot(o.elements[12]! - x, o.elements[14]! - z) < r * 1.9)) continue;
    normal.set(suelo(x - e, z) - suelo(x + e, z), 2 * e, suelo(x, z - e) - suelo(x, z + e)).normalize();
    q.setFromUnitVectors(arriba, normal).multiply(new Quaternion().setFromAxisAngle(arriba, azar() * 6.3));
    lista.push(m4.clone().compose(v.set(x, suelo(x, z) + .012, z), q, t.set(r, r * (.65 + .35 * azar()), 1)));
  }
  const malla = new InstancedMesh(g, material, lista.length);
  lista.forEach((m, i) => malla.setMatrixAt(i, m));
  malla.receiveShadow = true;
  malla.frustumCulled = false;
  return malla;
}

/** Perseverance as volumes. NASA gives about 3 x 2.7 x 2.2 m and wheels of 0.526 m; the rest is placed by eye from pictures. Its front looks to -z. */
export function rover(suelo: (x: number, z: number) => number, material: Material, guardar: Guardar): Group {
  const r = new Group(), poner = (g: BufferGeometry, x: number, y: number, z: number, rx = 0, rz = 0) => {
    const m = new Mesh(guardar(g), material);
    m.position.set(x, y, z);
    m.rotation.set(rx, 0, rz);
    m.castShadow = m.receiveShadow = true;
    r.add(m);
    return m;
  };
  const barra = (a: readonly [number, number, number], b: readonly [number, number, number], grueso: number) => {
    const de = new Vector3(...a), hasta = new Vector3(...b), m = poner(new CylinderGeometry(grueso, grueso, de.distanceTo(hasta), 8), 0, 0, 0);
    m.position.copy(de).lerp(hasta, .5);
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), hasta.sub(de).normalize());
  };
  poner(new BoxGeometry(1.45, .48, 1.75), 0, .92, .05);
  poner(new BoxGeometry(1.6, .06, 1.95), 0, 1.19, .05);
  poner(new CylinderGeometry(.30, .30, .62, 14), 0, 1.16, 1.18, 1.05);                       // power source, tilted at the back
  for (const s of [-1, 1]) {
    for (const z of [-1.18, 0, 1.14]) poner(new CylinderGeometry(.263, .263, .30, 20), s * 1.17, .263, z, 0, Math.PI / 2);
    barra([s * .98, .90, -.12], [s * .98, .50, -1.18], .045);
    barra([s * .98, .90, -.12], [s * .98, .62, .58], .045);
    barra([s * .98, .62, .58], [s * .98, .40, 0], .04);
    barra([s * .98, .62, .58], [s * .98, .46, 1.14], .04);
    barra([s * .70, .92, -.12], [s * .98, .90, -.12], .05);
  }
  barra([.48, 1.2, -.62], [.48, 1.98, -.62], .06);                                          // mast and its head
  poner(new BoxGeometry(.52, .24, .30), .48, 2.08, -.66);
  barra([-.42, .92, -.85], [-.62, 1.10, -1.32], .06);                                       // folded arm
  barra([-.62, 1.10, -1.32], [.22, .86, -1.36], .055);
  poner(new BoxGeometry(.34, .34, .30), .30, .82, -1.36);
  poner(new CylinderGeometry(.16, .16, .05, 6), -.45, 1.30, .55);
  // It rests on the ground it has under its wheels.
  const [x, z] = ROVER.en, s = Math.sin(ROVER.rumbo), c = Math.cos(ROVER.rumbo), en = (u: number, w: number) => suelo(x + u * c + w * s, z - u * s + w * c);
  const del = (en(-1.17, -1.18) + en(1.17, -1.18)) / 2, tras = (en(-1.17, 1.14) + en(1.17, 1.14)) / 2, izq = (en(-1.17, -1.18) + en(-1.17, 1.14)) / 2, der = (en(1.17, -1.18) + en(1.17, 1.14)) / 2;
  r.rotation.set(Math.atan2(del - tras, 2.32), ROVER.rumbo, Math.atan2(der - izq, 2.34), "YXZ");
  r.position.set(x, (del + tras) / 2 - .02, z);
  return r;
}
