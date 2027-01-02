// The shoulder blade alone, 30 degrees up, and how much of each point it carries.
import { crear } from "./banco.js";
export default async () => { const T = await crear(), e = T.e, fotos = {}, k = T.nombres.indexOf("hombroD"), o = {}; T.quieta(); const Y0 = T.dobla(T.pose(), "dq", 0);
  const peso = T.piezas.map((z) => Float32Array.from({ length: z.X.length / 3 }, (_, i) => { let s = 0; for (let j = 0; j < 4; j++) if (z.I[i * 4 + j] === k) s += z.W[i * 4 + j]; return 1 + s * .72; })); T.pon(Y0, peso); fotos.peso = T.foto(e.P("brazoD").toArray(), [.6, .35, -1], .42, 420, 420); fotos.pesoAtras = T.foto(e.P("brazoD").toArray(), [.6, .35, 1], .42, 420, 420);
  for (const g of [10, 20, 30]) { T.quieta(); T.dobla1("hombroD", [0, 0, 1], g); const Y = T.dobla(T.pose()); o[g] = T.malos(Y, Y0).brazoD; T.pon(Y, T.estira(Y, Y0)); fotos["sube" + g] = T.foto(e.P("brazoD").toArray(), [.6, .35, -1], .42, 420, 420); }
  T.pon(Y0); fotos.quieta = T.foto(e.P("brazoD").toArray(), [.6, .35, -1], .42, 420, 420); return { o, fotos }; };
