import {CanvasTexture,Mesh,MeshBasicMaterial,SRGBColorSpace,type Group,type MeshStandardMaterial} from "three";
import {makeCanvas} from "../materials";
import {captions,type Language,type LabState} from "./lab";
import {readPage,sheet,type Board} from "./crayons";

export interface PantryDisplay {
  energy:number; reserves:number; stored:boolean;
  powerLabel:string; reserveLabel:string; action:string;
}

// Contrato de los módulos del kit de catálogo, no se montan en la sala Blender.
export interface CanteenScreens {
  harvestMat:MeshStandardMaterial;
  holoMenuBoardMat:MeshStandardMaterial;
  holoSystemsGaugeMat:MeshStandardMaterial;
  holoMarsHudMat:MeshStandardMaterial;
}

export function createCanteenScreens(){
  const pages=new Map<Board,HTMLCanvasElement>();
  function reload(board:Board){
    const strokes=readPage(board);
    if(strokes.length)pages.set(board,sheet(strokes));
    else pages.delete(board);
    const art=drawings.get(board==="cycle"?"Arte_Agua":"Arte_Huerto");
    if(art)art.key="";
  }
  const drawings=new Map<string,{ctx:CanvasRenderingContext2D; map:CanvasTexture; material:MeshBasicMaterial; original:MeshStandardMaterial; key:string}>();
  function updateDisplay(group:Group,state:LabState,lang:Language){
    const sign=group.getObjectByName("Arte_Control");
    if(sign)sign.visible=false;
    for(const [name,board,caption] of [
      ["Arte_Agua","cycle",captions[lang].waterSub],
      ["Arte_Huerto","food",captions[lang].foodSub],
    ] as const){
      const node=group.getObjectByName(name);
      if(!(node instanceof Mesh)) continue;
      let art=drawings.get(name);
      const original:MeshStandardMaterial=art?.original??node.material;
      const active=state[board],page=pages.get(board);
      if((!active&&!page) || !original.map?.image){
        node.material=original;
        continue;
      }
      if(!art){
        const [canvas,ctx]=makeCanvas(1440,810);
        const map=new CanvasTexture(canvas);
        // La UV del glTF ya tiene el origen vertical invertido por el exportador.
        map.flipY=false;
        map.colorSpace=SRGBColorSpace;
        map.anisotropy=4;
        const material=new MeshBasicMaterial({map,toneMapped:false});
        // Material propio de la instancia; el del GLB queda intacto en caché.
        art={ctx,map,material,original,key:""};
        drawings.set(name,art);
      }
      node.material=art.material;
      const key=`${lang}:${active}`;
      if(art.key===key)continue;
      art.key=key;
      const {ctx}=art;
      const image=original.map.image as CanvasImageSource;
      if(page){
        ctx.fillStyle="#23394c";
        ctx.fillRect(0,0,1440,810);
        ctx.fillStyle="#fff6de";
        ctx.fillRect(728,185,696,392);
        ctx.drawImage(image,16,185,696,392);
        ctx.drawImage(page,728,185,696,392);
        ctx.fillStyle="#dfb976";
        for(const x of [364,1076])ctx.fillRect(x-72,164,144,42);
      }else ctx.drawImage(image,0,0,1440,810);
      art.map.needsUpdate=true;
      if(!active)continue;
      ctx.fillStyle="rgba(24,44,48,.94)";
      ctx.fillRect(0,732,1440,78);
      ctx.fillStyle="#fff8df";
      ctx.font="bold 34px sans-serif";
      ctx.textAlign="center";
      ctx.fillText(caption,720,783,1370);
    }
  }
  return {reload,updateDisplay,dispose(){
    pages.clear();
    for(const {map,material} of drawings.values()){map.dispose();material.dispose();}
    drawings.clear();
  }};
}
