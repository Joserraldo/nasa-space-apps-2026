"""Accesos, nave y vehículos. Ejecutar en Blender con -- viaje o -- número."""
import sys
from pathlib import Path

sys.path.insert(0,str(Path(__file__).parent))
from salas import (box,rod,disc,ring,pipe,marker,dial,book,flask,picture,bench,
                   capture,mechanism,build,e,SIDES,pi,sin,cos,white,green,blue,
                   orange,metal,dark,cyan,glow)


def hatch(y,n):
    color=orange if n==17 else green if n==14 else metal
    box('Cámara posterior',dark,0,y+.42,1.23,2.65,.12,2.46)
    box('Umbral',metal,0,y,.024,2.25,.81,.048)
    for a in SIDES:
        box('Jamba',color,a*1.094,y+.196,1.241,.174,.28,2.482)
        box('Jamba exterior',color,a*1.094,y-.39,1.241,.174,.14,2.482)
        box('Cajón lateral',blue,a*1.644,y+.28,1.246,1.13,.21,2.492)
        box('Guía',metal,a*1.043,y-.483,1.288,.075,.093,2.061)
        box('Retén',cyan,a*1.04,y-.538,1.28,.044,.032,.84)
    box('Motor lineal',dark,0,y,2.427,4.34,.46,.218)
    box('Estado',glow,0,y-.244,2.424,.82,.043,.064)
    for a in SIDES:
        before=capture()
        x=.501*a
        box('Hoja',white,x,y-.076,1.18,.995,.12,2.26)
        box('Sello',dark,.017*a,y-.143,1.18,.028,.024,2.24)
        disc('Marco',blue,x,y-.136,1.545,.281)
        disc('Mirilla',green,x,y-.186,1.545,.223,.024)
        for j in range(5):
            box('Aleta',color,x,y-.148,.38+j*.076,.54,.035,.035)
        mechanism({5:'Comprobar la esclusa',14:'Cerrar refugio de base',17:'Cerrar refugio de nave'}[n] if a<0 else 'Hoja derecha',
                  (x,y,1),capture()-before,(a*.96,0,0),primary=a<0)
    marker(-1.101,y-.52,1.12)


def shelter(y,n):
    hatch(y,n)
    for a in SIDES:
        x=(2.52 if n==17 else 3.35)*a
        for j in range(3):
            v=y-1.12-j
            box('Reserva',metal,x,v,.249,.904,.97,.498)
            box('Tapizado',orange if n==17 else green,x,v,.56,.91,.97,.124)
            box('Respaldo',blue,x+a*.364,v,1.13,.18,.96,1.02)
            box('Pestillo',white,x-a*.46,v,.29,.04,.37,.114)
            if n==17:
                for b in SIDES:
                    pipe('Cinturón',dark,.058,(x+a*.258,v+.244*b,1.56),(x+a*.254,v+.16*b,.7),(x-a*.22,v+.073*b,.654))
                box('Hebilla',white,x-a*.22,v,.666,.14,.25,.079)
            else:
                box('Kit de abrigo',green,x,v,1.782,.883,.81,.284)
                for b in SIDES:
                    box('Cincha',dark,x,v+b*.22,1.782,.917,.053,.313)
        if n==14:
            e.tank(a*2.51,y,2.18,white,.31)
            pipe('Retorno',metal,.09,(a*2.51,y,2.18),(a*2.51,y,2.66),(a*2.51,3,2.66))
        else:
            box('Botiquín de vuelo',white,a*1.87,y-.46,1.42,.53,.32,.66)
            rod('Anclaje',metal,(a*1.87,y-.46,1.42),(a*1.13,y-.46,1.42),.11)
            for u,v in ((.32,.079),(.079,.32)):
                box('Cruz',orange,a*1.87,y-.63,1.42,u,.03,v)


