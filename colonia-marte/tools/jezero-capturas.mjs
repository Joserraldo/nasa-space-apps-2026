/** Pictures (and `video`) of the grey Jezero exterior. Usage: node tools/jezero-capturas.mjs <url> <folder> [fotos|video|estrecho|tramo:<from>-<to>:<from>-<to>...]
 * `tramo` walks those ways and takes a picture on each arrival. */
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
const [url = "http://127.0.0.1:5197", salida = "docs/jezero-exterior", modo = "fotos"] = process.argv.slice(2);
mkdirSync(salida, { recursive: true });
const SITIOS = { inicio: [21, -21], llanura: [0, 0], rover: [-33.2, -7.1], pared: [5.5, 36] };
const b = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const tam = modo === "estrecho" ? { width: 390, height: 844 } : { width: 1280, height: 720 };
const c = await b.newContext({ viewport: tam, ...(modo === "video" ? { recordVideo: { dir: salida, size: tam } } : {}) });
const p = await c.newPage(), errores = [];
p.on("pageerror", (e) => errores.push(String(e)));
p.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
await p.goto(`${url}/spikes/mundos/index.html?mundo=jezero${modo.startsWith("tramo") ? "&paso" : ""}`);
await p.waitForFunction(() => window.jezero, null, { timeout: 45000 });
/** Walks to a place with the real keys, steering as a player does: by what the picture shows. */
const ir = (meta, cerca = 1, tope = 95) => p.evaluate(async ([meta, cerca, tope]) => {
  const j = window.jezero, abajo = new Set(), tecla = (k, si) => { if (si !== abajo.has(k)) { si ? abajo.add(k) : abajo.delete(k); window.dispatchEvent(new KeyboardEvent(si ? "keydown" : "keyup", { code: k })); } };
  const t0 = performance.now(); let hundida = 0;
  for (;;) {
    const m = j.medidas(), dx = meta[0] - m.x, dz = meta[1] - m.z, t = (performance.now() - t0) / 1000;
    hundida = Math.max(hundida, ...m.pies.filter((x) => x !== null).map(Math.abs));
    if (Math.hypot(dx, dz) < cerca || t > tope) { for (const k of ["KeyW", "KeyA", "KeyD"]) tecla(k, false); return { t: +t.toFixed(1), llego: t <= tope, hundida: +hundida.toFixed(3) }; }
    let d = Math.atan2(-dx, -dz) - m.vista; d = Math.atan2(Math.sin(d), Math.cos(d));
    tecla("KeyW", Math.abs(d) < 1.9); tecla("KeyA", d > .30); tecla("KeyD", d < -.30);
    await new Promise((r) => setTimeout(r, 60));
  }
}, [meta, cerca, tope]);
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
} else if (modo === "video") {
  await ir([4, -4], 1); await ir([-6, 1], 1.5); console.log("video", JSON.stringify(await ir(SITIOS.rover, 1.2)));
  await p.waitForTimeout(1200);
} else await foto("inicio");
if (!modo.startsWith("tramo")) console.log(JSON.stringify(await p.evaluate(async () => { let n = 0; const t = performance.now(); while (performance.now() - t < 1500) { await new Promise(requestAnimationFrame); n++; } const m = window.jezero.medidas(); return { cuadros: Math.round(n / 1.5), triangulos: m.triangulos, llamadas: m.llamadas }; })));
console.log("errores", errores);
await c.close(); await b.close();
