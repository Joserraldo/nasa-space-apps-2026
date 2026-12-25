"""Blender 5.3, copias de revisión: -b --factory-startup -P tools/salas.py -- base|viaje."""
import json
import random
import sys
from math import pi, sin, cos
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))
import escenarios as e
from escenarios import (part as box, rod, section, light, white, dark, green, blue,
                        metal, orange, cyan, glow, bench, seat)

ROOT = e.out.parent
e.out = ROOT/('salas-v3b' if 'v3b' in sys.argv else 'salas-v3' if 'v3' in sys.argv else 'salas-v2')
e.out.mkdir(exist_ok=True)
SIDES = (-1, 1)


def disc(name, m, x, y, z, radius, depth=.05):
    return rod(name, m, (x,y,z), (x,y-depth,z), radius*2)


def pipe(name, m, width, *points):
    for a,b in zip(points,points[1:]):
        rod(name,m,a,b,width)
    for p in points[1:-1]:
        box('Codo',m,*p,*([width*1.24]*3),n=10)


def ring(name,m,x,y,z,r,t,number=28):
    for i in range(number):
        a,b = i*2*pi/number,(i+1)*2*pi/number
        rod(name,m,(x+r*sin(a),y,z+r*cos(a)),(x+r*sin(b),y,z+r*cos(b)),t)


def capture():
    return set(e.s.objects)


def mechanism(label, pivot, pieces, delta=(0,0,0), rotation=(0,0,0), primary=True):
    root=bpy.data.objects.new(label,None)
    e.group.objects.link(root)
    root.location=pivot
    root.empty_display_size=.09
    root['tipo']='accion' if primary else 'respuesta'
    if primary:
        e.s['accion']=label
    bpy.context.view_layer.update()
    for ob in pieces:
        ob.parent=root
        ob.matrix_parent_inverse=root.matrix_world.inverted()
    for frame,t in [(1,0),(48,1)]:
        root.location=Vector(pivot)+Vector(delta)*t
        root.rotation_euler=Vector(rotation)*t
        for attr in ('location','rotation_euler'):
            root.keyframe_insert(data_path=attr,frame=frame)
    e.s.frame_set(1)
    return root


def marker(x,y,z):
    disc('Base de contacto',dark,x,y,z,.108,.042)
    disc('Pulsador',orange,x,y-.042,z,.084,.037)
    disc('Luz de contacto',glow,x,y-.08,z,.038,.008)


def book(x,y,z,m,angle=0):
    for h,c,a,b in ((.011,m,.31,.39),(.047,white,.294,.373),(.083,m,.31,.39)):
        box('Bitácora',c,x,y,z+h,a,b,.05 if c==white else .022,angle)


def flask(x,y,z,m,h=.32):
    for height,r,c in ((.05,.168,metal),(h-.12,.16,m),(.07,.127,dark)):
        box('Recipiente',c,x,y,z+height/2,r,r,height,n=20)
        z+=height
    box('Sello',white,x,y-.081,z-h*.54,.086,.012,.05)


def dial(x,y,z,r):
    disc('Bisel',metal,x,y,z,r,.059)
    disc('Esfera',white,x,y-.06,z,r*.84,.016)
    for i in range(-4,5):
        a=i*.5
        box('Escala',dark if i<3 else orange,x+r*.68*sin(a),y-.079,z+r*.68*cos(a),.016,.01,r*.17).rotation_euler.y=a
    rod('Aguja',orange,(x,y-.095,z),(x+.39*r,y-.095,z+.43*r),.023)
    disc('Centro',dark,x,y-.081,z,.03,.035)


def picture(x,y,z,w,space=False):
    box('Marco',metal,x,y,z,w,.12,w*.52)
    box('Cielo',dark if space else blue,x,y-.065,z,w*.94,.025,w*.47)
    disc('Planeta',orange if space else glow,x+.19*w,y-.08,z+.036*w,w*.145,.012)
    for i in range(int(w*18)):
        size=random.uniform(.005,.019)
        disc('Estrella',white,x+random.uniform(-.44,.44)*w,y-.08,z+random.uniform(-.2,.2)*w,size,.008)
    if not space:
        for i in range(25):
            h=(.11+.048*cos(i*.59)+.028*sin(i))*w
            box('Horizonte',green,x+(i-12)*.036*w,y-.098,z-.22*w+h/2,.037*w,.02,h)


