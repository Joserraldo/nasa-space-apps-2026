"""Estudio de llegada a Jezero 07, en una copia de la v30."""
from math import pi
from pathlib import Path
import sys
import bpy
import bmesh
from mathutils import Vector

base = Path(bpy.data.filepath)
assert base.name == 'Jezero-Comedor-juego-v30.blend'
crossing = 'v4' in sys.argv
inspection = crossing or 'v3' in sys.argv
revision = 'v4b' if crossing else 'v3' if inspection else 'v2b'
dest = base.with_name(f'Jezero-pasaje-C3-{revision}.blend')
assert not dest.exists()
scene = bpy.context.scene
group = bpy.data.collections.new('C3 | Pasaje de la cosecha')
scene.collection.children.link(group)

# El bloque cerámico optimizado une el cierre con los dos laterales.
bpy.data.objects['Vestíbulo_Ceramica'].hide_render = True
bpy.data.objects['Vestíbulo_Ceramica'].hide_set(True)
def open_back(suffix):
    o = bpy.data.objects['Vestíbulo_'+suffix]
    bm = bmesh.new()
    bm.from_mesh(o.data)
    back = set()
    for v in bm.verts:
        if v in back or (o.matrix_world @ v.co).y > -11.88:
            continue
        stack = [v]
        while stack:
            p = stack.pop()
            if p not in back:
                back.add(p)
                stack.extend(e.other_vert(p) for e in p.link_edges)
    assert back and max((o.matrix_world @ v.co).y for v in back) < -11.84
    bmesh.ops.delete(bm, geom=list(back), context='VERTS')
    o.data = o.data.copy()
    bm.to_mesh(o.data)
    bm.free()
open_back('Goma')


def inset_threshold(name, start, end, height):
    obj = bpy.data.objects[name]
    obj.data = obj.data.copy()
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    world = obj.matrix_world
    inv = world.inverted()
    # Solo la isla de la placa; el titanio incluye también las jambas.
    seed = next(v for v in bm.verts if abs((world@v.co).y+end)<.01
                and abs((world@v.co).z)<.002)
    plate = {seed}
    stack = [seed]
    while stack:
        v = stack.pop()
        for e in v.link_edges:
            other = e.other_vert(v)
            if other not in plate:
                stack.append(other)
                plate.add(other)
    assert all(-.001 < (world@v.co).z < .019 for v in plate)
    for v in plate:
        p = world@v.co
        t = (p.y+start)/(start-end)
        p.y = -9.98+t*.303 if name=='Vestíbulo_Aluminio' else -9.676+t*.262
        p.z += .0001-height
        if name=='Paso Jezero_Titanio':
            p.z -= .00245*t
        v.co = inv@p
    bm.to_mesh(obj.data)
    bm.free()


if crossing:
    inset_threshold('Vestíbulo_Aluminio',9.935,9.675,.018)
    inset_threshold('Paso Jezero_Titanio',9.678,9.414,.0182)
for name in ('Hoja oeste', 'Hoja este'):
    door = bpy.data.objects[name]
    door.location.x = 1.108 if name == 'Hoja este' else -1.108
    door.keyframe_insert(data_path='location', frame=1)


