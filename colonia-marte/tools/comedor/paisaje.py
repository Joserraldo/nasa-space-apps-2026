"""Geología y estación de muestreo originales. Fondo negativo hacia el horizonte."""
from math import cos,sin,pi,tau,exp
from random import Random
import taller as t
from taller import paint,mesh,loft,lathe,pipe,slab

rand=Random(489)
u=rand.uniform


def relief(x,d):
    return -.46+.095*sin(d*.77+x*.47)+.044*sin(x*1.34-d*.43)+.03*sin(d*3.6+x*.22)


def build():
    t.section='Jezero'
    sand=paint('Regolito',(.766,.523,.328),0,.96,'arena')
    rocks=[paint('Estrato'+str(i),c,0,.94,'arena') for i,c in enumerate([
        (.566,.329,.196),(.71,.396,.22),(.495,.275,.174),(.805,.543,.317)])]
    vertices=[]
    faces=[]
    for j in range(86):
        d=-.28-j*.235-.006*j*j
        for i in range(121):
            s=i-60
            x=5+s*.21+.00024*s**3
            lane=abs(x-4-.14*d-.003*d*d)
            rut=exp(-((lane-.88)/.145)**2)
            vertices.append((x,d,relief(x,d)+u(-.033,.033)-rut*(.092+.032*cos(d*24))))
            a=j*121+i
            if i*j:
                faces.append((a-122,a-1,a,a-121))
    mesh(sand,vertices,faces,True)
    for i in range(470):
        x,d=u(-21,22),u(-25,-.44)
        if abs(x-3)<2.4 and abs(d+11)<2.2:
            continue
        r=.038+rand.random()**4*.56
        h=relief(x,d)
        angles=[(cos(a*tau/7)*u(.72,1.25),sin(a*tau/7)*u(.65,1)) for a in range(7)]
        loft(rand.choice(rocks),[[(x+dx*r*f,d+dy*r*f,h+r*(k+u(-.08,.08))) for dx,dy in angles]
                                for f,k in [(.91,-.31),(1,.19),(.59,u(.36,.79))]],True,False)
    for x,d,w,height in [(-17,-23,10,6.3),(24,-21,10,5.9),(-23,-10,9,5.1),(30,-8,9,4.4),
                         (-4,-41,10,6),(15,-42,9,5),(-31,-32,12,9),(43,-35,14,8),(5,-59,24,4.7)]:
        shape=[]
        for i in range(80):
            a=i*tau/80
            r=1+.11*sin(a*5)+.075*sin(a*11)+u(-.057,.057)
            shape.append((r*cos(a),r*sin(a),.05*cos(a*3)+u(-.015,.015)))
        prev=None
        for i,(k,f) in enumerate([(-.21,1.29),(.19,1.051),(.24,.94),(.37,.905),(.39,.85),
                                  (.46,.854),(.515,.817),(.54,.79),(.64,.764),(.71,.715),
                                  (.73,.723),(.75,.697),(.93,.664),(.97,.607),(1,.53)]):
            row=[(x+w*dx*(f+u(-.014,.014)),d+w*dy*(f+u(-.016,.016)),height*(k+dz+u(-.008,.008))) for dx,dy,dz in shape]
            if prev:
                loft(rocks[[0,1,0,1,3,0,1,1,2,1,0,3,0,1,3][i]],[prev,row],False,False)
            prev=row
        mesh(rocks[3],prev,[list(range(len(prev)))])
    t.section='Sonda'
    gold=paint('Manta',(.985,.676,.207),.56,.35,'metal')
    silver='Aluminio'
    dark='Goma'
    x,d=3,-11
    lathe(gold,x,d,0,[(.56,.005),(.74,.126),(.77,.53),(.71,.58)],12)
    for i in range(24):
        a=i*tau/24
        pipe(gold,[(x+cos(a)*r,d+sin(a)*r,h) for r,h in [(.738,.14),(.778,.34),(.765,.53)]],.022,5)
    lathe(dark,x,d,.58,[(.98,0),(.98,.065),(.95,.081)],12)
    for i in range(12):
        a=i*tau/12
        pipe(silver,[(x+r*cos(a),d+r*sin(a),.663) for r in (.15,.94)],.009,6)
        pipe(dark,[(x+r*cos(a),d+r*sin(a),z) for r,z in [(.72,.11),(.79,.2),(.8,.45),(.75,.58)]],.013,6)
    lathe(silver,x,d,.658,[(.22,0),(.205,.033),(.065,.084)])
    pipe(gold,[(x+.51,d-.32,.66),(x+.51,d-.32,1.28)],.018)
    lathe(silver,x+.51,d-.32,1.26,[(.045,0),(.131,.1),(.137,.116),(.121,.113),(.01,.034)],20)
    for i in range(4):
        a=pi*.18+i*pi/2
        fx,fd=x+1.58*cos(a),d+1.58*sin(a)
        h=relief(fx,fd)
        lathe(gold,fx,fd,h-.055,[(.2,0),(.21,.058),(.11,.115),(.066,.126)],12)
        for da,z,r in [(0,.55,.055),(-.55,.13,.027),(.55,.13,.027)]:
            pipe(silver,[(fx,fd,h+.065),(x+.72*cos(a+da),d+.72*sin(a+da),z)],r)
    pipe(silver,[(x,d,.66),(x,d,1.7)],.034)
    slab(silver,x,d,1.65,.38,.19,.18)
    for s in [-1,1]:
        pipe(dark,[(x+s*.091,d+.092,1.65),(x+s*.091,d+.148,1.65)],.054,14)
        pipe(silver,[(x+s*.69,d,.65),(x+s*.69,d,.86)],.024)
        slab(gold,x+s*.69,d,.86,.195,.22,.135)
