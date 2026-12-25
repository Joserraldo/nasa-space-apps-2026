"""Exterior de cosecha. Blender -b --factory-startup -P tools/distrito.py -- v6b"""
import math
from math import pi, sin, cos, atan2, hypot
import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0,str(Path(__file__).parent))
import escenarios as e
from escenarios import (part as box, rod, section, light, white, dark, green,
                        blue, orange, cyan, glow, metal)
from salas import pipe, SIDES, ROOT

random.seed(158)
e.out=ROOT/'distrito'
e.out.mkdir(exist_ok=True)
e.start('Jezero-C3-'+sys.argv[-1])
s=e.s
s.render.resolution_x,s.render.resolution_y=1800,1012
s.cycles.samples=10
s.cycles.transparent_max_bounces=12
s.cycles.max_bounces=4
section('01 | Depresión de Jezero')
with bpy.data.libraries.load(str(ROOT/'relieve/C3-v3.blend')) as (src,data):
    data.objects=[k for k in src.objects if k=='Jezero' or k.startswith('Fragmento')]
for ob in data.objects:
    if ob.name=='Jezero':
        terrain=ob
        for v in terrain.data.vertices:
            x,y,z=v.co
            v.co.z=z*min(1,max(0,abs(x-1)-27,abs(y+1)-19)/5)
        terrain.data.update()
        for face in ob.data.polygons:
            face.use_smooth=True
        e.group.objects.link(ob)
    elif not (-26<ob.location.x<29 and -20<ob.location.y<17):
        e.group.objects.link(ob)
bpy.context.view_layer.update()


def palette(name,lo,hi):
    mat=e.mats[white].copy()
    mat.name=name
    ramp=next(n.color_ramp for n in mat.node_tree.nodes if n.type=='VALTORGB')
    for stop,rgb in zip(ramp.elements,(lo,hi)):
        stop.color=(*rgb,1)
    e.mats.append(mat)
    return len(e.mats)-1


clay=palette('Basalto oxidado',(.24,.059,.033),(.64,.195,.081))
dust=palette('Polvo compactado',(.58,.19,.115),(.86,.34,.164))
cell=palette('Fotovoltaico',(.014,.02,.097),(.077,.098,.29))
leaf=palette('Follaje',(.10,.34,.096),(.61,.84,.18))
glass=palette('Vidrio solar',(.028,.18,.25),(.11,.55,.60))
tree=e.mats[glass].node_tree
out=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
source=out.inputs[0].links[0].from_socket
mix=tree.nodes.new('ShaderNodeMixShader')
mix.inputs[0].default_value=.58
tree.links.new(source,mix.inputs[1])
tree.links.new(tree.nodes.new('ShaderNodeBsdfTransparent').outputs[0],mix.inputs[2])
tree.links.new(mix.outputs[0],out.inputs[0])
clear=len(e.mats)
e.mats.append(e.mats[glass].copy())
e.mats[clear].name='Hoja laminada del túnel'
next(n for n in e.mats[clear].node_tree.nodes if n.type=='MIX_SHADER').inputs[0].default_value=.875


def ground(x,y):
    hit,p,*_=terrain.ray_cast((x,y,70),(0,0,-1))
    assert hit
    return p.z


for i in range(95):
    x,y=random.uniform(-36,38),random.uniform(-27,25)
    if -26<x<30 and -21<y<18:
        continue
    size=random.uniform(.2,1.46)
    for j in range(7):
        u,v=x+random.gauss(0,1.55),y+random.gauss(0,.84)
        r=size/(1+j*.71)
        stone=box('Escama',clay,u,v,ground(u,v),r,r*random.uniform(.41,.87),r*.63,random.random()*6,n=random.randint(5,8))
        stone.rotation_euler.y=random.uniform(-.6,.6)


def line(name,m,a,b,width,z,h):
    x,y=a
    u,v=b
    return box(name,m,(x+u)/2,(y+v)/2,z,hypot(u-x,v-y),width,h,atan2(v-y,u-x))


def slab(x,y,z,r,h,m,n=24):
    return box('Anillo',m,x,y,z,2*r,2*r,h,n=n)


