import {chromium,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {prepararPartida} from "../partida-sala.mjs";

const base=process.env.PLAYWRIGHT_BASE_URL??"http://127.0.0.1:5246";
const mobile=process.argv[3]==="movil";
const browser=await chromium.launch(mobile?{headless:false}:{args:["--enable-unsafe-swiftshader"]});
const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true,locale:"es-ES"});
const shelf=process.argv[4]==="repisa";
const pilot=shelf||process.argv[4]==="harvest";
const out="docs/capturas/comedor/laboratorio"+(shelf?"/prueba29":pilot?"/prueba27":mobile?"/prueba30":"");
if(pilot)await page.route("**/canteen-habitat.gltf",route=>
  route.fulfill({path:`${out}/piloto.glb`,contentType:"model/gltf-binary"}));
const beacon=page.locator('[data-ui="beacon"]');
page.on("pageerror",e=>console.error("ERROR",e));
page.on("response",r=>{if(r.url().includes("canteen-")&&/\.(glb|gltf|bin)$/.test(r.url())) console.log(r.status(),r.url());});
const snap=async name=>{
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await page.screenshot({path:`${out}/${name}.png`});
};

async function observe(){
  // Sólo observar la cámara real. El desplazamiento usa teclado y arrastre, sin teletransportes.
  await page.evaluate(async()=>{
    const url=performance.getEntriesByType("resource").find(e=>e.name.includes("/three.js?")).name;
    const {Vector3,PerspectiveCamera,Scene}=await import(url);
    const matrix=Scene.prototype.updateMatrixWorld;
    Scene.prototype.updateMatrixWorld=function(force){
      matrix.call(this,force);
      if(this.getObjectByName("Cuadernas_Titanio"))window.model=this;
    };
    const update=PerspectiveCamera.prototype.updateMatrixWorld;
    PerspectiveCamera.prototype.updateMatrixWorld=function(force){
      update.call(this,force);
      const camera=this;
      if(camera.isPerspectiveCamera && camera.far>50 && camera.position.y>1.3 && camera.position.y<1.7){
        const {x,y,z}=camera.position;
        const dir=new Vector3(0,0,-1).applyQuaternion(camera.quaternion);
        window.pose={x,y,z,yaw:Math.atan2(dir.x,-dir.z),pitch:Math.asin(dir.y)};
        window.labCamera=camera;
      }
    };
  });
  await page.waitForFunction(()=>window.pose);
}

async function face(x,y,z){
  const p=await page.evaluate(()=>window.pose);
  const angle=Math.atan2(x-p.x,p.z-z)-p.yaw;
  const dx=Math.atan2(Math.sin(angle),Math.cos(angle))/.004;
  const dy=(p.pitch-Math.atan2(y-p.y,Math.hypot(x-p.x,z-p.z)))/.004;
  const sx=dx>0?266:1010,sy=dy>0?238:480;
  await page.mouse.move(sx,sy);
  await page.mouse.down();
  await page.mouse.move(sx+dx,sy+dy,{steps:3});
  await page.mouse.up();
  await page.waitForFunction(([x,z])=>{
    const p=window.pose;
    return Math.cos(Math.atan2(x-p.x,p.z-z)-p.yaw)>.999;
  },[x,z],{timeout:4000});
}

async function walk(x,z){
  await face(x,1.5,z);
  if(!mobile)await page.setViewportSize({width:480,height:270});
  await page.evaluate(([x,z])=>new Promise((resolve,reject)=>{
    const deadline=performance.now()+10000;
    let frames=0,best=Infinity;
    const event=type=>window.dispatchEvent(new KeyboardEvent(type,{key:"w",code:"KeyW",repeat:frames>1}));
    const tick=()=>{
      const d=Math.hypot(window.pose.x-x,window.pose.z-z);
      if(d<.16 || performance.now()>deadline || d>best+.3){
        event("keyup");
        if(d>.23)reject(Error(`Sin paso a ${x},${z}: ${d}, ${frames} cuadros`));
        else resolve();
        return;
      }
      best=Math.min(best,d);
      frames++;
      event("keydown");
      requestAnimationFrame(tick);
    };
    tick();
  }),[x,z]);
  await page.setViewportSize({width:1280,height:720});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
}

