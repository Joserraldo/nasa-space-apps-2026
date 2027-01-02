// What the game asks of her: every joint, frame by frame, in the real entrance played with its own clock.   node graba.mjs <out.json>
import { createRequire } from "node:module"; import fs from "node:fs"; const { chromium } = createRequire(new URL("file:///" + process.cwd().replaceAll("\\", "/").replace(/^\//,"") + "/x.js"))("@playwright/test");
const [out] = process.argv.slice(2), b = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"] }), p = await b.newPage({ viewport: { width: 320, height: 240 } }); p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 300)));
await p.goto(`http://127.0.0.1:5281/spikes/mundos/index.html?mundo=entrada&paso`); await p.waitForFunction(() => window.entrada?.paso, null, { timeout: 90000 });
const R = await p.evaluate(() => {
  const s = window.entrada, q = s.banco.quien, e = q.e, A = s.banco.acciones, dt = 1 / 60, r4 = (x) => +x.toFixed(5), o = {};
  const foto = () => ({ g: e.giro.flatMap((x) => [x.x, x.y, x.z, x.w].map(r4)), l: e.lugar.flatMap((x) => [x.x, x.y, x.z].map(r4)), pos: [q.pos.x, q.pos.y, q.pos.z].map(r4), rumbo: r4(q.rumbo), pies: q.pies.map((f) => [f.rumbo, +f.vuela, f.tobillo.x, f.tobillo.y, f.tobillo.z].map(r4)), mano: !!q.manos.D });
  const limpio = { presion: 70, afuera: false, adentro: false, conCasco: true, limpio: 1, dentro: false };
  const caso = (n, est, x, z, rumbo, cuadros, hace) => { A.fin(); s.caminar(0, 0); s.retomar({ ...limpio, ...est }, x, z, rumbo); for (let i = 0; i < 90; i++) s.paso(dt); const F = []; for (let i = 0; i < cuadros; i++) { if (hace(i) === false) break; s.paso(dt); F.push(foto()); } s.caminar(0, 0); o[n] = F; };
  // The brush goes first: a clean suit has nothing to brush, and the dust that is taken does not come back.
  s.pedir("cepillo"); caso("cepillo", { limpio: 0 }, .9, .7, .9 + Math.PI, 1500, (i) => { if (i === 0) { o["cepillo?"] = s.aMano(); s.usar(); } return i < 5 || !!s.estado().uso; }); s.pedir(null);
  // From standing, looking ahead: the key to the left (right, back) held for a second and a half, and let go.
  caso("izquierda", {}, 0, .4, 0, 150, (i) => { s.caminar(i < 90 ? -1 : 0, 0); });
  caso("derecha", {}, 0, .4, 0, 150, (i) => { s.caminar(i < 90 ? 1 : 0, 0); });
  caso("atras", {}, 0, -.4, 0, 150, (i) => { s.caminar(0, i < 90 ? -1 : 0); });
  caso("toque", {}, 0, .4, 0, 120, (i) => { s.caminar(i < 9 ? -1 : 0, 0); });                                        // a tap of the key
  caso("adelante", {}, 0, .9, 0, 110, (i) => { s.caminar(0, i < 70 ? 1 : 0); });
  for (const [n, est, x, z, r] of [["valvula", { presion: .7 }, .8, .5, 0], ["casco", { presion: 65, dentro: true }, -.6, -1.1, .9]]) caso(n, est, x, z, r, 320, (i) => { if (i === 0) { o[n + "?"] = s.aMano(); s.usar(); } return i < 5 || !!s.estado().uso; });
  caso("rueda", {}, 0, .3, 0, 420, (i) => { if (i === 0) { o["rueda?"] = s.aMano(); s.usar(); } s.caminar(0, i > 200 ? 1 : 0); return i < 5 || !!s.estado().uso; });
  // Straight on and on over open floor at her walking pace: only the joints matter here.
  { A.fin(); s.caminar(0, 0); const es = q.estorbo, su = q.suelo, V = q.pos.constructor, d = new V(), F = []; q.estorbo = null; q.suelo = null; q.plantar(0, 0, 0); for (let i = 0; i < 540; i++) { q.avanzar(dt, d.set(0, 0, -.63)); if (i >= 180) F.push(foto()); } q.estorbo = es; q.suelo = su; o.camina = F; }
  return { nombres: e.nombres, padre: [...e.padre], reposo: e.reposo.map((v) => v.toArray()), casos: o };
});
fs.writeFileSync(out, JSON.stringify(R)); for (const [n, F] of Object.entries(R.casos)) console.log(n, Array.isArray(F) ? F.length : F); await b.close();
