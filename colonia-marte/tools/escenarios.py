"""Maquetas de Jezero. Blender -b --factory-startup -P tools/escenarios.py -- interiores|exteriores."""
import bpy
import json
import random
import sys
from math import pi, sin, cos, radians, atan2
from mathutils import Vector
from pathlib import Path

root = Path(__file__).resolve().parents[1]
layouts = root/'data/layouts'
base = root/'docs/capturas/comedor/laboratorio/Jezero-C3-vidrio-v3.blend'
out = root/'docs/capturas/escenarios/v1'
out.mkdir(parents=True, exist_ok=True)
white, dark, blue, green, orange, glow, cyan, metal = range(8)
names = ['Marfil','Grafito','Piso','Salvia','Cosecha','Luz de techo','Guía','Aluminio']


def start(key):
    global s, mats, cache, group, dest
    dest = out/(key+'.blend')
    assert not dest.exists(),dest
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.name = key
    with bpy.data.libraries.load(str(base)) as (library,data):
        data.materials = ['Amanecer | C3 | '+n for n in names]
        data.worlds = library.worlds[:1]
    mats = data.materials
    assert all(mats)
    s.world = data.worlds[0]
    s.render.engine = 'CYCLES'
    s.cycles.samples = 5
    s.cycles.max_bounces = 3
    s.cycles.use_denoising = True
    s.view_settings.view_transform = 'Standard'
    s.render.resolution_x,s.render.resolution_y = 960,540
    s.render.resolution_percentage = 100
    s.unit_settings.system = 'METRIC'
    cache = {}
    section('Estructura')


def section(name):
    global group
    group = bpy.data.collections.new(name)
    s.collection.children.link(group)


