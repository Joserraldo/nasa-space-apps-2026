"""Comedor Jezero: estudio de composición desde el banco de la ventana."""
from pathlib import Path
from math import pi, sin, cos
import sys
import bpy
from mathutils import Vector

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
import taller as t
from taller import panel, slab, pipe, lathe, loft
from botanica import hoja, hierba, lechuga, tomate, u
from techo import cuadernas

out=here.parents[1]/'docs/capturas/comedor/laboratorio'
assert bpy.app.background and Path(bpy.data.filepath).resolve()==out/'Jezero-Comedor-cultivo-v4.blend'
dest=out/'Jezero-Comedor-cultivo-v6b.blend'
SHIFT=.545
assert not dest.exists()
scene=bpy.context.scene
t.materials.update({m.name:m for m in bpy.data.materials})
ivory,metal,dark,linen,wood='Ceramica','Titanio','Goma','Lona','Fresno'


def view(pos,focus,lens):
    cam=bpy.context.scene.camera
    cam.location=pos
    cam.rotation_euler=(Vector(focus)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=lens
    bpy.context.view_layer.update()


def render(name):
    s=bpy.context.scene
    s.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)


def lamp(x,d,z,width,power,color,depth=.052):
    bpy.ops.object.light_add(type='AREA',location=(x,-d,z))
    obj=bpy.context.object
    obj.name='Luz '+t.section
    obj.data.shape='RECTANGLE'
    obj.data.size=width
    obj.data.size_y=depth
    obj.data.energy=power
    obj.data.color=color


def inscription(text,x,d,z,size,mat):
    curve=bpy.data.curves.new(text,'FONT')
    curve.body=text
    curve.align_x=curve.align_y='CENTER'
    curve.size=size
    curve.extrude=.001
    curve.materials.append(t.materials[mat])
    obj=bpy.data.objects.new(text,curve)
    scene.collection.objects.link(obj)
    obj.rotation_euler=(pi/2,0,pi)
    obj.location=(x,-d,z)


def portal():
    t.section='Paso Jezero'
    # Sección continua en torno a la puerta, con dos hombros achaflanados.
    for mat,w,z,d,depth,r in [(dark,1.48,2.855,9.76,.37,.25),
                              (ivory,1.435,2.81,9.64,.25,.232),
                              (metal,1.181,2.554,9.624,.112,.184)]:
        path=[(8-w,.015),(8-w,z-r),(8-w+r,z),(8+w-r,z),(8+w,z-r),(8+w,.015)]
        bevel=.19 if mat==ivory else .124
        a,b=w-depth,z-depth
        inner=[(8-a,.015),(8-a,b-bevel),(8-a+bevel,b),
               (8+a-bevel,b),(8+a,b-bevel),(8+a,.015)]
        back={dark:9.93,ivory:9.76,metal:9.76}[mat]
        loft(mat,[[(x,y,h) for x,h in path+inner[::-1]] for y in (back,d)],True,False)
    panel(dark,8,9.62,2.684,1.19,.166,.044,.038)
    inscription('J E Z E R O    /    07',8,9.596,2.684,.103,'Marfil')
    slab(metal,8,9.546,.009,2.122,.264,.018,.008)
    for sign in (-1,1):
        x=8+sign*1.309
        for z in (.21,2.14):
            panel(metal,x,9.621,z,.226,.105,.038)
        leaf=8+sign*.51
        panel('Aluminio',leaf,9.638,.196,.938,.258,.024,.042)
        panel(metal,8+sign*.126,9.637,1.146,.094,.383,.026,.042)
        panel(dark,8+sign*.126,9.618,1.146,.05,.319,.012,.024)
    panel(dark,6.691,9.61,1.29,.169,.335,.06,.036)
    panel('Cultivo',6.691,9.57,1.389,.11,.019,.02)
    pipe('Aluminio',[(6.691,9.58,1.252),(6.691,9.562,1.252)],.05,32)


