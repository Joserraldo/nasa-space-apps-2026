/**
 * Aligera la casa, el rover e Iris sin mover un solo vértice: elige qué triángulos quedan, en tres niveles: de cerca, de lejos y de muy lejos.
 * Van en el mismo índice, uno detrás de otro; `userData.niveles` dice cuántos números son de cada uno (ver src/scenes/jezero/niveles.ts).
 *
 * Desde colonia-marte/: node tools/aligerar-exterior.mjs <carpeta con los .glb originales> [salida, por defecto public/models/jezero]
 * Los originales son los del commit 4b19c987: `git show 4b19c987:colonia-marte/public/models/jezero/casa.glb > <carpeta>/casa.glb`, y lo mismo con los otros dos.
 */
import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { Box3, Triangle, Vector3 } from "three"; import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier as Z } from "meshoptimizer"; import { createServer } from "vite";
const [de, a = "public/models/jezero"] = process.argv.slice(2);
/** Metros que se puede apartar la superficie. A 1 m, 2 mm son un píxel y medio; desde 6 m, 8 mm son uno; desde 18 m, 25 mm. */
const CERCA = .002, /** En la tela esto cuenta casi todo por la luz, no por el sitio: ver NORMAL_TELA. */ CERCA_TELA = .0048, LEJOS = .008, MUY_LEJOS = .025;
/** Lo que pesa la luz: una normal torcida del todo cuenta como estos metros. Y la foto: medio milímetro por cada uno que se corre. */
const NORMAL = .01, /** La tela dorada es un espejo: ahí la luz pesa más. */ NORMAL_TELA = 1, FOTO = .5, POSE = .7, TAPA = .9;
await Promise.all([Z.ready, MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });

/** La tela se dobla: un triángulo que sobra con la casa llena puede hacer falta con la casa atada. Se mira en cinco momentos. */
async function poses(ga) {
  const v = await createServer({ server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, appType: "custom", logLevel: "error" }), { Inflado } = await v.ssrLoadModule("/src/scenes/jezero/inflado.ts"), { NU, NS } = await v.ssrLoadModule("/src/scenes/jezero/tela.ts"), h = new Inflado(), t = h.tela, l = [];
  const toma = (tenso) => { const w = new Float32Array(ga.length / 4 * 3); for (let i = 0; i < ga.length / 4; i++) { const x = Math.min(NU - 1, Math.max(0, ga[i * 4] * (NU - 1))), y = Math.min(NS - 1, Math.max(0, ga[i * 4 + 1] * (NS - 1))), i0 = Math.floor(x), j0 = Math.floor(y), i1 = Math.min(NU - 1, i0 + 1), j1 = Math.min(NS - 1, j0 + 1), fx = x - i0, fy = y - j0, P = [0, 0, 0], N = [0, 0, 0]; for (const [ii, jj, f] of [[i0, j0, (1 - fx) * (1 - fy)], [i1, j0, fx * (1 - fy)], [i0, j1, (1 - fx) * fy], [i1, j1, fx * fy]]) for (let k = 0; k < 3; k++) { P[k] += f * t.pos[(jj * NU + ii) * 3 + k]; N[k] += f * t.norma[(jj * NU + ii) * 3 + k]; } const n = Math.hypot(...N) || 1, e = ga[i * 4 + 2] * (.55 + .45 * tenso) / n; for (let k = 0; k < 3; k++) w[i * 3 + k] = (P[k] + N[k] * e) * (k === 0 && ga[i * 4 + 3] < 0 ? -1 : 1); } l.push(w); };
  h.preparar(); toma(0); for (let i = 0, k = 0; i < 5400 && !h.tendida; i++) { h.paso(1 / 60, true); if (k < 3 && h.estirada > .35 + k * .2) { k++; toma(.4); } } for (let i = 0; i < 1200 && !h.llena; i++) h.paso(1 / 60, true); toma(1); await v.close(); return l;
}
const lee = (x, n) => { const o = new Float32Array(x.getCount() * n), t = []; for (let i = 0; i < x.getCount(); i++) { x.getElement(i, t); for (let k = 0; k < n; k++) o[i * n + k] = t[k]; } return o; };
/**
 * La luz de cada triángulo nuevo, como estaba. Al quitar un canto redondeado, la esquina de una cara plana se queda con la normal del canto y la cara se ve cortada en diagonal.
 * Cerca de cada esquina se busca la normal que había en ese punto de la pieza original; si la nueva se aparta más de `TUERCE`, la esquina recibe la suya, sin mover el punto.
 */
