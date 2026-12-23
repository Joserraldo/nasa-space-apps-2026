"""Alba: nueva piel interior sobre la envolvente presurizada de C03."""
import bpy, bmesh, sys
from pathlib import Path
from math import sin, cos, pi, atan2
from mathutils import Vector, Matrix

s=bpy.context.scene
src=Path(bpy.data.filepath)
assert src.parent.name=='mirador-v3'
out=src.parents[1]/sys.argv[-1]
out.mkdir(exist_ok=False)
g=bpy.data.collections.new('C03 | Alba')
s.collection.children.link(g)
ivory,ink,teal,gold,oak,light,mint,rust=[bpy.data.materials['Semilla | '+k] for k in
    ('Porcelana','Índigo','Salvia','Latón','Fresno','Lino','Paso','Arcilla')]
def satin(name,color,rough=.53,emission=0):
    m=ivory.copy()
    m.name='Alba | '+name
    bs=m.node_tree.nodes['Principled BSDF'].inputs
    for k in ('Base Color','Normal','Roughness'):
        for link in list(bs[k].links): m.node_tree.links.remove(link)
    bs['Base Color'].default_value=(*color,1)
    bs['Roughness'].default_value=rough
    bs['Emission Color'].default_value=(*color,1)
    bs['Emission Strength'].default_value=emission
    return m
ivory=satin('Marfil',(.81,.758,.655))
teal=satin('Salvia',(.155,.325,.306))
ink=satin('Grafito',(.049,.062,.091))
rust=satin('Rescate',(.68,.123,.036))
light=satin('Rebote',(1,.66,.36),.6,.48)
shell=satin('Carcasa',(.52,.59,.545))
rubber=satin('Junta',(.091,.126,.151),.72)
trim=satin('Aluminio',(.36,.424,.427),.36)
def solid(name,pts,faces,m,b=0):
    me=bpy.data.meshes.new(name)
    me.from_pydata(pts,[],faces)
    bm=bmesh.new()
    bm.from_mesh(me)
    assert all(e.is_manifold for e in bm.edges),name
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(me)
    bm.free()
    ob=bpy.data.objects.new(name,me)
    g.objects.link(ob)
    me.materials.append(m)
    if b:
        mod=ob.modifiers.new('Radio','BEVEL')
        mod.width,mod.segments,mod.harden_normals=b,2,True
    return ob
def sweep(name,rows,m,b=0,loop=False):
    n=len(rows[0])
    count=len(rows)*n
    faces=[(j+i,j+(i+1)%n,(j+n+(i+1)%n)%count,(j+n+i)%count)
           for j in range(0,count-(0 if loop else n),n) for i in range(n)]
    if not loop: faces.extend([tuple(range(n)),tuple(range(count-n,count))])
    return solid(name,sum(rows,[]),faces,m,b)
def roundrect(w,h,r,n=5):
    return [(i*(w/2-r)+r*cos(t),j*(h/2-r)+r*sin(t))
            for k,(i,j) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)])
            for t in [pi/2*(k+q/n) for q in range(n+1)]]
def bounds(o):
    return o.matrix_world @ (sum((Vector(v) for v in o.bound_box),Vector())/8)
for o in list(s.objects):
    if o.hide_render: continue
    key=o.name.split('.')[0]
    if key=='Borde de paso' or (key in ('Estrato','Campo esmaltado') and o.parent and o.parent.name.startswith('Hoja C03')):
        o.hide_render=o.hide_viewport=True
    if key in ('Panel nido de abeja','Alojamiento','Larguero','Junquillo','Zócalo de hoja',
               'Junta de mirilla','Boca','Embocadura','Junta central','Labio central','Puerto de presión'):
        mat={'Junta de mirilla':rubber,'Junquillo':trim,'Zócalo de hoja':shell,
             'Boca':ivory,'Puerto de presión':rubber,'Junta central':rubber,'Labio central':rubber,
             'Embocadura':ivory if o.name!='Embocadura' else rubber}.get(key,shell)
        if o.material_slots:
            o.material_slots[0].link='OBJECT'
            o.material_slots[0].material=mat
    if key in ('Carril de roce','Respaldo de agarre','Zapata de agarre','Soporte curvo',
            'Asidero continuo','Clavija','Apoyo de vidrio','Bisel de caucho','Hilo de latón',
            'Jamba interior','Encuentro con bóveda','Frita de borde','Marco de la rosa solar',
            'Esmalte','Disco de sol','Horizonte del medallón','Cerco de ventana','Retorno bajo',
            'Contorno de rescate','Tapa de rescate','Uñero','SOS','Banda óptica','Lente',
            'Luz indirecta','Protección de carro','Ranura de ventilación','Pie de luz'):
        o.hide_render=o.hide_viewport=True

