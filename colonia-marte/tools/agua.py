"""NW-08. Banco de filtración, retorno del hábitat y salida de riego."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).parent))
import escenarios as e
from escenarios import part as box, rod, section, light, white, dark, green, blue, metal, orange, cyan, glow
from math import pi, sin, cos
from mathutils import Vector
import bpy

e.out = e.out.parent/'agua'
e.out.mkdir(exist_ok=True)
e.start('NW08-'+sys.argv[-1])
s = e.s
s.cycles.samples = 14
s.render.resolution_x,s.render.resolution_y = 1440,810


def tube(name,m,d,*points):
    """Redondear cada codo sin desplazar los dos racores de los extremos."""
    curve = bpy.data.curves.new(name,'CURVE')
    curve.dimensions = '3D'
    curve.bevel_depth = d/2
    curve.bevel_resolution = 3
    curve.use_fill_caps = True
    pts = list(map(Vector,points))
    path = [pts[0]]
    for a,b,c in zip(pts,pts[1:],pts[2:]):
        r = min(d*1.8,(a-b).length*.43,(c-b).length*.43)
        u,v = b+(a-b).normalized()*r,b+(c-b).normalized()*r
        for i in range(9):
            t = i/8
            path.append(u*(1-t)**2+2*b*t*(1-t)+v*t*t)
    path.append(pts[-1])
    spline = curve.splines.new('POLY')
    spline.points.add(len(path)-1)
    for p,v in zip(spline.points,path):
        p.co = (*v,1)
    curve.materials.append(e.mats[m])
    obj = bpy.data.objects.new(name,curve)
    e.group.objects.link(obj)
    return obj


def disk(name,m,x,y,z,r,depth):
    return rod(name,m,(x,y,z),(x,y-depth,z),2*r)


def dial(x,y,z,r):
    for i,(m,f) in enumerate(((dark,1),(metal,.89),(white,.78))):
        disk('Manómetro',m,x,y-i*.036,z,r*f,.038)
    for i in range(11):
        t = -.76*pi+i*.152*pi
        box('Escala',dark if i<8 else orange,x+r*.6*sin(t),y-.115,z+r*.6*cos(t),.013,.012,r*.19).rotation_euler.y = t
    rod('Aguja',orange,(x,y-.13,z),(x+r*.38,y-.13,z+r*.31),.019)
    disk('Eje',dark,x,y-.13,z,.024,.013)


def collar(x,y,z,d):
    rod('Brida',metal,(x-.062,y,z),(x+.062,y,z),d*1.6)
    rod('Junta',dark,(x-.014,y,z),(x+.014,y,z),d*1.68)


for x in range(-6,6):
    for y in range(-4,4):
        box('Losa',blue,x+.5,y+.5,-.055,.994,.994,.11)
for sign in (-1,1):
    box('Casco',white,sign*6.09,0,1.49,.18,8,2.98)
    box('Pared',metal,0,sign*4.09,1.49,12,.18,2.98)
    for j in range(4):
        x = sign*(j+.5)
        box('Bandeja de drenaje',dark,x,.71,.006,.993,.26,.012)
        for i in range(16):
            box('Rejilla',metal,x+(i-7.5)*.061,.71,.014,.026,.237,.016)
    box('Límite de servicio',orange,sign*1.82,.47,.004,3.64,.027,.008)
for x in range(-6,6,2):
    box('Bóveda',blue,x+1,0,3.06,1.99,8,.16)
    box('Nervio',dark,x,0,2.91,.15,8,.14)
    box('Pilar',dark,x,3.88,1.46,.17,.24,2.92)
    box('Ménsula',metal,x,3.5,2.51,.16,.17,1.12).rotation_euler.x = -.785
box('Zócalo',dark,0,3.84,.2,12,.32,.4)
box('Plinto sanitario',metal,0,2.62,.075,6.73,2.24,.15)
box('Borde',dark,0,1.52,.096,6.55,.055,.076)

section('01 | Retorno y reserva')
for sign in (-1,1):
    x = sign*2.41
    for z,h,r,m in ((.26,.22,.77,dark),(.47,.2,.73,white),(1.43,1.72,.67,green),(2.4,.22,.73,white),(2.55,.08,.52,metal)):
        box('Cisterna',m,x,2.58,z,r*2,r*2,h,n=40)
    for z in (.59,2.26):
        box('Cincha',metal,x,2.58,z,1.39,1.39,.069,n=40)
    for a in range(12):
        angle = a*pi/6
        box('Perno',metal,x+.633*sin(angle),2.58+.633*cos(angle),2.522,.051,.051,.024,n=6)
    for z in (.92,1.94):
        rod('Anclaje',dark,(x,3.21,z),(x,4,z),.17)
    box('Mirilla',dark,x,1.916,1.19,.197,.082,1.01)
    box('Agua',cyan,x,1.869,1.08,.108,.023,.73)
    for i in range(9):
        box('Medida',white,x+.074,1.856,.789+i*.105,.062,.021,.013)
    dial(x,1.93,1.971,.19)
    m = orange if sign<0 else cyan
    tube('Retorno' if sign<0 else 'Riego',m,.145,(x,2.58,2.59),(x,2.58,2.743),(sign*6,2.58,2.743))
    for u in (3.14,4,5.68):
        collar(sign*u,2.58,2.743,.145)
        rod('Suspensión',metal,(sign*u,2.58,2.84),(sign*u,2.58,2.98),.042)
    rod('Pasamuros',dark,(sign*5.87,2.58,2.743),(sign*6,2.58,2.743),.35)

section('02 | Banco y alimentación')
box('Bastidor',dark,0,2.49,1.17,3.14,.75,2.04)
box('Registro',metal,0,2.09,1.45,2.96,.08,1.33)
for x in (-1.23,1.23):
    box('Montante',white,x,2.01,1.39,.126,.16,1.49)
    for i in range(5):
        box('Ranura',dark,x,1.922,1.66+i*.064,.08,.02,.023)
box('Bomba',blue,0,1.91,.474,2.95,.41,.648)
for i in range(18):
    box('Ventilación',dark,.36+i*.055,1.696,.45,.027,.023,.25)
box('Cuadro',metal,-.89,1.66,.49,.75,.12,.376)
for i in range(4):
    box('Protección',green,-1.12+i*.15,1.582,.49,.101,.052,.181)
for i in range(2):
    x = -.81+i*.16
    tube('Potencia',dark if i else orange,.044,(x,1.59,.33),(x,1.47,.249),(x,1.36,.23),(x,1.36,0))
    box('Prensaestopas',metal,x,1.36,.04,.103,.103,.08,n=8)

section('03 | Circuito en serie')
ports = []
for i,x in enumerate((-.69,0,.69)):
    for z,h,r,m in ((.89,.14,.214,metal),(1.268,.616,.198,(white,green,white)[i]),(1.6,.09,.229,orange),(1.774,.258,.224,dark)):
        box('Filtro '+str(i+1),m,x,1.764,z,2*r,2*r,h,n=32)
    for z in (1.026,1.46):
        box('Abrazadera',metal,x,1.764,z,.426,.426,.05,n=32)
        box('Anclaje posterior',metal,x,1.998,z,.14,.115,.06)
    for j in range(i+1):
        box('Código',cyan,x+(j-i/2)*.045,1.539,1.77,.024,.02,.086)
    ports.append((x,1.764,1.775))
for a,b in zip(ports,ports[1:]):
    rod('Enlace de filtro',metal,a,b,.104)
    collar((a[0]+b[0])/2,a[1],a[2],.104)
tube('Aspiración',orange,.117,(-2.41,2.58,.813),(-1.62,2.58,.813),(-1.62,1.814,.813),(-1.62,1.814,.51),(-1.45,1.814,.51))
tube('Impulsión',orange,.102,(-1.039,1.82,.798),(-1.039,1.82,1.775),ports[0])
tube('Salida filtrada',cyan,.106,ports[-1],(1.61,1.764,1.775),(1.61,2.58,1.775),(2.41,2.58,1.775))
collar(1.34,1.764,1.775,.106)
disk('Cuerpo de válvula',metal,-1.039,1.84,1.18,.119,.35)
wheel = tube('Volante',orange,.044,*[(-1.039+.214*sin(i*pi/16),1.47,1.18+.214*cos(i*pi/16)) for i in range(33)])
for i in range(3):
    a = i*2*pi/3
    rod('Radio',orange,(-1.039,1.47,1.18),(-1.039+.215*sin(a),1.47,1.18+.215*cos(a)),.032)
disk('Tuerca',dark,-1.039,1.51,1.18,.061,.085)
box('Soporte',dark,1.09,1.89,1.162,.44,.35,.55)
dial(1.09,1.73,1.21,.197)
for x in (-.91,.91):
    box('Soporte de luz',metal,x,1.99,2.15,.102,.72,.102)
box('Aplique',dark,0,1.66,2.181,2.24,.29,.128)
box('Lente',glow,0,1.66,2.106,2.04,.18,.025)
tube('Cable de aplique',dark,.037,(.91,1.76,2.21),(.91,2.29,2.26),(.91,2.29,2.19))
light((0,1.572,2.079),(0,1.79,1.24),15,(1,.65,.31),1.42)

section('04 | Mantenimiento')
e.door(-4.35,3.739,cyan)
e.bench(4.47,2.2,2.35)
box('Respaldo',dark,4.47,2.61,1.501,2.31,.085,1.34)
for j in range(3):
    x = 3.84+j*.36
    box('Soporte',metal,x,2.53,1.558,.09,.104,.55)
    box('Repuesto',white,x,2.375,1.55,.259,.259,.62,n=16)
    box('Cierre',orange,x,2.375,1.86,.29,.29,.091,n=16)
for i in range(3):
    box('Muestra',green,4.92+i*.21,2.09,1.018,.174,.174,.316,n=16)
    box('Tapón',white,4.92+i*.21,2.09,1.213,.184,.184,.074,n=16)
for x in (-2,2):
    box('Canal',dark,x,0,2.841,.27,8,.089)
    for y in (-2,1.64):
        box('Plafón',glow,x,y,2.779,.19,2.3,.04)
        light((x,y,2.73),(x,y,0),51,(.54,.65,1),2.28)
light((0,-1.34,2.65),(0,2,1),99,(1,.54,.29),3)

# Comprobar el apoyo real del banco y de los dos depósitos tras reabrir.
e.finish((-.61,-2.99,1.415),(0,2.31,1.31),21)
s = bpy.context.scene
graph = bpy.context.evaluated_depsgraph_get()
for x in (-2.41,0,2.41):
    for z,expected in ((.149,.15),(-.001,0)):
        hit,p,*_ = s.ray_cast(graph,Vector((x,2.58,z)),Vector((0,0,1)))
        assert hit and abs(p.z-expected)<.0001,(x,p)
print('APOYOS OK')
s.camera.location = (.62,-.72,1.38)
s.camera.rotation_euler = (Vector((-.06,1.76,1.32))-s.camera.location).to_track_quat('-Z','Y').to_euler()
s.camera.data.lens = 27
s.render.filepath = str(e.dest.with_name(e.dest.stem+'-detalle.png'))
bpy.ops.render.render(write_still=True)
