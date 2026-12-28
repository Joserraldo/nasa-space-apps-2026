"""Precalcular luz difusa de la estructura en un atlas independiente de los materiales."""
from pathlib import Path
from array import array
import bpy

base = Path(bpy.data.filepath)
juego = base.stem == 'Jezero-Comedor-juego-v21'
destino = base.with_name('Jezero-Comedor-juego-v22.blend' if juego else 'Jezero-Comedor-cultivo-v15.blend')
ruta = base.parent/('luz-fija-v22.exr' if juego else 'luz-fija-v15.exr')
assert (juego or base.stem.endswith('-v14')) and not destino.exists() and not ruta.exists()
s = bpy.context.scene
grupos = {'Mamparo','Cuadernas','Piso','Marco','Vestíbulo','Distribución',
          'Paso Jezero','Mesa','Tapiceria','Muebles de servicio','Cocina','Retorno de aire'}
excluir = {'Difusor','Cultivo','Control','Azul'}
fijos = [o for o in s.objects if o.type == 'MESH' and not o.parent and not o.hide_render
         and o.name.split('_')[0] in grupos and o.active_material.name not in excluir]
assert all(o.data.users == 1 and not o.modifiers for o in fijos)
nombre = 'Jezero_Luz'
# Una sola malla temporal para desenvolver todas las islas en el mismo espacio.
vertices, caras = [], []
for o in fijos:
    inicio = len(vertices)
    vertices.extend(o.matrix_world @ v.co for v in o.data.vertices)
    caras.extend(tuple(inicio+i for i in p.vertices) for p in o.data.polygons)
geo = bpy.data.meshes.new('Receptor temporal')
geo.from_pydata(vertices, [], caras)
geo.update()
receptor = bpy.data.objects.new('Receptor temporal',geo)
s.collection.objects.link(receptor)
bpy.ops.object.select_all(action='DESELECT')
receptor.select_set(True)
bpy.context.view_layer.objects.active = receptor
geo.uv_layers.new(name=nombre)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=.0015, margin_method='ADD')
bpy.ops.object.mode_set(mode='OBJECT')
uv = geo.uv_layers[nombre]
datos = [tuple(d.uv) for d in uv.data]
assert all(-.00001 <= c <= 1.00001 for par in datos for c in par)
assert [tuple(p.vertices) for p in geo.polygons] == caras
print('Receptores',len(fijos),'esquinas',len(datos),flush=True)
ocultos = [o for o in s.objects if not o.hide_render and
           (o in fijos or o.parent or o.name.split('_')[0] in
            {'Caja','Primera cosecha','Hojas','Rabanos','Fruta','Semillas','Raices','Reserva','Arte'})]
for o in ocultos:
    o.hide_render = True
imagen = bpy.data.images.new(nombre, width=2048, height=2048, float_buffer=True, alpha=False)
imagen.colorspace_settings.name = 'Non-Color'
mat = bpy.data.materials.new('Receptor temporal')
mat.use_nodes = True
geo.materials.append(mat)
nodos = mat.node_tree.nodes
tex = nodos.new('ShaderNodeTexImage')
tex.image = imagen
nodos.active = tex
muestras = s.cycles.samples
s.cycles.samples = 12
assert 'FINISHED' in bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT','INDIRECT'},
                                       margin=2, use_clear=True, uv_layer=nombre)
s.cycles.samples = muestras
for o in ocultos:
    o.hide_render = False
buffer = array('f',[0])*len(imagen.pixels)
imagen.pixels.foreach_get(buffer)
valores = buffer[::4]
print('Luz',min(valores),max(valores),sum(v>0 for v in valores),flush=True)
assert max(valores) > .01 and sum(v>0 for v in valores) > 100000
imagen.file_format = 'OPEN_EXR'
if juego:
    config = bpy.data.scenes.new('EXR lineal')
    ajustes = config.render.image_settings
    ajustes.file_format = 'OPEN_EXR'
    ajustes.color_mode = 'RGB'
    ajustes.color_depth = '16'
    ajustes.exr_codec = 'ZIP'
    imagen.save_render(str(ruta),scene=config)
    bpy.data.scenes.remove(config)
    bpy.data.images.remove(imagen)
    imagen = bpy.data.images.load(str(ruta))
    imagen.name = nombre
    imagen.colorspace_settings.name = 'Non-Color'
else:
    imagen.filepath_raw = str(ruta)
    imagen.save()
imagen.pack()
imagen.use_fake_user = True
bpy.data.objects.remove(receptor,do_unlink=True)
bpy.data.meshes.remove(geo)
bpy.data.materials.remove(mat)
k = 0
for o in fijos:
    capas = o.data.uv_layers
    if not capas:
        capas.new(name='UVMap',do_init=False)
    original = capas.active_index
    capa = capas.new(name=nombre,do_init=False)
    for d in capa.data:
        d.uv = datos[k]
        k += 1
    capas.active_index = original
    capas[original].active_render = True
    o['lightmap'] = nombre
assert k == len(datos)
cantidad = len(fijos)
bpy.ops.wm.save_as_mainfile(filepath=str(destino))
bpy.ops.wm.open_mainfile(filepath=str(destino))
s = bpy.context.scene
assert bpy.data.images[nombre].packed_file
assert sum(1 for o in s.objects if o.get('lightmap') == nombre and not o.parent
           and o.data.uv_layers[1].name == nombre) == cantidad
deps = bpy.context.evaluated_depsgraph_get()
total = sum(len(o.evaluated_get(deps).data.loop_triangles) for o in s.objects
            if o.type == 'MESH' and not o.hide_render)
assert total == (101291 if juego else 372138)
assert cantidad == 52
print('Reabierto',cantidad,'receptores;',total,'triángulos de malla',flush=True)