def shell(n,w,d,h):
    e.s.render.resolution_x,e.s.render.resolution_y=1152,648
    e.s.cycles.samples=6
    warm=n in (0,6,7,10,14,16)
    ship=n in (15,16,17,18)
    color=green if warm else orange
    for i in range(-w,w,2):
        for j in range(-d,d,2):
            box('Suelo',blue,i+1,j+1,-.065,1.994,1.994,.13)
        box('Techo',dark if ship else blue,i+1,0,h+.06,1.99,2*d,.12)
        box('Panel posterior',blue if ship else white,i+1,d+.08,h/2,1.993,.16,h)
    for a in SIDES:
        box('Pared',white,a*(w+.08),0,h/2,.16,d*2,h)
        box('Rodapié',dark,a*(w-.055),0,.134,.11,d*2,.268)
        for j in range(-d,d,2):
            box('Montante',metal,a*(w-.085),j,h/2,.17,.16,h)
            box('Cartela',blue,a*(w-.38),j,h-.38,.25,.17,1.07).rotation_euler.y=-a*pi/4
        x=a*min(w*.55,2.4)
        box('Carril eléctrico',dark,x,0,h-.065,.31,d*2,.13)
        for j in range(-d,d,2):
            box('Panel luminoso',glow,x,j+1,h-.15,.22,1.69,.04)
        light((x,0,h-.2),(0,0,0),74*(h/3)**2,(.65,.72,1),3.4)
        box('Dintel',color,a*w*.5,d-.07,h-.2,w,.14,.14)
    box('Frente',metal,0,-d-.08,h/2,2*w,.16,h)
    if ship:
        for j in range(-d+1,d,2):
            box('Costilla',metal,0,j,h-.046,2*w,.18,.092)
    if not warm:
        for a in SIDES:
            x=a*(2.83 if n in (3,4) else 1.25)
            for j in range(-d,d):
                box('Canaleta',dark,x,j+.5,.003,.183,.987,.006)
                for k in range(10):
                    box('Ranura',metal,x,j+.055+k*.097,.007,.134,.018,.004)
    section('Zona de actividad')


def worklight(x,y,h):
    for a in SIDES:
        rod('Suspensor',metal,(x+a*.66,y,h),(x+a*.66,y,h-.34),.044)
    box('Campana',dark,x,y,h-.37,1.62,.29,.1)
    box('Difusor',glow,x,y,h-.43,1.5,.25,.028)
    light((x,y,h-.46),(x,y+.56,.84),100*(h/3)**2,(1,.60,.31),1.65)


def workshop(y):
    bench(0,.38,3.22)
    for a in SIDES:
        x=2*a
        box('Rack',dark,x,y,1.21,1.34,.89,2.42)
        for j in range(7):
            z=.29+.308*j
            box('Servidor',blue,x,y-.46,z,1.21,.11,.268)
            for i in range(9):
                box('Entrada de aire',metal,x-.43+i*.064,y-.526,z,.026,.023,.169)
            for i in range(3):
                disc('Nodo',cyan if (i+j)%4 else orange,x+.23+i*.1,y-.52,z,.022,.026)
        for i in range(3):
            u=x+.16*(i-1)
            pipe('Datos',(orange,metal,green)[i],.079,(u,y,2.42),(u,y,2.65),(u,4,2.65))
        box('Paso de líneas',dark,x,3.95,2.65,.55,.1,.23)
    box('Tablero de útiles',metal,0,3.92,1.59,2.22,.16,1.52)
    for i in range(6):
        x=(i-2.5)*.31
        disc('Gancho',dark,x,3.84,1.95,.041,.145)
        ring('Llave',white,x,3.73,1.9,.078,.032,12)
        rod('Mango',orange if i%2 else green,(x,3.73,1.82),(x,3.73,1.12+.07*i),.075)
    box('Bancada',dark,0,.39,.939,1.54,.54,.158)
    box('Mordaza fija',metal,.5,.39,1.114,.18,.48,.192)
    box('Pieza',green,.26,.39,1.14,.30,.32,.244)
    rod('Husillo',metal,(-.9,.39,1.065),(.06,.39,1.065),.073)
    before=capture()
    box('Mordaza móvil',orange,-.39,.39,1.114,.18,.48,.192)
    mechanism('Ajustar la mordaza',(-.39,.39,1.114),capture()-before,(.41,0,0))
    for i in range(3):
        box('Tuerca',metal,1.1,.2+i*.17,.898,.131,.131,.076,n=6)
    book(-1.24,.41,.86,orange,.24)


