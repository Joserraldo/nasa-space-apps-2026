"""Cuadernas del comedor: un perfil transversal continuo por material."""
import taller as t
from taller import loft, panel, pipe, slab

CENTRO = 8
EJES = (1.19, 3.58, 5.97)
TRAVESANOS = (.5, 4, 7.45, 9.69)


def travesano(d, revision=False):
    # Cada U recorre los 16 m sin empalme central. La cara interior de la
    # segunda U sobresale 12 mm de la primera, en vez de compartir su plano.
    for material,ancho,fondo,alto,bajo,pie in [
        ('Titanio',.19,.13,3.173,3.093,.10),
        ('Ceramica',.225,.058,3.165,3.081,.112),
    ]:
        borde=.02 if material=='Titanio' else .028
        asiento=3.148 if material=='Titanio' else 3.155
        if revision:
            pie=.439
        izquierda=[(borde,pie),(borde,alto)]
        interior=[(.02+ancho,pie),(.02+ancho,2.27),(1.06,bajo)]
        # Los canales pasan por rebajes, no a través del metal ni de la luz.
        for eje in reversed(EJES):
            x=CENTRO-eje-1.184
            if x>1.06:
                interior.extend([(x-.168,bajo),(x-.145,asiento),
                                 (x+.145,asiento),(x+.168,bajo)])
        # El canal exterior cruza la cartela inclinada. Alojamiento abierto
        # desde su borde inferior hasta el mismo plano de paso.
        interior[2:3]=[(.67,2.64),(.70,asiento),(1.0,asiento),(1.06,bajo)]
        if revision and material=='Ceramica':
            # Continuar el resalto en la curva. En v4 ambos perfiles
            # convergían en (.67, 2.64) y volvían a coincidir en el canal.
            interior[2:6]=[(.705,2.64),(.722,3.035),(.722,asiento),
                           (.984,asiento),(1.045,bajo)]
        def espejo(puntos):
            return [(16-x,h) for x,h in reversed(puntos)]
        # Cerrar cada extremo una vez, sin duplicar la arista vertical.
        perfil=izquierda+espejo(izquierda)+[(16-x,z) for x,z in interior]+list(reversed(interior))
        loft(material,[[(x,d+offset,h) for x,h in perfil] for offset in (-fondo,fondo)],True,False)
    for s in (-1,1):
        for a,b in [(1.02,2.18),(2.57,4.57),(4.96,6.82)]:
            slab('Difusor',CENTRO+s*(a+b)/2,d,3.069,b-a,.082,.033)


def cuadernas(revision=False, retiro=0):
    t.section='Cuadernas'
    slab('Goma',8,5,3.36,16,10,.16)
    # Junta continua 11 mm detrás del panel. Evita ver el canto lateral
    # brillante a través de toda la profundidad del casco en vistas rasantes.
    slab('Goma',CENTRO,5,3.220,.042,9.98,.014,.003)
    # Pletinas de cierre tras la junta transversal; no se ve el vacío de
    # mantenimiento en las intersecciones con la junta longitudinal.
    for d in (2,4,6,8):
        for s in (-1,1):
            slab('Titanio',CENTRO+s*1.13,d,3.249,2.226,.045,.034,.004)
    for s in (-1,1):
        x=CENTRO+7.98*s
        slab('Titanio',x,5,1.64,.12,10,3.28)
        slab('Goma',x-s*.11,5,.225,.28,10,.45)
        for i in range(5):
            slab('Ceramica',x-s*.09,1+i*2,1.54,.12,1.976,2.15,.047)
        for j,eje in enumerate(EJES):
            cx=CENTRO+s*eje
            # Mantener el borde exterior original; extender sólo el interior.
            desde=.008 if j==0 else eje-1.06
            hasta=eje+1.06
            for k in range(5):
                slab('Ceramica',CENTRO+s*(desde+hasta)/2,1+2*k,3.245,hasta-desde,1.992,.086,.008)
                slab('Titanio',cx,1+2*k,3.197,1.76,1.67,.035,.12)
            for k,m in enumerate(['Aluminio','Goma','Cobre']):
                pipe(m,[(cx+s*(1.104+.08*k),d,3.114) for d in (0,10)],.035)
            slab('Goma',cx+s*1.184,5,3.214,.234,9.96,.144,.011)
    for d in TRAVESANOS:
        travesano(d,revision)
    # El mamparo comparte las mallas por material con los perfiles en v1.
    shell,black,bone,led='Titanio','Goma','Ceramica','Cultivo'
    panel(shell,8,10,1.64,16,3.28,.14)
    panel(black,8,9.83,1.36,2.48,2.72,.18,.16)
    for s in [-1,1]:
        x=8+s*(4.3+retiro)
        if retiro:
            panel(bone,8+s*.51,9.695,1.22,.995,2.44,.09,.09)
            panel(led,8+s*.87,9.642,1.47,.024,.83,.016)
        else:
            panel(bone,8+s*.51,9.69,1.22,.995,2.44,.08,.09)
            panel(led,8+s*.87,9.623,1.47,.037,1.26,.05)
        slab(black,x,9.58,.435,4.5,.62,.87)
        slab(bone,x,9.55,.89,4.58,.7,.068)
        for i in range(-2,3):
            panel(shell,x+i*.87,9.25,.47,.84,.64,.06,.049)
            panel(black,x+i*.87,9.21,.69,.44,.036,.04)
