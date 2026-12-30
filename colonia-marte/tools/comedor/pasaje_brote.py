"""C3: despejar la línea de visión al dintel y vestir el paso de la cosecha."""
import bpy
import sys
from pathlib import Path
from math import pi, sin, cos
from mathutils import Vector

base = Path(bpy.data.filepath)
assert base.name == 'Primera-cosecha.blend'
out = base.parents[1]/sys.argv[-1]
out.mkdir(exist_ok=False)
dest = out/base.name
s = bpy.context.scene
s.frame_set(1)
s.camera = s.objects['Brote pasaje']
ink,cream,gold,green = [bpy.data.materials['Brote | '+k] for k in ('Tinta','Nata','Calabaza','Menta')]
metal = s.objects['Canal'].active_material
white = s.objects['Tapa'].active_material
lit = s.objects['Luminaria'].active_material
collection = bpy.data.collections.new('C3 | Diario de cosecha')
s.collection.children.link(collection)

def add(name,data,p,material):
    o = bpy.data.objects.new(name,data)
    collection.objects.link(o)
    o.location = p
    data.materials.append(material)
    return o

def block(name,p,dims,mat,r=.003):
    a,b,c = [v/2 for v in dims]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x,y,z) for z in (-c,c) for x,y in [(-a,-b),(a,-b),(a,b),(-a,b)]],
                     [],[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)])
    o = add(name,mesh,p,mat)
    bevel = o.modifiers.new('Canto','BEVEL')
    bevel.width,bevel.segments = min(r,min(dims)*.44),3
    return o

def caption(p,words,width,mat):
    curve = bpy.data.curves.new(words,'FONT')
    curve.body = words
    curve.font = bpy.data.fonts['Trebuchet MS Bold']
    curve.align_x = curve.align_y = 'CENTER'
    curve.extrude = .001
    o = add(words,curve,p,mat)
    o.rotation_euler = (pi/2,0,pi/2 if p[0]<8 else -pi/2)
    bpy.context.view_layer.update()
    o.scale = (width/o.dimensions.x,)*3
    return o