def beacon(x,y):
    for z,r,h,m in [(.1,.188,.2,dark),(.38,.106,.36,white),(.631,.108,.142,cyan),(.74,.133,.076,metal)]:
        slab(x,y,z,r,h,m,10)


def skin(name,m,vertices,faces):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.materials.append(e.mats[m])
    ob=bpy.data.objects.new(name,mesh)
    e.group.objects.link(ob)
    return ob


def road(*points):
    # El mismo corte a inglete termina una losa y empieza la siguiente.
    pts=list(map(Vector,points))
    normals=[Vector((-d.y,d.x)).normalized() for d in (b-a for a,b in zip(pts,pts[1:]))]
    joins=[normals[0]]+[(a+b)/(1+a.dot(b)) for a,b in zip(normals,normals[1:])]+[normals[-1]]
    for a,b,l,r in zip(pts,pts[1:],joins,joins[1:]):
        count=max(1,round((b-a).length/1.55))
        def at(t,side):
            return (a+l*side).lerp(b+r*side,t/count)
        for j in range(count):
            def tile(name,m,low,high,z,h,gap):
                vs=[(*at(t,k),height) for height in (z,z+h) for t,k in
                    [(j+gap,low),(j+1-gap,low),(j+1-gap,high),(j+gap,high)]]
                skin(name,m,vs,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)])
            tile('Placa encajada',metal,-1.045,1.045,0,.063,.004)
            for k in SIDES:
                if a.y==-5.647 and ((k==1 and abs(at(j+.5,0).x+6.9)<1.1) or (k==-1 and abs(at(j+.5,0).x+9)<2.2)):
                    continue
                if a.y==-15.4 and k==1 and min(abs(at(j+.5,0).x-x) for x in (3.79,19.2))<1.16:
                    continue
                tile('Filete',white,k*.934-.022,k*.934+.022,.063,.004,.014)
            if j%2==1:
                tile('Guía',glow,-.031,.031,.063,.005,.35)


spans=[]


def tube(a,b,r1,r2):
    u,v=b[0]-a[0],b[1]-a[1]
    length=hypot(u,v)
    u,v=u/length,v/length
    def pos(t,z=1.52,s=0):
        return (a[0]+u*t-v*s,a[1]+v*t+u*s,z)
    end=length-r2
    angle=atan2(v,u)
    def beam(name,m,t,z,s,w,d,h):
        return box(name,m,*pos(t,z,s),w,d,h,angle)
    profile=[(-.94,-1.19),(.94,-1.19),(1.21,-.88),(1.21,.74),(.78,1.19),(-.78,1.19),(-1.21,.74),(-1.21,-.88)]
    def sleeve(name,m,t,q,outer,inner):
        vs=[pos(x,1.72+z*k,y*k) for k in (outer,inner) for x in (t,q) for y,z in profile]
        faces=[]
        for i in range(8):
            j=(i+1)%8
            faces.extend([(i,j,j+8,i+8),(i+16,i+24,j+24,j+16),
                          (i,i+16,j+16,j),(i+8,j+8,j+24,i+24)])
        skin(name,m,vs,faces)
    start,stop=r1+.96,end-.96
    assert stop>start
    spans.append((pos(start,1.72),pos(stop,1.72)))
    for t,k in [(r1,1),(end,-1)]:
        beam('Cámara de acoplamiento',white,t+.32*k,1.67,0,1.18,2.79,2.87)
        beam('Mamparo estanco',blue,t+.91*k,1.72,0,.09,2.39,2.43)
        for side in SIDES:
            beam('Hoja interior',metal,t+.959*k,1.65,side*.455,.038,.898,2.11)
            beam('Mirilla',glass,t+.985*k,1.94,side*.455,.024,.52,.55)
        for off,width,m,scale in [(.82,.18,dark,1.13),(.98,.16,white,1.16),(1.09,.06,orange,1.10)]:
            sleeve('Brida',m,t+off*k-width/2,t+off*k+width/2,scale,.95)
        beam('Zapata',metal,t+.61*k,.19,0,1.03,2.82,.38)
    mid=(start+stop)/2
    size=stop-start
    beam('Paso interior',metal,mid,.495,0,size,2.08,.22)
    beam('Cubierta aislante',white,mid,2.934,0,size,1.61,.116)
    sleeve('Cristal del pasaje',clear,start,stop,1,.993)
    for side in SIDES:
        beam('Canal de servicio',dark,mid,.76,1.19*side,size,.21,.42)
        for z,m in [(.72,orange),(.86,green)]:
            rod('Línea de servicio',m,pos(start,z,1.318*side),pos(stop,z,1.318*side),.085)
        beam('Luminaria',glow,mid,2.79,.63*side,size,.076,.062)
        beam('Pasamanos',metal,mid,1.53,1.067*side,size,.061,.054)
        for t in (start+.18,stop-.18):
            beam('Caja de paso',blue,t,.79,1.32*side,.36,.26,.51)
            beam('Portafusible',white,t,.79,1.455*side,.24,.024,.32)
            beam('Estado',cyan,t,.84,1.473*side,.147,.016,.059)
    bays=max(1,round(size/1.65))
    for i in range(1,bays):
        t=start+i*size/bays
        sleeve('Costilla abierta',white,t-.078,t+.078,1.057,.977)
        for side in SIDES:
            beam('Anclaje interior',metal,t,1.53,1.137*side,.059,.158,.081)
        if i%2:
            beam('Cuna',blue,t,.285,0,.46,2.61,.33)
            for side in SIDES:
                beam('Anclaje',metal,t,.09,side*.91,.74,.73,.18)
                beam('Abrazadera',white,t,.78,side*1.32,.137,.158,.39)


