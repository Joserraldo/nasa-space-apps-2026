"""Recuperar contornos del maestro v17 en la variante de juego v22."""
from math import exp, pi, sin, sqrt
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import juego

base = Path(bpy.data.filepath)
salida = base.with_name('Jezero-Comedor-juego-v23.blend')
assert base.stem == 'Jezero-Comedor-juego-v22' and not salida.exists()
tonos = ('Salvia','Albahaca','Lima')


def atlas():
    """Tres bandas con degradado, nervaduras curvadas y relieve en espacio tangente."""
    mat = bpy.data.materials['Jardín | hoja']
    arbol = mat.node_tree
    shader = arbol.nodes['Principled BSDF']
    colores = [bpy.data.materials[t].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]
               for t in tonos]
    pixels, alturas, normales = [], [], []
    for y in range(512):
        t = min(1,max(0,(y-16)/480))
        for x in range(512):
            u = (x%170-85)/69
            d = abs(u)
            eje = exp(-(d/.043)**2)
            rama = min(abs(t-inicio-.12*d-.16*d*d-.012*u) for inicio in (.18,.35,.52,.67,.8))
            vena = max(eje,.57*exp(-(rama/.008)**2)*max(0,1-d**2))
            vena *= min(1,(1-t)*9,max(0,(1-d)*6))
            alturas.append(vena+.13*(1-min(1,d)))
            luz = .77+.29*t+.12*min(1,d)+.04*sin(16*t+3*u)+.022*sin(51*t-14*d)
            color = colores[min(x//170,2)]
            for c,extra in zip(color,(.18,.20,.043)):
                pixels.append(min(1,max(0,c*luz+extra*vena))**(1/2.2))
            pixels.append(1.)
    for i,h in enumerate(alturas):
        dx = alturas[i-1]-alturas[(i+1)%len(alturas)]
        dy = alturas[i-512]-alturas[(i+512)%len(alturas)]
        k = .5/sqrt(1+dx*dx+dy*dy)
        normales.extend((.5+k*dx,.5+k*dy,.5+k,1.))
    for nombre,datos in [('Botánica | pigmento',pixels),('Botánica | relieve',normales)]:
        imagen = bpy.data.images.new(nombre,width=512,height=512,alpha=False)
        if datos is normales:
            imagen.colorspace_settings.name = 'Non-Color'
        imagen.pixels.foreach_set(datos)
        imagen.update()
        imagen.pack()
        if datos is pixels:
            arbol.nodes['Image Texture'].image = imagen
        else:
            tex = arbol.nodes.new('ShaderNodeTexImage')
            tex.location = (-680,-180)
            tex.image = imagen
            normal = arbol.nodes.new('ShaderNodeNormalMap')
            normal.location = (-340,-180)
            normal.inputs['Strength'].default_value = .48
            arbol.links.new(tex.outputs['Color'],normal.inputs['Color'])
            arbol.links.new(normal.outputs['Normal'],shader.inputs['Normal'])
    return mat


def recuperar(obj, fuente, mat):
    hidro = obj.name.startswith('Hidroponia_')
    ancho = 5 if hidro else 3
    banda = tonos.index(obj.name.split('_')[1])
    puntos, caras, uv, suaves = [], [], [], []
    i = hojas = 0
    while i < len(fuente.polygons):
        p = fuente.polygons[i]
        a = min(p.vertices)
        if tuple(v-a for v in p.vertices) != (1,ancho+1,ancho,0):
            if not hidro:
                # Conservar los tallos del jardín y el anclaje original de cada hoja.
                inicio = len(puntos)
                puntos.extend(v.co.copy() for v in fuente.vertices[a:a+15])
                uv.extend([((banda*170+26)/512,.06)]*15)
                for q in fuente.polygons[i:i+12]:
                    caras.append(tuple(inicio+v-a for v in q.vertices))
                    suaves.append(q.use_smooth)
                i += 12
            else:
                i += 1
            continue
        filas = (0,2,4,6,7) if hidro else (0,2,4,6,9,11,12)
        anterior = None
        fase = 1.91*hojas+banda
        for r in filas:
            t = r/filas[-1]
            centro = fuente.vertices[a+r*ancho+ancho//2].co
            inicio = len(puntos)
            punta = not hidro and r == 12
            for lado in ((0,) if punta else (-1,0,1)):
                original = fuente.vertices[a+r*ancho+(lado+1)*(ancho//2)].co
                co = centro+(original-centro)*(1+.045*sin(fase+5*t+lado))
                co.z += sin(pi*t)*(.0025*sin(fase)+.0016*lado*sin(fase+6*t))
                puntos.append(co)
                uv.append(((banda*170+85.5+69*lado)/512,(16.5+480*t)/512))
            if anterior is not None:
                for j in range(2):
                    b = anterior+j
                    caras.append((b+1,inicio,b) if punta else (b+1,inicio+j+1,inicio+j,b))
                    suaves.append(True)
            anterior = inicio
        i += filas[-1]*(ancho-1)
        hojas += 1
    m = bpy.data.meshes.new(obj.name+' | v23')
    m.from_pydata(puntos,[],caras)
    assert not m.validate() and all(p.area>0 for p in m.polygons)
    m.polygons.foreach_set('use_smooth',suaves)
    capa = m.uv_layers.new(name='Hoja')
    for l in m.loops:
        capa.data[l.index].uv = uv[l.vertex_index]
    m.materials.append(mat)
    m.update()
    obj.data = m
    return hojas


assert juego.medir() == 102743
material = atlas()
objetos = [bpy.data.objects[g+'_'+t] for g in ('Hidroponia','Jardín comestible') for t in tonos]
maestro = base.with_name('Jezero-Comedor-cultivo-v17.blend')
with bpy.data.libraries.load(str(maestro)) as (src,dst):
    dst.meshes = [o.data.name.removesuffix(' | juego') for o in objetos]
cuentas = [recuperar(o,m,material) for o,m in zip(objetos,dst.meshes)]
print('Hojas',cuentas,flush=True)
assert sum(cuentas[:3]) == 396 and sum(cuentas[3:]) == 472
bpy.context.view_layer.update()
total = juego.medir()
assert 103000 <= total <= 108000
bpy.ops.wm.save_as_mainfile(filepath=str(salida),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(salida))
assert juego.medir() == total
assert all(bpy.data.images[n].packed_file for n in ('Botánica | pigmento','Botánica | relieve','Jezero_Luz'))
assert sum(o.get('lightmap') == 'Jezero_Luz' for o in bpy.context.scene.objects) == 52
print('Verificada v23',total,flush=True)