def energy(y):
    for i in range(-2,3):
        x=i*1.03
        box('Banco de acumuladores',dark,x,y,1.15,.98,.85,2.3)
        for j in range(5):
            z=.36+j*.39
            box('Módulo',green if j<4-abs(i) else blue,x,y-.46,z,.86,.145,.338)
            box('Asa',metal,x,y-.556,z,.29,.05,.052)
            disc('Carga',cyan if j<4-abs(i) else orange,x+.32,y-.54,z,.034,.018)
        for a in SIDES:
            rod('Borne',metal,(x+.23*a,y,2.3),(x+.23*a,y,2.53),.115)
        box('Puente',orange,x,y,2.53,1.03,.21,.095)
    for a in SIDES:
        pipe('Alimentación',metal,.13,(2.56*a,y,2.53),(3.1*a,y,2.53),(3.1*a,y,.04))
        box('Conector',dark,3.1*a,y,.1,.31,.31,.2,n=12)
    bench(0,0,1.84,orange)
    box('Cuadro de carga',blue,0,.16,1.124,1.54,.29,.528)
    for a in SIDES:
        dial(a*.48,.01,1.13,.207)
    disc('Eje',metal,0,.02,1.12,.147,.17)
    before=capture()
    rod('Palanca',white,(0,-.164,1.12),(0,-.164,1.42),.068)
    disc('Empuñadura',orange,0,-.12,1.42,.083,.14)
    mechanism('Derivar energía',(0,-.164,1.12),capture()-before,rotation=(0,1.15,0))
    pipe('Cable',dark,.048,(.62,.3,1.08),(.62,.47,1.08),(.62,.47,0))


def map_room(y):
    picture(0,3.93,1.55,3.88)
    for a in SIDES:
        bench(a*2.78,y,1.42)
        book(a*2.75,y,.86,green)
        seat(a*2.78,y-.98)
    box('Pie del plano',metal,0,0,.4,1.38,1.38,.8,n=24)
    box('Borde',dark,0,0,.835,2.55,2.55,.145,n=48)
    before=capture()
    box('Plano',green,0,0,.939,2.38,2.38,.062,n=48)
    for x,b,m in [(-.64,-.35,white),(.57,-.42,orange),(.34,.65,white),(-.52,.44,green)]:
        rod('Ruta',glow,(0,0,.985),(x,b,.985),.045)
        box('Módulo',m,x,b,1.063,.37,.38,.186,n=8)
        box('Cubierta',blue,x,b,1.166,.321,.332,.051,n=8)
    box('Plaza',metal,0,0,1.042,.47,.47,.144,n=8)
    mechanism('Orientar la colonia',(0,0,.93),capture()-before,rotation=(0,0,pi/2))
    marker(0,-1.24,.828)


def radio(y):
    box('Pedestal',blue,0,y+.59,.4,.81,.81,.8,n=16)
    rod('Rodamiento',metal,(0,y+.59,.8),(0,y+.59,1.48),.22)
    rod('Soporte',metal,(0,y+.59,1.48),(0,y+.125,1.48),.09)
    before=capture()
    for i in range(8):
        ring('Reflector',white,0,y-.006*i*i,1.48,.14+i*.117,.124,32)
    for a in SIDES:
        rod('Tensor',metal,(a*.91,y-.29,1.48),(0,y-1.09,1.48),.045)
    disc('Cabeza receptora',orange,0,y-.93,1.48,.14,.28)
    disc('Centro',metal,0,y+.04,1.48,.136,.17)
    mechanism('Buscar señal',(0,y+.125,1.48),capture()-before,rotation=(0,0,.59))
    bench(0,-.24,2.45)
    box('Receptor',dark,0,-.13,1.105,2.19,.38,.49)
    for i in range(35):
        h=.046+.249*abs(sin(i*.45))*sin(i*pi/35)**2
        box('Señal',cyan,i*.038-.646,-.333,1.12,.021,.033,h)
    for a in SIDES:
        disc('Sintonía',orange,a*.881,-.32,1.11,.122,.10)
        pipe('Señal',metal,.045,(a*.99,.06,1.16),(a*.99,.297,1.16),(a*.99,.297,.04),(a*.99,y,.04),(0,y,.04))
    for a in SIDES:
        for j in range(5):
            box('Absorbente',green,a*(1.65+.24*j),3.86,1.49,.19,.28,1.91)


