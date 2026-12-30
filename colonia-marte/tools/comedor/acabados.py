"""Optimización local de esquinas y piezas repetidas sobre Jezero v13."""
from pathlib import Path
import bmesh
import bpy

base = Path(bpy.data.filepath)
destino = base.with_name('Jezero-Comedor-cultivo-v14.blend')
assert base.stem.endswith('-v13') and not destino.exists()


def informe():
    deps = bpy.context.evaluated_depsgraph_get()
    objetos = [o for o in bpy.context.scene.objects if o.type == 'MESH' and not o.hide_render]
    total = sum(len(o.evaluated_get(deps).data.loop_triangles) for o in objetos)
    print('Malla',total,'datos únicos',len({o.data for o in objetos}))
    return total


def esquinas(m):
    # taller.slab: cuatro anillos de 16 puntos y dos tapas consecutivas.
    cortes = []
    for tapa in m.polygons:
        if tapa.loop_total != 16 or tapa.index < 48 or tapa.index+1 >= len(m.polygons):
            continue
        a = tapa.vertices[0]
        if list(tapa.vertices) != list(range(a,a+16)):
            continue
        if list(m.polygons[tapa.index+1].vertices) != list(range(a+63,a+47,-1)):
            continue
        if any(tuple(m.polygons[tapa.index-48+k].vertices) !=
               (a+k+16,a+j+16,a+j,a+k) for k in range(48)
               for j in [k+1 if k%16 != 15 else k-15]):
            continue
        radio = (m.vertices[a+16].co-m.vertices[a+19].co).length / 2**.5
        if radio > .027:
            continue
        for esquina in range(4):
            for punto in ((1,2) if radio <= .008 else (1,)):
                cortes.append(a+esquina*4+punto)
    if not cortes:
        return 0
    bm = bmesh.new()
    bm.from_mesh(m)
    bm.verts.ensure_lookup_table()
    aristas = [bm.edges.get((bm.verts[i],bm.verts[i+16]))
               for c in cortes for i in (c,c+16,c+32)]
    assert all(e and e.is_manifold for e in aristas)
    bmesh.ops.dissolve_edges(bm, edges=aristas, use_verts=True)
    assert len(bm.verts) == len(m.vertices)-4*len(cortes), m.name
    bm.to_mesh(m)
    bm.free()
    m.update()
    assert not m.validate() and all(p.area > 0 for p in m.polygons), m.name
    return len(cortes)


def gavetas():
    return sorted((o for o in bpy.context.scene.objects
                   if o.type=='MESH' and o.name.startswith('Gaveta ')),key=lambda o:o.name)


def posiciones():
    s = bpy.context.scene
    inicio = s.frame_current
    resultado = {}
    for f in (1,24,48):
        s.frame_set(f)
        for o in gavetas():
            resultado[f,o.name] = [o.matrix_world @ v.co for v in o.data.vertices]
    s.frame_set(inicio)
    return resultado


assert informe() == 404490
n = sum(esquinas(o.data) for o in bpy.context.scene.objects
        if o.type=='MESH' and not o.hide_render and not o.modifiers
        and o.name.split('_')[0] not in ('Jezero','Sonda','Primera cosecha','Jardín comestible'))
print('Columnas retiradas',n)
antes = posiciones()
patrones = {}
for o in gavetas():
    patron = patrones.setdefault(o.active_material,o)
    if patron == o:
        continue
    delta = o.data.vertices[0].co-patron.data.vertices[0].co
    assert len(o.data.vertices) == len(patron.data.vertices)
    assert all((v.co-w.co-delta).length < .00001 for v,w in zip(o.data.vertices,patron.data.vertices))
    o.location += delta
    o.data = patron.data
assert len(patrones) == 2 and len({o.parent for o in gavetas()}) == 7
total = informe()
assert total == 404490-8*n and n > 0
bpy.ops.wm.save_as_mainfile(filepath=str(destino))
bpy.ops.wm.open_mainfile(filepath=str(destino))
assert informe() == total
despues = posiciones()
error = max((v-w).length for key in antes for v,w in zip(antes[key],despues[key]))
print('Desviación gavetas (m)',error)
assert error < .00001
s = bpy.context.scene
s.render.filepath = str(base.parent/'ab-mesa-v14.png')
bpy.ops.render.render(write_still=True)