def lock(y):
    hatch(y,5)
    for a in SIDES:
        for j in range(3):
            v=y-.81-j*1.26
            x=a*1.62
            box('Arco',metal,x,v,1.29,.254,.32,2.58)
            box('Luz rasante',cyan,x-a*.13,v,1.39,.028,.18,1.88)
            for k in range(6):
                rod('Boquilla',dark,(x,v,.34+k*.35),(x-a*.204,v,.34+k*.35),.084)
            rod('Colector',orange,(x,v,2.58),(x,v,2.98),.106)
            if a>0:
                box('Dintel',white,0,v,2.654,3.04,.26,.148)
        box('Trampa de polvo',dark,2.37*a,.4,.31,.98,2.94,.62)
        for j in range(25):
            box('Lama',metal,2.37*a,-.91+j*.11,.64,.86,.068,.042)
    dial(1.54,y+.16,1.34,.227)


def suits(y):
    for i,x in enumerate((-2.31,-.77,.77,2.31)):
        m=[green,orange,blue,metal][i]
        box('Armario',blue,x,y+.38,1.23,1.482,.31,2.46)
        box('Tarima',metal,x,y-.04,.062,1.432,.82,.124)
        box('Luz de puesto',glow,x,y+.19,2.294,.93,.07,.072)
        box('Acople dorsal',dark,x,y+.197,1.34,.49,.34,.64)
        box('Traje',white,x,y,1.24,.648,.44,.724)
        box('Unidad pectoral',m,x,y-.232,1.34,.382,.129,.238)
        for j in range(3):
            disc('Control',cyan if j<2 else orange,x-.094+j*.094,y-.298,1.34,.025,.016)
        box('Cuello',metal,x,y,1.617,.5,.5,.104,n=20)
        box('Casco',white,x,y,1.903,.632,.6,.524,n=20)
        for a in SIDES:
            rod('Manga',white,(x+a*.29,y,1.47),(x+a*.51,y,.98),.243)
            box('Guante',m,x+a*.51,y,.91,.221,.248,.214,n=12)
            rod('Pantalón',white,(x+.164*a,y,.33),(x+.165*a,y,.94),.293)
            box('Rodilla',metal,x+.165*a,y-.14,.59,.205,.076,.161)
            box('Bota',dark,x+.164*a,y-.06,.244,.315,.445,.24)
        before=capture()
        box('Visera',dark,x,y-.454,1.91,.724,.092,.316)
        box('Reflejo',m,x,y-.506,1.979,.406,.02,.044)
        for a in SIDES:
            rod('Pivote',metal,(x+a*.29,y,1.91),(x+a*.36,y,1.91),.069)
            rod('Bisagra',metal,(x+a*.35,y-.45,1.91),(x+a*.35,y,1.91),.046)
        if i==1:
            mechanism('Levantar la visera',(x,y,1.91),capture()-before,rotation=(-1.12,0,0))
    bench(2.55,.62,1.51)
    for i in range(3):
        flask(2.11+.39*i,.62,.86,metal)


def garage(y):
    for a in SIDES:
        x=a*2.01
        box('Pie',dark,x,.58,.065,.66,.92,.13)
        box('Columna',metal,x,.58,1.36,.43,.63,2.46)
        box('Guía',blue,x-a*.225,.58,1.4,.055,.24,2.15)
        for j in range(12):
            box('Cota',white,x,.253,.64+j*.143,.161,.025,.019)
    marker(2.01,.25,1.12)
    before=capture()
    box('Elevador',orange,0,.58,.236,3.466,2.56,.218)
    for a in SIDES:
        box('Patín',blue,a*1.723,.58,.451,.062,.23,.61)
    e.rover(0,.58)
    for o in capture()-before:
        if o.name.split('.')[0] not in ('Elevador','Patín'):
            o.location.z+=.345
    for a in SIDES:
        for j in (-1.15,0,1.15):
            for k in range(8):
                disc('Perno',white,j+.184*sin(k*pi/4),-.58,.835+.184*cos(k*pi/4),.023,.025)
        box('Retrovisor',dark,.89,.58+a*.806,1.99,.21,.182,.21)
    mechanism('Elevar el rover',(0,.58,.236),capture()-before,(0,0,.64))
    for i in range(3):
        disc('Rueda de repuesto',dark,-3.48,5.98,.54+i*.96,.475,.45)
        disc('Llanta',metal,-3.48,5.53,.54+i*.96,.252,.03)
    bench(3.76,y,1.98,orange)
    for j in range(3):
        flask(3.22+j*.36,y,.86,metal)


