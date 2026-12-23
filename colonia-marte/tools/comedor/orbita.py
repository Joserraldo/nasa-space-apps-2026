"""Galería orbital de Jezero. Derivar de brote3d-v2 conservando vía y carro."""
from math import pi, sin, cos
from pathlib import Path
import sys
import bpy
from mathutils import Vector

src = Path(bpy.data.filepath)
assert src.parent.name == 'brote3d-v2'
out = src.parents[1]/sys.argv[-1]
out.mkdir(exist_ok=False)
s = bpy.context.scene
s.frame_set(1)
s.camera = s.objects['Brote pasaje']
old = bpy.data.collections['C3 | Pasaje de la cosecha']
group = bpy.data.collections.new('Órbita | Galería de Jezero')
s.collection.children.link(group)
ivory,steel,blue,light = [s.objects[n].active_material for n in ('Panel','Pasamanos','Baliza','Luminaria')]
ink,honey,brass,mint = [bpy.data.materials['Brote | '+k] for k in ('Tinta','Nata','Calabaza','Menta')]
glass = bpy.data.materials['NW-02 | Laminado solar']
for o in list(s.objects):
    x,y,z = o.matrix_world.translation
    if o.parent or o.type not in ('MESH','CURVE'):
        continue
    if o.name.startswith('Línea | C3') or o.name in ('Cartela','Cartela.001') or (
        -14.25<y<-10.19 and 6.55<x<9.45 and z>.01 and (o.name in old.objects or o.name.startswith(('Cartela','Cuenco','Vapor')))):
        o.hide_render = True
        o.hide_set(True)

def obj(name,data,m):
    o = bpy.data.objects.new(name,data)
    group.objects.link(o)
    data.materials.append(m)
    return o

def solid(name,points,faces,m,r=.004):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points,[],faces)
    o = obj(name,mesh,m)
    mod = o.modifiers.new('Borde pulido','BEVEL')
    mod.width,mod.segments = r,3
    return o

def box(name,x,y,z,w,d,h,m,r=.008):
    points = [(a*w/2,b*d/2,c*h/2) for c in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    o = solid(name,points,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)],m,min(r,.45*min(w,d,h)))
    o.location = (8+x,-y,z)
    return o

def u(w,h,r):
    q = [(w,0),(w,h-r)]
    for i in range(1,25):
        a = pi*i/48
        q.append((w-r+r*cos(a),h-r+r*sin(a)))
    return q+[(-x,z) for x,z in reversed(q)]

def arch(name,y,d,w,h,r,t,m,bevel=.006):
    a,b = u(w,h,r),u(w+t,h+t,r+t)
    pts = [(8+x,-y+dy,z) for (x,z),(xx,zz) in zip(a,b)
           for x,z,dy in [(x,z,-d/2),(xx,zz,-d/2),(xx,zz,d/2),(x,z,d/2)]]
    faces = [(3,2,1,0),tuple(range(len(pts)-4,len(pts)))]
    for i in range(0,len(pts)-4,4):
        for j in range(4):
            k = (j+1)%4
            faces.append((i+j,i+k,i+k+4,i+j+4))
    return solid(name,pts,faces,m,bevel)

def text(words,x,y,z,width,m,side=0):
    f = bpy.data.curves.new(words,'FONT')
    f.font = bpy.data.fonts['Trebuchet MS Bold']
    f.align_x = f.align_y = 'CENTER'
    f.body,f.extrude = words,.001
    o = obj(words,f,m)
    o.location = (8+x,-y,z)
    o.rotation_euler = (pi/2,0,-side*pi/2)
    bpy.context.view_layer.update()
    o.scale = (width/o.dimensions.x,)*3
    return o

# Bóveda continua con ventanas estructurales, costillas de unión y luz indirecta.
spans = [(13.105,14.065),(12.183,12.955),(10.355,11.7375)]
for start,end in spans:
    y,d = (start+end)/2,end-start
    shell = arch('Bóveda',y,d,1.17,2.49,.62,.07,ivory)
    for v in shell.data.vertices:
        if v.co.z<.01:
            v.co.z = 1.855
    shell.data.update()
    for side in (-1,1):
        def wall(name,x,z,w,h,m,r=.008):
            return box(name,side*x,y,z,w,d,h,m,r)
        # Hueco de 0.88 m entre juntas. El calzo perimetral reserva 0.4 mm.
        box('Laminado panorámico',side*1.195,y,1.39,.025,d-.0848,.8792,glass)
        wall('Módulo de servicio',1.192,.45,.112,.90,ivory)
        wall('Alféizar',1.181,.916,.125,.032,steel)
        wall('Burlete inferior',1.195,.941,.071,.018,ink)
        wall('Burlete superior',1.195,1.8425,.071,.025,ink)
        for k in (-1,1):
            box('Jamba del laminado',side*1.195,y+k*(d/2-.021),1.39,.071,.042,.88,ink)
            box('Anclaje del pasamanos',side*1.087,y+k*(d/2-.107),.88725,.098,.045,.0765,steel,.013)
        box('Pasamanos de nogal',side*1.054,y,.9545,.065,d-.116,.058,brass,.026)
        wall('Línea de retorno',1.127,.756,.018,.125,ink)
        wall('Guía cálida',1.115,.796,.006,.009,light)
        wall('Protección de carro',1.111,.193,.05,.38,steel,.02)
        wall('Pie de luz',1.083,.062,.006,.021,blue)
        wall('Faja superior',.693,2.455,.17,.012,ink)
        wall('Difusor oculto',.688,2.442,.083,.014,light)
        wall('Soporte de canal',.637,2.471,.019,.020,steel)
        for k in range(-3,4):
            box('Punto de vidrio',side*1.1819,y+k*.079,1.19,.001,.016,.006,honey)
        for k in range(10):
            box('Retorno de aire',side*1.081,y-.24+k*.052,.235,.012,.021,.139,ink).rotation_euler.x = -.3
    box('Espina',0,y,2.482,.30,d,.016,steel)
    for x in (-.126,.126):
        box('Filete',x,y,2.47,.008,d,.009,honey)