def part(name,m,x,y,z,a,b,c,angle=0,n=0):
    key = m,a,b,c,n
    if key not in cache:
        mesh = bpy.data.meshes.new(name)
        ring = [(cos(2*pi*i/n),sin(2*pi*i/n)) for i in range(n)] if n else [(-1,-1),(1,-1),(1,1),(-1,1)]
        k = len(ring)
        verts = [(u*a/2,v*b/2,w*c/2) for w in (-1,1) for u,v in ring]
        faces = [tuple(reversed(range(k))),tuple(range(k,2*k))]
        faces += [(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]
        mesh.from_pydata(verts,[],faces)
        mesh.materials.append(mats[m])
        cache[key] = mesh
    o = bpy.data.objects.new(name,cache[key])
    group.objects.link(o)
    o.location = x,y,z
    o.rotation_euler.z = angle
    if min(a,b,c)>.025:
        bevel = o.modifiers.new('Borde','BEVEL')
        bevel.width = min(.115,min(a,b,c)*.21)
        bevel.segments = 3
    return o


def rod(name,m,a,b,d):
    vec = Vector(b)-Vector(a)
    o = part(name,m,*((Vector(a)+Vector(b))/2),d,d,vec.length,n=12)
    o.rotation_euler = vec.to_track_quat('Z','Y').to_euler()
    return o


def light(p,t,power,color,size,kind='AREA'):
    data = bpy.data.lights.new('Luz',kind)
    data.energy,data.color = power,color
    if kind=='AREA':
        data.size = size
    obj = bpy.data.objects.new('Luz',data)
    group.objects.link(obj)
    obj.location = p
    obj.rotation_euler = (Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()


def finish(eye,focus,lens):
    camera = bpy.data.objects.new('Vista',bpy.data.cameras.new('Vista'))
    group.objects.link(camera)
    camera.location = eye
    camera.rotation_euler = (Vector(focus)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    camera.data.lens = lens
    s.camera = camera
    s.render.filepath = str(dest.with_suffix('.png'))
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(dest))
    scene = bpy.context.scene
    assert scene.camera and scene.world and len(scene.objects)>20
    bpy.ops.render.render(write_still=True)
    print('JEZERO',scene.name,len(scene.objects),flush=True)


def bench(x,y,w,m=green):
    part('Base',dark,x,y,.37,w-.22,.66,.74)
    part('Frente',m,x,y-.34,.4,w-.38,.06,.48)
    part('Tirador',metal,x,y-.385,.57,w*.32,.04,.038)
    part('Encimera',white,x,y,.8,w,.88,.12)


def seat(x,y):
    part('Pie',dark,x,y,.2,.45,.45,.4,n=12)
    part('Asiento',green,x,y,.47,.72,.68,.18)
    part('Respaldo',green,x,y-.28,.82,.73,.16,.72)
    part('Costura',orange,x,y-.37,.99,.45,.02,.04)


def display(x,y,z,w=1):
    part('Consola',metal,x,y,z,w,.12,w*.63)
    part('Visor',dark,x,y-.07,z,w*.91,.035,w*.53)
    for i,h in enumerate((.09,.17,.13,.24,.28,.21,.31)):
        part('Registro',cyan if i<5 else glow,x+(i-3)*w*.10,y-.094,z+w*(h/2-.17),w*.061,.016,w*h)


def door(x,y,m):
    for w,d,h,col in [(2.34,.16,2.54,dark),(2.12,.22,2.38,metal),(1.85,.27,2.22,blue)]:
        part('Compuerta',col,x,y,h/2,w,d,h)
    for sign in (-1,1):
        part('Hoja',white,x+sign*.445,y-.15,1.08,.87,.08,2.14)
        part('Junta',m,x+sign*.99,y-.147,1.24,.054,.09,1.21)
    part('Testigo',cyan,x,y-.14,2.34,.69,.05,.07)


def tank(x,y,h,m,r=.48):
    part('Depósito',m,x,y,h/2,2*r,2*r,h,n=20)
    for z in (.14,h-.14):
        part('Collar',white,x,y,z,2*r+.07,2*r+.07,.28,n=20)
    part('Nivel',dark,x,y-r,h/2,.14,.05,h*.59)
    for j in range(6):
        part('Indicador',cyan if j<4 else metal,x,y-r-.034,h*(.30+.074*j),.09,.022,.05)


def rover(x,y):
    part('Chasis',dark,x,y,.71,2.85,1.45,.58)
    part('Cabina',white,x+.41,y,1.37,1.72,1.43,1.13)
    part('Parabrisas',blue,x+.54,y,1.53,1.54,1.49,.55)
    part('Carga',orange,x-.91,y,1.17,.83,1.28,.55)
    for a in (-1.15,0,1.15):
        for b in (-1,1):
            rod('Neumático',dark,(x+a,y+.68*b,.49),(x+a,y+1.12*b,.49),.98)
            rod('Buje',metal,(x+a,y+1.11*b,.49),(x+a,y+1.16*b,.49),.52)
    for i in (-1,1):
        part('Faro',glow,x+1.44,y+i*.49,.85,.08,.26,.15)


def antenna(x,y,z):
    rod('Soporte',metal,(x,y,z),(x,y,z+1.21),.22)
    axis = Vector((.42,-.72,.55)).normalized()
    center = Vector((x,y,z+1.21))
    for i in range(5):
        rod('Parábola',white,center+axis*(i*.072),center+axis*((i+1)*.072),.63+i*.29)
    rod('Receptor',dark,center,center+axis*1.03,.07)
    rod('Sensor',orange,center+axis*.91,center+axis*1.1,.21)


def interior(plan):
    key = plan['id']
    n = int(key[-2:]) if key!='ap' else 0
    start(key)
    w,d = [a*plan['module']//2 for a in plan['size']]
    h = plan['clearHeight']
    s['plano'] = plan['name']
    accent = orange if n in (1,3,4,5,6,9,14,17,18) else green
    for x in range(-w,w,2):
        for y in range(-d,d,2):
            part('Loseta',blue,x+1,y+1,-.06,1.993,1.993,.12)
        part('Plafón',blue,x+1,0,h+.08,1.992,2*d,.16)
    for sign in (-1,1):
        for j in range(-d,d,2):
            part('Costado',white,sign*(w+.08),j+1,h/2,.16,1.99,h)
            part('Cuaderna',metal,sign*(w-.09),j,h/2,.18,.17,h)
            part('Cartela',metal,sign*(w-.36),j,h-.36,.19,.17,.94).rotation_euler.y = -sign*.785
        part('Zócalo',dark,sign*(w-.06),0,.20,.16,2*d,.4)
        part('Carril',dark,sign*1.58,0,h-.06,.28,2*d,.12)
        for y in range(-d,d,2):
            part('Difusor',glow,sign*1.58,y+1,h-.135,.16,1.62,.04)
            part('Guía',accent,sign*1.15,y+1,.003,.04,1.85,.006)
        part('Retorno',metal,0,sign*(d+.09),h/2,2*w,.18,h)
    for i in range(-w,w,2):
        part('Mamparo',white,i+1,d-.07,h/2,1.986,.14,h)
    for z,m in ((.21,dark),(h-.24,accent)):
        part('Banda',m,0,d-.18,z,2*w,.12,.25)
    for i in (-1,1):
        for z,m in ((h-.33,orange),(h-.19,metal)):
            rod('Conducto',m,(i*(w-.29),-d,z),(i*(w-.29),d,z),.105)
    section('Equipos de apoyo')
    for side in (-1,1):
        for i in range(2):
            x = (w-.77-i*1.13)*side
            part('Armario',dark,x,d-.57,1.19,1.1,.78,2.38)
            part('Panel',accent if i else metal,x,d-.99,1.22,.99,.09,2.12)
            for j in range(4):
                part('Rejilla',dark,x,d-1.047,1.76+j*.066,.55,.025,.026)
            part('Cierre',cyan,x,d-1.054,1.2,.26,.03,.047)
    y = d-1.5
    section('Acción | '+key)
    if n==8:
        for i in (-1,1):
            tank(i*1.62,y,2.44,green)
            rod('Entrada',metal,(i*1.62,y,2.44),(i*1.62,y,2.71),.13)
            rod('Retorno',orange,(i*1.62,y,2.71),(0,y,2.71),.13)
        for i in range(-2,3):
            tank(i*.34,y,1.84,metal,.145)
        bench(0,.3,2.1)
        display(0,.44,1.25,1.32)
        for i in (-1,1):
            part('Válvula',orange,i*.76,.19,.95,.26,.26,.18,n=12)
    elif n in (3,4):
        rover(-1,.62)
        door(0,d-.24,orange)
        if n==4:
            part('Módulo de descenso',white,2,2,2,3.15,3.15,2.98,n=8)
            for z,m in ((.83,orange),(2.6,blue),(3.44,metal)):
                part('Anillo',m,2,2,z,3.25,3.25,.38,n=8)
            for a in range(4):
                rod('Pata',metal,(2+cos(a*pi/2),2+sin(a*pi/2),1.4),(2+2.2*cos(a*pi/2),2+2.2*sin(a*pi/2),.05),.22)
        for i in range(-d,d,2):
            for sign in (-1,1):
                part('Baliza',glow,sign*2.76,i+.6,.016,.13,.58,.032)
    elif n in (5,14,17):
        door(0,y,accent)
        for side in (-1,1):
            if n==5:
                for j in range(3):
                    part('Arco',metal,1.41*side,y-j*1.31,1.31,.22,.23,2.62)
                    part('Escáner',cyan,1.29*side,y-j*1.31,1.37,.04,.12,1.95)
                    part('Traviesa',dark,0,y-j*1.31,2.67,3.02,.23,.18)
            else:
                for j in range(3):
                    x = side*(w-.76)
                    part('Reserva',metal,x,.45-j,.32,1,.97,.64)
                    part('Cojín',green if n==14 else orange,x,.45-j,.69,1,.97,.14)
                    part('Respaldo',blue,x+side*.4,.45-j,1.18,.21,.97,.94)
                tank(side*1.46,y,2.05,orange if n==17 else green,.28)
    elif n==6:
        for x in (-2.28,-.76,.76,2.28):
            part('Soporte',blue,x,y+.34,1.25,1.42,.24,2.5)
            part('Traje',white,x,y,1.27,.66,.39,.78)
            part('Casco',white,x,y,1.96,.62,.56,.58,n=12)
            part('Visera',dark,x,y-.21,1.96,.52,.22,.31)
            part('Pecho',orange,x,y-.21,1.36,.39,.06,.21)
            for a in (-1,1):
                rod('Manga',white,(x+.33*a,y,1.56),(x+.52*a,y,.91),.23)
                rod('Pierna',white,(x+.16*a,y,.95),(x+.19*a,y,.23),.28)
                part('Bota',dark,x+.19*a,y-.04,.21,.31,.42,.24)
        part('Banco',green,0,.44,.43,3.65,.6,.15)
        for a in (-1,1):
            part('Apoyo',metal,a*1.48,.44,.18,.19,.56,.36)
    elif n in (0,7,16):
        if n==16:
            part('Mesa',white,0,.7,.83,3.25,2.65,.14,n=12)
            part('Columna',metal,0,.7,.38,.95,.95,.76,n=12)
            for a in (-1,1):
                seat(a*.8,-.72)
                seat(a*.8,2.14)
                part('Taza',orange,a*.6,.45,1,.18,.18,.2,n=16)
        else:
            part('Camilla',metal,-1,.88,.38,1.43,2.95,.76)
            part('Colchón',green,-1,.88,.85,1.46,2.99,.22)
            part('Almohada',white,-1,1.98,1.04,1.12,.6,.19)
            if n==7:
                for i in (-1,1):
                    part('Arco médico',white,-1+i*.88,1.45,1.07,.21,.46,2.14)
                part('Escáner',white,-1,1.45,2.15,1.96,.46,.23)
                part('Lector',cyan,-1,1.45,2.01,1.35,.31,.05)
                for a,b in ((.18,.73),(.73,.18)):
                    part('Salud',cyan,0,d-.26,1.91,a,.07,b)
            else:
                part('Manta',orange,-1,.11,.998,1.48,1.44,.12)
                seat(1.16,y-1)
        bench(1.16,y,1.95)
        display(1.16,y+.1,1.25,1.24)
    elif n in (12,15):
        part('Panorama',dark,0,d-.25,1.56,6.69,.16,1.98)
        if n==15:
            planet = rod('Marte',orange,(1,d-.4,1.55),(1,d-.34,1.55),1.37)
            for j in range(41):
                part('Estrella',glow,random.uniform(-3,3),d-.35,random.uniform(.7,2.38),.024,.01,.024)
        for a in (-1,1):
            bench(a*1.79,y,2.58)
            display(a*1.79,y+.18,1.34,1.52)
            seat(a*1.79,y-1)
        if n==12:
            part('Mesa de mapa',dark,0,0,.44,2.75,2.75,.88,n=12)
            part('Mapa',green,0,0,.91,2.66,2.66,.08,n=12)
            for x,b in ((0,0),(.68,.27),(-.52,-.41),(-.58,.52)):
                part('Hábitat',white,x,b,1.09,.42,.42,.28,n=8)
                part('Señal',cyan,x,b,1.25,.35,.35,.05,n=8)
    elif n in (13,18):
        if n==13:
            antenna(0,y,.01)
            bench(0,.15,2.96)
            for x in (-.76,.76):
                display(x,.25,1.21,1.13)
        else:
            part('Cuna',metal,0,1,.48,1.21,1.21,.96)
            part('Satélite',orange,0,1,1.56,1.17,1.16,1.2)
            for j in (-1,1):
                for i in range(5):
                    part('Celda',blue,j*(.84+i*.47),1,1.58,.45,.14,1.24)
                part('Bus',metal,j*1.76,1.1,1.56,2.48,.09,.12)
            rod('Óptica',dark,(0,1,1.55),(0,.21,1.55),.68)
    elif n==9:
        for i in range(-2,3):
            x = i*1.07
            part('Batería',dark,x,y,1.18,1.04,.91,2.36)
            for j in range(6):
                part('Celda',green if j<5-abs(i) else blue,x,y-.49,.38+j*.315,.84,.14,.26)
                part('Carga',cyan if j<5-abs(i) else orange,x+.28,y-.57,.38+j*.315,.085,.02,.08)
        bench(0,0,1.78,orange)
        for i in range(3):
            part('Interruptor',dark,.46*(i-1),0,.97,.21,.35,.22)
    elif n==19:
        for i in (-1,1):
            rod('Pilar',metal,(i*.72,0,0),(i*.72,0,h),.16)
        part('Motor',orange,0,0,2.28,1.66,.83,.62)
        rod('Barrena',white,(0,0,0),(0,0,2.01),.32)
        for j in range(12):
            part('Espiral',green,0,0,.15+j*.145,.47,.47,.06,n=12).rotation_euler.y = .22
        bench(1.52,y,2.1)
        for j in range(6):
            part('Núcleo de hielo',cyan,.85+j*.26,y,1.12,.19,.19,.52,n=12)
    else:
        bench(0,.42,3.62)
        display(0,y,1.32,1.59)
        bench(0,y,3.4)
        if n==10:
            for j in range(7):
                x = j*.4-1.2
                part('Muestra',green if j%2 else orange,x,.42,1.06,.24,.24,.4,n=16)
                part('Tapón',white,x,.42,1.29,.26,.26,.07,n=16)
        else:
            for x in (-2.62,2.62):
                for j in range(7):
                    part('Servidor',dark,x,y,.21+j*.31,1.26,.9,.29)
                    part('Estado',cyan,x-.34,y-.46,.21+j*.31,.29,.04,.046)
            for j in range(3):
                part('Pieza',orange,j*.61-.6,.42,.97,.43,.42,.22,n=6)
    section('Iluminación')
    light((0,-1,h-.23),(0,0,0),155,(.46,.54,1),4)
    light((-.7,y-1.35,h-.23),(0,y,.7),124,(1,.58,.31),2.3)
    light((w-1,.1,h-.3),(0,.3,1),88,(.42,.86,1),2)
    finish((.61,-min(d-.32,5.2),1.47),(0,1.6,1.15),18 if n!=4 else 14)


def surface(piece):
    code = piece['id']
    p = piece.get('params',{})
    if code in ('MI-04','NX-06'):
        part('Mástil',metal,0,0,.86,.33,.33,1.72,n=10)
        for j in range(4):
            for i in range(6):
                part('Panel solar',dark,(i-2.5)*.78,(j-1.5)*.68,1.76+j*.19,.749,.67,.11).rotation_euler.x = .27
        for x in (-2.37,2.37):
            part('Perfil',white,x,0,2.04,.08,2.89,.16).rotation_euler.x = .27
    elif code in ('NX-11','MI-05'):
        part('Base',white,0,0,.51,2,2,1.02,n=8)
        antenna(0,0,1.02)
        group['escala'] = 2 if code=='NX-11' else 1.45
    elif code=='MI-07':
        for z,r,m in ((.18,12,blue),(.37,11.4,white),(.46,10.7,metal),(.56,6.7,orange),(.62,6.1,blue)):
            part('Plataforma',m,0,0,z,r,r,.36 if z<.2 else .12,n=8)
        for j in range(8):
            a = j*pi/4
            part('Luz de pista',glow,5.68*cos(a),5.68*sin(a),.59,.22,.78,.23,a)
    elif code in ('NX-10','MB-01','MB-04','MB-05','MB-06'):
        r = 5 if code=='NX-10' else 3.35
        for j in range(6):
            radius = r*cos(j*.245)
            part('Cúpula',8 if code=='NX-10' else white if not j%2 else green,0,0,(j+.5)*r*.16,2*radius,2*radius,r*.163,n=12)
        part('Acceso',white,0,-r,1.31,3.1,1.21,2.62)
        door(0,-r-.64,cyan)
    elif code=='MB-03':
        rod('Túnel',white,(0,-2.94,1.32),(0,2.94,1.32),2.53)
        for y in (-2,0,2):
            rod('Junta',metal,(0,y-.15,1.32),(0,y+.15,1.32),2.72)
    elif code=='MB-11':
        part('Cultivo',green,0,0,1.52,8,5,3.04)
        for i in range(-4,5,2):
            for j in (-1,1):
                rod('Arco',white,(i,2.5*j,0),(i,2.5*j,3),.21)
                rod('Cubierta',white,(i,2.5*j,3),(i,0,4.03),.21)
        for j in (-1,1):
            part('Vidrio',cyan,0,j*1.25,3.5,8,2.69,.09).rotation_euler.x = -j*.38
        door(0,-2.56,orange)
    elif code in ('MB-02','MB-07','MB-09','MB-14','NX-12'):
        tower = code not in ('MB-02','NX-12')
        h = 7 if tower else 2.1
        part('Núcleo',white,0,0,h/2,4 if tower else 5.6,4 if tower else 5.6,h,n=8)
        for z,m,r in ((0,metal,6),(.39,green,5.8),(.78,cyan,5.8),(1.16,white,6.1)):
            part('Anillo',m,0,0,h+z,r,r,.4,n=8)
        antenna(0,0,h+1.36)
    elif code in ('MB-08','MB-10','MB-13','NX-13'):
        h = 6 if code in ('MB-08','MB-13') else 3.6
        part('Módulo',white,0,0,h/2,6.2,5.2,h)
        part('Fachada',blue,0,-2.62,1.47,4.85,.17,2.93)
        for i in range(6):
            part('Ventana',cyan,i*.76-1.9,-2.73,2.32,.63,.1,.4)
        for x in (-1.6,1.6):
            part('Ventilador',metal,x,0,h+.13,1.67,1.67,.26,n=16)
    elif code in ('MV-01','MV-03','MV-11'):
        rover(0,0)
    elif code in ('NX-07','NX-14','MI-10'):
        tank(0,0,3.81,green if code=='NX-14' else orange,1.17)
    elif code in ('MI-02','MI-06'):
        part('Baliza',metal,0,0,1,.21,.21,2,n=8)
        part('Guía',glow,0,0,2.24,.38,.38,.67,n=8)
    elif code=='NX-04':
        part('Esclusa',metal,0,0,1.32,2.86,3.9,2.64)
        door(0,-2,orange)
    elif code in ('MI-01','NX-03','MI-03'):
        if 'size' in p:
            part('Plaza',metal,0,0,.01,*p['size'],.08)
        for lane in ('path','access'):
            points = p.get(lane,[])
            for (a,b),(c,d) in zip(points,points[1:]):
                length = ((c-a)**2+(d-b)**2)**.5
                if length<.01:
                    continue
                if code=='MI-03':
                    rod('Tubería',metal,(a,-b,.32),(c,-d,.32),.64)
                else:
                    part('Vía',blue,(a+c)/2,-(b+d)/2,.025,length,1.84,.09,atan2(b-d,c-a))
                    for i in range(int(length)):
                        t = (i+.5)/length
                        part('Marca',glow,a+t*(c-a),-b-t*(d-b),.077,.13,.13,.014)
    elif code.startswith('MT-'):
        part('Roca',8,0,0,.16,1.8,1.32,.87,n=7)
    else:
        part('Cuerpo',metal,0,0,.72,1.46,1.29,1.44)
        part('Tapa',orange,0,0,1.48,1.54,1.35,.15)
        part('Carga',cyan,0,-.67,.85,.81,.07,.16)


def exterior(plan,key,landscape=None):
    start(key)
    polar = key=='c5-polar'
    random.seed(plan['terrainSeed'])
    dirt = mats[white].copy()
    ramp = next(n.color_ramp for n in dirt.node_tree.nodes if n.type=='VALTORGB')
    for e,c in zip(ramp.elements,[(.56,.61,.83,1),(.93,.88,.98,1)] if polar else [(.43,.136,.092,1),(.76,.32,.17,1)]):
        e.color = c
    mats.append(dirt)
    if landscape:
        landscape()
    else:
        blockout(polar)
    for i,p in enumerate(plan['placements']):
        section(f"{i:03} | {p['id']}")
        surface(p)
        x,y = p['at']
        a = radians(p.get('rot',0))
        scale = group.get('escala',1)
        for o in group.objects:
            u,v,z = o.location*scale
            o.location = (x+u*cos(a)-v*sin(a),-y+v*cos(a)+u*sin(a),z)
            o.rotation_euler.z += a
            o.scale *= scale
    section('Sol')
    light((-1,-.4,.66),(0,0,0),2.41,(1,.69,.45) if not polar else (.79,.82,1),1,'SUN')
    light((0,1,1),(0,0,0),.84,(.57,.61,1),1,'SUN')
    view = plan['views'][0]
    def xyz(v):
        return v[0],-v[2],v[1]
    finish(xyz(view['position']),xyz(view['target']),25)


def blockout(polar):
    part('Terreno',8,0,0,-.27,520,520,.54)
    for j in range(54):
        a = j*pi/27
        r = random.uniform(101,133)
        h = random.uniform(4,23)
        for k in range(4):
            part('Estrato',8,r*cos(a),r*sin(a),h*(k+.5)/4,35-k*5,30-k*4,h*.25,n=9)
    for j in range(150):
        x,y = random.uniform(-74,74),random.uniform(-70,70)
        if abs(x)<35 and abs(y)<38:
            continue
        r = random.uniform(.21,2.4)
        part('Regolito',8,x,y,.12,r,r*.71,r*.82,n=6)


if sys.argv[-1]=='exteriores':
    for key in 'c2-inicio c3 c4 c5 final c5-polar energy-field shelter-bunker comms-array'.split():
        path = layouts/'colonies'/(key+'.json')
        if not (out/(key+'.blend')).exists():
            exterior(json.loads(path.read_text(encoding='utf8')),key)

if sys.argv[-1]=='interiores':
    for path in sorted((layouts/'rooms').glob('*.json')):
        if path.stem not in ('canteen','nw-02') and not (out/(path.stem+'.blend')).exists():
            random.seed(42)
            interior(json.loads(path.read_text(encoding='utf8')))
