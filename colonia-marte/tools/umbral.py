"""Desde Jezero-C3-v6b.blend: enlace físico entre galería y cultivo."""
import bpy
import sys
from math import pi, atan2
from mathutils import Vector, Matrix
from pathlib import Path

base=Path(bpy.data.filepath)
assert base.name=='Jezero-C3-v6b.blend'
dest=base.with_name('Jezero-C3-'+sys.argv[-1]+'.blend')
assert not dest.exists()
sys.path.insert(0,str(Path(__file__).parent))
import escenarios as e
from escenarios import white,dark,blue,green,orange,glow,cyan,metal

s=bpy.context.scene
e.s=s
e.cache={}
e.mats=[bpy.data.materials['Amanecer | C3 | '+n] for n in e.names]
angle=atan2(2.2,15.41)-pi/2
rot=Matrix.Rotation(angle,3,'Z')
origin=Vector((19.2,-6.95,.605))-rot@Vector((0,4.25,0))
def world(x,y,z):
    return origin+rot@Vector((x,y,z))


def block(name,m,x,y,z,w,d,h,r=.009):
    ob=e.part(name,m,*world(x,y,z),w,d,h,angle)
    if ob.modifiers:
        ob.modifiers[0].width=min(r,w*.32,d*.32,h*.32)
    return ob


def pipe(name,m,a,b,d):
    return e.rod(name,m,world(*a),world(*b),d)


def color(name,rgb,power=0):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    bsdf=mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value=(*rgb,1)
    bsdf.inputs['Emission Color'].default_value=(*rgb,1)
    bsdf.inputs['Emission Strength'].default_value=power
    e.mats.append(mat)
    return len(e.mats)-1


ink=color('Índigo',(.012,.024,.052))
jade=color('Botánica',(.012,.23,.195),.24)
paper=color('Tinta crema',(.94,.91,.77),.51)
mint=color('Ruta de cultivo',(.31,.94,.66),.85)
amber=color('Servicio',(.99,.37,.049),.43)
font=bpy.data.fonts.load('C:/Windows/Fonts/bahnschrift.ttf')
font.pack()
def text(string,m,x,y,z,size,align='CENTER',floor=False):
    data=bpy.data.curves.new(string,'FONT')
    data.body=string
    data.font=font
    data.align_x=align
    data.align_y='CENTER'
    data.size=size
    data.materials.append(e.mats[m])
    ob=bpy.data.objects.new(string,data)
    e.group.objects.link(ob)
    ob.location=world(x,y,z)
    ob.rotation_euler=(0 if floor else pi/2,0,angle)
    return ob


e.section('14 | Hueco y bancales elevados')
old=list(s.objects)
cut=block('Gálibo',dark,0,2.63,1.14,1.86,5.92,2.31,0)
cut.modifiers.clear()
bpy.context.view_layer.update()
for o in old:
    if o.type!='MESH':
        continue
    x,y,z=rot.transposed()@(o.location-origin)
    name=o.name.split('.')[0]
    if o.name in ('Brida.009','Brida.010','Brida.011'):
        o.location+=rot@Vector((0,-.30,0))
    elif name in ['Cámara de acoplamiento','Mamparo estanco','Hoja interior','Mirilla'] and abs(y)<1 and abs(x)<1:
        bpy.data.objects.remove(o,do_unlink=True)
    elif name in ['Cultivo','Hoja'] and abs(x)<1.31 and 0<y<5.95:
        bpy.data.objects.remove(o,do_unlink=True)
    elif name=='Anillo' and abs(x)<.01 and abs(y-4.25)<.01 and -.05<z<.84:
        mod=o.modifiers.new('Corredor de cosecha','BOOLEAN')
        mod.object=cut
        mod.operation='DIFFERENCE'
        mod.solver='EXACT'
    elif name in ['Panel curvo','Meridiano','Travesaño','Montante','Contrafuerte','Anillo']:
        pts=[rot.transposed()@(o.matrix_world@Vector(p)-origin) for p in o.bound_box]
        if all(0<p.y<2.65 for p in pts) and min(abs(p.x) for p in pts)<.99 and min(p.z for p in pts)<2.1:
            bpy.data.objects.remove(o,do_unlink=True)
