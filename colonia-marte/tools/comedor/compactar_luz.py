"""Convertir el atlas lineal a EXR de media precisión y comprobar la lectura."""
from array import array
from pathlib import Path
import bpy

base = Path(bpy.data.filepath)
destino = base.with_name('Jezero-Comedor-cultivo-v16.blend')
ruta = base.parent/'luz-fija-v16.exr'
assert base.stem.endswith('-v15') and not destino.exists() and not ruta.exists()
nombre = 'Jezero_Luz'
original = bpy.data.images[nombre]
tam = original.packed_file.size
ref = array('f',[0])*len(original.pixels)
original.pixels.foreach_get(ref)
config = bpy.data.scenes.new('EXR lineal')
ajustes = config.render.image_settings
ajustes.file_format = 'OPEN_EXR'
ajustes.color_mode = 'RGB'
ajustes.color_depth = '16'
ajustes.exr_codec = 'ZIP'
original.save_render(str(ruta),scene=config)
bpy.data.scenes.remove(config)
imagen = bpy.data.images.load(str(ruta))
imagen.colorspace_settings.name = 'Non-Color'
imagen.pack()
imagen.use_fake_user = True
assert imagen.packed_file.size < tam/2
assert original.users == 1 and original.use_fake_user
bpy.data.images.remove(original)
imagen.name = nombre
bpy.ops.wm.save_as_mainfile(filepath=str(destino))
bpy.ops.wm.open_mainfile(filepath=str(destino))
imagen = bpy.data.images[nombre]
datos = array('f',[0])*len(imagen.pixels)
imagen.pixels.foreach_get(datos)
assert len(datos) == len(ref)
error = max(abs(a-b)/max(.001,abs(a)) for a,b in zip(ref,datos))
print('Bytes',tam,imagen.packed_file.size,'error',error,flush=True)
assert error < .001
s = bpy.context.scene
deps = bpy.context.evaluated_depsgraph_get()
assert sum(len(o.evaluated_get(deps).data.loop_triangles) for o in s.objects
           if o.type=='MESH' and not o.hide_render) == 372138
assert sum(o.get('lightmap') == nombre for o in s.objects) == 52