def material(name, color, metal=0, emission=0):
    m = bpy.data.materials.new('C3 | '+name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value = (*color, 1)
    p['Metallic'].default_value = metal
    p['Roughness'].default_value = .38
    if emission:
        p['Emission Color'].default_value = (*color, 1)
        p['Emission Strength'].default_value = emission
    return m


cream = material('Marfil', (.72,.68,.56), .16)
steel = material('Aluminio', (.32,.36,.38), .72)
deck = material('Piso', (.115,.145,.166), .38)
dark = material('Grafito', (.024,.046,.06), .28)
sage = material('Salvia', (.08,.30,.25), .32)
amber = material('Cosecha', (.98,.42,.064), .28)
light = material('Luz de techo', (1,.89,.72), emission=5)
signal = material('Guía', (.23,.93,.87), emission=2.6)
power = material('Funda cobre', (.49,.105,.032), .18)
rubber = material('Elastómero', (.013,.019,.023))
for mat, scale, depth in [(deck,170,.0016),(steel,300,.0006),(cream,240,.00035)]:
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    noise = nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    link(nodes.new('ShaderNodeTexCoord').outputs['Object'],noise.inputs['Vector'])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Distance'].default_value = depth
    bump.inputs['Strength'].default_value = .48
    link(noise.outputs['Fac'],bump.inputs['Height'])
    link(bump.outputs['Normal'],nodes.get('Principled BSDF').inputs['Normal'])


def block(name, mat, x, y, z, w, d, h, radius=.009, angle=0):
    geo = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co.x *= w
        v.co.y *= d
        v.co.z *= h
    bm.to_mesh(geo)
    bm.free()
    obj = bpy.data.objects.new(name, geo)
    group.objects.link(obj)
    obj.location = (8+x,-y,z)
    obj.rotation_euler.y = angle
    geo.materials.append(mat)
    if radius:
        mod = obj.modifiers.new('Canto','BEVEL')
        mod.width = min(radius,.45*min(w,d,h))
        mod.segments = 3
    return obj


def lamp(y, z, watts, size):
    data = bpy.data.lights.new('Difusor C3','AREA')
    data.energy, data.size = watts, size
    obj = bpy.data.objects.new('Difusor C3',data)
    group.objects.link(obj)
    obj.location = (8,-y,z)


def cylinder(name,mat,x,y,z,r,depth,axis='X'):
    geo = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm,cap_ends=True,segments=32,radius1=r,radius2=r,depth=depth)
    for v in bm.verts:
        if axis=='X':
            v.co.x,v.co.z = v.co.z,-v.co.x
        elif axis=='Y':
            v.co.y,v.co.z = v.co.z,-v.co.y
    bm.to_mesh(geo)
    bm.free()
    obj = bpy.data.objects.new(name,geo)
    group.objects.link(obj)
    geo.materials.append(mat)
    obj.location = (8+x,-y,z)
    bevel = obj.modifiers.new('Radio','BEVEL')
    bevel.width = min(.004,depth*.15,r*.18)
    bevel.segments = 2
    return obj


