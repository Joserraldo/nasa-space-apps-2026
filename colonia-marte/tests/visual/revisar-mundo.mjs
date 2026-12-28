// Camina sola por un lugar y mide lo que un ojo tarda en ver. No reemplaza mirarlo: lo acompaña.
// Con `npm run dev` andando, desde colonia-marte/:  node tests/visual/revisar-mundo.mjs <puerto> <mundo> [segundos=30] [semillas=2] [carpeta para las fotos]
// Sale con 1 si algo no pasa. Los dos primeros segundos no cuentan: la cámara se está acomodando. Mide, a 60 y a 30 cuadros por segundo: errores y archivos que faltan, saltos de la cámara, de las manos y del cuerpo, giros bruscos, números rotos, y lo que tarda cada cuadro (promedio y 5 % peor).
import { createRequire } from "node:module";
const { chromium } = createRequire(process.cwd() + "/x.js")("@playwright/test");
const [puerto, mundo, seg = "30", sem = "2", fotos] = process.argv.slice(2);
if (!mundo) { console.log("uso: node tests/visual/revisar-mundo.mjs <puerto> <mundo> [segundos] [semillas] [carpeta]"); process.exit(2); }
const LIMITE = { camaraCm: 25, giroGrados: 9, manoCm: 8, cuerpoCm: 12, msPeor: 26.3 };
const b = await chromium.launch({ args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"] }), mal = [];
for (const [ancho, alto, nombre] of [[1280, 720, "computadora"], [844, 390, "telefono"]]) {
  const p = await b.newPage({ viewport: { width: ancho, height: alto } }), errores = [];
  p.on("pageerror", (e) => errores.push(e.message.slice(0, 160))); p.on("console", (m) => m.type() === "error" && errores.push(m.text().slice(0, 160))); p.on("response", (r) => r.status() >= 400 && errores.push(`${r.status()} ${r.url().slice(-70)}`));
  await p.goto(`http://127.0.0.1:${puerto}/spikes/mundos/index.html?mundo=${mundo}&paso`); await p.waitForFunction((m) => window[m]?.paso, mundo, { timeout: 60000 });
  const r = await p.evaluate(([mundo, seg, sem]) => {
    const e = window[mundo], B = e.banco ?? e, q = B.quien ?? B.jezero?.banco?.quien, cam = B.camara ?? B.jezero?.banco?.camara, ren = B.renderer ?? B.jezero?.banco?.renderer, V = cam.position.constructor, o = { camaraCm: 0, giroGrados: 0, manoCm: 0, cuerpoCm: 0, rotos: 0, donde: {} };
    for (const hz of [60, 30]) for (let s0 = 1; s0 <= sem; s0++) {
      let s = s0 * 7919; const al = () => (s = s * 48271 % 2147483647) / 2147483647, H = 1 / hz, k = 60 / hz; let x = 0, y = 0, falta = 0, ant = null;
      for (let t = 0; t < seg; t += H) {
        if (falta <= 0) { const a = al() * 6.283, v = al() < .25 ? 0 : al() < .3 ? 1 : .6; x = Math.sin(a) * v; y = Math.cos(a) * v; falta = .4 + al() * 2.2; if (al() < .12) e.usar?.(); } falta -= H;
        e.caminar?.(x, y); e.paso(H); cam.updateMatrixWorld(true);
        const m = cam.matrixWorld.elements, a = { c: new V(m[12], m[13], m[14]), d: new V(-m[8], -m[9], -m[10]).normalize(), p: q.pos.clone(), I: q.palma?.("I", new V()).clone(), D: q.palma?.("D", new V()).clone() };
        for (const w of [a.c, a.p]) if (![w.x, w.y, w.z].every(Number.isFinite)) o.rotos++;
        if (ant && t > 2) { const pon = (n, v) => { v /= k; if (v > o[n]) { o[n] = v; o.donde[n] = `semilla ${s0}, ${hz} fps, ${t.toFixed(1)} s`; } }; pon("camaraCm", a.c.distanceTo(ant.c) * 100); pon("giroGrados", Math.acos(Math.min(1, a.d.dot(ant.d))) * 57.3); pon("cuerpoCm", a.p.distanceTo(ant.p) * 100); for (const l of ["I", "D"]) if (a[l]) pon("manoCm", a[l].distanceTo(ant[l]) * 100); }
        ant = a;
      }
    }
    const g = ren.getContext(), px = new Uint8Array(4), lee = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px), ms = []; for (let i = 0; i < 30; i++) e.pintar(1 / 60); lee();
    for (let i = 0; i < 90; i++) { const t = performance.now(); e.caminar?.(Math.sin(i / 9), 1); e.pintar(1 / 60); lee(); ms.push(performance.now() - t); } ms.sort((a, b) => a - b); o.ms = ms.reduce((a, b) => a + b) / ms.length; o.msPeor = ms[Math.floor(ms.length * .95)];
    ren.info.autoReset = false; ren.info.reset(); e.pintar(1 / 60); o.triangulos = ren.info.render.triangles; o.llamadas = ren.info.render.calls; ren.info.autoReset = true; return o;
  }, [mundo, +seg, +sem]);
  if (fotos) await p.screenshot({ path: `${fotos}/${mundo}-${nombre}.png` });
  console.log(`\n${mundo}, ${nombre} (${ancho} x ${alto})`); for (const [k, tope] of Object.entries(LIMITE)) { const ok = r[k] <= tope; if (!ok) mal.push(`${nombre}: ${k}`); console.log(`  ${ok ? "bien " : "FALLA"} ${k.padEnd(11)} ${r[k].toFixed(1).padStart(7)}   tope ${tope}${r.donde[k] ? "   " + r.donde[k] : ""}`); }
  console.log(`  ${r.rotos || errores.length ? "FALLA" : "bien "} números rotos ${r.rotos}, errores ${errores.length}`, [...new Set(errores)].slice(0, 4).join(" | ")); console.log(`        ${r.ms.toFixed(1)} ms por cuadro, ${r.triangulos} triángulos, ${r.llamadas} llamadas de dibujo`); if (r.rotos || errores.length) mal.push(`${nombre}: errores`); await p.close();
}
await b.close(); console.log(mal.length ? `\nNO PASA: ${mal.join(", ")}` : "\nPASA"); process.exit(mal.length ? 1 : 0);