def hangar(y):
    for z,w,h,m in ((1.92,3.43,2.31,white),(1.09,3.58,.34,orange),(2.69,3.55,.52,blue),(3.37,2.86,.61,metal),(3.83,1.76,.31,white)):
        box('Descenso',m,0,2,z,w,w,h,n=12)
    for j in range(4):
        u,v=cos(pi/4+j*pi/2),sin(pi/4+j*pi/2)
        box('Zapata',blue,2.63*u,2+2.63*v,.088,.72,.72,.176,n=12)
        for h in (1.14,2.16):
            rod('Puntal',metal,(u*1.5,2+v*1.5,h),(u*2.63,2+v*2.63,.16),.153)
    for a in SIDES:
        for j in range(9):
            box('Base de pista',dark,2.83*a,j-5,.046,.295,.77,.09)
            before=capture()
            box('Luz de pista',glow,2.83*a,j-5,.066,.207,.616,.043)
            mechanism('Baliza',(2.83*a,j-5,0),capture()-before,(0,0,.075),primary=False)
    box('Pedestal',metal,1.67,-2.46,.556,.661,.462,1.112)
    before=capture()
    box('Interruptor de pista',orange,1.67,-2.46,1.174,.276,.274,.124,n=16)
    mechanism('Encender la pista',(1.67,-2.46,1.174),capture()-before,(0,0,-.064))
    for i in range(4):
        box('Carga de retorno',orange,-3.7,.2+i*.95,.396,1.21,.91,.792)
        box('Cierre',blue,-3.7,.2+i*.95,.41,1.25,.94,.093)


def bridge(y):
    picture(0,3.931,1.48,4.65,True)
    for a in SIDES:
        bench(1.64*a,1.98,1.83)
        dial(a*1.65,3.845,1.08,.24)
        e.seat(a*1.64,.92)
        for i in range(5):
            box('Tecla',cyan if i<3 else orange,a*1.64+(i-2)*.256,1.94,.906,.168,.25,.092)
    bench(0,0,1.29,orange)
    rod('Articulación',metal,(0,.03,.86),(0,.03,1.064),.27)
    before=capture()
    rod('Mando',dark,(0,.03,1.064),(0,.03,1.39),.108)
    rod('Yugo',metal,(-.36,.03,1.39),(.36,.03,1.39),.106)
    for a in SIDES:
        rod('Empuñadura',orange,(.34*a,.03,1.303),(.34*a,.03,1.58),.132)
    mechanism('Alinear la nave',(0,.03,1.064),capture()-before,rotation=(.46,0,0))


def common(y):
    picture(0,5.93,1.49,3.57,True)
    box('Soporte',metal,0,.39,.39,.72,.72,.78,n=16)
    box('Mesa',white,0,.39,.832,2.97,2.42,.104,n=16)
    for a in SIDES:
        for i in range(3):
            e.seat(a*1.99,-.52+i*.91)
        flask(a*1.112,.39,.884,green)
    box('Carta estelar',dark,0,.39,.909,1.97,1.27,.05)
    for j in range(10):
        disc_x=-.765+j*.17
        box('Trayectoria',cyan,disc_x,.39,.944,.071,.071,.02,n=12)
    for x,m in ((-.77,green),(.77,orange)):
        box('Destino',m,x,.39,.985,.29,.29,.102,n=24)
    before=capture()
    box('Ficha de ruta',white,-.54,.39,1.014,.156,.171,.12,n=3)
    mechanism('Trazar el viaje',(-.54,.39,1.014),capture()-before,(1.08,0,0))


