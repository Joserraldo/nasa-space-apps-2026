"""La ventana de la cosecha. Derivar del ciclo autorizado sin tocar el original."""
from pathlib import Path
from math import cos,sin,pi
import sys
import bpy
from mathutils import Vector

src=Path(bpy.data.filepath)
assert src.parent.name=='aislamiento-v3'
out=src.parents[1]/sys.argv[-1]
out.mkdir(exist_ok=False)
s=bpy.context.scene
s.frame_set(10)
old=bpy.data.collections['Órbita | Galería de Jezero']
group=bpy.data.collections.new('C03 | Ventana de la cosecha')
s.collection.children.link(group)
ink,honey,brass,mint=[bpy.data.materials['Brote | '+k] for k in ('Tinta','Nata','Calabaza','Menta')]
ivory,steel,light=[s.objects[n].active_material for n in ('Panel','Pasamanos','Luminaria')]
glass=bpy.data.materials['NW-02 | Laminado solar']

def put(name,data,m=None):
    o=bpy.data.objects.new(name,data)
    group.objects.link(o)
    if m:
        data.materials.append(m)
    return o

def solid(name,pts,faces,m,r=0):
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(pts,[],faces)
    o=put(name,geo,m)
    if r:
        b=o.modifiers.new('Canto','BEVEL')
        b.width,b.segments=r,3
    return o

def box(name,x,y,z,w,d,h,m,r=.008):
    p=[(a*w/2,b*d/2,c*h/2) for c in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    o=solid(name,p,[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)],m,min(r,min(w,d,h)*.42))
    o.location=(8+x,-y,z)
    return o

def tone(name,col,e):
    m=ink.copy()
    m.name=name
    stops=m.node_tree.nodes['Color Ramp'].color_ramp.elements
    for a,b in zip((.71,1.14),stops):
        b.color=(*(a*k for k in col),1)
    shader=m.node_tree.nodes['Principled BSDF'].inputs
    shader['Emission Color'].default_value=(*col,1)
    shader['Emission Strength'].default_value=e
    return m

def hide(o):
    o.hide_render=True
    o.hide_set(True)

for o in old.objects:
    base=o.name.split('.')[0]
    if base in ('Bóveda','Faja superior','Difusor oculto','Soporte de canal','Laminado panorámico',
                'Burlete superior','Jamba del laminado','Sentido de marcha','NW 02    /    C 03',
                'Punto de vidrio','Espina','Filete','Piedra','Guía cálida','Ribete'):
        hide(o)
    if o.name in ('Costilla.036','Junta.013'):
        hide(o)
    if base=='Difusor C3':
        hide(o)
for o in list(s.objects):
    if -12.201<o.location.y<-12.19 and o.location.z>2.21 and o.name.startswith(('Cartela','Cuenco','Vapor','Galley')):
        hide(o)
    if o.name.startswith(('Junta de luz','Filete cobre')):
        o.data.materials[0]=steel
    if o.name.startswith('Placa Galley'):
        o.scale.x=.795

# Tablilla con trazo de lápiz de color, UV por coordenadas locales.
sign=ink.copy()
sign.name='Jezero | Lápiz al óleo'
nodes=sign.node_tree.nodes
wire=sign.node_tree.links.new
t=nodes.new('ShaderNodeTexImage')
t.image=bpy.data.images.load(str(src.parents[1]/'galley-lapiz.png'))
t.image.pack()
split=nodes.new('ShaderNodeSeparateXYZ')
xy=nodes.new('ShaderNodeCombineXYZ')
wire(nodes.new('ShaderNodeTexCoord').outputs['Generated'],split.inputs[0])
wire(split.outputs['X'],xy.inputs['X'])
wire(split.outputs['Z'],xy.inputs['Y'])
wire(xy.outputs[0],t.inputs[0])
shader=nodes['Principled BSDF'].inputs
for channel in ('Base Color','Emission Color'):
    wire(t.outputs[0],shader[channel])
shader['Emission Strength'].default_value=.88
board=box('Cuenco y brote',0,12.193,2.302,.741,.002,.194,sign)
for x in (-.384,.384):
    box('Traba de tablilla',x,12.195,2.302,.018,.006,.04,brass)

def skin(name,a,y0,y1,r,t,m,start,end):
    pts=[]
    for i in range(33):
        f=start+(end-start)*i/32
        for rad,y in ((r,y0),(r+t,y0),(r+t,y1),(r,y1)):
            x,z=(.55+rad,.95) if f<0 else (.55+rad*cos(f),1.87+rad*sin(f))
            pts.append((8+a*x,-y,z))
    faces=[(3,2,1,0),(128,129,130,131)]
    for i in range(0,128,4):
        for k in range(4):
            j=(k+1)%4
            faces.append((i+k,i+j,i+j+4,i+k+4))
    return solid(name,pts,[face[::(-a)] for face in faces],m)

