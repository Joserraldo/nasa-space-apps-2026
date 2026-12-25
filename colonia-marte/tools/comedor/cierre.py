"""Accesorios de C03. Se ejecuta en la escena de mamparo.py antes de hornear el ciclo."""
def texto(t,x,y,z,size,m):
    c = bpy.data.curves.new(t,'FONT')
    c.body,c.size,c.align_x,c.align_y,c.extrude = t,size,'CENTER','CENTER',.0006
    o = at(link(t,c,m),x,y,z)
    o.rotation_euler.x = pi/2
    front.append(o)
    return o

bolts,skirts = [],[]
# Asiento cerrado contra la cara posterior de los largueros. La junta se representa
# en dos posiciones; la deformación del elastómero no se calcula.
arch('Asiento fijo',-.095,.070,.829,.024,steel)
seal = arch('Junta perimetral C03',-.043,.034,.83,.022,ink)
signals = []
for a,leaf in leaves:
    # Zapata telescópica: no añadir un resalto que bloquee las ruedas.
    skirts.append(box('Zapata de umbral',a*.437,0,.018,.874,.052,.036,ink,leaf,r=.001))
    box('Labio central',a*.009,.027,1.096,.018,.002,2.12,steel,leaf)
    # El cerrojo intercepta el suspensor interior, no el carril de los rodillos.
    box('Caja de pestillo',a*.197,.094,2.205,.064,.07,.084,steel)
    bolts.append(box('Pestillo',a*.197,.042,2.205,.034,.034,.035,brass))
    # Dos puertos de medida separados, uno por cada cara de la barrera.
    for face in (-1,1):
        x = a*.987
        p = wheel('Puerto de presión',x,face*.228,1.453,.035,.012,ink)
        if face==1:
            front.append(p)
        for j in (-1,0,1):
            p = box('Ranura de toma',x,face*.235,1.453+j*.012,.033,.002,.004,steel)
            if face==1:
                front.append(p)
    # Registro sujeto al dintel, acceso al mando local bajo tapa.
    x = a*1.025
    for name,y,z,w,d,h,m in [('Registro',.231,1.644,.225,.016,.252,steel),
                              ('Tapa',.242,1.644,.204,.006,.23,ink),
                              ('Tirador',.257,1.624,.114,.024,.024,brass)]:
        front.append(box(name,x,y,z,w,d,h,m))
    for k in (-1,1):
        front.append(wheel('Cierre de cuarto de vuelta',x+k*.074,.247,1.727,.009,.004,honey))
    texto('MANUAL',x,.246,1.684,.032,honey)
    # Distinción por palabra y silueta además del color.
    front.append(box('Estado de paso',x,.233,1.064,.222,.02,.104,ink))
    signals.append((texto('WAIT',x,.245,1.064,.061,brass),False))
    signals.append((texto('PASS',x,.245,1.064,.061,mint),True))
    stop = box('Alto',a*1.063,.246,1.284,.058,.004,.012,ink)
    front.append(stop)
    signals.append((stop,False))
    for k in (-1,1):
        mark = box('Avance',a*1.063+k*.011,.246,1.284,.032,.004,.009,ink)
        mark.rotation_euler.y = k*.72
        front.append(mark)
        signals.append((mark,True))

box('Reserva de control',1.626,-.091,1.866,.265,.074,.248,ink)
cable('Bus de reserva',[(1.626,-.091,1.99),(1.626,-.091,2.143),(-1.65,-.091,2.143),
                         (-1.65,-.091,1.992)],.006,brass)

def accionar(f,permitido):
    for o,go in signals:
        o.hide_render = o.hide_viewport = go != (permitido and 2<=f<47)
        for prop in ('hide_render','hide_viewport'):
            o.keyframe_insert(data_path=prop,frame=f)
    def tramo(i,j):
        return ease(f,i,j) if permitido else 0
    libre = tramo(-44,-39)-tramo(88,94)
    retraido = tramo(-39,-34)-tramo(82,87)
    for b in bolts:
        b.location.y = -11.96-.042-.036*libre
        b.keyframe_insert(data_path='location',frame=f)
    seal.location.y = -11.96+.043+.009*retraido
    seal.scale.y = 1-.018/.034*retraido
    seal.keyframe_insert(data_path='location',frame=f)
    seal.keyframe_insert(data_path='scale',frame=f)
    for o in skirts:
        o.scale.z = 1-.85*retraido
        o.location.z = .036-.018*o.scale.z
        o.keyframe_insert(data_path='location',frame=f)
        o.keyframe_insert(data_path='scale',frame=f)
