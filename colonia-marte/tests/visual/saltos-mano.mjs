// Cuánto se mueve la palma de un cuadro a otro (1/60 s), vista desde el cuerpo de la niña. Ninguno debe pasar de 8 cm.
// Con `npm run dev` andando, desde colonia-marte/: node tests/visual/saltos-mano.mjs <puerto> <entrada|afuera|casa|refugio|vital> <uso,uso>
// Usos: entrada cepillo,aspiradora,casco,valvula,adentro · afuera desplegar,girar,barrer,cuerda,rumbo (la cuerda cambiando de rumbo casi detenida),antena · casa cortina0,tapa,luz,lectura,rejilla · refugio 0 a 9,banco,linterna,cajon,retrete,comida,juego · vital tubo,llave
import { createRequire } from "node:module"; const { chromium } = createRequire(process.cwd()+"/x.js")("@playwright/test"); const [port,mundo,usos]=process.argv.slice(2);
const b=await chromium.launch({args:["--use-angle=d3d11","--enable-gpu","--ignore-gpu-blocklist"]});const p=await(await b.newContext({viewport:{width:320,height:180}})).newPage(),er=[];p.on("pageerror",e=>er.push(e.message));await p.goto(`http://127.0.0.1:${port}/spikes/mundos/index.html?mundo=${mundo}&paso`);await p.waitForFunction(m=>window[m],mundo,{timeout:60000});
console.log(await p.evaluate(([mundo,usos])=>{const e=window[mundo],B=e.banco,q=B.quien,V=q.pos.constructor,H=1/60,o=[];let s=777;const al=()=>(s=s*48271%2147483647)/2147483647;
 for(const pedido of usos){const rumbo=pedido==="rumbo",uso=rumbo?"cuerda":pedido;const otra=mundo==="refugio"&&isNaN(+uso),A=otra?B.usos:B.acciones;let n8=0,peor=0,cu=0,cuadros=0,donde={},T=0,mal=0;const veces=rumbo?6:otra&&uso==="linterna"?4:uso==="barrer"||uso==="aspiradora"?2:3;
  for(let v=0;v<veces;v++){let manda=()=>[0,0];
   if(mundo==="entrada"){const E=B.esclusa;for(const c of["afuera","adentro"]){const h=E.puertas[c];h.abre=h.meta=0;h.vel=0;h.seguros=1;h.giro=0;}E.presion=E.aguja=65;E.valvula=0;if(uso==="cepillo"||uso==="aspiradora")0;e.poner(-.2+al()*.4,.2+al()*.5,al()*6.28);}
   else if(mundo==="afuera"){const P=B.paneles,i=1,pa=P[i];if(uso==="girar"||uso==="barrer")pa.abre=1;else if(uso==="desplegar")pa.abre=0;if(uso==="barrer"){pa.capa.d.fill(.7);pa.pintar?.(true);}
     if(uso==="antena"){const a=B.antena;e.poner(a.raiz.position.x-Math.sin(a.az)*1.6,a.raiz.position.z-Math.cos(a.az)*1.6,a.az+3);manda=t=>[t%3<2?1:0,t%4<1?1:0];}else if(rumbo){const pu=[[-4.55,-1.6],[-4.7,-2.9],[-5.2,-1.3],[-4.6,0],[-5.4,1],[-5.7,2.5]][v];e.poner(pu[0],pu[1],al()*6.28);}else if(uso==="cuerda")e.poner(-4.55,-1.6,1.5+al());else e.poner(pa.mando.x+Math.sin(pa.ry)*.8+al()*.3,pa.mando.z+Math.cos(pa.ry)*.8,pa.ry+al()*2);
     if(uso==="girar")manda=t=>[t%2<1.4?(t%6<3?1:-1):0,0];
     if(rumbo)manda=t=>[Math.sin(t*60*.01)*.7,.2];else if(uso==="cuerda")manda=()=>{const pu=[[-4.3,-3.5],[-5,-2],[-4.9,-.85],[-4.85,.55],[-5.45,1.6],[-6.35,2.85]],c=B.camara.matrixWorld.elements,l=Math.hypot(c[0],c[2]),rx=c[0]/l,rz=c[2]/l,S=A.oficios.cuerda.s;let ac=0,j=0;for(;j<4;j++){const L=Math.hypot(pu[j+1][0]-pu[j][0],pu[j+1][1]-pu[j][1]);if(ac+L>S)break;ac+=L;}const L=Math.hypot(pu[j+1][0]-pu[j][0],pu[j+1][1]-pu[j][1]),wx=(pu[j+1][0]-pu[j][0])/L,wz=(pu[j+1][1]-pu[j][1])/L;return[wx*rx+wz*rz,wx*rz-wz*rx];};}
   else if(mundo==="casa"){const m=uso.startsWith("cortina")?B.ajustes.cortinas[+uso.slice(7)]:B.ajustes[uso];m.v=m.meta=v%2;e.poner(0,-.3+al()*.6,al()*6.28);}
   else if(otra){if(uso==="comida"||uso==="juego")A.cajon=1;const a=al()*6.28,r=.9+al()*.7;e.poner(r*Math.sin(a),r*Math.cos(a),al()*6.28);}
   else if(mundo==="refugio"){const c=B.estado.columnas[+uso];Object.assign(c,{baja:0,enganchada:false,llave:0,agua:0});const a=al()*6.28;e.poner(1.2*Math.sin(a),1.2*Math.cos(a),al()*6.28);}
   else if(mundo==="vital"){const n=v%2;Object.assign(B.estado,uso==="tubo"?{toma:n,giro:n,llave:0,agua:0}:{toma:1,giro:1,llave:n,agua:n});e.poner(-.6+al()*1.2,-1.8+al()*3.6,al()*6.28);}
   for(let k=0;k<20;k++)e.paso(H);const an={D:q.palma("D",new V),I:q.palma("I",new V)};
   if(mundo==="entrada"){A.uso=uso;A.fase="va";A.t=A.llega=A.n=A.espera=0;A.asas=null;A.suelta=A.esta=false;}else if(mundo==="afuera")A.usar({que:uso,i:uso==="antena"||uso==="cuerda"?0:1});else A.empezar(mundo==="refugio"&&!otra?+uso:uso);
   if(otra && A.uso!==uso)throw Error("No empezó "+uso);
   let t=0,fin=0;const tope=uso==="barrer"||uso==="aspiradora"?50:uso==="girar"||uso==="antena"||uso==="cuerda"?16:30;
   while(t<tope+4&&fin<50){const[x,y]=A.uso!==null&&A.fase!=="va"?manda(t):[0,0];e.caminar(x,y);if(otra&&A.fase==="sentada"&&A.t>=1)A.usar();if(t>=tope&&A.uso!==null&&!fin){A.usar();}if(t>=tope-H&&t<tope)A.usar();e.paso(H);t+=H;if(A.uso===null)fin++;
    for(const l of["D","I"]){const w=q.palma(l,new V),d=w.distanceTo(an[l])*100;an[l]=w;if(d>peor){peor=d;donde.p=`${l} ${A.fase||"libre"} a ${t.toFixed(1)} s`;}if(d>8)n8++;}cuadros++;}
   if(A.uso!==null){mal++;A.fin?.();}T+=t;}
  o.push(`${mundo}/${pedido}`.padEnd(20)+` saltos >8 cm: ${n8} en ${cuadros} cuadros; el peor ${peor.toFixed(1)} cm (${donde.p}); ${(T/veces).toFixed(1)} s por uso${mal?"; NO ACABA "+mal:""}`);}
 return o.join("\n");},[mundo,usos.split(",")]),er.slice(0,3));await b.close();
