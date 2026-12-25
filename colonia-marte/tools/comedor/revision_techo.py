"""Ejecutar en Blender de fondo, sobre la copia de control, nunca en el editor."""
from pathlib import Path
import sys
import bpy

here=Path(__file__).resolve().parent
out=here.parents[1]/'docs/capturas/comedor'
assert bpy.app.background and Path(bpy.data.filepath).resolve()==out/'techo/base-limpia.blend'
target=out/'Jezero-Comedor-techo-v2.blend'
assert not target.exists(), 'No sobrescribir una revisión existente'
sys.path.insert(0,str(here))
import taller
from techo import cuadernas

taller.materials.update({m.name:m for m in bpy.data.materials})
cuadernas()
taller.flush(replace_group='Cuadernas')
bpy.context.view_layer.update()
bpy.context.scene.render.filepath=str(out/'techo/general-v2.png')
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(target))
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
glb=out/'techo/canteen-habitat-v2.glb'
bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_animations=False)
print('REOPEN',target,'EXPORT',glb.stat().st_size)
