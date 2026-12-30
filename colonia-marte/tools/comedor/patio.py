"""La guardia de la mañana. Copia independiente del cruce oeste."""
from math import cos, sin, pi
from pathlib import Path
import sys, bpy
from mathutils import Vector, Matrix

src=Path(bpy.data.filepath)
assert src.parent.name=='colonia-v3'
out=src.parent.parent/sys.argv[-1]
out.mkdir(exist_ok=False)
s=bpy.context.scene
s.frame_set(10)
group=bpy.data.collections.new('C03 | Guardia de la mañana')
s.collection.children.link(group)
def add(name,data):
    o=bpy.data.objects.new(name,data)
    group.objects.link(o)
    return o
def paint(name,rgb,e=0):
    m=bpy.data.materials.new('G03 | '+name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF').inputs
    p['Base Color'].default_value=(*rgb,1)
    p['Roughness'].default_value=.61
    p['Emission Color'].default_value=(*rgb,1)
    p['Emission Strength'].default_value=e
    return m
iv=paint('Marfil',(.88,.72,.49))
ink=paint('Ciruela',(.029,.026,.062))
rub=paint('Neumático',(.061,.053,.083))
blue=paint('Reflejo',(.038,.15,.22))
rust=paint('Achiote',(.74,.114,.043))
ochre=paint('Azafrán',(.99,.39,.047))
mint=paint('Salvia',(.082,.394,.328))
lime=paint('Brote',(.42,.67,.135))
lamp=paint('Marcha',(1,.54,.18),4)
led=paint('Sensor',(.22,1,.64),1.7)
def mesh(n,m,v,f,r=0):
    data=bpy.data.meshes.new(n)
    data.from_pydata(v,[],f)
    data.materials.append(m)
    o=add(n,data)
    if r:
        b=o.modifiers.new('Filete','BEVEL')
        b.width=r
        b.segments=3 if r>.042 else 2 if r>.012 else 1
    return o
def box(n,m,pos,d,r=.008,angle=0):
    o=mesh(n,m,[(i*d[0]/2,j*d[1]/2,k*d[2]/2) for k in (-1,1) for j in (-1,1) for i in (-1,1)],
        [(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)],min(r,min(d)*.45))
    o.location=pos
    o.rotation_euler.z=angle
    return o
def rod(n,m,a,b,r,k=12):
    v=Vector(b)-Vector(a)
    pts=[(r*cos(2*pi*i/k),r*sin(2*pi*i/k),z) for z in (0,v.length) for i in range(k)]
    o=mesh(n,m,pts,[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]+[tuple(reversed(range(k))),tuple(range(k,2*k))])
    o.location=a
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return o
def label(text,p,size,m=iv,yaw=pi/2):
    f=bpy.data.curves.new(text,'FONT')
    f.body=text
    f.align_x=f.align_y='CENTER'
    f.size=size
    f.materials.append(m)
    o=add('Serigrafía | '+text,f)
    o.location=p
    o.rotation_euler=(pi/2,0,yaw)
    return o
def light(n,p,t,w,c,size):
    data=bpy.data.lights.new(n,'AREA')
    data.energy=w
    data.color=c
    data.size=size
    o=add(n,data)
    o.visible_camera=o.visible_glossy=o.visible_transmission=False
    o.location=p
    o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()

# Plataforma conectada a la vía por una rampa de 3,2 m.
X=-2.98
Y=-12.28
Z=-.12
for x in (-5.12,-2.98,-.84):
    for y in (Y-1.37,Y+1.37):
        box('Semelle',ink,(x,y,-.48),(.48,.38,.42))
box('Muelle de carga',rub,(X,Y,Z-.075),(5.12,3.36,.15))
for j in (-1,1):
    box('Límite del muelle',ochre,(X,Y+1.64*j,Z+.031),(5.12,.07,.062))
    for i in range(6):
        box('Baliza del muelle',lamp,(X-2.18+.87*i,Y+j*1.658,Z-.052),(.24,.043,.036))
box('Rampa',rub,(-6.56,Y,-.384),(2.09,3.2,.129)).rotation_euler.y=-.189
for y in (Y-1.38,Y+1.38):
    box('Cinta de borde',ochre,(-6.573,y,-.317),(2.09,.063,.008)).rotation_euler.y=-.189

# Seis ruedas, puente de suspensión y cabina sobre el mismo bastidor.
before_vehicle=set(group.objects)
salida=out.name.startswith('travesia-')
A=.055 if salida else .306
def p(x,y,z):
    return (X+x*cos(A)-y*sin(A),Y+x*sin(A)+y*cos(A),Z+z)
def body(n,m,x,y,z,w,d,h,r=.018):
    return box(n,m,p(x,y,z),(w,d,h),r,A)
body('Baterías',ink,0,0,.635,3.76,1.32,.34,.09)
body('Bastidor',rust,0,0,.865,4.04,1.65,.19,.05)
tires=[]
for x in (-1.42,-.24,1.34):
    rod('Eje',ink,p(x,-1.03,.466),p(x,1.03,.466),.128)
    for j in (-1,1):
        tires.append(rod('Rueda',rub,p(x,j*.754,.466),p(x,j*1.105,.466),.466,24))
        for r,u,v,m in [(.319,1.105,1.13,ink),(.253,1.13,1.16,iv),(.148,1.16,1.18,rust),(.078,1.18,1.2,ink)]:
            rod('Buje',m,p(x,j*u,.466),p(x,j*v,.466),r,16)
        for k in range(16):
            a=2*pi*k/16
            t=body('Taco',ink,x+.452*sin(a),j*.93,.466+.452*cos(a),.087,.366,.028,0)
            t.rotation_euler.y=a
        body('Guardabarros',ochre,x,j*.94,1.006,1.04,.43,.079)
body('Tolva',rust,-.866,0,1.264,2.21,1.55,.607,.08)
body('Tapa',ochre,-.866,0,1.615,2.27,1.59,.095)
body('Habitáculo',iv,1.19,0,1.608,1.55,1.55,1.28,.137)
body('Junta panorámica',ink,1.866,0,1.737,.254,1.574,.782,.115)
body('Visor',blue,1.975,0,1.752,.064,1.443,.62,.025)
body('Visera solar',ochre,1.26,0,2.272,1.717,1.782,.116,.055)
body('Defensa',ink,2.028,0,.854,.19,1.878,.185)
body('Matrícula',rust,1.97,0,1.178,.04,.69,.221)
label('03',p(1.993,0,1.18),.135,iv,pi/2+A)
for j in (-1,1):
    body('Marco del parabrisas',ink,2.013,.646*j,1.759,.019,.037,.61)
    body('Reflejo del horizonte',mint,2.01,.32*j,1.57,.009,.59,.018)
    body('Gancho de remolque',ochre,2.135,.62*j,.83,.049,.168,.109)
    body('Apoyo de espejo',ink,1.751,j*.932,1.89,.045,.314,.053)
    body('Espejo',iv,1.751,j*1.093,1.93,.087,.126,.233)
    body('Estribo',ink,.571,j*.94,.604,.405,.26,.048)
    body('Manilla',ochre,.862,j*.809,1.278,.226,.068,.038)
for i in range(5):
    body('Toma de refrigeración',ink,2.127,0,.804+i*.026,.72,.073,.012)
body('Pilar central',ink,2.015,0,1.752,.018,.035,.621)
body('Repetidor',ink,1.48,0,2.37,.214,.62,.08)
body('Identificador luminoso',lamp,1.591,0,2.37,.018,.51,.034)
for j in (-1,1):
    for k in range(3):
        body('Línea de ventilación',ink,1.695,j*.78,1.184+.056*k,.241,.019,.021,0)
    body('Guía de acceso',ochre,1.09,j*.779,1.051,.91,.013,.037,0)
    body('Placa de servicio',mint,1.239,j*.779,1.243,.368,.014,.203)
    label('JZ-03',p(1.239,j*.788,1.243),.102,iv,A if j==-1 else A+pi)
    for i in range(3):
        body('Costilla de caja',rust,-1.45+.58*i,j*.784,1.306,.386,.022,.324)
        body('Reflectante',ochre,-1.45+.58*i,j*.798,1.153,.25,.011,.033,0)
    for x in (-1.42,-.24,1.34):
        for k in range(6):
            a=pi*k/3
            rod('Tuerca',iv,p(x+.11*sin(a),j*1.18,.466+.11*cos(a)),p(x+.11*sin(a),j*1.194,.466+.11*cos(a)),.018,6)
    rod('Limpialunas',ink,p(2.023,j*.61,1.46),p(2.023,j*.195,1.55),.012,6)
    rod('Escobilla',ink,p(2.023,j*.091,1.56),p(2.023,j*.503,1.56),.014,6)
    rod('Abrazadera',ink,p(2.023,j*.61,1.46),p(1.99,j*.61,1.46),.022,8)
for j in (-1,1):
    body('Ventanilla',ink,1.217,j*.782,1.73,1.1,.058,.718)
    body('Luna',blue,1.217,j*.818,1.73,.99,.016,.607)
    body('Óptica',ink,1.973,j*.562,1.165,.073,.319,.183)
    body('Luces de posición',lamp,2.016,j*.562,1.165,.02,.217,.061)
    for i in range(4):
        body('Cierre de carga',iv,-1.74+.58*i,j*.795,1.31,.061,.045,.542)
        body('Hebilla',ink,-1.74+.58*i,j*.822,1.225,.097,.028,.08)
rod('Antena',ink,p(.674,.46,2.32),p(.674,.46,2.88),.019)
rod('Baliza',lamp,p(.674,.46,2.88),p(.674,.46,2.955),.041)

# Grúa de columna: tirante, carro de izado y dos ramales sobre la carga.
if out.name.startswith('explorador-') or salida:
    for part in set(group.objects)-before_vehicle:
        group.objects.unlink(part)
    import runpy
    module='travesia.py' if salida else 'explorador.py'
    tires=runpy.run_path(str(Path(__file__).with_name(module)),init_globals=globals())['tires']
cx,cy=-4.86,-10.32
box('Zapata de grúa',ink,(cx,cy,-.38),(.9,.81,.65))
rod('Corona',rust,(cx,cy,-.06),(cx,cy,.34),.34,20)
for dx in (-.174,.174):
    box('Fuste',ochre,(cx+dx,cy,2.03),(.11,.26,3.44))
for i in range(7):
    rod('Riostra',rust,(cx-.174*(-1)**i,cy,.39+.47*i),(cx+.174*(-1)**i,cy,.86+.47*i),.042)
box('Cabeza de giro',ink,(cx,cy,3.71),(.56,.54,.25))
ex,ey,_=p(-.866,0,0)
ax,ay=ex-cx,ey-cy
ang=Vector((ax,ay)).angle_signed(Vector((1,0)))
box('Brazo',ochre,(cx+.42*ax,cy+.42*ay,3.46),((ax*ax+ay*ay)**.5*1.5,.25,.205),.025,ang)
box('Contrapeso',rust,(cx-.27*ax,cy-.27*ay,3.2),(.54,.478,.33),.03,ang)
rod('Tirante',ink,(cx,cy,3.828),(ex,ey,3.56),.033)
box('Polipasto',ink,(ex,ey,3.26),(.33,.39,.203))
for j in (-1,1):
    rod('Cable',ink,(ex,ey+j*.12,3.17),(ex,ey+j*.12,2.158),.013)
    rod('Eslinga',ink,(ex,ey+j*.12,2.158),p(-.866,j*.607,1.66),.021)
box('Travesaño',ochre,(ex,ey,2.158),(.107,.41,.073))
light('Luz de trabajo',(ex,ey,3.14),(ex,ey,.6),94,(1,.55,.21),1.1)
light('Sol en suspensión',(1,-10,5.4),(X,Y,1),840,(1,.55,.26),4.8)

# Estación de germinación sujeta al canto de la repisa. No invade el carril del carro.
box('Bandeja de observación',ink,(7.054,-13.57,.899),(.231,.549,.018))
for y in (-13.79,-13.35):
    box('Grapa',rust,(7.025,y,.864),(.014,.033,.089))
    box('Patilla',rust,(6.999,y,.826),(.066,.033,.012))
for x,y,r,h in [(7.056,-13.68,.087,.178),(7.043,-13.473,.063,.116)]:
    def ring(n,m,a,b,w):
        rod(n,m,(x,y,.908+a),(x,y,.908+b),w,32)
    ring('Lata reutilizada',rust,0,h,r)
    ring('Papel crema',iv,.023,h-.026,r+.0008)
    for z in (.003,h-.007): ring('Reborde',ochre,z,z+.007,r+.003)
    ring('Sustrato',ink,h,h+.002,r-.005)
    label('SOL  08' if h>.15 else 'SOL  03',(x+r+.001,y,.908+h*.5),.018,rust)
    for i in range(10 if h>.15 else 5):
        a=2.4*i
        root=Vector((x,y,.91+h))
        top=root+Vector((.043*cos(a),.065*sin(a),(.061+i*.018)*h/.17))
        rod('Pecíolo',mint,root,top,.0025,6)
        axis=Vector((.047*cos(a),.075*sin(a),.077))
        side=Vector((-.029*sin(a),.029*cos(a),0))
        verts=[]
        for k in range(9):
            t=k/8
            for j in (-1,0,1):
                verts.append(top+t*axis+side*j*(.015+sin(pi*t)**.73)+Vector((0,0,.019*sin(pi*t)+.009*abs(j)*sin(pi*t))))
        mesh('Hoja',lime if i%3 else mint,verts,[(k,k+3,k+4,k+1) for k in range(24) if k%3!=2])
        rod('Nervio',iv,top,top+axis*.38+Vector((0,0,.018)),.00074,5)
light('Lectura de brotes',(7.37,-13.96,1.65),(7,-13.57,1.03),5,(1,.68,.38),.44)
for y,t in [(-12.866,'01   TOOLS'),(-13.629,'02   SEEDS')]:
    label(t,(6.987,y,.693),.024,iv)
for z,t in [(1.527,'AUTO'),(1.376,'AIR'),(1.096,'C 03')]:
    label(t,(6.975,-12.357,z),.023,ink,pi/4)
# Hoja de seguimiento de los brotes, lápiz en su ranura.
box('Cuaderno',rust,(7.051,-13.105,.902),(.19,.231,.024),.008,-.085)
box('Papel',iv,(7.051,-13.105,.918),(.179,.222,.009),.004,-.085)
for i in range(6):
    box('Pauta',mint,(7.034+i*.014,-13.105,.923),(.0013,.146,.0007),0,-.085)
    rod('Anilla',ink,(6.962,-13.175+i*.028,.923),(6.991,-13.175+i*.028,.923),.0027,8)
rod('Lápiz',ochre,(7.075,-13.175,.928),(7.012,-13.041,.928),.005,6)
rod('Grafito',ink,(7.012,-13.041,.928),(7.009,-13.034,.928),.002,6)
for y in (-13.178,-13.035):
    box('Sujeción',ink,(7.047,y,.886),(.158,.026,.008))
    box('Soporte de libreta',ink,(7.025,y,.854),(.013,.024,.061))
    box('Mordaza',ink,(7.002,y,.828),(.056,.024,.008))
def camera(name,pos,target,lens):
    o=add(name,bpy.data.cameras.new(name))
    o.location=pos
    o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    o.data.lens=lens
    o.data.clip_start=.045
    return o
views=[camera('Guardia | Niño',(8.34,-13.27,1.28),(-5,-11.65,1.19),24),
       camera('Guardia | Muelle',(2.01,-14.09,1.18),(-3.5,-11.86,1.52),21),
       camera('Guardia | Acceso',(8.76,-14.06,1.34),(7.36,-12.38,1.48),18),
       camera('Guardia | Pasaje',(2.76,-15.18,1.32),(-5,-15.18,1.16),24)]
if out.name.startswith('explorador-'):
    views[1]=camera('Explorador | Suelo',(1.81,-14.02,.48),(-3.44,-12.03,1.05),23)
    views[3]=camera('Explorador | Galería',(1.92,-15.27,1.29),(-5,-15.14,1.16),20)
s.camera=views[0]
if salida:
    views=[camera('JZ | Frente',(1.56,-14.045,.39),(-3.29,-12.31,1.02),22),
           camera('JZ | Galería',(1.72,-15.03,1.26),(-4.2,-15.55,1.16),19),
           camera('JZ | Embarque',(-1.28,-14.19,1.19),(-2.57,-12.52,1.24),16),
           camera('JZ | Mirador',(-4.23,-16.33,1.18),(-2.87,-12.25,1.05),21),
           views[0]]
    views.append(camera('JZ | Refugio',(-.74,-14.74,1.28),(-4.15,-16.48,1.04),18))
    s.camera=views[0]
    s.frame_start=1
    s.frame_end=72
    s.render.fps=12
    s.frame_set(1)
names=[c.name for c in views]
wheels=[o.name for o in tires]
if out.name.startswith('explorador-'):
    views.append(camera('Explorador | Observación',(-1.61,-15.52,1.24),(-3.02,-12.34,1.17),21))
    names.append(views[-1].name)
dest=out/'Guardia.blend'
s.cycles.samples=12
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s=bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
g=bpy.context.evaluated_depsgraph_get()
deck=next(o for o in bpy.data.collections['C03 | Guardia de la mañana'].objects if o.name.startswith('Muelle de carga'))
for n in wheels:
    tire=s.objects[n]
    q=min((tire.matrix_world@v.co for v in tire.data.vertices),key=lambda v:v.z)
    hit,v,_,_=deck.ray_cast(deck.matrix_world.inverted()@q+Vector((0,0,.1)),(0,0,-1))
    assert hit and abs((deck.matrix_world@v).z-q.z)<.0001
    print('COTA',n,deck.name,round(q.z,4),flush=True)
if salida:
    runpy.run_path(str(Path(__file__).with_name('ensayo.py')),init_globals=globals())
    names=[]
for n,file in zip(names,['ventana','muelle','acceso','pasaje','observacion']):
    s.camera=s.objects[n]
    assert s.camera.type=='CAMERA'
    s.render.filepath=str(out/(file+'.png'))
    bpy.ops.render.render(write_still=True)
