"""NW-02. Ejecutar sobre pasaje C3 v6. El eje d crece hacia el fondo del huerto."""
from math import sin, cos, pi, atan2, hypot
from pathlib import Path
from random import Random
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

src = Path(bpy.data.filepath)
assert src.name == 'Jezero-pasaje-C3-v6.blend'
dest = src.with_name('Jezero-NW02-v2.blend')
assert not dest.exists()
scene = bpy.context.scene
scene.frame_set(1)
rng = Random(27)
root = bpy.data.collections.new('NW-02 | Invernadero')
scene.collection.children.link(root)


def section(name):
    group = bpy.data.collections.new('02 | '+name)
    root.children.link(group)
    return group


def at(x,d,z):
    return Vector((8+x,-14.18-d,z))


def place(name,mesh,x,d,z):
    obj = bpy.data.objects.new(name,mesh)
    group.objects.link(obj)
    obj.location = at(x,d,z)
    return obj


parts = {}
def part(name,mat,x,d,z,w,l,h,b=.006,axis=None):
    key = mat,w,l,h,b,axis
    if key not in parts:
        bm = bmesh.new()
        if axis:
            bmesh.ops.create_cone(bm,cap_ends=True,segments=24,radius1=w,radius2=w,depth=h)
        else:
            bmesh.ops.create_cube(bm,size=1)
            for v in bm.verts:
                v.co = (w*v.co.x,l*v.co.y,h*v.co.z)
        if b:
            bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(b,.4*min(w,l,h)),
                            segments=2 if b>.01 else 1,affect='EDGES')
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        mesh.materials.append(mat)
        parts[key] = mesh
    obj = place(name,parts[key],x,d,z)
    if axis=='x':
        obj.rotation_euler.y = pi/2
    if axis=='d':
        obj.rotation_euler.x = pi/2
    return obj


def tube(name,m,x,d,z,r,h,axis='z'):
    return part(name,m,x,d,z,r,r,h,.002,axis)


def span(name,m,a,c,d,width,thick):
    x,z = a
    dx,dz = c[0]-x,c[1]-z
    o = part(name,m,x+dx/2,d,z+dz/2,hypot(dx,dz),width,thick,.004)
    o.rotation_euler.y = -atan2(dz,dx)


ivory,metal,deck,ink,green,gold,lit,cyan,copper = [
    bpy.data.materials['C3 | '+n] for n in
    ('Marfil','Aluminio','Piso','Grafito','Salvia','Cosecha','Luz de techo','Guía','Funda cobre')]
