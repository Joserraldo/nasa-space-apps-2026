import {Group,Mesh,MeshStandardMaterial,PerspectiveCamera,Texture} from "three";
import {createCanteenScreens} from "../../src/scenes/bespoke/canteen/screens";
import {expect,it} from "vitest";
import {createLab, stations, type Station} from "../../src/scenes/bespoke/canteen/lab";
import en from "../../src/scenes/bespoke/canteen/i18n/en.json";
import es from "../../src/scenes/bespoke/canteen/i18n/es.json";
import {contactMap} from "../../src/scenes/bespoke/canteen/contact";

it.each(["Arte_Agua","Arte_Huerto"])("keeps the original drawing on %s while exploring",name=>{
  const room=new Group(),lab=createLab("es"),screens=createCanteenScreens();
  const drawing=new Texture(),panel=new Mesh(undefined,new MeshStandardMaterial({map:drawing}));
  panel.name=name;
  room.add(panel);
  for(const lang of ["es","en"] as const){
    lab.reset(lang);
    screens.updateDisplay(room,lab.state,lang);
    expect(panel.material.map).toBe(drawing);
    lab.use(name==="Arte_Agua"?"cycle":"food",false);
    screens.updateDisplay(room,lab.state,lang);
    expect(panel.material.map).toBe(drawing);
  }
  screens.dispose();
});

it("keeps the discarded crop sign out of the room after harvest",()=>{
  const room=new Group(),lab=createLab("es"),screens=createCanteenScreens();
  const sign=new Mesh();
  sign.name="Arte_Control";
  room.add(sign);
  for(const lang of ["es","en"] as const){
    lab.reset(lang);
    lab.use("ripe",false);
    lab.use("store",false);
    screens.updateDisplay(room,lab.state,lang);
    expect(sign.visible).toBe(false);
  }
  screens.dispose();
});

function aim(id:Station, distance=1.5) {
  const [x,y,z]=stations[id];
  const camera=new PerspectiveCamera(59,16/9,.05,60);
  camera.position.set(x,1.5,z+(z<5?distance:-distance));
  camera.lookAt(x,y,z);
  camera.updateMatrixWorld();
  return camera;
}

it("only offers the closest visible action under the gaze and never from behind the counter",()=>{
  const lab=createLab("es");
  for(const id of ["roots","ripe","water","pick","store","cycle","food"] as const) {
    const camera=aim(id);
    expect(lab.focus(camera)?.id).toBe(id);
    camera.rotateY(Math.PI);
    camera.updateMatrixWorld();
    expect(lab.focus(camera)).toBeNull();
    expect(lab.focus(aim(id,3))).toBeNull();
    expect(lab.focus(aim(id,-.5))).toBeNull();
  }
});

it("keeps the campaign crate in reach, but leaves confirmation to C3",()=>{
  const lab=createLab("es");
  const camera=aim("store",2.08);
  expect(lab.focus(camera)?.id).toBe("store");
  expect(lab.use("store",true)).toBe(false);
  expect(lab.state.stored).toBe(false);
  lab.sync(true);
  expect(lab.state.stored).toBe(true);
  lab.reset("en");
  expect(lab.state.stored).toBe(false);
  expect(lab.focus(camera)?.label).toBe(en.store);
});

it("changes the world, supports repeating demonstrations and resets for another visit",()=>{
  const lab=createLab("es");
  for(const id of ["roots","ripe","water","pick","cycle","food"] as const){
    expect(lab.use(id,false)).toBe(true);
    expect(lab.state[id]).toBe(true);
    expect(lab.focus(aim(id))?.label).not.toBe(es[id]);
    lab.use(id,false);
    expect(lab.state[id]).toBe(false);
  }
  lab.use("pick",false);
  lab.use("store",false);
  expect(lab.state.stored).toBe(true);
  lab.use("store",false);
  expect(lab.state.stored).toBe(false);
  expect(lab.state.pick).toBe(false);
  expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
});

it("keeps all four tomatoes grounded even without shadow maps",()=>{
  const map=contactMap();
  const {data,width,height}=map.image;
  if(!data)throw Error("Missing baked contact data");
  const sample=(x:number,z:number)=>data[4*(Math.floor((z-1.9)/.44*height)*width+Math.floor((x-10.27)/.7*width))];
  for(const [x,z] of [[10.495,2.189],[10.70,2.173],[10.594,2.027],[10.808,2.04]]){
    expect(sample(x,z)).toBeLessThan(sample(x+.04,z));
    expect(sample(x+.04,z)).toBeLessThan(sample(10.34,2.08));
  }
  map.dispose();
});

it("teaches the water cycle while pouring, keeps the diagram clear and preserves it across language changes",()=>{
  const lab=createLab("en");
  lab.use("water",false);
  lab.reset("es",true);
  expect(lab.state.cycle).toBe(true);
  expect(lab.focus(aim("cycle"))?.label).toBe(es.cycleOn);
  expect(lab.focus(aim("cycle"))!.y).toBeLessThan(.25);
  lab.use("roots",false);
  expect(lab.state.cycle).toBe(false);
});