def garden(x):
    t.section='Jardín comestible'
    panel(dark,x,9.818,1.45,.876,2.90,.224,.075)
    panel(metal,x,9.667,1.51,.784,2.62,.118,.09)
    for a in (-1,1):
        panel(ivory,x+a*.419,9.55,1.51,.085,2.69,.49,.042)
        pipe('Cobre',[(x+a*.344,9.615,.41),(x+a*.344,9.615,2.68)],.018)
    for j in range(5):
        z=.46+j*.564
        slab(ivory,x,9.456,z,.838,.472,.094,.066)
        if j:
            slab('Cultivo',x,9.438,z-.056,.705,.239,.018)
            lamp(x,9.438,z-.067,.65,4,(.84,1,.79),.21)
        if j==4:
            break
        slab(dark,x,9.436,z+.065,.74,.36,.059,.06)
        for k in (-1,0,1):
            cx=x+k*.223
            lathe(metal,cx,9.43,z+.092,[(.072,0),(.096,.071),(.102,.078),(.102,.091)])
            lathe('Goma',cx,9.43,z+.183,[(.081,0),(.079,.009)])
            if (j+k)%3:
                lechuga(cx,9.43,z+.186,u(1.17,1.44))
            else:
                hierba(cx,9.43,z+.186,.96)
            for n in range(5):
                hoja(cx,9.43,z+.186,n*2.4,.132,u(.105,.166),.036,'Salvia',.18,2.73)
    panel(metal,x,9.503,.2065,.751,.413,.406,.041)
    for k in range(4):
        panel(dark,x,9.29,.16+k*.04,.57,.019,.02)


