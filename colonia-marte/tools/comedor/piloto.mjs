import {chromium,expect} from "@playwright/test";
import {prepararPartida} from "../partida-sala.mjs";

const browser=await chromium.launch({headless:false});
const page=await browser.newPage({viewport:{width:1920,height:1080},hasTouch:true,locale:"es-ES"});
const beacon=page.locator('[data-ui="beacon"]');
const reply=page.locator('.ui-crew-dialogue__replies button:visible');
const snap=name=>page.screenshot({path:`docs/capturas/comedor/laboratorio/prueba32/${name}.png`});
const memory=async()=>console.log(await page.evaluate(()=>({
  heapMiB:performance.memory?.usedJSHeapSize/1048576,
  canvas:[...document.querySelectorAll("canvas")].map(c=>[c.width,c.height]),
})));
page.on("pageerror",console.error);
async function resume(){
  await page.reload();
  await page.locator('[data-ui="menu-continue"]').click();
  await expect(beacon).toBeVisible({timeout:45000});
}
async function answer(index){
  const next=page.locator('[data-ui="crew-next"]:visible');
  await next.or(reply).first().waitFor();
  while(await next.isVisible())await next.click();
  await reply.nth(index).click();
}
try{
  if(process.env.NATIVO)await page.route("**/src/game/escenario3d.ts*",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("createAutoResolution(maximum, applyPixelRatio)",
      "createAutoResolution(1, () => applyPixelRatio(1))");
    await route.fulfill({response,body});
  });
  await page.goto(`${process.env.PLAYWRIGHT_BASE_URL??"http://127.0.0.1:5246"}/play`);
  await prepararPartida(page,"c3-cosecha");
  await resume();
  await expect(beacon).not.toContainText("Muéstrame");
  await beacon.tap();
  const start=Date.now();
  await answer(0);
  await expect(beacon).toContainText(/Empuja/,{timeout:15000});
  console.log("cosecha → carro ms",Date.now()-start);
  await snap("salida");
  await memory();
  await page.evaluate(()=>{
    window.framesC3=[];
    requestAnimationFrame(function sample(t){
      window.framesC3.push(t);
      if(window.framesC3.length<3000)requestAnimationFrame(sample);
    });
  });
  await page.keyboard.press("e");
  await expect(beacon).toBeHidden();
  if(process.env.FOTOS){
    await page.waitForTimeout(1430);
    await snap("acceso");
    await page.waitForTimeout(520);
    await snap("ventana");
  }
  await expect(beacon).toBeVisible({timeout:15000});
  console.log(await page.evaluate(()=>{
    const times=window.framesC3;
    const ms=times.at(-1)-times[0];
    const dt=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b);
    return {ms,fps:1000*dt.length/ms,p95:dt[Math.floor(dt.length*.95)]};
  }));
  await snap("llegada");
  await memory();
  await resume();
  await expect(beacon).not.toContainText(/Empuja/);
  await beacon.tap();
  await answer(0);
  await expect(page.locator('[data-ui="crew-popup"]')).toHaveCount(0);
  await snap("reservas");
  await expect(page.locator("dialog[open]").first()).toBeVisible({timeout:8000});
  console.log("PILOTO OK");
}catch(error){await snap("fallo");throw error;}
finally{await browser.close();}
