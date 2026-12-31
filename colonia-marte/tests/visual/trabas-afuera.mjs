// Busca donde se queda caminando en el lugar afuera, con la casa ya inflada. Con `npm run dev` abierto, desde colonia-marte/ (menos de un minuto):
//   node tests/visual/trabas-afuera.mjs <puerto> <sitio> vueltas   vuelve a la puerta desde cada panel, la antena y la caja, siguiendo el aro, con teclas (ocho direcciones) y con palanca
//   node tests/visual/trabas-afuera.mjs <puerto> <sitio> palos     la empuja contra cada estaca y cada poste, desde doce lados
// Sale con 1 si no llega, si se queda más de un segundo en el lugar, o si un empujón junto a un palo casi no avanza.
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/x.js")("@playwright/test");
const [puerto, sitio, parte] = process.argv.slice(2);
if (!["vueltas", "palos"].includes(parte)) { console.log("uso: node tests/visual/trabas-afuera.mjs <puerto> <sitio> vueltas|palos"); process.exit(2); }
const b = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio", "--force_high_performance_gpu"] });
let r;
try {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.goto(`http://127.0.0.1:${puerto}/spikes/mundos/index.html?mundo=afuera&casa&paso&sitio=${sitio}`); await p.waitForFunction(() => window.afuera?.paso, null, { timeout: 40000 });
  r = await p.evaluate((parte) => {
    const e = window.afuera, B = e.banco, q = B.quien, cam = B.camara, V = q.pos.constructor, casa = B.casa, H = 1 / 30, t0 = performance.now(), hay = () => performance.now() - t0 < 50000;
    const o = { hechos: 0, sinHacer: 0, mal: [], peor: parte === "vueltas" ? 0 : 9 }, f = (v) => +v.toFixed(2);
    const paso = () => { e.paso(H); cam.updateMatrixWorld(true); };
    /** Pushes anew towards that way of the world, as the camera sees it now (a push that is held keeps the view it began with); `ocho`: only what the keys can say. */
    const hacia = (dx, dz, ocho) => { const m = cam.matrixWorld.elements, n = Math.hypot(m[0], m[2]) || 1, L = Math.hypot(dx, dz) || 1; let x = (dx * m[0] + dz * m[2]) / n / L, y = (dx * m[2] - dz * m[0]) / n / L; if (ocho) { const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4; x = Math.cos(a); y = Math.sin(a); } e.caminar(0, 0); e.caminar(x, y); };
    if (parte === "vueltas") {
      const desde = [...e.plano.paneles.map((x, i) => [`panel ${i + 1}`, x.mando]), ["antena", e.plano.antena.mando], ["caja", { x: e.plano.central.x, z: e.plano.central.z - .6 }]];
      // And from both sides of every post of the rope, wherever she can stand.
      const cabe = (x, z) => B.redondas.every((c) => Math.hypot(c.x - x, c.z - z) > c.r + .25) && [...B.fijas, ...B.hojas(), ...casa.cajas()].every((c) => { const s = Math.sin(c.rumbo), k = Math.cos(c.rumbo), u = x - c.x, v = z - c.z; return Math.abs(u * k - v * s) > c.medioX + .25 || Math.abs(u * s + v * k) > c.medioZ + .25; });
      e.plano.cuerda.forEach((c, i) => { for (let k = 0; k < 6; k++) { const x = c.x + Math.sin(k * 1.047) * .7, z = c.z + Math.cos(k * 1.047) * .7; if (cabe(x, z)) desde.push([`poste ${i + 1}`, { x, z }, true]); } });
      for (const [n, s, fijo] of desde) for (const giro of fijo ? [2] : [0, 2, 4]) for (const ocho of [true, false]) {
        if (!hay()) { o.sinHacer++; continue; }
        e.caminar(0, 0); e.poner(s.x + (fijo ? 0 : Math.sin(giro) * .5), s.z + (fijo ? 0 : Math.cos(giro) * .5), giro); for (let i = 0; i < 10; i++) paso();
        const va = []; let k = 0, quieta = 0, mas = 0, donde = null;
        for (; k < 30 / H && !casa.enPorche(q.pos); k++) {
          if (k % 6 === 0) { const c = e.haciaPuerta(); hacia(c.x - q.pos.x, c.z - q.pos.z, ocho); }
          paso(); va.push([q.pos.x, q.pos.z]); const a = va[k - 30]; if (a && Math.hypot(q.pos.x - a[0], q.pos.z - a[1]) < .2) { quieta += H; if (quieta > mas) { mas = quieta; donde = [f(q.pos.x), f(q.pos.z)]; } } else quieta = 0;
        }
        o.hechos++; o.peor = Math.max(o.peor, mas); if (k >= 30 / H || mas > 1) o.mal.push({ desde: n, giro, con: ocho ? "teclas" : "palanca", tarda: k >= 30 / H ? "NO LLEGA" : f(k * H), quieta: f(mas), donde });
      }
    } else {
      // Pushing against the rope itself is pushing against a wall: that is not looked at.
      const cruzaCuerda = (x, z, dx, dz) => B.fijas.slice(2).some((c) => { for (let d = 0; d < 1.3; d += .02) { const s = Math.sin(c.rumbo), k = Math.cos(c.rumbo), u = x + dx * d - c.x, v = z + dz * d - c.z; if (Math.abs(u * k - v * s) < .03 && Math.abs(u * s + v * k) < c.medioZ + .22) return true; } return false; });
      const libre = (x, z) => B.redondas.every((c) => Math.hypot(c.x - x, c.z - z) > c.r + .25) && [...B.fijas, ...B.hojas(), ...casa.cajas()].every((c) => { const s = Math.sin(c.rumbo), k = Math.cos(c.rumbo), u = x - c.x, v = z - c.z; return Math.abs(u * k - v * s) > c.medioX + .25 || Math.abs(u * s + v * k) > c.medioZ + .25; });
      for (const c of B.red.palos) for (let k = 0; k < 12; k++) for (const lado of [-.08, .08]) {
        const a = k / 12 * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a), x = c.x - dx * .5 - dz * lado, z = c.z - dz * .5 + dx * lado; if (!libre(x, z) || cruzaCuerda(x, z, dx, dz)) continue; if (!hay()) { o.sinHacer++; continue; }
        e.caminar(0, 0); e.poner(x, z, Math.atan2(-dx, -dz)); paso(); paso(); const x0 = q.pos.x, z0 = q.pos.z; for (let i = 0; i < 48; i++) { hacia(dx, dz); paso(); }
        const d = Math.hypot(q.pos.x - x0, q.pos.z - z0); o.hechos++; o.peor = Math.min(o.peor, d); if (d < .4) o.mal.push({ palo: [f(c.x), f(c.z)], lado: Math.round(a * 57.3), avanza: f(d) });
      }
    }
    o.tarda = f((performance.now() - t0) / 1000); return o;
  }, parte);
} finally { await b.close(); }
console.log(`\n${sitio}, ${parte}: ${r.hechos} probadas, ${r.mal.length} mal, peor ${r.peor.toFixed(2)} ${parte === "vueltas" ? "s en el lugar" : "m en 1,6 s"}${r.sinHacer ? `, ${r.sinHacer} SIN HACER` : ""} (${r.tarda} s)`);
for (const m of r.mal) console.log("  ", JSON.stringify(m));
process.exit(r.mal.length || r.sinHacer ? 1 : 0);