for y in (14.14,13.03,10.28):
    arch('Costilla',y,.15,1.018,2.345,.53,.218,ivory,.023)
    arch('Junta',y,.085,.987,2.314,.499,.032,ink)
    arch('Ribete',y,.026,.978,2.305,.49,.009,light,.002)

# Garganta del mamparo: la banda luminosa dibuja el contorno de la abertura.
arch('Collar',11.84025,.2055,.864,2.12,.55,.39,ink,.035)
arch('Porcelana',12.063,.24,.894,2.15,.58,.36,ivory,.035)
arch('Latón',12.19,.019,.916,2.172,.602,.024,brass)
arch('Luz de atraque',12.116,.049,.851,2.107,.537,.046,light)
arch('Umbral azul',11.848,.08,.844,2.10,.53,.024,blue)
box('Friso',0,12.078,2.303,1.18,.224,.294,ink,.092)
for side in (-1,1):
    box('Aleta',side*.51,12.19,2.299,.074,.012,.012,honey)
    box('Nicho',side*1.045,12.187,1.322,.212,.045,.393,ink,.052)
    box('Lector',side*1.045,12.212,1.379,.131,.011,.124,steel,.03)
    box('Confirmación',side*1.045,12.221,1.371,.073,.008,.013,blue)
    text('C03' if side==1 else 'NW02',side*1.045,12.212,1.221,.124,honey)
    for i in range(3):
        box('Muesca',side*1.041,12.187,.515+i*.045,.107,.014,.014,steel).rotation_euler.y = side*.26

# Conservar el símbolo que verá el niño en la caja y la gaveta.
for o in s.objects:
    if not o.parent and o.name.startswith(('Cuenco','Vapor','Cartela')) and -12<o.location.y<-11.991 and o.name not in old.objects:
        o.hide_render = False
        o.hide_set(False)
        o.location += Vector((.052,-.202,-.096))
sign = s.objects['Galley']
sign.location = (.068+8,-12.192,2.305)
sign.scale *= .84
sign.data.space_character = 1.17

for i,y in enumerate((12.53,13.63,11.03)):
    lamp = s.objects['Difusor C3'+('' if not i else f'.00{i}')]
    lamp.location = (7.31,-y,2.431)
    lamp.data.shape = 'RECTANGLE'
    lamp.data.size,lamp.data.size_y = .085,.71 if i!=2 else 1.18
    lamp.data.energy *= .43
    twin = lamp.copy()
    group.objects.link(twin)
    twin.location.x = 8.69

def paint(name,rgb,strength):
    m = ink.copy()
    m.name = name
    nodes = m.node_tree.nodes
    ramp = next(n.color_ramp for n in nodes if n.type=='VALTORGB')
    for k,stop in zip((.78,1.12),ramp.elements):
        stop.color = (*[k*v for v in rgb],1)
    inputs = nodes['Principled BSDF'].inputs
    inputs['Emission Color'].default_value = (*rgb,1)
    inputs['Emission Strength'].default_value = strength
    return m