targets=[]
for a in (-1,1):
    # La cara diagonal une los dos planos sin invadir el recorrido de las hojas.
    profile=[(.949,0),(1.112,0),(1.112,.25),(.949,.087)]
    sweep('Pilar de servicio', [[(8+a*x,-12.183-y*k,z) for x,y in profile]
          for z,k in [(.004,1),(1.70,1),(1.76,.96),(1.82,.84),(1.87,.59),(1.903,.28),(1.92,.05)]],ivory,.006)
    def face(u,v,d):
        return (8+a*(1.0305+(u-d)*.70710678),-12.3515-(u+d)*.70710678,v)
    def pad(name,z,w,h,r,start,depth,m,u=0):
        return sweep(name,[[face(x+u,z+y,d) for x,y in roundrect(w,h,r)] for d in (start,start+depth)],m,.0006)
    pad('Pozo de instrumentos',1.349,.185,.69,.084,0,.006,shell)
    pad('Óptica',1.594,.11,.031,.015,.006,.004,ink)
    for dx in (-.031,.031):
        pad('Ojo de presencia',1.594,.012,.012,.005,.01,.003,mint,dx)
    # Extensión pasiva de la toma del mamparo a la nueva cara accesible.
    for o in list(s.objects):
        if o.hide_render or not o.name.startswith(('Puerto de presión','Ranura de toma')): continue
        p=bounds(o)
        if abs(p.y+12.19)>.02 or (p.x-8)*a<0: continue
        rot=Matrix.Rotation(-a*pi/4,4,'Z')
        o.matrix_world=Matrix.Translation(Vector(face(0,1.45,.006))) @ rot @ Matrix.Translation((-8-a*.987,12.183,-1.453)) @ o.matrix_world
        if o.name.startswith('Puerto'): targets.append((o,face(0,1.47,.017)))
    if a==1:
        pad('Cerco de emergencia',1.21,.157,.219,.038,.006,.004,trim)
        cap=pad('Rescate',1.21,.146,.207,.034,.01,.005,ivory)
        pad('Tirador',1.15,.09,.016,.007,.015,.006,rust)
        text=bpy.data.objects['SOS'].copy()
        g.objects.link(text)
        text.hide_render=text.hide_viewport=False
        text.location=face(0,1.236,.016)
        text.rotation_euler=(pi/2,0,-pi/4)
        text.scale*=1.52
        text.material_slots[0].link='OBJECT'
        text.material_slots[0].material=rust
        targets.extend((cap,face(u,1.21+z,.015)) for u,z in roundrect(.141,.202,.032,8))
    else:
        for i in range(3):
            pad('Admisión',1.19+i*.018,.081,.006,.002,.006,.002,rubber)
    # Ventanal continuo: la sección gira en la cubierta, con hombros asimétricos.
    def skin(t,h,r):
        arc=max(0,h-1.87)/.58
        return (8+a*(.55+r*cos(arc)),-12.183-t,min(h,1.87)+r*sin(arc))
    def contour(k,back=False):
        pts=[]
        for j,(sx,sz,r0) in enumerate([(1,1,.43),(-1,1,.31),(-1,-1,.39),(1,-1,.245)]):
            if back: r0=.012
            for i in range(13):
                t=(j+i/12)*pi/2
                pts.append((1.065+sx*(.79-r0)+(r0-k)*cos(t),1.856+sz*(.919-r0)+(r0-k)*sin(t)))
        return pts
    # En la corona el arco no puede saltar del plano vertical al techo en una sola cara.
    def path(k,back=False):
        p=contour(k,back)
        for index in (51,25):
            x,h=p[index]
            end=p[(index+1)%52][1]
            p[index+1:index+1]=[(x,h+(end-h)*i/16) for i in range(1,16)]
        return p
    # El revestimiento cierra las esquinas contra la junta sin atravesar el paño.
    sweep('Contramarco',[[skin(*p,.59),skin(*q,.59),skin(*q,.631),skin(*p,.631)]
                         for p,q in zip(path(.012),path(-.005,True))],ivory,loop=True)
    for name,section,m in [
        ('Concha',[(0,.589),(.102,.589),(.102,.53),(.075,.508),(.03,.508),(0,.535)],ivory),
        ('Vena de luz',[(.102,.535),(.11,.535),(.11,.565),(.102,.565)],light),
        ('Sombra de junta',[(.11,.54),(.132,.58),(.132,.633),(.11,.633)],rubber)]:
        sweep(name,[[skin(*coord,r) for coord,(_,r) in zip(row,section)]
                    for row in zip(*(path(k) for k,r in section))],m,loop=True)
    # Costado bajo con almacenamiento, guía de noche y asidero de extremos retornados.
    def wall(name,t,z,w,h,r,x,d,m):
        return sweep(name,[[(8+a*xx,-12.183-t-u,z+v) for u,v in roundrect(w,h,r,7)]
                           for xx in (x,x+d)],m,.002)
    wall('Zócalo índigo',1.065,.416,1.596,.832,.018,1.106,.03,rubber)
    wall('Banda de noche',1.065,.074,1.46,.009,.004,1.103,.003,light)
    for t in (.285,1.845):
        wall('Costado',t,.466,.036,.732,.009,1.006,.10,ivory)
    for t in (.684,1.446):
        wall('Bastidor de estiba',t,.466,.756,.716,.047,1.03,.076,ink)
        wall('Frente enrasado',t,.466,.746,.706,.045,1.014,.016,teal)
        wall('Presa',t,.744,.175,.024,.011,1.008,.006,ink)
        wall('Labio',t,.75,.139,.006,.002,1.004,.004,trim)
    for i in range(8):
        wall('Rejilla baja',.537+i*.042,.253,.009,.066,.004,1.011,.003,rubber)
    wall('Repisa de fresno',1.065,.861,1.61,.058,.02,.982,.154,oak)
    wall('Asiento de ventana',1.065,.9135,1.59,.047,.014,1.064,.054,ivory)
    # Grabado de la primera cosecha en el frente del cajón de semillas.
    for i in range(3):
        wall('Tallo',1.64+i*.036,.442,.004,.081,.001,1.013,.001,oak)
        for j in range(2):
            for side in (-1,1):
                sweep('Espiga', [[(8+a*x,-12.183-1.64-i*.036-side*u,.464+j*.022+v)
                     for u,v in [(0,0),(.013,.006),(.016,.02),(.004,.014)]]
                     for x in (1.013,1.014)],gold)
    # Luz rebotada en el perfil.
    ld=bpy.data.lights.new('Rebote de concha','AREA')
    ld.energy=4
    ld.color=(1,.58,.32)
    ld.shape='RECTANGLE'
    ld.size=1.35
    ld.size_y=.05
    ob=bpy.data.objects.new(ld.name,ld)
    g.objects.link(ob)
    ob.location=(8+a*.633,-13.13,2.331)
    ob.rotation_euler.z=pi/2
    ob.visible_glossy=False

