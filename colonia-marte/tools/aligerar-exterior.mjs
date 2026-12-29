/**
 * Aligera la casa, el rover e Iris sin mover un solo vértice: elige qué triángulos quedan, en tres niveles: de cerca, de lejos y de muy lejos.
 * Van en el mismo índice, uno detrás de otro; `userData.niveles` dice cuántos números son de cada uno (ver src/scenes/jezero/niveles.ts).
 *
 * Desde colonia-marte/: node tools/aligerar-exterior.mjs <carpeta con los .glb originales> [salida, por defecto public/models/jezero]
 * Los originales son los del commit 4b19c987: `git show 4b19c987:colonia-marte/public/models/jezero/casa.glb > <carpeta>/casa.glb`, y lo mismo con los otros dos.
 */
import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier as Z } from "meshoptimizer"; import { createServer } from "vite";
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
    const todo = new Uint32Array([...uno, ...dos, ...tres]), [mapa, usados] = MeshoptEncoder.reorderMesh(new Uint32Array(todo), true, false), nuevo = todo.map((x) => mapa[x]);
    for (const k of p.listSemantics()) { const x = p.getAttribute(k), v = x.getArray(), z = x.getElementSize(), o = new v.constructor(usados * z); for (let i = 0; i < c; i++) if (mapa[i] !== 0xffffffff) for (let j = 0; j < z; j++) o[mapa[i] * z + j] = v[i * z + j]; const y = x.clone().setArray(o); p.setAttribute(k, y); x.dispose(); }
    const I = p.getIndices(); I.setArray(usados < 65536 ? new Uint16Array(nuevo) : nuevo); if (dos.length) m.setExtras({ ...m.getExtras(), niveles: [uno.length, dos.length, tres.length] });
    const veces = n.getName() === "rueda" ? 6 : 1; antes += ix.length / 3 * veces; cerca += uno.length / 3 * veces; muy += (tres.length || uno.length) / 3 * veces; lejos += (dos.length || uno.length) / 3 * veces; console.log(`${q}/${n.getName()}`.padEnd(26), ix.length / 3, "->", uno.length / 3, "y de lejos", dos.length / 3, tres.length / 3);
  }
  await io.write(`${a}/${q}.glb`, d);
}
console.log("triángulos", antes, "->", cerca, "de cerca,", lejos, "de lejos,", muy, "de muy lejos");
