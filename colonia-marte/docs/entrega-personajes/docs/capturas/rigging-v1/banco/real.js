// Layer 4 over layer 3: frames of the game itself. Square centimetres of cloth out of shape at each joint, as it is, as three.js, and with the twist shared along the bone.
import { crear } from "./banco.js";
export const PARES = ["I", "D"].flatMap((l) => [["muslo" + l, "pierna" + l, "cadera"], ["brazo" + l, "ante" + l, "pecho"]]);
export default async ({ casos, cada, juego, modelo, enteros = false }) => {
  const T = await crear({ modelo, solo: ["Campera", "Cargo"] }), J = (await (await fetch("/@fs/" + juego)).json()), o = {}; T.quieta(); const Y0 = T.dobla(T.pose(), "dq", 0);
  for (const c of casos) { const F = J.casos[c], f = o[c] = []; for (let k = 0; k < F.length; k += cada[c] ?? 4) { T.cuadro(J, c, k); const ps = T.pose(), g = Object.fromEntries(PARES.map(([h, j, p]) => [h, +T.giros(h, j, p).toFixed(1)])); f.push({ k, g, juego: T.malos(T.dobla(ps, "dq", 1, null, enteros), Y0), three: T.malos(T.dobla(ps, "lbs", 0), Y0), repartido: T.malos(T.dobla(ps, "dq", 1, T.reparto(PARES), enteros), Y0) }); } }
  return o; };