def module(x,y,r,farm=False):
    for z,h,m,factor in [(.21,.42,dark,1),(.81,.78,white,.99),(1.22,.16,metal,1.01),(1.36,.12,cyan,.97)]:
        slab(x,y,z,r*factor,h,m,16)
    high=3.55 if farm else 2.24
    for j in range(16):
        a,b=j*pi/8,(j+1)*pi/8
        def vertex(t,q,z):
            return x+r*q*cos(t),y+r*q*sin(t),z
        def point(t,k):
            return vertex(t, .955*cos(k*.28),1.414+high*sin(k*.28))
        for k in range(4):
            vs=[point(a,k),point(b,k),point(b,k+1),point(a,k+1)]
            mesh=bpy.data.meshes.new('Panel')
            mesh.from_pydata(vs,[],[(0,1,2,3)])
            mesh.materials.append(e.mats[glass if farm or k<2 else white])
            e.group.objects.link(bpy.data.objects.new('Panel curvo',mesh))
            rod('Meridiano',white,vs[0],vs[3],.109)
            rod('Travesaño',metal,vs[0],vs[1],.082)
        rod('Montante',metal,vertex(a,.998,.17),vertex(a,.998,1.31),.18)
        if j%2==0:
            p,q,_=vertex(a,1.035,.15)
            slab(p,q,.152,.27,.304,metal,8)
            rod('Contrafuerte',white,(p,q,.18),vertex(a,.96,1.11),.194)
    top=1.414+high*sin(1.12)
    slab(x,y,top,.436*r,.26,white)
    slab(x,y,top+.185,.352*r,.13,metal)
    slab(x,y,top+.29,.243*r,.095,green)
    if farm:
        for i in range(-3,4):
            for j in range(-3,4):
                if i*i+j*j>11:
                    continue
                u,v=x+i*.81,y+j*.81
                box('Cultivo',dark,u,v,1.51,.67,.72,.19)
                for k in range(5):
                    t=k*pi*.4
                    rod('Hoja',leaf if k%2 else green,(u,v,1.59),(u+.215*cos(t),v+.215*sin(t),1.84+random.random()*.29),.161)
    else:
        for j in range(8):
            a=j*pi/4
            box('Estación',dark,x+.61*r*cos(a),y+.61*r*sin(a),1.67,.65,.71,.49,a)
            box('Luz de trabajo',glow,x+.61*r*cos(a),y+.61*r*sin(a),1.932,.36,.49,.045,a)
    hub=(x,y)==(0,0)
    if hub:
        x,r=-1.86,2.52
        box('Adaptador de esclusa',white,x,y-r+.72,1.24,2.66,2.09,2.48)
    box('Esclusa',white,x,y-r,1.32,2.697,1.73,2.64)
    e.door(x,y-r-.91,orange)
    front=y-r-1.11
    box('Visera de acceso',metal,x,front+.16,2.64,2.89,1.04,.194)
    box('Luz de umbral',glow,x,front-.26,2.54,1.72,.112,.043)
    box('Indicador de destino',green if farm else blue,x,front+.026,2.32,1.23,.12,.36)
    if farm:
        for a in SIDES:
            rod('Brote',white,(x,front-.055,2.219),(x+a*.162,front-.055,2.415),.093)
    elif hub:
        for j in range(5):
            box('Radio',cyan,x+(j-2)*.091,front-.049,2.32,.055,.044,.27-.087*abs(j-2))
    else:
        for j in range(3):
            box('Cubierto',white,x+(j-1)*.125,front-.049,2.32,.067,.044,.206)
    for a in SIDES:
        box('Testigo',cyan,x+a*1.255,y-r-.896,1.39,.106,.095,.78)
        box('Cierre',metal,x+a*.291,front,1.09,.078,.087,.32)
        box('Ojo de buey',blue,x+a*.443,front,1.66,.531,.093,.39)
        p=x+a*1.075
        pipe('Pasamanos',orange,.067,(p,front+.18,1.21),(p,front-.18,1.21),(p,front-.85,.89),(p,front-.85,.14))
    for i in range(4):
        h=.063+.085*(4-i)
        box('Peldaño',metal,x,front-.112-i*.248,h/2,2.26,.247,h)
        box('Nariz',white,x,front-.208-i*.248,h,2.16,.037,.012)
    box('Lector',blue,x+.776,front,1.17,.17,.094,.285)
    box('Acceso',cyan,x+.776,front-.055,1.211,.112,.023,.084)


