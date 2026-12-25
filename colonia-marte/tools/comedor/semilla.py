"""Una puerta que anuncia la mesa. Derivación editable del ciclo de cosecha."""
from pathlib import Path
from math import sin, cos, pi
from mathutils import Vector
import bpy
import bmesh
import sys

src=Path(bpy.data.filepath)
assert src.parent.name=='galeria-v2'
out=src.parents[1]/sys.argv[-1]
out.mkdir(exist_ok=False)
s=bpy.context.scene
g=bpy.data.collections.new('C03 | Semilla')
s.collection.children.link(g)
def mat(name,col,e=0):
    m=bpy.data.materials['Brote | Tinta'].copy()
    m.name='Semilla | '+name
    for k,el in zip((.76,1.14),m.node_tree.nodes['Color Ramp'].color_ramp.elements):
        el.color=(*(k*v for v in col),1)
    bs=m.node_tree.nodes['Principled BSDF'].inputs
    bs['Emission Color'].default_value=(*col,1)
    bs['Emission Strength'].default_value=e
    bs['Roughness'].default_value=.54
    return m
milk=mat('Porcelana',(.84,.765,.61))
blue=mat('Índigo',(.046,.055,.118))
sage=mat('Salvia',(.097,.31,.30))
gold=mat('Latón',(.64,.33,.123))
wood=mat('Fresno',(.394,.166,.067))
lamp=mat('Lino',(1,.654,.31),2)
go=mat('Paso',(.22,.94,.78),1.5)
umber=mat('Arcilla',(.62,.188,.074))
plum=mat('Basalto',(.208,.11,.191))
glass=bpy.data.materials.new('Semilla | Laminado templado')
glass.use_nodes=True
shader=glass.node_tree.nodes['Principled BSDF']
shader.inputs['Transmission Weight'].default_value=1
shader.inputs['IOR'].default_value=1.51
shader.inputs['Base Color'].default_value=(.895,.974,.994,1)
shader.inputs['Roughness'].default_value=.046
def normals(me):
    bm=bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(me)
    bm.free()
def put(name,data,m=None):
    o=bpy.data.objects.new(name,data)
    g.objects.link(o)
    if m: data.materials.append(m)
    return o
def geo(name,pts,faces,m,parent=None,b=.001):
    me=bpy.data.meshes.new(name)
    me.from_pydata([(x if parent else 8+x,-y if parent else -12.183-y,z) for x,y,z in pts],[],faces)
    normals(me)
    o=put(name,me,m)
    o.parent=parent
    if b and b>=.001:
        mod=o.modifiers.new('Bisel','BEVEL')
        mod.width,mod.segments=b,1
        mod.harden_normals=True
    return o
def rect(x,z,w,h,r,steps=None):
    steps=steps or (8 if r>.05 else 2)
    return [(x+i*(w/2-r)+r*cos(a),z+j*(h/2-r)+r*sin(a))
        for n,(i,j) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)])
        for a in [pi/2*(n+k/steps) for k in range(steps+1)]]
