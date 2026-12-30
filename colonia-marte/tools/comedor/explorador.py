"""Módulo de patio.py: vehículo de exploración y galería de atraque."""
metal=paint('Aleación lunar',(.34,.31,.35))
shell=paint('Cerámica de sílice',(.78,.68,.55))
glass=paint('Visor polarizado',(.028,.074,.13))
bs=glass.node_tree.nodes.get('Principled BSDF').inputs
bs['Roughness'].default_value=.16
bs['Metallic'].default_value=.53
bs['Transmission Weight'].default_value=.59
def strut(n,m,a,b,r,k=10):
    return rod(n,m,p(*a),p(*b),r,k)

# Pontón central alto; los motores van en los cubos, no en un eje transversal.
body('Quilla',ink,0,0,.86,3.54,.83,.32,.1)
body('Escudo térmico',metal,-.74,0,1.067,2.49,1.24,.145,.05)
body('Módulo de muestras',shell,-.866,0,1.355,2.15,1.29,.43,.067)
body('Tapa estanca',ink,-.866,0,1.596,2.17,1.31,.06)
tires=[]
for j in (-1,1):
    body('Orejeta',ochre,-.866,j*.607,1.645,.19,.079,.056)
    for i in range(3):
        x=-1.57+i*.70
        body('Cerrojo',ink,x,j*.65,1.365,.55,.056,.319,.025)
        body('Registro',metal,x,j*.681,1.365,.49,.016,.26)
        for k in range(5):
            body('Aleta',ink,x-.16+.08*k,j*.697,1.38,.035,.022,.185,.005)
    for x in (-1.36,-.12,1.34):
        u=.31 if x<0 else -.31
        for z in (.72,.94):
            strut('Brazo oscilante',metal,(x+u,j*.34,z),(x,j*.84,.52),.059)
        strut('Amortiguador',ochre,(x-u,j*.41,.99),(x,j*.77,.52),.047)
        strut('Reductor',ink,(x,j*.70,.52),(x,j*.95,.52),.162)
        strut('Banda flexible',rub,(x,j*.781,.52),(x,j*1.117,.52),.478,32)
        blocks=[]
        faces=[]
        for radius,a,b,m in [(.41,1.117,1.13,ink),(.352,1.13,1.15,metal),(.29,1.15,1.159,iv),(.191,1.159,1.18,ink),(.112,1.18,1.198,rust)]:
            strut('Corona',m,(x,j*a,.52),(x,j*b,.52),radius,24)
        for i in range(24):
            a=i*pi/12
            start=len(blocks)
            for v in (.77,.949,1.128):
                for r,b in [(.463,-.061),(.52,-.045),(.52,.045),(.463,.061)]:
                    t=a+b+(.045 if v==.949 else -.045)
                    blocks.append(p(x+r*sin(t),j*v,.52+r*cos(t)))
            for q in (start,start+4):
                faces.extend((q+h,q+(h+1)%4,q+4+(h+1)%4,q+4+h) for h in range(4))
            faces.extend([tuple(reversed(range(start,start+4))),tuple(range(start+8,start+12))])
            if i%3==0:
                xx=x+.238*sin(a)
                zz=.52+.238*cos(a)
                strut('Perno',metal,(xx,j*1.159,zz),(xx,j*1.173,zz),.029,6)
        tires.append(mesh('Garras de tracción',ink,blocks,[f[::-1] if j<0 else f for f in faces]))
        for k in range(8):
            a=k*pi/4
            strut('Costilla de llanta',metal,(x+.126*sin(a),j*1.166,.52+.126*cos(a)),(x+.205*sin(a),j*1.166,.52+.205*cos(a)),.024,6)

# Cristales inclinados sobre un armazón hueco. El visor sobresale hacia arriba.
def section(x,z,w):
    return [(x,-w,z),(x,w,z)]
keel=section(1.78,.96,.44)
sill=section(1.981,1.245,.588)
brow=section(2.165,1.984,.716)
roof=section(2.046,2.126,.683)
back=section(.366,2.03,.63)
waist=section(.261,1.458,.61)
base=section(.261,.958,.426)
def skin(name,m,points):
    return mesh(name,m,[p(*q) for q in points],[tuple(range(len(points)))])
for a,b,m in [(base,keel,ink),(keel,sill,ink),(sill,brow,glass),(brow,roof,ink),(roof,back,shell),(back,waist,ink),(waist,base,ink)]:
    skin('Cabina',m,[a[0],a[1],b[1],b[0]])
    strut('Travesaño',ink,*a,.034)
    for k in range(2):
        strut('Montante',ink,a[k],b[k],.036)
