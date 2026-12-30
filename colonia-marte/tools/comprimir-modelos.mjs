/**
 * Comprime modelos .glb sin pérdida (EXT_meshopt_compression, sin cuantizar): al abrirlos quedan los mismos números,
 * así que la imagen no cambia. El servidor entrega los .glb sin comprimir, así que esto es lo que baja el niño.
 *
 *   node tools/comprimir-modelos.mjs public/models/a.glb [b.glb ...]
 *
 * Quien cargue el modelo necesita `setMeshoptDecoder(MeshoptDecoder)`.
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { statSync } from "node:fs";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });

for (const ruta of process.argv.slice(2)) {
  const antes = statSync(ruta).size, doc = await io.read(ruta);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(ruta, doc);
  console.log(`${ruta}: ${(antes / 1e6).toFixed(2)} MB -> ${(statSync(ruta).size / 1e6).toFixed(2)} MB`);
}
