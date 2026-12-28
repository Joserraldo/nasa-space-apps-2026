"""Blender -b --factory-startup --python-exit-code 1 -P tools/comedor/habitat.py"""
from pathlib import Path
from math import sin,cos,tau,pi
from random import Random
import sys
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
sys.path.insert(0,str(Path(__file__).parent))
import taller as t
from taller import slab,panel,pipe,lathe,rect,loft,paint

assert bpy.app.background and not bpy.data.filepath and bpy.context.mode=='OBJECT'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random = Random(741)
u = random.uniform
bone = paint('Ceramica',(.83,.83,.78),.25,.49,'pintura')
shell = paint('Titanio',(.46,.52,.56),.62,.4,'metal')
black = paint('Goma',(.095,.122,.15),.12,.68)
steel = paint('Aluminio',(.79,.81,.82),.82,.27,'metal')
blue = paint('Lona',(.125,.33,.36),0,.92,'tejido')
thread = paint('Ribete',(.78,.56,.32),.12)
wood = paint('Fresno',(.78,.6,.412),.05,.41,'fresno')
orange = paint('Cobre',(.88,.375,.135),.42,.33)
lamp = paint('Difusor',(1,.854,.635),emission=4)
led = paint('Cultivo',(.72,1,.93),emission=3)


def casco():
    t.section = 'Mamparo'
    # Empalme concéntrico de la cara rectangular con la escotilla redondeada.
    for mat,profile in [
        (shell,[(0,16,3.28,.002,8,1.64),(.055,6.54,2.63,.7,5.63,1.77)]),
        (black,[(.055,6.54,2.63,.7),(.14,6.47,2.56,.68)]),
        (bone,[(.14,6.47,2.56,.68),(.28,6.34,2.46,.63),(.30,6.29,2.41,.61),(.30,6.02,2.14,.49),(.27,5.96,2.08,.46)]),
        (steel,[(.27,5.96,2.08,.46),(.14,5.86,1.98,.43)]),
        (black,[(.14,5.86,1.98,.43),(.15,5.77,1.89,.39),(-.12,5.69,1.81,.36)]),
        (orange,[(-.12,5.69,1.81,.36),(-.16,5.66,1.78,.35)]),
        (shell,[(-.16,5.66,1.78,.35),(-.32,5.78,1.9,.39)])]:
        rows=[]
        for d,w,h,r,*center in profile:
            cx,cz = center or (5.63,1.77)
            rows.append([(cx+x,d,cz+z) for x,z in rect(w,h,r,12)])
        loft(mat,rows,False,False)
    for x,z in rect(6.15,2.28,.55,5)+[(i*.48,y) for i in range(-4,5) for y in (-1.14,1.14)]:
        for m,r,d in [(black,.019,.306),(steel,.012,.311)]:
            pipe(m,[(5.63+x,.299,1.77+z),(5.63+x,d,1.77+z)],r,6)
    for x,w in [(1.23,2.35),(12.42,7.05)]:
        panel(black,x,.105,1.64,w,3.25,.09)
        count = round(w/1.2)
        for i in range(count):
            cx=x-w/2+(i+.5)*w/count
            panel(bone,cx,.19,1.69,w/count-.023,2.52,.12,.076)
            panel(shell,cx,.261,1.69,w/count-.16,2.29,.032,.071)
            panel(bone,cx,.28,1.56,w/count-.19,1.99,.04,.053)
            panel(black,cx,.307,2.705,.82,.191,.03)
            for j in range(7):
                panel(shell,cx,.326,2.636+j*.023,.77,.012,.026,.002)
            for a in [-1,1]:
                panel(black,cx+a*.36,.308,1.6,.044,.31,.028)
    panel(black,8,.2,.235,16,.47,.42)
    for i in range(13):
        panel(shell,.62+1.23*i,.426,.24,1.21,.34,.043,.033)
    from techo import cuadernas
    cuadernas()


