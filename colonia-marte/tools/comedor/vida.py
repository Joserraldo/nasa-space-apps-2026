"""Copia de trabajo de Jezero v6b. Ejes del taller: x, fondo, altura en metros."""
from pathlib import Path
from math import pi, sin, cos
import sys
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
import taller as t
from taller import slab, panel, pipe, lathe, loft, rect

out = here.parents[1]/'docs/capturas/comedor/laboratorio'
assert bpy.app.background and Path(bpy.data.filepath).resolve() == out/'Jezero-Comedor-cultivo-v6b.blend'
version = sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'v7'
assert version.startswith('v7') and version.isalnum()
dest = out/f'Jezero-Comedor-cultivo-{version}.blend'
assert not dest.exists()
t.materials.update({m.name:m for m in bpy.data.materials})
cer, ti, rubber, steel = 'Ceramica', 'Titanio', 'Goma', 'Aluminio'
green, blue, amber, led = 'Lona', 'Azul', 'Cobre', 'Cultivo'
travel = {}


def section(name, movement=None):
    t.section = name
    if movement:
        travel[name] = movement


def isolate():
    """Separar por isla, nunca por caras sueltas de los paneles compartidos."""
    removed = 0
    for obj in list(bpy.context.scene.objects):
        group = obj.name.split('_')[0]
        if obj.type != 'MESH' or group not in ('Cuadernas','Paso Jezero','Semillas'):
            continue
        assert obj.data.users == 1 and obj.location.length < .0001
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        unseen = set(bm.verts)
        discard = []
        while unseen:
            island = [unseen.pop()]
            for v in island:
                for e in v.link_edges:
                    other = e.other_vert(v)
                    if other in unseen:
                        unseen.remove(other)
                        island.append(other)
            lo, hi = [Vector([fn(v.co[i] for v in island) for i in range(3)]) for fn in (min,max)]
            x,y,z = (lo+hi)*.5
            if group == 'Semillas':
                # Conservar los semilleros como conjunto en la mesa de observación.
                if x < 3.2 or x > 14.3:
                    for v in island:
                        v.co += Vector((-1.13 if x<3.2 else -.19, 3.55 if x<3.2 else 4.06, -.121))
                continue
            cut = (group == 'Cuadernas' and -y>9.1 and (hi.z<2.9 or -y>9.99) and
                   (abs(x-8)<1.01 or hi.z<.88))
            if group == 'Paso Jezero':
                cut = abs(x-8)<1 and hi.z<1.4 and lo.z>.02
            if cut:
                discard.extend(island)
                removed += 1
        bmesh.ops.delete(bm, geom=discard, context='VERTS')
        if bm.verts:
            bm.to_mesh(obj.data)
            obj.data.update()
        else:
            bpy.data.objects.remove(obj, do_unlink=True)
        bm.free()
    print('ISLAS RETIRADAS',removed,flush=True)
    assert removed == 34, removed


def hatch():
    section('Vestíbulo')
    panel(ti,8,10,2.88,16,.8,.14,.008)
    slab(ti,8,10.98,-.034,2.4,2,.068,.006)
    slab(ti,8,10.98,2.526,2.4,2,.092)
    panel(rubber,8,11.96,1.24,2.4,2.48,.1)
    slab(steel,8,9.805,.009,2.1,.26,.018,.006)
    for s in (-1,1):
        panel(ti,8+s*4.535,10,1.24,6.93,2.48,.14,.006)
        panel(cer,8+s*.52,11.89,1.23,1.03,2.42,.04,.09)
        slab(cer,8+s*1.124,11.08,1.24,.108,1.66,2.48)
        slab('Difusor',8+s*1.064,11.08,2.15,.012,1.58,.038)
        slab(ti,8+s*1.13,9.845,1.225,.122,.17,2.45)
        panel(rubber,8+s*1.044,10.045,1.235,.05,2.47,.04,.006)
    slab(ti,8,10.16,2.49,4.69,.16,.082)
    slab(rubber,8,10.16,2.445,4.6,.067,.008)
    for s in (-1,1):
        section('Hoja oeste' if s<0 else 'Hoja este',(s*1.108,0,0))
        x=8+s*.55
        panel(cer,x,10.164,1.226,1.092,2.396,.08,.068)
        panel(rubber,8+s*.004,10.164,1.226,.008,2.387,.054,.003)
        panel(steel,x,10.115,.189,.906,.236,.018,.036)
        panel(led,8+s*.853,10.118,1.457,.024,.831,.012)
        panel(ti,8+s*.129,10.115,1.14,.092,.378,.018,.039)
        panel(rubber,8+s*.129,10.103,1.14,.054,.31,.006)
        for dx in (-.35,.35):
            slab(steel,x+dx,10.164,2.4325,.096,.048,.017,.005)


