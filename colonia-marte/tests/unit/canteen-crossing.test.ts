import {Group,PerspectiveCamera} from "three";
import {expect,it} from "vitest";
import {poseDelivery} from "../../src/scenes/bespoke/canteen/delivery";

it("starts inside the greenhouse and keeps both leaves clear of the trolley and camera",()=>{
  const room=new Group(),crate=new Group(),camera=new PerspectiveCamera();
  const left=new Group(),right=new Group();
  left.name="West_C03";right.name="East_C03";
  room.add(left,right);
  poseDelivery(room,crate,-95,camera);
  expect(camera.position.z).toBeCloseTo(17.5);
  expect(left.position.x).toBe(0);
  for(let frame=1;frame<=48;frame++){
    poseDelivery(room,crate,frame,camera);
    expect(left.position.x).toBeLessThan(-.8);
    expect(right.position.x).toBeGreaterThan(.8);
  }
  poseDelivery(room,crate,96,camera);
  expect(right.position.x).toBe(0);
  expect(camera.position.z).toBeCloseTo(10.09);
});