def lab(y):
    bench(0,.38,3.28)
    picture(0,5.93,1.51,2.77)
    for a in SIDES:
        bench(a*2.17,y,2.36)
        for j in range(6):
            flask(a*2.17+(j-2.5)*.29,y,.86,(green,white,orange)[j%3],.28+.09*(j%3))
    box('Analizador',blue,.32,.57,1.21,.61,.33,.7)
    box('Brazo',white,.32,.27,1.55,.61,.88,.17)
    box('Objetivo',metal,.32,.132,1.37,.25,.25,.24,n=16)
    box('Lente',cyan,.32,.132,1.24,.21,.21,.025,n=16)
    box('Carril',metal,-.32,.132,.896,1.86,.322,.072)
    before=capture()
    box('Portamuestras',orange,-.61,.132,.963,.57,.29,.062)
    for i in range(3):
        box('Testigo',green if i==1 else white,-.61+.155*(i-1),.132,1.062,.133,.133,.136,n=10)
    mechanism('Examinar las muestras',(-.61,.132,.96),capture()-before,(.93,0,0))
    book(1.24,.41,.86,green,-.23)
    for i in range(5):
        box('Roca',orange,-1.23+i*.24,.64,.958,.197,.177,.196,i,n=5)


def cabin(y):
    box('Litera',blue,-1.22,1.09,.324,1.61,2.77,.648)
    box('Colchón',white,-1.22,1.09,.724,1.63,2.79,.152)
    box('Edredón',green,-1.22,.59,.857,1.64,1.82,.114)
    for i in range(6):
        box('Acolchado',green,-1.22,-.165+.296*i,.911,1.62,.294,.093)
    box('Almohada',orange,-1.22,1.99,.91,1.24,.64,.22,-.095)
    picture(-1.22,3.92,1.65,2.34)
    bench(.95,.55,2.0)
    book(.36,.59,.86,green,.135)
    for i in range(4):
        rod('Crayola',(orange,green,metal,white)[i],(.69,.22+.062*i,.883),(1.02,.24+.062*i,.883),.046)
    box('Pie de lámpara',metal,1.61,.72,.897,.34,.34,.074,n=24)
    rod('Brazo',dark,(1.61,.72,.934),(1.61,.72,1.54),.062)
    before=capture()
    rod('Flexo',orange,(1.61,.72,1.54),(1.22,.72,1.64),.061)
    box('Pantalla',orange,1.22,.72,1.58,.29,.29,.152,n=24)
    box('Bombilla',glow,1.22,.72,1.484,.219,.219,.04,n=24)
    light((1.22,.72,1.45),(1.22,.72,.86),6,(1,.55,.21),.21)
    mechanism('Iluminar el diario',(1.61,.72,1.54),capture()-before,rotation=(0,0,1.33))
    seat(1.76,-.51)
    box('Estante',white,1.11,3.76,1.34,2.3,.48,.095)
    for i in range(9):
        h=.29+.065*(i%3)
        box('Cuento',(orange,green,blue,white)[i%4],.25+i*.134,3.76,1.388+h/2,.13,.32,h)


def clinic(y):
    bench(2.37,y,2.16)
    for j in range(5):
        flask(1.68+j*.32,y,.86,white,.35)
    box('Camilla',blue,0,.52,.329,1.37,2.82,.658)
    box('Espuma',green,0,.52,.756,1.39,2.84,.196)
    box('Reposacabezas',white,0,1.51,.917,.91,.47,.126)
    for a in SIDES:
        box('Guía',metal,.914*a,.52,.063,.277,3.24,.126)
    before=capture()
    for a in SIDES:
        box('Patín',blue,.914*a,1.53,.205,.274,.45,.158)
        box('Montante',white,.914*a,1.53,1.096,.194,.332,1.624)
        box('Banda',green,.914*a,1.53,1.64,.211,.349,.223)
    box('Escáner',white,0,1.53,2.017,2.025,.387,.218)
    box('Lectura',cyan,0,1.53,1.882,1.31,.181,.052)
    mechanism('Recorrer la camilla',(0,1.53,0),capture()-before,(0,-2.06,0))
    box('Monitor',dark,0,4.89,1.55,2.47,.22,1.15)
    points=[(i*.18-1.08,4.754,1.55+z) for i,z in enumerate([0,0,.08,0,-.1,.37,-.29,.08,0,.1,0,0,0])]
    pipe('Pulso',cyan,.033,*points)
    for i in range(3):
        box('Maletín',white,-2.36,y,.23+i*.46,1.13,.79,.46)
        for a,b in ((.32,.091),(.091,.32)):
            box('Cruz',green,-2.36,y-.4,.23+i*.46,a,.025,b)