def panel(x,y):
    slab(x,y,.115,.74,.23,metal,8)
    slab(x,y,.832,.199,1.21,white)
    rod('Eje solar',dark,(x-2.36,y,1.49),(x+2.36,y,1.49),.205)
    for a in SIDES:
        rod('Tirante',metal,(x,y,.46),(x+1.81*a,y,1.47),.116)
    def plate(name,m,u,v,h,w,d,t):
        box(name,m,x+u,y+v*cos(.34)-h*sin(.34),1.65+v*sin(.34)+h*cos(.34),w,d,t).rotation_euler.x=.34
    plate('Marco',white,0,0,0,4.91,2.98,.135)
    for i in range(6):
        for j in range(4):
            plate('Celda solar',cell,(i-2.5)*.795,(j-1.5)*.71,.083,.758,.68,.039)
    for j in range(8):
        plate('Colector',blue,0,(j-3.5)*.355,.105,4.74,.017,.013)
    pipe('Bajada',orange,.074,(x+.4,y,1.52),(x+.4,y,.25),(x,y,.25))


def power(x,y):
    box('Bastidor',blue,x,y,.159,4.88,2.25,.318)
    for i in range(4):
        u=x+(i-1.5)*1.12
        box('Acumulador',white,u,y,1.42,1.078,1.88,2.21)
        box('Cuadro',dark,u,y-.951,1.43,.8,.09,1.74)
        for k in range(6):
            box('Nivel',cyan if k<5-i%2 else blue,u,y-1.01,.91+k*.174,.511,.039,.106)
        for j in range(5):
            box('Radiador',metal,u,y-.59+j*.29,2.574,.78,.169,.105)