cut.hide_render=True
cut.hide_set(True)
cut.display_type='WIRE'
block('Piso interior',metal,0,2.796,-.052,1.854,5.592,.104)
for a in (-1,1):
    block('Canto del bancal',green,a*.919,3.56,.45,.034,3.87,.9)
    block('Riego',metal,a*.88,3.56,.69,.067,3.89,.07)
    for j in range(6):
        block('Tapa',white,a*.89,1.88+.66*j,.68,.08,.096,.155)
    block('Pared del enlace',white,a*1.01,.985,1.07,.16,1.36,2.14)
block('Techo del enlace',white,0,.985,2.14,2.11,1.36,.13)
block('Remate de cultivo',green,0,5.58,.411,1.87,.04,.819)

# El laminado del invernadero aprobado incluye reflejos dependientes del ángulo.
with bpy.data.libraries.load(str(e.base)) as (src,data):
    data.materials=['NW-02 | Laminado solar']
laminate=data.materials[0]
assert laminate
for o in s.objects:
    if o.type=='MESH' and o.active_material and o.active_material.name=='Hoja laminada del túnel':
        o.data.materials[0]=laminate

e.section('15 | Compuerta de aislamiento NW02')
for a in (-1,1):
    block('Trasera de bolsillo',white,a*1.119,.288,1.109,.938,.062,2.26)
    block('Carril',dark,a*.68,.141,1.975,1.355,.142,.062)
    block('Marco interior',dark,a*.74,-.077,1.00,.193,.122,2,.035)
    block('Carenado',white,a*.906,-.136,.973,.457,.157,1.963,.05)
    block('Burlete',ink,a*.664,-.155,.949,.033,.077,1.912)
    block('Luz de estado',mint,a*.72,-.22,1.48,.025,.021,.588)
    block('Tope',metal,a*.96,-.203,.209,.29,.06,.38,.04)
    # Dos caras del bolsillo y una ranura continua entre ellas.
    block('Tapa exterior',white,a*1.119,-.021,1.109,.938,.05,2.26)
    block('Extremo',dark,a*1.55,.14,1.109,.071,.34,2.26)
    before=set(e.group.objects)
    x=a*.334
    for z,h in [(.547,1.068),(1.766,.344)]:
        block('Hoja',white,x,.114,z,.658,.103,h,.026)
    for u in (-1,1):
        block('Larguero de mirilla',white,x+.278*u,.114,1.337,.102,.103,.521)
    block('Sello central',ink,a*.005,.114,.976,.01,.092,1.922)
    if a==-1:
        block('Labio de compresión',dark,0,.059,.976,.023,.018,1.922)
    for z in (1.097,1.577):
        block('Marco de vidrio',dark,x,.073,z,.471,.073,.043)
    for u in (-1,1):
        block('Marco vertical',dark,x+.212*u,.073,1.337,.046,.073,.489)
    window=block('Visor',blue,x,.108,1.337,.424,.02,.483)
    window.material_slots[0].link='OBJECT'
    window.material_slots[0].material=laminate
    block('Banda de reconocimiento',jade,x,.055,.86,.654,.014,.256)
    block('Zócalo',metal,x,.052,.155,.574,.02,.196)
    block('Protección',orange,x,.038,.083,.41,.015,.023)
    text('02' if a==-1 else 'GROW',paper,x,.044,.862,.205 if a==-1 else .113)
    for j in range(3):
        block('Marca de arrastre',ink,x+a*(.148+j*.036),.048,.562,.012,.022,.112)
    carrier=bpy.data.objects.new('Corredera',None)
    e.group.objects.link(carrier)
    for o in set(e.group.objects)-before-{carrier}:
        o.parent=carrier
    for f,d in [(1,0),(12,0),(48,.687)]:
        carrier.location=rot@Vector((a*d,0,0))
        carrier.keyframe_insert('location',frame=f)