def water_loop(x):
    section('Riego y retorno')
    panel(rubber,x,9.285,.34,.543,.098,.034)
    panel(blue,x-.045,9.264,.34,.345,.04,.008)
    for k in range(5):
        panel(steel,x-.2+k*.073,9.258,.354,.006,.012,.004)
    pipe(led,[(x+.2,9.269,.34),(x+.2,9.254,.34)],.021,16)
    for side in (-1,1):
        a=x+side*.344
        for j in range(4):
            h=.46+.564*j+.065
            pipe(steel,[(a,9.615,h),(a,9.582,h)],.027,12)
            pipe(blue if side<0 else green,[(a,9.582,h),(a,9.54,h)],.014)
        pipe(ti,[(a,9.615,.405),(a,9.615,.377)],.024)
        for z in (.778,1.342,1.906,2.47):
            panel(steel,a,9.595,z,.054,.032,.044,.008)


def handle(x,z,d,width):
    pipe(steel,[(x-width,d,z),(x-width,d-.054,z),(x+width,d-.054,z),
                (x+width,d,z)],.012,12)


def cabinet(cx):
    section('Muebles de servicio')
    panel(rubber,cx,9.868,.487,4.5,.738,.044)
    slab(ti,cx,9.56,.123,4.5,.566,.036)
    slab(ti,cx,9.56,.842,4.5,.566,.028)
    for s in (-1,1):
        slab(ti,cx+s*2.21,9.56,.485,.08,.566,.686)
    for i in range(-2,3):
        x=cx+i*.87
        section('Muebles de servicio')
        for s in (-1,1):
            slab(rubber,x+s*.424,9.56,.485,.021,.566,.686,.005)
            slab(steel,x+s*.408,9.556,.283,.011,.517,.03,.003)
        if abs(x-4.895)<.01:
            cold(x)
        elif abs(x-12.845)<.01:
            sorting(x)
        elif abs(x-2.285)<.01:
            panel(ti,x,9.25,.48,.84,.66,.06,.04)
            panel(steel,x,9.216,.67,.37,.062,.008)
            panel(blue,x,9.21,.67,.27,.017,.004)
        else:
            section(f'Gaveta {x:.3f}',(0,.389,0))
            panel(ti,x,9.25,.48,.84,.66,.06,.042)
            handle(x,.703,9.22,.19)
            slab(steel,x,9.532,.187,.796,.504,.026)
            for s in (-1,1):
                slab(steel,x+s*.388,9.532,.314,.02,.504,.228,.006)
            panel(steel,x,9.774,.314,.756,.02+.208,.02)


def cold(x):
    section('Refrigeración')
    panel(cer,x,9.831,.486,.81,.675,.03)
    panel(led,x,9.806,.754,.64,.035,.02)
    section('Frío corredero',(0,.426,0))
    for z in (.193,.452):
        slab(cer,x,9.544,z,.794,.528,.022)
        for i in range(3):
            a=x+(i-1)*.237
            lathe('Marfil',a,9.48,z+.011,[(.076,0),(.094,.127),(.094,.15)],16)
            lathe(green if i!=1 else amber,a,9.48,z+.161,[(.098,0),(.098,.022)],16)
    # Frente aislante y bastidor de bandejas extraíbles.
    panel(cer,x,9.247,.483,.836,.668,.066,.045)
    panel(ti,x,9.201,.489,.748,.548,.026,.045)
    handle(x,.7,9.188,.238)
    for i in range(6):
        panel(rubber,x,9.185,.262+i*.026,.544,.011,.006,.004)
    panel(rubber,x,9.178,.539,.427,.115,.02)
    for j in range(3):
        a=j*pi/3
        pipe(led,[(x+.038*s*cos(a),9.163,.539+.038*s*sin(a)) for s in (-1,1)],.004)
    for s in (-1,1):
        slab(steel,x+s*.39,9.537,.665,.025,.514,.026,.005)


