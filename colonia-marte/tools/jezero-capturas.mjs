/** Pictures of the Jezero exterior. Usage: node tools/jezero-capturas.mjs <url> <folder> [fotos|video|lento|estrecho|rover|rover-video|tramo:<from>-<to>:<from>-<to>...]
 * `video` saves the pictures of a short walk, one by one (30 a second), to be joined with ffmpeg; `lento` is the look on a slow device.
 * `rover` looks at Perseverance from 1 and 2 m; `rover-video` follows its tracks up to it.
 * `tramo` walks those ways and takes a picture on each arrival. */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
const [url = "http://127.0.0.1:5197", salida = "docs/jezero-exterior", modo = "fotos"] = process.argv.slice(2);
mkdirSync(salida, { recursive: true });
const SITIOS = { inicio: [21, -21], llanura: [0, 0], rover: [-33.2, -7.1], pared: [5.5, 36] };
const b = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const tam = modo === "estrecho" ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const c = await b.newContext({ viewport: tam });
const p = await c.newPage(), errores = [];
p.on("pageerror", (e) => errores.push(String(e)));
p.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
await p.goto(`${url}/spikes/mundos/index.html?mundo=jezero${/^(tramo|video|lento|rover)/.test(modo) ? "&paso" : ""}`);
await p.waitForFunction(() => window.jezero, null, { timeout: 45000 });
const foto = (n) => p.screenshot({ path: `${salida}/${n}.jpg`, type: "jpeg", quality: 88 });
await p.waitForTimeout(1200);
if (modo === "estrecho") { for (const [i, t] of [[1, 300], [2, 1500], [3, 3100]]) { await p.waitForTimeout(t); await foto(`estrecho-${i}`); } }
else if (modo.startsWith("tramo")) {
  // Steps of 1/60 s without waiting for the clock nor drawing: same walk, same camera, exact times.
  for (const t of modo.split(":").slice(1)) {
    const [de, a] = t.split("-"), [x, z] = SITIOS[de], [u, w] = SITIOS[a], cerca = a === "llanura" ? 5 : a === "rover" ? 1.2 : .8;
    const r = await p.evaluate(([x, z, u, w, cerca]) => {
      const j = window.jezero; let hundida = 0, i = 0, m;
      j.poner(x, z, Math.atan2(x - u, z - w));
      for (; i < 60 * 100; i++) {
        m = j.medidas(); hundida = Math.max(hundida, ...m.pies.filter((k) => k !== null).map(Math.abs));
        if (Math.hypot(u - m.x, w - m.z) < cerca) break;
        const d = Math.atan2(m.x - u, m.z - w) - m.vista;
        j.caminar(-Math.sin(d), Math.cos(d)); j.paso(1 / 60);
      }
      j.caminar(0, 0); for (let k = 0; k < 50; k++) j.paso(1 / 60);
      return { segundos: +(i / 60).toFixed(1), llego: i < 6000, en: [+m.x.toFixed(1), +m.z.toFixed(1)], hundida: +hundida.toFixed(3) };
    }, [x, z, u, w, cerca]);
    console.log(t, JSON.stringify(r));
    await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => { window.jezero.pintar(1 / 60); ok(); })));
    await foto(`${a}-desde-${de}`);
  }
} else if (modo === "rover") {
  // Camera and what it looks at, in metres from the rover: to its right, up, and behind it.
  const VISTAS = { "2m-frente": [[1.9, 1.5, -3.6], [.1, .95, -.5]], "2m-lado": [[3.6, 1.2, -.4], [0, .9, 0]], "1m-rueda": [[2.15, .62, -1.75], [1.1, .33, -1.05]], "1m-cabeza": [[1.35, 1.95, -1.85], [.52, 1.95, -.7]], "2m-atras": [[-2.3, 1.7, 3.3], [0, .9, .2]], "huellas": [[2.4, 2.7, 7.2], [.2, .1, 1.6]] };
  const mirar = ([ojo, mira, ella]) => new Promise((ok) => requestAnimationFrame(() => {
    const j = window.jezero, b = j.banco, r = b.rover.raiz, a = r.rotation.y, g = ([u, h, w]) => [r.position.x + u * Math.cos(a) + w * Math.sin(a), r.position.y + h, r.position.z - u * Math.sin(a) + w * Math.cos(a)];
    j.poner(...ella); for (let i = 0; i < 400; i++) j.paso(1 / 60); j.pintar(1 / 60);
    if (ojo) {
      const c = b.camara, q = b.quien.pos, en = q.clone(); c.fov = 44; c.updateProjectionMatrix(); c.position.set(...g(ojo)); c.lookAt(...g(mira)); c.updateMatrixWorld(true);
      q.set(r.position.x, q.y, r.position.z); b.sol.seguir(q); b.huellas.seguir(q.x, q.z); b.huellas.estampar(b.renderer); q.copy(en); b.tinta.pintar(b.renderer, b.escena, c);
    }
    ok();
  }));
  await p.evaluate(mirar, [null, null, [-31.2, -5, 1]]); await foto("rover-juego");
  for (const [n, [ojo, mira]] of Object.entries(VISTAS)) { await p.evaluate(mirar, [ojo, mira, [-30.6, -7.6, 1.2]]); await foto(`rover-${n}`); }
} else if (modo === "rover-video") {
  const PASA = [[-32.2, -2.2], [-33.4, -4.6], [-33.0, -6.7]];
  await p.evaluate(() => { window.jezero.poner(-29.9, 1.2, Math.atan2(2.3, 3.4)); window.meta = 0; for (let i = 0; i < 30; i++) window.jezero.paso(1 / 60); });
  for (let n = 0; n < 660; n += 12) {
    const hojas = await p.evaluate((pasa) => Array.from({ length: 12 }, () => {
      const j = window.jezero, m = j.medidas(), o = pasa[window.meta];
      if (o && Math.hypot(o[0] - m.x, o[1] - m.z) < .5) window.meta++;
      if (o) { const d = Math.atan2(m.x - o[0], m.z - o[1]) - m.vista; j.caminar(-.6 * Math.sin(d), .6 * Math.cos(d)); }
      else { const r = j.banco.rover.raiz.position, d = Math.atan2(m.x - r.x, m.z - r.z) - m.rumbo; Math.abs(Math.sin(d / 2)) > .12 ? j.caminar(-.2 * Math.sin(d), .2 * Math.cos(d)) : j.caminar(0, 0); }
      j.paso(1 / 60); j.pintar(1 / 60);
      return document.querySelector("canvas").toDataURL("image/jpeg", .92).slice(23);
    }), PASA);
    hojas.forEach((h, k) => writeFileSync(`${salida}/v${String(n + k).padStart(4, "0")}.jpg`, Buffer.from(h, "base64")));
  }
} else if (modo === "video") {
  // She looks for a moment, then walks to the plain. The clock is ours, so a slow computer does not spoil it.
  for (let n = 0; n < 390; n += 10) {
    const hojas = await p.evaluate(([n, u, w]) => Array.from({ length: 10 }, (_, k) => {
      const j = window.jezero, m = j.medidas(), d = Math.atan2(m.x - u, m.z - w) - m.vista;
      if (n + k > 75) j.caminar(-Math.sin(d), Math.cos(d)); else j.caminar(0, 0);
      j.paso(1 / 60); j.pintar(1 / 60);
      return document.querySelector("canvas").toDataURL("image/jpeg", .93).slice(23);
    }), [n, ...SITIOS.llanura]);
    hojas.forEach((h, k) => writeFileSync(`${salida}/v${String(n + k).padStart(4, "0")}.jpg`, Buffer.from(h, "base64")));
  }
} else if (modo === "lento") {
  await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => { for (let i = 0; i < 200; i++) window.jezero.pintar(1 / 20); ok(); })));
  await foto("lento");
} else await foto("inicio");
if (!/^(tramo|video|lento|rover)/.test(modo)) console.log(JSON.stringify(await p.evaluate(async () => { let n = 0; const t = performance.now(); while (performance.now() - t < 1500) { await new Promise(requestAnimationFrame); n++; } const m = window.jezero.medidas(); return { cuadros: Math.round(n / 1.5), triangulos: m.triangulos, llamadas: m.llamadas }; })));
console.log("errores", errores);
await c.close(); await b.close();