for i,j in enumerate((-1,1)):
    mid=(1.27,.625*j,1.455)
    top=(1.26,.656*j,2.08)
    skin('Cristal de piloto',glass,[sill[i],brow[i],roof[i],top,mid])
    skin('Cristal de observación',glass,[mid,top,back[i],waist[i]])
    skin('Carenado',shell,[base[i],keel[i],sill[i],mid,waist[i]])
    for a,b in [(mid,top),(sill[i],mid),(mid,waist[i])]:
        strut('Junta',ink,a,b,.027)
    strut('Faro',lamp,(1.963,j*.275,1.191),(1.963,j*.491,1.191),.027)
    strut('Banda de rescate',rust,(.34,j*.581,1.377),(1.242,j*.596,1.38),.026)
    for u in (.478,.744):
        strut('Soporte de peldaño',metal,(u,j*.438,.847),(u,j*.992,.724),.027)
        strut('Bajante',ink,(u,j*.992,.724),(u,j*.992,.434),.028)
        strut('Pasamanos de acceso',ink,(u,j*.572,1.332),(u,j*.79,1.336),.026)
    strut('Agarradera',ochre,(.478,j*.79,1.336),(.744,j*.79,1.336),.028)
    for h in (.434,.724):
        body('Escalón',ochre,.611,j*.992,h,.316,.158,.043)
    strut('Cierre de escotilla',ink,(1.27,j*.626,1.455),(1.27,j*.435,.969),.011)
    label('JZ  03',p(1.015,j*.548,1.25),.089,ink,A if j<0 else pi+A).rotation_euler.x+=.38
    body('Asiento',rust,.733,j*.287,1.49,.177,.42,.743,.075)
    body('Reposacabezas',ink,.761,j*.287,1.908,.158,.294,.177,.05)
body('Tablero',ink,1.69,0,1.333,.285,1.021,.149,.05)
body('Consola',mint,1.59,0,1.433,.17,.492,.064)
light('Lectura de cabina',p(1.47,0,1.966),p(.71,0,1.43),12,(1,.53,.23),.47)
body('Batería del mástil',ink,.592,0,2.089,.314,.386,.124)
strut('Mástil de navegación',metal,(.59,0,2.12),(.47,0,2.504),.046)
body('Visión estéreo',iv,.47,0,2.534,.19,.456,.144,.035)
for j in (-1,1):
    strut('Óptica',ink,(.553,j*.141,2.535),(.594,j*.141,2.535),.058)
    strut('Lente',blue,(.594,j*.141,2.535),(.602,j*.141,2.535),.04)
light('Rebote del muelle',p(3.6,-3.2,2.8),p(1,0,1),235,(.71,.78,1),3)

# Pórticos de radio continuo; el borde de luz se retranquea entre nervios.
axis=-15.18
for o in list(s.objects):
    if o.name.startswith(('Difusor','Carril guía','Pasamanos')) and any('Transbordo' in c.name for c in o.users_collection):
        o.hide_render=True
        o.hide_set(True)
def arch(x,w,m,r,d):
    pts=[]
    for j in (-1,1):
        for i in (range(9) if j<0 else reversed(range(9))):
            a=i*pi/16
            pts.append((j*(.342+r*cos(a)),1.755+r*sin(a),j*cos(a),sin(a)))
    v=[(x+dx,axis+y+t*ny,z+t*nz) for y,z,ny,nz in pts for dx,t in [(-w,0),(w,0),(w,d),(-w,d)]]
    faces=[(q+i,q+(i+1)%4,q+4+(i+1)%4,q+4+i) for q in range(0,len(v)-4,4) for i in range(4)]
    mesh('Costilla radial',m,v,faces+[(3,2,1,0),tuple(range(len(v)-4,len(v)))],.006)
    for j in (-1,1):
        box('Jamba',m,(x,axis+j*(.342+r+d/2),1.244),(w*2,d,1.022))
for k in range(9):
    x=-10.31+1.55*k
    arch(x,.087,iv,.411,.067)
    arch(x+.096,.009,ink,.419,.053)
    if k%4==0:
        arch(x+.122,.017,lamp,.423,.022)
    if k==8: break
    for j in (-1,1):
        box('Cornisa',mint,(x+.775,axis+j*.498,2.183),(1.37,.163,.141),.043)
        box('Luz de cornisa',lamp,(x+.775,axis+j*.454,2.109),(1.37,.033,.013))
        box('Zócalo',mint,(x+.775,axis+j*.792,.386),(1.51,.051,.618),.02)
        box('Baliza',lamp,(x+.775,axis+j*.761,.149),(.36,.016,.021))
        for h in (.3875,1.1625):
            box('Banda antideslizante',rub,(x+h,axis+j*.618,.015),(.764,.218,.006),0)
            for u in range(5):
                box('Drenaje',metal,(x+h-.261+.131*u,axis+j*.619,.019),(.034,.15,.002),0)
    if k%2:
        light('Luz rebotada',(x+.775,axis,2.07),(x+.775,axis,.05),13,(1,.66,.37),1.37)
for j in (-1,1):
    rod('Asidero continuo',ochre,(-10.32,axis+j*.723,.793),(2.09,axis+j*.723,.793),.039,16)
    for k in range(9):
        x=-10.31+k*1.55
        rod('Anclaje',ink,(x,axis+j*.815,.793),(x,axis+j*.723,.793),.027)
for x in (-10.52,-10.79,-11.06):
    arch(x,.105,mint if x==-10.79 else iv,.411,.067)
box('Friso de acceso',ink,(-10.32,axis,2.113),(.106,.949,.202),.036)
label('D O C K    0 3',(-10.263,axis,2.112),.096,lamp)
