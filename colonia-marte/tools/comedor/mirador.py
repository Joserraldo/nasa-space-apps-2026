"""Mirador: sección de la galería y patio de potencia. Blender 5.3."""
import bpy
import bmesh
from math import sin, cos, pi
from mathutils import Vector
from pathlib import Path
from itertools import combinations
import sys

s=bpy.context.scene
src=Path(bpy.data.filepath)
assert src.parent.name=='semilla-v3c'
out=src.parents[1]/sys.argv[-1]
out.mkdir(exist_ok=False)
s.frame_set(10)
# El rayo que sale del laminado también debe ver el cielo de cámara.
world=s.world.node_tree
either=world.nodes.new('ShaderNodeMath')
either.operation='MAXIMUM'
for i,key in enumerate(('Is Camera Ray','Is Transmission Ray')):
    world.links.new(world.nodes['Light Path'].outputs[key],either.inputs[i])
world.links.new(either.outputs[0],world.nodes['Mix (Legacy)'].inputs[0])
group=bpy.data.collections.new('C03 | Mirador')
s.collection.children.link(group)
milk,ink,teal,copper,wood,amber,red,plum=[bpy.data.materials['Semilla | '+k] for k in
    ('Porcelana','Índigo','Salvia','Latón','Fresno','Lino','Arcilla','Basalto')]
solar=bpy.data.materials['Silicio']
def paint(name,color,light):
    m=ink.copy()
    m.name=name
    for k,el in zip((.83,1.12),m.node_tree.nodes['Color Ramp'].color_ramp.elements):
        el.color=(*(v*k for v in color),1)
    bs=m.node_tree.nodes['Principled BSDF'].inputs
    bs['Emission Color'].default_value=(*color,1)
    bs['Emission Strength'].default_value=light
    return m
rock=paint('Arenisca al sol',(.61,.205,.109),.78)
shade=paint('Corte de la mesa',(.29,.08,.114),.59)
steel=paint('Cerámica de titanio',(.185,.204,.276),.22)
night=paint('Canto de goma',(.032,.023,.048),.025)
for o in list(s.objects):
    k=o.name.split('.')[0]
    if k in ('Puntal','Cimiento','Ménsula','Abrazadera','Zapata solar','Apoyo solar',
            'Eje de seguimiento','Bastidor solar','Celda','Entrada FV','Empalme FV','Ramal FV',
            'Canal FV','Seccionador FV','Enclavamiento','Marca antichoque','Pasamanos de nogal',
            'Línea de retorno','Anclaje del pasamanos','Base de ventilación','Retorno de aire',
            'Junta de sombra','Cinta de atraque','Junta de casete','Banda protectora'):
        o.hide_render=o.hide_viewport=True
    if o.type=='LIGHT':
        o.visible_glossy=False
        o.visible_transmission=False
    if k=='Paño curvo':
        m=o.active_material.copy()
        bs=m.node_tree.nodes['Principled BSDF'].inputs
        bs['IOR'].default_value=1.46
        bs['Roughness'].default_value=.018
        bs['Base Color'].default_value=(.965,.99,1,1)
        o.material_slots[0].material=m
        # Normales radiales para las dos caras cilíndricas. Mantener planos los cantos.
        custom=[]
        for p in o.data.polygons:
            curved=p.area>.015 and abs(p.normal.y)<.001 and p.center.z>1.87
            p.use_smooth=curved
            for vi in p.vertices:
                v=o.data.vertices[vi].co
                n=Vector((v.x-(8.55 if v.x>8 else 7.45),0,v.z-1.87)).normalized()
                custom.append(n if n.dot(p.normal)>0 else -n) if curved else custom.append(p.normal.copy())
        o.data.normals_split_custom_set(custom)
    if k=='Ladera':
        o.data.materials[0]=rock

def mesh(name,pts,faces,mat,b=0):
    me=bpy.data.meshes.new(name)
    me.from_pydata(pts,[],faces)
    bm=bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    assert all(e.is_manifold for e in bm.edges),name
    bm.to_mesh(me)
    bm.free()
    ob=bpy.data.objects.new(name,me)
    group.objects.link(ob)
    me.materials.append(mat)
    if b:
        mod=ob.modifiers.new('Canto','BEVEL')
        mod.width,mod.segments=b,2 if b>=.02 else 1
        mod.harden_normals=True
    return ob

def rect(x,z,w,h,r=0):
    return [(x+i*(w/2-r)+r*cos(t),z+j*(h/2-r)+r*sin(t))
            for n,(i,j) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1)))
            for t in [pi*.5*(n+k/6) for k in range(7 if r else 1)]]
def panel(name,loop,x,d,m,b=0):
    n=len(loop)
    return mesh(name,[(8+a*u,-y,z) for u in (x,x+d) for y,z in loop],
        [tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],m,b)
def box(name,x,y,z,w,d,h,m,b=0):
    return panel(name,rect(y,z,d,h),x-w/2,w,m,b)
