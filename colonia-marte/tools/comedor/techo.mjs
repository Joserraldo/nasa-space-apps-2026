import {chromium} from "@playwright/test";

const browser = await chromium.launch({args:["--enable-unsafe-swiftshader"]});
try {
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const host=process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:5246";
  const glb=page.waitForResponse(r=>r.url().endsWith("canteen-habitat.glb"));
  await page.goto(`${host}/room/canteen?full=1&walk=1`);
  const response=await glb;
  console.log("GLB",response.status(),(await response.body()).length);
  await page.waitForFunction(()=>window.__room?.metrics.triangles>145000 && window.__room.metrics.calls>40 && window.__room.metrics.frames>5);
  await page.mouse.move(1050,450);
  await page.mouse.down();
  await page.mouse.move(324,261,{steps:8});
  await page.mouse.up();
  const snap=async name=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    console.log(name,await page.evaluate(()=>window.__room.metrics));
    await page.screenshot({path:`docs/capturas/comedor/techo/${process.argv[2]}-${name}.png`});
  };
  await snap("visor");
  await page.keyboard.down("w");
  await page.evaluate(()=>new Promise(resolve=>{
    const until=window.__room.metrics.frames+9;
    const tick=()=>window.__room.metrics.frames<until?requestAnimationFrame(tick):resolve();
    tick();
  }));
  await page.keyboard.up("w");
  await snap("avance");
} finally {
  await browser.close();
}
