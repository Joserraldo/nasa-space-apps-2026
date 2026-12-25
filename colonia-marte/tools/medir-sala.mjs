// Ejecutar desde colonia-marte. La partida se genera en desarrollo, fuera de la medición.
import { chromium } from "@playwright/test";
import { prepararPartida } from "./partida-sala.mjs";

const escena = process.argv[2] ?? "c3-despensa";
const origen = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:5246";
const destino = process.env.PREVIEW_URL ?? "http://127.0.0.1:5248";
// Los núcleos y la memoria son señales para el selector, no límites físicos.
const perfiles = {
  pc: {width:1920,height:1080,dpr:1},
  limitado: {width:1366,height:768,dpr:1,cpu:4,memoria:4,nucleos:4},
  movil: {width:844,height:390,dpr:3,touch:true,cpu:6,memoria:2,nucleos:4,mbps:10},
  tableta: {width:1180,height:820,dpr:2,touch:true,cpu:2,memoria:8,nucleos:8},
  qhd: {width:2560,height:1440,dpr:1},
};
const perfil = process.argv[3] ?? "pc";
if (!Object.hasOwn(perfiles, perfil)) throw Error(`Perfil desconocido: ${perfil}`);
const {width,height,dpr,touch,cpu,memoria,nucleos,mbps} = perfiles[perfil];
const browser = await chromium.launch({headless:false});
try {
  const seed = await browser.newPage();
  await seed.goto(`${origen}/play`);
  const partida = await prepararPartida(seed, escena);
  await seed.close();
  const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:!!touch,locale:"es-ES"});
  if (cpu) {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate",{rate:cpu});
    await session.send("Emulation.setHardwareConcurrencyOverride",{hardwareConcurrency:nucleos});
    await page.addInitScript(gb => Object.defineProperty(navigator,"deviceMemory",{value:gb}),memoria);
    if (mbps) {
      await session.send("Network.enable");
      await session.send("Network.emulateNetworkConditions",{
        offline:false,latency:80,downloadThroughput:mbps*125000,uploadThroughput:250000,
      });
    }
  }
  const errores = [];
  const detalles = new Set();
  page.on("response", response => {
    const ruta = new URL(response.url()).pathname;
    if (ruta.includes("/v26/") && ruta.endsWith(".jpg")) {
      if(response.ok() || response.status()===304) detalles.add(ruta);
      else errores.push(`${ruta} HTTP ${response.status()}`);
    }
  });
  page.on("pageerror", error => errores.push(error.message));
  await page.addInitScript(data => {
    for (const [key,value] of Object.entries(data)) localStorage.setItem(key,value);
    performance.setResourceTimingBufferSize(3000);
    document.addEventListener("click", event => {
      if (!event.target.closest('[data-ui="menu-continue"]')) return;
      window.inicio = performance.now();
      function comprobar() {
        if (document.querySelector('[data-ui="beacon"]:enabled')?.getClientRects().length) {
          window.espera = performance.now() - window.inicio;
        } else requestAnimationFrame(comprobar);
      }
      requestAnimationFrame(comprobar);
    }, true);
  }, partida);
  for (let intento=1; intento<=(process.argv[3]?1:3); intento++) {
    detalles.clear();
    await page.goto(`${destino}/play`,{waitUntil:"domcontentloaded"});
    await page.locator('[data-ui="menu-continue"]').click();
    await page.waitForFunction(() => window.espera > 0);
    const carga = await page.evaluate(() => ({
      esperaMs: Math.round(window.espera),
      modelos: performance.getEntriesByType("resource")
        .filter(r => /\.(glb|gltf|bin)($|\?)/.test(r.name))
        .map(r => ({ruta:new URL(r.name).pathname, bytes:r.transferSize, inicioMs:Math.round(r.startTime-window.inicio)}))
    }));
    console.log(JSON.stringify({escena,perfil,intento,esperaMs:carga.esperaMs,detallesAlEntrar:detalles.size,
      habitatBytes:carga.modelos.filter(m=>m.ruta.includes("/v26/")||m.ruta.includes("/v25/")).reduce((sum,m)=>sum+m.bytes,0),
      ...(process.argv[3]?{}:{modelos:carga.modelos})}));
  }
  // Medir cuadros dibujados y no solo ticks del navegador.
  const rendimiento = await page.evaluate(async () => {
    const canvas = [...document.querySelectorAll("canvas")].filter(c=>c.clientWidth)
      .sort((a,b)=>b.width*b.height-a.width*a.height)[0];
    const gl = canvas.getContext("webgl2");
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    let dibujado = false;
    const metodos = ["drawElements", "drawElementsInstanced", "drawArrays", "drawArraysInstanced"];
    for (const metodo of metodos) {
      const draw = gl[metodo];
      gl[metodo] = function(...args) {
        dibujado = true;
        return draw.apply(this,args);
      };
    }
    const tiempos = [];
    const cambios = [];
    const inicio = performance.now();
    await new Promise(resolve => {
      function cuadro() {
        const ahora = performance.now();
        if (gl.drawingBufferWidth!==cambios.at(-1)?.[1]) {
          cambios.push([Math.round(ahora-inicio),gl.drawingBufferWidth,gl.drawingBufferHeight]);
        }
        if (dibujado && ahora-inicio>1100) tiempos.push(ahora);
        dibujado = false;
        if (ahora-inicio>5100) resolve();
        else requestAnimationFrame(cuadro);
      }
      requestAnimationFrame(cuadro);
    });
    for (const metodo of metodos) delete gl[metodo];
    if (tiempos.length<2) throw Error("No se detectaron cuadros WebGL");
    const dt = tiempos.slice(1).map((t,i)=>t-tiempos[i]).sort((a,b)=>a-b);
    return {
      gpu:ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),cambios,
      memoria:navigator.deviceMemory,nucleos:navigator.hardwareConcurrency,tactil:matchMedia("(pointer: coarse)").matches,
      buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      solicitudesDetalle:performance.getEntriesByType("resource").filter(r=>r.name.includes("/v26/")&&r.name.endsWith(".jpg")).length,
      fps:+(1000*dt.length/(tiempos.at(-1)-tiempos[0])).toFixed(1),
      p95Ms:+dt[Math.floor(.95*dt.length)].toFixed(1),
    };
  });
  console.log(JSON.stringify({escena,perfil,...rendimiento,detalles:detalles.size}));
  if (errores.length) throw Error(errores.join("\n"));
} finally {
  await browser.close();
}