const TUERCE = Math.cos(4 * Math.PI / 180), DENTRO = .8, FUERA = (1 - DENTRO) / 2;
function buscador(pos, nor, ix) {
  const n = ix.length / 3, orden = Uint32Array.from({ length: n }, (_, i) => i), cen = new Float32Array(n * 3), T = new Triangle(), q = new Vector3(), bar = new Vector3(), cara = new Float32Array(n * 3);
  const pon = (t) => T.set(new Vector3().fromArray(pos, ix[t * 3] * 3), new Vector3().fromArray(pos, ix[t * 3 + 1] * 3), new Vector3().fromArray(pos, ix[t * 3 + 2] * 3)), tris = Array.from({ length: n }, (_, t) => { pon(t); T.getMidpoint(q).toArray(cen, t * 3); T.getNormal(q).toArray(cara, t * 3); return T.clone(); });
  const arma = (a, b) => { const caja = new Box3(); for (let i = a; i < b; i++) { const t = tris[orden[i]]; caja.expandByPoint(t.a).expandByPoint(t.b).expandByPoint(t.c); } if (b - a <= 6) return { caja, a, b }; const l = caja.getSize(new Vector3()), e = l.x > l.y && l.x > l.z ? 0 : l.y > l.z ? 1 : 2; orden.subarray(a, b).sort((x, y) => cen[x * 3 + e] - cen[y * 3 + e]); const m = (a + b) >> 1; return { caja, i: arma(a, m), d: arma(m, b) }; }, raiz = arma(0, n);
  /** Normal que había en el punto más cercano que mira al mismo lado. */
  return (p, mira, sale) => {
    let mejor = Infinity, cual = -1; const en = new Vector3();
    const baja = (o) => { if (o.caja.distanceToPoint(p) ** 2 >= mejor) return; if (!o.i) { for (let i = o.a; i < o.b; i++) { const t = orden[i]; if (cara[t * 3] * mira.x + cara[t * 3 + 1] * mira.y + cara[t * 3 + 2] * mira.z < .5) continue; const d = tris[t].closestPointToPoint(p, q).distanceToSquared(p); if (d < mejor) { mejor = d; cual = t; en.copy(q); } } return; } const x = o.i.caja.distanceToPoint(p), y = o.d.caja.distanceToPoint(p); if (x < y) { baja(o.i); baja(o.d); } else { baja(o.d); baja(o.i); } };
    baja(raiz); if (cual < 0 || !tris[cual].getBarycoord(en, bar)) return null; sale.set(0, 0, 0); [bar.x, bar.y, bar.z].forEach((w, k) => sale.addScaledVector(q.fromArray(nor, ix[cual * 3 + k] * 3), w)); return sale.normalize();
  };
}
/** Devuelve el índice con las esquinas que cambian apuntando a puntos nuevos, y añade a `nuevas` de qué punto son y su normal. */
function enderezar(ind, pos, nor, ix, busca, nuevas) {
  const c = pos.length / 3, habia = new Set(); const llave = (a, b, d) => { const m = Math.min(a, b, d); return m === a ? `${a},${b},${d}` : m === b ? `${b},${d},${a}` : `${d},${a},${b}`; }; for (let i = 0; i < ix.length; i += 3) habia.add(llave(ix[i], ix[i + 1], ix[i + 2]));
  const sale = new Uint32Array(ind), P = [0, 1, 2].map(() => new Vector3()), N = [0, 1, 2].map(() => new Vector3()), O = [0, 1, 2].map(() => new Vector3()), p = new Vector3(), J = new Vector3(), T = new Triangle(), mira = new Vector3();
  for (let i = 0; i < ind.length; i += 3) {
    if (habia.has(llave(ind[i], ind[i + 1], ind[i + 2]))) continue; for (let k = 0; k < 3; k++) { P[k].fromArray(pos, ind[i + k] * 3); N[k].fromArray(nor, ind[i + k] * 3); } T.set(...P).getNormal(mira); if (mira.lengthSq() < .5) continue;
    let mal = false, falta = false; for (let k = 0; k < 3; k++) { const m = (V, o) => o.copy(V[0]).multiplyScalar(k === 0 ? DENTRO : FUERA).addScaledVector(V[1], k === 1 ? DENTRO : FUERA).addScaledVector(V[2], k === 2 ? DENTRO : FUERA); if (!busca(m(P, p), mira, O[k])) { falta = true; break; } if (m(N, J).normalize().dot(O[k]) < TUERCE) mal = true; } if (!mal || falta) continue;
    // La normal de cada esquina para que, a ese paso hacia dentro, sea la que había.
    const s = J.copy(O[0]).add(O[1]).add(O[2]).multiplyScalar(FUERA); for (let k = 0; k < 3; k++) { p.copy(O[k]).sub(s).divideScalar(DENTRO - FUERA).normalize(); const clave = `${ind[i + k]}:${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`; let v = nuevas.mapa.get(clave); if (v === undefined) { v = c + nuevas.de.length; nuevas.mapa.set(clave, v); nuevas.de.push(ind[i + k]); nuevas.nor.push(p.x, p.y, p.z); } sale[i + k] = v; }
  }
  return sale;
}
let antes = 0, cerca = 0, lejos = 0, muy = 0;
for (const q of ["casa", "perseverance", "iris"]) {
  const d = await io.read(`${de}/${q}.glb`);
  for (const n of d.getRoot().listNodes()) {
    const m = n.getMesh(); if (!m) continue; const p = m.listPrimitives()[0], s = n.getWorldScale()[0], pos = lee(p.getAttribute("POSITION"), 3).map((x) => x * s), nor = lee(p.getAttribute("NORMAL"), 3), uv = lee(p.getAttribute("TEXCOORD_0"), 2), c = pos.length / 3, ix = new Uint32Array(p.getIndices().getArray());
    let A = 0, B = 0; for (let i = 0; i < ix.length; i += 3) { const [x, y, z] = [ix[i], ix[i + 1], ix[i + 2]], e = (u, v, k) => pos[v * 3 + k] - pos[u * 3 + k], f = (u, v, k) => uv[v * 2 + k] - uv[u * 2 + k]; A += Math.hypot(e(x, y, 1) * e(x, z, 2) - e(x, y, 2) * e(x, z, 1), e(x, y, 2) * e(x, z, 0) - e(x, y, 0) * e(x, z, 2), e(x, y, 0) * e(x, z, 1) - e(x, y, 1) * e(x, z, 0)); B += Math.abs(f(x, y, 0) * f(x, z, 1) - f(x, y, 1) * f(x, z, 0)); }
    const mu = Math.sqrt(A / B) * FOTO, otras = n.getName() === "tela" ? await poses(lee(p.getAttribute("_GA"), 4)) : [], w = (N) => [N, N, N, mu, mu, ...otras.flatMap(() => [POSE, POSE, POSE])], W = 5 + otras.length * 3, at = new Float32Array(c * W);
    for (let i = 0; i < c; i++) { at.set(nor.subarray(i * 3, i * 3 + 3), i * W); at.set(uv.subarray(i * 2, i * 2 + 2), i * W + 3); otras.forEach((o, k) => at.set(o.subarray(i * 3, i * 3 + 3), i * W + 5 + k * 3)); }
    // Junto a la tapa del fondo los pliegues se juntan y pasan a milímetros unos de otros: de cerca, ahí no se quita nada.
    const ga = otras.length ? lee(p.getAttribute("_GA"), 4) : null, quieto = ga && Uint8Array.from({ length: c }, (_, i) => (ga[i * 4 + 1] > TAPA ? 1 : 0));
    const nivel = (e, N = NORMAL, fijo = null) => { const [r] = Z.simplifyWithAttributes(ix, pos, 3, at, W, w(N), fijo, 0, e, ["ErrorAbsolute", "Prune"]); return r; }, uno = n.getName() === "tela" ? nivel(CERCA_TELA, NORMAL_TELA, quieto) : nivel(CERCA), dos = n.getName() === "ventanas" ? new Uint32Array() : nivel(LEJOS), tres = dos.length ? nivel(MUY_LEJOS) : dos;
    // Vértices que ya no usa nadie, fuera; y los que quedan, en el orden en que se piden.
    const nuevas = { mapa: new Map(), de: [], nor: [] }, busca = otras.length ? null : buscador(pos, nor, ix), bien = (l) => (busca ? enderezar(l, pos, nor, ix, busca, nuevas) : l), todo = new Uint32Array([...bien(uno), ...bien(dos), ...bien(tres)]), [mapa, usados] = MeshoptEncoder.reorderMesh(new Uint32Array(todo), true, false), nuevo = todo.map((x) => mapa[x]);
    for (const k of p.listSemantics()) { const x = p.getAttribute(k), v = x.getArray(), z = x.getElementSize(), o = new v.constructor(usados * z); const tope = v instanceof Float32Array ? 1 : v instanceof Int8Array ? 127 : 32767, C = c + nuevas.de.length;
      for (let i = 0; i < C; i++) if (mapa[i] !== undefined && mapa[i] !== 0xffffffff) for (let j = 0; j < z; j++) o[mapa[i] * z + j] = i < c ? v[i * z + j] : k === "NORMAL" && j < 3 ? (tope === 1 ? nuevas.nor[(i - c) * 3 + j] : Math.round(nuevas.nor[(i - c) * 3 + j] * tope)) : v[nuevas.de[i - c] * z + j]; const y = x.clone().setArray(o); p.setAttribute(k, y); x.dispose(); }
    const I = p.getIndices(); I.setArray(usados < 65536 ? new Uint16Array(nuevo) : nuevo); if (dos.length) m.setExtras({ ...m.getExtras(), niveles: [uno.length, dos.length, tres.length] });
    const veces = n.getName() === "rueda" ? 6 : 1; antes += ix.length / 3 * veces; cerca += uno.length / 3 * veces; muy += (tres.length || uno.length) / 3 * veces; lejos += (dos.length || uno.length) / 3 * veces; console.log(`${q}/${n.getName()}`.padEnd(26), ix.length / 3, "->", uno.length / 3, "y de lejos", dos.length / 3, tres.length / 3);
  }
  await io.write(`${a}/${q}.glb`, d);
}
console.log("triángulos", antes, "->", cerca, "de cerca,", lejos, "de lejos,", muy, "de muy lejos");
