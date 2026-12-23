"""Enlace oeste de Alba: ensamblaje en metros, sin modificar las fuentes."""
from math import atan2, sin, cos, pi
from pathlib import Path
from random import Random
import bpy,sys
from mathutils import Matrix, Vector

src=Path(bpy.data.filepath)
assert src.parent.name=='alba-v6c'
out=src.parents[1]/sys.argv[-1]
out.mkdir(exist_ok=False)
s=bpy.context.scene
s.frame_set(10)
Y=-15.18
X=-14
rot=Matrix.Rotation(-atan2(2.2,15.41),4,'Z')
pose=Matrix.Translation((X,Y,0))@rot@Matrix.Translation((-19.2,6.95,-.605))
new=bpy.data.collections.new('Oeste | Transbordo')
s.collection.children.link(new)
district=bpy.data.collections.new('Oeste | Distrito')
s.collection.children.link(district)
base=src.parents[2]/'capturas/escenarios/distrito/Jezero-C3-v7c.blend'
with bpy.data.libraries.load(str(base)) as (library,data):
    data.collections=[n for n in library.collections if not n.startswith(('01 |','13 |'))]
for c in data.collections: district.children.link(c)
bpy.context.view_layer.update()
for o in list(district.all_objects):
    if not o.parent:
        o.matrix_parent_inverse=Matrix.Identity(4)
        if o.animation_data:
            root=bpy.data.objects.new('Bastidor de corredera',None)
            new.objects.link(root)
            root.matrix_world=pose
            o.parent=root
        else: o.matrix_world=pose@o.matrix_world
    if o.name.startswith('Gálibo'): o.hide_set(True)
bpy.context.view_layer.update()

# Ampliar la malla existente, sin superponer dos suelos. Mantener el talud exterior.
terrain=s.objects['Estratos del delta']
for v in terrain.data.vertices:
    x,y,z=v.co
    if x<1:
        x=1+(x-1)*2.7
        y+=max(0,min(1,(1-x)/5))*(y+11)*.67
        edge=max(0,-x-59,abs(y+8)-21)
        v.co=(x,y,-.605+min(1,edge/6)*(max(0,z+.6)+.4*sin(y*.4)+.59))
terrain.data.update()
for o in s.objects:
    if o.name.startswith(('Jezero_Estrato','Jezero_Regolito')):
        o.location.y+=-29 if o.name.endswith('.001') else 21

