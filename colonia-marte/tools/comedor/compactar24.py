"""Reempaquetar las imágenes opacas sin modificar atributos, mapas de hojas ni normales."""
from io import BytesIO
import json
from pathlib import Path
import struct
import sys
from PIL import Image

root = Path(__file__).resolve().parents[2]
revision = next((v for v in (32,31,30,28,26,25) if f'v{v}' in sys.argv),24)
src = root/f'docs/capturas/comedor/laboratorio/prueba{revision}'
out = src if revision>=25 else root/f'public/models/props/v{revision}'
out.mkdir(exist_ok=True)


def empaquetar(nombre,archivo):
    datos = (src/(nombre+'.glb')).read_bytes()
    largo = struct.unpack_from('<I',datos,12)[0]
    modelo = json.loads(datos[20:20+largo])
    binario = datos[28+largo:]
    imagenes = {i['bufferView']:i for i in modelo['images']}
    nuevo = bytearray()
    for i,vista in enumerate(modelo['bufferViews']):
        pos = vista.get('byteOffset',0)
        bloque = binario[pos:pos+vista['byteLength']]
        if i in imagenes:
            info = imagenes[i]
            nombre_img = info.get('name','')
            img = Image.open(BytesIO(bloque))
            if revision==32 and nombre_img=='cosecha':
                fondo=Image.new('RGB',img.size,'#48627a')
                fondo.paste(img,mask=img.getchannel('A'))
                tmp=BytesIO()
                fondo.save(tmp,'PNG')
                bloque=tmp.getvalue()
                img=fondo
            if revision>=25 and 'crayola' in nombre_img:
                img=img.resize((1440,810),Image.Resampling.LANCZOS)
            if (not nombre_img.startswith(('Botánica','Nervaduras')) and
                    img.convert('RGBA').getextrema()[3]==(255,255)):
                jpg = BytesIO()
                quality=88 if revision>=25 and 'crayola' in nombre_img else 93
                img.convert('RGB').save(jpg,'JPEG',quality=quality,subsampling=0,optimize=True)
                if jpg.tell()<len(bloque):
                    bloque = jpg.getvalue()
                    info['mimeType']='image/jpeg'
        vista.update(byteOffset=len(nuevo),byteLength=len(bloque))
        nuevo.extend(bloque)
        nuevo.extend(bytes(-len(nuevo)%4))
    modelo['buffers'][0]['byteLength']=len(nuevo)
    texto = json.dumps(modelo,separators=(',',':')).encode()
    texto += b' '*(-len(texto)%4)
    ruta = out/f'canteen-{archivo}.glb'
    ruta.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(texto)+len(nuevo),len(texto),0x4E4F534A)
                     +texto+struct.pack('<I4s',len(nuevo),b'BIN\0')+nuevo)
    print(ruta.name,ruta.stat().st_size)


empaquetar('lotes','habitat')
if revision>=25:
    sys.exit(0)
empaquetar('cosecha','cosecha')
# Irradiancia lineal con relleno ambiente para que las juntas UV no queden negras.
Image.open(src/'luz.png').convert('RGB').point(lambda v: 55 + .75*v).save(
    src/'luz.jpg',quality=95,subsampling=0,optimize=True)
