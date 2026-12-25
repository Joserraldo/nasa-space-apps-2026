"""Jezero v11: simplificar el suelo distante sin modificar los estratos."""
from math import cos, sin, pi
from pathlib import Path

import bpy
from mathutils import Vector

origen = Path(bpy.data.filepath)
destino = origen.with_name('Jezero-Comedor-cultivo-v12.blend')
assert origen.stem.endswith('-v11') and not destino.exists()
suelo = 'Jezero_Regolito'
patas = [(3+1.58*cos(a), 11-1.58*sin(a))
         for a in (.18*pi+i*pi/2 for i in range(4))]


def medir():
    escena = bpy.context.scene
    deps = bpy.context.evaluated_depsgraph_get()
    terreno = escena.objects[suelo].evaluated_get(deps)
    alturas = []
    for x,y in patas:
        hit, p, _, _ = terreno.ray_cast((x,y,1), (0,0,-1))
        assert hit
        alturas.append(p.z)
    total = sum(len(o.evaluated_get(deps).data.loop_triangles)
                for o in escena.objects if o.type == 'MESH' and not o.hide_render)
    print('Malla', total, 'suelo', len(terreno.data.loop_triangles), 'alturas', alturas)
    return total, alturas


def render(version):
    escena = bpy.context.scene
    cam = escena.camera
    for nombre, ojo, objetivo, lente in [
        ('ventana', (6.23,-1.22,1.34), (4,11,.83), 21),
        ('sonda', (3.65,-.51,1.55), (3,11,.05), 55),
    ]:
        cam.location = ojo
        cam.rotation_euler = (Vector(objetivo)-Vector(ojo)).to_track_quat('-Z','Y').to_euler()
        cam.data.lens = lente
        escena.render.filepath = str(origen.parent/f'ab-{nombre}-{version}.png')
        bpy.ops.render.render(write_still=True)


antes, referencia = medir()
assert antes == 465510
obj = bpy.context.scene.objects[suelo]
grupo = obj.vertex_groups.new(name='Suelo distante')
for v in obj.data.vertices:
    x,y,z = v.co
    cerca = -3 < x < 18 and y < 7
    huella = abs(abs(x-4+.14*y-.003*y*y)-.88) < .48 and y < 16
    apoyo = any((x-a)**2+(y-b)**2 < 1.6 for a,b in patas)
    borde = v.index%121 in (0,120) or v.index//121 in (0,85)
    if not (cerca or huella or apoyo or borde):
        grupo.add([v.index], 1, 'REPLACE')
# Mantener la diagonal original de los cuadriláteros no planos bajo los apoyos.
tri = obj.modifiers.new('Diagonales originales', 'TRIANGULATE')
tri.quad_method = 'FIXED'
mod = obj.modifiers.new('Relieve distante', 'DECIMATE')
mod.ratio = .23
mod.vertex_group = grupo.name
mod.vertex_group_factor = 100
bpy.context.view_layer.update()
despues, alturas = medir()
assert max(abs(a-b) for a,b in zip(referencia,alturas)) < .002
assert antes-despues > 12000
bpy.ops.wm.save_as_mainfile(filepath=str(destino))
bpy.ops.wm.open_mainfile(filepath=str(origen))
render('v11')
bpy.ops.wm.open_mainfile(filepath=str(destino))
assert medir() == (despues, alturas)
render('v12')