def mat(name,color,power=0):
    m=bpy.data.materials.new('Oeste | '+name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value=(*color,1)
    p['Roughness'].default_value=.64
    p['Emission Color'].default_value=(*color,1)
    p['Emission Strength'].default_value=power
    return m

cream=mat('Porcelana',(.71,.61,.48))
ink=mat('Tinta',(.043,.059,.114))
mint=mat('Esmalte',(.075,.27,.28))
gold=mat('Cobre',(.73,.19,.052))
lit=mat('Baliza',(1,.43,.113),3.2)
glass=bpy.data.materials['NW-02 | Laminado solar']
def box(name,m,x,y,z,w,d,h,r=.012):
    me=bpy.data.meshes.new(name)
    me.from_pydata([(a*w/2,b*d/2,c*h/2) for c in (-1,1) for b in (-1,1) for a in (-1,1)],[],
        [(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)])
    me.materials.append(m)
    ob=bpy.data.objects.new(name,me)
    new.objects.link(ob)
    ob.location=(x,y,z)
    if r:
        b=ob.modifiers.new('Canto','BEVEL')
        b.width=min(r,.35*min(w,d,h))
        b.segments=2
    return ob

def bounds(o):
    corners=[o.matrix_world@Vector(p) for p in o.bound_box]
    return [(min(p[i] for p in corners),max(p[i] for p in corners)) for i in range(3)]

def cut(o,tool):
    mod=o.modifiers.new('Hueco de transbordo','BOOLEAN')
    mod.operation='DIFFERENCE'
    mod.object=tool
    mod.solver='EXACT'

slot=box('Reserva de paso',ink,-5.49,Y,1.29,16.54,1.66,2.59,0)
slot.display_type='WIRE'
slot.hide_render=True
slot.hide_set(True)
bpy.context.view_layer.update()
for name in ('Antepecho','Protección','Larguero','Paño laminado','Paño laminado.001'):
    cut(s.objects[name],slot)
for o in list(district.all_objects):
    if o.type!='MESH': continue
    (a,b),(c,d),(e,f)=bounds(o)
    if b<X+.24 or a>2.1 or d<Y-1.1 or c>Y+1.1: continue
    name=o.name.split('.')[0]
    if name in ('Anillo','Piso interior') and e<.83 and f>0: cut(o,slot)
    elif name in ('Hoja','Cultivo','Remate de cultivo','Montante','Travesaño','Meridiano',
                  'Panel curvo','Contrafuerte') and e<2.28 and a<X+4.4:
        o.hide_render=o.hide_viewport=True
    elif name in ('Placa encajada','Filete','Guía') and a>X+5:
        o.hide_render=o.hide_viewport=True

# Dos dársenas separadas por el tubo. Los conductos corren bajo el piso.
for a in (-1,1):
    box('Tope de servicio',gold,-7.55,Y+a*1.52,-.42,2.42,.16,.37)
    for j in (-1,1):
        box('Catadióptrico',lit,-7.55+j*.86,Y+a*1.52,-.219,.23,.105,.034)
box('Piso de conexión',ink,-5.9,Y,-.075,16.23,1.65,.15)
box('Lecho del valle',bpy.data.materials['Arenisca al sol'],0,-10,-1.05,150,105,.69,0)
for side in (-1,1):
    box('Retorno térmico',mint,-4.18,Y+side*.64,-.217,12.56,.19,.134)
    box('Línea de servicio',gold,-4.18,Y+side*.423,-.181,12.56,.088,.06)
    box('Pasamanos',gold,-4.11,Y+side*.776,.815,12.39,.053,.049)
    box('Larguero de apoyo',ink,-4.11,Y+side*.864,.36,12.39,.094,.72)
    box('Carril guía',lit,-4.11,Y+side*.809,.62,12.39,.018,.032)
    box('Puente de cultivo',cream,-11.87,Y+side*.91,.55,3.36,.156,1.1)
    box('Costado interior',mint,-11.87,Y+side*.91,1.68,3.36,.156,1.16)
box('Plafón de acople',cream,-11.87,Y,2.29,3.36,1.98,.115)
for j in range(9):
    x=-10.31+j*1.55
    if j%2==0:
        box('Cimiento',ink,x,Y,-.52,.50,2.33,.24)
        box('Silla',mint,x,Y,-.298,.292,1.88,.206)
        box('Viga',cream,x,Y,-.166,.28,1.96,.064)
    for side in (-1,1):
        box('Montante',cream,x,Y+side*.91,1.235,.118,.19,2.47,.04)
        box('Soporte',ink,x,Y+side*.82,.784,.054,.122,.067)
        if j<8:
            box('Vidrio lateral',glass,x+.775,Y+side*.91,1.477,1.438,.03,1.514)
            box('Perfil superior',mint,x+.775,Y+side*.91,2.34,1.438,.153,.21)
    box('Dintel',cream,x,Y,2.38,.12,1.65,.24)
    if j==8: break
    box('Cubierta',cream,x+.775,Y,2.351,1.432,1.674,.198)
    box('Aislante',mint,x+.775,Y,2.467,1.325,1.45,.034)
    box('Difusor',lit,x+.775,Y,2.238,.89,.177,.03)
    for k in range(2):
        box('Losa',cream,x+.3875+.775*k,Y,.006,.77,1.611,.012)
for side in (-1,1):
    box('Tapajuntas',mint,2.365,Y+side*.864,1.256,.56,.092,2.512)
box('Remate de unión',cream,2.414,Y,2.41,.712,1.663,.318)

# Hacer visible el paso de la luz bajo los aleros y dejar aire sobre las bancadas.
for o in list(s.objects):
    if o.type=='LIGHT' and o.data.type=='SUN':
        o.data=o.data.copy()
        o.data.energy=1.44
        o.data.color=(1,.63,.354)
        o.rotation_euler=(1.19,0,-1.21)
    if o.type=='LIGHT' and o.name.startswith(('Difusor C3','Rebote de concha','Reflejo del ocaso')):
        o.data=o.data.copy()
        o.data.energy*=.59
    if o.name.split('.')[0] in ('Pleno','Placa dorsal','Capota','Zócalo térmico','Cerco exterior','Lama solar','Guía de inspección'):
        (a,b),_,_=bounds(o)
        if b<6:
            o.data=o.data.copy()
            for v in o.data.vertices:
                v.co.z*=.51

def area(x,y,z,target,watts,size):
    light=bpy.data.lights.new('Reflejo miel','AREA')
    light.energy=watts
    light.color=(1,.49,.21)
    light.size=size
    o=bpy.data.objects.new('Reflejo miel',light)
    o.visible_glossy=o.visible_transmission=o.visible_camera=False
    new.objects.link(o)
    o.location=(x,y,z)
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for x in (-11.6,-8,-3,1): area(x,Y,2.20,(x,Y,0),21,1.18)
area(5.57,-13.17,2.41,(8,-12.02,.44),104,1.49)

rng=Random(715)
for j in range(56):
    x=rng.uniform(-11.2,-.72)
    y=rng.choice([rng.uniform(-13.43,-10.65),rng.uniform(-20,-17.48)])
    if -9.5<x<-5.62: continue
    r=rng.uniform(.045,.23)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=(x,y,-.61))
    ob=bpy.context.object
    ob.name='Fragmento basáltico'
    ob.scale=(r,r*rng.uniform(.53,1.39),r*rng.uniform(.32,1.21))
    ob.rotation_euler.z=rng.random()*pi
    ob.data.materials.append(bpy.data.materials['Arenisca al sol'])