wood=tone('Fresno tostado',(.38,.137,.067),.21)
sun=tone('Luz de tarde',(1,.55,.19),2.2)
for lo,hi in [(12.183,14.065),(10.355,11.7375)]:
    d=hi-lo
    y=(lo+hi)/2
    box('Dorso cerámico',0,y,2.525,1.10,d,.07,ivory,0)
    box('Canal de techo',0,y,2.473,.34,d,.034,steel)
    for a in (-1,1):
        # Un paño curvo por lado se prolonga hasta la junta de la cubierta.
        for start,end,r,m,n in [(lo,hi,.62,ivory,'Casco'),(lo+.038,hi-.038,.633,glass,'Paño curvo')]:
            skin(n,a,start,end,r,.07 if n=='Casco' else .024,m,1.04 if n=='Casco' else -1.026/31,pi/2 if n=='Casco' else 1.026)
        skin('Junta de coronación',a,lo,hi,.62,.07,ink,1.026,1.04)
        for b in (lo,hi-.038):
            skin('Montante estanco',a,b,b+.038,.62,.07,steel,-1.026/31,1.026)
        box('Perfil de luz',a*.16,y,2.449,.024,d,.014,sun)
        if lo>12:
            for n,z,w,h,m in [('Peto',.45,.112,.9,ivory),('Reborde',.916,.125,.032,steel),('Asiento',.941,.071,.018,ink)]:
                box(n,a*(1.192 if n=='Peto' else 1.181),13.03,z,w,.15,h,m,0)
        box('Listón de nogal',a*1.115,y,.788,.008,d-.04,.039,wood)
        for k in range(9):
            box('Marca antichoque',a*1.182,y+(k-4)*.114,1.108,.001,.022 if k==4 else .011,.008,honey)
    lamp=put('Lámpara cenital',bpy.data.lights.new('Baño de luz','AREA'))
    lamp.location=(8,-y,2.44)
    lamp.data.energy,lamp.data.size,lamp.data.color=9,.29,(1,.56,.33)

# Campo fotovoltaico anclado a travesaños sobre el regolito y canal hasta el módulo.
slate=tone('Silicio',(.051,.074,.156),.69)
clay=tone('Estratos de ocre',(.57,.193,.088),.81)
violet=tone('Estratos en sombra',(.22,.092,.176),.78)
for a in (-1,1):
    for j in range(3):
        y=11.4+1.23*j
        x=a*(4.6+j*.35)
        box('Zapata solar',x,y,-.69,.63,.7,.77,steel)
        box('Apoyo solar',x,y,.285,.132,.124,1.18,steel)
        box('Eje de seguimiento',x,y,.902,.13,1.12,.066,brass)
        base=box('Bastidor solar',x,y,.959,1.61,1.18,.054,steel)
        base.rotation_euler.y=-a*.38
        for k in range(6):
            for l in range(4):
                panel=box('Celda',0,0,0,.25,.274,.009,slate)
                panel.parent=base
                panel.location=((k-2.5)*.262,(l-1.5)*.288,.0315)
        box('Ramal FV',a*(abs(x)+2.15-.066)/2,y,-.242,abs(x)-2.15-.066,.045,.04,wood)
    box('Canal FV',a*2.13,12.465,-.242,.04,2.84,.06,steel)
    box('Entrada FV',a*2.13,11.06,.224,.06,.06,.992,steel)
    box('Empalme FV',a*1.73,11.06,.69,.74,.06,.06,steel)
    box('Seccionador FV',a*1.304,11.06,.69,.112,.25,.32,ink)
    box('Enclavamiento',a*1.367,11.06,.69,.014,.12,.072,brass)
    for k in range(6):
        x,y=a*(10.8+k*2.65),12+(-1)**k*(k*1.67+.65)
        w=1.45+.73*sin(k*2+a)
        h=1.13+1.48*(1+sin(3.4*k+a))
        pts=[]
        for n,(z,r) in enumerate([(-.92,1.4),(.23,.95),(.39,.83),(.43,.89),(.82,.60),(1,.51)]):
            for i in range(14):
                t=2*pi*i/14
                u=w*r*(1+.13*sin(3*t+k)+.06*cos(7*t))
                pts.append((8+x+u*cos(t),-y+u*sin(t),z*h+.13*sin(2*t+k)))
        faces=[(j+i,j+(i+1)%14,j+(i+1)%14+14,j+i+14) for j in range(0,70,14) for i in range(14)]
        rock=solid('Mesa de basalto',pts,faces+[tuple(range(70,84))],clay)
        rock.data.materials.append(violet)
        for p in rock.data.polygons:
            p.material_index=int(p.index//14 in (1,3) or p.normal.y<-.46)

for a in (-1,1):
    lamp=put('Reflejo del ocaso',bpy.data.lights.new('Patio','AREA'))
    lamp.location=(8+3*a,-12.7,3.8)
    lamp.rotation_euler=Vector((a,.08,-1)).to_track_quat('-Z','Y').to_euler()
    lamp.data.energy,lamp.data.size,lamp.data.color=380,3.2,(1,.63,.38)
lamp=put('Atardecer en el vidrio',bpy.data.lights.new('Luz del patio','AREA'))
lamp.location=(9.13,-13.13,1.72)
lamp.rotation_euler=Vector((-1,.24,-.64)).to_track_quat('-Z','Y').to_euler()
lamp.data.energy,lamp.data.size,lamp.data.color=52,1.0,(1,.47,.18)
for name,pos,focus,lens in [('Mirador',(7.29,-13.71,1.28),(9.1,-13.33,1.32),19),
                             ('Patio',(11.1,-13.94,2.49),(10.3,-11.67,.81),16),
                             ('Llegada',(7.83,-14.36,1.32),(8,-12.19,1.44),17)]:
    cam=put(name,bpy.data.cameras.new(name))
    cam.location=pos
    cam.rotation_euler=(Vector(focus)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=lens
s.camera=s.objects['Llegada']
s.cycles.samples=10
dest=out/'Galeria.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s=bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
print('GALERIA',len(s.objects))
assert s.objects['Galley'].hide_render
for name in ('Llegada','Mirador','Patio'):
    s.camera=s.objects[name]
    s.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
