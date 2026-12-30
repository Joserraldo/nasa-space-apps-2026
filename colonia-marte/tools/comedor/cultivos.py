"""Aplicar el atlas del jardín a seis estaciones sin alterar el plato de la mesa."""
from pathlib import Path
import bpy
from mathutils import Vector

base = Path(bpy.data.filepath)
destino = base.with_name('Jezero-Comedor-cultivo-v17.blend')
grupos = ('Caja','Rabanos','Semillas','Raices','Reserva','Hojas')


def total():
    deps = bpy.context.evaluated_depsgraph_get()
    return sum(len(o.evaluated_get(deps).data.loop_triangles)
               for o in bpy.context.scene.objects if o.type == 'MESH' and not o.hide_render)


def aplicar(grupo):
    objetos = bpy.context.scene.objects
    tubos = objetos[grupo+'_Nervio']
    vertices = tubos.data.vertices
    assert len(vertices)%132 == 0
    centros = [sum((p.co for p in vertices[i+25:i+30]),Vector())/5-Vector((0,0,.0006))
               for i in range(0,len(vertices),132)]
    print(grupo,len(centros))
    for banda,tono in enumerate(('Salvia','Albahaca','Lima')):
        o = objetos[grupo+'_'+tono]
        m = o.data
        assert not o.get('lightmap') and not len(m.uv_layers) and o.matrix_world == tubos.matrix_world
        activas = {}
        for p in m.polygons:
            if p.loop_total != 4:
                continue
            i = p.vertices[0]-1
            if i < 0 or i+91 > len(m.vertices) or tuple(p.vertices) != (i+1,i+8,i+7,i):
                continue
            coincidencias = [k for k,c in enumerate(centros) if (m.vertices[i+38].co-c).length < .00001]
            if not coincidencias:
                continue
            assert len(coincidencias) == 1
            for j in range(72):
                a = i+j+j//6
                assert tuple(m.polygons[p.index+j].vertices) == (a+1,a+8,a+7,a)
            centros.pop(coincidencias[0])
            activas.update((i+j,j) for j in range(91))
        if not activas:
            continue
        capa = m.uv_layers.new(name='Hoja')
        for loop in m.loops:
            fila,columna = divmod(activas.get(loop.vertex_index,0),7)
            x = 85+(columna-3)*23 if loop.vertex_index in activas else 30
            capa.data[loop.index].uv = ((banda*170+x+.5)/512,(16.5+40*fila)/512)
        m.materials[0] = objetos['Jardín comestible_Salvia'].active_material
    assert not centros, (grupo,len(centros))
    bpy.data.objects.remove(tubos,do_unlink=True)


def capturar(version):
    s = bpy.context.scene
    for vista, ojo, foco in [
        ('caja',(9.21,-1.55,1.36),(9.48,-2.12,.995)),
        ('raices',(4.45,-8.72,1.65),(4.67,-9.47,1.49)),
    ]:
        s.camera.location = ojo
        s.camera.rotation_euler = (Vector(foco)-Vector(ojo)).to_track_quat('-Z','Y').to_euler()
        s.camera.data.lens = 32
        s.render.filepath = str(base.parent/f'ab-{vista}-{version}.png')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    assert base.stem.endswith('-v16') and not destino.exists()
    assert total() == 372138
    for nombre in grupos:
        aplicar(nombre)
    bpy.context.view_layer.update()
    assert total() == 330838, total()
    bpy.ops.wm.save_as_mainfile(filepath=str(destino))
    bpy.ops.wm.open_mainfile(filepath=str(base))
    capturar('v16')
    bpy.ops.wm.open_mainfile(filepath=str(destino))
    assert total() == 330838 and bpy.data.images['Jezero_Luz'].packed_file
    assert len(bpy.context.scene.objects['Primera cosecha_Nervio'].data.loop_triangles) == 7788
    print('Reabierto',total())
    capturar('v17')