def relay(x,y):
    slab(x,y,.221,1.45,.442,metal,8)
    slab(x,y,1.43,.48,1.98,white)
    for j in range(4):
        a=j*pi/2
        rod('Apoyo',blue,(x+1.25*cos(a),y+1.25*sin(a),.35),(x,y,2.36),.256)
    slab(x,y,2.549,.695,.317,orange)
    center=Vector((x,y,3.08))
    axis=Vector((.35,-.55,.77)).normalized()
    right=axis.cross(Vector((0,0,1))).normalized()
    up=axis.cross(right)
    vertices=[center]
    faces=[]
    for j in range(1,9):
        for i in range(32):
            a=pi*i/16
            v=center+.268*j*(cos(a)*right+sin(a)*up)+axis*(j*.107)**2
            vertices.append(v)
            k=1+(j-1)*32+i
            l=1+(j-1)*32+(i+1)%32
            faces.append((0,k,l) if j==1 else (k-32,k,l,l-32))
            if j==8 and i%8==0:
                rod('Tensor',metal,v,center+axis*1.98,.063)
    mesh=bpy.data.meshes.new('Parábola')
    mesh.from_pydata(vertices,[],faces)
    mesh.materials.append(e.mats[white])
    e.group.objects.link(bpy.data.objects.new('Antena de alta ganancia',mesh))
    rod('Eje',dark,(x,y,2.66),center,.559)
    rod('Receptor',orange,center+axis*1.79,center+axis*2.23,.323)
    for i in range(32):
        rod('Perímetro',metal,vertices[225+i],vertices[225+(i+1)%32],.09)


def feed(name,*nodes):
    section(name)
    for a,b in zip(nodes,nodes[1:]):
        line('Bandeja protegida',dark,a,b,.574,.083,.166)
        for j,m in enumerate((orange,green,white)):
            rod('Línea',m,(*a,.218+j*.09),(*b,.218+j*.09),.084)
        for i in range(math.ceil(math.dist(a,b)/1.54)):
            t=i/math.ceil(math.dist(a,b)/1.54)
            x,y=(p+t*(q-p) for p,q in zip(a,b))
            box('Soporte',metal,x,y,.218,.693,.133,.436,atan2(a[0]-b[0],b[1]-a[1]))
    for x,y in nodes:
        box('Registro',blue,x,y,.256,.745,.745,.512)
        box('Tapadera',white,x,y,.542,.768,.768,.073)


def shed(x,y):
    box('Taller',white,x,y,1.91,6.28,5.46,3.82)
    box('Bastidor',metal,x,y,3.79,6.43,5.61,.302)
    box('Bahía',dark,x,y-2.74,1.61,4.661,.14,3.19)
    for i in range(6):
        box('Persiana',blue,x,y-2.841,3.02-i*.143,4.56,.115,.131)
    for a in SIDES:
        box('Pilar',metal,x+2.631*a,y-2.765,1.75,.45,.46,3.5)
        box('Baliza',cyan,x+2.631*a,y-3.012,2.35,.157,.044,1.04)
        slab(x+a*1.54,y,4.08,1.19,.298,dark)
        for i in range(9):
            angle=pi*2*i/9
            box('Ventilador',metal,x+a*1.54+.55*cos(angle),y+.55*sin(angle),4.254,1.013,.233,.081,angle+.23)
        slab(x+a*1.54,y,4.312,.292,.104,white)
    for i in range(8):
        box('Rejilla',metal,x+3.15,y-.72,1.23+.142*i,.08,1.46,.081)
    for i in range(3):
        p=y+1.46+i*.274
        pipe('Intercambio térmico',orange if i==0 else blue,.177,(x-2.54,p,3.88),(x-2.54,p,4.26),(x+2.54,p,4.26),(x+2.54,p,3.88))
    box('Dársena',metal,x,y-4.667,.0315,4.14,1.87,.063)
    for a in SIDES:
        box('Límite de dársena',orange,x+a*1.901,y-4.667,.068,.106,1.86,.01)
        for i in range(6):
            box('Banda de precaución',white,x+a*1.901,y-5.41+i*.3,.076,.109,.145,.009)
    parked=set(e.group.objects)
    e.rover(x,y-4.94)
    for ob in set(e.group.objects)-parked:
        ob.location.z+=.063


section('02 | Vías y esclusas')
road((-.73,-5.647),(-11.2,-5.647),(-12.72,-4.02),(-12.72,3.46),(-11.24,4.94),(-10.6,4.94))
road((-6.9,-6.692),(-6.9,-11.59),(-6.38,-12.98),(-4.31,-14.89),(-2.97,-15.4),
     (19.2,-15.4),(24.16,-13.66),(25.64,-11.93),(25.64,-2.14),(24.12,-.42),(20.2,-.42),(20.2,.832))