def sorting(x):
    for s,mat,name in [(-1,green,'Restos vegetales'),(1,amber,'Envases')]:
        a=x+s*.211
        section(name,(0,.381,0))
        panel(cer,a,9.249,.48,.413,.66,.062,.035)
        panel(mat,a,9.209,.487,.347,.582,.018,.029)
        handle(a,.702,9.2,.104)
        if s<0:
            for k in (-1,1):
                pipe('Marfil',[(a,9.19,.392),(a,9.19,.474),(a+k*.089,9.19,.558),
                               (a+k*.07,9.19,.49),(a,9.19,.463)],.009)
        else:
            pipe('Marfil',[(a+u,9.19,.48+v) for u,v in
                 [(-.027,.088),(-.027,.05),(-.055,.018),(-.055,-.083),(.055,-.083),
                  (.055,.018),(.027,.05),(.027,.088),(-.027,.088)]],.008)
        loft(ti,[[(a+u,9.535+v,z) for u,v in rect(w,l,.032)] for w,l,z in
                 [(.31,.41,.174),(.372,.486,.655),(.347,.461,.655),(.285,.385,.196)]])
        slab(ti,a,9.309,.292,.21,.059,.128)


def basin():
    section('Lavado')
    x=2.285
    loft(steel,[[(x+u,9.456+v,z) for u,v in rect(w,l,.072,7)] for w,l,z in
                [(.58,.373,.924),(.64,.41,1.062),(.635,.406,1.072),(.59,.369,1.072),
                 (.568,.349,1.053),(.465,.261,.947)]])
    lathe(ti,x,9.456,.947,[(.043,0),(.043,.004)],16)
    for i in range(5):
        slab(rubber,x+.012*(i-2),9.456,.952,.006,.045,.002,.002)
    lathe(ti,x,9.744,.924,[(.051,0),(.051,.045),(.026,.069)],16)
    pipe(steel,[(x,9.744,.99),*[(x,9.62+.124*cos(i*pi/16),1.206+.124*sin(i*pi/16))
                                 for i in range(17)],(x,9.496,1.18)],.019,12)
    lathe(rubber,x,9.496,1.159,[(.023,0),(.023,.021)])
    lathe(ti,x+.216,9.742,.924,[(.046,0),(.046,.008),(.038,.021),(.036,.021),(.036,.006)],16)
    section('Mando de lavado',(0,0,-.009))
    lathe(blue,x+.216,9.742,.941,[(.035,0),(.035,.019)],12)
    section('Suministro bajo encimera')
    for a,d,mat in [(x,9.456,ti),(x,9.744,blue)]:
        pipe(mat,[(a,d,.856),(a,d,.53),(a,9.844,.4)],.026 if mat==ti else .014)
    pipe(blue,[(1.495,9.49,.856),(1.495,9.49,.777),(1.495,9.819,.777),
               (1.495,9.819,.545),(1.495,9.846,.545)],.014)


def oven():
    x=14.58
    section('Horno de recuperación')
    for z in (.961,1.476):
        slab(cer,x,9.554,z,.702,.556,.074,.039)
    for s in (-1,1):
        panel(cer,x+s*.321,9.554,1.218,.06,.441,.556,.014)
    panel(ti,x,9.802,1.218,.582,.441,.06)
    slab(ti,x,9.56,1.418,.574,.413,.032)
    for i in range(9):
        slab(rubber,x-.184+i*.046,9.56,1.513,.015,.255,.006,.005)
    pipe(rubber,[(x+.239,9.832,1.12),(x+.239,9.884,1.12),(x+.239,9.884,.924)],.013)
    section('Horno extraíble',(0,.398,0))
    slab(steel,x,9.496,1.047,.552,.448,.034)
    panel(ti,x,9.248,1.22,.674,.46,.048,.047)
    panel(rubber,x+.061,9.216,1.22,.489,.368,.016,.034)
    handle(x+.061,1.349,9.208,.172)
    for k in range(3):
        panel(amber,x+.06,9.204,1.104+k*.033,.289,.008,.008,.003)
    pipe(steel,[(x-.248,9.224,1.151),(x-.248,9.178,1.151)],.052,22)
    panel(led,x-.248,9.217,1.335,.082,.025,.014,.006)


