"""Empaqueta un GLB autónomo en bloques sin recomprimir geometría ni imágenes."""
import json
import struct
import sys
from hashlib import sha256
from pathlib import Path


def dividir(origen, destino, limite=2 * 1024 * 1024):
    datos = origen.read_bytes()
    firma, version, tam, largo, tipo = struct.unpack_from("<4sIII4s", datos)
    if (firma, version, tam, tipo) != (b"glTF", 2, len(datos), b"JSON"):
        raise ValueError("Se requiere GLB 2.0")
    modelo = json.loads(datos[20:20+largo])
    size, tipo = struct.unpack_from("<I4s", datos, 20+largo)
    fuente = datos[28+largo:]
    if tipo != b"BIN\0" or size != len(fuente) or len(modelo["buffers"]) != 1:
        raise ValueError("Se requiere un único bloque binario")
    destino.mkdir(parents=True, exist_ok=True)
    bloques = [bytearray()]
    for vista in modelo["bufferViews"]:
        inicio = vista.get("byteOffset", 0)
        largo = vista["byteLength"]
        if vista["buffer"] != 0 or inicio+largo > size or "extensions" in vista:
            raise ValueError("Vista no compatible")
        if bloques[-1] and len(bloques[-1])+largo > limite:
            bloques.append(bytearray())
        bloque = bloques[-1]
        vista.update(buffer=len(bloques)-1, byteOffset=len(bloque))
        bloque.extend(fuente[inicio:inicio+largo])
        bloque.extend(bytes(-len(bloque) % 4))
    modelo["buffers"] = []
    for bloque in bloques:
        nombre = f"{origen.stem}-{sha256(bloque).hexdigest()[:16]}.bin"
        (destino/nombre).write_bytes(bloque)
        modelo["buffers"].append(dict(uri=nombre, byteLength=len(bloque)))
    ruta = destino/(origen.stem+".gltf")
    ruta.write_text(json.dumps(modelo, separators=(",", ":")), encoding="utf-8")
    print(ruta, [len(b) for b in bloques])


if __name__ == "__main__":
    dividir(Path(sys.argv[1]), Path(sys.argv[2]))
