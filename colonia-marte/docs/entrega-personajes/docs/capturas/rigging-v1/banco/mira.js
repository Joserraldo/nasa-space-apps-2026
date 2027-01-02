// Frames of the game drawn close: [name, case, frame, joint looked at, from where, metres high, {modo, calor}]
import { crear } from "./banco.js"; import { PARES } from "./real.js";
export default async ({ juego, tomas, w = 420, h = 420 }) => { const T = await crear(), J = await (await fetch("/@fs/" + juego)).json(), fotos = {}; T.quieta(); const Y0 = T.dobla(T.pose(), "dq", 0);
  for (const [n, c, k, mira, de, alto, o = {}] of tomas) { T.cuadro(J, c, k); const ps = T.pose(), Y = T.dobla(ps, o.modo === "lbs" ? "lbs" : "dq", 1, o.modo === "repartido" ? T.reparto(PARES) : null); T.pon(Y, o.calor ? T.estira(Y, Y0) : null); const e = T.e, a = typeof mira === "string" ? e.P(mira).toArray() : mira; fotos[n] = T.foto(a, de, alto, o.w ?? w, o.h ?? h); }
  return { fotos }; };