def vent(cx):
    section('Retorno de aire')
    panel(ti,cx,9.211,2.826,1.81,.106,.018,.014)
    for k in range(3):
        panel(rubber,cx,9.199,2.798+.028*k,1.718,.014,.008,.005)
    for s in (-1,1):
        slab(steel,cx+s*.734,9.683,3.025,.325,.305,.106,.032)
        for z in (2.99,3.066):
            slab(ti,cx+s*.734,9.683,z,.347,.322,.021,.013)


def personal():
    section('Diario de campo')
    # Tinta sobre el cuaderno: plántula, raíces y barras de crecimiento.
    for k in range(6):
        slab(ti,1.535,5.193+.04*k,.831,.025,.006,.004,.002)
    for k in range(5):
        slab(green,1.569+.032*k,5.22+.012*k,.8301,.021,.032+.024*k,.0012,.002)
        slab(ti,1.63,5.31+.018*k,.8301,.132-.009*(k%3),.003,.0012,.001)
    pipe(green,[(1.42,5.26,.831),(1.42,5.38,.831)],.002)
    for s in (-1,1):
        pipe(green,[(1.42,5.32,.831),(1.42+.05*s,5.36,.831),
                    (1.42+.038*s,5.325,.831),(1.42,5.32,.831)],.002)
        pipe(amber,[(1.42,5.26,.831),(1.42+.028*s,5.236,.831),(1.42+.04*s,5.2,.831)],.002)
    # Servicio para el turno siguiente, separado de la bandeja de cosecha.
    section('Turno de Nia')
    slab(green,5.565,2.464,.827,.326,.345,.014,.025)
    slab('Marfil',5.551,2.465,.838,.258,.323,.008,.012)
    for dx in (-.055,.027):
        x=5.57+dx
        slab(steel,x,2.422,.848,.019,.174,.012,.009)
        slab(steel,x,2.533,.849,.043,.052,.014,.01)
        for i in range(4):
            slab(steel,x-.018+i*.012,2.58,.85,.006,.047,.009,.003)
    slab(amber,5.55,2.422,.86,.261,.048,.012,.006)
    # Bandejas con guías laterales, protegidas por el borde de la encimera.
    section('Bandejas limpias')
    for j in range(4):
        z=.924+j*.026
        loft(green if j%2 else cer,[[(3.014+u,9.462+v,h+z) for u,v in rect(w,l,.042)]
             for w,l,h in [(.438,.304,0),(.485,.348,.025),(.47,.333,.025),(.433,.299,.006)]])
    # Panel de recuerdos: insignia del primer cultivo, dos postales y una muestra prensada.
    section('Bitácora de la tripulación')
    x=13.56
    panel(ti,x,.345,1.674,1.94,1.165,.083,.072)
    panel('Fresno',x,.394,1.674,1.843,1.072,.024,.052)
    for j,mat in enumerate((green,amber,ti)):
        a=x+(j-1)*.568
        z=1.659+.049*cos(j*4)
        panel('Marfil',a,.419,z,.51,.68,.026,.014)
        panel(mat,a,.436,z+.035,.461,.531,.008,.006)
        pipe(steel,[(a,.432,z+.311),(a,.452,z+.311)],.023,12)
        for k in range(2):
            panel(ti,a,.434,z-.263-k*.032,.347-.123*k,.011,.004,.002)
        if j==0:
            pipe(steel,[(a,.44,z-.161),(a,.44,z+.21)],.009)
            for s in (-1,1):
                for k in range(3):
                    b=z-.116+.092*k
                    pipe('Lima',[(a,.449,b),(a+s*.125,.449,b+.083),
                                 (a+s*.094,.449,b+.015),(a,.449,b)],.01)
        elif j==2:
            # La Tierra vista desde lejos con una órbita inclinada y la Luna.
            pipe(blue,[(a,.44,z+.029),(a,.455,z+.029)],.147,48)
            for dx,dz,r in [(-.049,.092,.049),(.026,-.018,.045),(.008,-.063,.022)]:
                pipe('Salvia',[(a+dx,.455,z+dz),(a+dx,.46,z+dz)],r,9)
            pipe('Marfil',[(a+.206*cos(i*pi/24),.467,z+.029+.081*cos(i*pi/24)+.055*sin(i*pi/24))
                           for i in range(49)],.005)
            pipe('Marfil',[(a+.164,.44,z+.211),(a+.164,.453,z+.211)],.036,20)
        else:
            pipe('Marfil',[(a-.087,.44,z+.153),(a-.087,.448,z+.153)],.07,32)
            for k,c in enumerate(('Dorado','Pinton',rubber)):
                path=[(-.226,-.213),(.226,-.213),(.226,-.027-k*.05),(.092,-.055*k+.08),
                      (-.033,-.034-k*.054),(-.136,.019-k*.053),(-.226,-.042-k*.051)]
                loft(c,[[(a+u,d,z+v) for u,v in path] for d in (.441+k*.01,.45+k*.01)],True,False)
    # En el paño libre entre la costilla y la cocina, no sobre las puertas de armario.
    for (group,_),(vertices,_,_) in t.parts.items():
        if group==t.section:
            vertices[:]=[(15.83+.72*(y+.3035),-8.356-.72*(u-x),1.618+.72*(h-1.674))
                         for u,y,h in vertices]


