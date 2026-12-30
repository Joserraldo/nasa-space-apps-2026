import type {Group,PerspectiveCamera} from "three";

// Curvas del pasaje v6 (encimera.py y descarga.py), en metros y con Y hacia arriba.
function ease(frame:number,start:number,end:number){
  const t=Math.min(1,Math.max(0,(frame-start)/(end-start)));
  return t*t*(3-2*t);
}

export function poseDelivery(room:Group,crate:Group,frame:number,camera?:PerspectiveCamera){
  const u=ease(frame,96,256);
  const x=8+1.48*u**3*(10-15*u+6*u*u);
  const z=12.79+3.61*(1-ease(frame,-95,1))-3.8*ease(frame,1,96)-6.11*u;
  const opening=.87*(ease(frame,-34,4)-ease(frame,46,84));
  const back=1.63*ease(frame,320,362);
  const slide=.625*(ease(frame,364,391)-ease(frame,450,479));
  const floor=-.00265*ease(frame,68,90);
  for(const part of room.children){
    if(part.name.startsWith("Huerto_")){
      part.visible=frame<55;
      continue;
    }
    if(part.name.startsWith("Distrito_")){
      part.visible=frame<75;
      continue;
    }
    if(part.name.startsWith("West_"))part.position.x=opening ? -opening : 0;
    else if(part.name.startsWith("East_"))part.position.x=opening;
    else if(part.name.startsWith("Carrito_"))part.position.set(x-8,floor,z+back-12.79);
    else if(part.name.startsWith("Gaveta_"))part.position.z=slide;
    else if(part.name.startsWith("Guia_"))part.position.z=slide/2;
    else continue;
    part.updateMatrix();
  }
  const base=.868+floor;
  const height=base+(1.028-base)*ease(frame,256,272)-.1478*ease(frame,300,318)
    +.124*ease(frame,392,403)-.5942*ease(frame,422,447);
  crate.position.set(x-9.48,height-.88,z-2.12-.76*ease(frame,272,300)
    +.595*ease(frame,403,422)-.625*ease(frame,450,479));
  if(camera){
    const park=ease(frame,256,320);
    camera.position.set(x-.83*park,1.5,z+1.10-.08*park);
    const glance=ease(frame,-66,-31)-ease(frame,-14,21);
    camera.lookAt(x-2.4*glance,1.04+.32*glance,z-.48-.28*park);
    camera.updateMatrixWorld();
  }
}
