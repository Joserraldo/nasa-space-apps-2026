// Que nadie se quede en el porche con la puerta abierta. Con `npm run dev` abierto, desde colonia-marte/ (menos de un minuto):
//   node tests/visual/porche.mjs <puerto> [cuadros por segundo=60]
// La pone en el porche 400 veces, la mueve al azar y luego empuja solo hacia delante. Sale con 1 si alguna vez no entra en 6 segundos.
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/x.js")("@playwright/test"), [puerto, hz = "60"] = process.argv.slice(2);
if (!puerto) { console.log("uso: node tests/visual/porche.mjs <puerto> [cuadros por segundo]"); process.exit(2); }
const b = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio", "--force_high_performance_gpu"] }); let r;
try {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); await p.goto(`http://127.0.0.1:${puerto}/spikes/mundos/index.html?mundo=jezero&paso`); await p.waitForFunction(() => window.jezero?.paso, null, { timeout: 40000 });
  r = await p.evaluate(async (H) => {
    const e = window.jezero, B = e.banco, q = B.quien, f = (v) => +v.toFixed(2), o = { hechas: 0, mal: [] }; await e.traerCasa("llanura-central", true);
    const casa = B.casa, en = (u, z) => casa.alMundo(q.pos.clone().set(u, 0, z)), rumbo = casa.raiz.rotation.y, a = en(0, 4.6); e.poner(a.x, a.z, rumbo); for (let i = 0; i < 10; i++) e.paso(H);
    e.usarCasa(true); for (let t = 0; t < 12 && !casa.abierta; t += H) { e.paso(H); if (t > .2) e.usarCasa(false); } for (let t = 0; t < 2; t += H) e.paso(H);
    let s = 7; const al = () => (s = s * 48271 % 2147483647) / 2147483647, teclas = [[0, 1], [.7, .7], [-.7, .7], [1, 0], [-1, 0], [0, -1]], t0 = performance.now();
    while (o.hechas < 400 && performance.now() - t0 < 50000) {
      const w = en(al() * .7 - .4, 4 + al() * .8); e.caminar(0, 0); e.poner(w.x, w.z, rumbo + al() * 6.28); for (let i = 0; i < 6; i++) e.paso(H);
      casa.dentro = true; for (let j = 0; j < 8; j++) { const m = teclas[Math.floor(al() * 6)]; for (let i = al() * 8; i > 0; i--) { e.caminar(...m); e.paso(H); } for (let i = al() * 4; i > 0; i--) { e.caminar(0, 0); e.paso(H); } }
      e.caminar(0, 0); e.paso(H); casa.dentro = false; if (!casa.enPorche(q.pos)) continue;
      let t = 0; for (; t < 6 && !casa.dentro; t += H) { e.caminar(0, 1); e.paso(H); } o.hechas++; if (!casa.dentro) { const h = casa.aCasa(q.pos.clone()); o.mal.push([f(h.x), f(h.z)]); }
    }
    return o;
  }, 1 / +hz);
} finally { await b.close(); }
console.log(`porche a ${hz} cuadros por segundo: ${r.hechas} probadas, ${r.mal.length} no entran`, JSON.stringify(r.mal.slice(0, 12))); process.exit(r.mal.length || r.hechas < 400 ? 1 : 0);
