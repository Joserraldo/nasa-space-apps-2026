"""Prueba A/B del jardín. Ejecutar desde Blender con Jezero v10 abierto."""
from pathlib import Path
from math import sin, pi
import bpy
from mathutils import Vector

base = Path(bpy.data.filepath)
destino = base.with_name('Jezero-Comedor-cultivo-v11.blend')
assert base.name == 'Jezero-Comedor-cultivo-v10.blend' and not destino.exists()
grupo = 'Jardín comestible_'
tonos = ('Salvia', 'Albahaca', 'Lima')


def triangulos():
    return sum(len(o.data.loop_triangles) for o in bpy.context.scene.objects
               if o.type == 'MESH' and not o.hide_render)


def color(nombre):
    return bpy.data.materials[nombre].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]


def atlas():
    # Mismos seis ramales y eje que botanica.hoja, con margen entre bandas.
    imagen = bpy.data.images.new('Nervaduras Jezero', width=512, height=512, alpha=False)
    paleta = list(map(color, tonos))
    vena = color('Nervio')
    pixeles = []
    for y in range(512):
        fila = max(0, min(12, (y-16)/40))
        ancho = .017 + sin(pi*fila/12)**.68 * (.62+.65*fila/12)
        for x in range(512):
            fondo = paleta[min(x//170, 2)]
            d = abs((x%170-85)/23)
            eje = abs(d*ancho/3)/.044
            rama = min(abs(fila-inicio-d) for inicio in (3, 6, 8))/.085
            distancia = min(eje, rama if d < 2 else 100)
            peso = max(0, min(1, (1.22-distancia)*2, (11.15-fila)*6))
            if x%170 < 13 or x%170 > 157:
                peso = 0
            pixeles.extend((a+(b-a)*peso*.9)**(1/2.2) for a,b in zip(fondo,vena))
            pixeles.append(1.)
    imagen.pixels.foreach_set(pixeles)
    imagen.update()
    imagen.pack()
    mat = bpy.data.materials['Salvia'].copy()
    mat.name = 'Jardín | hoja'
    nodos = mat.node_tree
    textura = nodos.nodes.new('ShaderNodeTexImage')
    textura.image = imagen
    textura.location = (-400, 200)
    nodos.links.new(textura.outputs['Color'], nodos.nodes['Principled BSDF'].inputs['Base Color'])
    return mat


def optimizar():
    tubos = bpy.context.scene.objects[grupo+'Nervio']
    puntos = tubos.data.vertices
    assert len(puntos) == 280*132
    # Centro del sexto anillo: la base de varias hojas comparte posición.
    centros = [sum((p.co for p in puntos[i+25:i+30]), Vector())/5 - Vector((0,0,.0006))
               for i in range(0,len(puntos),132)]
    material = atlas()
    for banda, nombre in enumerate(tonos):
        malla = bpy.context.scene.objects[grupo+nombre].data
        assert len(malla.uv_layers) == 0
        activas = {}
        i = cara = hojas = tallos = 0
        while i < len(malla.vertices):
            indices = tuple(v-i for v in malla.polygons[cara].vertices)
            if indices == (5,6,1,0):  # tallo de hierba: tres anillos de cinco
                i += 15
                cara += 12
                tallos += 1
                continue
            assert indices == (1,8,7,0), indices
            centro = malla.vertices[i+38].co
            match = [k for k,p in enumerate(centros) if (p-centro).length < .00001]
            if match:
                assert len(match) == 1
                centros.pop(match[0])
                activas.update((i+j,j) for j in range(91))
            i += 91
            cara += 72
            hojas += 1
        assert cara == len(malla.polygons) and i == len(malla.vertices)
        print(nombre, len(activas)//91, 'de', hojas, 'tallos', tallos)
        uv = malla.uv_layers.new(name='Hoja')
        for loop in malla.loops:
            indice = activas.get(loop.vertex_index,0)
            fila, columna = divmod(indice,7)
            x = 85+(columna-3)*23 if loop.vertex_index in activas else 30
            uv.data[loop.index].uv = ((banda*170+x+.5)/512,(16.5+40*fila)/512)
        malla.materials[0] = material
    assert not centros, len(centros)
    bpy.data.objects.remove(tubos, do_unlink=True)


def comparar(version):
    escena = bpy.context.scene
    cam = escena.camera
    original = cam.matrix_world.copy()
    lente = cam.data.lens
    ruta = escena.render.filepath
    for vista in ('mesa', 'hoja'):
        if vista == 'hoja':
            cam.location = (5.86,-9.085,1.468)
            cam.rotation_euler = (Vector((5.79,-9.39,1.317))-cam.location).to_track_quat('-Z','Y').to_euler()
            cam.data.lens = 48
        escena.render.filepath = str(base.parent/f'ab-{vista}-{version}.png')
        bpy.ops.render.render(write_still=True)
    cam.matrix_world = original
    cam.data.lens = lente
    escena.render.filepath = ruta
    bpy.context.view_layer.update()


antes = triangulos()
assert antes == 531590, antes
optimizar()
assert antes-triangulos() == 66080
bpy.ops.wm.save_as_mainfile(filepath=str(destino))
bpy.ops.wm.open_mainfile(filepath=str(base))
comparar('v10')
bpy.ops.wm.open_mainfile(filepath=str(destino))
assert bpy.data.images['Nervaduras Jezero'].packed_file
assert triangulos() == 465510
print('triangles', antes, triangulos())
comparar('v11')