def slab(name,loop,y,d,m,parent=None,b=.0005):
    n=len(loop)
    return geo(name,[(x,u,z) for u in (y,y+d) for x,z in loop],
        [tuple(reversed(range(n))),tuple(range(n,2*n))]+
        [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m,parent,b)
def frame(name,inner,outer,y,d,m,parent=None,closed=True,b=.001):
    assert len(inner)==len(outer),name
    pts=[]
    for p,q in zip(inner,outer):
        pts.extend((x,u,z) for (x,z),u in [(p,y),(q,y),(q,y+d),(p,y+d)])
    n=len(pts)
    faces=[]
    for i in range(0,n if closed else n-4,4):
        for j in range(4):
            k=(j+1)%4
            faces.append((i+j,i+k,(i+4+k)%n,(i+4+j)%n))
    if not closed: faces.extend([(3,2,1,0),tuple(range(n-4,n))])
    return geo(name,pts,faces,m,parent,b)
def arc(w,h,c):
    r=w-c
    q=[(w,.005)]+[(c+r*cos(i*pi/64),h+r*sin(i*pi/64)) for i in range(33)]
    return q+[(-x,z) for x,z in reversed(q)]
def line(name,points,y,r,m,parent=None):
    c=bpy.data.curves.new(name,'CURVE')
    c.dimensions='3D'
    c.bevel_depth,c.bevel_resolution,c.use_fill_caps=r,0,True
    p=c.splines.new('POLY')
    p.points.add(len(points)-1)
    for v,(x,z) in zip(p.points,points):
        v.co=(x if parent else 8+x,-y if parent else -12.183-y,z,1)
    o=put(name,c,m)
    o.parent=parent
    return o
def text(body,x,z,size,m,y=.012):
    c=bpy.data.curves.new(body,'FONT')
    c.body,c.size,c.align_x,c.align_y,c.extrude=body,size,'CENTER','CENTER',.0004
    c.font=bpy.data.fonts['Trebuchet MS Bold']
    c.resolution_u=3
    o=put(body,c,m)
    o.location=(8+x,-12.183-y,z)
    o.rotation_euler.x=pi/2
def retired(o):
    o.animation_data_clear()
    o.hide_render=o.hide_viewport=True
    o.hide_set(True)
def finish(o,m):
    o.material_slots[0].link='OBJECT'
    o.material_slots[0].material=m
for o in list(s.objects):
    key=o.name.split('.')[0]
    if o.type=='LIGHT' and o.data.type=='AREA':
        o.visible_transmission=False
        if key in ('Reflejo del ocaso','Atardecer en el vidrio'):
            o.visible_glossy=False
    if (-12.24<o.location.y<-12.18 and o.location.z>.89 and
        key not in ('Puerto de presión','Ranura de toma')) or key in (
        'Filete cobre','Franja de contraste','Listón de nogal','Perfil de luz','Mesa de basalto'):
        retired(o)
    elif key in ('Boca','Dorso cerámico','Casco','Reborde'): finish(o,milk)
    elif key=='Pasamanos de nogal': finish(o,wood)
    elif key=='Línea de retorno': finish(o,blue)
    elif key=='Guía de piso': finish(o,go)
    elif key in ('Vidrio de hoja','Sello vertical','Sello horizontal','Difusor de impulsión') and (o.parent or key=='Difusor de impulsión'):
        retired(o)
        if o.parent: o.parent=None
    elif key=='Paño curvo':
        finish(o,glass)
        normals(o.data)
        for p in o.data.polygons:
            p.use_smooth=abs(p.normal.y)<.01 and p.area>.05
    elif key=='Celda' and o.parent and o.parent.name.startswith('Bastidor solar'):
        o.modifiers.clear()
    elif key=='Derivación' and abs(o.location.z-2.552)<.001 and abs(o.location.y+12.365)<.001:
        retired(o)
    elif key in ('Junta central','Zócalo de hoja','Canal de techo'): finish(o,blue)
    elif key in ('Panel nido de abeja','Larguero'): finish(o,sage)

# La garganta recoge las hojas. El difusor queda detrás del labio frontal.
for w,W,y,d,m in [(.844,.878,0,.064,blue),(.878,.89,0,.058,go),
                  (.89,.938,0,.072,milk),(.938,.945,0,.047,gold)]:
    frame('Embocadura',arc(w,1.608,.352),arc(W,1.608,.352),y,d,m,closed=False,b=.002)
for a in (-1,1):
    # Sensores enrasados en el perfil, con óptica y sin forma de pulsador.
    x=a*1.063
    slab('Banda óptica',rect(x,1.284,.12,.037,.018),0,.004,blue)
    for dx in [-.033,.033]:
        slab('Lente',rect(x+dx,1.284,.019,.019,.0095),.004,.002,sage)
    # Entrada desde el colector sobre la viga, luego por la cubierta opaca.
    def duct(label,x,z,w,h,y,d,m):
        return slab(label,[(a*x+i*w/2,z+j*h/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],y,d,m)
    duct('Codo sobre colector',1.6,2.64625,.16,.0775,-.308,.17,blue)
    duct('Plénum sobre viga',.989,2.641,1.062,.088,-.308,.17,blue)
    duct('Ramal cenital',.504,2.641,.092,.088,-.138,.64,blue)
    duct('Caja de impulsión',.504,2.5785,.092,.037,.416,.086,blue)
    # Cubierta segmentada sobre el frente opaco del comedor.
    for j in range(6):
        X=3.10+j*.79
        profile=[(X-.392,2.51),(X+.392,2.51),(X+.392,3.06),(X-.392,3.06)]
        slab('Aislante de cubierta',[(a*u,z) for u,z in profile],-2.113,.083,milk)
    duct('Vierteaguas',5.075,2.535,4.746,.05,-2.03,.044,wood)
    duct('Cornisa',5.075,3.11,4.746,.10,-2.113,.135,blue)
    duct('Cierre lateral',7.764,1.55,.464,3.22,-2.113,.083,blue)
    # El terreno de cada patio termina en x local 1.21. Un zócalo cierra el
    # perímetro, pero la carga de la galería se transmite a los apoyos.
    duct('Faldón térmico',1.216,-.615,.052,1.01,-2.113,4.21,blue)
    duct('Bastidor perimetral',1.224,-.055,.132,.11,-2.113,4.21,sage)
    duct('Zócalo del comedor',4.626,-.55,6.748,1.10,-2.113,.082,blue)
    def soporte(x,y,top,w):
        hit=s.ray_cast(bpy.context.evaluated_depsgraph_get(),(8+a*x,-y,top-.005),(0,0,-1))
        assert hit[0] and hit[4].name.startswith('Ladera'),(x,y,hit[4])
        base=hit[1].z
        duct('Cimiento',x,base-.025,w*1.9,.19,y-12.183-w*.9,w*1.8,blue)
        duct('Puntal',x,(base+.07+top)/2,w,top-base-.07,y-12.183-w/2,w,milk)
        duct('Abrazadera',x,top-.046,w+.018,.044,y-12.183-w/2-.009,w+.018,wood)
    for y in (10.46,13.86):
        soporte(1.367,y,-.11,.19)
        duct('Ménsula',1.376,-.055,.172,.11,y-12.183-.105,.21,sage)
    for y in (11.25,12.02,13.22,13.81): soporte(2.13,y,-.272,.088)
    for y in (11.4,12.63,13.86): soporte(3.26,y,-.262,.078)
    duct('Base de ventilación',1.915,-.243,.195,.192,-.309,.172,blue)
    soporte(1.915,11.96,-.339,.182)
    for i in range(4):
        slab('Ranura cenital',rect(a*.49,2.488,.085,.004,.001),.42+i*.021,.013,blue)
    for i in range(5):
        slab('Retorno bajo',rect(x,.271+i*.023,.144,.009,.004),0,.002,blue)
    for y,d in [(.025,1.857),(-1.828,1.38)]:
        line('Luz indirecta',[(a*.523,2.478),(a*.523,2.478)],y,.009,lamp).data.splines[0].points[1].co.y-=d
    # Una nervadura en cada encuentro, apoyada en el antepecho.
    for y in (.001,1.839,-1.827,-.483):
        def rib(w):
            return [(a*w,.95)]+[(a*(.55+(w-.55)*cos(i*pi/64)),1.87+(w-.55)*sin(i*pi/64)) for i in range(33)]
        frame('Cerco de ventana',rib(1.114),rib(1.17),y,.035,milk,closed=False,b=.004)
    for y in (.047,-1.782):
        line('Junta de sombra',[(a*1.124,.95)]+[(a*(.55+.574*cos(i*pi/64)),1.87+.574*sin(i*pi/64)) for i in range(33)],y,.006,blue)

# Registro de rescate en un solo lado. La tapa es del color del revestimiento.
slab('Contorno de rescate',rect(1.054,1.634,.172,.208,.034),0,.003,wood)
slab('Tapa de rescate',rect(1.054,1.634,.165,.201,.03),.003,.004,milk)
slab('Uñero',rect(1.054,1.576,.069,.013,.006),.007,.003,umber)
text('SOS',1.054,1.66,.034,umber,.008)
# Identidad en el propio dintel. El cuenco se lee sin conocer el idioma.
def bowl(x,z,r,y,m):
    line('Cuenco',[(x+r*cos(t*pi/32),z-r*.65*sin(t*pi/32)) for t in range(33)]+[(x+r,z)],y,r*.064,m)
    line('Base',[(x-r*.38,z-r*.81),(x+r*.38,z-r*.81)],y,r*.065,m)
    for a in (-1,1):
        line('Brote',[(x+a*r*(.35+.35*cos(t*pi/18)),z+r*(.52+.31*cos(t*pi/18)+.16*sin(t*pi/18))) for t in range(37)],y,r*.051,m)
bowl(-.326,2.326,.077,.005,sage)
text('G A L L E Y',.035,2.337,.108,blue,.001)
text('C 03',.343,2.337,.052,wood,.001)
for i,leaf in enumerate(sorted((o for o in s.objects if o.name.startswith('Hoja C03')),key=lambda o:o.location.x)):
    a=2*i-1
    x=a*.437
    # Mismo perímetro en el cristal y en el alojamiento, sin superponer paneles.
    edge=rect(x,1.391,.598,.730,.17)
    seal=rect(x,1.391,.63,.762,.186)
    rim=rect(x,1.391,.65,.782,.196)
    outer=rect(x,1.391,.746,.878,.002,8)
    slab('Vidrio encastrado',edge,-.008,.016,glass,leaf,0)
    frame('Junta de mirilla',edge,seal,-.017,.034,blue,leaf,b=0)
    frame('Junquillo',seal,rim,-.021,.042,gold,leaf,b=0)
    frame('Alojamiento',rim,outer,-.025,.05,sage,leaf,b=0)
    slab('Campo esmaltado',rect(x,.633,.718,.605,.076),.025,.002,milk,leaf)
    # Dos mitades de un amanecer grabado en las hojas, por debajo de la mirilla.
    for j,(m,base) in enumerate([(gold,.675),(umber,.57),(plum,.477)]):
        pts=[(x-.347,.415),(x+.347,.415)]
        for k in range(41):
            u=x+.347-.694*k/40
            pts.append((u,base+.031*sin(8*u+j*2)+.014*cos(17*u-j*2)+.064*abs(u)))
        slab('Estrato',pts,.027+j*.0006,.0006,m,leaf,0)
    line('Borde de paso',[(a*.032,.4),(a*.032,1.895)],.035,.003,go,leaf)
    for k in range(5):
        slab('Señal de cristal',rect(x+.056*(k-2),1.135,.019,.008,.003),.008,.0003,milk,leaf)

# La señal sigue la apertura mecánica horneada, no la distancia de la cámara.
bs=go.node_tree.nodes['Principled BSDF'].inputs
for f,c,e in [(-45,(1,.46,.09),.16),(-35,(1,.46,.09),1.8),(-2,(1,.46,.09),1.8),
              (2,(.16,.94,.74),2.3),(46,(.16,.94,.74),2.3),(49,(1,.46,.09),1.8),(90,(1,.46,.09),.16)]:
    for k,v in [('Emission Color',(*c,1)),('Emission Strength',e),('Base Color',(*c,1))]:
        if bs[k].is_linked: go.node_tree.links.remove(bs[k].links[0])
        bs[k].default_value=v
        bs[k].keyframe_insert(data_path='default_value',frame=f)
for name,pos,focus,lens in [('Niño',(7.78,-14.87,1.32),(8,-12,1.32),20),
                             ('Umbral',(7.24,-14.03,1.26),(8.37,-12,1.30),17)]:
    c=put(name,bpy.data.cameras.new(name))
    c.location=pos
    c.rotation_euler=(Vector(focus)-c.location).to_track_quat('-Z','Y').to_euler()
    c.data.lens=lens
s.camera=s.objects['Niño']
s.frame_set(-45)
dest=out/'Semilla.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s=bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
for key,f,cam in [('espera',-45,'Niño'),('apertura',-16,'Niño'),('paso',10,'Umbral'),('lateral',10,'Mirador'),('patio',10,'Patio')]:
    s.frame_set(f)
    s.camera=s.objects[cam]
    s.render.filepath=str(out/(key+'.png'))
    bpy.ops.render.render(write_still=True)
