"""Blender 5.3 en segundo plano sobre v23. Los lotes sólo existen en la exportación."""
from collections import defaultdict
from math import cos, sin, tau
from pathlib import Path
import bmesh
import bpy
import sys

base = Path(bpy.data.filepath)
revision = 31 if base.stem=='Jezero-pasaje-C3-v6' else int(base.stem.split('-v')[-1])+1
assert revision in (24,25,26,28,30,31)
destino = base.with_name(f'Jezero-Comedor-juego-v{revision}.blend')
out = base.parent/f'prueba{revision}'
assert revision==31 or (base.stem == f'Jezero-Comedor-juego-v{revision-1}' and not destino.exists())
out.mkdir(exist_ok=True)
scene = bpy.context.scene
scene.frame_set(1)


def latas():
    # Sustituir las doce latas, preservando el zócalo de goma y el resto del atlas.
    for mat in ['Aluminio','Lona','Cobre']:
        bpy.data.objects.remove(bpy.data.objects['Cocina_'+mat],do_unlink=True)
    goma = bpy.data.objects['Cocina_Goma'].data
    bm = bmesh.new()
    bm.from_mesh(goma)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z>1.7],context='VERTS')
    assert bm.verts and max(v.co.z for v in bm.verts)<.2
    bm.to_mesh(goma)
    bm.free()
    geo = bpy.data.meshes.new('Latas')
    for mat in ['Aluminio','Lona','Cobre','Goma']:
        geo.materials.append(bpy.data.materials[mat])
    vertices,caras,materiales = [],[],[]
    n = 16
    for x in (3.155,12.845):
        for lado in (-1,1):
            for k in (-1,0,1):
                cx = x+lado*1.775+k*.24
                h = .201 if k else .255
                inicio = len(vertices)
                perfil = [(0,.071),(.014,.08),(.049,.08),(.117,.08),
                          (h,.08),(h+.01,.075),(h+.033,.075),(h+.039,.067)]
                for z,r in perfil:
                    vertices.extend((cx+r*cos(tau*i/n),-9.5+r*sin(tau*i/n),1.876+z)
                                    for i in range(n))
                for j,mat in enumerate([0,0,1 if k else 2,0,0,3,3]):
                    for i in range(n):
                        a = inicio+j*n+i
                        b = inicio+j*n+(i+1)%n
                        caras.append((a,b,b+n,a+n))
                        materiales.append(mat)
                caras.extend([tuple(reversed(range(inicio,inicio+n))),tuple(range(len(vertices)-n,len(vertices)))])
                materiales.extend([0,3])
    geo.from_pydata(vertices,[],caras)
    geo.update()
    for p,m in zip(geo.polygons,materiales):
        p.material_index = m
        p.use_smooth = len(p.vertices)==4
    uv = geo.uv_layers.new()
    for p in geo.polygons:
        for i in p.loop_indices:
            v = geo.vertices[geo.loops[i].vertex_index].co
            uv.data[i].uv = ((v.x+v.y)*3,v.z*3)
    bm = bmesh.new()
    bm.from_mesh(geo)
    assert all(e.is_manifold for e in bm.edges)
    assert sum(p.material_index in (1,2) for p in geo.polygons)==12*n
    bm.free()
    scene.collection.objects.link(bpy.data.objects.new('Latas',geo))


def exportar(nombre,caja=False):
    for o in scene.objects:
        o.select_set(o.type=='MESH' and o.name.startswith('Caja_')==caja)
    bpy.context.view_layer.update()
    ruta = out/(nombre+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(ruta),use_selection=True,export_format='GLB',
                              export_apply=True,export_animations=False)
    print('EXPORT',nombre,ruta.stat().st_size,flush=True)


