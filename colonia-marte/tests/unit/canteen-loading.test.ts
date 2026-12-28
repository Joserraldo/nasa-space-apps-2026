import {expect,it,vi} from "vitest";
import {Group,Mesh,MeshStandardMaterial,Texture,TextureLoader} from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {mountCanteenBlenderProps,preloadCanteen} from "../../src/scenes/bespoke/canteen/props-loader";

it("shares both downloads with the room and retries only the failed model",async()=>{
  const scene=new Group();
  const material=new MeshStandardMaterial({roughnessMap:new Texture()});
  material.userData.detail="/detail.jpg";
  const preview=material.roughnessMap;
  scene.add(new Mesh(undefined,material));
  const image=new Texture<HTMLImageElement>();
  const detail=vi.spyOn(TextureLoader.prototype,"loadAsync").mockResolvedValue(image);
  const load=vi.spyOn(GLTFLoader.prototype,"loadAsync")
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue({scene} as Awaited<ReturnType<GLTFLoader["loadAsync"]>>);
  try{
    vi.stubGlobal("window",globalThis);
    await expect(preloadCanteen()).rejects.toThrow("offline");
    await Promise.all([preloadCanteen(),preloadCanteen()]);
    expect(detail).not.toHaveBeenCalled();
    const holder=new Group();
    mountCanteenBlenderProps(holder,[{asset:"habitat",position:[0,0,0]}],()=>false);
    await Promise.resolve();
    expect(holder.children).toHaveLength(1);
    expect(material.roughnessMap).toBe(preview);
    await vi.waitFor(()=>expect(material.roughnessMap).toBe(image));
    expect(detail).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledTimes(3);
  }finally{detail.mockRestore();load.mockRestore();vi.unstubAllGlobals();}
});
