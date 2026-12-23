"""Copia de exportación: recorrido Alba y distrito vecino en el bancal oeste."""
from collections import defaultdict
from pathlib import Path
import bpy
from mathutils import Vector

src=Path(bpy.data.filepath)
assert src.parent.name=='alba-v6c'
docs=src.parents[2]
out=docs/'capturas/comedor/laboratorio/prueba32'
out.mkdir(exist_ok=True)
s=bpy.context.scene
s.frame_set(1)
for name in ('Hoja C03','Hoja C03.001'):
    leaf=s.objects[name]
    leaf.animation_data_clear()
    leaf.location.x=8
bpy.context.view_layer.update()
west=s.objects['Estratos del delta']
# Meseta para las cimentaciones del distrito (la galería conserva sus dos bancadas).
for v in west.data.vertices:
    if v.co.x<1:
        v.co.x=1+(v.co.x-1)*2.26
        v.co.z=-.55+max(0,-v.co.x-58)*.75
    if v.co.y>3:
        v.co.y=3+(v.co.y-3)*2.5
with bpy.data.libraries.load(str(docs/'capturas/escenarios/distrito/Jezero-C3-v6b.blend')) as (library,target):
    target.collections=[n for n in library.collections if not n.startswith(('01 |','13 |'))]
district=set()
for collection in target.collections:
    s.collection.children.link(collection)
    district.update(collection.all_objects)
for o in district:
    if not o.parent:
        o.location+=Vector((-35,1,-.55))

groups=defaultdict(list)
cart=set(s.objects['Traslado'].children_recursive)
drawer=s.objects['Gaveta de cosecha']
doors={child:side for name,side in [('Hoja C03','West_'),('Hoja C03.001','East_')]
       for child in s.objects[name].children_recursive}
keep=('Arte_','Hojas_','Maduro_','Chorro_','Agua_','Puerta_','Bandeja_Ceramica','Piso_','Cuadernas_Titanio')
bpy.ops.object.select_all(action='DESELECT')
for o in list(s.objects):
    if o.type not in {'MESH','CURVE','FONT'} or o.name.startswith('Caja_'):
        continue
    if o.hide_render and not o.name.startswith(('Maduro_','Agua_','Chorro_')):
        continue
    o.hide_viewport=False
    o.hide_set(False)
    zone='Distrito_' if o in district else 'Huerto_' if o.users_collection[0].name.startswith('02 |') else 'Sala_'
    if o in cart: zone='Carrito_'
    if o.parent==drawer: zone='Guia_' if o.get('extension') else 'Gaveta_'
    o['zona']=doors.get(o,zone)
    if o.type=='CURVE': o.data.bevel_resolution=min(1,o.data.bevel_resolution)
    for mod in o.modifiers:
        if mod.type=='BEVEL': mod.segments=1
    o.select_set(True)
    bpy.context.view_layer.objects.active=o
bpy.ops.object.convert(target='MESH')
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
objects=list(bpy.context.selected_objects)
for o in objects:
    o.animation_data_clear()
    o['export_alba']=True
    if o.name.startswith(keep): continue
    if len(o.data.materials)!=1:
        o.name=o['zona']+o.name
        continue
    groups[o['zona'],o.active_material.name].append(o)

# Los nodos procedurales de Cycles no viajan en glTF. Tomar su color medio;
# conservar los atlas dibujados y el color por vértice del terreno.
for m in set(m for o in objects for m in o.data.materials if m and m.node_tree):
    nodes=m.node_tree.nodes
    p=next((n for n in nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not p: continue
    base=p.inputs['Base Color']
    if base.is_linked and base.links[0].from_node.type!='TEX_IMAGE':
        ramp=next((n.color_ramp for n in nodes if n.type=='VALTORGB'),None)
        if ramp: base.default_value=ramp.evaluate(.58)
        if 'Arcilla estratificada' in m.name: base.default_value=(1,1,1,1)
        m.node_tree.links.remove(base.links[0])
    if 'Laminado' in m.name or m.name=='C3 | Visor':
        p.inputs['Transmission Weight'].default_value=0
        base.default_value=(.22,.54,.7,1)
        output=next(n for n in nodes if n.type=='OUTPUT_MATERIAL')
        m.node_tree.links.new(p.outputs[0],output.inputs[0])

bpy.ops.object.select_all(action='DESELECT')
for (zone,mat),batch in groups.items():
    for o in batch: o.select_set(True)
    bpy.context.view_layer.objects.active=batch[0]
    if len(batch)>1: bpy.ops.object.join()
    batch[0].name=zone+mat
    batch[0].select_set(False)
for o in s.objects:
    if o.get('export_alba'): o.select_set(True)
selected=bpy.context.selected_objects
for o in selected:
    if o.name.startswith(('West_','East_')):
        assert abs(o.matrix_world.translation.x-8)<1,o.name
for prefix in ('West_','East_','Distrito_','Gaveta_','Carrito_','Guia_','Arte_Huerto'):
    assert any(o.name.startswith(prefix) for o in selected),prefix
print('ALBA',len(selected),sum(len(o.data.loop_triangles) for o in selected))
bpy.ops.export_scene.gltf(filepath=str(out/'lotes.glb'),use_selection=True,export_format='GLB',
                          export_animations=False,export_attributes=False,export_vertex_color='ACTIVE')