def seating():
    t.section='Tapiceria'
    slab(black,5.65,.88,.18,4.67,.78,.36,.14)
    for x in [3.88,5.06,6.24,7.42]:
        slab(blue,x,.945,.43,1.165,.66,.14,.092)
        slab(thread,x,.945,.435,1.171,.664,.008,.094)
        loft(blue,[[(x+a,d+b,h) for a,b in rect(w,l,.078,7)] for h,d,w,l in [
            (.38,.67,1.09,.135),(.45,.684,1.16,.199),(.596,.69,1.173,.225),
            (.79,.635,1.17,.186),(.974,.58,1.155,.17),(1.034,.575,1.09,.13),(1.05,.575,1.01,.07)]])
        for s in [-1,1]:
            pipe(thread,[(x+s*a,d,h) for a,d,h in [(.54,.777,.47),(.54,.8,.593),(.54,.729,.79),(.536,.664,.972),(.51,.64,1.028)]],.004)
    for x in (5,7):
        lathe(steel,x,3.2,0,[(.29,0),(.288,.013),(.217,.041),(.135,.055),(.114,.07),(.086,.34),(.122,.37)])
        lathe(black,x,3.2,.07,[(.115,0),(.11,.074),(.1,.078)])
        for i in range(8):
            lathe(black,x+.248*cos(i*pi/4),3.2+.248*sin(i*pi/4),.025,[(.016,0),(.013,.012)],6)
        slab(black,x,3.2,.405,.68,.62,.09,.14)
        # Asiento cóncavo, respaldo de anchura variable y dos patines estructurales.
        rows=[]
        for h,w,l,bowl in [(.45,.58,.52,0),(.47,.648,.571,0),(.52,.657,.579,.015),
                            (.555,.62,.55,.031),(.558,.52,.44,.036),(.551,.36,.31,.034),(.548,.21,.21,.02)]:
            rows.append([(x+a,3.17+b,h+bowl*(a/.33)**2) for a,b in rect(w,l,.115,7)])
        loft(blue,rows)
        pipe(thread,rows[2]+[rows[2][0]],.004)
        for m,offset in [(black,.035),(blue,-.026)]:
            rows=[]
            for z,y,w in [(.46,3.38,.445),(.556,3.415,.58),(.67,3.47,.63),(.91,3.533,.69),
                          (1.004,3.539,.677),(1.052,3.534,.605),(1.066,3.53,.483)]:
                rows.append([(x+a,y+b+offset-.68*a*a,z) for a,b in rect(w,.074,.034,6)])
            loft(m,rows)
            if m==blue:
                pipe(thread,rows[-3]+[rows[-3][0]],.0045)
        for s in (-1,1):
            pipe(steel,[(x+s*a,y,h) for a,y,h in [(.18,3.19,.404),(.18,3.42,.404),(.19,3.49,.46),
                       (.216,3.56,.69),(.216,3.59,.914)]],.023,12)
            pipe(orange,[(x+s*.216,3.565,.78),(x+s*.216,3.58,.866)],.026)
        panel(shell,x,3.621,.921,.47,.068,.047,.03)
        panel(black,x,3.649,.921,.27,.032,.018)


