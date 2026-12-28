"""Ensanche de observación: banco frente al rover y galería de servicio."""
axis=-15.18
bay=-4.11
for o in list(bpy.data.collections['Oeste | Transbordo'].objects):
    x,y,z=o.location
    n=o.name.split('.')[0]
    if n in ('Difusor','Carril guía','Pasamanos','Soporte','Losa','Larguero de apoyo') or (
        n in ('Montante','Vidrio lateral','Perfil superior','Dintel','Cubierta','Aislante') and
        -7.18<x<-1.04):
        o.hide_render=o.hide_viewport=True
plum=paint('Berenjena',(.093,.059,.113))
sea=paint('Cerámica de noche',(.044,.173,.19))
cushion=paint('Tejido de terracota',(.58,.142,.067))
patina(cushion,(.37,.074,.018),(.78,.264,.108),28)
window=paint('Sílice',(.18,.27,.36))
nodes=window.node_tree.nodes
links=window.node_tree.links
mix=nodes.new('ShaderNodeMixShader')
mix.inputs[0].default_value=.86
clear=nodes.new('ShaderNodeBsdfTransparent')
links.new(nodes.get('Principled BSDF').outputs[0],mix.inputs[1])
links.new(clear.outputs[0],mix.inputs[2])
links.new(mix.outputs[0],nodes.get('Material Output').inputs[0])
def beam(n,m,a,b,z,w,h,r=.01):
    from math import atan2,hypot
    x,y=a
    u,v=b
    return box(n,m,((x+u)/2,(y+v)/2,z),(hypot(x-u,y-v),w,h),r,atan2(v-y,u-x))

# El borde sur sale del eje de tránsito para formar una pequeña sala.
def footprint(z):
    return [(bay+x,axis+y,z) for x,y in [(-3.1,.979),(-3.1,-.98),(-2.09,-2.35),(2.09,-2.35),(3.1,-.98),(3.1,.979)]]
def slab(n,m,z,h):
    mesh(n,m,footprint(z)+footprint(z+h),[(5,4,3,2,1,0),(6,7,8,9,10,11)]+[(i,(i+1)%6,6+(i+1)%6,i+6) for i in range(6)],.022)
slab('Forjado del mirador',plum,-.16,.158)
slab('Cielo acústico',iv,2.255,.192)
for x in (-5.77,-2.45):
    box('Bancada del mirador',steel,(x,axis-1.91,-.433),(.41,.642,.559))
    box('Placa de apoyo',alloy,(x,axis-1.91,-.671),(.641,.834,.112))
    rod('Tornapunta',alloy,(x,axis-1.91,-.504),(x,axis-1.08,-.173),.082)
for a,b in zip(footprint(0)[1:4],footprint(0)[2:5]):
    beam('Respaldo estructural',sea,a[:2],b[:2],.578,.126,1.16)
    beam('Alféizar',iv,a[:2],b[:2],1.153,.168,.067)
    beam('Vidrio alto',window,a[:2],b[:2],1.672,.031,.974)
    beam('Dintel del mirador',sea,a[:2],b[:2],2.21,.15,.133)
for x,y,_ in footprint(0)[2:4]:
    box('Pilar en esquina',iv,(x,y,1.13),(.171,.172,2.27),.046)
for i in range(8):
    x=-9.535+i*1.55
    central=2<=i<=5
    for j in (-1,1):
        if central and j<0: continue
        h=.354 if central else .731
        yy=axis+j*.855
        box('Protección de impacto',sea,(x,yy,h/2),(1.538,.102,h),.022)
        box('Tapa de visita',chalk,(x,yy-j*.059,h*.54),(1.38,.028,h*.73),.012)
        box('Luz rasante',lamp,(x,yy-j*.061,.066),(.53,.011,.015))
        if central:
            box('Luna del muelle',window,(x,axis+.908,1.304),(1.536,.024,1.906))
            box('Junta de silicona',plum,(x-.775,axis+.907,1.3),(.019,.044,1.91))
            box('Dintel panorámico',plum,(x,axis+.892,2.198),(1.556,.14,.125))
        rod('Baranda de nogal',alloy,(x-.775,axis+j*.734,.812),(x+.775,axis+j*.734,.812),.033)
        for u in (-.676,.676):
            rod('Pie de baranda',ink,(x+u,axis+j*.84,h-.044),(x+u,axis+j*.734,.812),.019)
    for u in (-.3875,.3875):
        box('Piso desmontable',chalk,(x+u,axis,.012),(.77,1.586,.024),.006)
        for j in (-1,1):
            if central and j<0:continue
            box('Carril de orientación',steel,(x+u,axis+j*.67,.025),(.768,.057,.002),0)
    if central:continue
    box('Techo interior',plum,(x,axis,2.208),(1.421,1.63,.092),.036)
    for j in (-1,1):
        box('Servicio de techo',sea,(x,axis+j*.642,2.133),(1.42,.33,.173),.074)
        box('Garganta',lamp,(x,axis+j*.47,2.135),(1.324,.012,.026))