def service(x):
    t.section='Cocina'
    # Compartimentos y campana unidos al casco alrededor de la lámina.
    slab(metal,x,9.575,2.828,4.62,.71,.14,.06)
    slab(ivory,x,9.561,2.935,4.64,.738,.074,.05)
    slab('Difusor',x,9.321,2.748,4.28,.069,.02)
    lamp(x,9.321,2.735,4.23,57,(1,.8,.61))
    for sign in (-1,1):
        cx=x+sign*1.775
        width=.856
        panel(metal,cx,9.84,2.235,width,1.046,.18,.041)
        for j in range(2):
            z=1.852+j*.456
            slab(wood,cx,9.547,z,width,.406,.048,.026)
            for k in range(3):
                a=cx+(k-1)*.24
                if j==1:
                    for n in range(2+k%2):
                        lathe(ivory,a,9.512,z+.024+n*.061,[(.047,0),(.089,.083),(.086,.087),(.073,.063),(.044,.018)])
                else:
                    h=.201+.054*((j+k)%2)
                    lathe('Aluminio',a,9.5,z+.024,[(.07,0),(.08,.014),(.08,h),(.07,h+.01)])
                    lathe([linen,'Cobre','Ribete'][j//2+k%2],a,9.5,z+.024,[(.082,.049),(.082,.117)])
                    lathe(dark,a,9.5,z+h+.034,[(.075,0),(.076,.023),(.065,.029)])
        for edge in (-1,1):
            panel(ivory,cx+edge*.453,9.637,2.235,.05,1.046,.586)
    slab('Goma',x,9.235,.073,4.486,.07,.146)


def lounge():
    t.section='Rincón de la tripulación'
    for side in (-1,1):
        def X(a):
            return 8+side*(8-a)
        slab(dark,X(.674),5.7,.21,.898,2.95,.42,.109)
        for k in (-1,0,1):
            d=5.7+k*.955
            slab(linen,X(.728),d,.465,.768,.943,.114,.086)
            slab(linen,X(.426),d,.801,.197,.936,.643,.083)
            slab('Ribete',X(.426),d,1.076,.2,.939,.012,.084)
        lathe(metal,X(1.54),5.7,.001,[(.3,0),(.287,.034),(.116,.095),(.079,.66),(.236,.72)])
        slab(dark,X(1.54),5.7,.733,.864,1.776,.077,.28)
        slab(wood,X(1.54),5.7,.782,.877,1.788,.042,.29)
        for k in (-1,1):
            if side==-1 and k==-1:
                continue
            lathe(ivory,X(1.58),5.7+k*.48,.803,[(.064,0),(.103,.076),(.101,.08),(.079,.028)])
        lathe('Cobre',X(1.52),5.7,.803,[(.07,0),(.092,.132),(.079,.138)])
        hierba(X(1.52),5.7,.941)
        for z in (1.26,2.407):
            slab(metal,X(.252),5.7,z,.154,3.03,.082)
        for k in range(17):
            slab(wood,X(.209),4.36+k*.166,1.835,.065,.105,1.066)
        slab('Difusor',X(.288),5.7,2.358,.052,2.88,.016)
        lamp(X(.288),5.7,2.347,.05,18,(1,.74,.52),2.84)


def first_harvest():
    t.section='Primera cosecha'
    x,d=6.276,2.485
    slab(linen,x,d,.827,.804,.394,.014,.082)
    slab('Marfil',x,d,.845,.776,.376,.023,.072)
    for s in (-1,1):
        slab('Cobre',x+s*.374,d,.868,.024,.207,.04,.01)
    for i,(a,b,r,c) in enumerate([(-.198,.053,.071,'Pinton'),(-.282,-.055,.057,'Rojo'),
                                  (-.138,-.072,.061,'Rojo'),(-.027,.032,.055,'Dorado')]):
        tomate(x+a,d+b,.857,r,c,6+i,.85)
    for a,b in [(.113,.016),(.25,-.032)]:
        lathe(linen,x+a,d+b,.8565,[(.05,0),(.065,.048),(.063,.055),(.057,.05),(.046,.009)])
        lechuga(x+a,d+b,.866,1.02,True)
    for i in range(3):
        hoja(x-.085,d-.118,.858,3.43+i*.47,.125,.024,.024,'Albahaca')
    # Cuaderno de campo abierto y lápiz en el banco de observación.
    slab(linen,1.534,5.295,.812,.43,.29,.018,.02)
    for s in (-1,1):
        slab('Marfil',1.534+s*.104,5.295,.825,.202,.275,.009,.008)
    pipe('Dorado',[(1.36,5.35,.835),(1.46,5.21,.835)],.006)


def utilities():
    # El mazo longitudinal entra en el registro del mamparo. Dos derivaciones
    # separadas alimentan la campana y el carril vertical de cada huerto.
    t.section='Distribución'
    for sign in (-1,1):
        def X(a):
            return 8+sign*a
        for axis in (2.374,4.764,7.154):
            panel(metal,X(axis),9.872,3.108,.293,.18,.116,.021)
            for offset in (-.08,0,.08):
                pipe(dark,[(X(axis+offset),9.786,3.114),(X(axis+offset),9.814,3.114)],.039,16)
            for d in (1.67,3.09,5.17,6.77,8.67):
                slab(metal,X(axis),d,3.069,.268,.053,.02,.007)
                for side in (-1,1):
                    slab(metal,X(axis+side*.126),d,3.129,.016,.053,.10,.006)
        # Pasacables de la campana y caja de conexión del jardín.
        panel(metal,X(4.764),9.849,2.995,.206,.054,.123)
        # Toma bajo la bandeja, dos salidas con prensaestopas independientes.
        slab(metal,X(2.374),9.453,3.043,.264,.194,.072,.021)
        slab(dark,X(1.994),9.453,2.787,.32,.196,.048,.019)
        slab(metal,X(1.994),9.453,2.82,.282,.175,.018,.012)
        for k,mat in enumerate((dark,'Cobre')):
            d=9.418+k*.07
            lathe('Aluminio',X(1.994),d,2.829,[(.027,0),(.027,.018),(.018,.024),(.018,.037)],12)
            pipe('Aluminio',[(X(2.242),d,3.043),(X(2.206),d,3.043)],.022,12)
            bend=[(X(2.117-.123*sin(i*pi/16)),d,2.92+.123*cos(i*pi/16)) for i in range(9)]
            pipe(mat,[(X(2.207),d,3.043),*bend,(X(1.994),d,2.865)],.012,12)
        for side in (-1,1):
            cx=X(1.994)+side*.344
            for h in (.395,2.701):
                lathe(metal,cx,9.615,h,[(.032,0),(.032,.056)])
        # Canaleta de lectura anclada al panel lateral.
        slab(metal,X(7.808),5.7,2.761,.045,.096,.626)
        slab(dark,X(7.485),5.7,3.091,.69,.096,.047)
        for d in (4.42,5.7,6.98):
            slab(metal,X(7.827),d,2.402,.042,.104,.078)
        # Las luces de área coinciden con las caras de los difusores.
        for d in (.5,4,7.45,9.69):
            for a,b in [(1.02,2.18),(2.57,4.57),(4.96,6.82)]:
                lamp(X((a+b)/2),d,3.05,b-a-.02,6*(b-a),(1,.91,.8),.076)
    for d in (1.758,2.442):
        lamp(6,d,2.568,1.98,39,(1,.81,.61),.038)
    for x in (4.69,7.31):
        lathe(metal,x,2.1,3.138,[(.028,0),(.028,.035),(.062,.0415)])
    for o in scene.objects:
        if o.name in ('Area','Area.001','Area.002','Area.004','Area.005'):
            o.hide_render=True
            o.hide_set(True)


def relocate():
    # Algunas mallas agrupan piezas de los dos lados y del huerto opuesto.
    for obj in scene.objects:
        if obj.type!='MESH' or obj.name.split('_')[0] not in {
                'Marco','Arte','Raices','Puerta','Agua','Surtidor','Chorro',
                'Reserva','Rabanos','Semillas','Hojas'}:
            continue
        assert obj.data.users==1 and obj.location.length<.0001
        for v in obj.data.vertices:
            if v.co.y < -8:
                v.co.x+=SHIFT if v.co.x>8 else -SHIFT
                if obj.name=='Raices_Titanio':
                    # Los montantes terminan entre los dos travesaños.
                    v.co.z=1.16+(v.co.z-1.16)*(.354/.47)
        obj.data.update()


def compose():
    relocate()
    cuadernas(revision=True,retiro=SHIFT)
    t.flush(replace_group='Cuadernas')
    t.parts.clear()
    portal()
    for x in (6.006,9.994):
        garden(x)
    for x in (3.7-SHIFT,12.3+SHIFT):
        service(x)
    lounge()
    first_harvest()
    utilities()
    t.flush()


seat=((6.23,-1.22,1.34),(7.93,-9.6,1.466),17)
scene.render.resolution_x=1440
scene.render.resolution_y=720
scene.render.resolution_percentage=100
view(*seat)
compose()
scene.cycles.samples=16
scene.render.filepath=str(out/'mesa-v6b.png')
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(dest))
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
print('REOPEN',bpy.data.filepath,len(bpy.context.scene.objects),flush=True)
for prefix in ('Cocina','Raices','Surtidor','Reserva','Semillas','Rabanos'):
    limit=min(abs(v.co.x-8) for obj in bpy.context.scene.objects
              if obj.name.startswith(prefix+'_') for v in obj.data.vertices)
    gap=limit-(1.994+.419+.085/2)
    print('HOLGURA',prefix,round(gap*1000,1),'mm',flush=True)
    assert gap>.02
render('mesa-v6b')
bpy.context.scene.cycles.samples=8
view((7.97,-6.7,1.55),(8,-9.61,1.51),19)
render('puerta-v6b')
view((6.71,-7.64,2.3),(5.75,-9.67,2.65),36)
render('conexion-v6b')