def mesa():
    t.section='Mesa'
    for x in [5,7]:
        lathe(shell,x,2.1,0,[(.39,0),(.38,.018),(.26,.054),(.18,.084),(.12,.16),(.104,.55),(.26,.675)])
        lathe(black,x,2.1,.115,[(.16,0),(.146,.042),(.12,.062)])
    for m,w,d,z,h,r in [(black,3.73,1.26,.7175,.085,.47),(steel,3.772,1.296,.755,.016,.48),
                        (wood,3.76,1.28,.79,.06,.48)]:
        slab(m,6,2.1,z,w,d,h,r,n=10)
    for m,w,d,z,h in [(black,2.86,.79,2.64,.114),(orange,2.872,.802,2.64,.012),(lamp,2.8,.734,2.58,.019)]:
        path=rect(w,d,d/2,16)
        loft(m,[[(6+a*scale,2.1+b*scale,z+off) for a,b in path]
                for scale,off in [(1,-h/2),(1,h/2),(.86,h/2),(.86,-h/2)]],False,False,True)
    for x in (4.69,7.31):
        lathe(steel,x,2.1,2.697,[(.026,0),(.026,.05),(.009,.059),(.009,.54),(.064,.547),(.064,.583)])
    t.section='Servicio'
    for x,d in [(5,2.36),(6.96,2.32),(6.4,1.87)]:
        lathe(bone,x,d,.82,[(.086,0),(.099,.005),(.1,.014),(.126,.028),(.153,.059),(.16,.092),(.155,.096),(.149,.092),(.14,.066),(.08,.023)])
        lathe(orange,x,d,.82,[(.15,.079),(.15,.083)])
        for i in range(17):
            r=u(.014,.118)
            lathe(random.choice([thread,orange,greens[1]]),x+r*cos(i*2.4),d+r*sin(i*2.4),.902,[(.013,0),(.014,.005),(.01,u(.008,.018))],7)
        pipe(steel,[(x+.21,d-.105,.825),(x+.21,d+.05,.825),(x+.213,d+.14,.844)],.009)
        lathe(steel,x+.21,d-.12,.82,[(.015,0),(.029,.013),(.024,.015),(.01,.004)],14)
    for x,d in [(4.58,2.19),(7.31,1.94)]:
        lathe(bone,x,d,.82,[(.057,0),(.063,.009),(.065,.133),(.062,.139),(.058,.133),(.054,.026)])
        lathe(black,x,d,.935,[(.058,0),(.058,.002)])
        pipe(steel,[(x-.058-.049*sin(i*pi/16),d,.892+.044*cos(i*pi/16)) for i in range(17)],.009)
    lathe(steel,5.84,2.01,.82,[(.073,0),(.08,.012),(.08,.245),(.077,.27),(.054,.302),(.052,.34)])
    lathe(black,5.84,2.01,1.135,[(.061,0),(.061,.054),(.054,.06)])
    lathe(orange,5.84,2.01,.934,[(.081,0),(.081,.082)])


greens=[paint('Salvia',(.215,.412,.12)),paint('Albahaca',(.385,.624,.143)),
        paint('Lima',(.606,.765,.205))]


def cultivo():
    t.section='Hidroponia'
    x=10.02
    slab(black,x,1.55,.4,2.54,1.62,.8,.085)
    slab(steel,x,1.55,.84,2.62,1.7,.08,.035)
    panel(shell,x,.85,1.85,2.55,1.94,.16,.07)
    for s in [-1,1]:
        slab(bone,x+s*1.21,1.28,1.85,.123,.86,1.94,.052)
        panel(shell,x+s*.608,2.378,.43,1.16,.64,.055,.045)
        for i in range(4):
            panel(black,x+s*.608,2.41,.15+.022*i,.83,.012,.02)
        pipe(orange,[(x+s*1.19,1.73,.88),(x+s*1.19,1.73,2.66),(x+s*1.19,1.61,2.78)],.024)
    for j in range(3):
        h=.88+j*.64
        slab(black,x,1.31,h+.603,2.32,.76,.074,.038)
        for d in [1.15,1.55]:
            slab(led,x,d,h+.554,2.21,.078,.024)
        for d in [1.14,1.48]:
            slab(black,x,d,h+.046,2.27,.31,.09)
            for sign in [-1,1]:
                slab(steel,x,d+sign*.148,h+.068,2.27,.035,.136)
            for k in range(6):
                px=x+(k-2.5)*.364+u(-.034,.034)
                lathe(bone,px,d,h+.09,[(.077,0),(.09,.05),(.093,.059),(.08,.065),(.07,.036)],14)
                vigor=u(.68,1.06)
                for i in range(11):
                    angle=2.4*i+u(-.25,.25)+k+j
                    length=u(.102,.186)*(.48+.085*i)
                    height=u(.26,.395)*(1-.05*i)*vigor
                    width=u(.048,.085)*(.72 if j==1 else 1)
                    points=[]
                    faces=[]
                    for a in range(8):
                        q=a/7
                        for b in range(5):
                            side=(b-2)/2
                            w=side*width*(.025+sin(pi*q)**.69)*(1+.13*sin(a*3+i))
                            axis=q*length+.025*sin(q*pi)*side**2
                            z=h+.126+height*sin(q*(1.51+.105*i))+.024*abs(side)*sin(pi*q)+.014*side*sin(a+i)
                            points.append((px+axis*cos(angle)-w*sin(angle),d+axis*sin(angle)+w*cos(angle),z))
                            v=a*5+b
                            if a*b:
                                faces.append((v-6,v-1,v,v-5))
                    t.mesh(greens[random.choice([0,1,2 if i<5 else 1])],points,faces,True)
                    if i%2==0:
                        pipe(greens[2],points[2::5][:-1],.0022,4)


