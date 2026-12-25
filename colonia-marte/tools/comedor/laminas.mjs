import {chromium} from "@playwright/test";
import {writeFile} from "node:fs/promises";
const browser=await chromium.launch();
try{
  const page=await browser.newPage();
  await page.goto(`${process.env.PLAYWRIGHT_BASE_URL??"http://127.0.0.1:5246"}/docs/diseno-ui/guia/index.html`);
  for(const [index,name] of ["Agua","Ciclo","Huerto","Menu","Control"].entries()){
    const png=await page.evaluate(async i=>{
      const {drawPoster,drawMeter}=await import("/src/scenes/bespoke/canteen/lab-art.ts");
      const canvas=document.createElement("canvas");
      canvas.width=i===4?1024:1440;canvas.height=i===4?256:810;
      const c=canvas.getContext("2d");
      if(i===4) drawMeter(c,"es",false,false);
      else drawPoster(c,"es",i);
      return canvas.toDataURL().split(",")[1];
    },index);
    await writeFile(`docs/capturas/comedor/laboratorio/${name}.png`,Buffer.from(png,"base64"));
  }
}finally{await browser.close();}