block('Motor y guía',dark,0,.125,2.14,3.17,.432,.252,.04)
block('Dintel',white,0,-.139,2.052,1.99,.144,.276,.035)
block('Destino',jade,0,-.22,2.054,1.342,.028,.211)
text('GREENHOUSE',paper,.061,-.237,2.05,.128)
for a in (-1,1):
    pipe('Hoja de brote',mint,(-.533,-.244,2.005),(-.533+a*.061,-.244,2.089),.032)
block('Umbral',metal,0,.125,.004,1.319,.36,.008)
for y in (.044,.186):
    block('Ranura',ink,0,y,.009,1.318,.009,.002)
block('Lector',ink,.897,-.239,1.078,.236,.071,.42,.035)
block('Pulsador',jade,.897,-.278,1.099,.188,.014,.204)
text('OPEN',paper,.897,-.289,1.099,.053)
text('AIR OK',mint,.897,-.279,1.236,.041)
block('Piloto',mint,.897,-.281,.947,.109,.012,.018)
block('Mando de emergencia',orange,-.899,-.249,1.09,.202,.084,.277,.02)
block('Resguardo',ink,-.899,-.296,1.108,.122,.019,.124)
pipe('Pestillo',amber,(-.94,-.321,1.108),(-.858,-.321,1.108),.026)
text('MANUAL',paper,-.899,-.296,.995,.036)
block('Etiqueta de mantenimiento',ink,-.901,-.219,.654,.185,.016,.121)
text('JZ  /  02',paper,-.901,-.231,.68,.034)
for j in range(15):
    block('Serie',paper,-.97+j*.009,-.229,.628,.003 if j%3 else .008,.003,.028)
# Insignia de la tripulación: amanecer en Jezero y primer brote.
def badge(x,z):
    for y,d,m in [(-.226,.197,paper),(-.233,.181,ink),(-.241,.15,jade)]:
        pipe('Parche de misión',m,(x,y,z),(x,y-.008,z),d)
    pipe('Sol',amber,(x-.026,-.251,z+.022),(x-.026,-.256,z+.022),.056)
    for a in (-1,1):
        pipe('Tallo',paper,(x,-.261,z-.033),(x+a*.043,-.261,z+.007),.011)
    text('IRIS',paper,x,-.262,z-.048,.026)
badge(.898,1.531)
for a in (-1,1):
    block('Caja de conexiones',metal,a*.592,-.361,2.063,.139,.288,.157,.022)
    block('Etiqueta de circuito',ink,a*.592,-.511,2.061,.117,.014,.071)
    text('DC' if a==1 else 'AIR',paper,a*.592,-.521,2.06,.035)
    for j in range(4):
        y=-.71-1.89*j
        block('Suspensión',metal,a*.603,y,2.116,.123,.071,.243)
    for j in range(5):
        block('Agarre',dark,a*.8,-.29,.65+.035*j,.093,.022,.016)

e.section('16 | Señalización, aire y energía')
for a in (-1,1):
    for z,m in [(1.75,green),(1.827,orange)]:
        pipe('Conducción',m,(a*.603,-7.55,z+.28),(a*.603,-.41,z+.28),.047)
    for j in range(7):
        block('Cubierta inferior',blue,a*.914,-.586-1.078*j,.165,.169,1.071,.325,.017)
        block('Rodapié',metal,a*.82,-.586-1.078*j,.267,.036,1.068,.074)
        block('Ruta luminosa',mint,a*.815,-.586-1.078*j,.111,.038,.758,.018)
        block('Banda de seguridad',amber,a*.748,-.55-1.078*j,.003,.029,1.068,.005)
    for i in range(35):
        y=-.412-.21*i
        block('Serigrafía de vidrio',paper,a*1.186,y,1.13,.004,.069,.018)
    for j in range(3):
        y=-.54-j*2.61
        block('Rejilla de retorno',ink,a*.821,y,.204,.024,.47,.083)
        for k in range(12):
            block('Lama',metal,a*.803,y-.2+.036*k,.204,.021,.012,.069)
    for j in range(8):
        y=-.54-j*.908
        block('Carril de inspección',dark,a*.62,y,.003,.116,.902,.006)
        for k in range(9):
            block('Estría',metal,a*.62,y-.38+k*.095,.008,.091,.036,.009)
    for z in (.39,1.69):
        for x in (.794,1.018):
            pipe('Perno',metal,(a*x,-.208,z),(a*x,-.223,z),.035)