road((19.2,-12.9),(19.2,-14.355))
for x,y in [(-2.47,-6.68),(-8.51,-6.68),(-5.7,-9.56),(-8.1,-11.03),(-2.7,-16.6),
            (1.91,-14.2),(5.6,-14.2),(10,-16.6),(14,-16.6),(17.68,-14.16),
            (24.45,-9),(26.81,-5.5),(23.4,.76)]:
    beacon(x,y)
section('03 | Mando, vivienda y huerto')
module(0,0,3.13)
module(3.79,-9.15,3.18)
module(19.2,-6.95,3.86,True)
tube((0,0),(3.79,-9.15),2.59,2.69)
tube((3.79,-9.15),(19.2,-6.95),2.73,3.29)
tube((-9,1),(0,0),2.91,2.65)
section('04 | Mantenimiento y llegadas')
shed(-9,1)
e.section('Pista')
e.surface(dict(id='MI-07'))
for o in e.group.objects:
    o.location+=Vector((20.2,7.35,0))
for i in range(4):
    box('Escalón',blue,20.2,1.82-i*.29,.212-i*.044,2.33,.289,.424-i*.088)
section('05 | Parque solar y almacenamiento')
for x in (-21,-15.73):
    for y in (-6,-1,4,9):
        panel(x,y)
panel(16.4,-1.6)
power(-9,7.32)
section('06 | Enlace orbital y radio local')
relay(8.8,6.6)
for x,y in [(-5,6.6),(5,4.8)]:
    slab(x,y,.18,.69,.36,metal)
    slab(x,y,2.63,.114,4.62,white)
    for k in range(3):
        slab(x,y,4.32+.249*k,.497,.117,blue)
    slab(x,y,5,.127,.187,glow)
    for a in SIDES:
        rod('Tensor',metal,(x,y,3.64),(x+a*.97,y,.061),.044)
        slab(x+a*.97,y,.07,.125,.14,metal)
for x in (-21,-15.73):
    feed('Ramal solar',(x,-6),(x,-1),(x,4),(x,9),(x,11))
feed('07 | Generación y distribución',(-21,11),(-15.73,11),(-9,11),(-9,7.32),(-5,6.6),(0,5.92),(0,2.84))
feed('08 | Enlace de datos',(0,5.92),(5,4.8),(8.8,6.6))
feed('09 | Huerto autónomo',(16.4,-1.6),(19.2,-1.6),(19.2,-3.46))
feed('10 | Taller',(-9,7.32),(-9,3.63))
section('11 | Agua y almacenamiento térmico')
for i in range(3):
    x=2.77+i*1.47
    e.tank(x,2.59,2.86,white,.627)
    pipe('Admisión',green,.178,(x,2.59,2.86),(x,2.59,3.17),(x,2.04,3.17))
pipe('Recuperación',metal,.185,(5.71,2.04,3.17),(2.45,2.04,3.17),(2.45,2.04,.86),(1.71,1.14,.86))
section('12 | Turno de mantenimiento')
for x,y in [(-5.11,-2.4),(-4.09,-2.4),(-5.11,-3.22),(16.38,-10.57),(17.43,-10.57),(15.87,.18)]:
    box('Contenedor',orange,x,y,.375,.98,.74,.75)
    for a in SIDES:
        box('Cincha',blue,x+a*.303,y,.38,.092,.76,.771)
    box('Asa',metal,x,y-.39,.48,.323,.058,.095)
e.rover(7.76,-12.98)
for x,y in [(7.76,-12.98),(-9,-3.94)]:
    parked=set(e.group.objects)
    for k in (-1.15,0,1.15):
        for a in SIDES:
            rod('Cubo',blue,(x+k,y+1.15*a,.49),(x+k,y+1.19*a,.49),.29)
    for a in SIDES:
        box('Marco de cabina',metal,x+.42,y+a*.749,1.54,.062,.068,.53)
        box('Pasamanos lateral',white,x+.46,y+a*.745,1.107,1.16,.104,.072)
        box('Amarre',metal,x-.91+a*.246,y,1.193,.082,1.31,.56)
    box('Techo',metal,x+.42,y,1.956,1.67,1.46,.094)
    slab(x-.18,y,2.09,.12,.2,orange,12)
    rod('Radio',dark,(x-.18,y,2.16),(x-.18,y,2.54),.045)
    box('Parabrisas frontal',blue,x+1.274,y,1.53,.062,1.26,.553)
    if x==-9:
        for ob in set(e.group.objects)-parked:
            ob.location.z+=.063