def lotes():
    grupos = defaultdict(list)
    for o in scene.objects:
        if o.type!='MESH' or o.modifiers or len(o.data.materials)!=1 or o.name.startswith(
                ('Caja_','Arte_','Jezero_','Sonda_','Hojas_','Maduro_','Chorro_','Agua_',
                 'Puerta_','Bandeja_Ceramica','Piso_','Cuadernas_Titanio')):
            continue
        if o.data.users>1:
            o.data = o.data.copy()
        for i,capa in enumerate(o.data.uv_layers):
            capa.name = ['UVMap','Jezero_Luz'][i]
        grupos[o.active_material.name,bool(o.get('lightmap')),o.get('ride','')].append(o)
    for (mat,luz,ride),objetos in grupos.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objetos:
            o.select_set(True)
        bpy.context.view_layer.objects.active = objetos[0]
        if any(o.parent for o in objetos):
            bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
        if len(objetos)>1:
            bpy.ops.object.join()
        objetos[0].name = (ride or ('Fijo_' if luz else 'Equipo_'))+mat
        assert not luz or objetos[0].data.uv_layers[1].name=='Jezero_Luz'


if revision==31:
    # Congelar el conjunto en su posición de salida, sin alterar el .blend.
    cart = scene.objects['Traslado']
    drawer = scene.objects['Gaveta de cosecha']
    bpy.ops.object.select_all(action='DESELECT')
    for o in list(scene.objects):
        if o.name.startswith('Caja_') or o.name=='Vestíbulo_Ceramica':
            bpy.data.objects.remove(o,do_unlink=True)
            continue
        if o.type not in ('MESH','FONT','CURVE'):
            continue
        if o in cart.children_recursive:
            o['ride']='Carrito_'
        if o.parent==drawer:
            o['ride']='Guia_' if o.get('extension') else 'Gaveta_'
        if o.active_material and o.active_material.name.startswith('C3 |'):
            for mod in list(o.modifiers):
                if mod.type=='BEVEL':
                    if mod.width<=.004:
                        o.modifiers.remove(mod)
                    else:
                        mod.segments=1
            if o.type=='CURVE':
                o.data.bevel_resolution=1
        o.hide_set(False)
        o.select_set(True)
        bpy.context.view_layer.objects.active=o
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    for o in bpy.context.selected_objects:
        o.animation_data_clear()
    lotes()
    for prefix in ('Carrito_','Guia_','Gaveta_'):
        assert any(o.name.startswith(prefix) for o in scene.objects),prefix
    exportar('lotes')
    sys.exit(0)
elif revision==30:
    sys.path.insert(0,str(Path(__file__).parent))
    from repisa import mount,verify
    mount(full=True)
elif revision==28:
    sys.path.insert(0,str(Path(__file__).parent))
    from despensa import montar
    montar(out)
elif revision==26:
    sys.path.insert(0,str(Path(__file__).parent))
    from vajilla import aplicar
    aplicar(out)
elif revision==25:
    sys.path.insert(0,str(Path(__file__).parent))
    from reservas import reconstruir
    reconstruir(out)
else:
    latas()
bpy.ops.wm.save_as_mainfile(filepath=str(destino),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(destino))
scene = bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
if revision==30:
    assert bpy.data.images['MiniHarvest.png'].packed_file
    verify('Harvest_Shelf',17)
elif revision==28:
    assert bpy.data.images['Harvest.png'].packed_file
    assert len(bpy.data.objects['Harvest'].data.polygons)==13*32+7*(11*16+5*20)+34
else:
    assert len(bpy.data.objects['Latas'].data.polygons)==1368
if revision==26:
    for name in ('Latas','Surtidor_Aluminio','Servicio_Ceramica'):
        assert bpy.data.objects[name].active_material.name=='Vajilla esmaltada'
if revision in (25,26):
    assert bpy.data.objects['Conservas'].active_material.name=='Despensa'
    assert bpy.data.objects.get('Arte_Control') is None
# Codificación lineal: caben cuatro unidades de irradiancia en cada canal.
scene.view_settings.view_transform='Raw'
scene.view_settings.look='None'
scene.view_settings.exposure=-2
scene.view_settings.gamma=1
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.image_settings.color_depth='8'
bpy.data.images['Jezero_Luz'].save_render(str(out/'luz.png'),scene=scene)
for o in scene.objects:
    o.hide_set(False)
    o.hide_render=False
    o.select_set(o.type=='FONT')
    if o.type=='FONT':
        bpy.context.view_layer.objects.active=o
    if o.name.startswith('Caja_'):
        o.location=(0,0,0)
bpy.ops.object.convert(target='MESH')
exportar('cosecha',True)
exportar('latas')
lotes()
exportar('lotes')
