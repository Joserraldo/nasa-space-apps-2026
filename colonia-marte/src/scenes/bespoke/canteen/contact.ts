import {DataTexture,Float32BufferAttribute,LinearFilter,Mesh,MeshStandardMaterial,type Group} from "three";

// Proyección de los cuatro apoyos medidos en botanica.py sobre la propia
// superficie de la fuente. No hay planos transparentes ni sombras flotantes.
const contacts=[
  [10.495,2.189,.091],[10.7,2.173,.074],[10.594,2.027,.066],[10.808,2.04,.059],
];

export function contactMap(){
  const width=192,height=128,pixels=new Uint8Array(width*height*4);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=10.27+.7*(i+.5)/width,z=1.9+.44*(j+.5)/height;
    let light=1;
    for(const [cx,cz,r] of contacts){
      const d=((x-cx)**2+(z-cz)**2)/(r*r);
      light*=1-.87*Math.exp(-1.38*d);
    }
    const p=4*(j*width+i);
    pixels.fill(Math.round(light*255),p,p+3);
    pixels[p+3]=255;
  }
  const texture=new DataTexture(pixels,width,height);
  texture.channel=1;
  texture.minFilter=texture.magFilter=LinearFilter;
  texture.needsUpdate=true;
  return texture;
}

export function attachContacts(group:Group){
  const plate=group.getObjectByName("Bandeja_Ceramica");
  if(!(plate instanceof Mesh) || !(plate.material instanceof MeshStandardMaterial))return;
  const geo=plate.geometry.clone(),material=plate.material.clone(),map=contactMap();
  const pos=geo.getAttribute("position");
  const uv=new Float32Array(pos.count*2);
  for(let i=0;i<pos.count;i++){
    uv[i*2]=(pos.getX(i)-10.27)/.7;
    uv[i*2+1]=(pos.getZ(i)-1.9)/.44;
  }
  geo.setAttribute("uv1",new Float32BufferAttribute(uv,2));
  material.aoMap=map;
  plate.geometry=geo;
  plate.material=material;
  return ()=>{geo.dispose();material.dispose();map.dispose();};
}
