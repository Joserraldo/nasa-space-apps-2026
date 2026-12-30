import { Group, MeshStandardMaterial, Vector3 } from "three";
import { afterAll, expect, it, vi } from "vitest";
import canteen from "../../data/layouts/rooms/canteen.json";
import { parseRoomLayout } from "../../src/catalog/layout";
import { createProductionRegistry } from "../../src/kit/pieces";
import { prepararPaseo } from "../../src/game/paseo";
import { COUNTER_TOP } from "../../src/scenes/bespoke/canteen/dining";
import { buildBespokeCanteenRoom, HARVEST_DOCK } from "../../src/scenes/bespoke/canteen-hall";
import { mountCanteenBlenderProps } from "../../src/scenes/bespoke/canteen/props-loader";

// Only substitute browser drawing and asset I/O. Keep the hull, batching and proxies real.
vi.mock("../../src/scenes/bespoke/materials", () => ({
  makeCanvas: () => [{}, {fillRect(){},save(){},translate(){},scale(){},restore(){},
    createRadialGradient: () => ({addColorStop(){}})}],
}));
vi.mock("../../src/scenes/bespoke/canteen/screens", () => ({
  createCanteenScreens: () => {
    const m = new MeshStandardMaterial();
    return {marsVistaMat:m, holoMenuBoardMat:m, harvestMat:m, holoSystemsGaugeMat:m,
      reload:vi.fn(), updateDisplay:vi.fn(), dispose:()=>m.dispose()};
  },
}));
vi.mock("../../src/scenes/bespoke/canteen/props-loader", () => ({mountCanteenBlenderProps:vi.fn()}));

const layout = parseRoomLayout(canteen, createProductionRegistry());
const room = buildBespokeCanteenRoom();
const [holder, [spec]] = vi.mocked(mountCanteenBlenderProps).mock.calls[0];
const mount = vi.mocked(mountCanteenBlenderProps).mock.calls[1];
afterAll(() => room.dispose());
const walk = prepararPaseo(layout, {...layout.pieces[0], position: HARVEST_DOCK}, room.colliders);

it("mounts the full habitat independently of the stored crate at world origin", () => {
  expect(mount?.[1]).toEqual([{asset:"habitat",position:[0,0,0]}]);
  expect(mount[0]).not.toBe(holder);
  expect(room.group.children).toContain(mount[0]);
});

it("leaves an aisle from the exit to a visible harvest and blocks furniture", () => {
  for (let z = 9.4; z >= .8; z -= .05) expect(walk.libre(8.3, z)).toBe(true);
  for (const [x,z] of [[3.7,9.4],[6,2.1],[6,.95],[7,3.2],[10,1.7],[9.48,2.39]]) expect(walk.libre(x,z)).toBe(false);
  const spawn = new Vector3().lerpVectors(walk.centro, walk.entrada, 2.08 /
    Math.hypot(walk.entrada.x-walk.centro.x,walk.entrada.z-walk.centro.z));
  spawn.y = 1.5;
  expect(walk.libre(spawn.x,spawn.z)).toBe(true);
  for (let i=0;i<=100;i++) {
    const point = new Vector3(8.3,1.5,9.4).lerp(spawn,i/100);
    expect(walk.libre(point.x,point.z)).toBe(true);
  }
  expect(walk.visibleDesde(spawn)).toBe(true);
});

it.each([false,true])("keeps the same crate inside the closed drawer even after late loading (reduced=%s)", reduced => {
  expect(spec.position[1]).toBe(COUNTER_TOP);
  const state = {energy:80,reserves:70,powerLabel:"Power",reserveLabel:"Food",action:"Store"};
  room.setPantry({...state,stored:true}, reduced);
  const crate = new Group();
  holder.add(crate);
  for (const dt of [0,.016,.25,1,1]) {
    room.update(dt);
    expect(holder.visible).toBe(true);
    if(reduced)expect(holder.position.y+COUNTER_TOP).toBeCloseTo(.41);
    expect(walk.libre(9.48,2.39)).toBe(false);
  }
  expect(holder.position.y+COUNTER_TOP).toBeCloseTo(.41);
  expect(holder.position.z+HARVEST_DOCK[2]).toBeCloseTo(2.09);
  room.setPantry({...state,stored:false}, reduced);
  expect(holder.position.y+COUNTER_TOP).toBeCloseTo(.8802,4);
  holder.remove(crate);
});

// El apoyo de las mallas se comprueba en los GLB reimportados (test_laboratorio.py).
it("shows no old fruit or labels and applies state even when GLB loading finishes late",()=>{
  expect(room.group.getObjectByName("loading_galley")).toBeUndefined();
  expect(room.group.getObjectByName("tomato")).toBeUndefined();
  room.use("ripe",false);
  const marker=new Group();
  marker.name="Maduro_Cobre";
  mount[0].add(marker);
  mount[3]?.();
  expect(marker.visible).toBe(true);
  room.use("ripe",false);
  expect(marker.visible).toBe(false);
});

it("moves leaves onto the tray, fills the cup and restores all objects",()=>{
  const leaves=new Group(),water=new Group(),window=new Group();
  leaves.name="Hojas_Lima";water.name="Agua_Azul";window.name="Puerta_Titanio";
  mount[0].add(leaves,water,window);
  mount[3]?.();
  room.use("pick",false);room.use("water",false);room.use("roots",false);
  room.update(1);
  expect(leaves.position.x).toBeCloseTo(.457);
  expect(water.visible).toBe(true);
  expect(window.position.y).toBeLessThan(-.32);
  room.reset("en");
  expect(leaves.position.x).toBe(0);
  expect(water.visible).toBe(false);
  expect(window.position.y).toBe(0);
});