async function campaign(){
  await prepararPartida(page,"c3-despensa");
  await page.goto(`${base}/play`);
  await page.locator('[data-ui="menu-continue"]').click();
  await expect(beacon).toBeVisible({timeout:45000});
}

async function overhead(mode,revision){
  await page.waitForFunction(()=>window.model);
  const stats=await page.evaluate(()=>{
    const names={},lights=[],others=[];
    window.model.traverseVisible(node=>{
      if(node.isLight)lights.push([node.type,node.castShadow,!!node.shadow?.map]);
      if(!node.isMesh)return;
      if(/^(Cuadernas|Mesa|Marco)_/.test(node.name))names[node.name]=(names[node.name]||0)+(node.isInstancedMesh?node.count:1);
      else if(!/^(Hidroponia|Mamparo|Sonda|Jezero|Piso|Arte|Servicio|Tapiceria|Caja|Bandeja|Fruta|Hojas|Surtidor|Rabanos|Semillas|Raices|Reserva|Puerta)_/.test(node.name))others.push(node.name);
    });
    return {names,lights,others,pose:window.pose};
  });
  console.log("RUNTIME",JSON.stringify(stats));
  if(Object.values(stats.names).some(n=>n!==1))throw Error("Perfil repetido en ejecución");
  const prefix=`${mode}-${revision}-techo`;
  await face(6,2.73,2.1);
  await snap(prefix+"-aro");
  const {x,z}=await page.evaluate(()=>window.pose);
  await face(8,3.18,z+2.06);
  await snap(prefix+"-a");
  await page.keyboard.down("a");
  await page.waitForFunction(x=>Math.abs(window.pose.x-x)>.42,x,{timeout:45000});
  await page.keyboard.up("a");
  await snap(prefix+"-b");
  if(stats.lights.some(([,cast,map])=>cast&&map)){
    await page.evaluate(()=>window.model.traverse(n=>{if(n.isLight)n.castShadow=false;}));
    await snap(prefix+"-sin-sombras");
  }
}