for x in (6.03,9.49):
    box('Límite de carga',dust,x,-12.98,.009,.104,2.51,.018)
box('Base de recarga',metal,7.76,-11.32,.1,1.19,.74,.2)
box('Toma',white,7.76,-11.32,.89,.694,.51,1.41)
box('Diagnóstico',green,7.76,-11.59,1.34,.511,.06,.21)
pipe('Umbilical',orange,.099,(7.51,-11.57,1.1),(7.11,-11.78,.74),(6.86,-11.97,.72),(6.86,-12.31,1.09))
pipe('Suministro',dark,.16,(7.76,-11.15,.21),(7.76,-9.57,.21),(7.76,-9.57,.75))
for i in range(4):
    slab(7.76,-11.04+i*.395,.102,.17,.204,metal,8)
for i in range(32):
    x,y=random.choice([(-2,-10),(12,-10.49),(22.75,-4),(9,1),(14,-4),(-8,-14)])
    for j in range(5):
        u,v=x+random.gauss(0,.46),y+random.gauss(0,.28)
        r=random.uniform(.054,.36)
        box('Laja',clay,u,v,.03,r,r*.76,r*.53,random.random()*pi,n=6)
for x,y in [(-2.37,-5.55),(4.71,-15.4),(19.2,-13.7),(-8.33,-5.88)]:
    for a in SIDES:
        box('Bota',blue,x+.114*a,y+a*.075,.219,.183,.32,.312)
        box('Pierna',white,x+.114*a,y+a*.075,.51,.189,.223,.408)
        rod('Manga',white,(x+.205*a,y,1.16),(x+.331*a,y-.11,.79),.163)
    box('Mochila',orange,x,y+.188,1.02,.398,.236,.547)
    box('Traje',white,x,y,.967,.46,.364,.599)
    slab(x,y,1.46,.241,.415,white,20)
    box('Visera',cell,x,y-.193,1.473,.347,.141,.22)
for x,y in [(-21,9),(-21,-6),(25.64,-13.2),(20.2,7.35),(-9,-3.94),(7.76,-12.98)]:
    assert abs(ground(x,y))<.001,(x,y,ground(x,y))
print('APOYOS OK',flush=True)
bpy.context.view_layer.update()
graph=bpy.context.evaluated_depsgraph_get()
for a,b in spans:
    axis=(Vector(b)-Vector(a)).normalized()
    for offset in (-.64,0,.64):
        for height in (.72,1.61,2.45):
            start=Vector(a)+axis*.09+Vector((-axis.y*offset,axis.x*offset,height-1.72))
            hit,_,_,_,ob,_=s.ray_cast(graph,start,axis,distance=math.dist(a,b)-.18)
            assert not hit,(ob.name,a,b)
print('PASOS',len(spans)*9,flush=True)
section('13 | Amanecer')
light((-1,-.52,.81),(0,0,0),2.55,(1,.726,.524),1,'SUN')
light((.35,1,1),(0,0,0),.79,(.62,.66,1),1,'SUN')
e.finish((25,-48,24),(0,-1,1.01),35)
s=bpy.context.scene
for name,eye,target,lens in [
    ('paso',(8.04,-8.543,2.03),(15.12,-7.533,1.39),21),
    ('acople',(12,-16.86,3.85),(6.79,-8.97,1.48),35),
    ('red',(-22,-17,10),(-10,3,1.51),34),
    ('cultivo',(16,-19,3.32),(15,-6.64,1.96),23),
    ('enlace',(14.6,-4,5.2),(5,4.9,2.06),27)]:
    s.camera.location=eye
    s.camera.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    s.camera.data.lens=lens
    s.render.filepath=str(e.dest.with_name(e.dest.stem+'-'+name+'.png'))
    bpy.ops.render.render(write_still=True)
