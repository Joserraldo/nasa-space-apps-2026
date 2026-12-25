"""Derivar una copia ligera del comedor sin cambiar el maestro ni los GLB."""
from collections import Counter
from pathlib import Path
import sys
import bpy
from mathutils import Vector

tools = Path(__file__).resolve().parent
sys.path.insert(0, str(tools))
import cultivos

base = Path(bpy.data.filepath)
destino = base.with_name('Jezero-Comedor-juego-v18.blend')


def medir():
    deps = bpy.context.evaluated_depsgraph_get()
    cuenta = Counter()
    for o in bpy.context.scene.objects:
        if o.hide_render or o.type not in ('MESH','FONT'):
            continue
        grupo = 'Móviles' if o.parent else o.name.split('_')[0]
        if o.type == 'FONT':
            grupo = 'Textos'
        ev = o.evaluated_get(deps)
        cuenta[grupo] += len(ev.to_mesh().loop_triangles)
        ev.to_mesh_clear()
    print('TOTAL', sum(cuenta.values()), cuenta.most_common(24), flush=True)
    return sum(cuenta.values())


def follaje(o):
    """Remuestrear cada lámina sobre sus puntos originales sin colapsar las puntas."""
    m = o.data
    hidro = o.name.startswith('Hidroponia_')
    jardin = o.name.startswith('Jardín comestible_')
    ancho = 5 if hidro else 3 if jardin else 7
    alto = 8 if hidro else 13
    filas = (0,2,5,7) if hidro else (0,3,6,9,12)
    if o.name.startswith('Primera cosecha_'):
        filas = (0,2,4,6,8,10,12)
    uv = {l.vertex_index: tuple(m.uv_layers.active.data[l.index].uv)
          for l in m.loops} if m.uv_layers else {}
    caras, suaves = [], []
    i = 0
    while i < len(m.polygons):
        p = m.polygons[i]
        a = min(p.vertices)
        patron = (1,ancho+1,ancho,0)
        if tuple(v-a for v in p.vertices) != patron:
            # La nervadura tubular de hidroponía estaba bajo el pliegue central.
            if not hidro:
                caras.append(tuple(p.vertices))
                suaves.append(p.use_smooth)
            i += 1
            continue
        n = (ancho-1)*(alto-1)
        assert max(v for q in m.polygons[i:i+n] for v in q.vertices) == a+alto*ancho-1
        for r,t in zip(filas,filas[1:]):
            for b in (0,ancho//2):
                x,y = a+r*ancho+b,a+t*ancho+b
                d = ancho//2
                caras.append((x+d,y+d,y,x))
                suaves.append(True)
        i += n
    ids = sorted({v for cara in caras for v in cara})
    assert ids and len(ids) < len(m.vertices), o.name
    mapa = {v:k for k,v in enumerate(ids)}
    geo = bpy.data.meshes.new(m.name+' | juego')
    geo.from_pydata([m.vertices[v].co for v in ids],[],[tuple(mapa[v] for v in c) for c in caras])
    assert not geo.validate()
    geo.materials.append(m.materials[0])
    geo.polygons.foreach_set('use_smooth',suaves)
    if uv:
        capa = geo.uv_layers.new(name=m.uv_layers.active.name)
        for l in geo.loops:
            capa.data[l.index].uv = uv[ids[l.vertex_index]]
    geo.update()
    o.data = geo


def proporcion(o):
    nombre = o.name
    grupo = nombre.split('_')[0]
    if grupo == 'Sonda':
        return .45
    if nombre.startswith('Primera cosecha_'):
        return .44
    if o.parent or grupo in ('Vestíbulo','Paso Jezero'):
        return .62
    if grupo in ('Tapiceria','Mesa','Servicio','Fruta'):
        return .42
    if grupo in ('Piso','Distribución','Cuadernas','Cocina','Hidroponia','Jardín comestible'):
        return .27
    return .35


def construir():
    texturas = base.stem.endswith('-v18')
    salida = base.with_name('Jezero-Comedor-juego-v19.blend') if texturas else destino
    assert not salida.exists()
    if texturas:
        assert medir() == 197803
    else:
        assert base.stem.endswith('-v17') and medir() == 332290
        cultivos.aplicar('Primera cosecha')
        bpy.data.images.remove(bpy.data.images['Jezero_Luz'])
    procesadas = set()
    pendientes = []
    for o in bpy.context.scene.objects:
        if o.type != 'MESH' or o.hide_render or o.data in procesadas:
            continue
        m = o.data
        procesadas.add(m)
        if o.get('lightmap'):
            m.uv_layers.remove(m.uv_layers['Jezero_Luz'])
            del o['lightmap']
        grupo,_,tono = o.name.partition('_')
        if not texturas and tono in ('Salvia','Albahaca','Lima') and grupo in (
                *cultivos.grupos,'Jardín comestible','Hidroponia','Primera cosecha','Fruta',
                'Rincón de la tripulación'):
            follaje(o)
            continue
        if (o.modifiers or len(m.loop_triangles) < 90 or grupo in ('Arte','Jezero')
                or o.name == 'Raices_Marfil' or o.active_material.name == 'Jardín | hoja'
                or texturas != any(n.type == 'TEX_IMAGE' for n in o.active_material.node_tree.nodes)):
            continue
        mod = o.modifiers.new('Perfil de juego','DECIMATE')
        mod.ratio = proporcion(o)
        pendientes.append((o,mod,m))
    deps = bpy.context.evaluated_depsgraph_get()
    cambios = [(o,mod,m,bpy.data.meshes.new_from_object(o.evaluated_get(deps)))
               for o,mod,m in pendientes]
    for o,mod,m,nueva in cambios:
        o.modifiers.remove(mod)
        if not nueva.polygons or nueva.validate(verbose=True):
            print('Conservar original',o.name,flush=True)
            bpy.data.meshes.remove(nueva)
            continue
        m.user_remap(nueva)
    bpy.context.view_layer.update()
    medir()
    bpy.ops.wm.save_as_mainfile(filepath=str(salida),compress=True)


def estratos(o):
    """Muestrear los mismos meridianos en franjas vecinas de distinto material."""
    m = o.data
    uv = m.uv_layers.active
    caras, coords = [], []
    def agregar(ids, origen):
        puntos = {m.loops[j].vertex_index: tuple(uv.data[j].uv)
                  for p in origen for j in p.loop_indices}
        caras.append(ids)
        coords.extend(puntos[v] for v in ids)

    i = 0
    while i < len(m.polygons):
        p = m.polygons[i]
        if p.loop_total == 80:
            agregar(tuple(reversed(sorted(p.vertices)[::4])),[p])
            i += 1
            continue
        a = min(p.vertices)
        n = p.vertices[0]-a
        assert n in (7,80)
        if n == 80:
            indices = list(range(0,80,4))
            niveles = [0,1]
        else:
            radio = (m.vertices[a].co-m.vertices[a+3].co).length/2
            indices = [0,2,4,6] if radio > .16 else [0,2,5]
            niveles = [0,1,2] if radio > .16 else [0,2]
        for j,k in zip(niveles,niveles[1:]):
            for x,y in zip(indices,indices[1:]+[0]):
                ids = (a+k*n+x,a+k*n+y,a+j*n+y,a+j*n+x)
                agregar(ids,[m.polygons[i+fila*n+col] for fila in (j,k-1)
                             for col in (x,(y-1)%n)])
        i += n
        if n == 7:
            i += n
            agregar(tuple(a+x for x in indices),[m.polygons[i]])
            agregar(tuple(a+14+x for x in reversed(indices)),[m.polygons[i+1]])
            i += 2
    ids = sorted({v for cara in caras for v in cara})
    mapa = {v:k for k,v in enumerate(ids)}
    geo = bpy.data.meshes.new(o.name+' | juego')
    geo.from_pydata([m.vertices[v].co for v in ids],[],[tuple(mapa[v] for v in c) for c in caras])
    assert not geo.validate() and len(coords) == len(geo.loops)
    capa = geo.uv_layers.new(name=uv.name)
    for d,co in zip(capa.data,coords):
        d.uv = co
    geo.materials.append(o.active_material)
    geo.update()
    o.data = geo


def exterior():
    salida = base.with_name('Jezero-Comedor-juego-v20.blend')
    assert base.stem.endswith('-v19') and not salida.exists()
    for i in range(4):
        estratos(bpy.data.objects['Jezero_Estrato'+str(i)])
    bpy.context.view_layer.update()
    medir()
    bpy.ops.wm.save_as_mainfile(filepath=str(salida),compress=True)


def interfaces():
    salida = base.with_name('Jezero-Comedor-juego-v21.blend')
    assert base.stem.endswith('-v20') and not salida.exists()
    nombres = ['Vestíbulo_Goma','Lavado_Titanio','Sonda_Manta']
    nombres.extend('Hoja '+lado+'_'+tono for lado in ('este','oeste') for tono in ('Goma','Aluminio'))
    maestro = base.with_name('Jezero-Comedor-cultivo-v17.blend')
    with bpy.data.libraries.load(str(maestro)) as (src,dst):
        assert set(nombres) <= set(src.meshes)
        dst.meshes = nombres.copy()
    for nombre,m in zip(nombres,dst.meshes):
        o = bpy.data.objects[nombre]
        m.materials.clear()
        m.materials.append(o.active_material)
        if 'Jezero_Luz' in m.uv_layers:
            m.uv_layers.remove(m.uv_layers['Jezero_Luz'])
        o.data = m
    bpy.context.view_layer.update()
    medir()
    bpy.ops.wm.save_as_mainfile(filepath=str(salida),compress=True)


def vistas():
    s = bpy.context.scene
    s.cycles.samples = 12
    for nombre, ojo, foco, lente, frame in [
        ('mesa',None,None,None,1),
        ('hoja',(5.86,-9.085,1.468),(5.79,-9.39,1.317),48,1),
        ('ventana',(6.23,-1.22,1.34),(4,11,.83),21,1),
        ('lavado',(3.88,-6.42,2.28),(3.35,-9.41,.967),21,48),
        ('huerto',(9.98,-3.9,1.62),(10,-1.38,1.8),28,1),
    ]:
        s.frame_set(frame)
        if ojo:
            s.camera.location = ojo
            s.camera.rotation_euler = (Vector(foco)-Vector(ojo)).to_track_quat('-Z','Y').to_euler()
            s.camera.data.lens = lente
        s.render.filepath = str(base.parent/f'juego-{nombre}-{base.stem[-3:]}.png')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    if 'vistas' in sys.argv:
        vistas()
    elif base.stem.endswith('-v19'):
        exterior()
    elif base.stem.endswith('-v20'):
        interfaces()
    else:
        construir()
