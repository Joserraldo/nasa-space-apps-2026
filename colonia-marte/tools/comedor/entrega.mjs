// Desde colonia-marte: node tools/comedor/entrega.mjs
import {createHash} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {NodeIO} from "@gltf-transform/core";
import {ALL_EXTENSIONS,EXTMeshoptCompression} from "@gltf-transform/extensions";
import {reorder} from "@gltf-transform/functions";
import {MeshoptEncoder,MeshoptDecoder} from "meshoptimizer";
import sharp from "sharp";
import assert from "node:assert/strict";

await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.encoder":MeshoptEncoder,"meshopt.decoder":MeshoptDecoder,
});
const revision=process.argv[2]??"v30";
assert.ok(["v26","v28","v30","v31","v32"].includes(revision));
const doc=await io.read(`docs/capturas/comedor/laboratorio/prueba${revision.slice(1)}/canteen-habitat.glb`);
const root=doc.getRoot();
const url=`/models/props/${revision}`;
await mkdir(`public${url}`,{recursive:true});
let secondary=0;
for(const material of root.listMaterials()){
  const surface=material.getMetallicRoughnessTexture();
  if(!surface)continue;
  const source=surface.getImage();
  assert.equal(surface.getMimeType(),"image/jpeg");
  const hash=createHash("sha256").update(source).digest("hex").slice(0,16);
  const detail=`${url}/${hash}.jpg`;
  await writeFile(`public${detail}`,source);
  secondary+=source.length;
  material.setExtras({...material.getExtras(),detail});
  surface.setImage(await sharp(source).resize({width:128,withoutEnlargement:true}).jpeg({quality:82}).toBuffer());
}
for(const texture of root.listTextures()){
  const name=texture.getName();
  if(texture.getMimeType()!=="image/jpeg" || /Roughness|Botánica|despensa/.test(name))continue;
  const art=name.includes("crayola");
  const source=texture.getImage();
  const width=name.endsWith("Harvest")?1152:art?1440:512;
  const compressed=await sharp(source).resize({width,withoutEnlargement:true})
    .jpeg({quality:art?84:80,mozjpeg:true}).toBuffer();
  if(compressed.length<source.length)texture.setImage(compressed);
}
// Sin cuantizar: las sombras de contacto usan coordenadas locales en metros.
await doc.transform(reorder({encoder:MeshoptEncoder,target:"size"}));
doc.createExtension(EXTMeshoptCompression).setRequired(true);
const glb=await io.writeBinary(doc);
const decoded=(await io.readBinary(glb)).getRoot();
assert.deepEqual(decoded.listNodes().map(n=>n.getName()),root.listNodes().map(n=>n.getName()));
for(const [i,mesh] of root.listMeshes().entries()){
  for(const [j,p] of mesh.listPrimitives().entries()){
    const copy=decoded.listMeshes()[i].listPrimitives()[j];
    // Meshopt puede rotar el primer vértice, pero nunca invertir la cara.
    const a=p.getIndices().getArray(),b=copy.getIndices().getArray();
    assert.equal(a.length,b.length);
    for(let k=0;k<a.length;k+=3){
      assert.ok([0,1,2].some(r=>a[k]===b[k+r] && a[k+1]===b[k+(r+1)%3] && a[k+2]===b[k+(r+2)%3]));
    }
    for(const key of p.listSemantics()){
      assert.deepEqual(copy.getAttribute(key).getArray(),p.getAttribute(key).getArray());
    }
  }
}
// Separar solo el búfer físico; el segundo es la reserva virtual del decodificador.
const end=20+new DataView(glb.buffer,glb.byteOffset).getUint32(12,true);
const model=JSON.parse(new TextDecoder().decode(glb.subarray(20,end)));
const data=glb.subarray(end+8);
assert.equal(model.buffers.length,2);
assert.ok(model.buffers[1].extensions.EXT_meshopt_compression.fallback);
const parts=[[]];
let size=0;
for(const view of model.bufferViews){
  const range=view.extensions?.EXT_meshopt_compression??view;
  assert.equal(range.buffer,0);
  const start=range.byteOffset??0;
  const chunk=data.slice(start,start+range.byteLength);
  assert.equal(chunk.length,range.byteLength);
  if(size+chunk.length>2*1024*1024){
    parts.push([]);
    size=0;
  }
  const pad=Buffer.alloc((4-chunk.length%4)%4);
  parts.at(-1).push(chunk,pad);
  range.buffer=parts.length===1?0:parts.length;
  range.byteOffset=size;
  size+=chunk.length+pad.length;
}
for(const [i,part] of parts.entries()){
  const bytes=Buffer.concat(part);
  const uri=`canteen-${createHash("sha256").update(bytes).digest("hex").slice(0,16)}.bin`;
  model.buffers[i===0?0:i+1]={uri,byteLength:bytes.length};
  await writeFile(`public${url}/${uri}`,bytes);
}
const manifest=`public${url}/canteen-habitat.gltf`;
await writeFile(manifest,JSON.stringify(model));
const restored=(await io.read(manifest)).getRoot();
assert.deepEqual(restored.listAccessors().map(a=>a.getArray()),decoded.listAccessors().map(a=>a.getArray()));
const images=root=>root.listTextures().map(t=>Buffer.from(t.getImage()));
assert.deepEqual(images(restored),images(decoded));
console.log({initial:glb.length,secondary,meshes:decoded.listMeshes().length,
  details:decoded.listMaterials().filter(m=>m.getExtras().detail).length});