for x in (-7.21,-1.01,-10.31,2.09):
    for j in (-1,1):
        pts=[(x,axis+j*(.451+.346*cos(k*pi/24)),1.859+.346*sin(k*pi/24)) for k in range(13)]
        for a,b in zip(pts,pts[1:]):
            rod('Pórtico curvo',iv,a,b,.072,10)
        rod('Arranque del arco',iv,(x,axis+j*.797,.023),pts[0],.072)
    box('Clave',iv,(x,axis,2.205),(.153,.904,.137),.046)

# Bastidor superior con dos líneas hidráulicas que entran en ambos extremos.
for i,y in enumerate((-.89,-1.017)):
    rod('Línea de recuperación',rust if i else mint,(-7.17,axis+y,2.12),(-1.05,axis+y,2.12),.047,16)
    for x in (-7.12,-5.5,-3.9,-2.49,-1.09):
        rod('Racor de unión',alloy,(x-.037,axis+y,2.12),(x+.037,axis+y,2.12),.059)
        box('Abrazadera al techo',plum,(x,axis+y,2.202),(.045,.064,.123))
    for x in (-7.13,-1.09):
        box('Manifold',sea,(x,axis-.94,2.118),(.158,.314,.287),.029)
box('Guía de luz',plum,(bay,axis+.484,2.224),(6.1,.323,.084),.037)
box('Lavado del techo',lamp,(bay,axis+.585,2.179),(5.82,.048,.013))
for x in (-5.68,-2.56):
    light('Luz del mirador',(x,axis-1.61,2.152),(x,axis-1.82,.54),34,(1,.57,.31),1.3)
    box('Aro',plum,(x,axis-1.62,2.18),(.902,.36,.174),.074)
    box('Difusión',lamp,(x,axis-1.62,2.086),(.694,.184,.026))
floor=[(bay+x,axis+y,z) for z in (0,.024) for x,y in [(-3.1,-.794),(-3.1,-.98),(-2.09,-2.35),(2.09,-2.35),(3.1,-.98),(3.1,-.794)]]
mesh('Parqué técnico',iv,floor,[(5,4,3,2,1,0),(6,7,8,9,10,11)]+[(i,(i+1)%6,6+(i+1)%6,i+6) for i in range(6)])
box('Base de lectura',sea,(bay,axis-1.923,.216),(4.19,.765,.414),.093)
for i in range(3):
    x=bay-1.316+i*1.316
    box('Asiento tejido',cushion,(x,axis-1.923,.462),(1.29,.698,.154),.071)
    box('Respaldo tejido',cushion,(x,axis-2.163,.802),(1.29,.167,.567),.078).rotation_euler.x=.124
    box('Cajón de mantas',chalk,(x,axis-1.536,.226),(1.216,.041,.288),.019)
    box('Tirador empotrado',plum,(x,axis-1.51,.291),(.211,.029,.047))
for x in (-5.185,-3.035):
    rod('Base de luz',plum,(x,axis-2.24,1.189),(x,axis-2.24,1.56),.03)
    rod('Tulipa',lamp,(x,axis-2.24,1.52),(x,axis-2.24,1.663),.078)
for i in range(3):
    box('Diario de campo',(mint,iv,rust)[i],(-3.038,axis-1.923,.559+.04*i),(.316,.232,.04),.012,.176*i)
for x in (-6.45,-1.78):
    box('Mueble de esquina',sea,(x,axis-1.353,.437),(.494,.48,.868),.061)
    box('Repisa',chalk,(x,axis-1.353,.889),(.511,.494,.049),.019)
    rod('Maceta',rust,(x,axis-1.353,.914),(x,axis-1.353,1.107),.133,24)
    rod('Sustrato',dust,(x,axis-1.353,1.107),(x,axis-1.353,1.11),.12,24)
    for i in range(17):
        a=i*2.4
        root=Vector((x,axis-1.353,1.11))
        end=Vector((.19*cos(a),.19*sin(a),.162+.016*i))
        side=Vector((-.055*sin(a),.055*cos(a),0))
        pts=[root+end*(k/6)+j*side*sin(k*pi/6)+Vector((0,0,.086*sin(k*pi/6)-.025*abs(j)*sin(k*pi/6))) for k in range(7) for j in (-1,0,1)]
        mesh('Albahaca',mint if i%3 else lime,pts,[(k,k+1,k+4,k+3) for k in range(18) if k%3!=2])
box('Cabecera',plum,(-10.201,axis,2.116),(.083,.972,.185),.031)
label('ROVER   /   03',(-10.157,axis,2.116),.107,iv)