def dial(name,x,y,z,r,d,mat):
    mesh = bpy.data.meshes.new(name)
    n = 40
    mesh.from_pydata([(u,r*cos(i*2*pi/n),r*sin(i*2*pi/n)) for u in (-d/2,d/2) for i in range(n)],
                     [],[tuple(reversed(range(n))),tuple(range(n,n*2))]+
                     [(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
    return add(name,mesh,(x,y,z),mat)

def sight(scene):
    graph = bpy.context.evaluated_depsgraph_get()
    sign = scene.objects['Galley'].evaluated_get(graph)
    mesh = sign.to_mesh()
    mesh.calc_loop_triangles()
    targets = [sign.matrix_world@t.center for t in mesh.loop_triangles if t.normal.z>.9]
    sign.to_mesh_clear()
    assert targets
    blocked = {}
    for y in (-14.34,-13.9,-13.5,-13,-12.5):
        for z in (1.15,1.36,1.56,1.75):
            eye = Vector((8,y,z))
            for target in targets:
                delta = target-eye
                hit,_,_,_,o,_ = scene.ray_cast(graph,eye,delta.normalized(),distance=delta.length-.002)
                if hit:
                    blocked[o.name] = blocked.get(o.name,0)+1
    print('VISIBILIDAD',20*len(targets),blocked)
    return blocked

before = sight(s)
for suffix in ('','.001'):
    tray = s.objects['Canal'+suffix]
    light = s.objects['Luminaria'+suffix]
    lamp = s.objects['Difusor C3'+suffix]
    y = tray.location.y
    tray.hide_render = light.hide_render = True
    tray.hide_set(True)
    light.hide_set(True)
    for side in (-1,1):
        x = 8+side*.392
        block('Carril de luz',(x,y,2.452),(.188,.762,.056),metal,.014)
        block('Ópalo',(x,y,2.418),(.118,.664,.012),lit)
        for dy in (-.345,.345):
            block('Retén',(x,y+dy,2.418),(.14,.019,.012),gold)
        if side == -1:
            lamp.location.x = x
            lamp.data.shape = 'RECTANGLE'
            lamp.data.size,lamp.data.size_y = .118,.664
            lamp.data.energy *= .5
        else:
            twin = lamp.copy()
            collection.objects.link(twin)
            twin.location.x = x
    block('Junta entre paneles',(8,y,2.477),(.018,1.095,.006),metal)

# Cuadro eléctrico: leyenda de los ramales y comprobación de servicio.
block('Leyenda',(6.951,-12.38,1.814),(.006,.25,.071),ink)
caption((6.9545,-12.38,1.814),'DC   /   02',.186,cream)
for j,y in enumerate((-12.425,-12.29)):
    block('Ficha de circuito',(6.951,y,1.36),(.006,.104,.052),green if j else gold)
    caption((6.9545,y,1.36),'B' if j else 'A',.021,ink)
for x in (6.915,9.085):
    for y,color in [(-12.32,green),(-12.405,gold)]:
        dial('Anillo de unión',x,y,1.972,.021,.013,color).rotation_euler.y = pi/2

# Manómetro del actuador, escala e indicador mecánico en la otra tapa.
y,z = -12.339,1.639
for x,r,d,m in [(9.042,.115,.02,metal),(9.029,.101,.006,cream),(9.015,.013,.017,ink)]:
    dial('Presión de línea',x,y,z,r,d,m)
for i in range(21):
    a = -.67+i*.224
    block('Escala',(9.024,y+.085*cos(a),z+.085*sin(a)),(.003,.018 if i%5==0 else .009,.005),
          green if 7<=i<=13 else gold if i>=17 else ink).rotation_euler.x = a
block('Aguja',(9.019,y-.016,z+.033),(.005,.012,.082),ink).rotation_euler.x = .45
caption((9.023,y,z-.041),'bar',.046,ink)
caption((9.051,-12.35,1.806),'AIR   /   01',.217,ink)
for j in range(5):
    block('Rejilla de tapa',(9.049,-12.364,1.391+j*.021),(.006,.218,.009),metal)
for j in (-1,1):
    block('Bisagra',(9.043,-12.174,1.59+j*.147),(.027,.032,.093),metal)

# Portarretratos sujetos con imanes, fuera del recorrido de las manos.
art = white.copy()
art.name = 'C3 | La primera semilla'
nodes,links = art.node_tree.nodes,art.node_tree.links
image = nodes.new('ShaderNodeTexImage')
image.image = bpy.data.images.load(str(base.parents[1]/'brote.png'))
image.image.pack()
coords = nodes.new('ShaderNodeTexCoord')
split = nodes.new('ShaderNodeSeparateXYZ')
pair = nodes.new('ShaderNodeCombineXYZ')
links.new(coords.outputs['Generated'],split.inputs[0])
for a,b in [('Y','X'),('Z','Y')]:
    links.new(split.outputs[a],pair.inputs[b])
links.new(pair.outputs[0],image.inputs[0])
shader = nodes.get('Principled BSDF')
for k in ('Base Color','Emission Color'):
    links.new(image.outputs[0],shader.inputs[k])
shader.inputs['Emission Strength'].default_value = .29
for x,y,z,w in [(6.93,-11.1,1.52,.89)]:
    block('Marco de corcho',(x+.009,y,z),(.018,w,w*.72),ink)
    block('Papel',(x+.02,y,z),(.004,w*.96,w*.69),cream)
    block('El primer brote',(x+.023,y,z+.033*w),(.002,w*.91,w*.569),art)
    for side in (-1,1):
        dial('Imán',x+.028,y+side*w*.39,z+.301*w,.023*w,.008,gold if side==1 else green)
    caption((x+.0225,y,z-.296*w),'SOL 01    /    NIA',w*.43,ink)

# Marcas de estatura fechadas al lado del registro.
for i in range(19):
    length = .122 if i%5==0 else .045
    block('Estatura',(6.867,-12.91+length/2,1.08+i*.04),(.002,length,.005),metal)
for i,(height,word) in enumerate([(1.28,'Leo'),(1.48,'Luna')]):
    block('Cinta',(6.869,-12.675,height),(.005,.19,.067),[green,gold][i])
    caption((6.872,-12.675,height),word,.106,ink)

# Un tramo del seguimiento del cultivo en la pared opuesta.
block('Diario',(9.058,-11.08,1.51),(.024,1.07,.51),ink,.01)
caption((9.045,-11.08,1.672),'Our first harvest',.71,cream)
for j in range(3):
    y = -11.08-.32*(j-1)
    block('Tarjeta',(9.042,y,1.428),(.008,.274,.277),cream)
    block('Tierra',(9.035,y,1.352),(.006,.181,.026),gold)
    block('Tallo',(9.035,y,1.39+.019*j),(.006,.012,.052+.038*j),ink)
    for k in range(2+j):
        side = (-1)**k
        leaf = dial('Hoja',9.031,y+side*.039,1.403+.029*k,.043,.006,green)
        leaf.scale.z = .5
        leaf.rotation_euler.x = .55*side
    dial('Imán',9.033,y,1.546,.014,.01,gold)

cam = s.camera.copy()
cam.data = s.camera.data.copy()
cam.name = 'Cámara del diario'
collection.objects.link(cam)
cam.location = (7.56,-12.98,1.51)
cam.rotation_euler = (Vector((9.05,-12.08,1.56))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens = 25
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s = bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
sight(s)
for name,key in [('pasaje','Brote pasaje'),('diario','Cámara del diario')]:
    s.camera = s.objects[key]
    assert s.camera.type == 'CAMERA'
    s.render.filepath = str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