try{
  const mode=process.argv[2]??"visor";
  const play=mode==="juego",lang=play?"es":"en";
  const labels=JSON.parse(await readFile(`src/scenes/bespoke/canteen/i18n/${lang}.json`,"utf8"));
  const overheadOnly=process.argv[3];
  if(play)await page.goto(`${base}/play`);
  else{
    await page.goto(`${base}/room/canteen?full=1&walk=1&lang=${lang}${process.env.LAB_QUALITY?"&quality="+process.env.LAB_QUALITY:""}`);
    await page.waitForFunction(()=>window.__room?.metrics.triangles>1000&&window.__room.metrics.frames>8);
  }
  if(play)await campaign();
  await observe();
  if(overheadOnly==="aislar-v4"){
    await page.waitForFunction(()=>window.model);
    await face(16,1.65,4);
    await snap("pared-v4-control");
    console.log(await page.evaluate(()=>{
      const counts={};
      for(const [name,base] of [["Cuadernas_Titanio",.10],["Cuadernas_Ceramica",.112]]){
        const node=window.model.getObjectByName(name);
        const pos=node.geometry.attributes.position;
        counts[name]=0;
        for(let i=0;i<pos.count;i++){
          if(Math.abs(pos.getY(i)-base)<.00001 && Math.min(pos.getX(i),16-pos.getX(i))<.25){
            pos.setY(i,.439);
            counts[name]++;
          }
        }
        pos.needsUpdate=true;
      }
      return counts;
    }));
    await snap("pared-v4-prueba-pies");
  }else if(overheadOnly==="pared-v4"){
    await page.waitForFunction(()=>window.model);
    console.log(await page.evaluate(()=>[window.pose,window.model.getObjectsByProperty("name","Cuadernas_Titanio").length]));
    for(const [id,x,y,z] of [["izq",0,1.65,4],["der",16,1.65,4],["puerta",8,1.6,10]]){
      await face(x,y,z);
      await snap("pared-v4-"+id);
    }
    await walk(5.5,7.9);
    await face(5.33,1.395,9.45);
    await snap("pared-v4-raices");
    for(const [id,z] of [["a",6],["b",4.9]]){
      await walk(2,z);
      await face(0,1.65,4);
      await snap("pared-v4-lateral-"+id);
    }
  }else if(overheadOnly&&!mobile)await overhead(mode,overheadOnly);
  else{
  await snap(mode);
  const stations=await page.evaluate(async()=>(await import("/src/scenes/bespoke/canteen/lab.ts")).stations);
  async function act(id,touch=false){
    await face(...stations[id]);
    if(mobile && (id==="food"||id==="cycle")){
      for(const [width,height] of [[844,390],[667,375]]){
        await page.setViewportSize({width,height});
        await snap(`${id}-${width}`);
        const rect=await page.locator(".ui-world-beacon__label").boundingBox();
        const map=await page.locator('[data-ui="map-button"]').boundingBox();
        console.log(id,width,{rect,map});
        expect(rect.y).toBeGreaterThanOrEqual(map.y+map.height+8);
        expect(rect.x+rect.width).toBeLessThanOrEqual(width);
      }
      await page.setViewportSize({width:1280,height:720});
      await face(...stations[id]);
    }
    const label=await beacon.textContent();
    console.log(mode,id,label,await page.evaluate(()=>window.pose));
    if(id!=="store"||!play)await expect(beacon).toContainText(labels[id]);
    if(touch)await beacon.tap();
    else await page.keyboard.press("e");
    if(id==="store"&&play){
      await expect(page.locator('[data-ui="crew-popup"]')).toContainText("Lechuga fresca",{timeout:6000});
    }else await expect(beacon).toContainText(labels[id==="store"?"stored":`${id}On`]);
    if(id==="water")await page.waitForTimeout(950);
    await snap(mode+"-"+id);
  }
  await walk(10.6,3.56);
  await act("ripe",true);
  await walk(10.64,8);
  await act("pick");
  await walk(12.3,8);
  await act("food",true);
  if(pilot||process.argv[4]==="despensa"){
    await face(11.07,2.02,9.5);
    await page.evaluate(material=>{
      if(!window.model.getObjectsByProperty("isMesh",true).some(o=>o.material.name===material))
        throw Error("No se cargó la etiqueta Jezero Harvest");
      window.labCamera.zoom=4;
      window.labCamera.updateProjectionMatrix();
    },pilot&&!shelf?"Harvest print":"Harvest paper");
    await snap("tomate-4x");
    if(!pilot){
      await face(12.57,1.08,9.515);
      await page.evaluate(()=>{
        window.labCamera.zoom=1.65;
        window.labCamera.updateProjectionMatrix();
      });
      await snap("reservas");
      await page.evaluate(()=>{
        window.labCamera.zoom=1;
        window.labCamera.updateProjectionMatrix();
      });
    }
  }
  if(!pilot){
  await walk(5.33,8);
  await act("roots");
  await walk(3.7,8);
  await act("cycle",true);
  await walk(2.04,8);
  await act("water");
  await walk(9.48,7.03);
  await walk(9.48,3.73);
  await act("store",!play);
  if(play){
    const next=page.locator('[data-ui="crew-next"]');
    if(await next.isVisible())await next.click();
    await page.locator('[data-ui="crew-reply"]').click();
    await expect(page.locator('[data-ui="crew-popup"]')).toHaveCount(0);
    await snap("juego-guardado");
    await expect(page.locator("dialog[open]").first()).toBeVisible({timeout:8000});
  }else{
    await page.keyboard.press("e");
    await expect(beacon).toContainText(labels.store);
    await snap(mode+"-reset");
  }
  console.log("RECORRIDO OK",mode);
  }
  }
}catch(error){
  console.error("posición",await page.evaluate(()=>window.pose).catch(()=>null));
  await snap("revision-"+process.argv[2]).catch(()=>{});
  throw error;
}finally{await browser.close();}
