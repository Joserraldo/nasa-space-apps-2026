"""C3: sección mecánica de Órbita. Unidades en metros."""
import bpy
from pathlib import Path
from math import pi, sin, cos
from mathutils import Vector
import sys

src = Path(bpy.data.filepath)
assert src.parent.name=='orbita-v4'
out = src.parents[1]/sys.argv[-1]
out.mkdir(exist_ok=False)
s = bpy.context.scene
s.frame_set(1)
sys.path.insert(0,str(Path(__file__).parent))
from aislamiento import autorizar
aislado = out.name.startswith('aislamiento-')
estado = autorizar(1,.9 if out.name.endswith('bloqueo') else 1,True,True,True,True)
if aislado:
    s['permiso_inicial'] = estado
group = bpy.data.collections.new('C03 | Mecanismo')
s.collection.children.link(group)
ivory,steel,blue,light = [s.objects[n].active_material for n in ('Panel','Pasamanos','Baliza','Luminaria')]
ink,honey,brass,mint = [bpy.data.materials['Brote | '+k] for k in ('Tinta','Nata','Calabaza','Menta')]
glass = bpy.data.materials['NW-02 | Laminado solar']
for o in bpy.data.collections['Órbita | Galería de Jezero'].objects:
    if o.name.split('.')[0] in ('Collar','Porcelana','Latón','Luz de atraque','Umbral azul',
        'Friso','Aleta','Nicho','Lector','Confirmación','Muesca','Toma de retorno',
        'Retorno térmico','Postal','Recuerdo','Clip','NW02','C03'):
        o.hide_render = True
        o.hide_set(True)

def link(name,data,mat=None):
    o = bpy.data.objects.new(name,data)
    group.objects.link(o)
    if mat:
        data.materials.append(mat)
    return o

def mesh(name,verts,faces,mat,r=.003):
    geo = bpy.data.meshes.new(name)
    geo.from_pydata(verts,[],faces)
    o = link(name,geo,mat)
    bevel = o.modifiers.new('Radio','BEVEL')
    bevel.width,bevel.segments = r,3
    return o

# Coordenadas respecto al eje del vano. Y positiva mira hacia el huerto.
def at(o,x,y,z,parent=None):
    o.parent = parent
    o.location = (x,-y,z) if parent else (8+x,-11.96-y,z)
    return o

