"""Prueba física sobre el editable o sobre un GLB reimportado en Blender background."""
import bpy
from pathlib import Path
from mathutils import Vector
import sys

assert bpy.app.background
out = Path(__file__).resolve().parents[2]/'docs/capturas/comedor/techo'
label = sys.argv[sys.argv.index('--')+1]
if label.endswith('.glb'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=label)
else:
    scene=bpy.context.scene
    cam=scene.camera
    cam.location=(7.58,-1.78,1.53)
    cam.data.lens=15
    cam.rotation_euler=(Vector((8,-6,4.57))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(out/(label+'.png'))
    bpy.ops.render.render(write_still=True)

bpy.context.view_layer.update()
deps=bpy.context.evaluated_depsgraph_get()
ceiling=[o for o in bpy.context.scene.objects if o.name.startswith('Cuadernas_')]
assert ceiling


def hits(x,d):
    origin=Vector((x,-d,2.94))
    result=[]
    for obj in ceiling:
        inv=obj.matrix_world.inverted()
        hit,pt,_,_=obj.ray_cast(inv@origin,inv.to_3x3()@Vector((0,0,1)),depsgraph=deps)
        if hit:
            result.append((round((obj.matrix_world@pt).z,5),obj.name))
    return sorted(result)


problems=[]
for x in (3.7,7.49,8.51,12.3):
    # Las ilustraciones de v3 quedan delante del mamparo. Inspeccionar la
    # estructura detrás del marco sin considerar la lámina como pared.
    start=9.91 if x in (3.7,12.3) else 8
    hit,point,_,_,obj,_=bpy.context.scene.ray_cast(deps,(x,-start,1.7),(0,-1,0))
    if not hit or not max(9.6,start) < -point.y < 10 or not obj.name.startswith('Cuadernas_'):
        problems.append(f'mamparo posterior ausente en {x}')
for d in [1,1.985,2,3,5,6,7,8,9]:
    samples=[hits(8+i*.005,d) for i in range(-30,31)]
    gap=sum(1 for sample in samples if not sample or sample[0][0]>3.245)*5
    if gap>35:
        problems.append(f'junta expuesta {gap} mm en fondo {d}')
for d in [.5,4,7.45,9.69]:
    for x in [2.1,4.42,7.65,8,8.35,11.58,13.9]:
        rays=hits(x,d)
        if len({z for z,_ in rays})!=len(rays):
            problems.append(f'caras coincidentes en {x},{d}: {rays}')
    for s in [-1,1]:
        for j in range(3):
            x=8+s*(1.19+j*2.39+1.264)
            if not all('Cobre' in hits(x,d+off)[0][1] for off in [-.18,0,.18]):
                problems.append(f'canal oculto en {x:.3f},{d}')
print('TECHO',len(problems),problems[:2],next((p for p in problems if 'coincidentes' in p),''),flush=True)
assert not problems, f'{len(problems)} defectos del techo'