for j in range(8):
    block('Panel de tránsito',blue,0,-.54-.908*j,.003,1.114,.901,.006)
text('NW  02',paper,0,-1.59,.011,.19,floor=True)
for side in (-1,1):
    pipe('Flecha',mint,(0,-1.183,.014),(.195*side,-1.341,.014),.03)
for x in (-.27,.27):
    block('Ventilación',ink,x,-1.08,2.233,.364,1.352,.061)
    for i in range(18):
        block('Difusor',metal,x,-.451-.073*i,2.197,.334,.031,.022)
for j in range(3):
    e.light(world(0,-.811-2.44*j,2.11),world(0,.4-2.44*j,.791),26,(1,.812,.615),1.35)
e.light(world(0,3.9,2.84),world(0,3,.2),105,(.81,1,.76),2.18)
e.light(world(0,.71,1.81),world(0,2.33,1.12),31,(1,.78,.46),.68)

s.frame_start=1
s.frame_end=48
s.render.resolution_x,s.render.resolution_y=1440,810
s.cycles.samples=12
s.frame_set(1)
def view(scene,eye,target,lens):
    cam=scene.camera
    cam.location=world(*eye)
    cam.rotation_euler=(world(*target)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=lens
view(s,(-.23,-3.83,1.31),(0,0,1.09),25)
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(dest))
s=bpy.context.scene
graph=bpy.context.evaluated_depsgraph_get()
for f in (1,48):
    s.frame_set(f)
    hits=[]
    for i in range(-5,6):
        for j in range(1,19):
            hit,p,_,_,ob,_=s.ray_cast(graph,world(.113*i,-2.5,.1*j),rot@Vector((0,1,0)),distance=7.5)
            if hit:
                hits.append(ob.name)
    print('PASO',f,len(hits),set(hits),flush=True)
    assert len(hits)==(198 if f==1 else 0)
from mathutils.bvhtree import BVHTree
def tree(o):
    mesh=o.evaluated_get(graph).to_mesh()
    t=BVHTree.FromPolygons([o.matrix_world@v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
    o.evaluated_get(graph).to_mesh_clear()
    return t
fixed={}
leaves=[]
for o in s.objects:
    if o.type!='MESH' or o.hide_render:
        continue
    if o.parent:
        leaves.append(o)
        continue
    bounds=[rot.transposed()@(o.matrix_world@Vector(p)-origin) for p in o.bound_box]
    if all(min(c)<upper and max(c)>lower for c,lower,upper in zip(zip(*bounds),(-1.39,.02,0),(1.39,.18,1.94))):
        fixed[o]=tree(o)
contacts=set()
for f in range(1,49):
    s.frame_set(f)
    for o in leaves:
        part=tree(o)
        for other,mesh in fixed.items():
            if part.overlap(mesh):
                contacts.add((o.name,other.name))
print('CRUCES',len(contacts),sorted(contacts),flush=True)
for label,f,eye,target,lens in [
        ('cerrado',1,(-.23,-3.83,1.31),(0,0,1.09),25),
        ('abierto',48,(-.23,-3.83,1.31),(0,0,1.09),25),
        ('control',1,(-.34,-1.97,1.29),(.24,0,1.09),27),
        ('galeria',1,(-.19,-6.82,1.425),(0,0,1.11),21)]:
    s.frame_set(f)
    view(s,eye,target,lens)
    s.render.filepath=str(dest.with_name(dest.stem+'-'+label+'.png'))
    bpy.ops.render.render(write_still=True)
