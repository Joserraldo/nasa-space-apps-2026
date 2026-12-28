import { chromium } from "@playwright/test";

const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  const page = await browser.newPage({viewport:{width:1152,height:648}});
  page.on("pageerror",console.error);
  page.on("response",r=>{if(r.status()>=400)console.log(r.status(),r.url());});
  page.on("console", msg => { if (/error|Canteen model/.test(msg.type()+msg.text())) console.log(msg.text()); });
  const base=process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:5246";
  const snap = async name => {
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.screenshot({path:`docs/capturas/comedor/${name}.png`});
  };
  await page.goto(`${base}/room/canteen?full=1&walk=1`);
  await page.waitForFunction(()=>window.__room?.metrics.triangles > 145000 && window.__room.metrics.calls>40 && window.__room.metrics.frames>5);
  console.log(await page.evaluate(()=>window.__room.metrics));
  await snap("recorrido");
  for (const [i,name] of [[2,"paralaje-a"],[3,"paralaje-b"],[4,"cultivo"],[5,"mesa"]]) {
    await page.evaluate(n=>window.__room.setView(n),i);
    await snap(name);
  }
  await page.evaluate(async()=>{
    const flow=await import("/src/game/flujo.ts");
    const {guardar}=await import("/src/game/guardado.ts");
    const {DEFAULT_SETTINGS,saveSettings}=await import("/src/ui/state/settings.ts");
    const settings={...DEFAULT_SETTINGS,language:"es",music:0,sound:0,voice:0,readAloud:false};
    saveSettings(localStorage,settings);
    let game=flow.empezarCapitulo(flow.decidirEnIntro(flow.nuevoJuego(settings),"refugio"));
    for(let i=0;i<80;i++){
      if(game.fase!=="escena"){
        game=flow.empezarCapitulo(flow.continuar(game,settings));
        continue;
      }
      const scene=flow.escenaActual(game);
      if(scene.id==="c3-despensa"){guardar(localStorage,game);return;}
      game=flow.responder(game,scene.respuestas[0].id).juego;
    }
    throw Error("No se alcanzó la despensa");
  });
  const loaded=page.waitForResponse(r=>r.url().endsWith("canteen-habitat.glb"));
  await page.goto(`${base}/play`);
  await page.locator('[data-ui="menu-continue"]').click();
  console.log("GLB juego",(await loaded).status());
  await page.locator('[data-ui="mission"]').waitFor();
  await page.waitForTimeout(2000);
  await snap("juego");
  await page.keyboard.press("e");
  await page.waitForTimeout(800);
  await snap("accion");
  console.log((await page.locator("body").innerText()).slice(-440));
} finally {
  await browser.close();
}
