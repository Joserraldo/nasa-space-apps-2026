"""Revisión aislada de la junta sobre el laboratorio v3, sin guardar sobre la base."""
from pathlib import Path
from mathutils import Vector
import sys
import bpy

here=Path(__file__).resolve().parent
out=here.parents[1]/'docs/capturas/comedor/laboratorio'
assert bpy.app.background and Path(bpy.data.filepath).resolve()==out/'Jezero-Comedor-cultivo-v3.blend'
target=out/'Jezero-Comedor-cultivo-v4.blend'
assert not target.exists()
sys.path.insert(0,str(here))
import taller
from techo import cuadernas


def comparar(version):
    scene=bpy.context.scene
    cam=scene.camera
    origin=cam.matrix_world.copy()
    lens=cam.data.lens
    cam.location=(8.71,-5.85,1.5)
    cam.rotation_euler=(Vector((8,-7.91,3.18))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=18
    scene.render.filepath=str(out/f'junta-{version}.png')
    bpy.ops.render.render(write_still=True)
    cam.matrix_world=origin
    cam.data.lens=lens
    bpy.context.view_layer.update()


comparar('antes')
taller.materials.update({m.name:m for m in bpy.data.materials})
cuadernas()
taller.flush(replace_group='Cuadernas')
bpy.context.view_layer.update()
comparar('despues')
bpy.context.scene.render.filepath=str(out/'comedor-v4.png')
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(target))
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
for obj in bpy.context.scene.objects:
    obj.hide_set(False)
    obj.hide_render=False
    obj.select_set(obj.type=='MESH' and not obj.name.startswith('Caja_'))
bpy.context.view_layer.update()
glb=out/'v4/canteen-habitat.glb'
glb.parent.mkdir(exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(glb),use_selection=True,export_format='GLB',export_animations=False)
print('REOPEN V4',target,'TRI',sum(len(o.data.loop_triangles) for o in bpy.context.selected_objects),'EXPORT',glb.stat().st_size)