dust = paint('Regolito del patio',(.45,.145,.083),.47)
clay = paint('Arcilla',(.44,.185,.158),.62)
shade = paint('Crestas',(.265,.117,.171),.72)
for side in (-1,1):
    # Fachada opaca del comedor, al otro lado del patio. Liberar las hojas.
    for j in range(6):
        x = side*(3.10+j*.79)
        box('Casete de fachada',x,10.092,1.275,.779,.044,2.47,steel,.019)
        box('Banda protectora',x,10.119,1.12,.779,.010,.157,ink)
        box('Cinta de atraque',x,10.126,1.17,.779,.004,.013,honey)
        box('Junta de casete',x+side*.365,10.119,1.803,.023,.01,1.18,ivory)
        if j in (0,5):
            text('C03',x,10.116,1.565,.41,honey)
        if j==5:
            box('Remate de esquina',x+side*.43,10.106,1.275,.076,.072,2.47,ivory,.024)
    # Patio exterior entre ambos módulos. Talud continuo y crestas asimétricas.
    verts,faces = [],[]
    for i in range(71):
        x = 1.21+i*.49
        for j in range(81):
            y = 12+(j-40)*.53
            a = .18*sin(1.28*y+side*x)+.1*cos(2.1*x+y*3)
            b = max(0,min(1,(x-7)/6))
            h = -.74+a+b*(2.1+1.1*sin(.31*y+side)+.53*cos(.69*x+.41*y))
            verts.append((8+side*x,-y,h))
            if i and j:
                q = len(verts)-1
                faces.append((q-82,q-81,q,q-1)[::-side])
    floor = solid('Ladera',verts,faces,dust)
    floor.modifiers.clear()
    floor.data.materials.append(shade)
    floor.data.materials.append(clay)
    for poly in floor.data.polygons:
        poly.material_index = 1 if poly.center.z>.45 else 2 if poly.center.z>-.22 else 0
    for i in range(12):
        x = 3.1+i*.29
        y = 12.4+1.24*sin(i*3.1+side*.63)
        r = .11+.12*(1+sin(i*1.82))
        box('Piedra',side*x,y,-.56,r*2.5,r*1.7,r*1.8,clay if i%3 else shade,.11).rotation_euler.z = i
    # Juntas de servicio a la vista detrás del laminado, conectadas a las costillas.
    # Circuito exterior continuo debajo del antepecho; racores en los pilares.
    for z,r,m in [(.69,.032,steel),(.79,.016,brass)]:
        box('Retorno térmico',side*1.32,12.21,z,r*2,3.86,r*2,m,r)
    for y in (10.28,11.92,13.03,14.14):
        box('Toma de retorno',side*1.298,y,.74,.148,.073,.235,steel,.026)
    for i in range(3):
        for a in (-1,1):
            box('Sentido de marcha',side*1.115,12.82-i*.091,.741+a*.013,.006,.04,.009,honey).rotation_euler.x = a*.68
    text('NW 02    /    C 03',side*1.117,13.515,.741,.37,honey,side)

# Una foto pequeña, encajada bajo la pinza del lector, con el primer brote.
art = ivory.copy()
art.name = 'Postal de Nia'
nodes = art.node_tree.nodes
link = art.node_tree.links.new
tex = nodes.new('ShaderNodeTexImage')
tex.image = bpy.data.images.load(str(src.parents[1]/'brote.png'))
tex.image.pack()
split,pair = nodes.new('ShaderNodeSeparateXYZ'),nodes.new('ShaderNodeCombineXYZ')
link(nodes.new('ShaderNodeTexCoord').outputs['Generated'],split.inputs[0])
for a,b in [('X','X'),('Z','Y')]:
    link(split.outputs[a],pair.inputs[b])
link(pair.outputs[0],tex.inputs[0])
shader = nodes['Principled BSDF']
for k in ('Base Color','Emission Color'):
    link(tex.outputs[0],shader.inputs[k])
shader.inputs['Emission Strength'].default_value = .36
for name,y,z,w,h,m in [('Postal',12.187,1.005,.183,.148,honey),('Recuerdo',12.191,1.015,.165,.104,art)]:
    box(name,-1.047,y-.002,z-.243,w,.004,h,m).rotation_euler.y = -.079
box('Clip',-1.047,12.192,.834,.054,.014,.028,steel)

cam = s.camera.copy()
cam.data = s.camera.data.copy()
cam.name = 'Órbita lateral'
group.objects.link(cam)
cam.location = (7.5,-13.68,1.4)
cam.rotation_euler = (Vector((9.17,-12.96,1.325))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens = 18
dest = out/'Orbita.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s = bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
graph = bpy.context.evaluated_depsgraph_get()
sign = s.objects['Galley'].evaluated_get(graph)
mesh = sign.to_mesh()
mesh.calc_loop_triangles()
points = [sign.matrix_world@t.center for t in mesh.loop_triangles if t.normal.z>.9]
sign.to_mesh_clear()
blocked = set()
for y in (-14.34,-13.9,-13.5,-13,-12.5):
    for z in (1.15,1.36,1.56,1.75):
        eye = Vector((8,y,z))
        for p in points:
            delta = p-eye
            hit,_,_,_,o,_ = s.ray_cast(graph,eye,delta.normalized(),distance=delta.length-.002)
            if hit:
                blocked.add(o.name)
print('VISIBILIDAD',len(points)*20,blocked)
cart = s.objects['Traslado']
gaps = []
for f in range(1,150):
    s.frame_set(f)
    for o in cart.children_recursive:
        if o.type!='MESH':
            continue
        bounds = [o.matrix_world@Vector(v) for v in o.bound_box]
        if max(p.y for p in bounds)<-14.24 or min(p.y for p in bounds)>-10.20:
            continue
        assert max(p.z for p in bounds)<1.56
        gaps.append(.844-max(abs(p.x-8) for p in bounds))
print('HOLGURA',min(gaps))
assert min(gaps)>0
s.frame_set(1)
exec(Path(__file__).with_name('auditar_orbita.py').read_text('utf8'))
for name,key in [('pasaje','Brote pasaje'),('lateral','Órbita lateral')]:
    s.camera = s.objects[key]
    s.render.filepath = str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