def build():
    import paisaje
    casco()
    seating()
    mesa()
    cultivo()
    paisaje.build()
    t.section='Piso'
    slab(black,8,5,-.086,16,10,.14)
    floor=paint('Cubierta',(.396,.448,.492),.44,.46,'piso')
    for i in range(10):
        for j in range(8):
            slab(floor,.8+i*1.6,.625+j*1.25,-.012,1.593,1.243,.024,.012,n=1)
    t.flush()
    bpy.ops.object.camera_add(location=(7.84,-5.85,1.52))
    cam=scene.camera=bpy.context.object
    cam.data.lens=18
    cam.rotation_euler=(Vector((7.23,-1.85,1.41))-cam.location).to_track_quat('-Z','Y').to_euler()
    for loc,power,color,size in [((6,-2.1,2.53),105,(1,.77,.51),2.2),((10,-2,2.42),62,(.7,1,.86),1.3),
                                 ((8,-5.4,3),180,(.72,.85,1),4),((6,.6,2.72),340,(1,.7,.49),4)]:
        bpy.ops.object.light_add(type='AREA',location=loc)
        light=bpy.context.object
        light.data.energy,light.data.color,light.data.size=power,color,size
        if loc[1]>0:
            light.rotation_euler=Vector((.32,-1,-.48)).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.light_add(type='SUN',rotation=(.82,-.54,0))
    bpy.context.object.data.energy=3.5
    scene.world=bpy.data.worlds.new('Polvo')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(1,.766,.524,1)
    scene.render.engine='CYCLES'
    scene.cycles.samples=5
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=4
    scene.render.resolution_x,scene.render.resolution_y=1120,630
    scene.render.resolution_percentage=100
    out=root/'docs/capturas/comedor'
    out.mkdir(exist_ok=True,parents=True)
    blend=out/'Jezero-Comedor.blend'
    if blend.exists():
        raise FileExistsError('Conservar el editable y elegir una revisión nueva')
    glb=root/'public/models/props/canteen-habitat.glb'
    scene.render.filepath=str(out/'cycles.png')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.overlay.show_overlays=False
                space.region_3d.view_perspective='CAMERA'
                space.region_3d.view_camera_zoom=9
                space.shading.type='MATERIAL'
                space.shading.use_scene_lights=True
                space.shading.use_scene_world=True
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(blend))
    def stats():
        meshes=[o.data for o in bpy.context.scene.objects if o.type=='MESH']
        result=len(meshes),sum(len(g.vertices) for g in meshes),sum(len(g.loop_triangles) for g in meshes)
        print('AUDIT',result,flush=True)
        return result
    before=stats()
    assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_animations=False)
    bpy.ops.render.render(write_still=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    assert stats()[2]==before[2]
    print('REIMPORT OK',glb.stat().st_size,len(bpy.data.materials),len(bpy.data.images))


build()