def water():
    bpy.ops.wm.open_mainfile(filepath=str(ROOT/'agua/NW08-v2.blend'))
    e.s=bpy.context.scene
    section('Control del caudal')
    wheel={o for o in e.s.objects if o.name.split('.')[0] in ('Radio','Volante','Tuerca')}
    assert len(wheel)==5
    mechanism('Abrir el retorno',(-1.039,1.47,1.18),wheel,rotation=(0,pi/2,0))
    gauge=min((o for o in e.s.objects if o.name.startswith('Aguja')),key=lambda o:abs(o.location.x-1.09))
    mechanism('Presión',(1.09,1.6,1.21),[gauge],rotation=(0,-.73,0),primary=False)


def verify(dest):
    bpy.ops.wm.open_mainfile(filepath=str(dest))
    scene=bpy.context.scene
    roots=[o for o in scene.objects if o.get('tipo') in ('accion','respuesta')]
    assert len([o for o in roots if o['tipo']=='accion'])==1
    for o in roots:
        assert o.children and o.animation_data
    start={}
    for f in range(1,49):
        scene.frame_set(f)
        for root in roots:
            if f==1:
                start[root.name]=root.matrix_world.copy()
            if f==48:
                assert root.matrix_world!=start[root.name],root.name
            for o in root.children:
                if o.type=='MESH':
                    low=min((o.matrix_world@Vector(v)).z for v in o.bound_box)
                    if low<-.001:
                        low=min((o.matrix_world@v.co).z for v in o.data.vertices)
                    assert low>=-.001,(o.name,f,low)
    print('VERIFICADO',dest.stem,scene['accion'],len(scene.objects),flush=True)
    scene.frame_set(26)
    scene.render.filepath=str(dest.with_suffix('.png'))
    bpy.ops.render.render(write_still=True)


def build(n,fn,eye,target,lens):
    key=f'nw-{n:02}' if n else 'ap'
    dest=e.out/(key+'.blend')
    if dest.exists():
        raise FileExistsError(dest)
    random.seed(241+n)
    plan=json.loads((e.layouts/'rooms'/(key+'.json')).read_text(encoding='utf8'))
    if n==8:
        water()
    else:
        e.start(key)
        w,d=[a*plan['module']/2 for a in plan['size']]
        h=plan['clearHeight']
        shell(n,int(w),int(d),h)
        fn(d-1.5)
        worklight(target[0],-1.92 if n in (3,19) else target[1]-.75,h)
        light((0,-2,h-.3),target,90,(1,.68,.48),3.4)
        camera=bpy.data.objects.new('Vista infantil',bpy.data.cameras.new('Vista infantil'))
        e.group.objects.link(camera)
        camera.location=eye
        camera.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
        camera.data.lens=lens
        e.s.camera=camera
    e.s['plano']=plan['name']
    e.s.frame_start,e.s.frame_end=1,48
    e.s.frame_set(1)
    e.s.render.filepath=str(dest.with_suffix('.png'))
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
    verify(dest)


BASE = {
    8:(water,None,None,None),
    1:(workshop,(.53,-3.3,1.45),(0,.42,1.23),23),
    9:(energy,(-.75,-3.38,1.43),(0,.65,1.27),22),
    12:(map_room,(1.21,-3.64,1.68),(0,.24,1.14),23),
    13:(radio,(-.76,-3.14,1.47),(0,.39,1.27),22),
    10:(lab,(-.81,-2.45,1.48),(0,.36,1.12),24),
    0:(cabin,(-.31,-2.87,1.42),(0,.63,1.09),25),
    7:(clinic,(1.59,-3.24,1.45),(0,.59,1.15),24),
}

if __name__=='__main__':
    for n,args in BASE.items():
        if sys.argv[-1] in ('base',str(n)):
            build(n,*args)