def peg(name,x,y,z,r,d,m):
    n=6 if r<.01 else 16
    return panel(name,[(y+r*cos(i*2*pi/n),z+r*sin(i*2*pi/n)) for i in range(n)],x,d,m)

foundations=[]
for a in (-1,1):
    # Base de planta continua. Cada escalón tiene una superficie de apoyo común.
    for x,w,z in [(1.58,.676,-.147),(4.74,1.57,-.39)]:
        foundations.append(box('Bancada',x,12.20,(z-1.21)/2,w,3.99,z+1.21,steel,.026))
    box('Viga de borde',1.515,12.20,-.1285,.48,3.99,.037,ink)
    box('Asiento del costado',1.282,12.20,-.055,.016,3.99,.11,steel)
    box('Bandeja de enlace',2.9365,12.43,-.468,2.037,.41,.125,ink,.009)
    box('Tapa de enlace',2.9365,12.43,-.3955,2.037,.41,.02,teal)
    box('Bus de distribución',4.74,12.2,-.331,1.49,3.92,.118,ink,.015)
    box('Protector de distribución',4.74,12.2,-.257,1.49,3.92,.03,steel,.005)
    # Tres filas de paneles sobre el mismo larguero. Eje longitudinal y cunas.
    for j in range(3):
        y=10.96+1.25*j
        for dy in (-.41,.41):
            box('Silleta',4.74,y+dy,-.197,.7,.17,.09,teal,.012)
            box('Oreja de giro',4.74,y+dy,.067,.177,.12,.438,steel,.009)
        def tilted(name,u,h,w,d,t,m,offset=0):
            angle=.31
            ob=box(name,0,0,0,w,d,t,m)
            for v in ob.data.vertices:
                v.co.x-=8
            ob.location=(8+a*(4.74+u*cos(angle)-h*sin(angle)),-y-offset,.4237+u*sin(angle)+h*cos(angle))
            ob.rotation_euler.y=-a*angle
            return ob
        box('Tubo de torsión',4.74,y,.343,.148,1.16,.114,copper)
        tilted('Marco FV',0,.03,1.58,1.14,.06,steel)
        for i in range(6):
            for k in range(4):
                tilted('Fotocélula',.258*(i-2.5),.064,.249,.268,.008,solar,.278*(k-1.5))
    # Casete vertical hasta el retorno bajo suelo, protegido bajo la junta.
    box('Cubierta de potencia',1.135,12.43,-.207,.11,.38,.278,teal)
    for y in (10.65,11.63,13.14,13.74):
        box('Acceso de mantenimiento',1.92,y,-.305,.004,.42,.207,ink)
        box('Pestillo enrasado',1.925,y,-.24,.006,.105,.018,copper)
    # Costado con nervios redondeados y junta continua, unido al cerramiento.
    for j in range(6):
        x=3.1+.79*j
        box('Apoyo de fachada',x,10.117, .02,.775,.006,.04,ink)
        box('Carenado',x,10.148,1.35,.77,.068,2.29,milk,.032)
        box('Cinturón',x,10.194,.72,.77,.024,.14,teal,.009)
        box('Retén',x,10.185,2.33,.48,.006,.043,steel)
    # El hueco deja una zona libre sobre el antepecho a cota infantil.
    for y,d in ((13.124,1.882),(11.04625,1.3825)):
        box('Carril de roce',1.123,y,.756,.026,d-.012,.086,teal,.009)
        box('Respaldo de agarre',1.13,y,.859,.012,d-.02,.082,ink)
        for dy in (-d/2+.116,0,d/2-.116):
            panel('Zapata de agarre',rect(y+dy,.859,.085,.081,.019),1.109,.015,steel)
            box('Soporte curvo',1.077,y+dy,.871,.064,.04,.042,copper,.008)
        box('Asidero continuo',1.014,y,.877,.062,d-.142,.061,wood,.026)
        for dy in (-d/2+.114,d/2-.114):
            peg('Clavija',.981,y+dy,.877,.012,.002,copper)
        # La junta de sombra sigue el contorno de una abertura de observación.
        def shape(inset):
            return rect(y,1.438,d-2*inset,.976-2*inset,.235-inset)
        # El borde superior queda abierto hacia la bóveda curva.
        def sill(name,start,end,x,m):
            p,q=shape(start)[14:],shape(end)[14:]
            panel(name,p+q[::-1],x,.014,m)
        sill('Apoyo de vidrio',.002,.068,1.15,milk)
        sill('Bisel de caucho',.068,.083,1.15,night)
        sill('Hilo de latón',.083,.089,1.15,copper)
        for side in (-1,1):
            for begin,end,m in ((.002,.068,milk),(.068,.083,night),(.083,.089,copper)):
                box('Jamba interior',1.157,y+side*(d/2-(begin+end)/2),1.5275,.014,end-begin,.685,m)
                corners=[]
                for i in range(17):
                    t=pi*i/32
                    for r,edge in ((.60,begin),(.614,begin),(.614,end),(.60,end)):
                        corners.append((8+a*(.55+r*cos(t)),-y-side*(d/2-edge),1.87+r*sin(t)))
                faces=[(i+j,i+(j+1)%4,i+4+(j+1)%4,i+4+j) for i in range(0,64,4) for j in range(4)]
                mesh('Encuentro con bóveda',corners,faces+[(0,1,2,3),(64,65,66,67)],m)
        for i in range(6):
            for sign in (-1,1):
                peg('Frita de borde',1.182,y+sign*(d/2-.123-i*.037),1.159,.006-i*.00065,.001,milk)
        for k in range(2):
            yy=y+(k-.5)*d*.45
            for i in range(9):
                panel('Ranura de ventilación',rect(yy+(i-4)*.042,.217,.017,.119),1.084,.002,night)
    # Medallón esmaltado en el panel de servicio, debajo de la zona de agarre.
    peg('Marco de la rosa solar',1.115,13.03,.55,.123,.021,ink)
    peg('Esmalte',1.111,13.03,.55,.108,.004,copper)
    peg('Disco de sol',1.108,13.016,.583,.045,.003,milk)
    panel('Horizonte del medallón',[(12.935,.536),(12.983,.557),(13.051,.526),(13.124,.55)]+
          [(13.03+.094*cos(i*pi/16),.55-.094*sin(i*pi/16)) for i in range(1,16)],1.105,.003,plum)
    # Fragmentos semienterrados, localizados sobre la cara real de la ladera.
    for j in range(28):
        x=2.05+1.65*(.5+.5*sin(4.07*j+a))
        y=10.48+3.53*((j*.61803)%1)
        if abs(y-12.43)<.4: continue
        hit=s.ray_cast(bpy.context.evaluated_depsgraph_get(),(8+a*x,-y,-.18),(0,0,-1))
        if not hit[0] or not hit[4].name.startswith('Ladera'): continue
        r=.052+.127*(.5+.5*sin(j*1.31))
        pts=[(8+a*x+r*f*cos(k*pi/3+j),-y+r*f*.68*sin(k*pi/3+j),hit[1].z+r*(z+.09*sin(k*7)))
            for f,z in [(1,-.45),(.62,.34)] for k in range(6)]
        mesh('Esquirla',pts,[(k,(k+1)%6,(k+1)%6+6,k+6) for k in range(6)]+
            [tuple(range(6)),tuple(range(6,12))],shade if j%4 else red)
    # Mesas de erosión: la vista queda enmarcada por dos flancos de distinta altura.
    for index,(x,y,r,h) in enumerate([(10.2,10.8,1.55,1.84),(12.3,15.75,1.84,2.71),
            (18,12.8,2.62,1.44),(8.2,13.96,.62,.44),(9.6,12.6,.48,.36)]):
        pts=[]
        for i,(z,scale) in enumerate([(-1.16,1.44),(.21*h,1),(.48*h,.72),(.55*h,.77),(.64*h,.65),(.9*h,.56),(h,.45)]):
            for k in range(16):
                t=pi*k/8
                rad=r*scale*(1+.15*sin(3*t+index)+.076*cos(5*t))
                pts.append((8+a*(x+rad*cos(t)), -y+rad*sin(t)*(1.33 if index==1 else .93)+.14*z*cos(index*3),z+.087*sin(t*3+index)+.135*cos(t+index)))
        faces=[(j+k,j+(k+1)%16,j+(k+1)%16+16,j+k+16) for j in range(0,96,16) for k in range(16)]
        stone=mesh('Terraza erosionada',pts,faces+[tuple(range(16)),tuple(range(96,112))],rock)
        stone.data.materials.append(shade)
        for p in stone.data.polygons:
            p.material_index=int(p.index//16==1 or p.normal.y<-.48)
bpy.context.view_layer.update()
def limits(ob):
    p=[ob.matrix_world@Vector(v) for v in ob.bound_box]
    return [(min(v[k] for v in p),max(v[k] for v in p)) for k in range(3)]
for ob,other in combinations(foundations,2):
    assert any(min(b,d)<=max(a,c) for (a,b),(c,d) in zip(limits(ob),limits(other)))
print('BANCADAS',len(foundations))
frames=[o for o in group.objects if o.name.startswith('Marco FV')]
assert len(frames)==6
for ob in frames:
    (lo,hi),_,(bottom,top)=limits(ob)
    assert abs(abs((lo+hi)/2-8)-4.74)<.015 and .12<bottom<top<.75
s.camera=s.objects['Mirador']
dest=out/'Mirador.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s=bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
for k,cam,f in [('lateral','Mirador',10),('patio','Patio',10),('paso','Umbral',10),('apertura','Niño',-16)]:
    s.frame_set(f)
    s.camera=s.objects[cam]
    s.render.filepath=str(out/(k+'.png'))
    bpy.ops.render.render(write_still=True)
