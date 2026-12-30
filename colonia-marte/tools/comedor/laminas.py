"""Simplificar las láminas del jardín de v12 sin mover sus bordes."""
from pathlib import Path
import bpy
from mathutils import Vector

base = Path(bpy.data.filepath)
destino = base.with_name('Jezero-Comedor-cultivo-v13.blend')
assert base.stem.endswith('-v12') and not destino.exists()


def total():
    deps = bpy.context.evaluated_depsgraph_get()
    return sum(len(o.evaluated_get(deps).data.loop_triangles)
               for o in bpy.context.scene.objects if o.type == 'MESH' and not o.hide_render)


def reducir(obj):
    m = obj.data
    uv = {}
    for loop in m.loops:
        valor = tuple(m.uv_layers.active.data[loop.index].uv)
        assert uv.setdefault(loop.vertex_index, valor) == valor
    caras, suaves = [], []
    cara = i = hojas = tallos = 0
    while i < len(m.vertices):
        indices = tuple(v-i for v in m.polygons[cara].vertices)
        if indices == (5,6,1,0):
            for p in m.polygons[cara:cara+12]:
                caras.append(tuple(p.vertices))
                suaves.append(p.use_smooth)
            i += 15
            cara += 12
            tallos += 1
            continue
        assert indices == (1,8,7,0)
        for fila in range(12):
            for lado in (0,3):
                a = i+fila*7+lado
                caras.append((a+3,a+10,a+7,a))
                suaves.append(True)
        i += 91
        cara += 72
        hojas += 1
    assert cara == len(m.polygons)
    ids = sorted({v for c in caras for v in c})
    mapa = {v:k for k,v in enumerate(ids)}
    nueva = bpy.data.meshes.new(m.name+' | láminas')
    nueva.from_pydata([m.vertices[v].co for v in ids], [],
                      [tuple(mapa[v] for v in c) for c in caras])
    assert not nueva.validate()
    nueva.materials.append(m.materials[0])
    nueva.polygons.foreach_set('use_smooth', suaves)
    capa = nueva.uv_layers.new(name='Hoja')
    for loop in nueva.loops:
        capa.data[loop.index].uv = uv[ids[loop.vertex_index]]
    nueva.update()
    assert all(p.area > 0 for p in nueva.polygons)
    assert all(nueva.vertices[k].co == m.vertices[v].co for k,v in enumerate(ids))
    obj.data = nueva
    return hojas, tallos


assert total() == 449802
cuentas = [reducir(bpy.context.scene.objects['Jardín comestible_'+nombre])
           for nombre in ('Salvia','Albahaca','Lima')]
bpy.context.view_layer.update()
print('Hojas', cuentas, 'triangles', total())
assert cuentas == [(264,48),(112,0),(96,0)] and total() == 404490
bpy.ops.wm.save_as_mainfile(filepath=str(destino))
bpy.ops.wm.open_mainfile(filepath=str(destino))
assert total() == 404490 and bpy.data.images['Nervaduras Jezero'].packed_file
s = bpy.context.scene
for vista in ('mesa','hoja'):
    if vista == 'hoja':
        s.camera.location = (5.86,-9.085,1.468)
        s.camera.rotation_euler = (Vector((5.79,-9.39,1.317))-s.camera.location).to_track_quat('-Z','Y').to_euler()
        s.camera.data.lens = 48
    s.render.filepath = str(base.parent/f'ab-{vista}-v13.png')
    bpy.ops.render.render(write_still=True)