def camera(name,pos,target,lens):
    cam=bpy.data.cameras.new(name)
    ob=bpy.data.objects.new(name,cam)
    new.objects.link(ob)
    ob.location=pos
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
    cam.lens=lens
    cam.clip_start=.045
    return ob
camera('Ventana oeste',(8.34,-13.27,1.28),(-5,-11.65,1.19),24)
camera('Ramal',(2.76,Y,1.32),(-5,Y,1.16),24)
camera('Conjunto',(-4.2,-2.6,6.37),(-8,-15.3,.42),26)
camera('Distrito unido',(-7,-50,32),(-18,-9,.4),32)
s.camera=s.objects['Ventana oeste']
s.render.resolution_x=1440
s.render.resolution_y=810
s.render.resolution_percentage=100
s.cycles.samples=10
dest=out/'Jezero.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s=bpy.context.scene
s.frame_set(10)
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
g=bpy.context.evaluated_depsgraph_get()
from collections import Counter
hits=Counter()
for a in range(-7,8):
    for k in range(1,21):
        ok,p,_,_,ob,_=s.ray_cast(g,(2.80,Y+a*.095,.1*k),(-1,0,0),distance=17.42)
        if ok: hits[ob.name]+=1
print('JEZERO',len(s.objects),'OBSTACULOS',hits.most_common(14),flush=True)
for x in (-10.31,-7.21,-4.11,-1.01,2.09):
    ok,p,_,_,ob,_=s.ray_cast(g,(x,Y,-.43),(0,0,-1),distance=.25)
    print('JEZERO base',x,ob.name if ok else 'sin apoyo',round(p.z,3))
for cam,name in [('Ventana oeste','ventana'),('Ramal','paso'),('Conjunto','union'),('Distrito unido','distrito'),('Niño','interior')]:
    s.camera=s.objects[cam]
    s.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