def visibility():
    for f in (-45,10):
        s.frame_set(f)
        graph=bpy.context.evaluated_depsgraph_get()
        for cam in ('Niño','Mirador'):
            p=s.objects[cam].matrix_world.translation
            result=[]
            for o,pt in targets:
                hit=s.ray_cast(graph,p,(Vector(pt)-p).normalized())[4]
                result.append((o.name,hit.name if hit else '-'))
            failures=[(x,y) for x,y in result if x!=y]
            print('VISTA',f,cam,len(result),'fallos',failures)
            assert not failures
from mathutils.bvhtree import BVHTree
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
frame=[BVHTree.FromObject(o,dg) for o in g.objects if o.name.startswith(('Concha','Vena de luz','Sombra de junta','Contramarco'))]
for o in g.objects:
    if o.name.startswith(('Pilar de servicio','Rescate','Cerco de emergencia','Pozo de instrumentos','Óptica')):
        assert not any(t.overlap(BVHTree.FromObject(o,dg)) for t in frame),o.name
for o in g.objects:
    if o.name.startswith(('Frente enrasado','Bastidor de estiba','Costado','Repisa de fresno')):
        assert max(v.co.y for v in o.data.vertices)<-12.433
detail=bpy.data.objects.new('Estiba',bpy.data.cameras.new('Estiba'))
g.objects.link(detail)
detail.location=(7.135,-13.63,.78)
detail.rotation_euler=(Vector((9,-13.145,.74))-detail.location).to_track_quat('-Z','Y').to_euler()
detail.data.lens=23
visibility()
s.frame_set(10)
s.camera=s.objects['Mirador']
dest=out/'Alba.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s=bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
for key,cam,f in [('lateral','Mirador',10),('frente','Niño',-45),('entrada','Umbral',10),('mueble','Estiba',-45)]:
    s.frame_set(f)
    s.camera=s.objects[cam]
    s.render.filepath=str(out/(key+'.png'))
    bpy.ops.render.render(write_still=True)