glass = bpy.data.materials.new('NW-02 | Laminado solar')
glass.use_nodes = True
nodes = glass.node_tree.nodes
link = glass.node_tree.links.new
mix = nodes.new('ShaderNodeMixShader')
mix.inputs[0].default_value = .065
link(nodes.new('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[1])
coat = nodes.get('Principled BSDF')
coat.inputs['Base Color'].default_value = (.14,.32,.44,1)
coat.inputs['Roughness'].default_value = .18
link(coat.outputs[0],mix.inputs[2])
link(mix.outputs[0],nodes.get('Material Output').inputs[0])

group = section('Horizonte sur')
for original in list(scene.objects):
    if original.name.startswith('Jezero_') and original.type=='MESH':
        other = original.copy()
        group.objects.link(other)
        other.rotation_euler.z += pi
        other.location = (16,-16,-.03)

group = section('Estructura y paso')
part('Subsuelo',ink,0,4,-.092,12,8,.104,0)
for i in range(8):
    d = i+.5
    part('Vía del carro',deck,0,d,-.02,1.68,.997,.04,.002)
    for s in (-1,1):
        part('Marca de retorno',gold,s*.575,d,.0005,.016,.946,.001,0)
        part('Perfil',metal,s*.86,d,-.02,.036,.996,.04)
        for j in range(3):
            part('Piso técnico',deck,s*(1.732+j*1.706),d,-.02,1.699,.993,.04,.003)
        for j in range(8):
            part('Drenaje',ink,s*.967,d-.42+.12*j,.001,.125,.029,.002,0)
for s in (-1,1):
    part('Mamparo de enlace',ivory,s*3.6,.055,1.50,4.8,.11,3)
    part('Jamba',ink,s*1.17,.09,1.25,.13,.18,2.5,.022)
    part('Baliza',cyan,s*1.17,.184,1.57,.034,.009,.62)
    part('Antepecho',ivory,s*5.92,4,.48,.16,8,.96)
    part('Protección',ink,s*5.81,4,.17,.075,8,.34)
    part('Marco posterior',ivory,s*3.67,7.94,.48,4.66,.12,.96)
part('Dintel',ivory,0,.06,2.75,2.4,.12,.50)
part('Junta superior',ink,0,.09,2.49,2.34,.18,.08)
part('Espina de servicio',deck,0,7.93,1.5,2.68,.14,3)
profile = [(-5.92,.96),(-5.92,1.85),(-5.03,2.71),(-3.86,3.04),
           (3.86,3.04),(5.03,2.71),(5.92,1.85),(5.92,.96)]
for a,c in zip(profile,profile[1:]):
    span('Paño laminado',glass,a,c,4,7.98,.018)
    for i in range(5):
        span('Costilla',ivory,a,c,i*2,.14,.15)
        span('Junta de compresión',ink,a,c,i*2,.052,.161)
for x,z in profile[1:-1]:
    part('Larguero',metal,x,4,z,.09,8,.09)
for s in (-1,1):
    # Vidrio en testero, recortado en el contorno de la cubierta.
    mesh = bpy.data.meshes.new('Testero')
    outline = [(1.34,.96),(5.92,.96),(5.92,1.85),(5.03,2.71),(3.86,3.04),(1.34,3.04)]
    mesh.from_pydata([(s*x,0,z) for x,z in outline],[],[tuple(range(6))])
    mesh.materials.append(glass)
    place('Testero',mesh,0,7.96,0)
    for x,h in [(1.36,3),(3.84,3),(5.03,2.71)]:
        part('Montante',ivory,s*x,7.94,(h+.96)/2,.105,.15,h-.96)
    for x in (1.07,3.31):
        part('Carril de potencia',ink,s*x,4,2.93,.1,7.96,.11)
        tube('Alimentación',copper,s*x,4,2.862,.013,7.92,'d')
    for d in (1,3,5,7):
        for x in (1.07,3.31):
            tube('Suspensión',metal,s*x,d,2.74,.023,.29)
        part('Disipador',ink,s*2.19,d,2.57,2.45,.26,.102,.028)
        part('Luz de cultivo',lit,s*2.19,d,2.515,2.30,.203,.012)
        lamp = bpy.data.lights.new('Cultivo','AREA')
        lamp.shape, lamp.size, lamp.size_y, lamp.energy = 'RECTANGLE',2.25,.2,54
        place('Luz de cultivo',lamp,s*2.19,d,2.50)

# Rosetas compartidas con UV del atlas aprobado, nervio central en relieve.
def lettuce(k):
    verts,faces,uv = [],[],[]
    for j in range(13):
        angle = 2.4*j+.32*k
        for i in range(8):
            t = i/7
            r = (.042+j*.011)*t**1.18
            for side in (-1,-.5,0,.5,1):
                w = side*.08*(.07+sin(pi*t)**.46)*rng.uniform(.89,1.12)
                z = (.22-.006*j)*sin(t*(1.5+.113*j))+.026*side**2*sin(pi*t)+.006*sin(4*i+j)*side
                verts.append((r*cos(angle)-w*sin(angle),r*sin(angle)+w*cos(angle),z))
                uv.append(((170*((k+j)%3)+85.5+69*side)/512,(16.5+480*t)/512))
                n = len(verts)-1
                if i and side!=-1:
                    faces.append((n-6,n-1,n,n-5))
    m = bpy.data.meshes.new('Roseta')
    m.from_pydata(verts,[],faces)
    layer = m.uv_layers.new(name='Hoja')
    for loop in m.loops:
        layer.data[loop.index].uv = uv[loop.vertex_index]
    for face in m.polygons:
        face.use_smooth = True
    m.materials.append(bpy.data.materials['Jardín | hoja'])
    return m


heads = [lettuce(k) for k in range(3)]
def plant(x,d,z,size):
    o = place('Lechuga',rng.choice(heads),x,d,z)
    o.scale = (size,)*3
    o.rotation_euler.z = rng.random()*2*pi


group = section('Cultivo y cosecha')
for s in (-1,1):
    for row,x in enumerate((1.73,4.31)):
        x *= s
        for bay,d in enumerate((2.28,5.49)):
            for y in (d-1,d+1):
                part('Pie',ink,x,y,.10,1.28,.28,.2,.035)
                part('Apoyo',metal,x,y,.33,1.13,.17,.26,.025)
            part('Cuba',ivory,x,d,.597,1.53,2.73,.29,.055)
            part('Junta',ink,x,d,.743,1.54,2.74,.056,.018)
            part('Borde',green,x,d,.786,1.55,2.75,.05,.016)
            part('Bandeja',deck,x,d,.814,1.46,2.66,.02)
            part('Asa',gold if not row and not bay else metal,x,d-1.391,.63,.41,.065,.078,.022)
            for j in range(7):
                part('Respiradero',ink,x-.56+.044*j,d-1.366,.61,.018,.006,.089)
                for i in range(4):
                    px,py = x+(i-1.5)*.355,d+(j-3)*.37
                    tube('Cestillo',ink,px,py,.837,.075,.026)
                    plant(px,py,.847,(1.09-.31*row-.15*bay)*rng.uniform(.88,1.08))
        for a,m in [(-.14,green),(.14,metal)]:
            tube('Circuito bajo bandeja',m,x+a,3.965,.37,.033,7.31,'d')
            for y in (1.6,4.81):
                tube('Derivación',m,x+a,y,.414,.035,.092)
            tube('Acople',ink,x+a,7.62,.42,.047,.15)
            tube('Subida',m,x+a,7.62,.516,.034,.14)

group = section('Filtración y semilleros')
for s in (-1,1):
    for a,z,m in [(-.14,.58,green),(.14,.64,metal)]:
        tube('Colector',m,s*2.155+a/2,7.62,z,.038,4.31+s*a,'x')
    for x in (2.36,4.33):
        for j in (-1,1):
            part('Bastidor',ink,s*x+j*.83,7.36,1.15,.075,.5,2.30)
        for z in (.75,1.22,1.69,2.16):
            part('Semillero',ivory,s*x,7.36,z,1.61,.54,.13,.017)
            part('Luz de vivero',lit,s*x,7.35,z-.071,1.48,.38,.014)
            if z<2:
                for j in range(7):
                    plant(s*x+(j-3)*.218,7.35,z+.062,.45)
    part('Gabinete',ivory,s*.94,7.59,1.41,.56,.52,2.66,.058)
    for z in (1.1,1.79,2.48):
        part('Registro',deck,s*.94,7.318,z,.46,.032,.59,.015)
        for j in range(5):
            part('Filtro',ink,s*.94,7.298,z-.16+.048*j,.34,.017,.021)
        part('Testigo',cyan,s*.94,7.296,z+.19,.14,.016,.02)
    tube('Entrada',metal,s*.45,7.52,2.78,.052,.44)
tube('Reserva',green,0,7.42,1.39,.50,2.04)
for z in (.19,2.57):
    tube('Tapa',ivory,0,7.42,z,.559,.38)
for z in (.4,2.37):
    tube('Abrazadera',metal,0,7.42,z,.536,.079)
part('Escala de agua',ink,0,6.92,1.39,.24,.06,1.76,.022)
part('Nivel',cyan,0,6.883,1.16,.06,.021,1.16)
for i in range(16):
    part('División',ivory,.071,6.886,.62+i*.102,.063 if i%5==0 else .032,.014,.012)

group = section('Estación de riego')
for s in (-1,1):
    part('Zócalo de enlace',deck,3.62*s,.132,.16,4.77,.055,.32)
    part('Canalización',deck,3.68*s,.136,2.27,4.6,.052,.36,.016)
    for a,m,z in [(-.14,green,2.19),(.14,metal,2.35)]:
        tube('Línea de riego',m,3.68*s,.213,z,.047,4.58,'x')
        for x in (1.73,4.31):
            tube('Ramal',m,s*x+a,.31,(z+.37)/2,.036,z-.37)
            for h in (.37,1.07,1.97,z):
                tube('Racor',ink,s*x+a,.31,h,.054,.073)
            tube('Unión',m,s*x+a,.26,z,.048,.13,'d')
        for x in (1.45,2.34,3.68,4.96,5.68):
            tube('Brida',ink,s*x,.213,z,.058,.054,'x')
    for x in (1.73,4.31):
        part('Bandeja de mantenimiento',deck,s*x,.18,1.38,.56,.12,1.33,.04)
        part('Consola de válvula',ivory,s*x,.33,1.46,.49,.25,.63,.036)
        part('Indicador',ink,s*x,.46,1.58,.39,.022,.26,.009)
        for i in range(6):
            part('Caudal',cyan if i<4 else deck,s*x-.137+.055*i,.476,1.58,.036,.011,.084)
        for a,m in [(-.1,gold),(.1,green)]:
            tube('Mando',ink,s*x+a,.47,1.304,.079,.05,'d')
            tube('Selector',m,s*x+a,.519,1.304,.059,.052,'d')
            part('Índice',ivory,s*x+a,.546,1.328,.012,.004,.044)
    for x in (2.95,5.35):
        part('Panel',ivory,s*x,.154,1.19,1.46,.085,1.61,.038)
        for i in range(9):
            part('Retorno de aire',deck,s*x,.201,1.29+.056*i,1.08,.014,.025)
        part('Tirador',metal,s*x,.215,1.068,.38,.057,.048)

# Añadir un prólogo al movimiento sin desplazar los fotogramas de descarga.
cart = scene.objects['Traslado']
wheels = [w for w in cart.children_recursive if w.name.startswith('Neumático')]
assert len(wheels)==4
scene.frame_start = -95
for f in range(-95,1):
    t = (f+95)/96
    distance = 3.61*(1-t*t*(3-2*t))
    cart.location.y = -12.79-distance
    cart.keyframe_insert(data_path='location',frame=f)
    for wheel in wheels:
        wheel.rotation_euler.x = distance/.068
        wheel.keyframe_insert(data_path='rotation_euler',frame=f)
scene.frame_set(-95)
cam = scene.camera
cam.location = at(.28,.21,1.46)
cam.rotation_euler = (at(-.46,6.8,1.23)-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens = 16
scene.render.resolution_x,scene.render.resolution_y = 1440,810
scene.render.image_settings.file_format = 'PNG'
scene.render.filepath = str(dest.with_suffix('.png'))
scene.cycles.samples = 16
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
scene = bpy.context.scene
cart = scene.objects['Traslado']
wheels = [w for w in cart.children_recursive if w.name.startswith('Neumático')]
assert len(wheels)==4 and all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
vertices,faces = [],[]
for obj in scene.objects:
    if obj.type!='MESH' or obj.hide_render or obj in cart.children_recursive:
        continue
    start = len(vertices)
    vertices.extend(obj.matrix_world@v.co for v in obj.data.vertices)
    faces.extend(tuple(start+i for i in p.vertices) for p in obj.data.polygons)
room = BVHTree.FromPolygons(vertices,faces)
sides = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
for f in range(-95,2):
    scene.frame_set(f)
    center = cart.matrix_world.translation
    box = [(center.x+x,center.y+y,z) for x in (-.405,.405) for y in (-.30,.30) for z in (.025,1.30)]
    assert not room.overlap(BVHTree.FromPolygons(box,sides)),f
    for w in wheels:
        pos = w.matrix_world.translation
        contacts = [room.ray_cast(pos+Vector((0,i,.001)),(0,0,-1),.08)[0] for i in (-.004,0,.004)]
        assert any(p and abs(pos.z-p.z-.068)<.001 for p in contacts),(f,pos)
print('NW02: 97 fotogramas, 4 apoyos, corredor despejado')
scene.frame_set(-95)
bpy.ops.render.render(write_still=True)
cam = scene.camera
cam.location = at(-.46,4.25,1.43)
cam.rotation_euler = (at(.25,-.65,1.12)-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens = 21
scene.render.filepath = str(dest.with_name(dest.stem+'-pasaje.png'))
bpy.ops.render.render(write_still=True)
