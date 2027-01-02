// Igual que jugar-capitulo2, pero cierra y vuelve a abrir cada CADA segundos y compara cómo quedó todo.
// REAL=1 CADA=9 SITIO=... node tests/visual/retomar-capitulo2.mjs <puerto> <carpeta> <tramo> 75 4
import { createRequire } from "node:module"; import { mkdirSync } from "node:fs"; const { chromium } = createRequire(process.cwd()+"/x.js")("@playwright/test");
const [port,out,tramo="llega",tope="100",vel="3",tactil]=process.argv.slice(2);mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist","--mute-audio","--force_high_performance_gpu"]});
const cx=await b.newContext(tactil?{viewport:tactil==="alto"?{width:390,height:844}:{width:844,height:390},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}});const p=await cx.newPage();const errs=[];p.on("pageerror",e=>errs.push(e.message));p.on("console",m=>{if(["error","warning"].includes(m.type())&&!/GPU stall|GL Driver/.test(m.text()))errs.push(m.text().slice(0,200));});
await p.addInitScript((k)=>{const n=performance.now.bind(performance),r=requestAnimationFrame.bind(window),s=setTimeout.bind(window);performance.now=()=>n()*k;window.requestAnimationFrame=f=>r(t=>f(t*k));window.setTimeout=(f,ms,...a)=>s(f,(ms||0)/k,...a);},+vel);
const base="http://127.0.0.1:"+port;
if(process.env.REAL){ await p.route("**/src/ui/organisms/colonia.ts*",async r=>{const s=await r.fetch();let x=await s.text();x=x.replace(/return \{\s*root: m\.root,/,"return window.colonia = { root: m.root,");await r.fulfill({response:s,body:x});});
 await p.goto(base+"/docs/diseno-ui/guia/index.html");
 console.log(await p.evaluate(async({tramo,sitio,dif})=>{const flow=await import("/src/game/flujo.ts"),{guardar}=await import("/src/game/guardado.ts"),{DEFAULT_SETTINGS,saveSettings}=await import("/src/ui/state/settings.ts"),{tramoDe}=await import("/src/ui/organisms/colonia-ruta.ts");
  const set={...DEFAULT_SETTINGS,language:"es",music:0,sound:0,voice:0,readAloud:false,...(dif?{difficulty:dif}:{})};
  const gana=(g)=>{if(g.fase!=="escena")return g.partida.resultado==="exito"?g:null;for(const {id} of flow.escenaActual(g).respuestas){const n=flow.responder(g,id),x=n.rechazada?null:gana(n.juego);if(x)return x;}return null;};
  let g=flow.empezarCapitulo(flow.decidirEnIntro(flow.nuevoJuego(set),"refugio"));g=flow.empezarCapitulo(flow.continuar(gana(g),set));
  const busca=(g)=>{if(g.fase!=="escena")return null;const e=flow.escenaActual(g);if(g.colonia?.sitio===sitio&&tramoDe(e.id)===tramo)return g;if(g.colonia?.sitio&&g.colonia.sitio!==sitio)return null;for(const {id} of e.respuestas){const n=flow.responder(g,id),x=n.rechazada?null:busca(n.juego);if(x)return x;}return null;};
  g=busca(g);if(!g)return "sin camino";saveSettings(localStorage,set);guardar(localStorage,g);return flow.escenaActual(g).id+" "+g.colonia.sitio+" "+JSON.stringify(set);},{tramo,sitio:process.env.SITIO??"llanura-central",dif:process.env.DIF}));
 await p.evaluate(()=>{window.hechos=[];});await p.goto(base+"/");await p.waitForTimeout(3500);await p.screenshot({path:out+"/inicio.jpg",type:"jpeg",quality:60});
 const c=p.getByRole("button",{name:/continuar/i}).first();await c.click({timeout:15000});
 await p.evaluate(()=>{window.hechos=[];});
}else await p.goto(base+`/spikes/mundos/index.html?mundo=colonia&lang=es&tramo=${tramo}&sitio=${process.env.SITIO??"llanura-central"}`);
await p.waitForFunction(()=>window.colonia,null,{timeout:60000});
const quiere={cerrar:["cerrar.afuera"],limpiar:["cepillo"],aire:["aire"],adentro:["abrir.adentro"],casco:["quitaCasco"],ponCasco:["ponCasco"],cierraAdentro:["cerrar.adentro"],vaciar:["vaciar"],abrir:["abrir.afuera"],tunel:["tunel"],paneles:["desplegar"],girar:["girar"],barrer:["barrer"],antena:["antena"],casa:["casa"],bolsas:["bolsa"],puerta:["puerta"],abrirPuerta:["abrirPuerta"]};
let bajas=new Set(),fin=Date.now()+tope*1000,antes="",n=0,t0=Date.now(),uE=0,desdePaso=Date.now(),pal=null;
const teclas=async(l)=>{ if(tactil)return; for(const k of [...bajas])if(!l.includes(k)){await p.keyboard.up(k);bajas.delete(k);}for(const k of l)if(!bajas.has(k)){await p.keyboard.down(k);bajas.add(k);}};
const cdp=await cx.newCDPSession(p);const toca=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:x===undefined?[]:[{x,y,id:1}]});
const alto=tactil==="alto";const bx=alto?120:200,by=alto?620:220;
const dedo=async(x,y)=>{ if(!tactil)return; if(!x&&!y){if(pal){await toca("touchEnd");pal=null;}return;} if(!pal){await toca("touchStart",bx,by);pal=1;} await toca("touchMove",bx+x*70,by-y*70); };
const ve=()=>p.evaluate(()=>{const d=colonia.donde(),a=document.querySelector('.llegada__aro'),l=colonia.lugar,o={...d,x:null};if(a&&!a.hidden){const m=a.style.translate.split(" ").map(parseFloat);o.x=m[0]/innerWidth;o.y=m[1]/innerHeight;}
 const e=l?.estado?.();if(e){o.pos=[e.x??0,e.z??0].map(v=>+v.toFixed(2));o.uso=e.uso;if(e.uso?.que==="girar"){const q=l.banco.paneles[e.uso.i],s=Math.atan2(-.967,.256);let g=(q.az-s)%6.2832;if(g>3.1416)g-=6.2832;if(g<-3.1416)g+=6.2832;o.g=g;}if(e.uso?.que==="antena"){let g=(e.antena.az-2.25)%6.2832;if(g>3.1416)g-=6.2832;if(g<-3.1416)g+=6.2832;o.g=g;o.h=e.antena.el-.6283;o.fase=e.fase;}o.parte=e.parte;}o.hechos=hechos.length;o.fin=document.title;o.banda=document.querySelector('.llegada__texto')?.textContent;return o;});
