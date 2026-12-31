// Un pulgar que solo empuja desde ella hacia el aro, en vertical: ¿llega siempre a la puerta de la casa? Seguido, y a pulsos de un cuarto de segundo.
// node tests/visual/aro-casa.mjs <puerto> <sitio> <segundos de juego>   (con `npm run dev` abierto; menos de un minuto)
import { createRequire } from "node:module"; const { chromium } = createRequire(process.cwd() + "/x.js")("@playwright/test");
const [port, sitio = "llanura-central", tope = "60"] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio", "--force_high_performance_gpu"] });
const p = await b.newPage({ viewport: { width: 360, height: 720 } });
await p.goto(`http://127.0.0.1:${port}/spikes/mundos/index.html?mundo=afuera&casa&paso&sitio=${sitio}`); await p.waitForFunction(() => window.afuera?.paso);
const r = await p.evaluate((tope) => {
  const e = window.afuera, B = e.banco, q = B.quien, cam = B.camara, f = (v) => +v.toFixed(2), out = [], corta = (v, a, b) => Math.max(a, Math.min(b, v)); let mal = 0;
  const m = e.plano.antena.mando, desde = [[m.x, m.z], ...e.plano.paneles.map((c) => [c.mando.x, c.mando.z]), ...[[-3, 9], [4, -6], [0, -8]].map(([x, z]) => { const v = B.casa.alMundo(q.pos.clone().set(x, 0, z)); return [v.x, v.z]; })];
  for (const [modo, si, no] of [["seguido", 1, 0], ["a pulsos", 8, 3]]) {
    const T = [], pierde = [];
    for (let g = 0; g < 6.28; g += 1.05) for (const [x0, z0] of desde) {
      e.caminar(0, 0); e.poner(x0, z0, g); for (let i = 0; i < 20; i++) e.paso(1 / 30);
      let k = 0, qx = q.pos.x, qz = q.pos.z, quieta = 0, levanta = 0;
      for (; k < tope * 30 && !B.casa.enPorche(q.pos); k++) {
        cam.updateMatrixWorld(true); const s = e.enPantalla("puerta"), h = q.pos.clone(); h.y += .7; h.project(cam);
        const x = (corta(s.x, .07, .93) - (h.x + 1) / 2) * 360, y = ((1 - h.y) / 2 - corta(s.y, .1, .9)) * 720, l = Math.hypot(x, y) || 1;
        // Stopped for a second, a thumb is lifted and put down again.
        if (Math.hypot(q.pos.x - qx, q.pos.z - qz) > .12) { qx = q.pos.x; qz = q.pos.z; quieta = 0; } else if (++quieta > 30) { quieta = 0; levanta = k + 6; }
        if (k >= levanta && k % (si + no) < si) e.caminar(x / l, y / l); else e.caminar(0, 0); e.paso(1 / 30);
      }
      T.push(k / 30); if (k >= tope * 30) pierde.push([f(g), f(x0), f(z0), "acaba en", f(q.pos.x), f(q.pos.z)].join(" "));
    }
    T.sort((a, b) => a - b); mal += pierde.length; out.push(`${modo}: ${T.length - pierde.length} de ${T.length} llegan, mitad ${f(T[T.length >> 1])} s, peor ${f(T.at(-1))} s`, ...pierde.slice(0, 5).map((x) => "  no llega: " + x));
  }
  return { mal, texto: out.join("\n") };
}, +tope);
console.log(sitio + "\n" + r.texto); await b.close(); process.exit(r.mal > 8 ? 1 : 0); // De 84: hoy pierde de 1 a 7, según el sitio.