def box(name,x,y,z,w,d,h,m,parent=None,r=.006):
    pts = [(i*w/2,j*d/2,k*h/2) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    faces = [(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
    return at(mesh(name,pts,faces,m,min(r,min(w,d,h)*.45)),x,y,z,parent)

def wheel(name,x,y,z,r,d,m,parent=None):
    n = 48
    pts = [(r*cos(2*pi*i/n),b,r*sin(2*pi*i/n)) for b in (d/2,-d/2) for i in range(n)]
    faces = [tuple(reversed(range(n))),tuple(range(n,n*2))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return at(mesh(name,pts,faces,m,.001),x,y,z,parent)

def cable(name,points,r,m):
    c = bpy.data.curves.new(name,'CURVE')
    c.dimensions,c.bevel_depth,c.bevel_resolution = '3D',r,3
    p = c.splines.new('POLY')
    p.points.add(len(points)-1)
    for v,(x,y,z) in zip(p.points,points):
        v.co = (8+x,-11.96-y,z,1)
    return link(name,c,m)

def arch(name,y,d,w,t,m):
    def profile(a):
        r = a-.352
        q = [(a,0)]+[(.352+r*cos(i*pi/48),1.608+r*sin(i*pi/48)) for i in range(25)]
        return q+[(-x,z) for x,z in reversed(q)]
    pts = []
    exterior = profile(w+t)
    if name=='Boca':
        # Misma directriz que la cara exterior de la bóveda, no un arco concéntrico al vano.
        q = [(1.249,0)]+[(.55+.699*cos(i*pi/48),1.87+.69*sin(i*pi/48)) for i in range(25)]
        exterior = q+[(-x,z) for x,z in reversed(q)]
    for (x,z),(u,v) in zip(profile(w),exterior):
        pts.extend([(x,-d/2,z),(u,-d/2,v),(u,d/2,v),(x,d/2,z)])
    faces = [(3,2,1,0),tuple(range(len(pts)-4,len(pts)))]
    for i in range(0,len(pts)-4,4):
        for j in range(4):
            k = (j+1)%4
            faces.append((i+j,i+k,i+4+k,i+4+j))
    return at(mesh(name,pts,faces,m,.005),0,y,0)

front = []
for sign in (-1,1):
    before = set(group.objects)
    depth = .093 if sign==1 else .0925
    arch('Boca',sign*(.13+depth/2),depth,.844,.405,ivory if sign==1 else steel)
    arch('Junta de luz',sign*.176,.044,.826,.018,light if sign==1 else blue)
    arch('Filete cobre',sign*.225,.006,.874,.018,brass)
    for side in (-1,1):
        box('Cubierta lateral',side*1.543,sign*.157,1.231,.588,.054,2.462,steel)
        box('Sensor de presencia',side*1.063,sign*.229,1.253,.137,.014,.263,ink,r=.018)
        wheel('Óptica',side*1.063,sign*.24,1.284,.039,.008,blue)
        box('Indicador',side*1.063,sign*.238,1.191,.07,.004,.008,mint)
    if sign==1:
        front.extend(set(group.objects)-before)
front.append(box('Placa Galley',0,.2275,2.302,1.01,.009,.201,ink))
for o in s.objects:
    if o.type=='LIGHT' and o.name.startswith('Difusor C3') and abs(o.location.y+12.53)<.01:
        o.data.energy *= .48

box('Viga de suspensión',0,-.096,2.31,3.64,.066,.314,ink)
box('Pista de rodamientos',0,-.021,2.215,3.55,.084,.034,steel)
box('Tapa superior',0,0,2.481,3.674,.26,.028,steel)
for a in (-1,1):
    box('Montante',a*1.819,0,1.2335,.036,.26,2.467,ink)
    box('Tope elástico',a*1.779,0,1.05,.044,.074,.134,brass)
    if aislado:
        for y in (-.038,.043):
            box('Base de patín',a*.88,y,.016,.048,.020,.032,ink)
    else:
        box('Guía inferior',a*.88,0,.016,.048,.056,.032,ink)
    box('Patín posterior',a*.88,-.038,.055,.048,.020,.046,steel)
    box('Patín anterior',a*.88,.043,.055,.048,.020,.046,steel)

leaves,rollers,pulleys = [],[],[]
for a in (-1,1):
    leaf = at(link('Hoja C03',None),0,0,0)
    leaves.append((a,leaf))
    for x in (.032,.842):
        box('Larguero',a*x,0,1.096,.064,.052,2.12,ivory,leaf)
    for z,h in [(.494,.916),(1.993,.326)]:
        box('Panel nido de abeja',a*.437,0,z,.746,.052 if aislado and z>1 else .05,h,ivory,leaf)
    for z in (.977,1.805):
        box('Sello horizontal',a*.437,0,z,.746,.048,.05,ink,leaf)
    for x in (.089,.785):
        box('Sello vertical',a*x,0,1.391,.05,.048,.778,ink,leaf)
    box('Vidrio de hoja',a*.437,0,1.391,.646 if aislado else .645,.016,.778 if aislado else .777,glass,leaf)
    box('Franja de contraste',a*.437,.009,1.145,.645,.002,.022,honey,leaf)
    box('Zócalo de hoja',a*.437,.029,.201,.738,.008,.189,steel,leaf)
    box('Junta central',a*.032,.029,1.096,.029,.006,2.11,ink,leaf)
    for x in (.15,.733):
        box('Suspensor',a*x,.039,2.211,.054,.018,.162,steel,leaf)
        wheel('Eje de rodillo',a*x,.020,2.272,.012,.020,ink,leaf)
        roll = wheel('Rodillo',a*x,0,2.272,.04,.02,brass,leaf)
        rollers.append((a,roll))
        box('Marca de giro',.02,.011,0,.018,.002,.004,ink,roll)
    # Dos mordazas en ramales opuestos, con el puente por delante de la correa.
    z = 2.374+a*.066
    box('Puente',a*.41,.102,(z+2.116)/2,.051,.017,z-2.116,steel,leaf)
    box('Pie de puente',a*.41,.059,2.13,.051,.069,.028,steel,leaf)
    box('Mordaza',a*.41,.086,z,.076,.02,.024,brass,leaf)
    pulley = wheel('Polea',a*1.58,.063,2.374,.062,.026,steel)
    pulleys.append(pulley)
    box('Índice',.026,.015,0,.045,.004,.008,honey,pulley)
    wheel('Árbol',a*1.58,-.006,2.374,.018,.112,brass)
    wheel('Motor' if a<0 else 'Tensor',a*1.58,-.043,2.374,.069,.038,ink)

loop = []
for a in (-1,1):
    for i in range(33):
        angle = i*pi/32
        loop.append((a*(1.58+.066*sin(angle)),.063,2.374+a*.066*cos(angle)))
cable('Correa sin fin',loop+[loop[0]],.004,brass)
box('Distribuidor',-1.69,-.09,1.837,.17,.08,.31,ink)
for k,m in enumerate((brass,blue)):
    x = -1.716+k*.052
    cable('Alimentación',[(x,-.05,1.992),(x,-.05,2.296),(-1.626,-.05,2.34+k*.031)],.009,m)
for a in (-1,1):
    for side in (-1,1):
        # Canal trasero, desvío por encima del dintel y cruce fuera de la carrera.
        path = [(-1.605,-.102,1.83),(-1.13,-.102,1.83),(-1.13,-.102,2.132),
                (side*1.063,-.102,2.132),(side*1.063,-.102,1.284)]
        if a>0:
            path += [(side*1.781,-.102,1.284),(side*1.781,.116,1.284),(side*1.063,.116,1.284)]
        bus = cable('Bus del sensor',path+[(side*1.063,a*.13,1.284)],.004,mint)
        if a>0:
            front.append(bus)
    # El conducto baja por el exterior de los bolsillos hasta el plénum bajo las losas.
    box('Bajante',a*1.915,0,1.083,.156,.172,2.46,steel)
    box('Retorno bajo piso',a*1.34,0,-.106,.994,.172,.082,ink)
    box('Plénum',a*.811,.22,-.076,.17,.61,.128,steel)
    box('Ventilador',a*1.914,0,2.39,.154,.172,.154,ink)
    box('Colector',a*1.755,0,2.552,.47,.17,.109,steel)
    front.append(box('Derivación',a*1.594,.405,2.552,.148,.64,.109,steel))
    front.append(box('Difusor de impulsión',a*1.173,.682,2.552,.694,.086,.109,steel))

# Una tapa de piso desmontable, en su asiento durante la marcha.
tile = s.objects['Losa antideslizante']
tile['desmontable'] = True
for x in (-.64,.64):
    box('Larguero de piso',x,.295,-.104,.08,.546,.048,steel)

def ease(f,start,end):
    t = min(1,max(0,(f-start)/(end-start)))
    return t*t*(3-2*t)

if aislado:
    exec(Path(__file__).with_name('cierre.py').read_text(encoding='utf8'))
cart = s.objects['Traslado']
children = [o for o in cart.children_recursive if o.type=='MESH' and not o.hide_render]
s.frame_start = -45
trigger = clear = None
for f in range(-45,105):
    s.frame_set(f)
    pts = [o.matrix_world@Vector(c) for o in children for c in o.bound_box]
    if trigger is None and max(p.y for p in pts)>-13.58:
        trigger = f
    if min(p.y for p in pts)>-11.28 and clear is None:
        clear = f
    travel = .867*((ease(f,trigger,trigger+35) if trigger is not None else 0)
                   -(ease(f,clear,clear+35) if clear is not None else 0))
    if aislado:
        if estado=='HOLD':
            travel = 0
        accionar(f,estado=='OPEN')
    for a,o in leaves:
        o.location.x = 8+a*travel
        o.keyframe_insert(data_path='location',frame=f)
    for a,o in rollers:
        o.rotation_euler.y = a*travel/.04
        o.keyframe_insert(data_path='rotation_euler',frame=f)
    for o in pulleys:
        o.rotation_euler.y = travel/.066
        o.keyframe_insert(data_path='rotation_euler',frame=f)
print('CICLO',trigger,clear)
assert trigger is not None and clear is not None and clear+35<=104
if aislado and estado=='HOLD':
    # Ensayo con el carro detenido fuera de la zona de barrido.
    s.frame_set(-15)
    cart.animation_data_clear()
s.frame_set(1)
cam = s.camera.copy()
cam.data = s.camera.data.copy()
cam.name = 'Corte frontal'
group.objects.link(cam)
cam.location = (11.7,-19.7,3.15)
cam.rotation_euler = (Vector((8,-11.96,1.11))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 5.65
for o in front:
    o['retirar_en_corte'] = True
dest = out/'Mamparo.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
print('EDITABLE',len(bpy.context.scene.objects))
