"""Módulos físicos de observación. Las piezas móviles conservan prefijos de sección."""
from math import sin,cos,pi
import taller as t
from taller import slab,panel,pipe,lathe
from botanica import hoja,lechuga,u


def surtidor():
    t.section='Surtidor'
    x=2.04
    slab('Titanio',x,9.49,.95,.577,.472,.052,.052)
    panel('Goma',x,9.637,1.269,.52,.666,.143,.047)
    panel('Titanio',x,9.55,1.266,.41,.608,.046,.039)
    for s in (-1,1):
        slab('Ceramica',x+s*.249,9.483,1.273,.067,.336,.632,.028)
    slab('Ceramica',x,9.476,1.61,.572,.414,.124,.039)
    panel('Cultivo',x,9.262,1.607,.315,.016,.017,.006)
    lathe('Titanio',x,9.406,1.474,[(.025,0),(.026,.036),(.059,.046),(.063,.074)])
    for i in range(8):
        slab('Goma',x-.177+.049*i,9.408,.982,.018,.263,.012,.005)
    lathe('Aluminio',x,9.406,.988,[(.074,0),(.079,.019),(.087,.174),(.082,.181),(.075,.17),(.068,.017)])
    for s in [-1,1]:
        pipe('Cobre',[(x+s*.078,9.406,1.13),(x+s*.122,9.406,1.12),(x+s*.128,9.406,1.046),(x+s*.077,9.406,1.035)],.009)
    t.section='Agua'
    lathe('Azul',x,9.406,1.144,[(.076,0),(.076,.008)])
    t.section='Chorro'
    pipe('Azul',[(x,9.406,1.48),(x,9.406,1.115)],.011)


def raices():
    x=5.33
    t.section='Raices'
    panel('Goma',x,9.66,1.183,.612,.49,.058)
    panel('Azul',x,9.622,1.126,.566,.327,.029)
    for s in (-1,1):
        slab('Titanio',x+s*.293,9.497,1.16,.048,.35,.47)
        slab('Ceramica',x,9.49,1.16+s*.206,.619,.353,.058)
    for j in [-1,1]:
        cx=x+j*.132
        lathe('Goma',cx,9.486,1.395,[(.08,0),(.083,.038),(.078,.047)])
        lechuga(cx,9.486,1.434,1.16,True)
        for k in range(16):
            dx=u(-.124,.124)
            points=[(cx+dx*q+.016*sin(q*12+k),9.48+.057*cos(k)+.017*sin(q*10),1.345-q*.306)
                    for q in [i/9 for i in range(10)]]
            pipe('Marfil',points,.0034,5)
            for i in (3,6):
                a,b,c=points[i]
                pipe('Marfil',[(a,b,c),(a+.023*sin(k),b-.009,c-.031),(a+.041*sin(k),b-.014,c-.088)],.0017,4)
    t.section='Puerta'
    panel('Titanio',x,9.305,1.16,.569,.36,.035)
    panel('Cobre',x,9.279,1.16,.298,.039,.021)
    for i in range(3):
        panel('Goma',x,9.284,1.047+i*.026,.41,.012,.017)


def conservas():
    t.section='Reserva'
    for x in [11.46,11.74,12.02,12.39,12.69]:
        altura=u(.18,.303)
        lathe('Titanio',x,9.515,.924,[(.092,0),(.111,.02),(.112,altura),(.097,altura+.011)])
        lathe('Ceramica',x,9.515,.98,[(.113,0),(.113,.097)])
        lathe('Cobre',x,9.515,.934+altura,[(.117,0),(.114,.024),(.109,.03)])
        panel('Salvia',x,9.4,1.03,.107,.046,.008)
    slab('Ceramica',10.64,9.49,.967,.446,.348,.086,.044)
    slab('Goma',10.64,9.49,1.01,.417,.312,.026,.034)
    slab('Titanio',11.097,9.484,.938,.377,.33,.028,.069)
    lechuga(10.64,9.49,1.022,.78)
    t.section='Hojas'
    for j in range(12):
        hoja(10.64,9.49,1.023,j*2.4,.141,u(.135,.197),.063,['Salvia','Albahaca','Lima'][j%3],.17,2.03)


def marcos():
    t.section='Marco'
    for x in [3.7,12.3]:
        panel('Titanio',x,9.886,1.991,2.516,1.46,.09,.055)
        panel('Goma',x,9.838,1.991,2.45,1.397,.02)
        for s in [-1,1]:
            panel('Aluminio',x+s*1.222,9.82,1.991,.028,.369,.048)
        slab('Cultivo',x,9.818,2.728,1.95,.066,.021)
    panel('Goma',10.02,2.433,.494,1.67,.458,.056,.057)
    # Tres pequeños aparatos independientes y sus pilotos, sin cifras simuladas.
    for i in range(3):
        x=9.493+i*.527
        panel('Titanio',x,2.445,.736,.474,.065,.054)
        panel(['Azul','Difusor','Cultivo'][i],x,2.477,.736,.36,.022,.018)
    for x in (9.125,10.915):
        pipe('Aluminio',[(x,2.4,.5),(x,2.487,.5)],.074,20)
        pipe('Goma',[(x,2.485,.5),(x,2.505,.5)],.059,20)
        pipe('Marfil',[(x,2.507,.5),(x+.027,2.507,.531)],.006)