def cable(mat,r,points):
    curve = bpy.data.curves.new('Tendido','CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = r
    curve.bevel_resolution = 2
    curve.use_fill_caps = True
    path = curve.splines.new('BEZIER')
    path.bezier_points.add(len(points)-1)
    for p,(x,y,z) in zip(path.bezier_points,points):
        p.co = (8+x,-y,z)
        p.handle_left_type = p.handle_right_type = 'AUTO'
    curve.materials.append(mat)
    group.objects.link(bpy.data.objects.new('Línea | '+mat.name,curve))


def inspection_panel():
    # El hueco ocupa el espesor del registro, sin invadir el pasillo.
    block('Fondo de registro',dark,-1.128,12.38,1.59,.012,.48,.64)
    for side in (-1,1):
        block('Costado',deck,-1.096,12.38+side*.22,1.59,.052,.04,.64)
        block('Testero',deck,-1.096,12.38,1.59+side*.30,.052,.40,.04)
        block('Marco vertical',cream,-1.061,12.38+side*.172,1.59,.018,.075,.566,.005)
        block('Marco horizontal',cream,-1.061,12.38,1.59+side*.226,.018,.269,.114,.005)
        block('Junta',rubber,-1.064,12.38+side*.129,1.59,.01,.011,.338)
        block('Junta',rubber,-1.064,12.38,1.59+side*.163,.01,.247,.012)
    for i,mat in enumerate((rubber,power)):
        y = 12.32+i*.085
        outlet = 12.29+i*.135
        cable(mat,.012,[(-1.085,y,1.87),(-1.085,y,1.739),
                        (-1.09,outlet,1.676),(-1.09,outlet,1.624)])
        cylinder('Borne',steel,-1.09,outlet,1.612,.019,.034,'Z')
        block('Módulo',deck,-1.099,outlet,1.544,.046,.089,.108)
        block('Testigo',signal,-1.074,outlet,1.563,.004,.048,.009)
        block('Conector',steel,-1.09,outlet,1.48,.035,.046,.028)
        cable(mat,.01,[(-1.09,outlet,1.469),(-1.09,outlet,1.423),
                       (-1.09,outlet,1.31)])
    glass = bpy.data.materials.new('C3 | Visor')
    glass.use_nodes = True
    nodes = glass.node_tree.nodes
    mix = nodes.new('ShaderNodeMixShader')
    mix.inputs[0].default_value = .09
    links = glass.node_tree.links
    links.new(nodes.new('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[1])
    links.new(nodes.get('Principled BSDF').outputs[0],mix.inputs[2])
    links.new(mix.outputs[0],nodes.get('Material Output').inputs[0])
    block('Visor sellado',glass,-1.063,12.38,1.59,.004,.247,.314,.001)
    block('Cierre lateral',dark,-1.047,12.546,1.59,.012,.027,.079)


block('Base',dark,0,13.08,-.05,2.48,2.2,.06)
block('Plafón',cream,0,13.08,2.54,2.48,2.2,.12)
for y in (12.255,12.805,13.355,13.905):
    block('Losa antideslizante',deck,0,y,-.01,1.38,.546,.02,.003)
    for s in (-1,1):
        block('Perfil de borde',steel,.708*s,y,-.01,.028,.546,.02,.002)
        block('Canal de retorno',rubber,.814*s,y,-.015,.18,.546,.01)
        for i in range(18):
            block('Rejilla',steel,.814*s,y-.255+i*.03,-.005,.176,.016,.01,.002)
        block('Guardapié',deck,1.054*s,y,-.01,.294,.546,.02,.003)
        for dy in (-.222,.222):
            cylinder('Cierre',steel,.64*s,y+dy,.0005,.014,.001,'Z')
            block('Ranura',dark,.64*s,y+dy,.0013,.015,.003,.0006)
        block('Guía de piso',amber,.575*s,y,.0004,.016,.524,.0008)
        block('Luz rasante',signal,.948*s,y,.001,.022,.225,.002)
for y in (12.53,13.63):
    block('Canal',dark,0,y,2.454,.74,.94,.052,.025)
    block('Luminaria',light,0,y,2.415,.58,.82,.028)
    lamp(y,2.397,27,.75)
    for s in (-1,1):
        block('Derivación',dark,s*.61,y,2.43,.145,.17,.10,.022)
        cylinder('Prensaestopa',steel,s*.516,y,2.435,.03,.05)
        cylinder('Alimentación',rubber,s*.43,y,2.435,.015,.125)
lamp(11.03,2.42,23,1.35)
block('Luz umbral',light,0,11.03,2.468,.47,1.36,.024)
for side in (-1,1):
    s = side
    block('Revestimiento',cream,s*1.124,11.08,1.24,.108,1.66,2.48)
    block('Protección inferior',deck,s*1.047,11.085,.124,.046,1.61,.248,.012)
    block('Perfil de rodapié',steel,s*1.018,11.085,.234,.012,1.59,.024)
    for y in (10.65,11.49):
        block('Luz de cortesía',signal,s*1.021,y,.087,.008,.274,.026)
        block('Borde de rodadura',amber,s*.575,y,.001,.016,.798,.001)
        block('Canal lateral',dark,s*.897,y,.002,.133,.787,.003)
        for j in range(26):
            block('Lama',steel,s*.897,y-.375+.03*j,.004,.125,.015,.003,.001)
    block('Piel',dark,1.235*s,13.015,1.24,.08,2.33,2.48)
    for y in (12.44,13.60):
        block('Panel',cream,s*1.164,y,1.24,.06,1.15,2.47,.026)
        block('Zócalo',deck,s*1.044,y,.155,.105,1.14,.34,.015,s*.48)
        for i in range(7):
            block('Retorno',dark,s*1.015,y+.119*(i-3),.18,.017,.069,.14,.005,s*.48)
        block('Cornisa',cream,s*.999,y,2.33,.15,1.15,.49,.018,-s*.78)
        block('Baliza',signal,s*.937,y,2.28,.014,1.04,.035,.004,-s*.78)
        block('Banda',sage,s*1.128,y,.88,.014,1.15,.14)
        block('Pasamanos',steel,s*1.038,y,.88,.055,1.10,.056,.024)
        for dy in (-.45,.45):
            block('Anclaje',dark,s*1.089,y+dy,.88,.065,.06,.07)
    for y in (11.925,13.02,14.115):
        block('Cuaderna',steel,s*1.11,y,1.24,.1,.078,2.48)
    # Canal superior y dos ramales: luminarias y accionamiento de puerta.
    block('Caja de distribución',deck,s*.64,14.09,2.39,.29,.17,.18,.018)
    block('Accionamiento',steel,s*.615,11.999,2.394,.22,.102,.148,.016)
    for i,mat in enumerate((rubber,power,dark)):
        x = s*(.565+.045*i)
        for a,b in ((12.05,12.445),(12.615,13.545),(13.715,14.005)):
            cable(mat,.016,[(x,a,2.422),(x,(a+b)/2,2.414),(x,b,2.422)])
    for y in (12.24,13.03,13.86):
        block('Soporte de mazo',steel,s*.61,y,2.393,.176,.035,.015)
        for x in (.528,.692):
            block('Espárrago',steel,s*x,y,2.44,.012,.035,.086)
    block('Conducto dintel',dark,s*.60,11.04,2.456,.08,1.67,.048)
    block('Toma umbral',steel,s*.418,11.04,2.46,.366,.069,.04)
    # Distribuidor mural accesible desde el pasillo y cableado protegido.
    if inspection and s<0:
        inspection_panel()
    else:
        block('Registro',deck,s*1.103,12.38,1.59,.066,.48,.64,.028)
        block('Tapa',cream,s*1.061,12.38,1.59,.018,.419,.566,.009)
        block('Cierre de tapa',dark,s*1.047,12.50,1.6,.012,.037,.108)
    block('Toma de cornisa',deck,s*1.033,12.3625,2.157,.144,.212,.09,.015,-s*.78)
    for dy in (-.17,.17):
        for z in (1.357,1.823):
            cylinder('Tornillo',steel,s*1.048,12.38+dy,z,.011,.008)
    for i,mat in enumerate((rubber,power)):
        y = 12.32+i*.085
        cylinder('Racor',steel,s*1.085,y,1.934,.03,.048,'Z')
        cylinder('Pasacables',steel,s*1.008,y,2.112,.032,.061,'Z')
        cylinder('Sello',rubber,s*1.008,y,2.081,.026,.019,'Z')
        cable(mat,.017,[(s*1.085,y,1.958),(s*1.085,y,1.989),
                        (s*1.014,y,2.045),(s*1.008,y,2.079)])
    block('Carril',dark,s*1.111,13.60,1.77,.047,.99,.21,.02)
    for i,mat in enumerate((steel,sage)):
        z = 1.725+i*.09
        cylinder('Conducción',mat,s*1.062,13.59,z,.028,.94,'Y')
        for y in (13.105,13.38,13.81,14.075):
            cylinder('Abrazadera',steel,s*1.062,y,z,.037,.041,'Y')
            block('Pletina',dark,s*1.102,y,z,.062,.04,.068)
    for y in (13.075,14.105):
        block('Paso estanco',deck,s*1.077,y,1.77,.116,.06,.233)
    for y in (12.45,13.59):
        block('Defensa',deck,s*1.107,y,.49,.056,1.026,.244,.018)
        block('Nervio',steel,s*1.071,y,.49,.018,.952,.05)
    block('Indicador',signal,s*.985,11.953,1.56,.038,.042,.58)
    block('Marco',dark,s*1.025,11.92,1.24,.104,.092,2.48)
    corner = bpy.data.meshes.new('Cartela')
    corner.from_pydata([(8+s*x,-11.913,z) for x,z in
                        ((.592,2.48),(1.094,2.48),(1.094,1.978))],[],[(0,1,2)])
    corner.materials.append(deck)
    plate = bpy.data.objects.new('Cartela',corner)
    group.objects.link(plate)
    plate.modifiers.new('Espesor','SOLIDIFY').thickness = .018
    block('Chaflán',dark,s*.875,11.92,2.243,.16,.092,.503,.012,-s*pi/4)
block('Dintel',dark,0,11.92,2.40,2.04,.092,.16)
block('Señal',amber,0,11.971,2.395,.56,.016,.135)
# Pictograma de un cuenco humeante en el dintel, sin texto fijo.
for j in range(6):
    block('Cuenco',dark,0,11.981,2.352+j*.008,.058+j*.019,.005,.008,0)
for x in (-.035,0,.035):
    block('Vapor',dark,x,11.981,2.433,.009,.005,.035,.002,.17)

# La misma caja de la misión encaja en un carrito bajo; no duplicar la cosecha.
cy = 12.79
fixed = set(group.objects)
load = []
for o in scene.objects:
    if o.name.startswith('Caja_'):
        m = o.matrix_world.copy()
        m.translation += Vector((-1.48,2.12-cy,-.012))
        o.parent = None
        o.matrix_world = m
        load.append(o)
block('Bandeja',steel,0,cy,.846,.794,.505,.044,.02)
block('Carro',sage,0,cy,.755,.765,.48,.138,.032)
block('Bastidor',dark,0,cy,.173,.76,.48,.074,.022)
wheels = []
for s in (-1,1):
    for dy in (-.188,.188):
        block('Montante',steel,s*.327,cy+dy,.448,.046,.046,.476,.014)
        x,y = s*.327,cy+dy
        for dx in (-.034,.034):
            block('Horquilla',steel,x+dx,y,.101,.009,.051,.094)
        cylinder('Eje',steel,x,y,.068,.012,.089)
        wheels.append(cylinder('Neumático',rubber,x,y,.068,.068,.052))
        for dx in (-.027,.027):
            cylinder('Llanta',steel,x+dx,y,.068,.042,.004)
            mark = block('Marca de giro',amber,x+dx*1.1,y,.098,.0018,.009,.014)
            mark.parent = wheels[-1]
            mark.location = (dx*1.1,0,.03)
    block('Tope',amber,s*.372,cy,.892,.032,.466,.048)
    block('Apoyo',steel,s*.347,cy+.262,.861,.036,.046,.18)
    block('Unión',steel,s*.347,cy+.245,.788,.036,.075,.036)
block('Empuñadura',dark,0,cy+.262,.96,.736,.056,.056,.025)
block('Asa',amber,0,cy+.262,.96,.44,.059,.059,.026)

cart = bpy.data.objects.new('Traslado',None)
group.objects.link(cart)
for obj in list(set(group.objects)-fixed)+load:
    if obj != cart and obj.parent is None:
        obj.parent = cart
if crossing:
    scene.frame_end = 96
    # Apoyo por eje sobre la transición de 2,45 mm hacia la cubierta.
    from math import atan2
    def level(y):
        if y>9.98:
            return .0001 if y<11.98 else 0
        if y>9.676:
            return .0001
        if y>9.414:
            return .0001-.00245*(9.676-y)/.262
        return -.0029

    pivot = Vector((8,-cy,.068))
    for part in cart.children:
        part.location -= pivot
    # Parada en la primera losa, antes de la junta transversal de y=-8,74.
    trajectory = [(i+1,3.8*(i/95)**2*(3-2*i/95)) for i in range(96)]
else:
    trajectory = [(1,0),(48,2.14)]
for frame,distance in trajectory:
    if crossing:
        front, rear = level(cy-distance-.188), level(cy-distance+.188)
        cart.location = pivot+Vector((0,distance,(front+rear)/2))
        cart.rotation_euler.x = atan2(front-rear,.376)
        cart.keyframe_insert(data_path='rotation_euler',frame=frame)
    else:
        cart.location.y = distance
    cart.keyframe_insert(data_path='location',frame=frame)
    for wheel in wheels:
        wheel.rotation_euler.x = -distance/.068
        wheel.keyframe_insert(data_path='rotation_euler',frame=frame)
scene.frame_set(1)

cam = scene.camera
cam.location = (8,-13.94,1.50)
cam.rotation_euler = (Vector((8,-9.8,1.18))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens = 16
scene.render.resolution_x,scene.render.resolution_y = 1440,900
scene.render.filepath = str(dest.with_suffix('.png'))
scene.render.image_settings.file_format = 'PNG'
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(dest))
scene = bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
assert abs(bpy.data.objects['Hoja este'].location.x-1.108)<.001
assert abs(bpy.data.objects['Hoja oeste'].location.x+1.108)<.001
deps = bpy.context.evaluated_depsgraph_get()
for x in (7.58,8,8.42):
    for z in (.07,.49,1.29,1.5):
        hit,point,_,_,obj,_ = scene.ray_cast(deps,Vector((x,-12.4,z)),Vector((0,1,0)),distance=3.2)
        assert not hit,(obj.name,point)
print('PASO: 12 rayos libres a través del umbral')
rollers = [o for o in bpy.data.objects['Traslado'].children if o.name.startswith('Neumático')]
assert len(rollers)==4
floors = [o for o in scene.objects if o.name.startswith(('Losa antideslizante','Vestíbulo_Titanio'))]
if crossing:
    floors.extend(bpy.data.objects[n] for n in ('Vestíbulo_Aluminio','Paso Jezero_Titanio','Piso_Cubierta'))
for frame in (range(1,97) if crossing else (1,24,48)):
    scene.frame_set(frame)
    deps = bpy.context.evaluated_depsgraph_get()
    for wheel in rollers:
        center = wheel.matrix_world.translation
        levels = []
        for floor in floors:
            world = floor.matrix_world
            inv = world.inverted()
            # El neumático salva juntas estrechas; comprobar su arco inferior.
            for mm in (range(-12,13) if crossing else (0,)):
                origin = center+Vector((0,mm/1000,0))
                hit,p,_,_ = floor.ray_cast(inv@origin,inv.to_3x3()@Vector((0,0,-1)),depsgraph=deps)
                if hit:
                    levels.append((world@p).z+(.068**2-(mm/1000)**2)**.5-.068)
        assert levels and abs(center.z-max(levels)-.068)<.001,(frame,center,levels)
        displacement = bpy.data.objects['Traslado'].location.y+(cy if crossing else 0)
        assert abs(wheel.rotation_euler.x*.068+displacement)<.001
    if frame in (1,24,48,96):
        print('RODADURA',frame,displacement)
if crossing:
    assert all(w.matrix_world.translation.y > -9.414 for w in rollers)
    print('CRUCE: 384 apoyos y giros verificados')
scene.frame_set(1)
bpy.ops.render.render(write_still=True)
scene.frame_set(69 if crossing else 48)
cam = scene.camera
cam.location = (8.49,-14.05,1.34)
cam.rotation_euler = (Vector((7.83,-11.55,.96))-cam.location).to_track_quat('-Z','Y').to_euler()
if crossing:
    cam.location = (8.79,-10.95,.36)
    cam.rotation_euler = (Vector((7.94,-9.66,.25))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath = str(dest.with_name(f'pasaje-{revision}-piso.png'))
bpy.ops.render.render(write_still=True)