def satellite(y):
    box('Cuna',metal,0,1,.457,1.22,1.41,.914)
    box('Satélite',orange,0,1,1.548,1.24,1.225,1.268)
    for j in range(4):
        box('Fleje',white,0,1,1.14+.269*j,1.261,1.25,.053)
    disc('Objetivo',dark,0,.377,1.53,.423,.28)
    disc('Óptica',green,0,.097,1.53,.31,.035)
    for a in SIDES:
        rod('Eje',metal,(a*.62,1,1.55),(a*.716,1,1.55),.11)
        before=capture()
        for i in range(6):
            x=a*(.936+i*.44)
            box('Marco',metal,x,1,1.55,.431,.08,1.412)
            for k in range(6):
                box('Célula',blue,x,.942,1.55+(k-2.5)*.224,.399,.035,.205)
        rod('Larguero',metal,(a*.72,1.06,1.55),(a*3.35,1.06,1.55),.079)
        mechanism('Orientar los paneles' if a<0 else 'Ala derecha',(0,1,1.55),capture()-before,rotation=(1.13,0,0),primary=a<0)
        box('Carril de carga',metal,a*1.76,1,.035,.19,8,.07)
        box('Caja de instrumentos',blue,a*2.48,y,.345,1.27,.945,.69)
        for j in range(3):
            flask(a*2.48+(j-1)*.31,y,.69,white)


def polar(y):
    for a in SIDES:
        rod('Guía',metal,(a*.65,0,0),(a*.65,0,2.98),.147)
        box('Base',blue,.65*a,0,.089,.48,.54,.178)
    box('Boca',dark,0,0,.073,.748,.748,.146,n=24)
    before=capture()
    box('Motor',orange,0,0,2.34,1.57,.78,.53)
    for j in range(10):
        box('Refrigeración',dark,(j-4.5)*.093,-.395,2.36,.038,.029,.259)
    rod('Eje',metal,(0,0,.579),(0,0,2.075),.246)
    for i in range(108):
        def point(j):
            return (.155*sin(j*pi/9),.155*cos(j*pi/9),.628+j*.0127)
        rod('Hélice',white,point(i),point(i+1),.091)
    mechanism('Bajar la barrena',(0,0,2.34),capture()-before,(0,0,-.425))
    bench(2.12,1.05,1.96)
    for i in range(6):
        x=1.44+i*.27
        box('Hielo',cyan,x,1.05,1.122,.197,.197,.524,n=16)
        box('Tapa',white,x,1.05,1.414,.212,.212,.06,n=16)
    for i in range(3):
        e.tank(-2.94+i*.84,y,1.81,white,.355)


ROOMS={
    14:(lambda y:shelter(y,14),(.1,-2.84,1.41),(0,1.28,1.19),19),
    17:(lambda y:shelter(y,17),(-.43,-3.65,1.33),(0,1.7,1.26),21),
    5:(lock,(.24,-3.5,1.38),(0,1.42,1.18),21),
    6:(suits,(-.77,-1.83,1.31),(0,3.24,1.21),24),
    3:(garage,(1.82,-4.14,1.39),(0,.51,1.22),23),
    4:(hangar,(-.99,-6.49,1.55),(0,1.4,1.83),21),
    15:(bridge,(-.61,-3.6,1.49),(0,1.2,1.31),22),
    16:(common,(1.07,-2.69,1.76),(0,.47,1.04),21),
    18:(satellite,(-1.16,-4.47,1.46),(0,.92,1.37),24),
    19:(polar,(-1.26,-3.79,1.38),(.34,.39,1.24),23)
}
for num,args in ROOMS.items():
    if sys.argv[-1] in ('viaje',str(num)):
        build(num,*args)