def assemble():
    isolate()
    hatch()
    for x in (6.006,9.994):
        water_loop(x)
    for x in (3.155,12.845):
        cabinet(x)
        vent(x)
    basin()
    oven()
    personal()
    t.flush()
    for name,delta in travel.items():
        pivot=bpy.data.objects.new(name,None)
        col=bpy.data.collections[name]
        children=list(col.objects)
        col.objects.link(pivot)
        pivot.empty_display_size=.04
        pivot['recorrido_m']=delta
        for obj in children:
            obj.parent=pivot
        pivot.keyframe_insert(data_path='location',frame=1)
        pivot.location=delta
        pivot.keyframe_insert(data_path='location',frame=48)
    bpy.context.scene.frame_set(1)


def inspect():
    scene=bpy.context.scene
    assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
    meshes=[o for o in scene.objects if o.type=='MESH' and not o.hide_render]
    print('REOPEN',len(meshes),sum(len(o.data.loop_triangles) for o in meshes),'TRI',flush=True)
    def tree(o):
        m=o.matrix_world
        return BVHTree.FromPolygons([m@v.co for v in o.data.vertices],
            [p.vertices[:] for p in o.data.loop_triangles],all_triangles=True)
    fixed={o:tree(o) for o in meshes if not o.parent}
    hits=set()
    for f in range(1,49):
        scene.frame_set(f)
        others=fixed.copy()
        for o in meshes:
            if not o.parent:
                continue
            b=tree(o)
            for q,a in others.items():
                if q.parent!=o.parent and a.overlap(b):
                    hits.add((o.name,q.name))
            others[o]=b
    # Las juntas se besan al cerrar; los patines apoyan sobre el carril.
    bearing={('Hoja este_Goma','Hoja oeste_Goma'),
             ('Hoja este_Aluminio','Vestíbulo_Goma'),('Hoja oeste_Aluminio','Vestíbulo_Goma')}
    print('CONTACTOS ENTRE GRUPOS',sorted(hits),'FUERA DE APOYOS',sorted(hits-bearing),flush=True)
    assert not hits-bearing
    for name,delta in travel.items():
        assert (scene.objects[name].location-Vector(delta)).length<.00001
    scene.frame_set(1)


def render(name,pos=None,focus=None,lens=30,frame=1):
    scene=bpy.context.scene
    scene.frame_set(frame)
    if pos:
        camera=scene.camera
        camera.location=pos
        camera.rotation_euler=(Vector(focus)-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.lens=lens
    scene.render.filepath=str(out/f'{name}-{version}.png')
    bpy.ops.render.render(write_still=True)


if __name__=='__main__':
    assemble()
    bpy.context.scene.frame_end=48
    bpy.context.scene.render.filepath=str(out/f'mesa-{version}.png')
    bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(dest))
    inspect()
    render('mesa')
    bpy.context.scene.cycles.samples=8
    render('lavado',(3.88,-6.42,2.28),(3.35,-9.41,.967),21,48)
    render('cocina',(12.06,-6.56,1.67),(12.87,-9.49,1.132),23)
    render('paso',(8,-5.48,1.43),(8,-9.87,1.452),24,48)
    render('bitacora',(13.28,-7.79,1.62),(15.82,-8.36,1.6),36)
