// Layers 2 and 3. Each joint alone through what it does, drawn four ways: as the game, with the folds off, as three.js does it, and with the twist shared along the bone.
import { crear } from "./banco.js";
export default async () => {
  const T = await crear(), e = T.e, fotos = {}, filas = [], Lg = { muslo: ["Cargo", [["ingle", 0, .18], ["muslo alto", .18, .4], ["muslo", .4, .75], ["sobre rodilla", .75, 1]]], pierna: ["Cargo", [["bajo rodilla", 0, .2], ["canilla", .2, .5]]], brazo: ["Campera", [["hombro", .05, .25], ["brazo", .25, .7], ["sobre codo", .7, 1]]], ante: ["Campera", [["bajo codo", 0, .25], ["antebrazo", .25, .7]]] }, HIJO = { muslo: "pierna", pierna: "pie", brazo: "ante", ante: "mano" };
  const A = {}; for (const h in Lg) { const [p, t] = Lg[h]; A[h] = T.anillos(p, h + "D", HIJO[h] + "D", t.map((x) => x.slice(1)), h === "muslo" || h === "pierna" ? .085 : .06); }
  const u = (h) => e.R(HIJO[h] + "D").clone().sub(e.R(h + "D")).normalize().toArray(), PARES = [["musloD", "piernaD", "cadera"], ["brazoD", "anteD", "pecho"]];
  T.quieta(); const Y0 = T.dobla(T.pose(), "dq", 0), base = {}; for (const h in A) base[h] = A[h].map((a) => T.corte(Y0, a));
  const casos = [];
  for (const g of [15, 30, 45]) casos.push([`muslo gira ${g}`, [["musloD", u("muslo"), g]], "muslo", ["muslo", "pierna"]]);
  for (const g of [30, 60, 90]) casos.push([`muslo adelante ${g}`, [["musloD", [1, 0, 0], g]], "muslo", ["muslo"]]);
  casos.push(["muslo atras 20", [["musloD", [1, 0, 0], -20]], "muslo", ["muslo"]], ["muslo al costado 30", [["musloD", [0, 0, 1], 30]], "muslo", ["muslo"]]);
  for (const g of [30, 70, 110]) casos.push([`rodilla ${g}`, [["piernaD", [1, 0, 0], -g]], "pierna", ["muslo", "pierna"]]);
  for (const g of [30, 60, 90, 120]) casos.push([`brazo gira ${g}`, [["brazoD", u("brazo"), g]], "brazo", ["brazo", "ante"]]);
  for (const g of [45, 90]) casos.push([`brazo adelante ${g}`, [["brazoD", [1, 0, 0], g]], "brazo", ["brazo"]]);
  for (const g of [45, 75, 110]) casos.push([`brazo al costado ${g}`, [["brazoD", [0, 0, 1], g]], "brazo", ["brazo"]]);
  for (const g of [45, 90, 125]) casos.push([`codo ${g}`, [["anteD", [1, 0, .28], g]], "ante", ["brazo", "ante"]]);
  for (const g of [55, 80]) casos.push([`mano gira ${g}`, [["manoD", u("ante"), g]], "mano", ["ante"]]);
  for (const [n, giros, zona, miembros] of casos) {
    T.quieta(); for (const g of giros) T.dobla1(...g); const ps = T.pose(), rep = T.reparto(PARES), M = { juego: T.dobla(ps), "sin pliegues": T.dobla(ps, "dq", 0), three: T.dobla(ps, "lbs", 0), repartido: T.dobla(ps, "dq", 1, rep) }, h = zona === "mano" ? "ante" : zona, fila = { n };
    for (const [m, Y] of Object.entries(M)) { const S = T.estira(Y, Y0), cerca = []; T.piezas.forEach((z, j) => { if (!["Campera", "Cargo", "Refuerzo", "Correa", "Cano"].includes(z.n)) return; for (let i = 0; i < S[j].length; i++) { const d = Math.hypot(z.X[i * 3] - e.R(h + "D").x, z.X[i * 3 + 1] - e.R(h + "D").y, z.X[i * 3 + 2] - e.R(h + "D").z); if (d < .16) cerca.push(S[j][i]); } }); cerca.sort((a, b) => a - b); const q = (k) => +(cerca[Math.floor(k * (cerca.length - 1))] ?? 1).toFixed(2); fila[m] = { p1: q(.01), p95: q(.95), p99: q(.99), max: q(1), zonas: Object.fromEntries(miembros.flatMap((w) => A[w].map((a, i) => { const c = T.corte(Y, a), b = base[w][i]; return [Lg[w][1][i][0], [Math.round(100 * (c.area / b.area - 1)), Math.round(100 * (c.min / b.min - 1))]]; }))) };
      const en = e.P(h + "D").clone().lerp(e.P(HIJO[h] + "D"), h === "muslo" ? .25 : h === "brazo" ? .35 : .2).toArray(), alto = h === "muslo" || h === "pierna" ? .42 : .32; T.pon(Y, S); fotos[`${n}-${m}`] = T.foto(en, h === "muslo" || h === "pierna" ? [.7, .1, -1] : [.9, .25, -.8], alto, 300, 300); }
    filas.push(fila); }
  return { filas, fotos };
};
