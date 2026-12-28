import {BoxGeometry, Mesh, MeshBasicMaterial} from "three";

export const HARVEST_DOCK: [number,number,number]=[9.48,.07,2.12];
export const COUNTER_TOP=.88;

// Las colisiones no dependen del orden de descarga ni del estado de la bandeja.
export function diningBounds(){
  const material=new MeshBasicMaterial();
  const colliders:Mesh[]=[];
  function solid(w:number,h:number,d:number,x:number,y:number,z:number){
    const proxy=new Mesh(new BoxGeometry(w,h,d),material);
    proxy.position.set(x,y,z);
    proxy.updateMatrixWorld();
    colliders.push(proxy);
  }
  solid(16,.45,.44,8,.225,.22);
  solid(.8,.98,.56,9.48,.49,4.51);
  solid(2.48,2.72,.18,8,1.36,9.83);
  for(const side of [-1,1]){
    solid(.32,.46,10,8+side*8,.23,5);
    solid(4.58,.924,.7,8+side*4.3,.462,9.55);
  }
  solid(4.67,1.05,.78,5.65,.525,.88);
  for(const x of [5,7]){
    solid(.68,.15,.62,x,.48,3.2);
    solid(.69,.61,.235,x,.76,3.536);
  }
  solid(3.76,.145,1.28,6,.7475,2.1);
  solid(2.62,COUNTER_TOP,1.7,10.02,.44,1.55);
  solid(2.55,1.94,.98,10.02,1.85,1.26);
  return {colliders,dispose(){
    for(const item of colliders)item.geometry.dispose();
    material.dispose();
  }};
}
