"""Órganos vegetales por secciones. Unidades en metros, centro de apoyo en la base."""
from math import sin,cos,pi,tau
from random import Random
import taller as t
from taller import pipe,loft,lathe,slab

u=Random(78).uniform
greens=('Salvia','Albahaca','Lima')


def hoja(x,d,h,a,largo,alto,ancho,color,ondula=.1,curva=1.8):
    phase=u(0,tau)
    puntos=[]
    caras=[]
    for i in range(13):
        q=i/12
        for j in range(7):
            v=(j-3)/3
            borde=sin(pi*q)**.68
            w=v*ancho*(.017+borde*(.62+.65*q))*(1+ondula*sin(i*2.51+phase+v))
            r=largo*q**1.36+.22*w*sin(q*pi)
            z=h+alto*sin(q*curva)+ancho*(.34*abs(v)+v*.19*sin(i*1.24+phase))*borde
            puntos.append((x+r*cos(a)-w*sin(a),d+r*sin(a)+w*cos(a),z))
            k=i*7+j
            if i*j:
                caras.append((k-8,k-1,k,k-7))
    t.mesh(color,puntos,caras,True)
    if ancho>.017:
        def dorsal(p):
            return (p[0],p[1],p[2]+.0006)
        pipe('Nervio',[dorsal(p) for p in puntos[3:-6:7]],ancho*.044,5)
        for i in [3,6,8]:
            for s in (-1,1):
                pipe('Nervio',[dorsal(puntos[(i+k)*7+3+k*s]) for k in range(3)],ancho*.016,4)


def lechuga(x,d,h,size=1,externas=False):
    for i in range(15 if externas else 10):
        a=2.4*i+u(-.17,.17)
        hoja(x,d,h,a,size*(.022+i*.006),size*u(.092,.137),size*u(.031,.052),
             greens[(i+1)%3],.18,1.42+.081*i)


def hierba(x,d,h,size=1):
    for k in range(6):
        a=k*2.4
        alto=size*u(.13,.24)
        dx,dy=.051*cos(a),.051*sin(a)
        pipe('Salvia',[(x,d,h),(x+dx*.38,d+dy*.38,h+alto*.38),(x+dx,d+dy,h+alto)],.0024,5)
        for j in range(4):
            q=.49+j*.17
            hoja(x+q*dx,d+q*dy,h+q*alto,a+(-1)**j,.069*size,.036*size,.016*size,greens[j%3],.05)


def tomate(x,d,h,r,mat,n,ratio):
    rows=[]
    fase=u(0,tau)
    for j in range(19):
        v=j*pi/18
        row=[]
        for i in range(40):
            a=tau*i/40
            wave=cos(a*n+fase)
            radio=r*(.043+.955*sin(v))*(1+.073*wave+.025*cos(3*a)-.11*cos(v))
            z=ratio*r*(1-cos(v)+sin(v)*(.036*wave+.025*sin(a))-.14*(j/18)**16)
            row.append((x+radio*cos(a),d+radio*sin(a),h+z))
        rows.append(row)
    loft(mat,rows)
    top=h+1.85*r*ratio
    for j in range(6):
        hoja(x,d,top,tau*j/6+fase,.61*r,.15*r,.103*r,'Salvia',.12,2.7)
    pipe('Salvia',[(x,d,top),(x+.05*r,d,top+.17*r),(x-.12*r,d,top+.35*r)],r*.052,7)


def caja():
    t.section='Caja'
    slab('Ceramica',0,0,.011,.699,.412,.022,.046)
    for s in [-1,1]:
        slab('Ceramica',0,s*.195,.061,.70,.022,.108,.011)
        slab('Titanio',s*.338,0,.061,.024,.37,.108,.011)
        slab('Goma',s*.338,0,.12,.029,.165,.021,.009)
        slab('Cobre',s*.236,.207,.078,.038,.009,.083,.004)
    for x,d,size in [(-.194,-.032,1.29),(.004,.046,1.18),(.179,-.053,1.27),(-.166,.102,.92),(.205,.094,.92)]:
        lechuga(x,d,.022,size,True)


def cosecha():
    t.section='Bandeja'
    slab('Ceramica',10.62,2.12,.895,.676,.418,.03,.097,n=7)
    for s in [-1,1]:
        slab('Titanio',10.62,2.12+s*.20,.914,.58,.014,.018,.006)
    t.section='Fruta'
    for x,d,r,m,n,k in [(10.495,2.189,.091,'Rojo',7,.88),(10.70,2.173,.074,'Pinton',6,1.08),
                        (10.594,2.027,.066,'Verde',5,.94),(10.808,2.04,.059,'Dorado',8,1.01)]:
        tomate(x,d,.91,r,m,n,k)
    t.section='Maduro'
    pipe('Cobre',[(10.495+.107*cos(i*pi/24),2.189+.107*sin(i*pi/24),.917) for i in range(49)],.007,7)
    t.section='Rabanos'
    slab('Titanio',13.34,9.515,.938,.591,.359,.028,.067)
    for i in range(6):
        x,d=13.18+.155*(i%3),9.43+.146*(i//3)
        r=u(.045,.064)
        lathe('Rosado',x,d,.952,[(r*.3,0),(r,.04),(r*.88,.08),(r*.32,.102)],16)
        pipe('Marfil',[(x,d,.958),(x+.054,d-.028,.955),(x+.084,d-.044,.955)],.004)
        for j in range(4):
            hoja(x,d,1.045,2.4*j+i,.066,u(.064,.113),.028,greens[j%3])
    t.section='Semillas'
    for x in (3.05,3.38,14.11):
        lathe('Ceramica',x,9.49,.924,[(.092,0),(.112,.02),(.129,.151),(.127,.165),(.109,.171),(.103,.141)])
        lathe('Goma',x,9.49,1.075,[(.111,0),(.111,.004)])
        hierba(x,9.49,1.078,u(.84,1.14))
    slab('Goma',4.24,9.48,.934,.48,.275,.02,.044)
    for i in range(29):
        x,d=u(4.054,4.438),u(9.372,9.57)
        lathe('Marfil',x,d,.944,[(.004,0),(.01,.005),(.008,.009),(.003,.011)],7)
    for x in [4.59,4.706]:
        slab('Marfil',x,9.52,1.014,.108,.042,.18,.013)
        slab('Salvia',x,9.493,1.021,.086,.016,.081,.007)
        hoja(x,9.483,.999,pi,.028,.045,.012,'Lima')
