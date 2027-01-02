import { crear } from "./banco.js";
export default async () => { const T = await crear(), fotos = {}; const ps = T.pose(); let Y = T.dobla(ps); T.pon(Y, null, { huesos: true, claro: .45 });
  for (const [n, d] of [["frente", [0, 0, -1]], ["costado", [1, 0, 0]], ["atras", [0, 0, 1]]]) fotos[n] = T.foto([0, .56, 0], d, 1.25, 700, 1000);
  const H = Object.fromEntries(T.e.nombres.map((n, i) => [n, T.e.reposo[i].toArray()])); return { fotos, H, padres: Object.fromEntries(T.e.nombres.map((n, i) => [n, T.e.nombres[T.e.padre[i]] ?? null])), nombres: T.nombres, piezas: T.piezas.map((z) => ({ n: z.n, X: [...z.X].map((x) => +x.toFixed(5)), I: [...z.I], W: [...z.W].map((x) => +x.toFixed(4)), ix: [...z.ix] })) }; };
