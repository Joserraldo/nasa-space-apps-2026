import {DirectionalLight,Fog,Group,HemisphereLight,InstancedMesh,PointLight,SpotLight,type PerspectiveCamera} from "three";
import type {createRendering} from "../../core/rendering";
import {diningBounds,COUNTER_TOP,HARVEST_DOCK} from "./canteen/dining";
import {createLab,type Language,type Station} from "./canteen/lab";
import type {Board} from "./canteen/crayons";
import {attachContacts} from "./canteen/contact";
import {poseDelivery} from "./canteen/delivery";
import {mountCanteenBlenderProps} from "./canteen/props-loader";
import {createCanteenScreens,type PantryDisplay} from "./canteen/screens";
import {applyBespokeRoomCalibration} from "./hull-kit";

export {HARVEST_DOCK};

export function applyBespokeCanteenCalibration(rendering:ReturnType<typeof createRendering>){
  applyBespokeRoomCalibration(rendering,"#ffe1bb");
  rendering.scene.fog=new Fog("#ffe1bb",10,54);
}

function lighting(group:Group){
  const sun=new SpotLight("#ffdaa4",41,15,1.3,.75,1.6);
  sun.position.set(6.9,2.94,.48);
  sun.target.position.set(6,.25,3.4);
  const lamp=new PointLight("#ffcf8d",4.6,4);
  lamp.position.set(6,2.44,2.1);
  const garden=new PointLight("#bcffe2",2.1,2.9);
  garden.position.set(10,2.08,2.12);
  const daylight=new DirectionalLight("#ffdfba",2.25);
  daylight.target.position.set(4,0,-6);
  daylight.position.set(-10,17,-15);
  Object.assign(daylight.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.5,far:58});
  daylight.shadow.camera.updateProjectionMatrix();
  daylight.shadow.normalBias=.034;
  daylight.shadow.bias=-.00035;
  const dawn=new PointLight("#ffad67",12,6);
  dawn.position.set(6.96,2.14,13.22);
  group.add(dawn,sun,sun.target,lamp,garden,daylight,daylight.target,new HemisphereLight("#ffe6cd","#9380ac",1.04));
  for(const x of [3.7,12.3]){
    const counter=new PointLight("#fff3da",3,3.8);
    counter.position.set(x,2.55,8.65);
    group.add(counter);
  }
  return {sun,daylight};
}

export function buildBespokeCanteenRoom(){
  const bounds=diningBounds(),screens=createCanteenScreens(),lab=createLab("en");
  const group=new Group(),harvest=new Group(),habitat=new Group();
  const {sun,daylight}=lighting(group);
  group.add(habitat,harvest);
  let disposed=false,reduced=false,ready=false,fill=0;
  let refreshShadows: (()=>void)|undefined;
  let disposeContacts:(()=>void)|undefined;
  const [x,,z]=HARVEST_DOCK;
  const state=lab.state;
  let frame=362;
  function delivery(next:number,camera?:PerspectiveCamera){
    frame=next;
    poseDelivery(habitat,harvest,frame,camera);
  }

  function pour(){
    const stream=habitat.getObjectByName("Chorro_Azul");
    const water=habitat.getObjectByName("Agua_Azul");
    if(stream) stream.visible=state.water && fill<1;
    if(water){
      water.visible=state.water;
      water.position.y=-.135*(1-fill);
      water.updateMatrix();
    }
  }
  function sync(){
    delivery(frame);
    for(const node of habitat.children){
      if(node.name.startsWith("Maduro_")) node.visible=state.ripe;
      if(node.name.startsWith("Puerta_")) node.position.y=state.roots?-.36:0;
      if(node.name.startsWith("Hojas_")){
        node.position.set(state.pick ? .457 : 0,state.pick ? -.071 : 0,0);
      }
      node.updateMatrix();
    }
    pour();
    screens.updateDisplay(habitat,state,lab.language);
    refreshShadows?.();
  }
  mountCanteenBlenderProps(harvest,[{asset:"harvest-crate",position:[x,COUNTER_TOP,z]}],()=>disposed,sync);
  mountCanteenBlenderProps(habitat,[{asset:"habitat",position:[0,0,0]}],()=>disposed,()=>{
    disposeContacts=attachContacts(habitat);
    ready=true;
    sync();
  });
  return {
    group,colliders:bounds.colliders,delivery,
    calibrate(rendering:ReturnType<typeof createRendering>){
      applyBespokeCanteenCalibration(rendering);
      daylight.castShadow=rendering.quality.interiorShadowSize>0;
      const size=Math.min(2048,rendering.quality.interiorShadowSize);
      if(size) daylight.shadow.mapSize.set(size,size);
      refreshShadows=()=>{rendering.renderer.shadowMap.needsUpdate=true;};
    },
    update(dt:number){
      if(state.stored && frame<480){
        delivery(reduced?480:Math.min(480,frame+dt*62));
        if(frame===480)refreshShadows?.();
      }
      if(!state.water || fill>=1)return;
      fill=Math.min(1,fill+dt*1.4);
      pour();
    },
    reset(lang:Language,reduce=false,resume=false){
      screens.reload("food");
      screens.reload("cycle");
      lab.reset(lang,resume);
      if(!resume)frame=362;
      reduced=reduce;
      if(!resume)fill=0;
      sync();
    },
    focus(camera:PerspectiveCamera){return ready?lab.focus(camera):null;},
    get language(){return lab.language;},
    hang(board:Board){screens.reload(board);sync();},
    use(id:Station,campaign:boolean){
      if(!lab.use(id,campaign))return false;
      if(id==="store"&&!state.stored)frame=362;
      if(id==="water")fill=reduced?1:0;
      sync();
      return true;
    },
    setPantry(display:PantryDisplay,reduce:boolean){
      reduced=reduce;
      if(!display.stored && state.stored)frame=362;
      if(display.stored && reduced)frame=480;
      lab.sync(display.stored);
      sync();
    },
    dispose(){
      disposed=true;
      disposeContacts?.();
      daylight.shadow.dispose();
      sun.shadow.dispose();
      group.traverse(node=>{if(node instanceof InstancedMesh)node.dispose();});
      bounds.dispose();
      screens.dispose();
    },
  };
}