const E=async()=>{ if(Date.now()-uE<500)return; uE=Date.now(); await teclas([]);await dedo(0,0); if(tactil){const r=await p.locator('.alcance__tecla').boundingBox().catch(()=>null);if(r)await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);}else await p.keyboard.press("e",{delay:60}); };
let otraVez=Date.now()+(+(process.env.CADA??12))*1000;const estado=()=>p.evaluate(()=>{const d=colonia.donde(),l=colonia.lugar,e=l.estado(),f=v=>+(+v).toFixed(2);return {tramo:d.tramo,paso:d.paso,pos:[f(e.x),f(e.z)],uso:!!e.uso,pres:e.presion&&f(e.presion),limpio:e.limpio&&f(e.limpio),casco:e.conCasco,paneles:l.quedan?.().map(q=>[f(q.abre),f(((q.az%6.2832)+6.2832)%6.2832),f(q.polvo)]),antena:e.antena&&[f(((e.antena.az%6.2832)+6.2832)%6.2832),f(e.antena.el),e.antena.enlazada],bolsas:e.columnas?.map(c=>f(c.agua)),puerta:e.puerta};});
let dichoAntes="",q=0,quieta=Date.now(),pa=[0,0],raro=0;
while(Date.now()<fin){if(process.env.REAL&&n&&!await p.locator('.colonia').count()){await p.waitForTimeout(1500);if(!await p.locator('.colonia').count()){console.log(((Date.now()-t0)/1000).toFixed(1),'FUERA DE LA COLONIA:',(await p.locator('body').innerText()).slice(0,300).replace(/\n+/g,' | '));await p.screenshot({path:out+'/fin.jpg',type:'jpeg',quality:70});break;}}
 if(Date.now()>otraVez&&!(await ve()).cambia){await teclas([]);await dedo(0,0);await p.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'x'})));const A=await estado();await p.reload();await p.waitForTimeout(3000);await p.getByRole('button',{name:/continuar/i}).first().click({timeout:15000});await p.waitForFunction(()=>window.colonia?.donde().paso!==null&&window.colonia?.donde().paso!==undefined,null,{timeout:30000});await p.evaluate(()=>{window.hechos=[];});const B=await estado();console.log('  ANTES  ',JSON.stringify(A));console.log('  DESPUES',JSON.stringify(B));await p.screenshot({path:out+'/r'+(n++)+'.jpg',type:'jpeg',quality:70});otraVez=Date.now()+(+(process.env.CADA??12))*1000;desdePaso=Date.now();antes='';}
 const o=await ve();if(o.fin.startsWith("end")){console.log(((Date.now()-t0)/1000).toFixed(1),o.fin);break;}
 const clave=`${o.tramo}/${o.paso}${o.paso==="bolsas"?o.en:""}`;if(clave!==antes&&!o.cambia){antes=clave;desdePaso=Date.now();console.log(((Date.now()-t0)/1000).toFixed(1),clave,JSON.stringify(o.pos),"tecla",o.tecla,"parte",o.parte?.toFixed(2),"hechos",o.hechos);await p.waitForTimeout(250);await p.screenshot({path:`${out}/${String(n++).padStart(2,"0")}-${clave.replace(/\W/g,"_")}.jpg`,quality:70,type:"jpeg"});}
 if(o.banda&&o.banda!==dichoAntes){dichoAntes=o.banda;console.log("      «"+o.banda+"»");}
 if(Date.now()-desdePaso>+(process.env.ATASCO??25)*1000){process.exitCode=1;console.log("ATASCADA en",clave,JSON.stringify(o));await p.screenshot({path:`${out}/atasco.png`});break;}
 if(o.pos&&Math.hypot(o.pos[0]-pa[0],o.pos[1]-pa[1])>.12||o.hace){pa=o.pos??pa;quieta=Date.now();}
 if(process.env.TRAZA&&!(q++%12))console.log("   ",JSON.stringify(o.pos),o.x?.toFixed(2),[...bajas].join(""),o.uso?.que??o.uso??"",o.tecla??"");
 if(o.cambia){await teclas([]);await dedo(0,0);await p.waitForTimeout(80);continue;}
 if(o.hace){ if(o.uso?.que==="girar"){if(Math.abs(o.g)<.12)await E();else{const d=o.g>0?1:-1;await teclas([d>0?"d":"a"]);await dedo(d,0);}}
  else if(o.uso?.que==="antena"&&o.fase==="hace"){const d=Math.abs(o.g)<.012?0:o.g>0?1:-1,v=Math.abs(o.h)<.012?0:o.h>0?-1:1;const l=[];if(d)l.push(d>0?"d":"a");if(v)l.push(v>0?"w":"s");await teclas(l);await dedo(d,v);}
  else if(o.uso?.que==="cuerda")await E(); else {await teclas([]);await dedo(0,0);} }
 else if(o.tecla&&quiere[o.paso]?.includes(o.tecla))await E();
 else if(Date.now()<raro){}
 else if(o.x!==null&&Date.now()-quieta>900){raro=Date.now()+350;quieta=Date.now();await teclas([["s","d"],["s","a"],["s"],["w","d"],["w","a"]][Math.floor(Math.random()*5)]);await dedo(Math.random()-.5,-1);}
 else if(o.x!==null&&Math.abs(o.x-.5)>=.38){const d=o.x>.5?1:-1;await teclas([d>0?"d":"a"]);await dedo(d,0);await p.waitForTimeout(260);await teclas([]);await dedo(0,0);}
 else if(o.x!==null){const d=o.x-.5,l=[];if(Math.abs(d)<.38)l.push("w");if(d>.07)l.push("d");if(d<-.07)l.push("a");await teclas(l);await dedo(Math.max(-1,Math.min(1,d*3)),Math.abs(d)<.38?1:0);}
 else {await teclas([]);await dedo(0,0);}
 await p.waitForTimeout(45);}
console.log("hechos:",await p.evaluate(()=>hechos.join(", ")),"\nerrores:",[...new Set(errs)].slice(0,6));await b.close();
