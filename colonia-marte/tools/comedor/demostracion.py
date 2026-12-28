"""Vista técnica temporal de Travesía. No modifica el archivo editable."""
from pathlib import Path
import bpy
from mathutils import Vector

s=bpy.context.scene
folder=Path(bpy.data.filepath).parent/'frames'
folder.mkdir(exist_ok=False)
for ob in s.objects:
    if ob.type in ('MESH','FONT','CURVE') and not ob.get('rover') and not ob.name.startswith('Muelle de carga'):
        ob.hide_render=True
    if ob.type=='LIGHT' and ob.data.type!='SUN' and not ob.name.startswith(('Sol en suspensión','Interior de cabina','Rebote frío')):
        ob.hide_render=True
s.render.film_transparent=False
s.world=bpy.data.worlds.new('Estudio índigo')
s.world.color=(.105,.089,.17)
s.render.use_persistent_data=True
s.render.resolution_x=800
s.render.resolution_y=450
s.cycles.samples=4
s.cycles.max_bounces=3
s.cycles.use_denoising=True
s.render.image_settings.file_format='PNG'
s.camera=s.objects['JZ | Frente']
for frame in range(1,73):
    s.frame_set(frame)
    pos,target,lens=((1.42,-14.28,.409),(-2.6,-12.4,.786),26) if frame<=23 else ((-2.22,-16.35,1.084),(-2.43,-12.8,.972),31)
    s.camera.location=pos
    s.camera.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    s.camera.data.lens=lens
    s.render.filepath=str(folder/f'{frame:03d}.png')
    bpy.ops.render.render(write_still=True)
